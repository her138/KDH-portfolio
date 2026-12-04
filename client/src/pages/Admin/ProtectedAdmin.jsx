import React,{useEffect,useState} from 'react';
import {Navigate} from 'react-router-dom';
import AdminWorkspace from './AdminWorkspace';
import {supabase} from '../../lib/supabase';
import './AdminAuth.css';

function Challenge({factors,onVerified}){
  const [factor,setFactor]=useState(factors[0]?.id||'');
  const [code,setCode]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  async function verify(e){e.preventDefault();if(busy||!factor||!/^\d{6}$/.test(code))return;setBusy(true);setError('');try{const {error}=await supabase.auth.mfa.challengeAndVerify({factorId:factor,code});if(error)throw error;onVerified();}catch{setError('Verification failed. Check the current code and try again.');}finally{setBusy(false);setCode('');}}
  return <main className="kdh-auth"><form className="kdh-auth-card" onSubmit={verify}><h1>Two-step verification</h1><p>Enter the six-digit code from your authenticator app.</p>{factors.length>1&&<label>Authenticator<select value={factor} onChange={e=>setFactor(e.target.value)}>{factors.map((f,i)=><option key={f.id} value={f.id}>{f.friendly_name||`Authenticator ${i+1}`}</option>)}</select></label>}<label>Verification code<input autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/></label><button className="kdh-auth-primary" disabled={busy||!factor||code.length!==6}>{busy?'Verifying…':'Verify and continue'}</button>{error&&<p role="alert">{error}</p>}<button type="button" onClick={()=>supabase.auth.signOut({scope:'local'}).then(({error})=>{if(error)setError('Sign out failed. Please retry.');})}>Sign out</button></form></main>;
}
export default function ProtectedAdmin({children}){
  const [state,setState]=useState({kind:'loading'});const [revision,setRevision]=useState(0);
  useEffect(()=>{let live=true,seq=0,timer;const update=(n,v)=>{if(live&&n===seq)setState(v);};
    async function verify(){const n=++seq;try{const {data:{user},error}=await supabase.auth.getUser();if(error||!user){update(n,{kind:'denied'});return;}const {data:identity,error:identityError}=await supabase.rpc('kdh_is_admin_identity');if(identityError)throw identityError;if(identity!==true){update(n,{kind:'denied'});return;}const {data:aal,error:aalError}=await supabase.auth.mfa.getAuthenticatorAssuranceLevel();if(aalError)throw aalError;if(aal.nextLevel==='aal2'&&aal.currentLevel!=='aal2'){const {data,error}=await supabase.auth.mfa.listFactors();if(error)throw error;const factors=(data.totp||[]).filter(f=>f.status==='verified');if(!factors.length)throw Error('No supported factor');update(n,{kind:'challenge',factors});return;}const {data:allowed,error:accessError}=await supabase.rpc('is_portfolio_admin');if(accessError||allowed!==true)throw Error('Access requires additional verification');update(n,{kind:'allowed'});}catch{update(n,{kind:'error'});}}
    verify();const {data:{subscription}}=supabase.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'){++seq;clearTimeout(timer);if(live)setState({kind:'denied'});}else if(['SIGNED_IN','USER_UPDATED','TOKEN_REFRESHED','MFA_CHALLENGE_VERIFIED'].includes(event)){clearTimeout(timer);timer=setTimeout(verify,0);}});return()=>{live=false;clearTimeout(timer);subscription.unsubscribe();};
  },[revision]);
  if(state.kind==='denied')return <Navigate to="/admin/login" replace/>;
  if(state.kind==='loading')return <main className="p-8" role="status">Checking administrator access…</main>;
  if(state.kind==='challenge')return <Challenge factors={state.factors} onVerified={()=>{setState({kind:'loading'});setRevision(n=>n+1);}}/>;
  if(state.kind==='error')return <main className="kdh-auth"><section className="kdh-auth-card"><h1>Access could not be verified</h1><p>Check your connection and Batch 07 database setup.</p><button onClick={()=>{setState({kind:'loading'});setRevision(n=>n+1);}}>Retry</button><button onClick={()=>supabase.auth.signOut({scope:'local'})}>Sign out</button></section></main>;
  return <AdminWorkspace>{children}</AdminWorkspace>;
}
