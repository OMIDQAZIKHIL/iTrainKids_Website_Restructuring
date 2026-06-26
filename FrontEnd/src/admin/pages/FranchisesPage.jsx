import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2, Search, RefreshCw, Trash2, Eye, X,
  ChevronLeft, ChevronRight, Calendar, StickyNote, User,
  MapPin, DollarSign, Phone, Mail, CheckCircle, Clock,
  AlertCircle, ThumbsUp, ThumbsDown, PauseCircle, Send,
} from 'lucide-react';
import { usePortalApi } from '../../shared/context/PortalApiContext';

/* ── Status config ─────────────────────────────────────────── */
const STATUS_META = {
  new:              { label: 'New',              color: '#ff0062', bg: 'rgba(255,0,98,0.1)',    icon: AlertCircle  },
  contacted:        { label: 'Contacted',        color: '#0a55c5', bg: 'rgba(10,85,197,0.1)',   icon: Send         },
  interested:       { label: 'Interested',       color: '#0891b2', bg: 'rgba(8,145,178,0.1)',   icon: ThumbsUp     },
  application_sent: { label: 'Application Sent', color: '#7c3aed', bg: 'rgba(124,58,237,0.1)',  icon: Send         },
  approved:         { label: 'Approved',         color: '#01956a', bg: 'rgba(1,149,106,0.1)',   icon: CheckCircle  },
  rejected:         { label: 'Rejected',         color: '#ea580c', bg: 'rgba(234,88,12,0.1)',   icon: ThumbsDown   },
  on_hold:          { label: 'On Hold',          color: '#6b7280', bg: 'rgba(107,114,128,0.1)', icon: PauseCircle  },
};

function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.new;
  return (
    <span className="cms-status-badge" style={{ color: m.color, background: m.bg }}>
      {m.label}
    </span>
  );
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
function formatDateTime(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function MiniStat({ icon: Icon, label, value, color }) {
  return (
    <div className={`ct-mini-stat ct-mini-${color}`}>
      <Icon size={16} />
      <div>
        <p className="ct-mini-value">{value ?? '—'}</p>
        <p className="ct-mini-label">{label}</p>
      </div>
    </div>
  );
}

const STATUS_TABS = [
  ['all',              'All'],
  ['new',              'New'],
  ['contacted',        'Contacted'],
  ['interested',       'Interested'],
  ['application_sent', 'Application Sent'],
  ['approved',         'Approved'],
  ['rejected',         'Rejected'],
  ['on_hold',          'On Hold'],
];

/* ════════════════════════════════════════════════════════════════ */
export default function FranchisesPage() {
  const api = usePortalApi();
  /* List state */
  const [enquiries, setEnquiries] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [counts,    setCounts]    = useState({});
  const [total,     setTotal]     = useState(0);
  const [pages,     setPages]     = useState(1);
  const [page,      setPage]      = useState(1);

  /* Filters */
  const [filter,   setFilter]   = useState('all');
  const [search,   setSearch]   = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo,   setDateTo]   = useState('');

  /* Panel */
  const [selected,      setSelected]      = useState(null);
  const [deleteTarget,  setDeleteTarget]  = useState(null);
  const [actionLoading, setActionLoading] = useState({});

  /* Notes */
  const [noteText,   setNoteText]   = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved,  setNoteSaved]  = useState(false);

  /* Load enquiries */
  const load = useCallback(async (pg = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: pg, limit: 20 };
      if (filter !== 'all') params.status   = filter;
      if (search)           params.search   = search;
      if (dateFrom)         params.dateFrom = dateFrom;
      if (dateTo)           params.dateTo   = dateTo;

      const res = await api.get('/franchise', { params });
      setEnquiries(res.data || []);
      setTotal(res.total || 0);
      setPages(res.pages || 1);
      setCounts(res.counts || {});
      setPage(pg);
    } catch {
      setError('Failed to load franchise enquiries.');
    } finally {
      setLoading(false);
    }
  }, [filter, search, dateFrom, dateTo]);

  useEffect(() => { load(1); }, [load]);

  /* Open detail panel */
  const openEnquiry = async (item) => {
    setSelected({ ...item });
    setNoteText(item.internal_notes || '');
    setNoteSaved(false);
    try {
      const res = await api.get(`/franchise/${item.id}`);
      setSelected(res.data);
      setNoteText(res.data.internal_notes || '');
      if (item.status !== res.data.status) {
        setEnquiries(prev => prev.map(e => e.id === item.id ? { ...e, status: res.data.status } : e));
      }
    } catch { /* use list data */ }
  };

  /* Change status */
  const changeStatus = async (id, newStatus) => {
    setActionLoading(p => ({ ...p, [id]: true }));
    try {
      const res = await api.patch(`/franchise/${id}/status`, { status: newStatus });
      const updated = res.data;
      setEnquiries(prev => prev.map(e => e.id === id ? { ...e, status: updated.status } : e));
      if (selected?.id === id) setSelected(updated);
    } catch {
      setError('Failed to update status.');
    } finally {
      setActionLoading(p => ({ ...p, [id]: false }));
    }
  };

  /* Save notes */
  const saveNotes = async () => {
    if (!selected) return;
    setSavingNote(true);
    try {
      const res = await api.put(`/franchise/${selected.id}/notes`, { notes: noteText });
      setSelected(res.data);
      setEnquiries(prev => prev.map(e => e.id === selected.id
        ? { ...e, internal_notes: res.data.internal_notes } : e));
      setNoteSaved(true);
      setTimeout(() => setNoteSaved(false), 2500);
    } catch {
      setError('Failed to save notes.');
    } finally {
      setSavingNote(false);
    }
  };

  /* Delete */
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/franchise/${deleteTarget.id}`);
      setEnquiries(prev => prev.filter(e => e.id !== deleteTarget.id));
      setTotal(t => Math.max(0, t - 1));
      if (selected?.id === deleteTarget.id) setSelected(null);
    } catch {
      setError('Failed to delete enquiry.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const hasPanel = !!selected;

  return (
    <div className={`cms-page ct-page${hasPanel ? ' has-panel' : ''}`}>

      {/* Header */}
      <div className="cms-page-hdr">
        <div>
          <h2 className="cms-page-title">Franchise Enquiries</h2>
          <p className="cms-page-sub">All franchise applications submitted via the website</p>
        </div>
        {(counts.new || 0) > 0 && (
          <div className="ct-new-badge">
            <AlertCircle size={14} />
            {counts.new} new
          </div>
        )}
      </div>

      {/* Mini stats */}
      <div className="ct-stats">
        <MiniStat icon={Building2}   label="Total"       value={counts.all}              color="dark"   />
        <MiniStat icon={AlertCircle} label="New"         value={counts.new}              color="pink"   />
        <MiniStat icon={Send}        label="Contacted"   value={counts.contacted}         color="blue"   />
        <MiniStat icon={ThumbsUp}    label="Interested"  value={counts.interested}        color="teal"   />
        <MiniStat icon={CheckCircle} label="Approved"    value={counts.approved}          color="green"  />
        <MiniStat icon={ThumbsDown}  label="Rejected"    value={counts.rejected}          color="orange" />
      </div>

      {error && <div className="cms-alert-error">{error}</div>}

      {/* Filters */}
      <div className="cms-filters-bar ct-filters">
        <div className="cms-status-tabs" style={{ flexWrap: 'wrap' }}>
          {STATUS_TABS.map(([val, lbl]) => (
            <button
              key={val}
              className={`cms-status-tab${filter === val ? ' active' : ''}`}
              onClick={() => setFilter(val)}
            >
              {lbl}
              <span className="cms-tab-count">{counts[val] ?? ''}</span>
            </button>
          ))}
        </div>

        <div className="ct-filters-right">
          <div className="cms-search-wrap">
            <Search size={14} className="cms-search-icon" />
            <input
              className="cms-search"
              placeholder="Search name, email, city…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <input type="date" className="ct-date-input" title="From" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          <input type="date" className="ct-date-input" title="To"   value={dateTo}   onChange={e => setDateTo(e.target.value)} />
          <button className="cms-refresh-btn" onClick={() => load(page)} title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="ct-main">

        <div className="cms-table-wrap">
          {loading ? (
            <div className="cms-loading">
              <div className="admin-boot-spinner" />
              <p>Loading enquiries…</p>
            </div>
          ) : enquiries.length === 0 ? (
            <div className="cms-empty">
              <Building2 size={44} style={{ opacity: 0.2 }} />
              <p>No franchise enquiries found{filter !== 'all' ? ' for this filter' : ''}.</p>
            </div>
          ) : (
            <table className="cms-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Location</th>
                  <th>Budget</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {enquiries.map(e => (
                  <tr
                    key={e.id}
                    className={`ct-row${selected?.id === e.id ? ' ct-row-active' : ''}${e.status === 'new' ? ' ct-row-new' : ''}`}
                    onClick={() => openEnquiry(e)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <div className="ct-submitter">
                        <div className="ct-avatar" style={{ background: 'linear-gradient(135deg,#7c3aed,#0a55c5)' }}>
                          {e.name?.[0]?.toUpperCase() || '?'}
                        </div>
                        <div>
                          <p className="ct-name">
                            {e.name}
                            {e.status === 'new' && <span className="ct-unread-dot" />}
                          </p>
                          <p className="ct-email">{e.email}</p>
                          {e.phone && <p className="ct-phone">{e.phone}</p>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="fr-admin-location">
                        {e.city && <span><MapPin size={12} /> {e.city}</span>}
                        {e.country && <span style={{ color: 'var(--text-3)', fontSize: 11 }}>{e.country}</span>}
                      </div>
                    </td>
                    <td>
                      <span className="ct-source-pill">{e.investment_budget || '—'}</span>
                    </td>
                    <td><StatusBadge status={e.status} /></td>
                    <td>
                      <div className="cms-date-cell">
                        <Calendar size={13} />
                        <span>{formatDate(e.submitted_at)}</span>
                      </div>
                    </td>
                    <td onClick={ev => ev.stopPropagation()}>
                      <div className="cms-row-actions">
                        <button className="cms-action-btn" title="View" onClick={() => openEnquiry(e)}>
                          <Eye size={14} />
                        </button>
                        <button className="cms-action-btn red" title="Delete" onClick={() => setDeleteTarget(e)}>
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

        {/* Pagination */}
        {pages > 1 && (
          <div className="ct-pagination">
            <span className="ct-page-info">Page {page} of {pages} &middot; {total} total</span>
            <div className="ct-page-btns">
              <button className="ct-page-btn" disabled={page <= 1}    onClick={() => load(page - 1)}>
                <ChevronLeft size={14} /> Prev
              </button>
              <button className="ct-page-btn" disabled={page >= pages} onClick={() => load(page + 1)}>
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Detail panel */}
        {selected && (
          <div className="ct-panel">

            {/* Panel header */}
            <div className="ct-panel-hdr">
              <div className="ct-panel-hdr-info">
                <div className="ct-panel-avatar" style={{ background: 'linear-gradient(135deg,#7c3aed,#0a55c5)' }}>
                  {selected.name?.[0]?.toUpperCase() || '?'}
                </div>
                <div>
                  <p className="ct-panel-name">{selected.name}</p>
                  <a href={`mailto:${selected.email}`} className="ct-panel-email">{selected.email}</a>
                </div>
              </div>
              <button className="ct-panel-close" onClick={() => setSelected(null)} title="Close">
                <X size={16} />
              </button>
            </div>

            {/* Status selector */}
            <div className="ct-panel-actions">
              <select
                className="ct-status-sel"
                value={selected.status}
                disabled={actionLoading[selected.id]}
                onChange={e => changeStatus(selected.id, e.target.value)}
              >
                {Object.entries(STATUS_META).map(([v, m]) => (
                  <option key={v} value={v}>{m.label}</option>
                ))}
              </select>
            </div>

            <div className="ct-panel-body">

              {/* Applicant details */}
              <div className="ct-panel-section">
                <p className="ct-panel-section-title"><User size={12} /> Applicant Details</p>
                <div className="ct-info-grid">
                  <div className="ct-info-item">
                    <span className="ct-info-label">Phone</span>
                    <span className="ct-info-value">
                      {selected.phone
                        ? <a href={`tel:${selected.phone}`}>{selected.phone}</a>
                        : '—'}
                    </span>
                  </div>
                  <div className="ct-info-item">
                    <span className="ct-info-label">City</span>
                    <span className="ct-info-value">{selected.city || '—'}</span>
                  </div>
                  <div className="ct-info-item">
                    <span className="ct-info-label">Country</span>
                    <span className="ct-info-value">{selected.country || '—'}</span>
                  </div>
                  <div className="ct-info-item">
                    <span className="ct-info-label">Budget</span>
                    <span className="ct-info-value">{selected.investment_budget || '—'}</span>
                  </div>
                  <div className="ct-info-item">
                    <span className="ct-info-label">Submitted</span>
                    <span className="ct-info-value">{formatDateTime(selected.submitted_at)}</span>
                  </div>
                  {selected.assigned_name && (
                    <div className="ct-info-item">
                      <span className="ct-info-label">Assigned To</span>
                      <span className="ct-info-value">{selected.assigned_name}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Message */}
              {(selected.message || selected.business_background || selected.motivation) && (
                <div className="ct-panel-section">
                  <p className="ct-panel-section-title"><Mail size={12} /> Message</p>
                  {selected.message && (
                    <div className="ct-message-body" style={{ marginBottom: 10 }}>
                      {selected.message}
                    </div>
                  )}
                  {selected.business_background && (
                    <>
                      <p className="fr-admin-sub-label">Business Background</p>
                      <div className="ct-message-body" style={{ marginBottom: 10 }}>
                        {selected.business_background}
                      </div>
                    </>
                  )}
                  {selected.motivation && (
                    <>
                      <p className="fr-admin-sub-label">Motivation</p>
                      <div className="ct-message-body">{selected.motivation}</div>
                    </>
                  )}
                </div>
              )}

              {/* Internal notes */}
              <div className="ct-panel-section">
                <p className="ct-panel-section-title"><StickyNote size={12} /> Internal Notes</p>
                <textarea
                  className="ct-notes-textarea cms-textarea"
                  placeholder="Private notes visible only to admins…"
                  value={noteText}
                  onChange={e => { setNoteText(e.target.value); setNoteSaved(false); }}
                  rows={4}
                />
                <div className="ct-notes-footer">
                  {noteSaved && <span className="ct-saved-hint">✓ Saved</span>}
                  <button className="ct-save-notes-btn" onClick={saveNotes} disabled={savingNote}>
                    {savingNote ? 'Saving…' : 'Save Notes'}
                  </button>
                </div>
              </div>

              {/* Danger zone */}
              <div className="ct-panel-section ct-danger-zone">
                <button className="ct-delete-btn" onClick={() => setDeleteTarget(selected)}>
                  <Trash2 size={14} /> Delete This Enquiry
                </button>
              </div>

            </div>
          </div>
        )}
      </div>

      {/* Delete modal */}
      {deleteTarget && (
        <div className="cms-confirm-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="cms-confirm-modal" onClick={ev => ev.stopPropagation()}>
            <div className="cms-confirm-icon">🗑️</div>
            <h3>Delete Enquiry?</h3>
            <p>
              The franchise enquiry from <strong>{deleteTarget.name}</strong> ({deleteTarget.email})
              will be permanently deleted.
            </p>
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
