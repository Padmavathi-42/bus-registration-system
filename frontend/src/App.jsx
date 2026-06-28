import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import Support from './pages/Support';
import api from './utils/api';

function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('login');
  const [loading, setLoading] = useState(true);
  
  // Simulated emails state for students
  const [emails, setEmails] = useState([
    {
      id: 'welcome-01',
      sender: 'College Bus Office',
      subject: 'Welcome to the Online Bus Registry System',
      time: 'Just Now',
      body: 'Dear Student,\n\nWelcome to the College Bus Registration Assessment Portal. \n\nDue to long waiting lines, we have digitized the RTC bus registration process. You can browse routes, click "Book Ticket" to enter the queue, and track your estimation. An email voucher will be sent to this inbox as soon as the bus coordinator confirms your registration.\n\nBest regards,\nCollege Bus Administration Desk'
    }
  ]);

  useEffect(() => {
    const verifySession = async () => {
      const token = api.getToken();
      if (!token) {
        setLoading(false);
        setPage('login');
        return;
      }

      try {
        const currentUser = await api.get('/api/auth/me');
        setUser(currentUser);
        setPage(currentUser.role === 'admin' ? 'admin-dashboard' : 'dashboard');
      } catch (err) {
        console.error('Session verification failed, logging out:', err.message);
        api.clearToken();
        setUser(null);
        setPage('login');
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    setPage(userData.role === 'admin' ? 'admin-dashboard' : 'dashboard');
  };

  const handleLogout = () => {
    api.clearToken();
    setUser(null);
    setPage('login');
  };

  if (loading) {
    return (
      <div style={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-space)',
        color: 'var(--text-secondary)'
      }}>
        <div className="spinner" style={{ width: '48px', height: '48px', borderWidth: '3px', marginBottom: '16px' }}></div>
        <p style={{ letterSpacing: '0.05em', fontSize: '0.9rem' }}>Verifying security session credentials...</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Navigation menu */}
      <Navbar 
        user={user} 
        currentPage={page} 
        setCurrentPage={setPage} 
        onLogout={handleLogout} 
      />

      {/* Main Pages Switcher */}
      <main style={{ flex: 1, padding: '20px 0' }}>
        {page === 'login' && (
          <Login 
            onLoginSuccess={handleLoginSuccess} 
            onNavigateToRegister={() => setPage('register')} 
          />
        )}
        
        {page === 'register' && (
          <Register 
            onRegisterSuccess={handleLoginSuccess} 
            onNavigateToLogin={() => setPage('login')} 
          />
        )}

        {page === 'dashboard' && user && (
          <Dashboard 
            user={user} 
            emails={emails} 
            setEmails={setEmails} 
          />
        )}

        {page === 'admin-dashboard' && user && user.role === 'admin' && (
          <AdminDashboard />
        )}

        {page === 'support' && user && (
          <Support user={user} />
        )}
      </main>
      
      {/* Footer */}
      <footer style={{
        padding: '24px',
        textAlign: 'center',
        color: 'var(--text-muted)',
        fontSize: '0.8rem',
        borderTop: '1px solid rgba(255,255,255,0.02)',
        marginTop: 'auto'
      }}>
        College Bus Booking Assessment Portal © 2026. Made for Seamless Campus Commute.
      </footer>

    </div>
  );
}

export default App;
