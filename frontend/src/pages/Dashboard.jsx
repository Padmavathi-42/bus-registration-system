import React, { useState, useEffect } from 'react';
import { Route as RouteIcon, Clock, Calendar, CheckCircle2, AlertCircle, RefreshCw, Send, Mail, MapPin, DollarSign, Users, ExternalLink } from 'lucide-react';
import api from '../utils/api';
import { Toast, EmailInboxModal } from '../components/CustomAlerts';

const Dashboard = ({ user, setEmails, emails }) => {
  const [routes, setRoutes] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [activeTab, setActiveTab] = useState('long-distance'); // 'long-distance' | 'short-distance'
  const [loading, setLoading] = useState(true);
  const [bookingRoute, setBookingRoute] = useState(null);
  const [journeyDate, setJourneyDate] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Notification Toast state
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('info');
  const [showInbox, setShowInbox] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const routesData = await api.get('/api/routes');
      const ticketsData = await api.get('/api/tickets');
      setRoutes(routesData);
      setTickets(ticketsData);
    } catch (err) {
      console.error('Error fetching dashboard data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    // Poll for ticket updates (estimated waiting time and status changes) every 5 seconds
    const interval = setInterval(async () => {
      try {
        const ticketsData = await api.get('/api/tickets');
        setTickets(ticketsData);

        // Check if there are any new alerts from server
        const alerts = await api.get('/api/tickets/alerts');
        if (alerts.length > 0) {
          alerts.forEach(alert => {
            const statusText = alert.status === 'approved' ? 'APPROVED ✅' : 'CANCELLED ❌';
            setToastMessage(`Your ticket to ${alert.routeName} has been ${statusText}!`);
            setToastType(alert.status === 'approved' ? 'success' : 'danger');
            
            // Add a mock email to the student inbox
            if (alert.status === 'approved') {
              const newEmail = {
                id: Math.random().toString(36).substring(7),
                sender: 'RTC Ticket Desk',
                subject: `Ticket Approved - Route: ${alert.routeName}`,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                body: `Dear ${user.name},\n\nYour bus registration request has been approved by the RTC representative. The cash payment was verified/processed.\n\nTicket Summary:\n• Destination: ${alert.routeName}\n• Journey Date: ${alert.journeyDate}\n• Roll Number: ${alert.rollNumber}\n• Boarding Code: RTC-${alert._id ? alert._id.substring(18) : 'VOUCHER'}\n\nPlease keep this boarding pass ready. Enjoy your journey back home!`,
                ticketInfo: {
                  id: alert._id || alert.id,
                  routeName: alert.routeName,
                  journeyDate: alert.journeyDate,
                  rollNumber: alert.rollNumber
                }
              };
              setEmails(prev => [newEmail, ...prev]);
            }
          });
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleOpenBooking = (route) => {
    setBookingRoute(route);
    setError('');
    // Set default date to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setJourneyDate(tomorrow.toISOString().split('T')[0]);
  };

  const handleCloseBooking = () => {
    setBookingRoute(null);
  };

  const handleBookTicket = async (e) => {
    e.preventDefault();
    if (!journeyDate) {
      setError('Please select a journey date.');
      return;
    }

    setSubmitLoading(true);
    setError('');

    try {
      const newTicket = await api.post('/api/tickets', {
        routeId: bookingRoute._id || bookingRoute.id,
        journeyDate
      });

      setTickets(prev => [newTicket, ...prev]);
      
      // Update local available seats representation
      setRoutes(prev => prev.map(r => {
        const id = r._id || r.id;
        const bookId = bookingRoute._id || bookingRoute.id;
        return id === bookId ? { ...r, availableSeats: r.availableSeats - 1 } : r;
      }));

      setToastMessage(`Ticket raised! Queue Position: #${newTicket.waitingNumber}. RTC Coordinator notified.`);
      setToastType('info');

      // Add a mock email about submission
      const confirmationEmail = {
        id: Math.random().toString(36).substring(7),
        sender: 'College Bus Office',
        subject: `Ticket Raised - Registration #${newTicket.waitingNumber}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        body: `Dear ${user.name},\n\nWe have received your bus registration ticket to ${bookingRoute.routeName} for ${journeyDate}.\n\nYour position in line is currently #${newTicket.waitingNumber}.\nEstimated verification and payment collection waiting time: ${newTicket.estimatedWaitingTime} minutes.\n\nYou do NOT need to wait in line. Once an RTC representative approves your request, you will receive an instant confirmation email and dashboard alert.`,
      };
      setEmails(prev => [confirmationEmail, ...prev]);

      handleCloseBooking();
    } catch (err) {
      setError(err.message || 'Failed to book ticket.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleCancelTicket = async (ticketId) => {
    if (!window.confirm('Are you sure you want to cancel this bus registration?')) return;
    
    try {
      await api.post(`/api/tickets/${ticketId}/cancel`);
      setTickets(prev => prev.map(t => {
        const id = t._id || t.id;
        return id === ticketId ? { ...t, status: 'cancelled', waitingNumber: 0, estimatedWaitingTime: 0 } : t;
      }));
      setToastMessage('Registration cancelled successfully.');
      setToastType('warning');
    } catch (err) {
      setToastMessage(err.message || 'Failed to cancel registration.');
      setToastType('danger');
    }
  };

  const filteredRoutes = routes.filter(route => route.type === activeTab);
  const unreadEmailCount = emails.length;

  return (
    <div className="container animate-fade" style={{ paddingBottom: '80px' }}>
      
      {/* Welcome & Notification Bar */}
      <div className="glass-panel" style={{
        padding: '24px 30px',
        borderRadius: '20px',
        marginBottom: '30px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'linear-gradient(135deg, rgba(13, 17, 39, 0.7) 0%, rgba(20, 24, 60, 0.4) 100%)',
        border: '1px solid rgba(99, 102, 241, 0.2)'
      }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '4px' }}>
            Hello, {user.name} 👋
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Roll Number: <span style={{ color: 'white', fontWeight: '500' }}>{user.rollNumber}</span> | Easily register for your hometown journey without waiting in line.
          </p>
        </div>

        <div>
          <button 
            onClick={() => setShowInbox(true)}
            className="btn btn-primary"
            style={{
              background: 'linear-gradient(135deg, var(--secondary) 0%, #0891b2 100%)',
              color: 'var(--bg-space)',
              fontWeight: '700',
              position: 'relative'
            }}
          >
            <Mail size={18} />
            My Email Inbox
            {unreadEmailCount > 0 && (
              <div style={{
                position: 'absolute',
                top: '-8px',
                right: '-8px',
                background: 'var(--danger)',
                color: 'white',
                fontSize: '0.7rem',
                padding: '2px 6px',
                borderRadius: '9999px',
                border: '2px solid var(--bg-space)',
                fontWeight: '800'
              }}>
                {unreadEmailCount}
              </div>
            )}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '30px', alignItems: 'start' }}>
        
        {/* Left Side: Bus Routes Explorer */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '1.4rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <RouteIcon color="var(--secondary)" /> Available Bus Routes
            </h2>
            
            {/* Tabs for Long / Short distances */}
            <div style={{
              display: 'flex',
              background: 'rgba(5, 7, 20, 0.8)',
              border: '1px solid var(--panel-border)',
              padding: '4px',
              borderRadius: '10px'
            }}>
              <button 
                onClick={() => setActiveTab('long-distance')}
                style={{
                  background: activeTab === 'long-distance' ? 'var(--primary)' : 'transparent',
                  border: 'none',
                  color: activeTab === 'long-distance' ? 'white' : 'var(--text-secondary)',
                  padding: '6px 14px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '0.8rem',
                  transition: 'all 0.2s ease'
                }}
              >
                Long Distance
              </button>
              <button 
                onClick={() => setActiveTab('short-distance')}
                style={{
                  background: activeTab === 'short-distance' ? 'var(--primary)' : 'transparent',
                  border: 'none',
                  color: activeTab === 'short-distance' ? 'white' : 'var(--text-secondary)',
                  padding: '6px 14px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '0.8rem',
                  transition: 'all 0.2s ease'
                }}
              >
                Short Distance
              </button>
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px' }}>
              <span className="spinner" style={{ width: '40px', height: '40px', borderThickness: '3px' }}></span>
              <p style={{ marginTop: '15px', color: 'var(--text-secondary)' }}>Loading bus routes...</p>
            </div>
          ) : filteredRoutes.length === 0 ? (
            <div className="glass-panel" style={{ textAlign: 'center', padding: '60px 40px', color: 'var(--text-secondary)' }}>
              No routes available in this category.
            </div>
          ) : (
            <div className="routes-grid">
              {filteredRoutes.map((route) => (
                <div key={route._id || route.id} className="glass-panel" style={{
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  height: '240px',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  {/* Decorative tag for type */}
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    padding: '4px 12px',
                    borderBottomLeftRadius: '10px',
                    fontSize: '0.65rem',
                    fontWeight: '800',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    backgroundColor: route.type === 'long-distance' ? 'rgba(79, 70, 229, 0.2)' : 'rgba(6, 182, 212, 0.2)',
                    color: route.type === 'long-distance' ? '#a5b4fc' : '#22d3ee',
                    border: '1px solid ' + (route.type === 'long-distance' ? 'rgba(79, 70, 229, 0.3)' : 'rgba(6, 182, 212, 0.3)'),
                    borderTop: 'none',
                    borderRight: 'none'
                  }}>
                    {route.type === 'long-distance' ? 'Long Distance' : 'Short Distance'}
                  </div>

                  <div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '8px' }}>
                      {route.routeName}
                    </h3>
                    
                    {/* Stops List */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', marginBottom: '14px' }}>
                      <MapPin size={14} color="var(--text-secondary)" style={{ marginTop: '2px', flexShrink: 0 }} />
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>
                        {route.stops && route.stops.join(' → ')}
                      </div>
                    </div>
                  </div>

                  <div>
                    {/* Details Row */}
                    <div style={{ 
                      display: 'grid', 
                      gridTemplateColumns: '1fr 1fr', 
                      gap: '12px', 
                      padding: '10px 0', 
                      borderTop: '1px solid rgba(255,255,255,0.03)',
                      marginBottom: '14px'
                    }}>
                      <div>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase' }}>Price</span>
                        <strong style={{ fontSize: '1rem', color: 'var(--secondary)' }}>Rs. {route.ticketPrice}</strong>
                      </div>
                      <div>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase' }}>Departure</span>
                        <strong style={{ fontSize: '1rem', color: 'white' }}>{route.departureTime} PM</strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.8rem', color: route.availableSeats > 5 ? 'var(--success)' : 'var(--warning)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Users size={14} /> {route.availableSeats} / {route.totalSeats} Seats Left
                      </span>

                      <button 
                        onClick={() => handleOpenBooking(route)}
                        className="btn btn-outline"
                        style={{ padding: '8px 14px', fontSize: '0.8rem', borderRadius: '8px' }}
                        disabled={route.availableSeats <= 0}
                      >
                        Book Ticket
                      </button>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: Active Bookings Queue Tracker */}
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: '700', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Clock color="var(--primary)" /> Registration Queue
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '30px' }}>
                <span className="spinner"></span>
              </div>
            ) : tickets.length === 0 ? (
              <div className="glass-panel" style={{
                padding: '30px',
                textAlign: 'center',
                color: 'var(--text-secondary)',
                fontSize: '0.9rem',
                border: '1px dashed var(--panel-border)'
              }}>
                You don't have any active registrations. Select a route to book!
              </div>
            ) : (
              tickets.map((ticket) => {
                const isPending = ticket.status === 'pending';
                const isApproved = ticket.status === 'approved';
                const isCancelled = ticket.status === 'cancelled';
                
                // Progress percentage for pending queue
                // Standard max waiting time could be 30 mins
                const maxWait = 30;
                const progressPercent = isPending 
                  ? Math.max(10, Math.min(100, (1 - (ticket.estimatedWaitingTime / (ticket.waitingNumber * 3 || 3))) * 100))
                  : 100;

                return (
                  <div key={ticket._id || ticket.id} className="glass-panel" style={{
                    padding: '20px',
                    border: '1px solid ' + (isApproved ? 'rgba(16, 185, 129, 0.25)' : isCancelled ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)'),
                    background: isApproved ? 'rgba(16, 185, 129, 0.02)' : isCancelled ? 'rgba(239, 68, 68, 0.02)' : 'rgba(13, 17, 39, 0.6)'
                  }}>
                    
                    {/* Header: Destination & status */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                      <h4 style={{ fontSize: '1.05rem', fontWeight: '700' }}>
                        To {ticket.routeName}
                      </h4>
                      <span className={`badge ${
                        isApproved ? 'badge-approved' : 
                        isCancelled ? 'badge-cancelled' : 
                        'badge-pending'
                      }`}>
                        {ticket.status}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={14} color="var(--text-muted)" />
                        <span>Journey: <strong>{ticket.journeyDate}</strong></span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={14} color="var(--text-muted)" />
                        <span>Registered: {new Date(ticket.bookingDate).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {/* Pending Queue Tracker Details */}
                    {isPending && (
                      <div style={{
                        background: 'rgba(5, 7, 18, 0.5)',
                        padding: '16px',
                        borderRadius: '10px',
                        border: '1px solid rgba(245, 158, 11, 0.1)',
                        marginBottom: '14px'
                      }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px', textAlign: 'center' }}>
                          <div style={{ borderRight: '1px solid rgba(255,255,255,0.05)' }}>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase' }}>Position</span>
                            <span style={{ fontSize: '1.3rem', fontWeight: '800', color: 'var(--warning)' }}>#{ticket.waitingNumber}</span>
                          </div>
                          <div>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase' }}>Est. Wait Time</span>
                            <span style={{ fontSize: '1.3rem', fontWeight: '800', color: 'var(--secondary)' }}>{ticket.estimatedWaitingTime}m</span>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                            <span>Verification Progress</span>
                            <span>In-Queue</span>
                          </div>
                          <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '9999px', overflow: 'hidden' }}>
                            <div style={{ 
                              width: `${progressPercent}%`, 
                              height: '100%', 
                              background: 'linear-gradient(90deg, var(--warning) 0%, var(--secondary) 100%)', 
                              borderRadius: '9999px',
                              transition: 'width 0.5s ease'
                            }}></div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Approved Voucher Ticket Display */}
                    {isApproved && (
                      <div style={{
                        background: 'rgba(16, 185, 129, 0.05)',
                        padding: '12px',
                        borderRadius: '10px',
                        border: '1px dashed rgba(16, 185, 129, 0.2)',
                        textAlign: 'center',
                        fontSize: '0.8rem',
                        marginBottom: '14px'
                      }}>
                        <p style={{ color: 'var(--success)', fontWeight: '600', marginBottom: '4px' }}>✓ RTC Cash Collection Done</p>
                        <p style={{ color: 'var(--text-secondary)' }}>Confirmation voucher has been dispatched to your Student Email Inbox.</p>
                      </div>
                    )}

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: '10px' }}>
                      {isPending && (
                        <button 
                          onClick={() => handleCancelTicket(ticket._id || ticket.id)}
                          className="btn btn-outline"
                          style={{ flex: 1, padding: '8px', fontSize: '0.8rem', borderColor: 'rgba(239, 68, 68, 0.2)', color: 'var(--danger)' }}
                        >
                          Cancel Registration
                        </button>
                      )}
                      {isApproved && (
                        <button 
                          onClick={() => setShowInbox(true)}
                          className="btn btn-secondary"
                          style={{ flex: 1, padding: '8px', fontSize: '0.8rem' }}
                        >
                          View Voucher <ExternalLink size={12} style={{ marginLeft: '4px' }} />
                        </button>
                      )}
                      {isCancelled && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', width: '100%', fontStyle: 'italic' }}>
                          This registration was cancelled.
                        </div>
                      )}
                    </div>

                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* Booking Form Modal */}
      {bookingRoute && (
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
            maxWidth: '450px',
            padding: '30px',
            borderRadius: '20px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '700' }}>Confirm Bus Registration</h3>
              <button onClick={handleCloseBooking} className="btn btn-outline" style={{ padding: '6px', borderRadius: '8px' }}>
                <X size={16} />
              </button>
            </div>

            {error && (
              <div style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                color: 'var(--danger)',
                padding: '10px',
                borderRadius: '8px',
                fontSize: '0.8rem',
                marginBottom: '16px',
                textAlign: 'center'
              }}>
                {error}
              </div>
            )}

            <div style={{
              background: 'rgba(255, 255, 255, 0.02)',
              padding: '16px',
              borderRadius: '12px',
              border: '1px solid var(--panel-border)',
              marginBottom: '20px'
            }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Destination</div>
              <h4 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '8px' }}>{bookingRoute.routeName}</h4>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.85rem' }}>
                <div><strong>Price:</strong> Rs. {bookingRoute.ticketPrice}/-</div>
                <div><strong>Departure:</strong> {bookingRoute.departureTime} PM</div>
              </div>
            </div>

            <form onSubmit={handleBookTicket}>
              <div className="input-group">
                <label className="input-label">Select Date of Journey</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="date"
                    className="input-field"
                    value={journeyDate}
                    onChange={(e) => setJourneyDate(e.target.value)}
                    style={{ paddingLeft: '44px' }}
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />
                  <Calendar size={18} style={{
                    position: 'absolute',
                    left: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)'
                  }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                <button type="button" onClick={handleCloseBooking} className="btn btn-outline" style={{ flex: 1 }} disabled={submitLoading}>
                  Back
                </button>
                <button type="submit" className="btn btn-secondary" style={{ flex: 2 }} disabled={submitLoading}>
                  {submitLoading ? <span className="spinner"></span> : 'Submit & Enter Queue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Simulated Email inbox component */}
      <EmailInboxModal 
        isOpen={showInbox} 
        onClose={() => setShowInbox(false)} 
        emails={emails} 
      />

      {/* Floating Toast Notification */}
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

// Simple import helpers
const X = ({ size }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
);

export default Dashboard;
