import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, Search, Calendar, MapPin, Users, Edit3, Trash2,
  Eye, EyeOff, Globe, FileText, ChevronDown, RefreshCw,
} from 'lucide-react';
import adminApi from '../utils/adminApi';

const STATUS_META = {
  published:   { label: 'Published',   color: '#01956a', bg: 'rgba(1,149,106,0.1)' },
  draft:       { label: 'Draft',       color: '#7390b0', bg: 'rgba(115,144,176,0.12)' },
  unpublished: { label: 'Unpublished', color: '#ea580c', bg: 'rgba(234,88,12,0.1)' },
};

function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.draft;
  return (
    <span className="cms-status-badge" style={{ color: m.color, background: m.bg }}>
      {m.label}
    </span>
  );
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function EventsPage() {
  const [events,      setEvents]      = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [filter,      setFilter]      = useState('all');
  const [search,      setSearch]      = useState('');
  const [deleteTarget,setDeleteTarget]= useState(null);
  const [error,       setError]       = useState('');
  const [actionLoading, setActionLoading] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filter !== 'all') params.status = filter;
      if (search) params.search = search;
      const res = await adminApi.get('/events', { params });
      setEvents(res.data.data || []);
    } catch {
      setError('Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => { load(); }, [load]);

  const setStatus = async (ev, status) => {
    setActionLoading(p => ({ ...p, [ev.id]: true }));
    try {
      await adminApi.patch(`/events/${ev.id}/status`, { status });
      setEvents(prev => prev.map(e => e.id === ev.id ? { ...e, status } : e));
    } catch {
      setError('Failed to update status.');
    } finally {
      setActionLoading(p => ({ ...p, [ev.id]: false }));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.delete(`/events/${deleteTarget.id}`);
      setEvents(prev => prev.filter(e => e.id !== deleteTarget.id));
    } catch {
      setError('Failed to delete event.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const COUNTS = {
    all:         events.length,
    published:   events.filter(e => e.status === 'published').length,
    draft:       events.filter(e => e.status === 'draft').length,
    unpublished: events.filter(e => e.status === 'unpublished').length,
  };

  return (
    <div className="cms-page">
      {/* Page header */}
      <div className="cms-page-hdr">
        <div>
          <h2 className="cms-page-title">Events</h2>
          <p className="cms-page-sub">Manage events, bootcamps, and workshops</p>
        </div>
        <Link to="/admin/events/new" className="cms-add-btn">
          <Plus size={16} /> Add Event
        </Link>
      </div>

      {error && <div className="cms-alert-error">{error}</div>}

      {/* Filters */}
      <div className="cms-filters-bar">
        <div className="cms-status-tabs">
          {[['all','All'], ['published','Published'], ['draft','Draft'], ['unpublished','Unpublished']].map(([val, lbl]) => (
            <button
              key={val}
              className={`cms-status-tab${filter === val ? ' active' : ''}`}
              onClick={() => setFilter(val)}
            >
              {lbl} <span className="cms-tab-count">{COUNTS[val]}</span>
            </button>
          ))}
        </div>
        <div className="cms-search-wrap">
          <Search size={14} className="cms-search-icon" />
          <input
            className="cms-search"
            placeholder="Search events…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="cms-refresh-btn" onClick={load} title="Refresh"><RefreshCw size={14} /></button>
      </div>

      {/* Table */}
      <div className="cms-table-wrap">
        {loading ? (
          <div className="cms-loading"><div className="admin-boot-spinner" /><p>Loading events…</p></div>
        ) : events.length === 0 ? (
          <div className="cms-empty">
            <Calendar size={44} style={{ opacity: 0.2 }} />
            <p>No events found. <Link to="/admin/events/new" className="auth-text-link">Create your first event →</Link></p>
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
              {events.map(ev => (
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
                        {ev.featured && <span className="cms-featured-badge">⭐ Featured</span>}
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="cms-date-cell">
                      <Calendar size={13} />
                      <span>{formatDate(ev.date)}</span>
                    </div>
                    {ev.time && <p className="cms-time-cell">{ev.time}{ev.endTime ? ` – ${ev.endTime}` : ''}</p>}
                  </td>
                  <td>
                    <div className="cms-venue-cell">
                      <MapPin size={13} />
                      <span>{ev.venue || '—'}</span>
                    </div>
                  </td>
                  <td>
                    <div className="cms-cap-cell">
                      <Users size={13} />
                      <span>{ev.registered}/{ev.capacity || '∞'}</span>
                    </div>
                  </td>
                  <td><StatusBadge status={ev.status} /></td>
                  <td>
                    <div className="cms-row-actions">
                      <Link to={`/admin/events/${ev.id}/edit`} className="cms-action-btn" title="Edit">
                        <Edit3 size={14} />
                      </Link>
                      {ev.status !== 'published' ? (
                        <button
                          className="cms-action-btn green"
                          title="Publish"
                          onClick={() => setStatus(ev, 'published')}
                          disabled={actionLoading[ev.id]}
                        >
                          <Globe size={14} />
                        </button>
                      ) : (
                        <button
                          className="cms-action-btn orange"
                          title="Unpublish"
                          onClick={() => setStatus(ev, 'unpublished')}
                          disabled={actionLoading[ev.id]}
                        >
                          <EyeOff size={14} />
                        </button>
                      )}
                      <button
                        className="cms-action-btn red"
                        title="Delete"
                        onClick={() => setDeleteTarget(ev)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Delete confirm */}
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
