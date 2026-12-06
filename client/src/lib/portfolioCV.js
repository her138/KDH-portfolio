import { supabase } from './supabase';
export const CV_BUCKET = 'portfolio-cv';
export const MAX_CV_BYTES = 5 * 1024 * 1024;
export function safeCVUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  const url = value.trim();
  try {
    if (url.startsWith('/') && !url.startsWith('//') && !url.includes('\\')) return new URL(url, window.location.origin).origin === window.location.origin ? url : '';
    const parsed = new URL(url); return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.href : '';
  } catch { return ''; }
}
export function managedCVPath(value) {
  const base = supabase.storage.from(CV_BUCKET).getPublicUrl('').data.publicUrl.replace(/\/$/, '') + '/';
  if (typeof value !== 'string' || !value.startsWith(base)) return null;
  const path = value.slice(base.length);
  return /^cv\/[a-f0-9-]{36}\.pdf$/.test(path) ? path : null;
}
export async function uploadCV(file) {
  if (!(file instanceof File) || (file.type && file.type !== 'application/pdf') || !file.name.toLowerCase().endsWith('.pdf')) throw new Error('Choose a PDF document.');
  if (!file.size || file.size > MAX_CV_BYTES) throw new Error('PDF must be 5 MB or smaller.');
  if (new TextDecoder().decode(await file.slice(0,5).arrayBuffer()) !== '%PDF-') throw new Error('The file does not have a valid PDF header.');
  const path = `cv/${crypto.randomUUID()}.pdf`;
  const {error} = await supabase.storage.from(CV_BUCKET).upload(path,file,{upsert:false,contentType:'application/pdf',cacheControl:'60'});
  if(error) throw error;
  return {path,url:supabase.storage.from(CV_BUCKET).getPublicUrl(path).data.publicUrl};
}
