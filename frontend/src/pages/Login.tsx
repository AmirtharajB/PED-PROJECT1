
import React, { useState } from 'react';
import api from '../services/api';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User, token: string) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token, user } = res.data.data;
      localStorage.setItem('ped_token', token);
      localStorage.setItem('ped_user', JSON.stringify(user));
      if (remember) localStorage.setItem('ped_remember', email);
      onLogin(user, token);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1a1f2e 0%, #16213e 50%, #0f3460 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Segoe UI', sans-serif",
      padding: '1rem',
    }}>
      {/* Card */}
      <div style={{
        background: '#1e2535',
        borderRadius: 16,
        padding: '2.5rem 2rem',
        width: '100%',
        maxWidth: 380,
        boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
      }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          {/* Dexterity Logo SVG */}
          <svg width="180" height="56" viewBox="0 0 280 80" xmlns="http://www.w3.org/2000/svg">
            {/* Icon part */}
            <g transform="translate(0,4)">
              {/* Teal diamond shape */}
              <path d="M30 4 L56 20 L56 52 L30 68 L4 52 L4 20 Z" fill="#2a9d8f" />
              {/* White D */}
              <text x="14" y="50" fontFamily="Arial" fontWeight="bold" fontSize="38" fill="white">D</text>
              {/* Orange j accent */}
              <text x="38" y="52" fontFamily="Arial" fontWeight="bold" fontSize="22" fill="#e9c46a">j</text>
              {/* Arc underneath j */}
              <path d="M38 54 Q50 62 44 70" stroke="#e9c46a" strokeWidth="3" fill="none" strokeLinecap="round"/>
            </g>
            {/* DEXTERITY text */}
            <text x="70" y="50" fontFamily="Arial" fontWeight="bold" fontSize="28" fill="#2a9d8f" letterSpacing="2">DEXTERITY</text>
          </svg>

          <p style={{ color: '#a0aec0', fontSize: 14, marginTop: 8, marginBottom: 0 }}>
            Welcome back! Please login to your account.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div style={{
            background: 'rgba(220,53,69,0.15)',
            border: '1px solid rgba(220,53,69,0.4)',
            color: '#ff6b7a',
            borderRadius: 8,
            padding: '10px 14px',
            fontSize: 13,
            marginBottom: '1rem',
            textAlign: 'center',
          }}>{error}</div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ color: '#a0aec0', fontSize: 13, display: 'block', marginBottom: 6 }}>
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 16 }}>✉️</span>
              <input
                type="email"
                required
                autoFocus
                placeholder="admin@dexterity.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  background: '#252d3d',
                  border: '1.5px solid #2d3748',
                  borderRadius: 8,
                  padding: '12px 14px 12px 40px',
                  color: '#e2e8f0',
                  fontSize: 14,
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s',
                }}
                onFocus={e => e.target.style.borderColor = '#2a9d8f'}
                onBlur={e => e.target.style.borderColor = '#2d3748'}
              />
            </div>
          </div>

          {/* Password */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ color: '#a0aec0', fontSize: 13, display: 'block', marginBottom: 6 }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 16 }}>🔒</span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  background: '#252d3d',
                  border: '1.5px solid #2d3748',
                  borderRadius: 8,
                  padding: '12px 44px 12px 40px',
                  color: '#e2e8f0',
                  fontSize: 14,
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s',
                }}
                onFocus={e => e.target.style.borderColor = '#2a9d8f'}
                onBlur={e => e.target.style.borderColor = '#2d3748'}
              />
              <button
                type="button"
                onClick={() => setShowPassword(s => !s)}
                style={{
                  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, padding: 0,
                }}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          {/* Divider */}
          <hr style={{ border: 'none', borderTop: '1px solid #2d3748', margin: '1rem 0' }} />

          {/* Remember + Forgot */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', color: '#a0aec0', fontSize: 13 }}>
              <input
                type="checkbox"
                checked={remember}
                onChange={e => setRemember(e.target.checked)}
                style={{ accentColor: '#2a9d8f', width: 14, height: 14 }}
              />
              Remember me
            </label>
            <span style={{ color: '#e9c46a', fontSize: 13, cursor: 'pointer' }}
              onClick={() => alert('Contact your administrator to reset your password.')}>
              Forgot password?
            </span>
          </div>

          {/* Sign In Button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              background: loading ? '#1a7a6e' : 'linear-gradient(135deg, #2a9d8f, #21867a)',
              border: 'none',
              borderRadius: 8,
              padding: '13px',
              color: 'white',
              fontSize: 15,
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              letterSpacing: 0.5,
              transition: 'opacity 0.2s',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
            onMouseEnter={e => { if (!loading) (e.target as HTMLButtonElement).style.opacity = '0.9'; }}
            onMouseLeave={e => { (e.target as HTMLButtonElement).style.opacity = '1'; }}
          >
            {loading ? (
              <>
                <span style={{
                  width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)',
                  borderTopColor: 'white', borderRadius: '50%',
                  display: 'inline-block', animation: 'spin 0.8s linear infinite',
                }} />
                Signing in...
              </>
            ) : 'Sign In'}
          </button>
        </form>

        {/* Footer */}
        <p style={{ textAlign: 'center', marginTop: '1.5rem', marginBottom: 0, fontSize: 13, color: '#718096' }}>
          Don't have an account?{' '}
          <span style={{ color: '#e9c46a', fontWeight: 600, cursor: 'pointer' }}
            onClick={() => alert('Please contact your Administrator to create an account.')}>
            Contact Admin
          </span>
        </p>
      </div>

      {/* Spinner animation */}
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        input::placeholder { color: #4a5568; }
      `}</style>
    </div>
  );
};

export default Login;
