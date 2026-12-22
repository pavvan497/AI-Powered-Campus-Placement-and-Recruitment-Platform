import React, { useState } from 'react';
import API from '../services/api';
import {
  LogIn, UserPlus, Sparkles, Building, GraduationCap,
  Box, CheckCircle2, KeyRound, ArrowLeft, ShieldCheck
} from 'lucide-react';

export default function AuthModal({ onLoginSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [resetStep, setResetStep] = useState(1); // 1: request code, 2: verify & set new pass
  const [generatedCode, setGeneratedCode] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'STUDENT',
    resetCode: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
    setMessage('');
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setResetStep(1);
    setGeneratedCode('');
    setError('');
    setMessage('');
    if (nextMode === 'register' && formData.role === 'ADMIN') {
      setFormData((prev) => ({ ...prev, role: 'STUDENT' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    const cleanEmail = formData.email.trim();

    try {
      if (mode === 'login') {
        const res = await API.post('/auth/login', {
          email: cleanEmail,
          password: formData.password,
        });

        if (res.data?.data) {
          const authData = res.data.data;
          localStorage.setItem('token', authData.token);
          localStorage.setItem('user', JSON.stringify(authData));
          onLoginSuccess(authData);
        } else {
          setError('Unexpected response from server. Please try again.');
        }
      } else if (mode === 'register') {
        await API.post('/users', {
          name: formData.name.trim(),
          email: cleanEmail,
          password: formData.password,
          role: formData.role,
        });

        try {
          const loginRes = await API.post('/auth/login', {
            email: cleanEmail,
            password: formData.password,
          });

          if (loginRes.data?.data) {
            const authData = loginRes.data.data;
            localStorage.setItem('token', authData.token);
            localStorage.setItem('user', JSON.stringify(authData));
            onLoginSuccess(authData);
            return;
          }
        } catch (autoLoginErr) {
          console.warn('Auto-login after register failed:', autoLoginErr);
        }

        setMessage('Account registered successfully! Please sign in with your credentials.');
        setMode('login');
      } else if (mode === 'forgot') {
        if (resetStep === 1) {
          const res = await API.post('/auth/forgot-password', { email: cleanEmail });
          const info = res.data?.data;
          if (info?.resetCode) {
            setGeneratedCode(info.resetCode);
            setFormData((prev) => ({ ...prev, resetCode: info.resetCode }));
            setMessage(
              `Verification code generated for ${info.email} (${info.role}). Valid for ${info.expiresInMinutes} minutes.`
            );
            setResetStep(2);
          }
        } else {
          if (formData.newPassword !== formData.confirmPassword) {
            setError('Passwords do not match. Please re-enter carefully.');
            setLoading(false);
            return;
          }
          const res = await API.post('/auth/reset-password', {
            email: cleanEmail,
            code: formData.resetCode.trim(),
            newPassword: formData.newPassword,
          });

          if (res.data?.data) {
            const authData = res.data.data;
            localStorage.setItem('token', authData.token);
            localStorage.setItem('user', JSON.stringify(authData));
            onLoginSuccess(authData);
            return;
          }
          setMessage('Password reset successfully! Please sign in.');
          switchMode('login');
        }
      }
    } catch (err) {
      console.error('Authentication Error:', err);
      let errMsg = 'Authentication failed. Please check your credentials.';
      if (!err.response) {
        const targetUrl = API.defaults.baseURL || window.location.origin;
        errMsg = `Cannot connect to backend server (${targetUrl}). Please make sure Spring Boot is running on port 8080 and MySQL is active.`;
      } else if (err.response.data?.message) {
        errMsg = err.response.data.message;
      } else if (typeof err.response.data === 'string') {
        errMsg = err.response.data;
      } else if (err.response.status === 401 || err.response.status === 403) {
        errMsg = 'Invalid email or password. Please verify your credentials.';
      } else if (err.response.status === 409) {
        errMsg = 'An account with this email already exists. Please sign in instead.';
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F5F7FB]">
      <div className="w-full max-w-4xl grid md:grid-cols-5 bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden">

        {/* Left Feature Panel */}
        <div className="md:col-span-2 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-8 text-white flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-8">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20">
                <Box className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight leading-none">Hirecentive</h1>
                <span className="text-[11px] text-blue-100">AI Campus TPO Portal</span>
              </div>
            </div>

            <h2 className="text-2xl font-bold leading-snug">
              Smart Campus Placements Powered by Gemini AI
            </h2>
            <p className="text-xs text-blue-100 mt-3 leading-relaxed">
              Automate resume ATS scoring, JD-to-resume skill gap checks, AI talent matchmaking, and live placement analytics.
            </p>
          </div>

          <div className="space-y-3 mt-8 text-xs text-blue-50">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>AI Resume vs Job Description Comparator</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Automated Eligibility &amp; AI Candidate Ranking</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>TPO Command Center &amp; Live Reports</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-3 p-6 sm:p-8 flex flex-col justify-center">
          <div className="mb-6">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-600 text-[11px] font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Campus Recruitment Suite
            </div>
            <h3 className="text-xl font-bold text-slate-900">
              {mode === 'login' && 'Welcome back'}
              {mode === 'register' && 'Create your account'}
              {mode === 'forgot' && 'Reset your password'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'login' && 'Sign in to access your Student, Recruiter, or TPO dashboard.'}
              {mode === 'register' && 'Register with your college or corporate email to get started.'}
              {mode === 'forgot' && 'Enter your registered email to receive a 6-digit reset code.'}
            </p>
          </div>

          {mode !== 'forgot' ? (
            <div className="flex p-1 bg-slate-100 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  mode === 'login'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" /> Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  mode === 'register'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" /> Register
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 mb-4 self-start"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
            </button>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 text-xs rounded-xl bg-red-50 text-red-700 border border-red-200">
                {error}
              </div>
            )}

            {message && (
              <div className="p-3 text-xs rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                {message}
              </div>
            )}

            {mode === 'forgot' && generatedCode && (
              <div className="p-3 text-xs rounded-xl bg-blue-50 text-blue-800 border border-blue-200 flex items-center justify-between">
                <span>Your 6-digit verification code:</span>
                <span className="font-mono font-bold text-sm tracking-widest px-2.5 py-0.5 bg-white rounded-lg border border-blue-200">
                  {generatedCode}
                </span>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Pavan Kumar"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                required
                disabled={mode === 'forgot' && resetStep === 2}
                value={formData.email}
                onChange={handleChange}
                placeholder="e.g. sara@google.com"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:opacity-60"
              />
            </div>

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            )}

            {mode === 'forgot' && resetStep === 2 && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                    6-Digit Reset Code
                  </label>
                  <input
                    type="text"
                    name="resetCode"
                    required
                    value={formData.resetCode}
                    onChange={handleChange}
                    placeholder="Enter 6-digit code"
                    className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                      New Password
                    </label>
                    <input
                      type="password"
                      name="newPassword"
                      required
                      minLength={4}
                      value={formData.newPassword}
                      onChange={handleChange}
                      placeholder="New password"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      name="confirmPassword"
                      required
                      minLength={4}
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Confirm password"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            {mode === 'register' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                  Select Your Role
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'STUDENT' })}
                    className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all ${
                      formData.role === 'STUDENT'
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/20'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <GraduationCap className="w-5 h-5 text-blue-600" />
                    Student
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'RECRUITER' })}
                    className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all ${
                      formData.role === 'RECRUITER'
                        ? 'border-purple-600 bg-purple-50 text-purple-700 ring-2 ring-purple-500/20'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Building className="w-5 h-5 text-purple-600" />
                    Recruiter
                  </button>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  TPO Admin accounts are restricted and cannot be self-registered.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors shadow-sm shadow-blue-600/20 disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : mode === 'login' ? (
                <>
                  <LogIn className="w-4 h-4" /> Sign In
                </>
              ) : mode === 'register' ? (
                <>
                  <UserPlus className="w-4 h-4" /> Create Account
                </>
              ) : resetStep === 1 ? (
                <>
                  <KeyRound className="w-4 h-4" /> Send Reset Code
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" /> Reset Password &amp; Sign In
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
