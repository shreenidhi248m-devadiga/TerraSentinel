import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Map,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  User
} from 'lucide-react';
import './auth.css';
import { getSupabaseClient, isSupabaseConfigured } from './auth-client.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PROFILE_STORAGE_KEY = 'terrasentinel-demo-profile';
const LOCAL_ACCOUNTS_KEY = 'terrasentinel-local-accounts';
const DEMO_EMAIL = 'demo@terrasentinel.ai';
const DEMO_PASSWORD = 'TerrainDemo2026!';

function formatNameFromEmail(email) {
  const localPart = String(email || '').split('@')[0] || 'Workspace analyst';
  const words = localPart.replace(/[._-]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 'Workspace analyst';
  return words.slice(0, 2).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function saveLocalWorkspaceProfile(name, email, password = '') {
  try {
    const trimmedEmail = String(email || '').trim();
    const normalizedEmail = trimmedEmail.toLowerCase();
    if (!normalizedEmail) return { ok: false, error: 'Email address is required.' };
    const existing = JSON.parse(window.localStorage.getItem(LOCAL_ACCOUNTS_KEY) || '{}');
    if (normalizedEmail === DEMO_EMAIL || existing[normalizedEmail]) {
      return { ok: false, error: 'An account already exists for this email. Try signing in instead.' };
    }
    const displayName = String(name || '').trim() || formatNameFromEmail(normalizedEmail);
    existing[normalizedEmail] = { name: displayName, email: trimmedEmail, password };
    window.localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(existing));
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ name: displayName, email: trimmedEmail }));
    return { ok: true };
  } catch (error) {
    console.warn('Could not save local workspace profile.', error);
    return { ok: false, error: 'Could not save account in browser storage.' };
  }
}

function authenticateLocalWorkspaceProfile(email, password) {
  try {
    const trimmedEmail = String(email || '').trim();
    const normalizedEmail = trimmedEmail.toLowerCase();
    if (!normalizedEmail) return { ok: false, error: 'Email address is required.' };
    if (normalizedEmail === DEMO_EMAIL) {
      if (password !== DEMO_PASSWORD) {
        return { ok: false, error: 'Email or password is incorrect.' };
      }
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ name: 'Demo analyst', email: DEMO_EMAIL }));
      return { ok: true };
    }
    const existing = JSON.parse(window.localStorage.getItem(LOCAL_ACCOUNTS_KEY) || '{}');
    const saved = existing[normalizedEmail];
    if (!saved || saved.password !== password) {
      return { ok: false, error: 'Email or password is incorrect.' };
    }
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ name: saved.name, email: saved.email || trimmedEmail }));
    return { ok: true };
  } catch (error) {
    console.warn('Could not read local workspace profile.', error);
    return { ok: false, error: 'Could not verify credentials in browser storage.' };
  }
}

function getAuthErrorMessage(error) {
  const message = error && typeof error.message === 'string' ? error.message.toLowerCase() : '';
  if (message.includes('invalid login credentials')) return 'Email or password is incorrect.';
  if (message.includes('email not confirmed')) {
    return 'Confirm your email address using the link sent by email, then try again.';
  }
  if (message.includes('already registered')) {
    return 'An account already exists for this email. Try signing in instead.';
  }
  if (message.includes('rate limit')) return 'Too many attempts. Wait a little while, then try again.';
  if (message.includes('network') || message.includes('fetch')) {
    return 'Could not reach the authentication service. Check your connection and try again.';
  }
  return error && error.message ? error.message : 'The authentication request could not be completed.';
}

function BrandLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-[#0E2219] shadow-lg ${
          compact ? 'h-9 w-9' : 'h-10 w-10'
        }`}
      >
        <svg viewBox="0 0 36 36" fill="none" className={compact ? 'h-8 w-8' : 'h-9 w-9'} aria-hidden="true">
          <path d="M18 5.2L28.5 9.6V17.4C28.5 23.8 24 28.9 18 31C12 28.9 7.5 23.8 7.5 17.4V9.6L18 5.2Z" fill="#132D21" stroke="rgba(110,231,183,0.28)" strokeWidth="1.15" />
          <path d="M9.6 22.8L15.4 13.8L19.6 19.6L22.6 15.6L26.4 22.8H9.6Z" fill="#10B981" fillOpacity="0.28" />
          <path d="M9.6 22.8L15.4 13.8L19.6 19.6L22.6 15.6L26.4 22.8" stroke="#34D399" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.2 25.4C15.2 24.4 16.5 22.1 18.6 21.8C20.5 21.5 22.1 23 24.4 21.2" stroke="#FCFBF8" strokeWidth="1.55" strokeLinecap="round" />
          <circle cx="22.6" cy="11.2" r="1.8" fill="#34D399" />
          <path d="M19.8 9.2A4.4 4.4 0 0 1 25.4 9.2" stroke="#6EE7B7" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </div>
      <div>
        <div className={`font-display font-bold leading-none tracking-[-0.02em] ${compact ? 'text-sm text-[var(--auth-ink)]' : 'text-[17px] text-white'}`}>
          TerraSentinel
        </div>
        <div
          className={`font-mono-label mt-1 text-[9.5px] font-medium uppercase tracking-[0.18em] ${
            compact ? 'text-[var(--auth-muted)]' : 'text-[#9EC4B0]'
          }`}
        >
          Western Ghats
        </div>
      </div>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, error, autoComplete, placeholder }) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-[var(--auth-ink)]">
        {label}
      </label>
      <div className="relative">
        <LockKeyhole
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--auth-subtle)]"
        />
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`auth-input h-10 w-full rounded-lg border pl-9 pr-10 text-[14px] transition ${
            error ? '!border-red-400' : ''
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[var(--auth-subtle)] transition hover:bg-black/5 hover:text-[var(--auth-ink)]"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-500" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function TextField({ id, label, type = 'text', value, onChange, error, icon: Icon, autoComplete, placeholder }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-[var(--auth-ink)]">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--auth-subtle)]"
          />
        )}
        <input
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`auth-input h-10 w-full rounded-lg border text-[14px] transition ${
            Icon ? 'pl-9 pr-3' : 'px-3'
          } ${error ? '!border-red-400' : ''}`}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-500" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function BrandPanel() {
  const corridors = [
    { name: 'Shiradi Ghat', route: 'NH-75', dotColor: '#F87171', status: 'Elevated' },
    { name: 'Charmadi Ghat', route: 'NH-73', dotColor: '#FBBF24', status: 'Moderate' },
    { name: 'Agumbe', route: 'SH-27', dotColor: '#34D399', status: 'Low' }
  ];

  const capabilities = [
    { icon: ShieldCheck, label: 'Explainable Risk Factors' },
    { icon: Map, label: 'Corridor GIS Mapping' },
    { icon: BarChart3, label: 'Monsoon Analytics' }
  ];

  return (
    <aside className="relative hidden overflow-hidden rounded-2xl bg-[#0D1E16] lg:flex lg:flex-col">
      <img
        src="/assets/images/hero-western-ghats.jpg"
        alt="Misty Western Ghats mountain ridges and winding asphalt road in Karnataka"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(165deg, rgba(10, 22, 16, 0.78) 0%, rgba(12, 26, 19, 0.44) 45%, rgba(8, 18, 13, 0.94) 100%)'
        }}
      />

      {/* Subtle Topographic Contour Lines */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        viewBox="0 0 800 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path d="M-40 210C140 160 280 280 460 230C640 180 740 90 860 150" stroke="#8FA396" strokeWidth="1.1" />
        <path d="M-40 280C160 220 310 340 490 290C670 240 760 160 860 220" stroke="#8FA396" strokeWidth="1.1" />
        <path d="M-40 350C180 280 340 400 520 350C700 300 780 230 860 290" stroke="#8FA396" strokeWidth="1.1" />
      </svg>

      <div className="relative z-10 flex h-full flex-col justify-between p-7 xl:p-9">
        {/* Top Row */}
        <div className="flex items-center justify-between gap-4">
          <BrandLogo />
          <div className="font-mono-label inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#0C1D15]/70 px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#CFE2D7] backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#34D399] shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
            {isSupabaseConfigured() ? 'Workspace Ready' : 'Demo Workspace'}
          </div>
        </div>

        {/* Center/Bottom Editorial Content */}
        <div className="mt-auto max-w-[500px]">
          <p className="font-mono-label mb-2.5 flex items-center gap-2.5 text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#6EE7B7]">
            <span className="h-px w-6 bg-[#34D399]" />
            Western Ghats Intelligence
          </p>
          <h1 className="font-display text-[34px] font-bold leading-[1.06] tracking-[-0.03em] text-[#FCFBF8] xl:text-[42px]">
            See the risk.
            <br />
            Protect the route.
          </h1>
          <p className="mt-3 max-w-[420px] text-[14px] leading-relaxed text-[#D2E0D8]">
            Transform rainfall observations, terrain geometry, and soil saturation into transparent, actionable corridor insights.
          </p>

          {/* Compact Corridor Snapshot Strip */}
          <div className="mt-5 rounded-xl border border-white/15 bg-[#0B1C14]/75 p-3 backdrop-blur-md">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono-label text-[10px] font-medium uppercase tracking-[0.12em] text-[#9BB3A5]">
                Monitored Corridors
              </span>
              <span className="font-mono-label rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9.5px] text-[#C8DAD0]">
                DEMO DATA
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {corridors.map((c) => (
                <div
                  key={c.name}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: c.dotColor }} />
                    <span className="truncate text-[11.5px] font-semibold text-[#F6F5F0]">{c.name}</span>
                  </div>
                  <div className="font-mono-label mt-0.5 flex items-center justify-between text-[10px] text-[#9BB3A5]">
                    <span>{c.route}</span>
                    <span>{c.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer Capabilities */}
          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-white/15 pt-4">
            {capabilities.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/[0.07]">
                  <Icon className="h-3.5 w-3.5 text-[#34D399]" strokeWidth={1.9} />
                </div>
                <span className="text-[11px] font-medium leading-tight text-[#DCE7E0]">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}

function PasswordStrength({ password }) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const labels = ['Enter a password', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['bg-[var(--auth-border)]', 'bg-red-400', 'bg-amber-400', 'bg-[#34D399]', 'bg-[#10B981]'];

  if (!password) {
    return (
      <div className="mt-2">
        <div className="grid grid-cols-4 gap-1">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-1 rounded-full bg-[var(--auth-border)]" />
          ))}
        </div>
        <p className="mt-1.5 text-[11px] text-[var(--auth-subtle)]">Use 8 or more characters.</p>
      </div>
    );
  }

  return (
    <div className="mt-2" aria-live="polite">
      <div className="grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className={`h-1 rounded-full transition-colors ${item < score ? colors[score] : 'bg-[var(--auth-border)]'}`}
          />
        ))}
      </div>
      <p className={`mt-1.5 text-[11px] font-medium ${score >= 3 ? 'text-[var(--auth-accent)]' : 'text-[var(--auth-muted)]'}`}>
        {labels[score]}
      </p>
    </div>
  );
}

function LoginForm({ onModeChange }) {
  const [values, setValues] = useState({ email: '', password: '' });
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setStatus(null);
  };

  const fillDemoCredentials = () => {
    setValues({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
    setErrors({});
    setStatus(null);
  };

  const validate = () => {
    const nextErrors = {};
    if (!values.email.trim()) nextErrors.email = 'Email address is required.';
    else if (!EMAIL_PATTERN.test(values.email.trim())) nextErrors.email = 'Enter a valid email address.';
    if (!values.password) nextErrors.password = 'Password is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (loading || !validate()) return;
    setLoading(true);
    setStatus(null);

    try {
      const client = getSupabaseClient(remember);
      if (!client) {
        const result = authenticateLocalWorkspaceProfile(values.email, values.password);
        if (!result.ok) {
          setStatus({ tone: 'error', message: result.error });
          return;
        }
        window.location.replace('/platform.html');
        return;
      }
      const { error } = await client.auth.signInWithPassword({
        email: values.email.trim(),
        password: values.password
      });
      if (error) throw error;
      window.location.replace('/platform.html');
    } catch (error) {
      setStatus({ tone: 'error', message: getAuthErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  const forgotPassword = async (event) => {
    event.preventDefault();
    const email = values.email.trim();
    if (!EMAIL_PATTERN.test(email)) {
      setErrors((current) => ({ ...current, email: 'Enter your email address first.' }));
      return;
    }
    const client = getSupabaseClient(true);
    if (!client) {
      setStatus({
        tone: 'warning',
        message: 'Password recovery requires Supabase environment variables. Use the demo credentials above to preview the dashboard.'
      });
      return;
    }
    setLoading(true);
    setStatus(null);
    try {
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth.html?mode=update-password`
      });
      if (error) throw error;
      setStatus({
        tone: 'success',
        message: 'If an account exists for this address, a password reset link has been emailed.'
      });
    } catch (error) {
      setStatus({ tone: 'error', message: getAuthErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="space-y-4">
        <TextField
          id="login-email"
          label="Email address"
          type="email"
          value={values.email}
          onChange={update('email')}
          error={errors.email}
          icon={Mail}
          autoComplete="email"
          placeholder="you@organization.org"
        />
        <PasswordField
          id="login-password"
          label="Password"
          value={values.password}
          onChange={update('password')}
          error={errors.password}
          autoComplete="current-password"
          placeholder="Enter your password"
        />
      </div>

      {/* Subtle Demo Autofill Inset */}
      <div className="auth-demo-box mt-3.5 flex items-center justify-between gap-3 rounded-lg px-3 py-2">
        <span className="truncate text-xs font-medium text-[var(--auth-muted)]">
          Sample credentials
        </span>
        <button
          type="button"
          onClick={fillDemoCredentials}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--auth-border-strong)] bg-[var(--auth-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--auth-ink)] transition hover:border-emerald-500 hover:text-[var(--auth-accent)]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--auth-accent)]" />
          Autofill
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[var(--auth-muted)]">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="h-4 w-4 rounded border-[var(--auth-border-strong)] accent-emerald-600"
          />
          Remember me
        </label>
        <button
          type="button"
          onClick={forgotPassword}
          disabled={loading}
          className="text-[13px] font-semibold text-[var(--auth-accent)] transition hover:text-[var(--auth-accent-hover)]"
        >
          Forgot password?
        </button>
      </div>

      {status && (
        <div
          role={status.tone === 'error' ? 'alert' : 'status'}
          className={`mt-4 rounded-lg border px-3.5 py-2.5 text-[13px] leading-5 ${
            status.tone === 'warning'
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
              : status.tone === 'error'
                ? 'border-red-500/30 bg-red-500/10 text-red-600'
                : 'border-emerald-500/30 bg-emerald-500/10 text-[var(--auth-accent)]'
          }`}
        >
          {status.message}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="auth-submit-btn group mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold shadow-sm transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-65"
      >
        {loading ? (
          <>
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Signing in…
          </>
        ) : (
          <>
            {isSupabaseConfigured() ? 'Sign in to workspace' : 'Continue to demo dashboard'}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </>
        )}
      </button>

      <p className="mt-5 text-center text-[13px] text-[var(--auth-muted)]">
        New to TerraSentinel?{' '}
        <button
          type="button"
          onClick={() => onModeChange('signup')}
          className="font-semibold text-[var(--auth-accent)] transition hover:text-[var(--auth-accent-hover)]"
        >
          Create an account
        </button>
      </p>
    </form>
  );
}

function SignupForm({ onModeChange }) {
  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setStatus(null);
  };

  const validate = () => {
    const nextErrors = {};
    if (!values.name.trim()) nextErrors.name = 'Full name is required.';
    if (!values.email.trim()) nextErrors.email = 'Email address is required.';
    else if (!EMAIL_PATTERN.test(values.email.trim())) nextErrors.email = 'Enter a valid email address.';
    if (!values.password) nextErrors.password = 'Password is required.';
    else if (values.password.length < 8) nextErrors.password = 'Password must be at least 8 characters.';
    if (!values.confirmPassword) nextErrors.confirmPassword = 'Please confirm your password.';
    else if (values.password !== values.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    if (!terms) nextErrors.terms = 'Accept the terms and privacy notice to continue.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (loading || !validate()) return;
    setLoading(true);
    setStatus(null);

    try {
      const client = getSupabaseClient(true);
      if (!client) {
        const result = saveLocalWorkspaceProfile(values.name, values.email, values.password);
        if (!result.ok) {
          setStatus({ tone: 'error', message: result.error });
          return;
        }
        window.location.replace('/platform.html');
        return;
      }
      const { data, error } = await client.auth.signUp({
        email: values.email.trim(),
        password: values.password,
        options: {
          data: { full_name: values.name.trim() },
          emailRedirectTo: `${window.location.origin}/auth.html`
        }
      });
      if (error) throw error;
      if (data.session) {
        window.location.replace('/platform.html');
        return;
      }
      setStatus({
        tone: 'success',
        message: 'Account created. Check your email for the confirmation link, then return here to sign in.'
      });
    } catch (error) {
      setStatus({ tone: 'error', message: getAuthErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="space-y-3">
        <TextField
          id="signup-name"
          label="Full name"
          icon={User}
          value={values.name}
          onChange={update('name')}
          error={errors.name}
          autoComplete="name"
          placeholder="Your full name"
        />
        <TextField
          id="signup-email"
          label="Email address"
          type="email"
          value={values.email}
          onChange={update('email')}
          error={errors.email}
          icon={Mail}
          autoComplete="email"
          placeholder="name@organization.org"
        />
        <div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <PasswordField
              id="signup-password"
              label="Password"
              value={values.password}
              onChange={update('password')}
              error={errors.password}
              autoComplete="new-password"
              placeholder="Create password"
            />
            <PasswordField
              id="signup-confirm-password"
              label="Confirm password"
              value={values.confirmPassword}
              onChange={update('confirmPassword')}
              error={errors.confirmPassword}
              autoComplete="new-password"
              placeholder="Repeat password"
            />
          </div>
          <PasswordStrength password={values.password} />
        </div>
      </div>

      <div className="mt-3">
        <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-5 text-[var(--auth-muted)]">
          <input
            type="checkbox"
            checked={terms}
            onChange={(event) => {
              setTerms(event.target.checked);
              setErrors((current) => ({ ...current, terms: undefined }));
              setStatus(null);
            }}
            aria-invalid={Boolean(errors.terms)}
            aria-describedby={errors.terms ? 'signup-terms-error' : undefined}
            className="mt-0.5 h-4 w-4 rounded border-[var(--auth-border-strong)] accent-emerald-600"
          />
          <span>
            I agree to the{' '}
            <a href="/platform.html#terms-placeholder" className="font-semibold text-[var(--auth-accent)] hover:underline">
              Terms
            </a>{' '}
            and{' '}
            <a href="/platform.html#privacy-placeholder" className="font-semibold text-[var(--auth-accent)] hover:underline">
              Privacy Policy
            </a>
            .
          </span>
        </label>
        {errors.terms && (
          <p id="signup-terms-error" className="mt-1.5 text-xs font-medium text-red-500" role="alert">
            {errors.terms}
          </p>
        )}
      </div>

      {status && (
        <div
          role={status.tone === 'error' ? 'alert' : 'status'}
          className={`mt-4 rounded-lg border px-3.5 py-2.5 text-[13px] leading-5 ${
            status.tone === 'error'
              ? 'border-red-500/30 bg-red-500/10 text-red-600'
              : status.tone === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-[var(--auth-accent)]'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-700'
          }`}
        >
          {status.message}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="auth-submit-btn group mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold shadow-sm transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-65"
      >
        {loading ? (
          <>
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Creating account…
          </>
        ) : (
          <>
            Create account
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </>
        )}
      </button>

      <p className="mt-3.5 text-center text-[13px] text-[var(--auth-muted)]">
        Already have an account?{' '}
        <button
          type="button"
          onClick={() => onModeChange('login')}
          className="font-semibold text-[var(--auth-accent)] transition hover:text-[var(--auth-accent-hover)]"
        >
          Sign in
        </button>
      </p>
    </form>
  );
}

function UpdatePasswordForm() {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (password.length < 8) nextErrors.password = 'Password must be at least 8 characters.';
    if (password !== confirmation) nextErrors.confirmation = 'Passwords do not match.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length || loading) return;

    const client = getSupabaseClient(true);
    if (!client) {
      setStatus({
        tone: 'warning',
        message: 'Password recovery is not configured. Set the Supabase environment variables before continuing.'
      });
      return;
    }

    setLoading(true);
    setStatus(null);
    try {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      window.location.replace('/platform.html');
    } catch (error) {
      setStatus({ tone: 'error', message: getAuthErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="space-y-4">
        <PasswordField
          id="recovery-password"
          label="New password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setErrors((current) => ({ ...current, password: undefined }));
            setStatus(null);
          }}
          error={errors.password}
          autoComplete="new-password"
          placeholder="Enter a new password"
        />
        <PasswordField
          id="recovery-confirmation"
          label="Confirm new password"
          value={confirmation}
          onChange={(event) => {
            setConfirmation(event.target.value);
            setErrors((current) => ({ ...current, confirmation: undefined }));
            setStatus(null);
          }}
          error={errors.confirmation}
          autoComplete="new-password"
          placeholder="Re-enter the new password"
        />
      </div>
      {status && (
        <div
          role={status.tone === 'error' ? 'alert' : 'status'}
          className={`mt-4 rounded-lg border px-3.5 py-2.5 text-[13px] leading-5 ${
            status.tone === 'warning'
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-700'
              : 'border-red-500/30 bg-red-500/10 text-red-600'
          }`}
        >
          {status.message}
        </div>
      )}
      <button
        type="submit"
        disabled={loading}
        className="auth-submit-btn mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold shadow-sm transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-65"
      >
        {loading ? 'Updating password…' : 'Update password'}
      </button>
    </form>
  );
}

function AuthWorkspace({ isDark, onToggleTheme }) {
  const [mode, setMode] = useState(() => {
    const requestedMode = new URLSearchParams(window.location.search).get('mode');
    return requestedMode === 'signup' ? 'signup' : 'login';
  });

  useEffect(() => {
    const requestedMode = new URLSearchParams(window.location.search).get('mode');
    const recoveryMode = requestedMode === 'update-password';
    if (recoveryMode) setMode('update-password');
    if (!isSupabaseConfigured()) return undefined;
    let active = true;
    const clients = [getSupabaseClient(true), getSupabaseClient(false)].filter(Boolean);
    const subscriptions = clients.map((client) => {
      const { data } = client.auth.onAuthStateChange((event, session) => {
        if (active && !recoveryMode && event !== 'SIGNED_OUT' && session) window.location.replace('/platform.html');
      });
      return data.subscription;
    });

    Promise.all(clients.map((client) => client.auth.getSession()))
      .then((results) => {
        if (active && !recoveryMode && results.some(({ data }) => Boolean(data.session))) {
          window.location.replace('/platform.html');
        }
      })
      .catch((error) => console.error('Could not restore the Supabase session.', error));

    return () => {
      active = false;
      subscriptions.forEach((subscription) => subscription.unsubscribe());
    };
  }, []);

  return (
    <main className="auth-canvas-bg flex min-w-0 flex-1 flex-col justify-between px-4 py-4 sm:px-8 lg:overflow-y-auto lg:px-10 lg:py-5">
      {/* Clean Top Action Bar */}
      <div className="mx-auto flex w-full max-w-[460px] shrink-0 items-center justify-between gap-4">
        <div className="lg:hidden">
          <BrandLogo compact />
        </div>
        <a
          href="/"
          className="hidden items-center gap-2 rounded-md px-2 py-1 text-[13px] font-medium text-[var(--auth-muted)] transition hover:bg-black/5 hover:text-[var(--auth-ink)] lg:inline-flex"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to overview
        </a>

        <div className="flex items-center gap-2">
          <a
            href="/"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--auth-border)] bg-[var(--auth-surface)] px-2.5 text-xs font-medium text-[var(--auth-ink)] transition hover:border-[var(--auth-border-strong)] lg:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </a>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={isDark}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--auth-border)] bg-[var(--auth-surface)] text-[var(--auth-muted)] transition hover:border-[var(--auth-border-strong)] hover:text-[var(--auth-ink)]"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Centered Auth Card */}
      <div className="mx-auto my-auto w-full max-w-[460px] py-2">
        <div className="auth-card-elevated overflow-hidden rounded-2xl">
          {/* Brand-Matched Deep Forest Card Header Band */}
          <div className="auth-card-header-band relative overflow-hidden px-5 py-3 sm:px-7">
            <svg
              aria-hidden="true"
              viewBox="0 0 420 56"
              fill="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
              preserveAspectRatio="none"
            >
              <path d="M-20 38C60 18 140 50 230 30C310 12 370 24 440 10" stroke="#34D399" strokeWidth="1" />
              <path d="M-20 48C80 28 160 56 260 38C340 22 390 34 440 22" stroke="#8FA396" strokeWidth="0.9" />
            </svg>
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#34D399] shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                <span className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.16em] text-[#ECF5EF]">
                  Workspace Access
                </span>
              </div>
              <LockKeyhole className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
            </div>
          </div>

          <div className="p-5 sm:px-7 sm:py-5">
            {mode !== 'update-password' && (
              <div
                className="auth-tabs-track mb-4 grid grid-cols-2 rounded-lg p-1"
                role="tablist"
                aria-label="Authentication options"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => setMode('login')}
                  className={`h-8 rounded-md text-[13px] font-semibold transition ${
                    mode === 'login' ? 'auth-tab-active' : 'text-[var(--auth-muted)] hover:text-[var(--auth-ink)]'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => setMode('signup')}
                  className={`h-8 rounded-md text-[13px] font-semibold transition ${
                    mode === 'signup' ? 'auth-tab-active' : 'text-[var(--auth-muted)] hover:text-[var(--auth-ink)]'
                  }`}
                >
                  Create account
                </button>
              </div>
            )}

            <div key={mode} className="auth-fade-in">
              <div className="mb-3.5">
                <h2 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[var(--auth-ink)]">
                  {mode === 'login'
                    ? 'Welcome back'
                    : mode === 'signup'
                      ? 'Create your account'
                      : 'Choose a new password'}
                </h2>
                <p className="mt-0.5 text-[13px] leading-5 text-[var(--auth-muted)]">
                  {mode === 'login'
                    ? 'Sign in to inspect corridors, telemetry, and model explanations.'
                    : mode === 'signup'
                      ? 'Set up access to the TerraSentinel monitoring workspace.'
                      : 'Set a new password for your TerraSentinel account.'}
                </p>
              </div>

              {mode === 'login' ? (
                <LoginForm onModeChange={setMode} />
              ) : mode === 'signup' ? (
                <SignupForm onModeChange={setMode} />
              ) : (
                <UpdatePasswordForm />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Footer */}
      <p className="mx-auto w-full max-w-[460px] shrink-0 text-center text-[11.5px] text-[var(--auth-subtle)]">
        &copy; 2026 TerraSentinel AI &middot; GhatGuard Decision-Support Concept
      </p>
    </main>
  );
}

function App() {
  const [isDark, setIsDark] = useState(
    () => document.documentElement.getAttribute('data-theme') === 'dark'
  );

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.documentElement.setAttribute('data-theme', nextDark ? 'dark' : 'light');
    try {
      localStorage.setItem('ghatguard-theme', nextDark ? 'dark' : 'light');
    } catch (e) {}
  };

  return (
    <div className="auth-canvas-bg min-h-screen p-0 lg:h-screen lg:overflow-hidden lg:p-3">
      <div className="mx-auto grid min-h-screen max-w-[1440px] grid-cols-1 overflow-hidden lg:h-full lg:min-h-0 lg:grid-cols-[1.06fr_0.94fr]">
        <BrandPanel />
        <AuthWorkspace isDark={isDark} onToggleTheme={toggleTheme} />
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
