import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import { api } from '../../services/api';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  ChevronDown,
  Check,
} from 'lucide-react';

type AuthMode = 'login' | 'register' | 'forgot' | 'otp' | 'reset';

const GoogleIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
  </svg>
);

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, register, setDirectAuth, loginWithGoogle } = useAuth();
  const { toast } = useToast();

  const [mode, setMode]               = useState<AuthMode>('login');
  const [loading, setLoading]         = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPass, setShowPass]       = useState(false);
  const [rememberMe, setRememberMe]   = useState(true);

  // Form states
  const [email, setEmail]             = useState('');
  const [password, setPassword]       = useState('');
  const [name, setName]               = useState('');
  const [confirm, setConfirm]         = useState('');
  const [otp, setOtp]                 = useState('');
  const [newPw, setNewPw]             = useState('');

  // OAuth query param listener
  useEffect(() => {
    const tokenFromUrl = searchParams.get('token');
    const codeFromUrl = searchParams.get('code');

    if (tokenFromUrl) {
      setGoogleLoading(true);
      setDirectAuth(tokenFromUrl)
        .then(() => {
          toast('Signed in with Google! 🎉', 'success');
          navigate('/dashboard');
        })
        .finally(() => setGoogleLoading(false));
    } else if (codeFromUrl) {
      setGoogleLoading(true);
      api.socialCallback('google', { code: codeFromUrl })
        .then((res: any) => {
          if (res?.data?.token) {
            setDirectAuth(res.data.token, res.data.user);
            toast('Signed in with Google! 🎉', 'success');
            navigate('/dashboard');
          }
        })
        .finally(() => setGoogleLoading(false));
    }
  }, [searchParams]);

  async function handleGoogleAuth() {
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      toast(err.message || 'Google authentication failed', 'error');
    } finally {
      setGoogleLoading(false);
    }
  }

  /* ── Form handlers ── */
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) { toast('Please fill in all fields', 'error'); return; }
    setLoading(true);
    try {
      await login({ email, password, remember: rememberMe });
      toast('Welcome back! 🎉', 'success');
      navigate('/dashboard');
    } catch (err: any) {
      toast(err?.message || 'Login failed', 'error');
    } finally { setLoading(false); }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !email || !password || !confirm) { toast('Please fill in all fields', 'error'); return; }
    if (password !== confirm) { toast('Passwords do not match', 'error'); return; }
    setLoading(true);
    try {
      await register({ name, email, password, password_confirmation: confirm });
      toast('Account created! Welcome 🚀', 'success');
      navigate('/dashboard');
    } catch (err: any) {
      toast(err?.message || 'Registration failed', 'error');
    } finally { setLoading(false); }
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    if (!email) { toast('Enter your email', 'error'); return; }
    setLoading(true);
    try {
      await api.forgotPassword(email);
      toast('OTP sent to your email ✉️', 'success');
      setMode('otp');
    } catch (err: any) {
      toast(err?.message || 'Failed to send OTP', 'error');
    } finally { setLoading(false); }
  }

  async function handleOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!otp) { toast('Enter the OTP', 'error'); return; }
    setLoading(true);
    try {
      await api.verifyResetOtp(email, otp);
      toast('OTP verified ✅', 'success');
      setMode('reset');
    } catch (err: any) {
      toast(err?.message || 'Invalid OTP', 'error');
    } finally { setLoading(false); }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    if (!newPw) { toast('Enter new password', 'error'); return; }
    setLoading(true);
    try {
      await api.resetPassword({ email, otp, password: newPw, password_confirmation: newPw });
      toast('Password reset successfully! Please sign in.', 'success');
      setMode('login');
    } catch (err: any) {
      toast(err?.message || 'Reset failed', 'error');
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-[#F8F9FB] flex flex-col justify-between p-6 sm:p-10 font-sans">
      
      {/* ─── Top Header Bar: Logo + Language Selector ─── */}
      <div className="w-full max-w-6xl mx-auto flex items-center justify-between">
        <span className="text-xl font-bold tracking-tight text-black">
          Collabspace
        </span>

        <div className="flex items-center gap-3">
          {/* Language Selector matching Figma */}
          <button className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors">
            <span>English</span>
            <ChevronDown size={14} className="text-slate-400" />
          </button>
        </div>
      </div>

      {/* ─── Center Auth Card (Matching Figma signin.png Exactly) ─── */}
      <div className="w-full max-w-[460px] mx-auto my-auto">
        <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-[0_4px_24px_rgba(0,0,0,0.04)] p-8 sm:p-10">
          
          {/* Header Title */}
          <div className="text-center mb-6">
            <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
              {mode === 'login' && 'Sign In'}
              {mode === 'register' && 'Sign Up'}
              {mode === 'forgot' && 'Reset Password'}
              {mode === 'otp' && 'Verify Code'}
              {mode === 'reset' && 'New Password'}
            </h1>
            <p className="text-slate-400 text-xs sm:text-sm mt-1.5 font-normal">
              {mode === 'login' && "Welcome back, you've been missed!"}
              {mode === 'register' && 'Create your Collabspace account'}
              {mode === 'forgot' && "Enter your email to receive a reset code"}
              {mode === 'otp' && 'Enter the 6-digit code sent to your email'}
              {mode === 'reset' && 'Create a strong, new password'}
            </p>
          </div>

          {/* ── Google Sign In Button (Exact Figma shape) ── */}
          {(mode === 'login' || mode === 'register') && (
            <div className="space-y-5 mb-5">
              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={loading || googleLoading}
                className="w-full h-11 border border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50
                  rounded-xl flex items-center justify-center gap-2.5 text-xs font-semibold text-slate-700
                  transition-all duration-150 shadow-sm active:scale-[0.99]"
              >
                <GoogleIcon />
                <span>Sign With Google</span>
              </button>

              {/* ── OR Divider ── */}
              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-[11px] font-bold text-slate-400 tracking-wider uppercase absolute">
                  OR
                </span>
              </div>
            </div>
          )}

          {/* ── LOGIN FORM ── */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              
              {/* Email Input Field with Figma Floating Tag */}
              <div className="relative">
                <div className="border border-slate-300 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 bg-white focus-within:border-[#0062FF] focus-within:ring-1 focus-within:ring-[#0062FF] transition-all">
                  <Mail size={16} className="text-slate-400 shrink-0" />
                  <input
                    type="email"
                    placeholder="Your Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs text-slate-800 placeholder-slate-400 focus:outline-none bg-transparent"
                    required
                  />
                </div>
                <span className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-medium text-slate-500">
                  Email
                </span>
              </div>

              {/* Password Input Field with Figma Floating Tag */}
              <div className="relative">
                <div className="border border-slate-300 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 bg-white focus-within:border-[#0062FF] focus-within:ring-1 focus-within:ring-[#0062FF] transition-all">
                  <Lock size={16} className="text-slate-400 shrink-0" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full text-xs text-slate-800 placeholder-slate-400 focus:outline-none bg-transparent"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="text-slate-400 hover:text-slate-600 focus:outline-none"
                  >
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <span className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-medium text-slate-500">
                  Password
                </span>
              </div>

              {/* Remember Me + Forget Password Row */}
              <div className="flex items-center justify-between text-xs pt-0.5">
                <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded text-[#0062FF] focus:ring-0 border-slate-300 cursor-pointer"
                  />
                  <span>Remember Me</span>
                </label>
                <button
                  type="button"
                  onClick={() => setMode('forgot')}
                  className="text-[#0062FF] hover:underline font-semibold"
                >
                  Forget Password?
                </button>
              </div>

              {/* Primary Blue Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-[#0062FF] hover:bg-[#0052D4] text-white font-bold text-xs rounded-xl
                  transition-all duration-150 shadow-md shadow-[#0062FF]/20 flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
              >
                {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Log in'}
              </button>

              {/* Footer Switcher */}
              <p className="text-center text-xs text-slate-500 pt-2">
                Don’t have an account yet?{' '}
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="text-[#0062FF] font-bold hover:underline"
                >
                  Sign Up
                </button>
              </p>
            </form>
          )}

          {/* ── REGISTER FORM ── */}
          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="relative">
                <div className="border border-slate-300 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 bg-white focus-within:border-[#0062FF]">
                  <User size={16} className="text-slate-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full text-xs text-slate-800 focus:outline-none bg-transparent"
                    required
                  />
                </div>
                <span className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-medium text-slate-500">Name</span>
              </div>

              <div className="relative">
                <div className="border border-slate-300 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 bg-white focus-within:border-[#0062FF]">
                  <Mail size={16} className="text-slate-400 shrink-0" />
                  <input
                    type="email"
                    placeholder="Your Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs text-slate-800 focus:outline-none bg-transparent"
                    required
                  />
                </div>
                <span className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-medium text-slate-500">Email</span>
              </div>

              <div className="relative">
                <div className="border border-slate-300 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 bg-white focus-within:border-[#0062FF]">
                  <Lock size={16} className="text-slate-400 shrink-0" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    placeholder="Password (min 8 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full text-xs text-slate-800 focus:outline-none bg-transparent"
                    required
                  />
                </div>
                <span className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-medium text-slate-500">Password</span>
              </div>

              <div className="relative">
                <div className="border border-slate-300 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 bg-white focus-within:border-[#0062FF]">
                  <Lock size={16} className="text-slate-400 shrink-0" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    placeholder="Confirm Password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className="w-full text-xs text-slate-800 focus:outline-none bg-transparent"
                    required
                  />
                </div>
                <span className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-medium text-slate-500">Confirm</span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-[#0062FF] hover:bg-[#0052D4] text-white font-bold text-xs rounded-xl shadow-md transition-all mt-2"
              >
                {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Create Account'}
              </button>

              <p className="text-center text-xs text-slate-500 pt-2">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-[#0062FF] font-bold hover:underline"
                >
                  Sign In
                </button>
              </p>
            </form>
          )}

          {/* ── FORGOT PASSWORD ── */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <div className="relative">
                <div className="border border-slate-300 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 bg-white focus-within:border-[#0062FF]">
                  <Mail size={16} className="text-slate-400 shrink-0" />
                  <input
                    type="email"
                    placeholder="Your Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs text-slate-800 focus:outline-none bg-transparent"
                    required
                  />
                </div>
                <span className="absolute -top-2 left-3 bg-white px-1 text-[10px] font-medium text-slate-500">Email</span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-[#0062FF] hover:bg-[#0052D4] text-white font-bold text-xs rounded-xl shadow-md transition-all"
              >
                {loading ? <div className="w-4 h-4 border-2 border-white/30 mx-auto border-t-white rounded-full animate-spin" /> : 'Send Reset Code'}
              </button>

              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-center text-xs text-slate-500 hover:text-slate-800"
              >
                ← Back to Sign In
              </button>
            </form>
          )}

          {/* ── OTP CODE ── */}
          {mode === 'otp' && (
            <form onSubmit={handleOtp} className="space-y-4">
              <input
                type="text"
                placeholder="6-Digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="w-full h-12 text-center text-xl font-bold tracking-widest border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-[#0062FF] hover:bg-[#0052D4] text-white font-bold text-xs rounded-xl shadow-md transition-all"
              >
                {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Verify Code'}
              </button>
            </form>
          )}

          {/* ── RESET PASSWORD ── */}
          {mode === 'reset' && (
            <form onSubmit={handleReset} className="space-y-4">
              <input
                type="password"
                placeholder="New Password (min 8 chars)"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className="w-full h-11 px-3.5 border border-slate-300 rounded-xl text-xs focus:border-[#0062FF] focus:outline-none"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-[#0062FF] hover:bg-[#0052D4] text-white font-bold text-xs rounded-xl shadow-md transition-all"
              >
                {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Save New Password'}
              </button>
            </form>
          )}

        </div>
      </div>

      {/* ─── Footer ─── */}
      <div className="w-full text-center text-[11px] text-slate-400">
        © 2025 Collabspace — Team C Competition Entry
      </div>

      {/* ─── Google Account Modal ─── */}
    </div>
  );
}
