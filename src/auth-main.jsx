import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight,
  BarChart3,
  Check,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Mountain,
  ShieldCheck,
  Map,
  Home,
  Sparkles
} from 'lucide-react';
import './auth.css';
import { getSupabaseClient, isSupabaseConfigured } from './auth-client.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getAuthErrorMessage(error) {
  const message = error && typeof error.message === 'string' ? error.message.toLowerCase() : '';
  if (message.includes('invalid login credentials')) return 'Email or password is incorrect.';
  if (message.includes('email not confirmed')) return 'Confirm your email address using the link sent by email, then try again.';
  if (message.includes('already registered')) return 'An account already exists for this email. Try signing in instead.';
  if (message.includes('rate limit')) return 'Too many attempts. Wait a little while, then try again.';
  if (message.includes('network') || message.includes('fetch')) return 'Could not reach the authentication service. Check your connection and try again.';
  return error && error.message ? error.message : 'The authentication request could not be completed.';
}

function PasswordField({ id, label, value, onChange, error, autoComplete, placeholder }) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <LockKeyhole
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6D7B72]"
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
          className={`h-12 w-full rounded-xl border bg-white pl-10 pr-12 text-[15px] text-ink shadow-[0_1px_2px_rgba(18,59,42,0.03)] transition placeholder:text-[#9AA49D] ${
            error
              ? 'border-red-400'
              : 'border-[#DDE4DE] hover:border-[#BFCAC1] focus:border-emerald'
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#6D7B72] transition hover:bg-[#EFF3EF] hover:text-forest"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function TextField({ id, label, type = 'text', value, onChange, error, icon: Icon, autoComplete, placeholder }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6D7B72]"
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
          className={`h-12 w-full rounded-xl border bg-white text-[15px] text-ink shadow-[0_1px_2px_rgba(18,59,42,0.03)] transition placeholder:text-[#9AA49D] ${
            Icon ? 'pl-10 pr-3.5' : 'px-3.5'
          } ${
            error
              ? 'border-red-400'
              : 'border-[#DDE4DE] hover:border-[#BFCAC1] focus:border-emerald'
          }`}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-12 w-12 items-center justify-center rounded-[15px] border border-white/20 bg-white/[0.08] text-[#A6D5BC] shadow-[0_12px_30px_rgba(5,24,16,0.22)] backdrop-blur-sm">
        <ShieldCheck className="h-7 w-7" strokeWidth={1.65} />
        <Mountain className="absolute h-4 w-4 translate-y-1.5" strokeWidth={2} />
      </div>
      <div>
        <div className="text-[19px] font-bold leading-none tracking-[-0.02em] text-white">TerraSentinel</div>
        <div className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.28em] text-[#ABD0BE]">Terrain Intelligence</div>
      </div>
    </div>
  );
}

function BrandPanel() {
  const features = [
    { icon: ShieldCheck, label: 'AI-powered risk analysis' },
    { icon: Map, label: 'Terrain intelligence' },
    { icon: BarChart3, label: 'Risk monitoring dashboard' }
  ];

  return (
    <aside className="relative hidden min-h-[calc(100vh-32px)] overflow-hidden rounded-[22px] bg-[#0E3324] lg:flex lg:min-h-[calc(100vh-72px)] lg:w-[48%] lg:flex-col">
      <img
        src="/assets/images/hero-western-ghats.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-[linear-gradient(145deg,rgba(24,78,57,0.82)_0%,rgba(38,92,68,0.58)_48%,rgba(12,48,33,0.82)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[48%] bg-[linear-gradient(0deg,rgba(9,48,32,0.72)_0%,transparent_100%)]" />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.28) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.28) 1px, transparent 1px)',
          backgroundSize: '40px 40px'
        }}
      />

      <div
        aria-hidden="true"
        className="absolute right-[-190px] top-[18%] h-[430px] w-[430px] rounded-full border border-white/[0.10]"
      >
        <div className="absolute inset-[48px] rounded-full border border-white/[0.10]" />
        <div className="absolute inset-[96px] rounded-full border border-white/[0.10]" />
        <div className="absolute inset-[144px] rounded-full border border-[#94CDA9]/20" />
        <div className="absolute left-1/2 top-1/2 h-px w-full -translate-x-1/2 bg-white/[0.07]" />
        <div className="absolute left-1/2 top-1/2 h-full w-px -translate-y-1/2 bg-white/[0.07]" />
        <div className="absolute right-[76px] top-[98px] h-2 w-2 rounded-full bg-[#9AD6B5] shadow-[0_0_18px_rgba(154,214,181,0.95)]" />
      </div>

      <div className="relative z-10 flex h-full flex-col p-9 xl:p-12">
        <div className="flex items-center justify-between">
          <BrandMark />
          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-black/10 px-3 py-2 text-[9px] font-bold uppercase tracking-[0.16em] text-[#C5D9CF] backdrop-blur-sm xl:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#79C99E] shadow-[0_0_10px_rgba(121,201,158,0.9)]" />
            System online
          </div>
        </div>

        <div className="absolute right-9 top-[31%] hidden items-center gap-2 rounded-lg border border-white/10 bg-[#09251A]/55 px-3 py-2 backdrop-blur-md xl:flex">
          <span className="h-2 w-2 rounded-full border border-[#9AD6B5]">
            <span className="block h-1 w-1 translate-x-[1.5px] translate-y-[1.5px] rounded-full bg-[#9AD6B5]" />
          </span>
          <div>
            <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-[#91AB9F]">Corridor 04</p>
            <p className="mt-0.5 text-[10px] font-bold text-[#E6F1EB]">Active scan</p>
          </div>
        </div>

        <div className="mt-auto max-w-[520px] pb-1">
          <p className="mb-5 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.22em] text-[#BDD1C6]">
            <span className="h-px w-8 bg-[#86BBA0]" />
            Western Ghats Intelligence
          </p>
          <h1 className="max-w-[520px] text-[43px] font-bold leading-[1.03] tracking-[-0.047em] text-white xl:text-[56px]">
            See the risk.
            <br />
            Protect the route.
          </h1>
          <p className="mt-6 max-w-[430px] text-[15px] leading-7 text-[#D7E4DD] xl:text-base">
            Continuous terrain intelligence for safer roads, resilient communities, and informed decisions.
          </p>

          <div className="mt-9 grid max-w-[520px] grid-cols-3 gap-3 border-t border-white/15 pt-6">
            {features.map(({ icon: Icon, label }) => (
              <div key={label} className="flex min-w-0 items-start gap-2.5 pr-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.07]">
                  <Icon className="h-4 w-4 text-[#85CDAA]" strokeWidth={1.8} />
                </div>
                <span className="pt-0.5 text-[11px] font-semibold leading-[1.5] text-[#EDF4EF]">{label}</span>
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
  const colors = ['bg-[#DDE4DE]', 'bg-red-400', 'bg-amber-400', 'bg-[#79B995]', 'bg-emerald'];

  if (!password) {
    return (
      <div className="mt-2">
        <div className="grid grid-cols-4 gap-1">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-1 rounded-full bg-[#DDE4DE]" />
          ))}
        </div>
        <p className="mt-1.5 text-[11px] text-[#7B877F]">Use 8 or more characters.</p>
      </div>
    );
  }

  return (
    <div className="mt-2" aria-live="polite">
      <div className="grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className={`h-1 rounded-full ${item < score ? colors[score] : 'bg-[#DDE4DE]'}`}
          />
        ))}
      </div>
      <p className={`mt-1.5 text-[11px] font-medium ${score >= 3 ? 'text-emerald' : 'text-[#7B877F]'}`}>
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
    setValues({ email: 'demo@terrasentinel.ai', password: 'TerrainDemo2026!' });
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
        message: 'Password recovery is not configured. Set the Supabase environment variables before requesting a reset.'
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
        message: 'If an account exists for this address, Supabase will email a password reset link.'
      });
    } catch (error) {
      setStatus({ tone: 'error', message: getAuthErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="auth-form-fields login-fields space-y-4">
        <TextField
          id="login-email"
          label="Email address"
          type="email"
          value={values.email}
          onChange={update('email')}
          error={errors.email}
          icon={Mail}
          autoComplete="email"
          placeholder="you@example.com"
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

      <div className="auth-demo-fill mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#C9E1CE] bg-[#EAF5EC] px-3.5 py-3">
        <div>
          <p className="text-xs font-semibold text-[#345544]">Example sign-in</p>
          <p className="mt-0.5 text-[11px] leading-4 text-[#63786A]">No demo account is provisioned.</p>
        </div>
        <button
          type="button"
          onClick={fillDemoCredentials}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#B8D7C0] bg-white px-3 py-2 text-xs font-bold text-forest transition hover:border-[#91C19F] hover:bg-[#F7FBF7]"
        >
          <Sparkles className="h-3.5 w-3.5 text-emerald" />
          Autofill example
        </button>
      </div>

      <div className="auth-form-options mt-4 flex items-center justify-between gap-4">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-[#59675F]">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="h-4 w-4 rounded border-[#C7D1C9] accent-emerald"
          />
          Remember me
        </label>
        <button
          type="button"
          onClick={forgotPassword}
          disabled={loading}
          className="text-sm font-semibold text-emerald transition hover:text-[#216B4B]"
        >
          Forgot password?
        </button>
      </div>

      {status && (
        <div
          role={status.tone === 'error' ? 'alert' : 'status'}
          className={`mt-4 rounded-xl border px-3.5 py-3 text-sm leading-5 ${
            status.tone === 'warning'
              ? 'border-amber-200 bg-amber-50 text-[#805B17]'
              : status.tone === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-[#CFE1D6] bg-[#EDF6F1] text-[#316249]'
          }`}
        >
          {status.message}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="auth-form-submit mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-forest text-sm font-bold text-white shadow-[0_8px_20px_rgba(18,59,42,0.16)] transition hover:bg-[#0D3022] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-65"
      >
        {loading ? (
          <>
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Signing in…
          </>
        ) : (
          <>
            {isSupabaseConfigured() ? 'Sign in' : 'Continue to demo dashboard'}
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>

      <p className="auth-form-footer mt-5 text-center text-sm text-[#69766F]">
        New to TerraSentinel?{' '}
        <button
          type="button"
          onClick={() => onModeChange('signup')}
          className="font-bold text-emerald hover:text-[#216B4B]"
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
    if (!terms) nextErrors.terms = 'Accept the terms and conditions to continue.';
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
        setStatus({
          tone: 'warning',
          message: 'Account creation is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local, then restart the app.'
        });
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
      <div className="auth-form-fields signup-fields space-y-3.5">
        <TextField
          id="signup-name"
          label="Full name"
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
          placeholder="name@company.com"
        />
        <div>
          <PasswordField
            id="signup-password"
            label="Password"
            value={values.password}
            onChange={update('password')}
            error={errors.password}
            autoComplete="new-password"
            placeholder="Create a password"
          />
          <PasswordStrength password={values.password} />
        </div>
        <PasswordField
          id="signup-confirm-password"
          label="Confirm password"
          value={values.confirmPassword}
          onChange={update('confirmPassword')}
          error={errors.confirmPassword}
          autoComplete="new-password"
          placeholder="Re-enter your password"
        />
      </div>

      <div className="signup-terms mt-4">
        <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-5 text-[#59675F]">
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
            className="mt-0.5 h-4 w-4 rounded border-[#C7D1C9] accent-emerald"
          />
          <span>
            I agree to the <button type="button" className="font-semibold text-emerald">Terms</button> and{' '}
            <button type="button" className="font-semibold text-emerald">Privacy Policy</button>.
          </span>
        </label>
        {errors.terms && (
          <p id="signup-terms-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">
            {errors.terms}
          </p>
        )}
      </div>

      {status && (
        <div
          role={status.tone === 'error' ? 'alert' : 'status'}
          className={`mt-4 rounded-xl border px-3.5 py-3 text-sm leading-5 ${
            status.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : status.tone === 'success'
                ? 'border-[#CFE1D6] bg-[#EDF6F1] text-[#316249]'
                : 'border-amber-200 bg-amber-50 text-[#805B17]'
          }`}
        >
          {status.message}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="auth-form-submit mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-forest text-sm font-bold text-white shadow-[0_8px_20px_rgba(18,59,42,0.16)] transition hover:bg-[#0D3022] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-65"
      >
        {loading ? (
          <>
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Creating account…
          </>
        ) : (
          <>
            Create account
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>

      <p className="auth-form-footer mt-5 text-center text-sm text-[#69766F]">
        Already have an account?{' '}
        <button
          type="button"
          onClick={() => onModeChange('login')}
          className="font-bold text-emerald hover:text-[#216B4B]"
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
      <div className="auth-form-fields signup-fields space-y-4">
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
          className={`mt-4 rounded-xl border px-3.5 py-3 text-sm leading-5 ${
            status.tone === 'warning'
              ? 'border-amber-200 bg-amber-50 text-[#805B17]'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {status.message}
        </div>
      )}
      <button
        type="submit"
        disabled={loading}
        className="auth-form-submit mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-forest text-sm font-bold text-white shadow-[0_8px_20px_rgba(18,59,42,0.16)] transition hover:bg-[#0D3022] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-65"
      >
        {loading ? 'Updating password…' : 'Update password'}
      </button>
    </form>
  );
}

function AuthCard() {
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
        if (active && !recoveryMode && results.some(({ data }) => Boolean(data.session))) window.location.replace('/platform.html');
      })
      .catch((error) => console.error('Could not restore the Supabase session.', error));

    return () => {
      active = false;
      subscriptions.forEach((subscription) => subscription.unsubscribe());
    };
  }, []);

  return (
    <main className="auth-main flex min-h-[calc(100vh-32px)] flex-1 items-center justify-center bg-[linear-gradient(180deg,#FBFCFA_0%,#FBFCFA_48%,#EFF6F0_100%)] px-5 py-8 sm:px-8 lg:min-h-[calc(100vh-72px)] lg:px-10 xl:px-14">
      <div className="auth-content w-full max-w-[440px]">
        <div className="mb-6 flex items-center justify-between lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-forest text-[#85CDAA]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-ink">TerraSentinel AI</div>
            </div>
          </div>
          <a
            href="/"
            className="flex h-9 items-center gap-2 rounded-lg border border-[#E0E6E1] px-3 text-xs font-bold text-forest transition hover:border-[#BFCAC1] hover:bg-[#F5F7F4]"
            aria-label="Go to landing page"
          >
            <Home className="h-3.5 w-3.5" />
            Home
          </a>
        </div>

        <div className="auth-card rounded-[24px] border border-[#BFD8C4] bg-[linear-gradient(145deg,#EAF3E9_0%,#DFEDDF_100%)] px-5 py-6 shadow-[0_24px_70px_rgba(18,59,42,0.16),inset_0_1px_0_rgba(255,255,255,0.8)] sm:px-9 sm:py-8">
          <div className="auth-card-topline mb-7 flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#88958D]">Secure workspace</p>
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#718078]">
              <LockKeyhole className="h-3.5 w-3.5" />
              {isSupabaseConfigured() ? 'Protected' : 'Demo mode'}
            </div>
          </div>

          {mode !== 'update-password' && (
            <div className="auth-card-tabs mb-6 grid grid-cols-2 rounded-[12px] border border-[#E8ECE8] bg-[#F5F7F4] p-1" role="tablist" aria-label="Authentication options">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => setMode('login')}
              className={`h-10 rounded-[9px] text-sm font-bold transition ${
                mode === 'login' ? 'bg-white text-forest shadow-sm' : 'text-[#758079] hover:text-ink'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => setMode('signup')}
              className={`h-10 rounded-[9px] text-sm font-bold transition ${
                mode === 'signup' ? 'bg-white text-forest shadow-sm' : 'text-[#758079] hover:text-ink'
              }`}
            >
              Create account
            </button>
            </div>
          )}

          <div key={mode} className="auth-card-content animate-[fade-in_180ms_ease-out]">
            <div className="auth-card-intro mb-5">
              <h2 className="text-[24px] font-bold tracking-[-0.02em] text-ink">
                {mode === 'login' ? 'Welcome back' : mode === 'signup' ? 'Create your account' : 'Choose a new password'}
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-[#718078]">
                {mode === 'login'
                  ? 'Sign in to continue to your terrain intelligence workspace.'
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

        <p className="auth-legal mt-5 text-center text-xs text-[#839087]">
          © 2026 TerraSentinel AI. All rights reserved.
        </p>
      </div>
    </main>
  );
}

function App() {
  return (
    <div className="relative min-h-screen bg-canvas p-0 lg:px-4 lg:pb-4 lg:pt-14">
      <a
        href="/"
        className="absolute left-4 top-2 z-20 hidden h-9 items-center gap-2 rounded-full border border-[#D2E3D5] bg-white px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-forest shadow-[0_4px_14px_rgba(18,59,42,0.08)] transition hover:bg-[#F0F6F1] lg:flex"
        aria-label="Go to landing page"
      >
        <Home className="h-3.5 w-3.5" />
        Home
      </a>
      <div className="mx-auto flex min-h-[calc(100vh-32px)] max-w-[1440px] overflow-hidden rounded-none bg-canvas lg:min-h-[calc(100vh-72px)] lg:rounded-[26px]">
        <BrandPanel />
        <AuthCard />
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
