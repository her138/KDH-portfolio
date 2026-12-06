export const projectTypeLabel = (type) => ({ web_app: 'Web App', website: 'Website', ui_design: 'UI/UX', ui_ux: 'UI/UX', logo: 'Logo Design' })[type] ?? 'Project';
export const cleanTechnologies = (items) => Array.isArray(items) ? [...new Set(items.filter(item => typeof item === 'string').map(item => item.trim()).filter(Boolean))] : [];
