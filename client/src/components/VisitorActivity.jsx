import React, {useEffect,useState} from 'react';
import {useLocation,Link} from 'react-router-dom';
import {supabase} from '../lib/supabase';
const CONSENT='kdh-analytics-consent-v1', SESSION='kdh-analytics-session-v1';
function read(){try{return localStorage.getItem(CONSENT)||'';}catch{return 'no';}}
export default function VisitorActivity(){
 const {pathname}=useLocation(); const [choice,setChoice]=useState(read);const [open,setOpen]=useState(false);
 const blocked=navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
 function choose(v){try{localStorage.setItem(CONSENT,v);if(v!=='yes')sessionStorage.removeItem(SESSION);}catch{v='no';}setChoice(v);setOpen(false);}
 useEffect(()=>{if(blocked||choice!=='yes'||pathname.startsWith('/admin'))return;
  try{let id=sessionStorage.getItem(SESSION);if(!id){id=crypto.randomUUID();sessionStorage.setItem(SESSION,id);}void supabase.rpc('kdh_record_visit',{p_session:id,p_page:pathname}).then(()=>{},()=>{});}catch{/* analytics must never block browsing */}
 },[pathname,choice,blocked]);
 if(blocked||pathname.startsWith('/admin'))return null;
 return <div className="fixed bottom-4 left-4 z-40 max-w-[calc(100vw-2rem)] text-sm text-[#252422] dark:text-[#FFFCF2]">{(!choice||open)?<section className="glass-card p-4 max-w-sm shadow-xl border border-[#CCC5B9] dark:border-[#403D39]" aria-label="Optional visitor analytics"><strong>Website analytics</strong><p className="my-2">Allow optional visit statistics? If signed in, your account may be associated with pages you visit. No raw IP addresses are saved by this feature. <Link className="underline" to="/privacy">Privacy notice</Link>.</p><div className="flex gap-2 flex-wrap"><button className="border rounded-lg px-3 py-2" onClick={()=>choose('no')}>Decline</button><button className="bg-[#EB5E28] text-[#252422] rounded-lg px-3 py-2 font-semibold" onClick={()=>choose('yes')}>Allow analytics</button></div></section>:<button className="glass-card px-3 py-1 text-xs" onClick={()=>setOpen(true)}>Privacy choices</button>}</div>;
}
