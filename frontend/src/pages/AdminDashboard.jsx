import React, { useState, useEffect } from 'react';
import { Shield, Users, Compass, DollarSign, Calendar, MessageSquare, Plus, CheckCircle, XCircle, Search, Edit2, Check, RefreshCw } from 'lucide-react';
import api from '../utils/api';
import { Toast } from '../components/CustomAlerts';

const AdminDashboard = () => {
  const [tickets, setTickets] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Analytics states
  const [stats, setStats] = useState({
    totalBookings: 0,
    totalRevenue: 0,
    pendingQueue: 0,
    pendingQueries: 0
  });

  // Search/Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [routeFilter, setRouteFilter] = useState('');

  // Route Creator Form Modal State
  const [showRouteModal, setShowRouteModal] = useState(false);
  const [newRoute, setNewRoute] = useState({
    routeName: '',
    type: 'long-distance',
    stops: '',
    ticketPrice: '',
    departureTime: '',
    totalSeats: ''
  });
  const [routeError, setRouteError] = useState('');
  const [routeLoading, setRouteLoading] = useState(false);

  // Support Helpdesk State
  const [selectedQuery, setSelectedQuery] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);

  // General Notification
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('info');

  const fetchData = async () => {
    try {
      const ticketsData = await api.get('/api/tickets');
      const routesData = await api.get('/api/routes');
      const queriesData = await api.get('/api/queries');
      
      setTickets(ticketsData);
      setRoutes(routesData);
      setQueries(queriesData);
      
      calculateStats(ticketsData, queriesData);
    } catch (err) {
      setToastMessage('Failed to fetch admin dashboard records.');
      setToastType('danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const calculateStats = (tList, qList) => {
    const total = tList.length;
    const pending = tList.filter(t => t.status === 'pending').length;
    
    // Revenue from approved tickets
    const revenue = tList.reduce((acc, t) => {
      if (t.status === 'approved') {
        // Find route price
        const routeObj = routes.find(r => r._id === t.routeId || r.id === t.routeId);
        const price = routeObj ? routeObj.ticketPrice : 150; // fallback default
        return acc + price;
      }
      return acc;
    }, 0);

    const pendingQ = qList.filter(q => q.status === 'open').length;

    setStats({
      totalBookings: total,
      totalRevenue: revenue,
      pendingQueue: pending,
      pendingQueries: pendingQ
    });
  };

  // Trigger recalculation whenever tickets or queries change
  useEffect(() => {
    if (tickets.length > 0 || queries.length > 0) {
      calculateStats(tickets, queries);
    }
  }, [tickets, queries, routes]);

  const handleApproveTicket = async (ticketId) => {
    try {
      const response = await api.post(`/api/tickets/${ticketId}/approve`);
      
      setTickets(prev => prev.map(t => {
        const id = t._id || t.id;
        return id === ticketId ? { ...t, status: 'approved', waitingNumber: 0, estimatedWaitingTime: 0 } : t;
      }));

      // Re-fetch routes to update available seats display
      const routesData = await api.get('/api/routes');
      setRoutes(routesData);

      setToastMessage('Registration payment approved successfully.');
      setToastType('success');
    } catch (err) {
      setToastMessage(err.message || 'Approval failed.');
      setToastType('danger');
    }
  };

  const handleCancelTicket = async (ticketId) => {
    if (!window.confirm('Are you sure you want to cancel this student registration?')) return;
    try {
      await api.post(`/api/tickets/${ticketId}/cancel`);
      setTickets(prev => prev.map(t => {
        const id = t._id || t.id;
        return id === ticketId ? { ...t, status: 'cancelled', waitingNumber: 0, estimatedWaitingTime: 0 } : t;
      }));

      // Re-fetch routes
      const routesData = await api.get('/api/routes');
      setRoutes(routesData);

      setToastMessage('Registration cancelled.');
      setToastType('warning');
    } catch (err) {
      setToastMessage(err.message || 'Cancellation failed.');
      setToastType('danger');
    }
  };

  const handleCreateRoute = async (e) => {
    e.preventDefault();
    const { routeName, type, stops, ticketPrice, departureTime, totalSeats } = newRoute;

    if (!routeName || !stops || !ticketPrice || !departureTime || !totalSeats) {
      setRouteError('Please enter all route fields.');
      return;
    }

    setRouteError('');
    setRouteLoading(true);

    try {
      const created = await api.post('/api/routes', {
        routeName,
        type,
        stops,
        ticketPrice: Number(ticketPrice),
        departureTime,
        totalSeats: Number(totalSeats)
      });

      setRoutes(prev => [created, ...prev]);
      setToastMessage(`Route to ${routeName} created successfully.`);
      setToastType('success');
      setShowRouteModal(false);
      setNewRoute({
        routeName: '',
        type: 'long-distance',
        stops: '',
        ticketPrice: '',
        departureTime: '',
        totalSeats: ''
      });
    } catch (err) {
      setRouteError(err.message || 'Failed to create route.');
    } finally {
      setRouteLoading(false);
    }
  };

  const handleResolveQuery = async (e) => {
    e.preventDefault();
    if (!replyText) return;

    setReplyLoading(true);
    try {
      const resolved = await api.put(`/api/queries/${selectedQuery._id || selectedQuery.id}/resolve`, {
        response: replyText
      });

      setQueries(prev => prev.map(q => {
        const id = q._id || q.id;
        const resId = selectedQuery._id || selectedQuery.id;
        return id === resId ? { ...q, status: 'resolved', response: replyText } : q;
      }));

      setToastMessage('Query resolved successfully.');
      setToastType('success');
      setSelectedQuery(null);
      setReplyText('');
    } catch (err) {
      setToastMessage(err.message || 'Failed to resolve query.');
      setToastType('danger');
    } finally {
      setReplyLoading(false);
    }
  };

  // Search/Filter operations
  const filteredTickets = tickets.filter(t => {
    const matchesSearch = 
      t.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.rollNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.routeName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRoute = routeFilter ? t.routeName === routeFilter : true;

    return matchesSearch && matchesRoute;
  });

  return (
    <div className="container animate-fade" style={{ paddingBottom: '80px' }}>
      
      {/* Control Console header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Shield color="var(--primary)" size={28} /> RTC Management Console
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>Verify bookings, handle cash collection receipts, and modify route timetables.</p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={fetchData} className="btn btn-outline" style={{ padding: '10px' }} title="Reload Records">
            <RefreshCw size={18} />
          </button>
          <button onClick={() => setShowRouteModal(true)} className="btn btn-secondary">
            <Plus size={18} /> Add New Route
          </button>
        </div>
      </div>

      {/* Analytics Overview Stats Grid */}
      <div className="stats-grid">
        <div className="glass-panel stat-card">
          <div className="stat-icon"><Users size={24} /></div>
          <div>
            <div className="stat-value">{stats.totalBookings}</div>
            <div className="stat-label">Total Registrations</div>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon cyan"><DollarSign size={24} /></div>
          <div>
            <div className="stat-value">Rs. {stats.totalRevenue}</div>
            <div className="stat-label">Est. RTC Revenue</div>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon amber"><Calendar size={24} /></div>
          <div>
            <div className="stat-value">{stats.pendingQueue}</div>
            <div className="stat-label">Pending Queue</div>
          </div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-icon green"><MessageSquare size={24} /></div>
          <div>
            <div className="stat-value">{stats.pendingQueries}</div>
            <div className="stat-label">Open Support Tickets</div>
          </div>
        </div>
      </div>

      {/* Main Content Sections: Left (Registrations Table), Right (Support Panel / Route lists) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '30px', alignItems: 'start' }}>
        
        {/* Left Side: Booking manifestation queue */}
        <div className="glass-panel" style={{ padding: '24px', minHeight: '500px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '700' }}>Boarding & Payment Verification Manifest</h3>

            {/* Filter controls */}
            <div style={{ display: 'flex', gap: '12px', flex: 1, maxWidth: '450px', justifyContent: 'flex-end' }}>
              <div style={{ position: 'relative', width: '100%' }}>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Search name, roll, route..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ paddingLeft: '38px', paddingTop: '8px', paddingBottom: '8px', fontSize: '0.85rem' }}
                />
                <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>

              <select
                className="input-field"
                value={routeFilter}
                onChange={(e) => setRouteFilter(e.target.value)}
                style={{ width: '160px', paddingTop: '8px', paddingBottom: '8px', fontSize: '0.85rem' }}
              >
                <option value="">All Routes</option>
                {routes.map(r => (
                  <option key={r._id || r.id} value={r.routeName}>{r.routeName}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px' }}>
              <span className="spinner"></span>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
              No passenger records match filters.
            </div>
          ) : (
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Student Details</th>
                    <th>Destination</th>
                    <th>Journey Date</th>
                    <th>Queue Pos</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Voucher Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((t) => {
                    const isPending = t.status === 'pending';
                    const isApproved = t.status === 'approved';
                    
                    return (
                      <tr key={t._id || t.id}>
                        <td>
                          <div style={{ fontWeight: '600' }}>{t.studentName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{t.rollNumber}</div>
                        </td>
                        <td>{t.routeName}</td>
                        <td>{t.journeyDate}</td>
                        <td>
                          {isPending ? (
                            <strong style={{ color: 'var(--warning)' }}>#{t.waitingNumber}</strong>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>-</span>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${
                            isApproved ? 'badge-approved' : 
                            t.status === 'cancelled' ? 'badge-cancelled' : 
                            'badge-pending'
                          }`}>
                            {t.status}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '8px', justifyContent: 'flex-end' }}>
                            {isPending && (
                              <>
                                <button 
                                  onClick={() => handleApproveTicket(t._id || t.id)}
                                  className="btn btn-success"
                                  style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: '6px' }}
                                  title="Approve Cash Collection & Seat"
                                >
                                  <Check size={14} /> Approve
                                </button>
                                <button 
                                  onClick={() => handleCancelTicket(t._id || t.id)}
                                  className="btn btn-outline"
                                  style={{ padding: '6px', borderRadius: '6px', borderColor: 'rgba(239,68,68,0.2)', color: 'var(--danger)' }}
                                  title="Reject Booking"
                                >
                                  <XCircle size={14} />
                                </button>
                              </>
                            )}
                            {isApproved && (
                              <button 
                                onClick={() => handleCancelTicket(t._id || t.id)}
                                className="btn btn-outline"
                                style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: '6px', borderColor: 'rgba(239,68,68,0.2)', color: 'var(--danger)' }}
                              >
                                Revoke
                              </button>
                            )}
                            {!isPending && !isApproved && (
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>No actions</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Side: Support desk solver workspace */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* Query Resolve Panel */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare color="var(--primary)" size={20} /> Helpdesk Tickets
            </h3>

            {loading ? (
              <div style={{ textAlign: 'center', padding: '20px' }}>
                <span className="spinner"></span>
              </div>
            ) : queries.filter(q => q.status === 'open').length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '30px 10px',
                color: 'var(--text-secondary)',
                fontSize: '0.85rem',
                border: '1px dashed var(--panel-border)',
                borderRadius: '8px'
              }}>
                All student queries resolved! Good job!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '350px', overflowY: 'auto', paddingRight: '4px' }}>
                {queries.filter(q => q.status === 'open').map(q => (
                  <div 
                    key={q._id || q.id} 
                    onClick={() => { setSelectedQuery(q); setReplyText(''); }}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '8px',
                      background: selectedQuery?._id === q._id ? 'rgba(79, 70, 229, 0.1)' : 'rgba(255,255,255,0.02)',
                      border: selectedQuery?._id === q._id ? '1px solid var(--primary)' : '1px solid var(--panel-border)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <strong style={{ fontSize: '0.85rem' }}>{q.studentName}</strong>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{new Date(q.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', fontWeight: '600', color: 'white', marginBottom: '4px' }}>
                      {q.subject}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                      {q.message}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Selected query resolver workspace box */}
            {selectedQuery && (
              <div className="glass-panel" style={{
                marginTop: '16px',
                padding: '16px',
                background: 'rgba(5, 7, 18, 0.7)',
                border: '1px solid var(--panel-border)',
                animation: 'fadeIn 0.2s ease'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Resolving Ticket</span>
                  <button onClick={() => setSelectedQuery(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>Close</button>
                </div>
                <div style={{ fontSize: '0.85rem', marginBottom: '8px', padding: '8px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px' }}>
                  <strong>Message:</strong> "{selectedQuery.message}"
                </div>

                <form onSubmit={handleResolveQuery}>
                  <textarea
                    className="input-field"
                    placeholder="Type response resolution..."
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    style={{ fontSize: '0.8rem', resize: 'none', marginBottom: '10px' }}
                    required
                  />
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '8px', fontSize: '0.8rem' }} disabled={replyLoading}>
                    {replyLoading ? <span className="spinner"></span> : 'Send Response & Resolve'}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Quick Route Status Box */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Compass color="var(--secondary)" size={20} /> Active Routes Seats
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '300px', overflowY: 'auto' }}>
              {routes.map(r => (
                <div key={r._id || r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '8px' }}>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: '600' }}>{r.routeName}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{r.departureTime} PM | Rs. {r.ticketPrice}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ 
                      fontSize: '0.85rem', 
                      fontWeight: '700', 
                      color: r.availableSeats > 5 ? 'var(--success)' : 'var(--warning)' 
                    }}>
                      {r.availableSeats} / {r.totalSeats}
                    </span>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Seats Left</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* Add New Route Form Modal */}
      {showRouteModal && (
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
            maxWidth: '500px',
            padding: '30px',
            borderRadius: '20px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '700' }}>Create New Bus Route</h3>
              <button onClick={() => setShowRouteModal(false)} className="btn btn-outline" style={{ padding: '6px', borderRadius: '8px' }}>
                <X size={16} />
              </button>
            </div>

            {routeError && (
              <div style={{
                background: 'rgba(239, 68, 68, 0.1)',
                color: 'var(--danger)',
                padding: '10px',
                borderRadius: '8px',
                fontSize: '0.8rem',
                marginBottom: '16px',
                textAlign: 'center'
              }}>
                {routeError}
              </div>
            )}

            <form onSubmit={handleCreateRoute}>
              <div className="input-group">
                <label className="input-label">Route Name / Destination</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Srikakulam, Vizag"
                  value={newRoute.routeName}
                  onChange={(e) => setNewRoute(prev => ({ ...prev, routeName: e.target.value }))}
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label">Route Category</label>
                <select
                  className="input-field"
                  value={newRoute.type}
                  onChange={(e) => setNewRoute(prev => ({ ...prev, type: e.target.value }))}
                >
                  <option value="long-distance">Long Distance</option>
                  <option value="short-distance">Short Distance</option>
                </select>
              </div>

              <div className="input-group">
                <label className="input-label">Boarding Stops (Comma separated)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Tagarapuvalasa, Complex"
                  value={newRoute.stops}
                  onChange={(e) => setNewRoute(prev => ({ ...prev, stops: e.target.value }))}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="input-group">
                  <label className="input-label">Ticket Price (Rs.)</label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="e.g. 150"
                    value={newRoute.ticketPrice}
                    onChange={(e) => setNewRoute(prev => ({ ...prev, ticketPrice: e.target.value }))}
                    required
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Total Seats Capacity</label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="e.g. 50"
                    value={newRoute.totalSeats}
                    onChange={(e) => setNewRoute(prev => ({ ...prev, totalSeats: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="input-group" style={{ marginBottom: '24px' }}>
                <label className="input-label">Departure Time (PM / Hour)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. 16:30"
                  value={newRoute.departureTime}
                  onChange={(e) => setNewRoute(prev => ({ ...prev, departureTime: e.target.value }))}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button type="button" onClick={() => setShowRouteModal(false)} className="btn btn-outline" style={{ flex: 1 }} disabled={routeLoading}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-secondary" style={{ flex: 2 }} disabled={routeLoading}>
                  {routeLoading ? <span className="spinner"></span> : 'Publish Route'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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

const X = ({ size }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
);

export default AdminDashboard;
