import React, { useState, useEffect } from 'react';
import { Send, MessageSquare, Clock, CheckCircle, HelpCircle, Loader2 } from 'lucide-react';
import api from '../utils/api';
import { Toast } from '../components/CustomAlerts';

const Support = ({ user }) => {
  const [queries, setQueries] = useState([]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('info');

  const fetchQueries = async () => {
    try {
      const data = await api.get('/api/queries');
      setQueries(data);
    } catch (err) {
      setToastMessage('Failed to load query tickets.');
      setToastType('danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueries();
  }, []);

  const handleSubmitQuery = async (e) => {
    e.preventDefault();
    if (!subject || !message) {
      setToastMessage('Please fill out all fields.');
      setToastType('warning');
      return;
    }

    setSubmitLoading(true);

    try {
      const newQuery = await api.post('/api/queries', { subject, message });
      setQueries(prev => [newQuery, ...prev]);
      setSubject('');
      setMessage('');
      setToastMessage('Query ticket submitted successfully to the RTC Desk!');
      setToastType('success');
    } catch (err) {
      setToastMessage(err.message || 'Failed to submit query.');
      setToastType('danger');
    } finally {
      setSubmitLoading(false);
    }
  };

  const isStudent = user.role === 'student';

  return (
    <div className="container animate-fade" style={{ paddingBottom: '80px' }}>
      
      {/* Header */}
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <HelpCircle color="var(--secondary)" size={28} /> Help & Student Query Center
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          {isStudent 
            ? 'Submit inquiries about ticket receipts, bus routes scheduling, or seat changes directly to the bus coordinator.'
            : 'Read resolved support tickets and passenger queries submitted by students.'
          }
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: isStudent ? '400px 1fr' : '1fr', gap: '30px', alignItems: 'start' }}>
        
        {/* Left Side: Raise Query Form (Student only) */}
        {isStudent && (
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare size={18} color="var(--secondary)" /> Submit Help Ticket
            </h3>

            <form onSubmit={handleSubmitQuery}>
              <div className="input-group">
                <label className="input-label">Subject / Topic</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Schedule issue, Refund status"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  disabled={submitLoading}
                />
              </div>

              <div className="input-group" style={{ marginBottom: '24px' }}>
                <label className="input-label">Inquiry Message</label>
                <textarea
                  className="input-field"
                  placeholder="Describe your query in detail..."
                  rows={6}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  style={{ resize: 'none' }}
                  required
                  disabled={submitLoading}
                />
              </div>

              <button 
                type="submit" 
                className="btn btn-secondary" 
                style={{ width: '100%', padding: '12px' }}
                disabled={submitLoading}
              >
                {submitLoading ? (
                  <span className="spinner"></span>
                ) : (
                  <>
                    <Send size={16} /> Submit Ticket
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Right Side: Queries History List (Both Student/Admin) */}
        <div className="glass-panel" style={{ padding: '24px', minHeight: '400px' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '20px' }}>
            {isStudent ? 'Your Ticket History' : 'All Queries List'}
          </h3>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <span className="spinner"></span>
            </div>
          ) : queries.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '60px 20px', 
              color: 'var(--text-secondary)',
              border: '1px dashed var(--panel-border)',
              borderRadius: '12px'
            }}>
              No support tickets found.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {queries.map((q) => {
                const isOpen = q.status === 'open';
                const isResolved = q.status === 'resolved';

                return (
                  <div key={q._id || q.id} className="glass-panel" style={{
                    padding: '20px',
                    background: 'rgba(8, 12, 30, 0.4)',
                    border: '1px solid ' + (isResolved ? 'rgba(16, 185, 129, 0.2)' : 'rgba(99, 102, 241, 0.1)')
                  }}>
                    
                    {/* Query header */}
                    <div style={{ display: 'flex', justifyBetween: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: '700', color: 'white' }}>{q.subject}</h4>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {!isStudent && `From: ${q.studentName} | `}Submitted: {new Date(q.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <span className={`badge ${isResolved ? 'badge-approved' : 'badge-pending'}`} style={{ marginLeft: 'auto' }}>
                        {q.status}
                      </span>
                    </div>

                    {/* Query message */}
                    <p style={{ 
                      fontSize: '0.9rem', 
                      color: 'var(--text-primary)', 
                      lineHeight: '1.5',
                      padding: '10px 14px',
                      background: 'rgba(0,0,0,0.2)',
                      borderRadius: '8px',
                      marginBottom: isResolved ? '14px' : '0'
                    }}>
                      {q.message}
                    </p>

                    {/* Resolution panel */}
                    {isResolved && (
                      <div style={{
                        background: 'rgba(16, 185, 129, 0.05)',
                        border: '1px solid rgba(16, 185, 129, 0.15)',
                        borderRadius: '8px',
                        padding: '12px 16px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: '700', color: 'var(--success)', marginBottom: '4px' }}>
                          <CheckCircle size={14} /> Resolution from RTC Coordinator:
                        </div>
                        <p style={{ fontSize: '0.85rem', color: '#e2e8f0', lineHeight: '1.4', margin: 0 }}>
                          {q.response}
                        </p>
                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {toastMessage && (
        <Toast 
          message={toastMessage} 
          type={toastType} 
          onClose={() => setToastMessage('')} 
        />
      )}

    </div>
  );
};

export default Support;
