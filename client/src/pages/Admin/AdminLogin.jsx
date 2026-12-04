
import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Turnstile } from '@marsidev/react-turnstile';
import './AdminAuth.css';
import { supabase } from '../../lib/supabase';

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const siteKey = import.meta.env.VITE_AUTH_TURNSTILE_SITE_KEY;
  const [token,setToken]=useState('');
  const [attempt,setAttempt]=useState(0);
  const [show,setShow]=useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e) {
    e.preventDefault();
    if (loading || (siteKey && !token)) return;
    setLoading(true);
    setError('');

    try {
      const { error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
          ...(siteKey ? {options:{captchaToken:token}} : {}),
        });

      if (loginError) throw loginError;

      const { data: isAdmin, error: accessError } =
        await supabase.rpc('kdh_is_admin_identity');

      if (accessError || isAdmin !== true) {
        await supabase.auth.signOut();
        throw new Error('This account is not authorised.');
      }

      navigate('/admin', { replace: true });
    } catch (err) {
      setError('Unable to sign in. Check your credentials or request password recovery.');
    } finally {
      setLoading(false);
      setToken('');setAttempt(x=>x+1);
    }
  }

  return (
    <main className="kdh-auth">
      <form
        onSubmit={handleLogin}
        className="kdh-auth-card"
      >
        <h1 className="text-3xl font-playfair font-semibold">
          KDH Admin Login
        </h1>

        <p className="text-sm text-gray-500">
          Sign in to manage your portfolio.
        </p>

        <div>
          <label htmlFor="admin-email" className="block mb-2">
            Email
          </label>
          <input
            id="admin-email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-3 rounded-lg border text-black"
          />
        </div>

        <div>
          <label htmlFor="admin-password" className="block mb-2">
            Password
          </label>
          <input
            id="admin-password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-3 rounded-lg border text-black"
          />
        </div>

        <button type="button" onClick={()=>setShow(v=>!v)}>{show?"Hide":"Show"} password</button>
        <Link to="/admin/forgot-password">Forgot password?</Link>
        {location.state?.passwordChanged && <p role="status">Password updated. Please sign in again.</p>}
        {siteKey && <Turnstile key={attempt} siteKey={siteKey} onSuccess={setToken} onExpire={()=>setToken('')} onError={()=>setToken('')} />}
        {error && (
          <p role="alert" className="text-red-500 text-sm">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || Boolean(siteKey && !token)}
          className="kdh-auth-primary"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
    </main>
  );
}
