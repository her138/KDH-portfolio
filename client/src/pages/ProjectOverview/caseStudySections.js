// Convert CMS case-study text into safe, independently styled sections.
// No HTML is interpreted; the original text stays in Supabase.
const knownHeadings = new Set([
  'project overview','overview','project scope','scope','objective','objectives','goals',
  'design process','development process','process','challenges & solutions','challenges and solutions',
  'challenges','brand elements','brand identity','brand direction','visual identity','design direction',
  'web design','interface design','technical implementation','architecture','technology stack',
  'modernisation and deployment','deployment','outcome','results','key takeaways','takeaways',
  'team members','team credits','my individual contribution','individual contribution','my contribution',
  'project background','background','concept','applications','design concept','logo design',
  'design approach','visual applications','project goals','deliverables','tools used','final outcome',
  'branding','research','development','testing','security','implementation','project objective'
]);
const headingText = line => line.replace(/^#{1,6}\s+/, '').replace(/^\*\*(.*?)\*\*$/, '$1').replace(/:$/, '').trim();
const isNested = title => /^(problem|solution)(?:\s+\d+)?$/i.test(title);
export function splitCaseStudy(value, fallback = 'Project case study') {
  if (typeof value !== 'string' || !value.trim()) return [];
  const sections = [];
  let title = fallback, lines = [];
  const flush = () => { const body = lines.join('\n').trim(); if (body) sections.push({ title, body }); lines = []; };
  for (const line of value.replace(/\r\n?/g,'\n').split('\n')) {
    const clean = line.trim();
    const candidate = headingText(clean);
    const heading = /^#{1,6}\s+/.test(clean) || /^\*\*[^*]+\*\*$/.test(clean) || knownHeadings.has(candidate.toLowerCase());
    if (heading && !isNested(candidate)) { flush(); title = candidate || fallback; }
    else lines.push(line);
  }
  flush();
  return sections;
}
export function caseStudyBlocks(value) {
  const blocks = [];
  let paragraph = [], list = [];
  const flushP = () => { if (paragraph.length) blocks.push({ type:'paragraph', text:paragraph.join(' ') }); paragraph=[]; };
  const flushL = () => { if (list.length) blocks.push({ type:'list', items:list }); list=[]; };
  for (const line of value.split('\n')) {
    const clean = line.trim();
    if (!clean) { flushP(); flushL(); continue; }
    const bullet = clean.match(/^(?:[-*•]\s+|\d+[.)]\s+)(.+)$/);
    if (bullet) { flushP(); list.push(bullet[1]); continue; }
    flushL();
    const label = headingText(clean);
    if (/^#{1,6}\s+/.test(clean) || /^\*\*[^*]+\*\*$/.test(clean) || isNested(label)) {
      flushP(); blocks.push({type:'heading', text:label});
    } else paragraph.push(clean);
  }
  flushP(); flushL();
  return blocks;
}
