import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, Search, Calendar, MapPin, Users, Edit3, Trash2,
  EyeOff, Globe, RefreshCw, SendHorizontal, Clock, CheckCircle,
} from 'lucide-react';
import { usePortalApi, usePortalRole } from '../../shared/context/PortalApiContext';

const STATUS_META = {
  published:   { label: 'Published',   color: '#01956a', bg: 'rgba(1,149,106,0.1)' },
  draft:       { label: 'Draft',       color: '#7390b0', bg: 'rgba(115,144,176,0.12)' },
  unpublished: { label: 'Unpublished', color: '#ea580c', bg: 'rgba(234,88,12,0.1)' },
};

const APPROVAL_META = {
  draft:    { label: 'Draft',           color: '#7390b0', bg: 'rgba(115,144,176,0.12)', Icon: null },
  pending:  { label: 'Pending Review',  color: '#d97706', bg: '#fef3c7',                Icon: Clock },
  approved: { label: 'Approved',        color: '#01956a', bg: 'rgba(1,149,106,0.1)',   Icon: CheckCircle },
  rejected: { label: 'Rejected',        color: '#dc2626', bg: '#fee2e2',               Icon: null },
};

function ApprovalBadge({ approvalStatus }) {
  if (!approvalStatus || approvalStatus === 'draft') return null;
  const m = APPROVAL_META[approvalStatus] || APPROVAL_META.draft;
  const Icon = m.Icon;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 700,
      color: m.color, background: m.bg, marginLeft: 6,
    }}>
      {Icon && <Icon size={10} />}
      {m.label}
    </span>
  );
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

const BASE_PATH = { super_admin: '/admin/events', admin: '/staff/events' };

export default function EventsPage() {
  const api  = usePortalApi();
  const role = usePortalRole();
  const isStaff = role === 'admin';
  const basePath = BASE_PATH[role] || '/admin/events';

  const [events,        setEvents]        = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [filter,        setFilter]        = useState('all');
  const [search,        setSearch]        = useState('');
  const [deleteTarget,  setDeleteTarget]  = useState(null);
  const [error,         setError]         = useState('');
  const [actionLoading, setActionLoading] = useState({});
  const [submitMsg,     setSubmitMsg]     = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = {};
      if (filter !== 'all') params.status = filter;
      if (search) params.search = search;
      const res = await api.get('/events', { params });
      setEvents(res.data || []);
    } catch { setError('Failed to load events.'); }
    finally { setLoading(false); }
  }, [filter, search]);

  useEffect(() => { load(); }, [load]);

  const setStatus = async (ev, status) => {
    setActionLoading(p => ({ ...p, [ev.id]: true }));
    try {
      const res = await api.patch(`/events/${ev.id}/status`, { status });
      setEvents(prev => prev.map(e => e.id === ev.id ? (res.data || { ...e, status }) : e));
    } catch (e) { setError(e?.message || 'Failed to update status.'); }
    finally { setActionLoading(p => ({ ...p, [ev.id]: false })); }
  };

  const submitForApproval = async (ev) => {
    setActionLoading(p => ({ ...p, [ev.id]: 'submit' }));
    setSubmitMsg(''); setError('');
    try {
      const res = await api.post(`/events/${ev.id}/submit`);
      setSubmitMsg(res.message || 'Submitted for approval.');
      setEvents(prev => prev.map(e => e.id === ev.id ? { ...e, approvalStatus: 'pending' } : e));
    } catch (e) { setError(e?.message || 'Failed to submit.'); }
    finally { setActionLoading(p => ({ ...p, [ev.id]: false })); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/events/${deleteTarget.id}`);
      setEvents(prev => prev.filter(e => e.id !== deleteTarget.id));
    } catch { setError('Failed to delete event.'); }
    finally { setDeleteTarget(null); }
  };

  const COUNTS = {
    all:         events.length,
    published:   events.filter(e => e.status === 'published').length,
    draft:       events.filter(e => e.status === 'draft').length,
    unpublished: events.filter(e => e.status === 'unpublished').length,
  };

  return (
    <div className="cms-page">
      <div className="cms-page-hdr">
        <div>
          <h2 className="cms-page-title">Events</h2>
          <p className="cms-page-sub">
            {isStaff
              ? 'Create events as drafts and submit them for Super Admin approval'
              : 'Manage events, bootcamps, and workshops'}
          </p>
        </div>
        <Link to={`${basePath}/new`} className="cms-add-btn">
          <Plus size={16} /> Add Event
        </Link>
      </div>

      {error && <div className="cms-alert-error">{error}</div>}
      {submitMsg && <div className="cms-alert-success">{submitMsg}</div>}

      {isStaff && (
        <div style={{ padding: '10px 14px', borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 13, color: '#92400e', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Clock size={14} />
          <span>As a Staff member, your events must be submitted for Super Admin approval before they appear on the website.</span>
        </div>
      )}

      {/* Filters */}
      <div className="cms-filters-bar">
        <div className="cms-status-tabs">
          {[['all','All'], ['published','Published'], ['draft','Draft'], ['unpublished','Unpublished']].map(([val, lbl]) => (
            <button key={val} className={`cms-status-tab${filter === val ? ' active' : ''}`} onClick={() => setFilter(val)}>
              {lbl} <span className="cms-tab-count">{COUNTS[val]}</span>
            </button>
          ))}
        </div>
        <div className="cms-search-wrap">
          <Search size={14} className="cms-search-icon" />
          <input className="cms-search" placeholder="Search events…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button className="cms-refresh-btn" onClick={load} title="Refresh"><RefreshCw size={14} /></button>
      </div>

      <div className="cms-table-wrap">
        {loading ? (
          <div className="cms-loading"><div className="admin-boot-spinner" /><p>Loading events…</p></div>
        ) : events.length === 0 ? (
          <div className="cms-empty">
            <Calendar size={44} style={{ opacity: 0.2 }} />
            <p>No events found. <Link to={`${basePath}/new`} className="auth-text-link">Create your first event →</Link></p>
          </div>
        ) : (
          <table className="cms-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Date</th>
                <th>Venue</th>
                <th>Capacity</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map(ev => {
                const approvalSt = ev.approvalStatus || ev.approval_status;
                return (
                  <tr key={ev.id}>
                    <td>
                      <div className="cms-row-title-wrap">
                        <div className="cms-event-thumb">
                          {ev.banner
                            ? <img src={`http://localhost:5000${ev.banner}`} alt="" />
                            : <Calendar size={18} style={{ color: 'var(--itk-blue)', opacity: 0.5 }} />
                          }
                        </div>
                        <div>
                          <p className="cms-row-title">{ev.title}</p>
                          <div>
                            {ev.featured && <span className="cms-featured-badge">⭐ Featured</span>}
                            <ApprovalBadge approvalStatus={approvalSt} />
                          </div>
                          {isStaff && approvalSt === 'rejected' && ev.rejection_reason && (
                            <div style={{
                              marginTop: 6, padding: '6px 10px',
                              background: '#fef2f2', border: '1px solid #fecaca',
                              borderRadius: 6, fontSize: 12, color: '#b91c1c',
                              display: 'flex', alignItems: 'flex-start', gap: 5,
                              maxWidth: 340,
                            }}>
                              <span style={{ fontWeight: 700, flexShrink: 0 }}>Reason:</span>
                              <span>{ev.rejection_reason}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="cms-date-cell"><Calendar size={13} /><span>{formatDate(ev.date)}</span></div>
                      {ev.time && <p className="cms-time-cell">{ev.time}{ev.endTime ? ` – ${ev.endTime}` : ''}</p>}
                    </td>
                    <td><div className="cms-venue-cell"><MapPin size={13} /><span>{ev.venue || '—'}</span></div></td>
                    <td><div className="cms-cap-cell"><Users size={13} /><span>{ev.registered}/{ev.capacity || '∞'}</span></div></td>
                    <td>
                      <span className="cms-status-badge" style={{ color: STATUS_META[ev.status]?.color || '#7390b0', background: STATUS_META[ev.status]?.bg || 'rgba(115,144,176,0.12)' }}>
                        {STATUS_META[ev.status]?.label || ev.status}
                      </span>
                    </td>
                    <td>
                      <div className="cms-row-actions">
                        <Link to={`${basePath}/${ev.id}/edit`} className="cms-action-btn" title="Edit">
                          <Edit3 size={14} />
                        </Link>
                        {/* Submit for approval — staff only, for draft/rejected */}
                        {isStaff && (!approvalSt || approvalSt === 'draft' || approvalSt === 'rejected') && (
                          <button
                            className="cms-action-btn"
                            title="Submit for Approval"
                            onClick={() => submitForApproval(ev)}
                            disabled={!!actionLoading[ev.id]}
                            style={{ color: '#d97706' }}
                          >
                            <SendHorizontal size={14} />
                          </button>
                        )}
                        {/* Publish/Unpublish — super admin only */}
                        {!isStaff && (
                          ev.status !== 'published' ? (
                            <button className="cms-action-btn green" title="Publish" onClick={() => setStatus(ev, 'published')} disabled={!!actionLoading[ev.id]}>
                              <Globe size={14} />
                            </button>
                          ) : (
                            <button className="cms-action-btn orange" title="Unpublish" onClick={() => setStatus(ev, 'unpublished')} disabled={!!actionLoading[ev.id]}>
                              <EyeOff size={14} />
                            </button>
                          )
                        )}
                        <button className="cms-action-btn red" title="Delete" onClick={() => setDeleteTarget(ev)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {deleteTarget && (
        <div className="cms-confirm-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="cms-confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="cms-confirm-icon">🗑️</div>
            <h3>Delete Event?</h3>
            <p>"{deleteTarget.title}" will be permanently deleted.</p>
            <div className="cms-confirm-actions">
              <button className="cms-confirm-cancel" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button className="cms-confirm-del"    onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
