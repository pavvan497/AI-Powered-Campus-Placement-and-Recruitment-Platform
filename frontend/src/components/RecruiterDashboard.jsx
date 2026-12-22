import React, { useState, useEffect } from 'react';
import API from '../services/api';
import DashboardLayout from './DashboardLayout';
import {
  Home, Briefcase, Sparkles, Building2, PlusCircle, Users,
  CheckCircle2, AlertCircle, MapPin, DollarSign, Calendar,
  Power, Trash2, X, Award, Target, TrendingUp, RefreshCw
} from 'lucide-react';

export default function RecruiterDashboard({ user, onLogout }) {
  const [activeNav, setActiveNav] = useState('overview');
  const [myJobs, setMyJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);

  // AI Talent Matcher state
  const [matcherJobId, setMatcherJobId] = useState('');
  const [aiCandidates, setAiCandidates] = useState([]);
  const [matchingLoading, setMatchingLoading] = useState(false);

  const [recruiterProfile, setRecruiterProfile] = useState(null);
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [submittingCompany, setSubmittingCompany] = useState(false);
  const [companyForm, setCompanyForm] = useState({
    companyName: '',
    industry: 'Technology / IT',
    website: '',
    description: '',
    designation: 'Talent Acquisition Lead',
    phone: '',
  });

  const [showPostModal, setShowPostModal] = useState(false);
  const [submittingJob, setSubmittingJob] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [newJob, setNewJob] = useState({
    title: '',
    description: '',
    packageDetails: '',
    location: '',
    minimumCgpa: '',
    eligibleBranches: 'CS, IT',
    graduationYear: 2026,
    requiredSkills: '',
    deadline: '',
  });

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    await Promise.all([fetchProfile(), fetchMyJobs()]);
  };

  const fetchProfile = async () => {
    try {
      const res = await API.get('/recruiter/profile');
      if (res.data?.data) setRecruiterProfile(res.data.data);
    } catch {
      console.log('Recruiter profile not set yet');
    }
  };

  const fetchMyJobs = async () => {
    try {
      const res = await API.get('/jobs/my-jobs');
      if (res.data?.data) {
        setMyJobs(res.data.data);
        if (res.data.data.length > 0 && !matcherJobId) {
          setMatcherJobId(String(res.data.data[0].id));
        } else if (res.data.data.length === 0) {
          setMatcherJobId('');
        }
      }
    } catch (err) {
      console.error('Error fetching my jobs', err);
    }
  };

  const showNotice = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const handleSelectJob = async (job) => {
    setSelectedJob(job);
    setLoadingApplicants(true);
    try {
      const res = await API.get(`/applications/job/${job.id}`);
      const sorted = [...(res.data?.data || [])].sort((a, b) => (b.aiMatchScore || 0) - (a.aiMatchScore || 0));
      setApplicants(sorted);
    } catch {
      showNotice('error', 'Failed to load applicants for this job.');
    } finally {
      setLoadingApplicants(false);
    }
  };

  const handleStatusUpdate = async (appId, status) => {
    try {
      await API.put(`/applications/${appId}/status`, { status });
      showNotice('success', `Candidate status updated to ${status}`);
      if (selectedJob) handleSelectJob(selectedJob);
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to update candidate status.');
    }
  };

  const handleRunAiMatcher = async () => {
    if (!matcherJobId) {
      showNotice('error', 'Select a job drive first.');
      return;
    }
    setMatchingLoading(true);
    setAiCandidates([]);
    try {
      const res = await API.get(`/applications/job/${matcherJobId}/ai-candidates`);
      setAiCandidates(res.data?.data || []);
      showNotice('success', 'AI Talent Discovery completed!');
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to run AI candidate matching.');
    } finally {
      setMatchingLoading(false);
    }
  };

  const handleSetupCompany = async (e) => {
    e.preventDefault();
    setSubmittingCompany(true);
    try {
      const compRes = await API.post('/companies', {
        name: companyForm.companyName,
        industry: companyForm.industry,
        website: companyForm.website,
        description: companyForm.description,
      });
      const profRes = await API.post('/recruiter/profile', {
        companyId: compRes.data.data.id,
        designation: companyForm.designation,
        phone: companyForm.phone,
      });
      setRecruiterProfile(profRes.data.data);
      setShowCompanyModal(false);
      showNotice('success', 'Company & Recruiter Profile configured!');
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to setup company profile.');
    } finally {
      setSubmittingCompany(false);
    }
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    setSubmittingJob(true);
    try {
      const payload = {
        ...newJob,
        minimumCgpa: newJob.minimumCgpa ? parseFloat(newJob.minimumCgpa) : null,
        graduationYear: newJob.graduationYear ? parseInt(newJob.graduationYear, 10) : null,
        deadline: newJob.deadline ? `${newJob.deadline}T23:59:59` : null,
      };
      await API.post('/jobs', payload);
      showNotice('success', 'Job drive posted successfully!');
      setShowPostModal(false);
      setNewJob({
        title: '', description: '', packageDetails: '', location: '',
        minimumCgpa: '', eligibleBranches: 'CS, IT', graduationYear: 2026,
        requiredSkills: '', deadline: '',
      });
      fetchAll();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to post job.');
    } finally {
      setSubmittingJob(false);
    }
  };

  const handleToggleJob = async (jobId) => {
    try {
      await API.put(`/jobs/${jobId}/toggle`);
      showNotice('success', 'Job status updated.');
      fetchAll();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Unable to update job.');
    }
  };

  const handleDeleteJob = async (jobId, title) => {
    if (!window.confirm(`Delete job drive "${title}"?`)) return;
    try {
      await API.delete(`/jobs/${jobId}`);
      showNotice('success', `Deleted "${title}".`);
      if (selectedJob?.id === jobId) {
        setSelectedJob(null);
        setApplicants([]);
      }
      fetchAll();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Unable to delete job.');
    }
  };

  const handleOpenJobModal = () => {
    if (!recruiterProfile) setShowCompanyModal(true);
    else setShowPostModal(true);
  };

  const driveList = myJobs;

  const navItems = [
    { id: 'overview', label: 'Home', icon: Home },
    { id: 'drives', label: 'Job Tracker', icon: Briefcase, badge: driveList.length },
    { id: 'ai-matcher', label: 'AI Candidate Match', icon: Sparkles },
    { id: 'company', label: 'Company Profile', icon: Building2 },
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
      setActiveNav={setActiveNav}
      roleLabel="Recruiter"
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

      {!recruiterProfile && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Building2 className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <div className="text-xs font-bold text-amber-900 dark:text-amber-200">Company Profile Setup Required</div>
              <div className="text-[11px] text-amber-700 dark:text-amber-300">Link your recruiter account to a company to post job drives.</div>
            </div>
          </div>
          <button
            onClick={() => setShowCompanyModal(true)}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0"
          >
            Setup Company Profile
          </button>
        </div>
      )}

      {/* ==================== HOME / OVERVIEW ==================== */}
      {activeNav === 'overview' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {recruiterProfile ? `${recruiterProfile.companyName} Recruiting Hub` : 'Recruiter Command Center'}
              </h2>
              <p className="text-xs text-slate-400">Discover top talent with Gemini AI and manage your campus hiring drives.</p>
            </div>
            <button
              onClick={handleOpenJobModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm"
            >
              <PlusCircle className="w-4 h-4" /> Post Job Drive
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#EEF4FF] to-[#F7FAFF] dark:from-blue-950/50 dark:to-slate-900 border border-blue-100 dark:border-blue-900/50 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">My Drives</div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{myJobs.length}</div>
                <div className="text-[11px] text-slate-400 mt-1">{myJobs.filter((j) => j.active).length} active</div>
              </div>
              <div className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center"><Briefcase className="w-5 h-5" /></div>
            </div>

            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#ECFDF3] to-[#F6FEF9] dark:from-emerald-950/50 dark:to-slate-900 border border-emerald-100 dark:border-emerald-900/50 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Active Drives</div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
                  {myJobs.filter((j) => j.active).length}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">Currently open</div>
              </div>
              <div className="w-11 h-11 rounded-full bg-emerald-500 text-white flex items-center justify-center"><Target className="w-5 h-5" /></div>
            </div>

            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#FFF4ED] to-[#FFFAF6] dark:from-orange-950/50 dark:to-slate-900 border border-orange-100 dark:border-orange-900/50 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Selected Applicants</div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
                  {applicants.filter((a) => ['SHORTLISTED', 'INTERVIEW', 'ACCEPTED'].includes(a.status)).length}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">In current drive</div>
              </div>
              <div className="w-11 h-11 rounded-full bg-orange-500 text-white flex items-center justify-center"><Award className="w-5 h-5" /></div>
            </div>

            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#F6F0FF] to-[#FBF8FF] dark:from-purple-950/50 dark:to-slate-900 border border-purple-100 dark:border-purple-900/50 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">AI Talent Pool</div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{aiCandidates.length || 'Ready'}</div>
                <div className="text-[11px] text-slate-400 mt-1">Gemini Matchmaker</div>
              </div>
              <div className="w-11 h-11 rounded-full bg-purple-600 text-white flex items-center justify-center"><Sparkles className="w-5 h-5" /></div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Quick Actions</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button onClick={() => setActiveNav('ai-matcher')} className="p-4 rounded-2xl bg-gradient-to-b from-blue-50/80 to-white dark:from-blue-950/30 dark:to-slate-900 border border-blue-100 dark:border-blue-900/40 hover:shadow-md transition-all text-center">
                <div className="w-10 h-10 mx-auto rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center mb-2"><Sparkles className="w-5 h-5" /></div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Find Matching Candidates (AI)</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Scan entire student pool</div>
              </button>
              <button onClick={handleOpenJobModal} className="p-4 rounded-2xl bg-gradient-to-b from-emerald-50/80 to-white dark:from-emerald-950/30 dark:to-slate-900 border border-emerald-100 dark:border-emerald-900/40 hover:shadow-md transition-all text-center">
                <div className="w-10 h-10 mx-auto rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2"><PlusCircle className="w-5 h-5" /></div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Post New Job Drive</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Set eligibility &amp; skills</div>
              </button>
              <button onClick={() => setActiveNav('drives')} className="p-4 rounded-2xl bg-gradient-to-b from-purple-50/80 to-white dark:from-purple-950/30 dark:to-slate-900 border border-purple-100 dark:border-purple-900/40 hover:shadow-md transition-all text-center">
                <div className="w-10 h-10 mx-auto rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center mb-2"><Users className="w-5 h-5" /></div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Review Applicants</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Shortlist &amp; send offers</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== JOB TRACKER & APPLICANTS ==================== */}
      {activeNav === 'drives' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Job Drives</h3>
              <button
                onClick={handleOpenJobModal}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                <PlusCircle className="w-3.5 h-3.5" /> New Drive
              </button>
            </div>

            {driveList.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
                No job drives posted yet.
              </div>
            ) : (
              driveList.map((job) => (
                <div
                  key={job.id}
                  onClick={() => handleSelectJob(job)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    selectedJob?.id === job.id
                      ? 'bg-blue-50/50 dark:bg-blue-950/30 border-blue-400 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold text-blue-600 uppercase">{job.companyName}</span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{job.title}</h4>
                    </div>
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button onClick={() => handleToggleJob(job.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600" title="Toggle Active/Closed">
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDeleteJob(job.id, job.title)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600" title="Delete Drive">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-500">
                    <span>{job.packageDetails || 'Competitive'}</span>
                    <span>•</span>
                    <span>Min {job.minimumCgpa ?? 0} CGPA</span>
                    <span>•</span>
                    <span className={job.active ? 'text-emerald-600 font-semibold' : 'text-slate-400'}>
                      {job.active ? 'Active' : 'Closed'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-7">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm min-h-[380px]">
              {!selectedJob ? (
                <div className="h-72 flex flex-col items-center justify-center text-center text-xs text-slate-400">
                  <Users className="w-8 h-8 mb-2 opacity-50" />
                  Select a job drive on the left to inspect applicants &amp; update hiring statuses.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">{selectedJob.title}</h3>
                      <p className="text-xs text-slate-400">Applicants sorted by Gemini AI Match Score</p>
                    </div>
                    <button
                      onClick={() => { setMatcherJobId(String(selectedJob.id)); setActiveNav('ai-matcher'); }}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-600 text-xs font-semibold hover:bg-blue-100 inline-flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> AI Talent Discovery
                    </button>
                  </div>

                  {loadingApplicants ? (
                    <div className="py-12 text-center text-xs text-slate-400">Loading applicants...</div>
                  ) : applicants.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400">No applications received for this drive yet.</div>
                  ) : (
                    <div className="space-y-3">
                      {applicants.map((app) => (
                        <div key={app.id} className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-sm font-bold text-slate-900 dark:text-white">{app.studentName}</div>
                              <div className="text-[11px] text-slate-400">{app.studentEmail}</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
                                {Math.round(app.aiMatchScore || 0)}% Match
                              </span>
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${getStatusStyle(app.status)}`}>
                                {app.status}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-100 dark:border-slate-700">
                            {app.aiFeedback}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {['SHORTLISTED', 'INTERVIEW', 'ACCEPTED', 'REJECTED'].map((st) => (
                              <button
                                key={st}
                                onClick={() => handleStatusUpdate(app.id, st)}
                                disabled={app.status === st}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                                  app.status === st
                                    ? 'bg-slate-200 text-slate-500 cursor-default'
                                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-blue-50 hover:text-blue-600'
                                }`}
                              >
                                Mark {st}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== AI CANDIDATE MATCHER ==================== */}
      {activeNav === 'ai-matcher' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-600 text-[11px] font-semibold mb-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Gemini AI Candidate Discovery
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Find Matching Candidates Across Campus</h2>
                <p className="text-xs text-slate-400">
                  Evaluates registered student resumes &amp; skills against your Job Drive requirements, even before students apply.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <select
                  value={matcherJobId}
                  onChange={(e) => setMatcherJobId(e.target.value)}
                  className="px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {driveList.length === 0 && <option value="">No drives available</option>}
                  {driveList.map((j) => (
                    <option key={j.id} value={j.id}>{j.companyName} — {j.title}</option>
                  ))}
                </select>
                <button
                  onClick={handleRunAiMatcher}
                  disabled={matchingLoading || !matcherJobId}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60 inline-flex items-center gap-1.5"
                >
                  {matchingLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {matchingLoading ? 'Matching with AI...' : 'Find Matching Candidates'}
                </button>
              </div>
            </div>
          </div>

          {aiCandidates.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {aiCandidates.map((c) => (
                <div key={c.studentUserId} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">{c.studentName}</h4>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.eligible ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {c.eligible ? 'Eligible' : 'Ineligible'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {c.studentEmail} • {c.branch || 'N/A'} • CGPA: {c.cgpa ?? 'N/A'}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-lg font-black text-blue-600">{Math.round(c.aiMatchScore || 0)}%</div>
                      <div className="text-[10px] text-slate-400">AI Match</div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                    {c.aiFeedback}
                  </p>

                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <span className="text-slate-500 truncate max-w-[65%]">
                      <strong>Skills:</strong> {c.extractedSkills || c.skills || 'Not listed'}
                    </span>
                    {c.alreadyApplied ? (
                      <span className={`px-2 py-0.5 rounded-full font-bold ${getStatusStyle(c.applicationStatus)}`}>
                        Applied ({c.applicationStatus})
                      </span>
                    ) : (
                      <span className="text-slate-400 italic">Not applied yet</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== COMPANY PROFILE ==================== */}
      {activeNav === 'company' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm max-w-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Recruiter &amp; Company Profile</h3>
              <p className="text-xs text-slate-400">Your organization linked with the campus placement portal</p>
            </div>
            {!recruiterProfile && (
              <button onClick={() => setShowCompanyModal(true)} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
                Setup Now
              </button>
            )}
          </div>
          {recruiterProfile ? (
            <div className="space-y-3 text-xs bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl">
              <div><strong className="text-slate-500">Company:</strong> <span className="font-bold text-slate-900 dark:text-white">{recruiterProfile.companyName}</span></div>
              <div><strong className="text-slate-500">Recruiter:</strong> {recruiterProfile.name} ({recruiterProfile.email})</div>
              <div><strong className="text-slate-500">Designation:</strong> {recruiterProfile.designation}</div>
              <div><strong className="text-slate-500">Phone:</strong> {recruiterProfile.phone}</div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">No company linked yet. Click &quot;Setup Now&quot; to link your company.</p>
          )}
        </div>
      )}

      {/* ==================== MODAL: COMPANY SETUP ==================== */}
      {showCompanyModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Setup Company &amp; Recruiter Profile</h3>
            <form onSubmit={handleSetupCompany} className="space-y-3 text-xs">
              <input required placeholder="Company Name *" value={companyForm.companyName} onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Industry" value={companyForm.industry} onChange={(e) => setCompanyForm({ ...companyForm, industry: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input placeholder="Website" value={companyForm.website} onChange={(e) => setCompanyForm({ ...companyForm, website: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Designation *" value={companyForm.designation} onChange={(e) => setCompanyForm({ ...companyForm, designation: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input required placeholder="Phone *" value={companyForm.phone} onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <textarea rows="2" placeholder="Company Description" value={companyForm.description} onChange={(e) => setCompanyForm({ ...companyForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCompanyModal(false)} className="px-4 py-2 rounded-xl text-slate-500">Cancel</button>
                <button type="submit" disabled={submittingCompany} className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold">{submittingCompany ? 'Saving...' : 'Save & Continue'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: POST JOB DRIVE ==================== */}
      {showPostModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Post New Job Drive</h3>
            <form onSubmit={handlePostJob} className="space-y-3 text-xs">
              <input required placeholder="Job Title * (e.g. Software Engineer)" value={newJob.title} onChange={(e) => setNewJob({ ...newJob, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Package (e.g. 12 LPA)" value={newJob.packageDetails} onChange={(e) => setNewJob({ ...newJob, packageDetails: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input placeholder="Location" value={newJob.location} onChange={(e) => setNewJob({ ...newJob, location: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input type="number" step="0.1" placeholder="Min CGPA" value={newJob.minimumCgpa} onChange={(e) => setNewJob({ ...newJob, minimumCgpa: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input placeholder="Branches (CS, IT)" value={newJob.eligibleBranches} onChange={(e) => setNewJob({ ...newJob, eligibleBranches: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input type="number" placeholder="Grad Year" value={newJob.graduationYear} onChange={(e) => setNewJob({ ...newJob, graduationYear: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Required Skills (Java, React...)" value={newJob.requiredSkills} onChange={(e) => setNewJob({ ...newJob, requiredSkills: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input type="date" value={newJob.deadline} onChange={(e) => setNewJob({ ...newJob, deadline: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <textarea required rows="3" placeholder="Job Description & Responsibilities *" value={newJob.description} onChange={(e) => setNewJob({ ...newJob, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowPostModal(false)} className="px-4 py-2 rounded-xl text-slate-500">Cancel</button>
                <button type="submit" disabled={submittingJob} className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold">{submittingJob ? 'Posting...' : 'Publish Drive'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
