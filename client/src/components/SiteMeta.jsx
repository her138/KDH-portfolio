import {useEffect} from 'react';
import {useLocation} from 'react-router-dom';
import {supabase} from '../lib/supabase';
import {DEFAULT_SEO,projectSeo,safeWebUrl,validSlug} from '../lib/seoDefaults';
function meta(key,value,attr='name'){
 let e=document.head.querySelector(`meta[${attr}="${key}"]`);
 if(!value){e?.remove();return;} if(!e){e=document.createElement('meta');e.setAttribute(attr,key);document.head.appendChild(e);} e.content=value;
}
export default function SiteMeta(){
 const {pathname}=useLocation();
 useEffect(()=>{
  let active=true;
  const path=pathname.replace(/\/$/,'')||'/';
  const base=safeWebUrl(import.meta.env.VITE_SITE_URL,window.location.origin)||window.location.origin;
  const canonical=new URL(path,base).href;
  const match=path.match(/^\/project-overview\/([^/]+)$/);
  function apply(info,index){
   if(!active)return;
   document.title=info.title;meta('description',info.description);meta('robots',index?'index,follow':'noindex,nofollow');
   meta('og:title',info.title,'property');meta('og:description',info.description,'property');meta('og:type','website','property');meta('og:url',index?canonical:'','property');
   const image=index?safeWebUrl(info.image||import.meta.env.VITE_OG_IMAGE,base):'';
   meta('og:image',image,'property');meta('twitter:card',image?'summary_large_image':'summary');
   let link=document.head.querySelector('link[rel="canonical"]');
   if(index){if(!link){link=document.createElement('link');link.rel='canonical';document.head.appendChild(link);}link.href=canonical;}else link?.remove();
   let schema=document.getElementById('kdh-seo-schema');schema?.remove();
   if(index&&path==='/'){schema=document.createElement('script');schema.type='application/ld+json';schema.id='kdh-seo-schema';schema.textContent=JSON.stringify({'@context':'https://schema.org','@type':'WebSite',name:'MasterCraft by Kyle',url:canonical});document.head.appendChild(schema);}
  }
  async function load(){
   if(Object.hasOwn(DEFAULT_SEO,path)){
    apply(DEFAULT_SEO[path],true);
    const {data,error}=await supabase.from('kdh_page_seo').select('title,description').eq('path',path).maybeSingle();
    if(!error&&data)apply(data,true);
   }else if(match&&validSlug(match[1])){
    // Clear inherited private-route metadata on client navigation, while preserving static project head on direct load.
    if(document.head.querySelector('link[rel="canonical"]')?.href!==canonical){apply({title:'Project case study | MasterCraft by Kyle',description:'Explore a portfolio project.'},true);}
    const {data,error}=await supabase.from('projects').select('title,description,seo_title,seo_description,image_url').eq('slug',match[1]).eq('is_published',true).maybeSingle();
    if(!error&&data)apply(projectSeo(data),true);else apply({title:'Project unavailable | MasterCraft by Kyle',description:''},false);
   }else apply({title:'KDH | Account or unavailable page',description:''},false);
  }
  load().catch(()=>apply({title:'MasterCraft by Kyle',description:''},false));
  return()=>{active=false;};
 },[pathname]);return null;
}
