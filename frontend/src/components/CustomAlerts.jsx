import React from 'react';
import { Mail, X, Bell, CheckCircle, AlertTriangle, Info } from 'lucide-react';

// Floating Toast Alert
export const Toast = ({ message, type = 'info', onClose }) => {
  const getIcon = () => {
    switch (type) {
      case 'success': return <CheckCircle size={18} color="var(--success)" />;
      case 'warning': return <AlertTriangle size={18} color="var(--warning)" />;
      case 'danger': return <X size={18} color="var(--danger)" />;
      default: return <Info size={18} color="var(--secondary)" />;
    }
  };

  return (
    <div className="glass-panel" style={{
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      padding: '16px 20px',
      borderRadius: '12px',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      zIndex: 1000,
      borderLeft: `4px solid ${
        type === 'success' ? 'var(--success)' : 
        type === 'warning' ? 'var(--warning)' : 
        type === 'danger' ? 'var(--danger)' : 'var(--secondary)'
      }`,
      animation: 'fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
    }}>
      {getIcon()}
      <div style={{ fontSize: '0.9rem', fontWeight: '500' }}>{message}</div>
      <button onClick={onClose} style={{
        background: 'transparent',
        border: 'none',
        color: 'var(--text-secondary)',
        cursor: 'pointer',
        display: 'flex'
      }}>
        <X size={16} />
      </button>
    </div>
  );
};

// Simulated Student Email Inbox Modal
export const EmailInboxModal = ({ isOpen, onClose, emails = [] }) => {
  const [selectedEmail, setSelectedEmail] = React.useState(null);

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      backgroundColor: 'rgba(5, 7, 18, 0.8)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div className="glass-panel animate-fade" style={{
        width: '90%',
        maxWidth: '850px',
        height: '80vh',
        display: 'grid',
        gridTemplateColumns: '320px 1fr',
        borderRadius: '20px',
        overflow: 'hidden',
        border: '1px solid var(--panel-border)',
        boxShadow: '0 20px 50px rgba(0,0,0,0.6)'
      }}>
        
        {/* Email Sidebar list */}
        <div style={{
          borderRight: '1px solid var(--panel-border)',
          background: 'rgba(8, 11, 26, 0.9)',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{
            padding: '20px',
            borderBottom: '1px solid var(--panel-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Mail size={18} color="var(--secondary)" /> Student Inbox
            </h3>
            <span className="badge badge-route" style={{ fontSize: '0.65rem' }}>
              {emails.length} Messages
            </span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
            {emails.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '40px 20px',
                color: 'var(--text-muted)',
                fontSize: '0.85rem'
              }}>
                No messages in inbox
              </div>
            ) : (
              emails.map((email) => (
                <div 
                  key={email.id} 
                  onClick={() => setSelectedEmail(email)}
                  style={{
                    padding: '12px 16px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    background: selectedEmail?.id === email.id ? 'rgba(79, 70, 229, 0.15)' : 'transparent',
                    border: selectedEmail?.id === email.id ? '1px solid var(--panel-border)' : '1px solid transparent',
                    marginBottom: '8px',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: '600', color: selectedEmail?.id === email.id ? 'white' : 'var(--text-primary)' }}>
                      {email.sender}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{email.time}</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', fontWeight: '500', marginBottom: '4px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                    {email.subject}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                    {email.body}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Email Content Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', background: 'rgba(12, 16, 38, 0.4)' }}>
          <div style={{
            padding: '20px',
            borderBottom: '1px solid var(--panel-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {selectedEmail ? `From: ${selectedEmail.sender}` : 'Select an email'}
            </span>
            <button onClick={onClose} className="btn btn-outline" style={{ padding: '6px', borderRadius: '8px' }}>
              <X size={16} />
            </button>
          </div>

          <div style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
            {selectedEmail ? (
              <div>
                <h2 style={{ fontSize: '1.4rem', marginBottom: '6px' }}>{selectedEmail.subject}</h2>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '24px', borderBottom: '1px solid var(--panel-border)', paddingBottom: '12px' }}>
                  <span>To: student@college.edu</span>
                  <span>{selectedEmail.time}</span>
                </div>
                
                <div style={{ 
                  fontSize: '0.95rem', 
                  lineHeight: '1.6', 
                  color: '#e2e8f0', 
                  whiteSpace: 'pre-line',
                  backgroundColor: 'rgba(5, 7, 18, 0.4)',
                  padding: '20px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255, 255, 255, 0.03)'
                }}>
                  {selectedEmail.body}
                </div>

                {selectedEmail.ticketInfo && (
                  <div className="glass-panel" style={{
                    marginTop: '24px',
                    padding: '20px',
                    borderRadius: '12px',
                    borderLeft: '4px solid var(--success)',
                    background: 'rgba(16, 185, 129, 0.05)'
                  }}>
                    <h4 style={{ color: 'var(--success)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <CheckCircle size={16} /> BOARDING VOUCHER (RTC APPROVED)
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.85rem' }}>
                      <div><strong>Route:</strong> {selectedEmail.ticketInfo.routeName}</div>
                      <div><strong>Journey Date:</strong> {selectedEmail.ticketInfo.journeyDate}</div>
                      <div><strong>Roll Number:</strong> {selectedEmail.ticketInfo.rollNumber}</div>
                      <div><strong>Status:</strong> <span style={{ color: 'var(--success)' }}>VERIFIED / PAID</span></div>
                    </div>
                    <div style={{
                      marginTop: '15px',
                      padding: '10px',
                      borderRadius: '6px',
                      background: 'rgba(255,255,255,0.05)',
                      textAlign: 'center',
                      fontFamily: 'monospace',
                      fontSize: '0.9rem',
                      letterSpacing: '0.1em',
                      color: 'var(--secondary)'
                    }}>
                      TICKET ID: {selectedEmail.ticketInfo.id}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-muted)'
              }}>
                <Mail size={48} strokeWidth={1} style={{ marginBottom: '12px' }} />
                <span>Select a message to read details</span>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
