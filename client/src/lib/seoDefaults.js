export const DEFAULT_SEO = {
  '/': {title:'MasterCraft by Kyle | Web Developer & Designer Cape Town',description:'Explore a Cape Town-based web development and multimedia design portfolio, including responsive websites, branding and digital projects.'},
  '/projects': {title:'Portfolio Projects | MasterCraft by Kyle',description:'Explore web applications, responsive websites, UI/UX design and brand identity projects.'},
  '/services': {title:'Web Development & Design Services | MasterCraft by Kyle',description:'Explore website development, web applications, redesigns and design services in Cape Town.'},
  '/request-project': {title:'Request a Project | MasterCraft by Kyle',description:'Request a project quotation or consultation for your website or design project.'},
  '/privacy': {title:'Privacy Notice | MasterCraft by Kyle',description:'Read how personal details submitted through the portfolio are handled.'},
  '/terms': {title:'Service & Booking Terms | MasterCraft by Kyle',description:'Read the terms for requesting project quotes and consultations.'}
};
export function safeWebUrl(value, base) {
  if(typeof value!=='string' || !value.trim() || !/^(https?:\/\/|\/)/i.test(value) || value.includes('\\') || value.startsWith('//')) return '';
  try {const u=new URL(value,base);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}
}
export function projectSeo(row){return {title:row.seo_title?.trim() || `${row.title} | MasterCraft by Kyle`,description:row.seo_description?.trim() || String(row.description||'').slice(0,500),image:row.image_url||''};}
export const validSlug=s=>typeof s==='string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length<=150;
