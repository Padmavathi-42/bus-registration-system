import React from 'react';
import { Bus, LogOut, MessageSquare, Ticket, Settings, Shield } from 'lucide-react';

const Navbar = ({ user, currentPage, setCurrentPage, onLogout }) => {
  if (!user) return null;

  const isAdmin = user.role === 'admin';

  return (
    <nav className="glass-panel" style={{
      margin: '20px auto',
      maxWidth: '1200px',
      padding: '12px 24px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderRadius: '16px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }} onClick={() => setCurrentPage(isAdmin ? 'admin-dashboard' : 'dashboard')}>
        <div style={{
          background: 'linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)',
          width: '38px',
          height: '38px',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#070913',
          boxShadow: '0 0 10px var(--secondary-glow)'
        }}>
          <Bus size={20} />
        </div>
        <div>
          <h3 style={{ fontSize: '1.1rem', margin: 0, fontWeight: '700', lineHeight: 1.1 }}>College Bus Portal</h3>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {isAdmin ? 'RTC Control Console' : 'Student Registry'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
        {isAdmin ? (
          <>
            <button 
              onClick={() => setCurrentPage('admin-dashboard')}
              className={`btn ${currentPage === 'admin-dashboard' ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '8px 16px', fontSize: '0.85rem' }}
            >
              <Shield size={16} /> Dashboard
            </button>
            <button 
              onClick={() => setCurrentPage('support')}
              className={`btn ${currentPage === 'support' ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '8px 16px', fontSize: '0.85rem' }}
            >
              <MessageSquare size={16} /> Support Queries
            </button>
          </>
        ) : (
          <>
            <button 
              onClick={() => setCurrentPage('dashboard')}
              className={`btn ${currentPage === 'dashboard' ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '8px 16px', fontSize: '0.85rem' }}
            >
              <Ticket size={16} /> Bus Routes & Tickets
            </button>
            <button 
              onClick={() => setCurrentPage('support')}
              className={`btn ${currentPage === 'support' ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '8px 16px', fontSize: '0.85rem' }}
            >
              <MessageSquare size={16} /> Ask Query
            </button>
          </>
        )}

        <div style={{ height: '24px', width: '1px', background: 'var(--panel-border)' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: '600' }}>{user.name}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{user.rollNumber}</div>
          </div>
          <button 
            onClick={onLogout} 
            className="btn btn-outline"
            style={{ 
              padding: '8px', 
              color: 'var(--danger)', 
              borderColor: 'rgba(239, 68, 68, 0.2)',
              borderRadius: '8px'
            }}
            title="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
