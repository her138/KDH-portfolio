import { SkeletonImage, LoadingSkeleton } from './KDHSkeleton';
// src/components/Projects.jsx
import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiArrowRight, FiEye, FiX } from 'react-icons/fi';
import GlassButton from './GlassButton';
import ViewportDialog from './ViewportDialog';
import { cleanTechnologies, projectTypeLabel } from '../lib/projectPresentation';

const filterTypes = [
  { label: 'All', value: 'all' },
  { label: 'Web Apps', value: 'web_app' },
  { label: 'Websites', value: 'website' },
  { label: 'UI/UX', value: 'ui_design' },
  { label: 'Logo', value: 'logo' },
];

// Only open normal web links or safe local paths from project records.
const isSafeProjectLink = (value) =>
  typeof value === 'string' &&
  (/^https?:\/\//i.test(value.trim()) ||
    (value.trim().startsWith('/') && !value.trim().startsWith('//')));

const Projects = () => {
  const navigate = useNavigate();

  const [selectedProject, setSelectedProject] = useState(null);
  const [filter, setFilter] = useState('all');
  const [projectsData, setProjectsData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProjects() {
      const { data, error } = await supabase
        .from('projects')
        .select('id, title, slug, description, technologies, image_url, image_alt, github_url, live_url, overview_url, project_type, featured, sort_order, created_at')
        .eq('is_published', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) {
        console.error('Homepage projects:', error);
        setLoadError(error.message);
        setProjectsData([]);
      } else {
        const updated = (data ?? []).map((project) => ({
          _id: project.id,
          title: project.title,
          description: project.description ?? '',
          software: cleanTechnologies(project.technologies),
          image: project.image_url ?? '',
          imageAlt: project.image_alt || project.title,
          slug: project.slug,
          projectUrl: project.live_url ?? '',
          overviewUrl: project.overview_url ?? '',
          projectType: project.project_type === 'ui_ux'
            ? 'ui_design' : (project.project_type ?? 'website'),
          github: project.github_url ?? '',
          featured: Boolean(project.featured),
        }));

        setProjectsData(updated);
        setSelectedProject((current) =>
          current ? (updated.find((p) => p._id === current._id) ?? null) : null
        );
        setLoadError('');
      }
      setIsLoading(false);
    }

    const onFocus = () => { void loadProjects(); };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void loadProjects();
    };

    void loadProjects();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);


  const filteredProjects =
    filter === 'all'
      ? projectsData
      : projectsData.filter((project) => project.projectType === filter);

  const displayedProjects = [...filteredProjects].sort((a,b)=>Number(b.featured)-Number(a.featured)).slice(0, 6);

  const openProject = (url) => {
    if (!isSafeProjectLink(url)) return;

    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <section id="projects" className="section-padding">
      <div className="container-custom">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <span className="section-title block text-center mb-4">
            PROJECTS
          </span>

          <h2 className="font-playfair text-4xl font-semibold text-center mb-4">
            Selected Work
          </h2>
          <p className="text-center text-[#403D39] dark:text-[#B0B0B0] max-w-2xl mx-auto mb-12">
            A selection of websites, applications and design work. Open a project to learn more about the build and technologies used.
          </p>

          <div className="flex flex-wrap justify-center gap-3 mb-12">
            {filterTypes.map((type) => (
              <GlassButton
                key={type.value}
                onClick={() => setFilter(type.value)}
                className={filter === type.value ? 'active-filter' : ''}
              >
                {type.label}
              </GlassButton>
            ))}
          </div>

          {isLoading && <LoadingSkeleton variant="cards" label="Loading projects"/>}
          {loadError && <p role="alert" className="text-center mb-6 text-red-500">Could not load projects: {loadError}</p>}
          {!isLoading && !loadError && projectsData.length === 0 && (
            <p className="text-center mb-6">No published projects yet.</p>
          )}

          <div className="grid-system kdh-selected-track" role="region" aria-label="Selected projects" tabIndex={0}>
            {displayedProjects.map((project, index) => (
              <motion.div
                key={project._id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="col-span-12 md:col-span-6 lg:col-span-4 kdh-selected-slide"
              >
                <div
                  className="project-card kdh-selected-card group cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#EB5E28]"
                  role="button"
                  tabIndex={0}
                  aria-label={`View details for ${project.title}`}
                  onClick={() => setSelectedProject(project)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedProject(project);
                    }
                  }}
                >
                  <div className="relative overflow-hidden rounded-xl">
                    {project.image ? (
                      <SkeletonImage variant="square"
                        src={project.image}
                        alt={project.imageAlt}
                        loading="lazy"
                        className="project-image"
                      />
                    ) : (
                      <div className="project-image kdh-empty-square flex items-center justify-center bg-[#CCC5B9]/30 dark:bg-[#333] text-[#403D39] dark:text-[#B0B0B0]">
                        Project preview coming soon
                      </div>
                    )}

                    <div className="absolute inset-0 bg-[#252422]/0 group-hover:bg-[#252422]/40 transition-all duration-300 flex items-center justify-center">
                      <FiEye className="text-[#FFFCF2] opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-4 group-hover:translate-y-0 icon-lg" />
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-4 mb-3 mt-6">
                    <h3 className="text-xl font-playfair font-semibold text-[#252422] dark:text-[#EDEDED]">
                      {project.title}
                    </h3>

                    <span className="kdh-category-badge">{projectTypeLabel(project.projectType)}</span>
                  </div>

                  <p className="text-[#403D39] dark:text-[#B0B0B0] text-sm mb-4 line-clamp-2">
                    {project.description}
                  </p>

                  {project.software.length > 0 && <div className="flex flex-wrap gap-2">
                    {project.software.slice(0, 2).map((tech) => (
                      <span key={tech} className="tech-tag text-xs">
                        {tech}
                      </span>
                    ))}

                    {project.software.length > 2 && (
                      <span className="tech-tag text-xs">
                        +{project.software.length - 2}
                      </span>
                    )}
                  </div>}
                </div>
              </motion.div>
            ))}
          </div>

          <div className="projects-view-more">
            <GlassButton
              onClick={() => navigate('/projects')}
              icon={FiArrowRight}
            >
              View More Projects
            </GlassButton>
          </div>
        </motion.div>
      </div>

      {selectedProject && (
        <ViewportDialog className="kdh-project-dialog" labelledBy="kdh-project-dialog-title" onDismiss={() => setSelectedProject(null)}>
          <div className="kdh-project-dialog-heading">
            <h3 id="kdh-project-dialog-title">{selectedProject.title}</h3>
            <button type="button" className="kdh-dialog-close" aria-label="Close project details" onClick={() => setSelectedProject(null)}><FiX size={22}/></button>
          </div>
          <div className="kdh-project-dialog-body grid md:grid-cols-2 gap-6">
            {selectedProject.image ? <SkeletonImage variant="square" src={selectedProject.image} alt={selectedProject.imageAlt} className="w-full img-rounded" /> : <div className="kdh-empty-square rounded-xl flex items-center justify-center bg-[#CCC5B9]/30 dark:bg-[#333]">Project preview coming soon</div>}
            <div className="space-y-5 min-w-0">
              <div><h4 className="text-sm font-medium mb-2">Description</h4><p>{selectedProject.description}</p></div>
              {selectedProject.software.length > 0 && <div><h4 className="text-sm font-medium mb-2">Technologies</h4><div className="flex flex-wrap gap-2">{selectedProject.software.map(tech => <span key={tech} className="tech-tag text-sm">{tech}</span>)}</div></div>}
            </div>
          </div>
          <div className="kdh-project-dialog-actions">
            {isSafeProjectLink(selectedProject.projectUrl) && <GlassButton onClick={() => openProject(selectedProject.projectUrl)}>View Project</GlassButton>}
            {selectedProject.slug && <GlassButton onClick={() => { const slug = selectedProject.slug; setSelectedProject(null); navigate(`/project-overview/${encodeURIComponent(slug)}`); }}>Project Overview</GlassButton>}
          </div>
        </ViewportDialog>
      )}
    </section>
  );
};

export default Projects;