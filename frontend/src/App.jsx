import React, { useState, useEffect } from 'react';
import AuthModal from './components/AuthModal';
import StudentDashboard from './components/StudentDashboard';
import RecruiterDashboard from './components/RecruiterDashboard';
import AdminDashboard from './components/AdminDashboard';

export default function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');
    if (storedUser && storedToken) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Failed to parse saved user', e);
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  if (!user) {
    return <AuthModal onLoginSuccess={(userData) => setUser(userData)} />;
  }

  const userRole = user?.role ? user.role.toUpperCase().replace(/^ROLE_/, '') : '';

  if (userRole === 'STUDENT') {
    return <StudentDashboard user={user} onLogout={handleLogout} />;
  }
  if (userRole === 'RECRUITER') {
    return <RecruiterDashboard user={user} onLogout={handleLogout} />;
  }
  if (userRole === 'ADMIN') {
    return <AdminDashboard user={user} onLogout={handleLogout} />;
  }

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex items-center justify-center p-4">
      <div className="max-w-md w-full p-8 bg-white rounded-2xl shadow-sm border border-slate-200 text-center">
        <h3 className="text-lg font-bold text-slate-800">Unrecognized User Role</h3>
        <p className="text-sm text-slate-500 mt-2">
          Role &quot;{user.role}&quot; is not recognized. Please sign out and log in with a valid account.
        </p>
        <button
          onClick={handleLogout}
          className="mt-4 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-blue-700"
        >
          Back to Login
        </button>
      </div>
    </div>
  );
}
