import React, { useState, useEffect } from 'react';
import API from '../services/api';
import DashboardLayout from './DashboardLayout';
import {
  Home, Users, Building2, Briefcase, FileCheck2, UserCog,
  Download, Plus, Pencil, Trash2, Search, CheckCircle2, AlertCircle,
  TrendingUp, Target, Clock, Award, Sparkles, RefreshCw, X, Power, ExternalLink, KeyRound
} from 'lucide-react';

export default function AdminDashboard({ user, onLogout }) {
  const [activeNav, setActiveNav] = useState('overview');
  const [subTab, setSubTab] = useState('overview'); // 'overview' | 'analytics'
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [recruiters, setRecruiters] = useState([]);

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [message, setMessage] = useState({ type: '', text: '' });

  // Modals
  const [studentModal, setStudentModal] = useState({ open: false, mode: 'add', data: null });
  const [companyModal, setCompanyModal] = useState({ open: false, mode: 'add', data: null });
  const [jobModal, setJobModal] = useState({ open: false, mode: 'add', data: null });
  const [applicantsModal, setApplicantsModal] = useState({ open: false, job: null, list: [] });
  const [passwordModal, setPasswordModal] = useState({ open: false, name: '', email: '', newPassword: '' });

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [dashRes, studRes, compRes, jobRes, appRes, recRes] = await Promise.all([
        API.get('/admin/dashboard'),
        API.get('/admin/students'),
        API.get('/admin/companies'),
        API.get('/admin/jobs'),
        API.get('/admin/applications'),
        API.get('/admin/recruiters'),
      ]);
      setStats(dashRes.data?.data || null);
      setStudents(studRes.data?.data || []);
      setCompanies(compRes.data?.data || []);
      setJobs(jobRes.data?.data || []);
      setApplications(appRes.data?.data || []);
      setRecruiters(recRes.data?.data || []);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to load TPO data.' });
    } finally {
      setLoading(false);
    }
  };

  const showNotice = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  // CSV Export
  const handleExportCsv = () => {
    const rows = [
      ['Type', 'Name/Title', 'Email/Company', 'Branch/Location', 'CGPA/Package', 'Score', 'Status'],
      ...students.map((s) => [
        'Student', s.name, s.email, s.branch || '-', s.cgpa ?? '-', s.resumeAtsScore ?? '-', s.placed ? 'PLACED' : 'UNPLACED',
      ]),
      ...applications.map((a) => [
        'Application', a.jobTitle, `${a.studentName} (${a.companyName})`, '-', '-', a.aiMatchScore ?? '-', a.status,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tpo-placement-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showNotice('success', 'Placement report exported as CSV.');
  };

  // Student CRUD
  const handleSaveStudent = async (e) => {
    e.preventDefault();
    const d = studentModal.data;
    try {
      const payload = {
        ...d,
        cgpa: d.cgpa !== '' && d.cgpa !== null ? parseFloat(d.cgpa) : null,
        graduationYear: d.graduationYear !== '' && d.graduationYear !== null ? parseInt(d.graduationYear, 10) : null,
      };
      if (studentModal.mode === 'add') {
        await API.post('/admin/students', payload);
        showNotice('success', 'Student added successfully.');
      } else {
        await API.put(`/admin/students/${d.userId}`, payload);
        showNotice('success', 'Student updated successfully.');
      }
      setStudentModal({ open: false, mode: 'add', data: null });
      loadAll();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to save student.');
    }
  };

  const handleDeleteStudent = async (userId, name) => {
    if (!window.confirm(`Remove student "${name}" and all their applications?`)) return;
    try {
      await API.delete(`/admin/students/${userId}`);
      showNotice('success', `Removed student ${name}.`);
      loadAll();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to delete student.');
    }
  };

  // Company CRUD
  const handleSaveCompany = async (e) => {
    e.preventDefault();
    const d = companyModal.data;
    try {
      if (companyModal.mode === 'add') {
        await API.post('/admin/companies', d);
        showNotice('success', 'Company added successfully.');
      } else {
        await API.put(`/admin/companies/${d.id}`, d);
        showNotice('success', 'Company updated successfully.');
      }
      setCompanyModal({ open: false, mode: 'add', data: null });
      loadAll();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to save company.');
    }
  };

  const handleDeleteCompany = async (id, name) => {
    if (!window.confirm(`Delete "${name}" and all associated drives/applications?`)) return;
    try {
      await API.delete(`/admin/companies/${id}`);
      showNotice('success', `Removed company ${name}.`);
      loadAll();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to delete company.');
    }
  };

  // Job Drive CRUD
  const handleSaveJob = async (e) => {
    e.preventDefault();
    const d = jobModal.data;
    try {
      const payload = {
        title: d.title,
        description: d.description,
        packageDetails: d.packageDetails,
        location: d.location,
        minimumCgpa: d.minimumCgpa !== '' && d.minimumCgpa !== null ? parseFloat(d.minimumCgpa) : null,
        eligibleBranches: d.eligibleBranches,
        graduationYear: d.graduationYear !== '' && d.graduationYear !== null ? parseInt(d.graduationYear, 10) : null,
        requiredSkills: d.requiredSkills,
        deadline: d.deadline ? (d.deadline.length === 10 ? `${d.deadline}T23:59:59` : d.deadline) : null,
      };
      if (jobModal.mode === 'add') {
        await API.post(`/admin/jobs/${d.companyId}`, payload);
        showNotice('success', 'Job drive posted successfully.');
      } else {
        await API.put(`/admin/jobs/${d.id}`, payload);
        showNotice('success', 'Job drive updated successfully.');
      }
      setJobModal({ open: false, mode: 'add', data: null });
      loadAll();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to save job drive.');
    }
  };

  const handleToggleJob = async (id) => {
    try {
      await API.put(`/admin/jobs/${id}/toggle`);
      showNotice('success', 'Job drive status toggled.');
      loadAll();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to toggle job.');
    }
  };

  const handleDeleteJob = async (id, title) => {
    if (!window.confirm(`Delete job drive "${title}"?`)) return;
    try {
      await API.delete(`/admin/jobs/${id}`);
      showNotice('success', `Deleted job drive "${title}".`);
      loadAll();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to delete job drive.');
    }
  };

  const handleViewJobApplicants = async (job) => {
    try {
      const res = await API.get(`/applications/job/${job.id}`);
      const list = (res.data?.data || []).sort((a, b) => (b.aiMatchScore || 0) - (a.aiMatchScore || 0));
      setApplicantsModal({ open: true, job, list });
    } catch (err) {
      showNotice('error', 'Failed to load applicants.');
    }
  };

  // Application Status & Delete
  const handleStatusChange = async (appId, nextStatus) => {
    try {
      await API.put(`/admin/applications/${appId}/status`, { status: nextStatus });
      showNotice('success', `Status updated to ${nextStatus}.`);
      loadAll();
      if (applicantsModal.open && applicantsModal.job) {
        handleViewJobApplicants(applicantsModal.job);
      }
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleDeleteApplication = async (appId) => {
    if (!window.confirm('Remove this application record?')) return;
    try {
      await API.delete(`/admin/applications/${appId}`);
      showNotice('success', 'Application removed.');
      loadAll();
    } catch (err) {
      showNotice('error', 'Failed to remove application.');
    }
  };

  const handleDeleteRecruiter = async (email, name) => {
    if (!window.confirm(`Remove recruiter "${name}" (${email})?`)) return;
    try {
      await API.delete(`/admin/recruiters?email=${encodeURIComponent(email)}`);
      showNotice('success', `Recruiter ${name} removed.`);
      loadAll();
    } catch (err) {
      showNotice('error', err.response?.data?.message || 'Failed to remove recruiter.');
    }
  };

  const navItems = [
    { id: 'overview', label: 'Home', icon: Home },
    { id: 'students', label: 'Students', icon: Users, badge: students.length },
    { id: 'companies', label: 'Companies', icon: Building2, badge: companies.length },
    { id: 'jobs', label: 'Job Tracker', icon: Briefcase, badge: jobs.filter((j) => j.active).length },
    { id: 'applications', label: 'Offers & Apps', icon: FileCheck2, badge: applications.length },
    { id: 'recruiters', label: 'Recruiters', icon: UserCog, badge: recruiters.length },
  ];

  const getStatusStyle = (status) => {
    switch (status) {
      case 'ACCEPTED': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
      case 'SHORTLISTED': return 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300';
      case 'INTERVIEW': return 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300';
      case 'REJECTED': return 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300';
      default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    }
  };

  const openAddStudent = () => {
    setStudentModal({
      open: true,
      mode: 'add',
      data: { name: '', email: '', password: '', phone: '', branch: 'CS', cgpa: '', graduationYear: 2026, skills: '' },
    });
  };

  const openAddCompany = () => {
    setCompanyModal({
      open: true,
      mode: 'add',
      data: { name: '', industry: 'Technology / IT', website: '', description: '' },
    });
  };

  const openAddJob = () => {
    if (companies.length === 0) {
      showNotice('error', 'Please add at least one company first before posting a job drive.');
      return;
    }
    setJobModal({
      open: true,
      mode: 'add',
      data: {
        companyId: companies[0].id,
        title: '',
        description: '',
        packageDetails: '',
        location: '',
        minimumCgpa: 7.0,
        eligibleBranches: 'CS, IT, ENTC',
        graduationYear: 2026,
        requiredSkills: '',
        deadline: '',
      },
    });
  };

  return (
    <DashboardLayout
      user={user}
      onLogout={onLogout}
      navItems={navItems}
      activeNav={activeNav}
      setActiveNav={(id) => { setActiveNav(id); setSearch(''); }}
      roleLabel="Admin"
      breadcrumbs={activeNav === 'overview' ? 'Dashboard' : undefined}
    >
      {/* Feedback Banner */}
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

      {/* ==================== OVERVIEW / HOME ==================== */}
      {activeNav === 'overview' && (
        <div className="space-y-6">
          {/* Sub-tabs + Download button (Matching reference image) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSubTab('overview')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  subTab === 'overview'
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setSubTab('analytics')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  subTab === 'analytics'
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Analytics
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={loadAll}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </button>
              <button
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm shadow-blue-600/20 transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> Download
              </button>
            </div>
          </div>

          {/* 4 Pastel Gradient KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Blue Card */}
            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#EEF4FF] to-[#F7FAFF] dark:from-blue-950/50 dark:to-slate-900 border border-blue-100/90 dark:border-blue-900/50 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Total Students
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    {stats?.totalStudents ?? students.length}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    Registered
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1.5">Active campus pool</div>
              </div>
              <div className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/25 shrink-0">
                <Users className="w-5 h-5" />
              </div>
            </div>

            {/* Green Card */}
            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#ECFDF3] to-[#F6FEF9] dark:from-emerald-950/50 dark:to-slate-900 border border-emerald-100/90 dark:border-emerald-900/50 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Students Placed
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    {stats?.placedStudents ?? 0}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    Accepted
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1.5">Confirmed offers</div>
              </div>
              <div className="w-11 h-11 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/25 shrink-0">
                <Target className="w-5 h-5" />
              </div>
            </div>

            {/* Peach Card */}
            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#FFF4ED] to-[#FFFAF6] dark:from-orange-950/50 dark:to-slate-900 border border-orange-100/90 dark:border-orange-900/50 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Placement Rate
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    {stats?.placementRate ?? 0}%
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300">
                    {stats?.totalApplications ?? applications.length} apps
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1.5">Target: 75.0%</div>
              </div>
              <div className="w-11 h-11 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>

            {/* Purple Card */}
            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#F6F0FF] to-[#FBF8FF] dark:from-purple-950/50 dark:to-slate-900 border border-purple-100/90 dark:border-purple-900/50 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Active Jobs
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    {stats?.totalActiveJobs ?? jobs.filter((j) => j.active).length}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                    {companies.length} companies
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1.5">Open recruitment drives</div>
              </div>
              <div className="w-11 h-11 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-600/25 shrink-0">
                <Briefcase className="w-5 h-5" />
              </div>
            </div>
          </div>

          {subTab === 'overview' ? (
            <>
              {/* Quick Actions Panel */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Quick Actions</h3>
                  <p className="text-xs text-slate-400">Common actions and administrative shortcuts</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <button
                    onClick={openAddStudent}
                    className="p-4 rounded-2xl bg-gradient-to-b from-emerald-50/70 to-white dark:from-emerald-950/30 dark:to-slate-900 border border-emerald-100 dark:border-emerald-900/40 hover:shadow-md transition-all text-center group"
                  >
                    <div className="w-10 h-10 mx-auto rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                      <Users className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Add Student</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Register new student</div>
                  </button>

                  <button
                    onClick={openAddCompany}
                    className="p-4 rounded-2xl bg-gradient-to-b from-amber-50/70 to-white dark:from-amber-950/30 dark:to-slate-900 border border-amber-100 dark:border-amber-900/40 hover:shadow-md transition-all text-center group"
                  >
                    <div className="w-10 h-10 mx-auto rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-300 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Add Company</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Onboard recruiter</div>
                  </button>

                  <button
                    onClick={openAddJob}
                    className="p-4 rounded-2xl bg-gradient-to-b from-blue-50/70 to-white dark:from-blue-950/30 dark:to-slate-900 border border-blue-100 dark:border-blue-900/40 hover:shadow-md transition-all text-center group"
                  >
                    <div className="w-10 h-10 mx-auto rounded-xl bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Post Job Drive</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Create new opening</div>
                  </button>

                  <button
                    onClick={() => setActiveNav('applications')}
                    className="p-4 rounded-2xl bg-gradient-to-b from-purple-50/70 to-white dark:from-purple-950/30 dark:to-slate-900 border border-purple-100 dark:border-purple-900/40 hover:shadow-md transition-all text-center group"
                  >
                    <div className="w-10 h-10 mx-auto rounded-xl bg-purple-100 dark:bg-purple-900/60 text-purple-600 dark:text-purple-300 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                      <Award className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Manage Offers</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Review &amp; shortlist</div>
                  </button>

                  <button
                    onClick={handleExportCsv}
                    className="p-4 rounded-2xl bg-gradient-to-b from-slate-50 to-white dark:from-slate-800/50 dark:to-slate-900 border border-slate-200/80 dark:border-slate-700 hover:shadow-md transition-all text-center group col-span-2 sm:col-span-1"
                  >
                    <div className="w-10 h-10 mx-auto rounded-xl bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-blue-300 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                      <Download className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Export All Data</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Download CSV reports</div>
                  </button>
                </div>
              </div>

              {/* 3-Column Bottom Grid (Matching Reference Image) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* 1. Upcoming Deadlines */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm flex flex-col">
                  <div className="p-4 bg-gradient-to-r from-rose-50/90 to-white dark:from-rose-950/30 dark:to-slate-900 border-b border-rose-100/70 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-300">
                        <Clock className="w-4 h-4" />
                      </span>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">Upcoming Deadlines</h4>
                        <p className="text-[11px] text-slate-400">Critical application windows</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 space-y-3 flex-1">
                    {(!stats?.upcomingDeadlines || stats.upcomingDeadlines.length === 0) ? (
                      <div className="py-8 text-center text-xs text-slate-400">No active drive deadlines.</div>
                    ) : (
                      stats.upcomingDeadlines.map((d) => (
                        <div key={d.jobId} className="p-3 rounded-xl bg-rose-50/40 dark:bg-slate-800/60 border border-rose-100/80 dark:border-slate-700/60 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">{d.title}</div>
                              <div className="text-[11px] text-slate-500">{d.companyName} • {d.applicantCount} applied</div>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                              d.urgency === 'Urgent'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                            }`}>
                              {d.daysLeft}d left
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${d.urgency === 'Urgent' ? 'bg-rose-500' : 'bg-amber-500'}`}
                                style={{ width: `${Math.min(100, Math.max(20, 100 - d.daysLeft * 3))}%` }}
                              />
                            </div>
                            <span className={`text-[10px] font-semibold ${d.urgency === 'Urgent' ? 'text-rose-600' : 'text-amber-600'}`}>
                              {d.urgency}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* 2. Top Recruiters */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm flex flex-col">
                  <div className="p-4 bg-gradient-to-r from-emerald-50/90 to-white dark:from-emerald-950/30 dark:to-slate-900 border-b border-emerald-100/70 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-300">
                        <Building2 className="w-4 h-4" />
                      </span>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">Top Recruiters</h4>
                        <p className="text-[11px] text-slate-400">Companies with highest activity</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 space-y-3 flex-1">
                    {(!stats?.topCompanies || stats.topCompanies.length === 0) ? (
                      <div className="py-8 text-center text-xs text-slate-400">No companies onboarded yet.</div>
                    ) : (
                      stats.topCompanies.map((c) => (
                        <div key={c.companyId} className="p-3 rounded-xl bg-emerald-50/40 dark:bg-slate-800/60 border border-emerald-100/80 dark:border-slate-700/60 flex items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-slate-800 dark:text-slate-100">{c.companyName}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {c.hiredCount} hired • {c.activeDrives} active drives
                            </div>
                            <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium mt-1">
                              {c.industry || 'Hiring Partner'}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                              {c.samplePackage}
                            </div>
                            <div className="text-[10px] text-slate-400">Package</div>
                            <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 mt-1">
                              {c.totalApplications} apps
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* 3. Needs Attention (Departments) */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm flex flex-col">
                  <div className="p-4 bg-gradient-to-r from-amber-50/90 to-white dark:from-amber-950/30 dark:to-slate-900 border-b border-amber-100/70 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-300">
                        <AlertCircle className="w-4 h-4" />
                      </span>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">Needs Attention</h4>
                        <p className="text-[11px] text-slate-400">Department placement rates vs 75% target</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 space-y-3 flex-1">
                    {(!stats?.departmentStats || stats.departmentStats.length === 0) ? (
                      <div className="py-8 text-center text-xs text-slate-400">No student branch profiles yet.</div>
                    ) : (
                      stats.departmentStats.map((dept) => (
                        <div key={dept.branch} className="p-3 rounded-xl bg-amber-50/40 dark:bg-slate-800/60 border border-amber-100/80 dark:border-slate-700/60 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">{dept.branch}</div>
                              <div className="text-[11px] text-slate-500">
                                {dept.placedStudents} / {dept.totalStudents} students placed
                              </div>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              dept.placementRate >= 75
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                            }`}>
                              {dept.placementRate}%
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${dept.placementRate >= 75 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                                style={{ width: `${Math.min(100, Math.max(8, dept.placementRate))}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-slate-400">Target: 75%</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Analytics Sub-Tab */
            <div className="space-y-6">
              {/* Pipeline Breakdown */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Recruitment Funnel Breakdown</h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'ACCEPTED', 'REJECTED'].map((st) => {
                    const count = applications.filter((a) => a.status === st).length;
                    const pct = applications.length > 0 ? Math.round((count * 100) / applications.length) : 0;
                    return (
                      <div key={st} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{st}</div>
                        <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{count}</div>
                        <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">{pct}% of applications</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Submissions Table */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent AI-Evaluated Applications</h3>
                    <p className="text-xs text-slate-400">Latest candidates screened through the rule engine and Gemini AI</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-300 px-3 py-1 rounded-full">
                    <Sparkles className="w-3.5 h-3.5" /> Gemini Scored
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                        <th className="pb-3">Student</th>
                        <th className="pb-3">Role</th>
                        <th className="pb-3">Company</th>
                        <th className="pb-3">AI Match</th>
                        <th className="pb-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {(stats?.recentApplications || []).map((app) => (
                        <tr key={app.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3">
                            <div className="font-semibold text-slate-800 dark:text-slate-100">{app.studentName}</div>
                            <div className="text-[11px] text-slate-400">{app.studentEmail}</div>
                          </td>
                          <td className="py-3 font-medium text-slate-700 dark:text-slate-300">{app.jobTitle}</td>
                          <td className="py-3 text-slate-500">{app.companyName}</td>
                          <td className="py-3">
                            <span className="px-2 py-0.5 rounded-full font-bold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                              {Math.round(app.aiMatchScore || 0)}%
                            </span>
                          </td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getStatusStyle(app.status)}`}>
                              {app.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== STUDENTS CRUD ==================== */}
      {activeNav === 'students' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Student Directory &amp; Management</h2>
              <p className="text-xs text-slate-400">Add, edit, or remove students and review their AI resume ATS scores.</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search students..."
                  className="pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                onClick={openAddStudent}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" /> Add Student
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="pb-3">Student</th>
                  <th className="pb-3">Branch / Year</th>
                  <th className="pb-3">CGPA</th>
                  <th className="pb-3">ATS Score</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {students
                  .filter((s) =>
                    `${s.name} ${s.email} ${s.branch || ''} ${s.skills || ''}`.toLowerCase().includes(search.toLowerCase())
                  )
                  .map((s) => (
                    <tr key={s.userId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-100">{s.name}</div>
                        <div className="text-[11px] text-slate-400">{s.email}</div>
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300">
                        {s.branch || '—'} {s.graduationYear ? `(${s.graduationYear})` : ''}
                      </td>
                      <td className="py-3 font-semibold text-slate-700 dark:text-slate-200">{s.cgpa ?? '—'}</td>
                      <td className="py-3">
                        {s.resumeAtsScore != null ? (
                          <span className="px-2 py-0.5 rounded-full font-bold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                            {Math.round(s.resumeAtsScore)} / 100
                          </span>
                        ) : (
                          <span className="text-slate-400">No Resume</span>
                        )}
                      </td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.placed ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                          {s.placed ? 'PLACED' : `${s.applicationsCount} Apps`}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-1">
                        <button
                          onClick={() => setStudentModal({ open: true, mode: 'edit', data: { ...s, password: '' } })}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800"
                          title="Edit Student"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteStudent(s.userId, s.name)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-800"
                          title="Remove Student"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== COMPANIES CRUD ==================== */}
      {activeNav === 'companies' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Recruiting Companies</h2>
              <p className="text-xs text-slate-400">Add, edit, or remove partner companies.</p>
            </div>
            <div className="flex items-center gap-2">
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
              <button
                onClick={openAddCompany}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" /> Add Company
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {companies
              .filter((c) => `${c.name} ${c.industry || ''}`.toLowerCase().includes(search.toLowerCase()))
              .map((c) => (
                <div key={c.id} className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{c.name}</h3>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300">
                          {c.industry || 'Technology'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setCompanyModal({ open: true, mode: 'edit', data: { ...c } })}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCompany(c.id, c.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-800"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
                      {c.description || 'No description provided.'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-700 text-[11px]">
                    <span className="text-slate-500">
                      {jobs.filter((j) => j.companyName === c.name).length} job drives
                    </span>
                    {c.website && (
                      <a
                        href={c.website.startsWith('http') ? c.website : `https://${c.website}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium"
                      >
                        Website <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ==================== JOB DRIVES CRUD ==================== */}
      {activeNav === 'jobs' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Campus Job Drives Tracker</h2>
              <p className="text-xs text-slate-400">Create, edit, activate/close, or delete any recruitment drive.</p>
            </div>
            <button
              onClick={openAddJob}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Post Job Drive
            </button>
          </div>

          <div className="space-y-3">
            {jobs.map((job) => (
              <div key={job.id} className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{job.title}</h3>
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">@ {job.companyName}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      job.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                    }`}>
                      {job.active ? 'ACTIVE' : 'CLOSED'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 flex flex-wrap gap-3">
                    <span>Package: {job.packageDetails || 'Competitive'}</span>
                    <span>Location: {job.location || 'Campus'}</span>
                    <span>Min CGPA: {job.minimumCgpa ?? 'Any'}</span>
                    <span>Branches: {job.eligibleBranches || 'All'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    onClick={() => handleViewJobApplicants(job)}
                    className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100"
                  >
                    Applicants
                  </button>
                  <button
                    onClick={() => setJobModal({
                      open: true,
                      mode: 'edit',
                      data: { ...job, deadline: job.deadline ? job.deadline.slice(0, 10) : '' },
                    })}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800"
                    title="Edit Drive"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleToggleJob(job.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-800"
                    title={job.active ? 'Close Drive' : 'Reopen Drive'}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteJob(job.id, job.title)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-800"
                    title="Delete Drive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== APPLICATIONS & OFFERS ==================== */}
      {activeNav === 'applications' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Offers &amp; Applications Control</h2>
              <p className="text-xs text-slate-400">Update candidate statuses across all campus drives or remove entries.</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="ALL">All Statuses</option>
                <option value="APPLIED">APPLIED</option>
                <option value="SHORTLISTED">SHORTLISTED</option>
                <option value="INTERVIEW">INTERVIEW</option>
                <option value="ACCEPTED">ACCEPTED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by student or company..."
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="pb-3">Student</th>
                  <th className="pb-3">Company &amp; Role</th>
                  <th className="pb-3">AI Match</th>
                  <th className="pb-3">Update Status</th>
                  <th className="pb-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {applications
                  .filter((a) => (statusFilter === 'ALL' || a.status === statusFilter))
                  .filter((a) => `${a.studentName} ${a.studentEmail} ${a.companyName} ${a.jobTitle}`.toLowerCase().includes(search.toLowerCase()))
                  .map((app) => (
                    <tr key={app.id}>
                      <td className="py-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-100">{app.studentName}</div>
                        <div className="text-[11px] text-slate-400">{app.studentEmail}</div>
                      </td>
                      <td className="py-3">
                        <div className="font-semibold text-slate-700 dark:text-slate-200">{app.jobTitle}</div>
                        <div className="text-[11px] text-slate-400">{app.companyName}</div>
                      </td>
                      <td className="py-3">
                        <span className="px-2 py-0.5 rounded-full font-bold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          {Math.round(app.aiMatchScore || 0)}%
                        </span>
                      </td>
                      <td className="py-3">
                        <select
                          value={app.status}
                          onChange={(e) => handleStatusChange(app.id, e.target.value)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border border-transparent focus:outline-none ${getStatusStyle(app.status)}`}
                        >
                          <option value="APPLIED">APPLIED</option>
                          <option value="SHORTLISTED">SHORTLISTED</option>
                          <option value="INTERVIEW">INTERVIEW</option>
                          <option value="ACCEPTED">ACCEPTED</option>
                          <option value="REJECTED">REJECTED</option>
                        </select>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => handleDeleteApplication(app.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-800"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== RECRUITERS LIST ==================== */}
      {activeNav === 'recruiters' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Registered Recruiters</h2>
            <p className="text-xs text-slate-400">Monitor corporate HR representatives and remove inactive accounts.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="pb-3">Recruiter</th>
                  <th className="pb-3">Company</th>
                  <th className="pb-3">Designation</th>
                  <th className="pb-3">Phone</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recruiters.map((r, i) => (
                  <tr key={i}>
                    <td className="py-3">
                      <div className="font-semibold text-slate-800 dark:text-slate-100">{r.name}</div>
                      <div className="text-[11px] text-slate-400">{r.email}</div>
                    </td>
                    <td className="py-3 font-medium text-blue-600 dark:text-blue-400">{r.companyName}</td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">{r.designation}</td>
                    <td className="py-3 text-slate-500">{r.phone}</td>
                    <td className="py-3 text-right space-x-1">
                      <button
                        onClick={() => setPasswordModal({ open: true, name: r.name, email: r.email, newPassword: '' })}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800"
                        title="Reset Password"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteRecruiter(r.email, r.name)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-800"
                        title="Remove Recruiter"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== MODAL: STUDENT ADD/EDIT ==================== */}
      {studentModal.open && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {studentModal.mode === 'add' ? 'Add New Student' : 'Edit Student Details'}
              </h3>
              <button onClick={() => setStudentModal({ open: false, mode: 'add', data: null })}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSaveStudent} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Full Name *</label>
                  <input required value={studentModal.data.name || ''} onChange={(e) => setStudentModal({ ...studentModal, data: { ...studentModal.data, name: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Email *</label>
                  <input type="email" required value={studentModal.data.email || ''} onChange={(e) => setStudentModal({ ...studentModal, data: { ...studentModal.data, email: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">{studentModal.mode === 'add' ? 'Password (default: Student@123)' : 'New Password (optional)'}</label>
                  <input type="password" value={studentModal.data.password || ''} onChange={(e) => setStudentModal({ ...studentModal, data: { ...studentModal.data, password: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phone</label>
                  <input value={studentModal.data.phone || ''} onChange={(e) => setStudentModal({ ...studentModal, data: { ...studentModal.data, phone: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Branch</label>
                  <input value={studentModal.data.branch || ''} onChange={(e) => setStudentModal({ ...studentModal, data: { ...studentModal.data, branch: e.target.value } })} placeholder="CS / IT" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">CGPA</label>
                  <input type="number" step="0.01" min="0" max="10" value={studentModal.data.cgpa ?? ''} onChange={(e) => setStudentModal({ ...studentModal, data: { ...studentModal.data, cgpa: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Grad Year</label>
                  <input type="number" value={studentModal.data.graduationYear ?? ''} onChange={(e) => setStudentModal({ ...studentModal, data: { ...studentModal.data, graduationYear: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Skills</label>
                <input value={studentModal.data.skills || ''} onChange={(e) => setStudentModal({ ...studentModal, data: { ...studentModal.data, skills: e.target.value } })} placeholder="Java, Spring Boot, React, SQL" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setStudentModal({ open: false, mode: 'add', data: null })} className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">Save Student</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: COMPANY ADD/EDIT ==================== */}
      {companyModal.open && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {companyModal.mode === 'add' ? 'Add Company' : 'Edit Company'}
              </h3>
              <button onClick={() => setCompanyModal({ open: false, mode: 'add', data: null })}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSaveCompany} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Company Name *</label>
                <input required value={companyModal.data.name || ''} onChange={(e) => setCompanyModal({ ...companyModal, data: { ...companyModal.data, name: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Industry</label>
                  <input value={companyModal.data.industry || ''} onChange={(e) => setCompanyModal({ ...companyModal, data: { ...companyModal.data, industry: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Website</label>
                  <input value={companyModal.data.website || ''} onChange={(e) => setCompanyModal({ ...companyModal, data: { ...companyModal.data, website: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Description</label>
                <textarea rows="3" value={companyModal.data.description || ''} onChange={(e) => setCompanyModal({ ...companyModal, data: { ...companyModal.data, description: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setCompanyModal({ open: false, mode: 'add', data: null })} className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">Save Company</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: JOB DRIVE ADD/EDIT ==================== */}
      {jobModal.open && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {jobModal.mode === 'add' ? 'Post New Job Drive' : 'Edit Job Drive'}
              </h3>
              <button onClick={() => setJobModal({ open: false, mode: 'add', data: null })}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSaveJob} className="space-y-3 text-xs">
              {jobModal.mode === 'add' && (
                <div>
                  <label className="block font-semibold mb-1">Company *</label>
                  <select required value={jobModal.data.companyId} onChange={(e) => setJobModal({ ...jobModal, data: { ...jobModal.data, companyId: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                    {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="block font-semibold mb-1">Job Title *</label>
                <input required value={jobModal.data.title || ''} onChange={(e) => setJobModal({ ...jobModal, data: { ...jobModal.data, title: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Package (CTC)</label>
                  <input value={jobModal.data.packageDetails || ''} onChange={(e) => setJobModal({ ...jobModal, data: { ...jobModal.data, packageDetails: e.target.value } })} placeholder="e.g. 12 LPA" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Location</label>
                  <input value={jobModal.data.location || ''} onChange={(e) => setJobModal({ ...jobModal, data: { ...jobModal.data, location: e.target.value } })} placeholder="e.g. Bengaluru" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Min CGPA</label>
                  <input type="number" step="0.1" value={jobModal.data.minimumCgpa ?? ''} onChange={(e) => setJobModal({ ...jobModal, data: { ...jobModal.data, minimumCgpa: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Branches</label>
                  <input value={jobModal.data.eligibleBranches || ''} onChange={(e) => setJobModal({ ...jobModal, data: { ...jobModal.data, eligibleBranches: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Grad Year</label>
                  <input type="number" value={jobModal.data.graduationYear ?? ''} onChange={(e) => setJobModal({ ...jobModal, data: { ...jobModal.data, graduationYear: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Required Skills</label>
                  <input value={jobModal.data.requiredSkills || ''} onChange={(e) => setJobModal({ ...jobModal, data: { ...jobModal.data, requiredSkills: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Deadline</label>
                  <input type="date" value={jobModal.data.deadline || ''} onChange={(e) => setJobModal({ ...jobModal, data: { ...jobModal.data, deadline: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Job Description *</label>
                <textarea required rows="3" value={jobModal.data.description || ''} onChange={(e) => setJobModal({ ...jobModal, data: { ...jobModal.data, description: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setJobModal({ open: false, mode: 'add', data: null })} className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">Save Drive</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: APPLICANTS FOR DRIVE ==================== */}
      {applicantsModal.open && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{applicantsModal.job?.title}</h3>
                <p className="text-xs text-slate-400">{applicantsModal.job?.companyName} • Applicants ranked by AI Match Score</p>
              </div>
              <button onClick={() => setApplicantsModal({ open: false, job: null, list: [] })}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            {applicantsModal.list.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">No applicants for this drive yet.</div>
            ) : (
              <div className="space-y-3">
                {applicantsModal.list.map((a) => (
                  <div key={a.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-xs text-slate-900 dark:text-white">{a.studentName} <span className="font-normal text-slate-400">({a.studentEmail})</span></div>
                      <p className="text-[11px] text-slate-500 mt-1">{a.aiFeedback}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">{Math.round(a.aiMatchScore || 0)}%</span>
                      <select
                        value={a.status}
                        onChange={(e) => handleStatusChange(a.id, e.target.value)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold ${getStatusStyle(a.status)}`}
                      >
                        <option value="APPLIED">APPLIED</option>
                        <option value="SHORTLISTED">SHORTLISTED</option>
                        <option value="INTERVIEW">INTERVIEW</option>
                        <option value="ACCEPTED">ACCEPTED</option>
                        <option value="REJECTED">REJECTED</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== MODAL: RESET PASSWORD ==================== */}
      {passwordModal.open && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Reset User Password</h3>
              <button onClick={() => setPasswordModal({ open: false, name: '', email: '', newPassword: '' })}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="text-xs text-slate-500">
              Setting new password for <strong className="text-slate-800 dark:text-slate-200">{passwordModal.name}</strong> ({passwordModal.email})
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await API.put('/admin/users/reset-password', {
                    email: passwordModal.email,
                    newPassword: passwordModal.newPassword,
                  });
                  showNotice('success', `Password updated for ${passwordModal.email}`);
                  setPasswordModal({ open: false, name: '', email: '', newPassword: '' });
                } catch (err) {
                  showNotice('error', err.response?.data?.message || 'Failed to reset password.');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">New Password *</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={passwordModal.newPassword}
                  onChange={(e) => setPasswordModal({ ...passwordModal, newPassword: e.target.value })}
                  placeholder="Enter new password"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordModal({ open: false, name: '', email: '', newPassword: '' })}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
