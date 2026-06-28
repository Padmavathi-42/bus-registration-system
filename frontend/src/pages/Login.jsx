import React, { useState } from 'react';
import { Mail, Lock, Bus, Shield } from 'lucide-react';
import api from '../utils/api';

const Login = ({ onLoginSuccess, onNavigateToRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const data = await api.post('/api/auth/login', { email, password });
      api.setToken(data.token);
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '85vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div className="glass-panel animate-fade" style={{
        width: '100%',
        maxWidth: '450px',
        padding: '40px',
        borderRadius: '24px'
      }}>
        
        {/* Header logo & title */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            background: 'linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)',
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#070913',
            margin: '0 auto 16px',
            boxShadow: '0 0 20px var(--secondary-glow)'
          }}>
            <Bus size={30} />
          </div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: '800' }}>Welcome Back</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '6px' }}>
            College Bus Registration & Management
          </p>
        </div>

        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            color: 'var(--danger)',
            padding: '12px',
            borderRadius: '8px',
            fontSize: '0.85rem',
            marginBottom: '20px',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">Email Address</label>
            <div style={{ position: 'relative' }}>
              <input
                type="email"
                className="input-field"
                placeholder="student@college.edu or admin@college.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: '44px' }}
                disabled={loading}
              />
              <Mail size={18} style={{
                position: 'absolute',
                left: '16px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)'
              }} />
            </div>
          </div>

          <div className="input-group" style={{ marginBottom: '24px' }}>
            <label className="input-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type="password"
                className="input-field"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: '44px' }}
                disabled={loading}
              />
              <Lock size={18} style={{
                position: 'absolute',
                left: '16px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)'
              }} />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-secondary" 
            style={{ width: '100%', padding: '14px', borderRadius: '12px' }}
            disabled={loading}
          >
            {loading ? (
              <span className="spinner"></span>
            ) : (
              'Sign In to Dashboard'
            )}
          </button>
        </form>

        <div style={{ 
          marginTop: '24px', 
          textAlign: 'center', 
          fontSize: '0.9rem',
          color: 'var(--text-secondary)'
        }}>
          New student?{' '}
          <button 
            onClick={onNavigateToRegister}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--secondary)',
              cursor: 'pointer',
              fontWeight: '600',
              textDecoration: 'underline'
            }}
          >
            Create an Account
          </button>
        </div>

        {/* Admin hint info */}
        <div style={{
          marginTop: '32px',
          padding: '12px 16px',
          borderRadius: '12px',
          background: 'rgba(255, 255, 255, 0.02)',
          border: '1px solid rgba(255,255,255,0.03)',
          display: 'flex',
          gap: '12px',
          alignItems: 'center'
        }}>
          <Shield size={20} color="var(--primary)" />
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
            <strong>Demo Admin Account:</strong><br />
            Email: <span style={{ color: 'var(--text-secondary)' }}>admin@college.edu</span> | Pass: <span style={{ color: 'var(--text-secondary)' }}>admin123</span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Login;
