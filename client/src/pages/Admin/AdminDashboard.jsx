import { SkeletonImage } from '../../components/KDHSkeleton';
import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import ProjectImageUpload from '../../components/ProjectImageUpload';
import './AdminSEO.css';

const EMPTY_FORM = {
  title: '',
  slug: '',
  description: '',
  technologies: '',
  image_url: '',
  live_url: '',
  github_url: '',
  overview_url: '',
  project_type: 'website',
  featured: false,
  is_published: false,
  sort_order: 0,
  seo_title: '', seo_description: '', image_alt: '', case_study: '', team_contributions: '', gallery: [], is_archived: false,
};

const inputClass = 'w-full border rounded-lg p-3 text-black bg-white';

function validLink(value) {
  if (!value) return true;
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) {
    return true;
  }
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname);
  } catch {
    return false;
  }
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [editorOpen, setEditorOpen] = useState(params.get('new') === '1');
  const [filter,setFilter] = useState('all');
  const [search,setSearch] = useState('');
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadProjects() {
    setLoading(true);
    const { data, error: dbError } = await supabase
      .from('projects')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (dbError) {
      setError(dbError.message);
    } else {
      setProjects(data ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadProjects();
  }, []);

  function updateField(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function editProject(project) {
    setEditorOpen(true);
    setEditingId(project.id);
    setForm({
      title: project.title ?? '',
      slug: project.slug ?? '',
      description: project.description ?? '',
      technologies: Array.isArray(project.technologies)
        ? project.technologies.join(', ')
        : '',
      image_url: project.image_url ?? '',
      live_url: project.live_url ?? '',
      github_url: project.github_url ?? '',
      overview_url: project.overview_url ?? '',
      project_type: project.project_type ?? 'website',
      featured: Boolean(project.featured),
      is_published: Boolean(project.is_published),
      sort_order: project.sort_order ?? 0,
      seo_title: project.seo_title ?? '', seo_description: project.seo_description ?? '', image_alt: project.image_alt ?? '', case_study: project.case_study ?? '', team_contributions: project.team_contributions ?? '', gallery: Array.isArray(project.gallery) ? project.gallery.filter(x=>x && typeof x==='object').map(x=>({url:String(x.url||''),alt:String(x.alt||'')})) : [], is_archived: Boolean(project.is_archived),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setEditorOpen(false);
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
  }

  async function saveProject(event) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const slug = String(form.slug ?? '').trim().toLowerCase();
      const title = String(form.title ?? '').trim();
      const description = String(form.description ?? '').trim();

      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        throw new Error('Enter a valid slug using lowercase letters, numbers and hyphens.');
      }
      if (!title || !description) {
        throw new Error('Project title and description are required.');
      }

      for (const field of ['image_url', 'live_url', 'github_url', 'overview_url']) {
        if (!validLink(String(form[field] ?? '').trim())) {
          throw new Error(`${field} must be a local path or an HTTPS URL.`);
        }
      }

      if(form.gallery.length>15 || form.gallery.some(x=>!x.url.trim() || !validLink(x.url.trim()) || !x.alt.trim())) throw new Error('Each gallery image needs a valid HTTPS/local URL and alt description (max 15).');
      const payload = {
        title,
        slug,
        description,
        technologies: String(form.technologies ?? '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        image_url: String(form.image_url ?? '').trim() || null,
        live_url: String(form.live_url ?? '').trim() || null,
        github_url: String(form.github_url ?? '').trim() || null,
        overview_url: String(form.overview_url ?? '').trim() || `/project-overview/${slug}`,
        project_type: form.project_type || 'website',
        featured: Boolean(form.featured),
        is_published: Boolean(form.is_published) && !form.is_archived,
        is_archived: Boolean(form.is_archived),
        seo_title: form.seo_title.trim(), seo_description: form.seo_description.trim(), image_alt: form.image_alt.trim(), case_study: form.case_study.trim(), team_contributions: form.team_contributions.trim(), gallery: form.gallery.map(x=>({url:x.url.trim(),alt:x.alt.trim()})),
        sort_order: Number(form.sort_order) || 0,
      };

      const result = editingId
        ? await supabase.from('projects').update(payload).eq('id', editingId).select('id')
        : await supabase.from('projects').insert(payload).select('id');

      if (result.error) throw result.error;
      if (!result.data?.length) {
        throw new Error('No project was saved. Check your admin permissions.');
      }

      resetForm();
      setMessage('Project saved successfully.');
      await loadProjects();
    } catch (err) {
      setError(err.message || 'Unable to save project.');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublished(project) {
    setBusyId(project.id);
    setError('');
    setMessage('');
    try {
      const { data, error: dbError } = await supabase
        .from('projects')
        .update({ is_published: !project.is_published, is_archived: false })
        .eq('id', project.id)
        .select('id');

      if (dbError) throw dbError;
      if (!data?.length) throw new Error('No project was updated.');
      await loadProjects();
    } catch (err) {
      setError(err.message || 'Unable to change publication status.');
    } finally {
      setBusyId(null);
    }
  }

  async function archiveProject(project) {
    if(!window.confirm(`Archive ${project.title}? It will be removed from public pages.`))return;
    setBusyId(project.id);setError('');
    try {const {data,error}=await supabase.from('projects').update({is_archived:true,is_published:false}).eq('id',project.id).select('id');if(error||!data?.length)throw error||new Error('No project updated');await loadProjects();}catch(e){setError(e.message);}finally{setBusyId(null);}
  }
  function duplicateProject(project) {editProject(project);setEditingId(null);setForm(prev=>({...prev,title:prev.title+' (copy)',slug:'',overview_url:'',is_archived:false,is_published:false,featured:false}));}
  function editGallery(index,field,value){setForm(prev=>({...prev,gallery:prev.gallery.map((g,i)=>i===index?{...g,[field]:value}:g)}));}
  async function logout() {
    setError('');
    const { error: logoutError } = await supabase.auth.signOut();
    if (logoutError) {
      setError(logoutError.message);
      return;
    }
    navigate('/admin/login', { replace: true });
  }

  return (
    <main className="container-custom py-12 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-playfair font-bold">Project Studio</h1>
        <button type="button" onClick={logout} className="underline">Logout</button>
      </div>

      <div className="kdh-project-toolbar"><button className="kdh-primary" onClick={()=>{resetForm();setEditorOpen(true);}}>+ New project</button><input className="kdh-search" placeholder="Search projects" value={search} onChange={e=>setSearch(e.target.value)}/>{['all','published','draft','archived'].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}</div>

      {error && <p role="alert" className="text-red-500">{error}</p>}
      {message && <p role="status" className="text-green-600">{message}</p>}

      {editorOpen && <section className="glass-card p-6 space-y-5">
        <h2 className="text-2xl font-semibold">
          {editingId ? 'Edit Project' : 'Add New Project'}
        </h2>

        <form onSubmit={saveProject} className="space-y-4">
          <label className="block">
            Project Title
            <input required className={inputClass} value={form.title}
              onChange={(event) => updateField('title', event.target.value)} />
          </label>

          <label className="block">
            Project Slug
            <input required disabled={Boolean(editingId)} className={inputClass}
              value={form.slug} placeholder="my-new-project"
              onChange={(event) => updateField('slug', event.target.value)} />
          </label>

          <label className="block">
            Description
            <textarea required rows={4} className={inputClass} value={form.description}
              onChange={(event) => updateField('description', event.target.value)} />
          </label>

          <label className="block">
            Technologies (comma-separated)
            <input className={inputClass} value={form.technologies}
              placeholder="React, JavaScript, CSS"
              onChange={(event) => updateField('technologies', event.target.value)} />
          </label>

          <label className="block">
            Project Image Path / URL
            <input className={inputClass} value={form.image_url}
              placeholder="/projects/example.png"
              onChange={(event) => updateField('image_url', event.target.value)} />
          </label>

          <div>
            <p className="mb-2 font-medium">Or upload a project image</p>
            <ProjectImageUpload onUploaded={(url) => updateField('image_url', url)} />
            {form.image_url && (
              <p className="mt-2 text-sm break-all text-gray-500">
                Selected image: {form.image_url}
              </p>
            )}
          </div>

          <label className="block">
            Live Project Link
            <input className={inputClass} value={form.live_url}
              onChange={(event) => updateField('live_url', event.target.value)} />
          </label>

          <label className="block">
            GitHub Link
            <input className={inputClass} value={form.github_url}
              onChange={(event) => updateField('github_url', event.target.value)} />
          </label>

          <label className="block">
            Overview Page Path
            <input className={inputClass} value={form.overview_url}
              onChange={(event) => updateField('overview_url', event.target.value)} />
          </label>

          <label className="block">
            Project Category
            <select className={inputClass} value={form.project_type}
              onChange={(event) => updateField('project_type', event.target.value)}>
              <option value="website">Website</option>
              <option value="web_app">Web App</option>
              <option value="ui_design">UI/UX Design</option>
              <option value="logo">Logo Design</option>
            </select>
          </label>

          <label className="block">
            Display Order
            <input type="number" className={inputClass} value={form.sort_order}
              onChange={(event) => updateField('sort_order', event.target.value)} />
          </label>

          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.featured}
              onChange={(event) => updateField('featured', event.target.checked)} />
            Featured Project
          </label>

          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.is_published} disabled={form.is_archived}
              onChange={(event) => updateField('is_published', event.target.checked)} />
            Publish Project
          </label>

          <section className="kdh-project-extra space-y-4 border rounded-xl p-4">
            <h3>Case study & team contributions</h3>
            <p className="text-sm">Public when published. Do not include confidential client information.</p>
            <label>Case study (goals, process, outcome)<textarea rows={7} maxLength={20000} className={inputClass} value={form.case_study} onChange={e=>updateField('case_study',e.target.value)}/></label>
            <label>Team credits & your individual contribution<textarea rows={5} maxLength={10000} className={inputClass} value={form.team_contributions} onChange={e=>updateField('team_contributions',e.target.value)}/></label>
            <label>Cover image alt description<input className={inputClass} maxLength={300} value={form.image_alt} onChange={e=>updateField('image_alt',e.target.value)}/></label>
            <h3>Project gallery</h3><p className="text-sm">Images are stored in your public media bucket. Draft image URLs are not private.</p>
            {form.gallery.map((g,i)=><div className="kdh-gallery-row" key={i}><label>Image URL<input className={inputClass} value={g.url} onChange={e=>editGallery(i,'url',e.target.value)}/></label><label>Image description (alt text)<input className={inputClass} maxLength={300} value={g.alt} onChange={e=>editGallery(i,'alt',e.target.value)}/></label><button type="button" disabled={saving} onClick={()=>setForm(p=>({...p,gallery:p.gallery.filter((_,j)=>j!==i)}))}>Remove from gallery</button></div>)}
            {form.gallery.length<15&&<><button className="kdh-primary" type="button" onClick={()=>setForm(p=>({...p,gallery:[...p.gallery,{url:'',alt:''}]}))}>+ Add image URL</button><ProjectImageUpload onUploaded={url=>setForm(p=>p.gallery.length>=15?p:{...p,gallery:[...p.gallery,{url,alt:''}]})}/></>}
            <details className="glass-card p-4"><summary>Preview draft content (local only)</summary><h3>{form.title||'Untitled project'}</h3><p className="kdh-public-case">{form.description}</p><p className="kdh-public-case">{form.case_study}</p><p className="kdh-public-case">{form.team_contributions}</p>{form.image_url&&validLink(form.image_url)&&<SkeletonImage variant="square" className="max-w-full rounded-lg" src={form.image_url} alt={form.image_alt||form.title}/>}</details>
            <h3>Search engine optimisation</h3>
            <label>Meta title ({form.seo_title.length}/60 suggested)<input maxLength={200} className={inputClass} value={form.seo_title} onChange={e=>updateField('seo_title',e.target.value)} placeholder={form.title+' | MasterCraft by Kyle'}/></label>
            <label>Meta description ({form.seo_description.length}/160 suggested)<textarea maxLength={500} rows={4} className={inputClass} value={form.seo_description} onChange={e=>updateField('seo_description',e.target.value)} placeholder={form.description}/></label>
            <div className="kdh-search-preview"><small>Illustrative Google preview</small><h3>{form.seo_title||form.title+' | MasterCraft by Kyle'}</h3><p>{form.seo_description||form.description}</p></div>
            <label><input type="checkbox" checked={form.is_archived} onChange={e=>setForm(p=>({...p,is_archived:e.target.checked,is_published:e.target.checked?false:p.is_published}))}/> Archived (not public)</label>
          </section>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={saving}
              className="bg-[#252422] text-white px-6 py-3 rounded-lg disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Project'}
            </button>
            <button type="button" onClick={resetForm} className="border rounded-lg px-6 py-3">
              Cancel
            </button>
          </div>
        </form>
      </section>}

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Manage Projects ({projects.length})</h2>
        {loading && <p>Loading projects...</p>}
        {!loading && projects.length === 0 && !error && <p>No projects found.</p>}

        {projects.filter(p => (filter==='all' || (filter==='archived' ? p.is_archived : filter==='published' ? p.is_published : !p.is_published && !p.is_archived)) && (p.title??'').toLowerCase().includes(search.toLowerCase())).map((project) => (
          <div key={project.id}
            className="glass-card p-5 flex flex-wrap justify-between items-center gap-4">
            <div>
              {project.image_url && validLink(project.image_url) && <SkeletonImage variant="thumb" src={project.image_url} alt="" loading="lazy" className="w-24 h-16 object-cover rounded-lg mb-3"/>}<h3 className="font-semibold">{project.title}</h3>
              <p className="text-sm text-gray-500">
                {project.is_archived ? 'Archived' : project.is_published ? 'Published' : 'Draft'}
              </p>
            </div>
            <div className="flex gap-3 flex-wrap">
              <button type="button" onClick={() => editProject(project)} className="underline">
                Edit
              </button>
              <button type="button" disabled={busyId === project.id}
                onClick={() => togglePublished(project)}
                className="underline disabled:opacity-50">
                {project.is_published ? 'Unpublish' : 'Publish'}
              </button>
              <button type="button" disabled={busyId===project.id} onClick={()=>duplicateProject(project)} className="underline">Duplicate as draft</button>
              {!project.is_archived&&<button type="button" disabled={busyId===project.id} onClick={()=>archiveProject(project)} className="underline">Archive</button>}
              {project.is_published && <a className="underline" href={`/project-overview/${encodeURIComponent(project.slug)}`} target="_blank" rel="noopener noreferrer">View live</a>}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
