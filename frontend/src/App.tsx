import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';

import { User } from './types';
import Sidebar from './components/Sidebar/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Documents from './pages/Documents';
import Isometrics from './pages/Isometrics';
import Workflow from './pages/Workflow';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('ped_token');
    const storedUser = localStorage.getItem('ped_user');
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const handleLogin = (loggedInUser: User, authToken: string) => {
    setUser(loggedInUser);
    setToken(authToken);
  };

  const handleLogout = () => {
    localStorage.removeItem('ped_token');
    localStorage.removeItem('ped_user');
    setUser(null);
    setToken(null);
  };

  if (loading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center">
        <div className="spinner-border text-warning" />
      </div>
    );
  }

  if (!token || !user) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login onLogin={handleLogin} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <div className="d-flex" style={{ minHeight: '100vh', background: '#f8f9fa' }}>
        <Sidebar user={user} onLogout={handleLogout} unreadCount={0} />
        <main className="flex-grow-1 overflow-auto">
          <Routes>
            <Route path="/" element={<Dashboard user={null} />} />
            <Route path="/documents" element={<Documents user={user} />} />
            <Route path="/isometrics" element={<Isometrics user={user} />} />
            <Route path="/workflow" element={<Workflow />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
};

export default App;
