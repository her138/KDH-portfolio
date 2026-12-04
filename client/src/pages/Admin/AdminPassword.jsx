import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Turnstile } from '@marsidev/react-turnstile';
import { supabase } from '../../lib/supabase';
import './AdminAuth.css';
const siteKey = import.meta.env.VITE_AUTH_TURNSTILE_SITE_KEY;
export function AdminForgotPassword() {
  const [email,setEmail]=useState(''); const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState(''); const [token,setToken]=useState(''); const [attempt,setAttempt]=useState(0);
  const reduced=useReducedMotion();
  async function submit(e) {
    e.preventDefault(); if(busy || (siteKey && !token))return;
    setBusy(true);setMessage('');
    try {
      const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{
        redirectTo: `${window.location.origin}/admin/reset-password`, ...(siteKey?{captchaToken:token}:{})
      });
      if(error) setMessage('Unable to request recovery right now. Please try again later.');
      else setMessage('If this account is eligible, a password recovery email will be sent. Check your inbox and spam folder.');
    } catch {setMessage('Unable to request recovery right now. Please try again later.');}
    finally {setBusy(false);setToken('');setAttempt(x=>x+1);}
  }
  return <main className="kdh-auth"><motion.form className="kdh-auth-card" onSubmit={submit} initial={reduced?false:{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={reduced?{duration:0}:{type:'spring',stiffness:260,damping:22}}><span className="kdh-auth-brand">KDH<span>.</span></span><h1>Recover your account</h1><p>Enter your email to request a secure password reset link.</p><label htmlFor="recovery-email">Email address</label><input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/>{siteKey&&<Turnstile key={attempt} siteKey={siteKey} onSuccess={setToken} onExpire={()=>setToken('')} onError={()=>setToken('')}/>}<button className="kdh-auth-primary" disabled={busy||Boolean(siteKey&&!token)}>{busy?'Sending…':'Send recovery email'}</button>{message&&<p role="status">{message}</p>}<Link to="/admin/login">Back to sign in</Link></motion.form></main>;
}
export function AdminResetPassword() {
  const [status,setStatus]=useState('loading'); const [password,setPassword]=useState(''); const [confirm,setConfirm]=useState('');const [show,setShow]=useState(false);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');const navigate=useNavigate();
  useEffect(()=>{
    let active=true;
    // getSession waits for the client to process the recovery redirect; getUser verifies identity with Auth.
    async function verify(){try {const {data:{session},error:sessionError}=await supabase.auth.getSession();if(!session||sessionError){if(active)setStatus('denied');return;}const {data:{user},error}=await supabase.auth.getUser();const {data:admin,error:roleError}=await supabase.rpc('kdh_is_admin_identity');if(active)setStatus(user&&!error&&!roleError&&admin===true?'ready':'denied');}catch{if(active)setStatus('denied');}}
    verify();return()=>{active=false};
  },[]);
  async function submit(e){e.preventDefault();if(busy||status!=='ready')return;setMessage('');if(password.length<12||password!==confirm){setMessage('Use at least 12 characters and ensure both passwords match.');return;}setBusy(true);try{const {error}=await supabase.auth.updateUser({password});if(error)throw error;setPassword('');setConfirm('');const {error:logoutError}=await supabase.auth.signOut({scope:'global'});if(logoutError){setStatus('complete');setMessage('Password changed. Global sign-out could not be confirmed; sign out before continuing.');}else navigate('/admin/login',{replace:true,state:{passwordChanged:true}});}catch(err){setMessage(err.message||'Password update failed. Request a new recovery link if needed.');}finally{setBusy(false);}}
  return <main className="kdh-auth"><section className="kdh-auth-card"><span className="kdh-auth-brand">KDH<span>.</span></span><h1>Set a new password</h1>{status==='loading'?<p role="status">Verifying your session…</p>:status==='denied'?<><p role="alert">No valid administrator session. Open a fresh recovery link or sign in.</p><Link to="/admin/forgot-password">Request a recovery email</Link></>:status==='complete'?<><p role="status">{message}</p><button onClick={async()=>{const {error}=await supabase.auth.signOut({scope:'global'});if(!error)navigate('/admin/login',{replace:true});else setMessage('Sign-out failed. Please try again.');}}>Sign out</button></>:<form onSubmit={submit}><p>Choose a unique password of at least 12 characters.</p><label htmlFor="new-password">New password</label><input id="new-password" type={show?'text':'password'} autoComplete="new-password" minLength={12} required value={password} onChange={e=>setPassword(e.target.value)}/><label htmlFor="confirm-password">Confirm password</label><input id="confirm-password" type={show?'text':'password'} autoComplete="new-password" minLength={12} required value={confirm} onChange={e=>setConfirm(e.target.value)}/><button type="button" onClick={()=>setShow(s=>!s)}>{show?'Hide':'Show'} passwords</button>{message&&<p role="alert">{message}</p>}<button className="kdh-auth-primary" disabled={busy}>{busy?'Saving…':'Update password and sign out'}</button></form>}<Link to="/admin/login">Back to sign in</Link></section></main>;
}
