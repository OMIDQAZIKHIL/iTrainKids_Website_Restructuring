import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail, Search, RefreshCw, Trash2, Eye, Send,
  X, ChevronLeft, ChevronRight, Phone, BookOpen,
  Clock, CheckCircle, AlertCircle, Ban, MessageSquare,
  StickyNote, User, Calendar, Globe,
} from 'lucide-react';
import { usePortalApi } from '../../shared/context/PortalApiContext';

/* ── Status config ───────────────────────────────────────────── */
const STATUS_META = {
  new:       { label: 'New',         color: '#ff0062', bg: 'rgba(255,0,98,0.1)',     icon: AlertCircle  },
  read:      { label: 'In Progress', color: '#0a55c5', bg: 'rgba(10,85,197,0.1)',    icon: Eye          },
  responded: { label: 'Resolved',    color: '#01956a', bg: 'rgba(1,149,106,0.1)',    icon: CheckCircle  },
  converted: { label: 'Closed',      color: '#3b1c63', bg: 'rgba(59,28,99,0.1)',     icon: CheckCircle  },
  spam:      { label: 'Spam',        color: '#ea580c', bg: 'rgba(234,88,12,0.1)',    icon: Ban          },
};

const SOURCE_LABELS = {
  contact_page: 'Contact Page',
  course_page:  'Course Page',
  home:         'Home',
  event:        'Event',
  franchise:    'Franchise',
  other:        'Other',
};

function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.read;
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

/* ── Mini stat card ──────────────────────────────────────────── */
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

/* ═══════════════════════════════════════════════════════════════ */
export default function ContactsPage() {
  const api = usePortalApi();
  /* ── List state ──────────────────────────────────────────── */
  const [contacts,  setContacts]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [counts,    setCounts]    = useState({});
  const [total,     setTotal]     = useState(0);
  const [pages,     setPages]     = useState(1);
  const [page,      setPage]      = useState(1);

  /* ── Filters ─────────────────────────────────────────────── */
  const [filter,   setFilter]   = useState('all');
  const [search,   setSearch]   = useState('');
  const [source,   setSource]   = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo,   setDateTo]   = useState('');

  /* ── Panel state ─────────────────────────────────────────── */
  const [selected,     setSelected]     = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState({});

  /* ── Reply state ─────────────────────────────────────────── */
  const [showReply,    setShowReply]    = useState(false);
  const [replyText,    setReplyText]    = useState('');
  const [replySubject, setReplySubject] = useState('');
  const [replying,     setReplying]     = useState(false);
  const [replySuccess, setReplySuccess] = useState(false);

  /* ── Notes state ─────────────────────────────────────────── */
  const [noteText,   setNoteText]   = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved,  setNoteSaved]  = useState(false);

  /* ── Load contacts ───────────────────────────────────────── */
  const load = useCallback(async (pg = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: pg, limit: 20 };
      if (filter !== 'all') params.status  = filter;
      if (search)           params.search  = search;
      if (source !== 'all') params.source  = source;
      if (dateFrom)         params.dateFrom = dateFrom;
      if (dateTo)           params.dateTo   = dateTo;

      const res = await api.get('/contacts', { params });
      setContacts(res.data || []);
      setTotal(res.total || 0);
      setPages(res.pages || 1);
      setCounts(res.counts || {});
      setPage(pg);
    } catch {
      setError('Failed to load contacts.');
    } finally {
      setLoading(false);
    }
  }, [filter, search, source, dateFrom, dateTo]);

  useEffect(() => { load(1); }, [load]);

  /* ── Filter change helpers (always reset to page 1) ─────── */
  const handleFilterChange = (f) => { setFilter(f);    };
  const handleSearch       = (v) => { setSearch(v);    };
  const handleSource       = (v) => { setSource(v);    };
  const handleDateFrom     = (v) => { setDateFrom(v);  };
  const handleDateTo       = (v) => { setDateTo(v);    };

  /* ── Open contact in side panel ──────────────────────────── */
  const openContact = async (contact) => {
    setSelected({ ...contact });
    setNoteText(contact.internal_notes || '');
    setShowReply(false);
    setReplyText('');
    setReplySubject(`Re: Your Enquiry to iTrainKids`);
    setReplySuccess(false);
    setNoteSaved(false);

    // Fetch full record — auto-marks 'new' → 'read' server-side
    try {
      const res = await api.get(`/contacts/${contact.id}`);
      setSelected(res.data);
      setNoteText(res.data.internal_notes || '');
      if (contact.status !== res.data.status) {
        setContacts(prev => prev.map(c => c.id === contact.id ? { ...c, status: res.data.status } : c));
        setCounts(prev => ({
          ...prev,
          new:  Math.max(0, (prev.new || 0) - 1),
          read: (prev.read || 0) + 1,
        }));
      }
    } catch { /* use list data */ }
  };

  /* ── Change status ───────────────────────────────────────── */
  const changeStatus = async (contactId, newStatus) => {
    setActionLoading(p => ({ ...p, [contactId]: true }));
    try {
      const res = await api.patch(`/contacts/${contactId}/status`, { status: newStatus });
      const updated = res.data;
      setContacts(prev => prev.map(c => c.id === contactId ? { ...c, status: updated.status } : c));
      if (selected?.id === contactId) setSelected(updated);
    } catch {
      setError('Failed to update status.');
    } finally {
      setActionLoading(p => ({ ...p, [contactId]: false }));
    }
  };

  /* ── Send reply ──────────────────────────────────────────── */
  const sendReply = async () => {
    if (!replyText.trim() || !selected) return;
    setReplying(true);
    try {
      const res = await api.post(`/contacts/${selected.id}/reply`, {
        replyMessage: replyText,
        subject:      replySubject,
      });
      const updated = res.data;
      setSelected(updated);
      setNoteText(updated.internal_notes || '');
      setContacts(prev => prev.map(c => c.id === selected.id ? { ...c, status: 'responded' } : c));
      setReplySuccess(true);
      setShowReply(false);
      setReplyText('');
    } catch {
      setError('Failed to send reply.');
    } finally {
      setReplying(false);
    }
  };

  /* ── Save notes ──────────────────────────────────────────── */
  const saveNotes = async () => {
    if (!selected) return;
    setSavingNote(true);
    try {
      const res = await api.put(`/contacts/${selected.id}/notes`, { notes: noteText });
      setSelected(res.data);
      setContacts(prev => prev.map(c => c.id === selected.id
        ? { ...c, internal_notes: res.data.internal_notes } : c));
      setNoteSaved(true);
      setTimeout(() => setNoteSaved(false), 2500);
    } catch {
      setError('Failed to save notes.');
    } finally {
      setSavingNote(false);
    }
  };

  /* ── Delete ──────────────────────────────────────────────── */
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/contacts/${deleteTarget.id}`);
      setContacts(prev => prev.filter(c => c.id !== deleteTarget.id));
      setTotal(t => Math.max(0, t - 1));
      if (selected?.id === deleteTarget.id) setSelected(null);
    } catch {
      setError('Failed to delete contact.');
    } finally {
      setDeleteTarget(null);
    }
  };

  /* ── Derived ─────────────────────────────────────────────── */
  const hasPanel = !!selected;

  return (
    <div className={`cms-page ct-page${hasPanel ? ' has-panel' : ''}`}>

      {/* ── Page header ──────────────────────────────────── */}
      <div className="cms-page-hdr">
        <div>
          <h2 className="cms-page-title">Contacts</h2>
          <p className="cms-page-sub">All contact form submissions from the website</p>
        </div>
        {(counts.new || 0) > 0 && (
          <div className="ct-new-badge">
            <AlertCircle size={14} />
            {counts.new} new unread
          </div>
        )}
      </div>

      {/* ── Mini stats ───────────────────────────────────── */}
      <div className="ct-stats">
        <MiniStat icon={Mail}         label="Total"       value={counts.all}       color="dark" />
        <MiniStat icon={AlertCircle}  label="New"         value={counts.new}       color="pink" />
        <MiniStat icon={Eye}          label="In Progress" value={counts.read}       color="blue" />
        <MiniStat icon={CheckCircle}  label="Resolved"    value={counts.responded} color="green" />
        <MiniStat icon={Ban}          label="Spam"        value={counts.spam}      color="orange" />
      </div>

      {error && <div className="cms-alert-error">{error}</div>}

      {/* ── Filters ──────────────────────────────────────── */}
      <div className="cms-filters-bar ct-filters">
        {/* Status tabs */}
        <div className="cms-status-tabs">
          {[
            ['all',       'All'],
            ['new',       'New'],
            ['read',      'In Progress'],
            ['responded', 'Resolved'],
            ['converted', 'Closed'],
            ['spam',      'Spam'],
          ].map(([val, lbl]) => (
            <button
              key={val}
              className={`cms-status-tab${filter === val ? ' active' : ''}`}
              onClick={() => handleFilterChange(val)}
            >
              {lbl}
              <span className="cms-tab-count">{counts[val] ?? ''}</span>
            </button>
          ))}
        </div>

        {/* Right-side filters */}
        <div className="ct-filters-right">
          <div className="cms-search-wrap">
            <Search size={14} className="cms-search-icon" />
            <input
              className="cms-search"
              placeholder="Search name, email, message…"
              value={search}
              onChange={e => handleSearch(e.target.value)}
            />
          </div>

          <input
            type="date"
            className="ct-date-input"
            title="From date"
            value={dateFrom}
            onChange={e => handleDateFrom(e.target.value)}
          />
          <input
            type="date"
            className="ct-date-input"
            title="To date"
            value={dateTo}
            onChange={e => handleDateTo(e.target.value)}
          />

          <select
            className="cms-sel-sm ct-source-sel"
            value={source}
            onChange={e => handleSource(e.target.value)}
          >
            <option value="all">All Sources</option>
            {Object.entries(SOURCE_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>

          <button className="cms-refresh-btn" onClick={() => load(page)} title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* ── Main content area (table + optional panel) ───── */}
      <div className="ct-main">

        {/* Table */}
        <div className="cms-table-wrap">
          {loading ? (
            <div className="cms-loading">
              <div className="admin-boot-spinner" />
              <p>Loading contacts…</p>
            </div>
          ) : contacts.length === 0 ? (
            <div className="cms-empty">
              <Mail size={44} style={{ opacity: 0.2 }} />
              <p>No contacts found{filter !== 'all' ? ' for this filter' : ''}.</p>
            </div>
          ) : (
            <table className="cms-table">
              <thead>
                <tr>
                  <th>Submitter</th>
                  <th>Course / Subject</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map(c => (
                  <tr
                    key={c.id}
                    className={`ct-row${selected?.id === c.id ? ' ct-row-active' : ''}${c.status === 'new' ? ' ct-row-new' : ''}`}
                    onClick={() => openContact(c)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <div className="ct-submitter">
                        <div className="ct-avatar">
                          {c.name?.[0]?.toUpperCase() || '?'}
                        </div>
                        <div>
                          <p className="ct-name">
                            {c.name}
                            {c.status === 'new' && <span className="ct-unread-dot" />}
                          </p>
                          <p className="ct-email">{c.email}</p>
                          {c.phone && <p className="ct-phone">{c.phone}</p>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <p className="ct-course">{c.course_interest || <span style={{ color: 'var(--text-3)' }}>—</span>}</p>
                    </td>
                    <td>
                      <span className="ct-source-pill">
                        {SOURCE_LABELS[c.source_page] || c.source_page}
                      </span>
                    </td>
                    <td><StatusBadge status={c.status} /></td>
                    <td>
                      <div className="cms-date-cell">
                        <Calendar size={13} />
                        <span>{formatDate(c.submitted_at)}</span>
                      </div>
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <div className="cms-row-actions">
                        <button
                          className="cms-action-btn"
                          title="View details"
                          onClick={() => openContact(c)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          className="cms-action-btn red"
                          title="Delete"
                          onClick={() => setDeleteTarget(c)}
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

        {/* ── Pagination ────────────────────────────────── */}
        {pages > 1 && (
          <div className="ct-pagination">
            <span className="ct-page-info">
              Page {page} of {pages} &middot; {total} total
            </span>
            <div className="ct-page-btns">
              <button
                className="ct-page-btn"
                disabled={page <= 1}
                onClick={() => load(page - 1)}
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <button
                className="ct-page-btn"
                disabled={page >= pages}
                onClick={() => load(page + 1)}
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}

        {/* ── Detail panel ─────────────────────────────── */}
        {selected && (
          <div className="ct-panel">

            {/* Panel header */}
            <div className="ct-panel-hdr">
              <div className="ct-panel-hdr-info">
                <div className="ct-panel-avatar">
                  {selected.name?.[0]?.toUpperCase() || '?'}
                </div>
                <div>
                  <p className="ct-panel-name">{selected.name}</p>
                  <a href={`mailto:${selected.email}`} className="ct-panel-email">
                    {selected.email}
                  </a>
                </div>
              </div>
              <button className="ct-panel-close" onClick={() => setSelected(null)} title="Close panel">
                <X size={16} />
              </button>
            </div>

            {/* Status + quick actions */}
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

              <button
                className="ct-action-chip reply"
                onClick={() => { setShowReply(v => !v); setReplySuccess(false); }}
                title="Reply to this contact"
              >
                <Send size={13} /> Reply
              </button>

              <button
                className="ct-action-chip spam"
                onClick={() => changeStatus(selected.id, selected.status === 'spam' ? 'new' : 'spam')}
                title={selected.status === 'spam' ? 'Unmark spam' : 'Mark as spam'}
              >
                <Ban size={13} /> {selected.status === 'spam' ? 'Unspam' : 'Spam'}
              </button>
            </div>

            {/* Reply composer */}
            {showReply && (
              <div className="ct-reply-box">
                <p className="ct-panel-section-title"><Send size={12} /> Compose Reply</p>
                <input
                  className="ct-reply-subject cms-input"
                  placeholder="Subject"
                  value={replySubject}
                  onChange={e => setReplySubject(e.target.value)}
                />
                <textarea
                  className="ct-reply-textarea cms-textarea"
                  placeholder={`Write your reply to ${selected.name}…`}
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  rows={5}
                />
                <div className="ct-reply-footer">
                  <button className="ct-cancel-btn" onClick={() => setShowReply(false)}>
                    Cancel
                  </button>
                  <button
                    className="ct-send-btn"
                    onClick={sendReply}
                    disabled={replying || !replyText.trim()}
                  >
                    {replying ? 'Sending…' : <><Send size={13} /> Send Reply</>}
                  </button>
                </div>
              </div>
            )}

            {replySuccess && (
              <div className="cms-alert-success" style={{ margin: '0 16px' }}>
                ✅ Reply sent and status set to Resolved.
              </div>
            )}

            <div className="ct-panel-body">

              {/* Contact info */}
              <div className="ct-panel-section">
                <p className="ct-panel-section-title"><User size={12} /> Contact Details</p>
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
                    <span className="ct-info-label">Course Interest</span>
                    <span className="ct-info-value">{selected.course_interest || '—'}</span>
                  </div>
                  <div className="ct-info-item">
                    <span className="ct-info-label">Source</span>
                    <span className="ct-info-value">
                      {SOURCE_LABELS[selected.source_page] || selected.source_page}
                    </span>
                  </div>
                  <div className="ct-info-item">
                    <span className="ct-info-label">Submitted</span>
                    <span className="ct-info-value">{formatDateTime(selected.submitted_at)}</span>
                  </div>
                  {selected.responded_at && (
                    <div className="ct-info-item">
                      <span className="ct-info-label">Responded</span>
                      <span className="ct-info-value">{formatDateTime(selected.responded_at)}</span>
                    </div>
                  )}
                  {selected.assigned_name && (
                    <div className="ct-info-item">
                      <span className="ct-info-label">Assigned To</span>
                      <span className="ct-info-value">{selected.assigned_name}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Message */}
              <div className="ct-panel-section">
                <p className="ct-panel-section-title"><MessageSquare size={12} /> Message</p>
                <div className="ct-message-body">
                  {selected.message}
                </div>
              </div>

              {/* Internal notes */}
              <div className="ct-panel-section">
                <p className="ct-panel-section-title"><StickyNote size={12} /> Internal Notes</p>
                <textarea
                  className="ct-notes-textarea cms-textarea"
                  placeholder="Add private notes visible only to admins…"
                  value={noteText}
                  onChange={e => { setNoteText(e.target.value); setNoteSaved(false); }}
                  rows={4}
                />
                <div className="ct-notes-footer">
                  {noteSaved && <span className="ct-saved-hint">✓ Saved</span>}
                  <button
                    className="ct-save-notes-btn"
                    onClick={saveNotes}
                    disabled={savingNote}
                  >
                    {savingNote ? 'Saving…' : 'Save Notes'}
                  </button>
                </div>
              </div>

              {/* Danger zone */}
              <div className="ct-panel-section ct-danger-zone">
                <button
                  className="ct-delete-btn"
                  onClick={() => setDeleteTarget(selected)}
                >
                  <Trash2 size={14} /> Delete This Contact
                </button>
              </div>

            </div>
          </div>
        )}
      </div>

      {/* ── Delete confirmation modal ─────────────────────── */}
      {deleteTarget && (
        <div className="cms-confirm-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="cms-confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="cms-confirm-icon">🗑️</div>
            <h3>Delete Contact?</h3>
            <p>
              The submission from <strong>{deleteTarget.name}</strong> ({deleteTarget.email})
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
