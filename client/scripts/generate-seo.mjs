import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {loadEnv} from 'vite';
import {DEFAULT_SEO,projectSeo,safeWebUrl,validSlug} from '../src/lib/seoDefaults.js';
const env={...loadEnv('production',process.cwd(),'VITE_'),...process.env};
const origin=new URL(env.VITE_SITE_URL||'https://invalid.invalid');
if(origin.protocol!=='https:'||origin.hostname==='invalid.invalid'||origin.hostname==='localhost'||origin.pathname!=='/'||origin.search||origin.hash||origin.username||origin.password)throw new Error('Set VITE_SITE_URL to your actual HTTPS production origin (no path).');
const base=origin.origin;
const api=new URL(env.VITE_SUPABASE_URL||'https://invalid.invalid');
const key=env.VITE_SUPABASE_PUBLISHABLE_KEY;
if(api.protocol!=='https:'||api.username||api.password||api.pathname!=='/'||!key?.startsWith('sb_publishable_'))throw new Error('Configure your Supabase HTTPS URL and sb_publishable_ key. Never use a secret key.');
const headers={apikey:key};
async function query(table,params){
 const url=new URL(`/rest/v1/${table}`,api);Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v));
 const r=await fetch(url,{headers,signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error(`Unable to read ${table}: HTTP ${r.status}`);return r.json();
}
const [pages,projects]=await Promise.all([query('kdh_page_seo',{select:'path,title,description'}),(async()=>{const all=[];for(let offset=0;;offset+=500){const batch=await query('projects',{select:'slug,title,description,seo_title,seo_description,image_url',is_published:'eq.true',order:'slug.asc',limit:'500',offset:String(offset)});all.push(...batch);if(batch.length<500)return all;if(offset>=9500)throw new Error('Too many projects for this generator.');}})()]);
const entries=new Map(Object.entries(DEFAULT_SEO));
for(const p of pages)if(entries.has(p.path))entries.set(p.path,p);
for(const p of projects){if(!validSlug(p.slug))throw new Error('Invalid published project slug. Correct it before generating SEO.');entries.set('/project-overview/'+p.slug,projectSeo(p));}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=s=>JSON.stringify(s).replace(/</g,'\\u003c');
const root=resolve('dist');
const template=await readFile(resolve(root,'index.html'),'utf8');
// Strip prior generated head tags if regenerating on the same build.
const clean=template.replace(/<!-- KDH SEO START -->[\s\S]*?<!-- KDH SEO END -->/g,'').replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi,'').replace(/<meta\s+name="description"[^>]*>/gi,'');
if(!/<\/head>/i.test(clean))throw new Error('Invalid Vite HTML template.');
function markup(path,info,index){
 const url=new URL(path,base).href, image=index?safeWebUrl(info.image||env.VITE_OG_IMAGE,base):'';
 const m=(name,value,attr='name')=>`<meta ${attr}="${name}" content="${esc(value)}">`;
 return ['<!-- KDH SEO START -->',`<title>${esc(info.title)}</title>`,m('description',info.description),m('robots',index?'index,follow':'noindex,nofollow'),...(index?[`<link rel="canonical" href="${esc(url)}">`,m('og:title',info.title,'property'),m('og:description',info.description,'property'),m('og:type','website','property'),m('og:url',url,'property'),m('twitter:card',image?'summary_large_image':'summary'),...(image?[m('og:image',image,'property')]:[])]:[]),...(index&&path==='/'?[`<script id="kdh-seo-schema" type="application/ld+json">${json({'@context':'https://schema.org','@type':'WebSite',name:'MasterCraft by Kyle',url})}</script>`]:[]),'<!-- KDH SEO END -->'].join('\n');
}
async function page(path,info,index){const target=resolve(root,'.'+path,'index.html');await mkdir(dirname(target),{recursive:true});await writeFile(target,clean.replace(/<\/head>/i,()=>markup(path,info,index)+'\n</head>'));}
for(const [path,info] of entries)await page(path,info,true);
const privateRoutes=['/admin','/admin/login','/admin/forgot-password','/admin/reset-password','/admin/messages','/admin/skills','/admin/about','/admin/experience','/admin/reviews','/admin/media','/admin/enquiries','/admin/projects','/admin/security','/admin/activity','/admin/clients','/admin/seo','/client/login','/client/register','/client/forgot-password','/client/reset-password','/client/account','/client/workspace'];
for(const path of privateRoutes)await page(path,{title:'KDH | Private account',description:''},false);
await writeFile(resolve(root,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...entries.keys()].map(p=>`  <url><loc>${esc(new URL(p,base).href)}</loc></url>`).join('\n')+'\n</urlset>\n');
await writeFile(resolve(root,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
console.log(`Generated metadata HTML for ${entries.size} public and ${privateRoutes.length} private routes, sitemap.xml and robots.txt.`);
console.log('Deploy dist with route HTML served before SPA fallback; verify HTTP status and metadata on actual host. Rebuild before every regeneration.');
