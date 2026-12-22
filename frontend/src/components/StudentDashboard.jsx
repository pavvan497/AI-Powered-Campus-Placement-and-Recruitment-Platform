import React, { useState, useEffect } from 'react';
import API from '../services/api';
import DashboardLayout from './DashboardLayout';
import {
  Home, Building2, Sparkles, Briefcase, FileCheck2, User,
  Upload, CheckCircle2, AlertCircle, MapPin, DollarSign, Calendar,
  ExternalLink, Search, Target, Award, TrendingUp, Clock, X, FileText, ArrowRight
} from 'lucide-react';

export default function StudentDashboard({ user, onLogout }) {
  const [activeNav, setActiveNav] = useState('overview');
  const [profile, setProfile] = useState({
    phone: '',
    branch: '',
    cgpa: '',
    graduationYear: 2026,
    skills: '',
    resumeFileName: '',
    resumeAtsScore: null,
    extractedSkills: '',
    aiFeedback: '',
  });
  const [hasProfile, setHasProfile] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);

  const [profileLoading, setProfileLoading] = useState(false);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [applyingJobId, setApplyingJobId] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [search, setSearch] = useState('');

  // AI Resume vs JD Comparison State
  const [compareMode, setCompareMode] = useState('drive'); // 'drive' | 'custom'
  const [selectedJobId, setSelectedJobId] = useState('');
  const [customJd, setCustomJd] = useState('');
  const [compareFile, setCompareFile] = useState(null);
  const [comparing, setComparing] = useState(false);
  const [comparisonResult, setComparisonResult] = useState(null);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    await Promise.all([fetchProfile(), fetchCompanies(), fetchJobs(), fetchMyApplications()]);
  };

  const fetchProfile = async () => {
    try {
      const res = await API.get('/student/profile');
      if (res.data?.data) {
        setProfile(res.data.data);
        setHasProfile(true);
      }
    } catch {
      setHasProfile(false);
    }
  };

  const fetchCompanies = async () => {
    try {
      const res = await API.get('/companies');
      if (res.data?.data) setCompanies(res.data.data);
    } catch (err) {
      console.error('Failed to fetch companies', err);
    }
  };

  const fetchJobs = async () => {
    try {
      const res = await API.get('/jobs');
      if (res.data?.data) {
        setJobs(res.data.data);
        if (res.data.data.length > 0 && !selectedJobId) {
          setSelectedJobId(String(res.data.data[0].id));
        }
      }
    } catch (err) {
      console.error('Failed to fetch jobs', err);
    }
  };

  const fetchMyApplications = async () => {
    try {
      const res = await API.get('/applications/my-applications');
      if (res.data?.data) setMyApplications(res.data.data);
    } catch (err) {
      console.error('Failed to fetch applications', err);
    }
  };

  const showNotice = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 6000);
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    try {
      const payload = {
        phone: profile.phone,
        branch: profile.branch,
        cgpa: parseFloat(profile.cgpa),
        graduationYear: parseInt(profile.graduationYear, 10),
        skills: profile.skills,
      };
      const res = hasProfile
        ? await API.put('/student/profile', payload)
        : await API.post('/student/profile', payload);
      setProfile(res.data.data);
      setHasProfile(true);
      showNotice('success', 'Academic profile saved successfully!');
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to save profile.');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleResumeUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      showNotice('error', 'Please select a PDF resume first.');
      return;
    }
    setResumeLoading(true);
    const formData = new FormData();
    formData.append('file', selectedFile);
    try {
      const res = await API.post('/student/profile/resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.data) {
        setProfile(res.data.data);
        setHasProfile(true);
        showNotice('success', 'Resume analyzed by Gemini AI and saved to your profile!');
      }
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to analyze resume.');
    } finally {
      setResumeLoading(false);
    }
  };

  const handleApply = async (jobId) => {
    setApplyingJobId(jobId);
    try {
      const res = await API.post(`/applications/apply/${jobId}`);
      if (res.data?.data) {
        showNotice('success', `Applied! Gemini AI Match Score: ${Math.round(res.data.data.aiMatchScore || 0)}%`);
        fetchMyApplications();
      }
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Application failed. Check eligibility & profile.');
    } finally {
      setApplyingJobId(null);
    }
  };

  const handleCompareWithAi = async (e) => {
    if (e) e.preventDefault();
    setComparing(true);
    setComparisonResult(null);

    try {
      if (compareMode === 'drive') {
        if (!selectedJobId) {
          showNotice('error', 'Please select a job drive to compare.');
          setComparing(false);
          return;
        }
        const selectedJob = jobs.find((j) => String(j.id) === String(selectedJobId));
        if (compareFile) {
          const jdText = `Company: ${selectedJob?.companyName}\nRole: ${selectedJob?.title}\nRequired Skills: ${selectedJob?.requiredSkills || ''}\nDescription: ${selectedJob?.description || ''}`;
          const fd = new FormData();
          fd.append('resume', compareFile);
          fd.append('jobDescription', jdText);
          fd.append('conversationId', `${user.email}-cmp-${selectedJobId}`);
          const res = await API.post('/ai/review-pdf', fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          setComparisonResult(res.data?.data);
        } else {
          const res = await API.post(`/ai/compare-job/${selectedJobId}`, {
            conversationId: `${user.email}-cmp-${selectedJobId}`,
          });
          setComparisonResult(res.data?.data);
        }
      } else {
        if (!compareFile) {
          showNotice('error', 'Please upload a PDF resume for custom Job Description comparison.');
          setComparing(false);
          return;
        }
        if (!customJd.trim()) {
          showNotice('error', 'Please paste a Job Description.');
          setComparing(false);
          return;
        }
        const fd = new FormData();
        fd.append('resume', compareFile);
        fd.append('jobDescription', customJd);
        fd.append('conversationId', `${user.email}-custom-${Date.now()}`);
        const res = await API.post('/ai/review-pdf', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setComparisonResult(res.data?.data);
      }
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'AI comparison failed. Upload your PDF resume or complete profile first.');
    } finally {
      setComparing(false);
    }
  };

  const openJobComparator = (jobId) => {
    setCompareMode('drive');
    setSelectedJobId(String(jobId));
    setComparisonResult(null);
    setActiveNav('ai-compare');
  };

  const checkJobEligibility = (job) => {
    if (!hasProfile || !profile.cgpa || !profile.branch) {
      return { ok: false, reason: 'Complete academic profile' };
    }
    if (job.minimumCgpa && profile.cgpa < job.minimumCgpa) {
      return { ok: false, reason: `Requires ${job.minimumCgpa}+ CGPA` };
    }
    if (job.graduationYear && profile.graduationYear && Number(profile.graduationYear) !== Number(job.graduationYear)) {
      return { ok: false, reason: `Batch ${job.graduationYear} only` };
    }
    if (job.eligibleBranches && !job.eligibleBranches.toLowerCase().includes(profile.branch.trim().toLowerCase())) {
      return { ok: false, reason: `Branches: ${job.eligibleBranches}` };
    }
    return { ok: true, reason: 'Eligible' };
  };

  const appliedJobIds = new Set(myApplications.map((a) => a.jobDriveId));
  const shortlistedOrPlaced = myApplications.filter((a) => ['SHORTLISTED', 'INTERVIEW', 'ACCEPTED'].includes(a.status)).length;
  const eligibleCount = jobs.filter((j) => checkJobEligibility(j).ok).length;

  const navItems = [
    { id: 'overview', label: 'Home', icon: Home },
    { id: 'companies', label: 'Companies', icon: Building2, badge: companies.length },
    { id: 'ai-compare', label: 'AI Resume vs JD', icon: Sparkles },
    { id: 'drives', label: 'Job Drives', icon: Briefcase, badge: jobs.length },
    { id: 'applications', label: 'My Applications', icon: FileCheck2, badge: myApplications.length },
    { id: 'profile', label: 'Profile & Resume', icon: User },
  ];

  const getStatusStyle = (status) => {
    switch (status) {
      case 'ACCEPTED': return 'bg-emerald-100 text-emerald-700';
      case 'SHORTLISTED': return 'bg-blue-100 text-blue-700';
      case 'INTERVIEW': return 'bg-purple-100 text-purple-700';
      case 'REJECTED': return 'bg-red-100 text-red-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <DashboardLayout
      user={user}
      onLogout={onLogout}
      navItems={navItems}
      activeNav={activeNav}
      setActiveNav={(id) => { setActiveNav(id); setSearch(''); }}
      roleLabel="Student"
      breadcrumbs={activeNav === 'overview' ? 'Dashboard' : undefined}
    >
      {message.text && (
        <div
          className={`p-3.5 rounded-xl flex items-center justify-between gap-3 text-xs font-medium border ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
              : 'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/40 dark:border-red-800 dark:text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage({ type: '', text: '' })}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* ==================== HOME / OVERVIEW ==================== */}
      {activeNav === 'overview' && (
        <div className="space-y-6">
          {/* 4 Pastel KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#EEF4FF] to-[#F7FAFF] dark:from-blue-950/50 dark:to-slate-900 border border-blue-100 dark:border-blue-900/50 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">ATS Score</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    {profile.resumeAtsScore != null ? `${Math.round(profile.resumeAtsScore)}%` : '—'}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                    {profile.resumeFileName ? 'Analyzed' : 'Pending'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1.5">{profile.resumeFileName || 'Upload PDF resume'}</div>
              </div>
              <div className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/25">
                <Sparkles className="w-5 h-5" />
              </div>
            </div>

            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#ECFDF3] to-[#F6FEF9] dark:from-emerald-950/50 dark:to-slate-900 border border-emerald-100 dark:border-emerald-900/50 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Eligible Drives</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white">{eligibleCount}</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                    of {jobs.length} active
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1.5">Matches your CGPA &amp; branch</div>
              </div>
              <div className="w-11 h-11 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/25">
                <Target className="w-5 h-5" />
              </div>
            </div>

            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#FFF4ED] to-[#FFFAF6] dark:from-orange-950/50 dark:to-slate-900 border border-orange-100 dark:border-orange-900/50 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Applications</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white">{myApplications.length}</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">
                    Submitted
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1.5">Campus job applications</div>
              </div>
              <div className="w-11 h-11 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-md shadow-orange-500/25">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>

            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#F6F0FF] to-[#FBF8FF] dark:from-purple-950/50 dark:to-slate-900 border border-purple-100 dark:border-purple-900/50 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Shortlisted / Offers</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white">{shortlistedOrPlaced}</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                    {companies.length} companies
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1.5">Active interview stages</div>
              </div>
              <div className="w-11 h-11 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-600/25">
                <Award className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Quick Actions</h3>
              <p className="text-xs text-slate-400">Jump straight to AI tools, companies, and your resume</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button onClick={() => setActiveNav('ai-compare')} className="p-4 rounded-2xl bg-gradient-to-b from-blue-50/80 to-white dark:from-blue-950/30 dark:to-slate-900 border border-blue-100 dark:border-blue-900/40 hover:shadow-md transition-all text-center">
                <div className="w-10 h-10 mx-auto rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center mb-2"><Sparkles className="w-5 h-5" /></div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Compare Resume vs JD</div>
                <div className="text-[11px] text-slate-400 mt-0.5">AI skill gap analysis</div>
              </button>
              <button onClick={() => setActiveNav('companies')} className="p-4 rounded-2xl bg-gradient-to-b from-emerald-50/80 to-white dark:from-emerald-950/30 dark:to-slate-900 border border-emerald-100 dark:border-emerald-900/40 hover:shadow-md transition-all text-center">
                <div className="w-10 h-10 mx-auto rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2"><Building2 className="w-5 h-5" /></div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Explore Companies</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{companies.length} hiring partners</div>
              </button>
              <button onClick={() => setActiveNav('drives')} className="p-4 rounded-2xl bg-gradient-to-b from-amber-50/80 to-white dark:from-amber-950/30 dark:to-slate-900 border border-amber-100 dark:border-amber-900/40 hover:shadow-md transition-all text-center">
                <div className="w-10 h-10 mx-auto rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center mb-2"><Briefcase className="w-5 h-5" /></div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Apply to Drives</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{jobs.length} open positions</div>
              </button>
              <button onClick={() => setActiveNav('profile')} className="p-4 rounded-2xl bg-gradient-to-b from-purple-50/80 to-white dark:from-purple-950/30 dark:to-slate-900 border border-purple-100 dark:border-purple-900/40 hover:shadow-md transition-all text-center">
                <div className="w-10 h-10 mx-auto rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center mb-2"><Upload className="w-5 h-5" /></div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Upload PDF Resume</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Get Gemini ATS score</div>
              </button>
            </div>
          </div>

          {/* 2-Column Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
              <div className="p-4 bg-gradient-to-r from-blue-50/90 to-white dark:from-blue-950/30 dark:to-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Featured Campus Drives</h4>
                </div>
                <button onClick={() => setActiveNav('drives')} className="text-xs font-semibold text-blue-600 hover:underline">View all</button>
              </div>
              <div className="p-4 space-y-3">
                {jobs.slice(0, 4).map((job) => (
                  <div key={job.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">{job.title}</div>
                      <div className="text-[11px] text-slate-500">{job.companyName} • {job.packageDetails || 'Competitive'}</div>
                    </div>
                    <button
                      onClick={() => openJobComparator(job.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-300 text-[11px] font-semibold hover:bg-blue-100 shrink-0"
                    >
                      AI Match Check
                    </button>
                  </div>
                ))}
                {jobs.length === 0 && <div className="py-6 text-center text-xs text-slate-400">No active job drives yet.</div>}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
              <div className="p-4 bg-gradient-to-r from-emerald-50/90 to-white dark:from-emerald-950/30 dark:to-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Participating Companies</h4>
                </div>
                <button onClick={() => setActiveNav('companies')} className="text-xs font-semibold text-emerald-600 hover:underline">Explore all</button>
              </div>
              <div className="p-4 space-y-3">
                {companies.slice(0, 4).map((c) => (
                  <div key={c.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">{c.name}</div>
                      <div className="text-[11px] text-slate-500">{c.industry || 'Technology'}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                      {jobs.filter((j) => j.companyName === c.name).length} Drives
                    </span>
                  </div>
                ))}
                {companies.length === 0 && <div className="py-6 text-center text-xs text-slate-400">No companies registered yet.</div>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== COMPANIES DIRECTORY ==================== */}
      {activeNav === 'companies' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Campus Recruiting Companies</h2>
              <p className="text-xs text-slate-400">Browse onboarded companies, view their open roles, and compare your resume against their JDs.</p>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search companies..."
                className="pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {companies.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">No companies have joined the campus portal yet.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {companies
                .filter((c) => `${c.name} ${c.industry || ''} ${c.description || ''}`.toLowerCase().includes(search.toLowerCase()))
                .map((c) => {
                  const companyJobs = jobs.filter((j) => j.companyName === c.name);
                  return (
                    <div key={c.id} className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-bold flex items-center justify-center text-sm shrink-0">
                              {c.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{c.name}</h3>
                              <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">{c.industry || 'Corporate Partner'}</span>
                            </div>
                          </div>
                          {c.website && (
                            <a
                              href={c.website.startsWith('http') ? c.website : `https://${c.website}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                              title="Visit Website"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 leading-relaxed">
                          {c.description || 'Hiring campus graduates for full-time engineering and analyst positions.'}
                        </p>
                      </div>

                      <div className="space-y-2 pt-3 border-t border-slate-200/60 dark:border-slate-700">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Open Drives ({companyJobs.length})
                        </div>
                        {companyJobs.length === 0 ? (
                          <div className="text-[11px] text-slate-400 italic">No active drives right now</div>
                        ) : (
                          companyJobs.map((j) => (
                            <div key={j.id} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">{j.title}</div>
                                <div className="text-[10px] text-slate-400">{j.packageDetails || 'Competitive'} • Min {j.minimumCgpa ?? 0} CGPA</div>
                              </div>
                              <button
                                onClick={() => openJobComparator(j.id)}
                                className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-semibold shrink-0"
                              >
                                Compare AI
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* ==================== AI RESUME VS JD COMPARATOR ==================== */}
      {activeNav === 'ai-compare' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[11px] font-semibold mb-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Gemini AI Evaluation Rubric
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Compare Your Resume Against Any Job Description</h2>
                <p className="text-xs text-slate-400">
                  Evaluates Technical Skills (40%), Experience/Projects (20%), Education (15%), Keywords (15%), and Overall Fit (10%).
                </p>
              </div>
              <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0">
                <button
                  onClick={() => setCompareMode('drive')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    compareMode === 'drive' ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Campus Drive JD
                </button>
                <button
                  onClick={() => setCompareMode('custom')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    compareMode === 'custom' ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Custom JD
                </button>
              </div>
            </div>

            <form onSubmit={handleCompareWithAi} className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="space-y-4">
                {compareMode === 'drive' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Select Campus Job Drive
                    </label>
                    <select
                      value={selectedJobId}
                      onChange={(e) => setSelectedJobId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      {jobs.length === 0 && <option value="">No active drives available</option>}
                      {jobs.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.companyName} — {j.title} ({j.packageDetails || 'Campus Drive'})
                        </option>
                      ))}
                    </select>
                    {selectedJobId && jobs.find((j) => String(j.id) === String(selectedJobId)) && (
                      <div className="mt-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                        <div className="font-bold text-slate-800 dark:text-white">Job Description Preview</div>
                        <p className="line-clamp-4 leading-relaxed">
                          {jobs.find((j) => String(j.id) === String(selectedJobId)).description}
                        </p>
                        <div className="text-[11px] text-blue-600 font-medium pt-1">
                          Required Skills: {jobs.find((j) => String(j.id) === String(selectedJobId)).requiredSkills || 'Not specified'}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Paste Any External Job Description *
                    </label>
                    <textarea
                      rows="6"
                      value={customJd}
                      onChange={(e) => setCustomJd(e.target.value)}
                      placeholder="Paste full job description, responsibilities, and required skills here..."
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-4 flex flex-col justify-between">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Resume PDF {compareMode === 'drive' && profile.resumeFileName ? '(Optional — defaults to saved resume)' : '*'}
                  </label>
                  <div className="p-4 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => setCompareFile(e.target.files[0])}
                      className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100"
                    />
                    {compareMode === 'drive' && !compareFile && profile.resumeFileName && (
                      <div className="mt-2.5 flex items-center gap-2 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                        <FileText className="w-3.5 h-3.5" />
                        <span>Using saved resume: <strong>{profile.resumeFileName}</strong></span>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={comparing}
                  className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm shadow-blue-600/20 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {comparing ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Analyzing Resume vs JD with Gemini AI...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" /> Compare Resume Against JD
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Comparison Result */}
          {comparisonResult && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-blue-200/80 dark:border-blue-900/50 p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">AI Compatibility Report</h3>
                  <p className="text-xs text-slate-400">Detailed breakdown of strengths, missing skills, and project improvements</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="px-4 py-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-center shadow-md">
                    <div className="text-[10px] uppercase tracking-wider text-blue-100">Match Score</div>
                    <div className="text-2xl font-black">{comparisonResult.matchScore}%</div>
                  </div>
                  {compareMode === 'drive' && selectedJobId && !appliedJobIds.has(Number(selectedJobId)) && (
                    <button
                      onClick={() => handleApply(Number(selectedJobId))}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      Apply Now <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40">
                  <h4 className="font-bold text-emerald-800 dark:text-emerald-300 mb-2">Matching Technical Skills</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {(comparisonResult.matchingSkills || []).map((s, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-[11px]">{s}</span>
                    ))}
                    {(!comparisonResult.matchingSkills || comparisonResult.matchingSkills.length === 0) && (
                      <span className="text-slate-400">None identified</span>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40">
                  <h4 className="font-bold text-rose-800 dark:text-rose-300 mb-2">Missing / Gap Skills</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {(comparisonResult.missingSkills || []).map((s, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-semibold text-[11px]">{s}</span>
                    ))}
                    {(!comparisonResult.missingSkills || comparisonResult.missingSkills.length === 0) && (
                      <span className="text-slate-400">No major missing skills!</span>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700">
                  <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-2">Resume Strengths</h4>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                    {(comparisonResult.strengths || []).map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700">
                  <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-2">Weaknesses to Fix</h4>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                    {(comparisonResult.weaknesses || []).map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40">
                  <h4 className="font-bold text-blue-800 dark:text-blue-300 mb-2">Project Suggestions</h4>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                    {(comparisonResult.projectSuggestions || []).map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40">
                  <h4 className="font-bold text-amber-800 dark:text-amber-300 mb-2">ATS Keyword Tips</h4>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                    {(comparisonResult.atsSuggestions || []).map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== ACTIVE JOB DRIVES ==================== */}
      {activeNav === 'drives' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Active Campus Job Drives</h2>
              <p className="text-xs text-slate-400">Compare your resume with AI before applying, or submit your application in one click.</p>
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search role, company, or skill..."
              className="px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {jobs
              .filter((j) => `${j.title} ${j.companyName} ${j.requiredSkills || ''}`.toLowerCase().includes(search.toLowerCase()))
              .map((job) => {
                const elig = checkJobEligibility(job);
                const applied = appliedJobIds.has(job.id);
                return (
                  <div key={job.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider">{job.companyName}</span>
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">{job.title}</h3>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          elig.ok ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {elig.ok ? 'Eligible' : elig.reason}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{job.description}</p>
                      <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" /> {job.packageDetails || 'Competitive'}</span>
                        <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {job.location || 'Campus'}</span>
                        <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {job.deadline ? job.deadline.slice(0, 10) : 'Open'}</span>
                      </div>
                      {job.requiredSkills && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 rounded-lg">
                          <strong>Skills:</strong> {job.requiredSkills}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <button
                        onClick={() => openJobComparator(job.id)}
                        className="flex-1 py-2 px-3 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/60 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Compare JD
                      </button>
                      <button
                        onClick={() => handleApply(job.id)}
                        disabled={applied || applyingJobId === job.id}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition-colors ${
                          applied
                            ? 'bg-emerald-100 text-emerald-700 cursor-default'
                            : 'bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60'
                        }`}
                      >
                        {applied ? 'Applied ✓' : applyingJobId === job.id ? 'Scoring with AI...' : 'Apply Now'}
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ==================== MY APPLICATIONS ==================== */}
      {activeNav === 'applications' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">My Applications</h2>
            <p className="text-xs text-slate-400">Track recruiter updates and your Gemini AI compatibility feedback.</p>
          </div>
          {myApplications.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">You haven&apos;t applied to any drives yet.</div>
          ) : (
            <div className="space-y-3">
              {myApplications.map((app) => (
                <div key={app.id} className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{app.jobTitle}</span>
                      <span className="text-xs font-semibold text-blue-600">@ {app.companyName}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{app.aiFeedback}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">
                      {Math.round(app.aiMatchScore || 0)}% AI Fit
                    </span>
                    <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${getStatusStyle(app.status)}`}>
                      {app.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== PROFILE & RESUME ==================== */}
      {activeNav === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Upload Resume PDF */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">AI Resume Analyzer (PDF)</h3>
              <p className="text-xs text-slate-400">Upload your PDF resume for Gemini AI ATS scoring &amp; automatic skill extraction.</p>
            </div>
            <form onSubmit={handleResumeUpload} className="space-y-4">
              <div className="p-5 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-center">
                <Upload className="w-7 h-7 text-blue-500 mx-auto mb-2" />
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setSelectedFile(e.target.files[0])}
                  className="text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                />
              </div>
              <button
                type="submit"
                disabled={resumeLoading}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {resumeLoading ? 'Analyzing with Gemini AI...' : 'Upload & Analyze Resume'}
              </button>
            </form>

            {profile.resumeAtsScore != null && (
              <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-white">General ATS Score</span>
                  <span className="text-lg font-black text-blue-600">{Math.round(profile.resumeAtsScore)} / 100</span>
                </div>
                {profile.extractedSkills && (
                  <p className="text-slate-600 dark:text-slate-300"><strong>Extracted Skills:</strong> {profile.extractedSkills}</p>
                )}
                {profile.aiFeedback && (
                  <p className="text-slate-600 dark:text-slate-300"><strong>AI Feedback:</strong> {profile.aiFeedback}</p>
                )}
              </div>
            )}
          </div>

          {/* Academic Details Form */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Academic &amp; Skills Profile</h3>
              <p className="text-xs text-slate-400">Used by the rule engine to verify your eligibility for campus drives.</p>
            </div>
            <form onSubmit={handleProfileSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Phone *</label>
                  <input required value={profile.phone || ''} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="9876543210" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Branch *</label>
                  <input required value={profile.branch || ''} onChange={(e) => setProfile({ ...profile, branch: e.target.value })} placeholder="CS / IT / ENTC" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">CGPA (0 - 10) *</label>
                  <input type="number" step="0.01" min="0" max="10" required value={profile.cgpa ?? ''} onChange={(e) => setProfile({ ...profile, cgpa: e.target.value })} placeholder="8.5" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Graduation Year *</label>
                  <input type="number" required value={profile.graduationYear ?? 2026} onChange={(e) => setProfile({ ...profile, graduationYear: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Technical Skills *</label>
                <textarea rows="3" required value={profile.skills || ''} onChange={(e) => setProfile({ ...profile, skills: e.target.value })} placeholder="Java, Spring Boot, React, MySQL, AWS..." className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <button
                type="submit"
                disabled={profileLoading}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-60"
              >
                {profileLoading ? 'Saving...' : 'Save Academic Profile'}
              </button>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
