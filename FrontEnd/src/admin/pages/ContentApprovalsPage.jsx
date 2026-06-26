import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  CheckCircle, XCircle, Clock, Eye, Search, RefreshCw,
  Calendar, Newspaper, ChevronLeft, ChevronRight, X,
  AlertCircle, User, Filter, SendHorizontal,
} from 'lucide-react';
import adminApi from '../utils/adminApi';

const MODULE_ICONS = { events: Calendar, news: Newspaper };

const STATUS_STYLE = {
  pending:            { label: 'Pending Review', bg: '#fef3c7', color: '#92400e', dot: '#f59e0b' },
  approved:           { label: 'Approved',       bg: '#d1fae5', color: '#065f46', dot: '#10b981' },
  rejected:           { label: 'Rejected',       bg: '#fee2e2', color: '#991b1b', dot: '#ef4444' },
  changes_requested:  { label: 'Changes Needed', bg: '#ede9fe', color: '#5b21b6', dot: '#8b5cf6' },
};

const TABS = [
  ['all', 'All'], ['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'],
];

function StatusBadge({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.pending;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20, fontSize: 11.5, fontWeight: 700,
      background: s.bg, color: s.color,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot }} />
      {s.label}
    </span>
  );
}

function ModuleBadge({ module: mod }) {
  const Icon = MODULE_ICONS[mod] || Calendar;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20, fontSize: 11.5, fontWeight: 600,
      background: '#eff6ff', color: '#1e40af',
    }}>
      <Icon size={11} />
      {mod === 'news' ? 'News & Blog' : mod.charAt(0).toUpperCase() + mod.slice(1)}
    </span>
  );
}

function fmt(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function ContentApprovalsPage() {
  const [subs,       setSubs]       = useState([]);
  const [counts,     setCounts]     = useState({});
  const [total,      setTotal]      = useState(0);
  const [pages,      setPages]      = useState(1);
  const [page,       setPage]       = useState(1);
  const [filter,     setFilter]     = useState('pending');
  const [modFilter,  setModFilter]  = useState('all');
  const [search,     setSearch]     = useState('');
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');

  const [selected,   setSelected]   = useState(null);
  const [detail,     setDetail]     = useState(null);
  const [detLoading, setDetLoading] = useState(false);
  const [panelMsg,   setPanelMsg]   = useState('');
  const [panelErr,   setPanelErr]   = useState('');
  const [rejReason,  setRejReason]  = useState('');
  const [showReject, setShowReject] = useState(false);
  const [acting,     setActing]     = useState(false);

  const searchTimer = useRef(null);

  const load = useCallback(async (p = page, f = filter, m = modFilter, s = search) => {
    setLoading(true); setError('');
    try {
      const res = await adminApi.get('/approvals', {
        params: { page: p, limit: 20, status: f, module: m, search: s },
      });
      setSubs(res.data || []);
      setTotal(res.total || 0);
      setPages(res.pages || 1);
      setCounts(res.counts || {});
    } catch { setError('Failed to load submissions.'); }
    finally { setLoading(false); }
  }, [page, filter, modFilter, search]);

  useEffect(() => { load(page, filter, modFilter, search); }, [page, filter, modFilter]); // eslint-disable-line

  const handleSearch = (v) => {
    setSearch(v);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setPage(1); load(1, filter, modFilter, v); }, 400);
  };

  const openDetail = async (sub) => {
    setSelected(sub); setDetail(null);
    setPanelMsg(''); setPanelErr(''); setShowReject(false); setRejReason('');
    setDetLoading(true);
    try {
      const res = await adminApi.get(`/approvals/${sub.id}`);
      setDetail(res.data);
    } catch { setPanelErr('Failed to load details.'); }
    finally { setDetLoading(false); }
  };

  const doApprove = async () => {
    setActing(true); setPanelMsg(''); setPanelErr('');
    try {
      const res = await adminApi.post(`/approvals/${selected.id}/approve`);
      setPanelMsg(res.message || 'Approved and published.');
      setDetail(d => d ? { ...d, status: 'approved' } : d);
      setSelected(s => s ? { ...s, status: 'approved' } : s);
      load(page, filter, modFilter, search);
    } catch (e) { setPanelErr(e?.message || 'Failed to approve.'); }
    finally { setActing(false); }
  };

  const doReject = async () => {
    setActing(true); setPanelMsg(''); setPanelErr('');
    try {
      await adminApi.post(`/approvals/${selected.id}/reject`, { reason: rejReason });
      setPanelMsg('Submission rejected.');
      setDetail(d => d ? { ...d, status: 'rejected', rejection_reason: rejReason } : d);
      setSelected(s => s ? { ...s, status: 'rejected' } : s);
      setShowReject(false);
      load(page, filter, modFilter, search);
    } catch (e) { setPanelErr(e?.message || 'Failed to reject.'); }
    finally { setActing(false); }
  };

  const hasPanel = !!selected;

  return (
    <div className={`cms-page ct-page${hasPanel ? ' has-panel' : ''}`}>

      {/* Header */}
      <div className="cms-page-hdr">
        <div>
          <h1 className="cms-page-title">Content Approvals</h1>
          <p className="cms-page-sub">Review and approve staff-submitted content before it goes live</p>
        </div>
        {counts.pending > 0 && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: '#fef3c7', border: '1px solid #fcd34d',
            borderRadius: 10, padding: '8px 16px',
          }}>
            <Clock size={16} style={{ color: '#92400e' }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: '#92400e' }}>
              {counts.pending} pending review
            </span>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="ct-stats">
        <div className="ct-mini-stat ct-mini-dark">
          <SendHorizontal size={18} />
          <div><span className="ct-mini-value">{counts.all || 0}</span><span className="ct-mini-label">Total</span></div>
        </div>
        <div className="ct-mini-stat ct-mini-pink">
          <Clock size={18} />
          <div><span className="ct-mini-value">{counts.pending || 0}</span><span className="ct-mini-label">Pending</span></div>
        </div>
        <div className="ct-mini-stat ct-mini-green">
          <CheckCircle size={18} />
          <div><span className="ct-mini-value">{counts.approved || 0}</span><span className="ct-mini-label">Approved</span></div>
        </div>
        <div className="ct-mini-stat ct-mini-orange">
          <XCircle size={18} />
          <div><span className="ct-mini-value">{counts.rejected || 0}</span><span className="ct-mini-label">Rejected</span></div>
        </div>
      </div>

      {error && <div className="cms-alert-error">{error}</div>}

      {/* Filters */}
      <div className="cms-filters-bar ct-filters">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Status tabs */}
          <div className="cms-status-tabs">
            {TABS.map(([val, lbl]) => (
              <button key={val} className={`cms-status-tab${filter === val ? ' active' : ''}`}
                onClick={() => { setFilter(val); setPage(1); load(1, val, modFilter, search); }}>
                {lbl}
                <span className="cms-tab-count">{counts[val] ?? ''}</span>
              </button>
            ))}
          </div>
          {/* Module filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '6px 10px' }}>
            <Filter size={13} style={{ color: '#64748b' }} />
            <select value={modFilter} onChange={e => { setModFilter(e.target.value); setPage(1); load(1, filter, e.target.value, search); }}
              style={{ border: 'none', background: 'transparent', fontSize: 13, color: '#374151', cursor: 'pointer', outline: 'none' }}>
              <option value="all">All Modules</option>
              <option value="events">Events</option>
              <option value="news">News & Blog</option>
            </select>
          </div>
        </div>
        <div className="ct-filters-right">
          <div className="cms-search-wrap">
            <Search size={15} />
            <input className="cms-search" placeholder="Search by title…" value={search} onChange={e => handleSearch(e.target.value)} />
          </div>
          <button className="cms-refresh-btn" onClick={() => load(page, filter, modFilter, search)} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
          </button>
        </div>
      </div>

      {/* Table + Panel */}
      <div className="ct-main">
        <div className="cms-table-wrap">
          {loading && <div className="cms-loading"><div className="admin-boot-spinner" /></div>}
          {!loading && (
            <table className="cms-table">
              <thead>
                <tr>
                  <th>Content</th>
                  <th>Module</th>
                  <th>Submitted By</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {subs.length === 0 && (
                  <tr><td colSpan={6}>
                    <div className="cms-empty">
                      <CheckCircle size={32} style={{ color: '#10b981' }} />
                      <p>{filter === 'pending' ? 'No pending submissions — all caught up!' : 'No submissions found.'}</p>
                    </div>
                  </td></tr>
                )}
                {subs.map(s => (
                  <tr key={s.id} style={{ cursor: 'pointer' }} onClick={() => openDetail(s)}>
                    <td>
                      <div>
                        <strong style={{ fontSize: 13 }}>{s.content_title}</strong>
                        {s.rejection_reason && (
                          <span style={{ display: 'block', fontSize: 11, color: '#dc2626', marginTop: 2 }}>
                            Rejected: {s.rejection_reason.slice(0, 60)}{s.rejection_reason.length > 60 ? '…' : ''}
                          </span>
                        )}
                      </div>
                    </td>
                    <td><ModuleBadge module={s.module} /></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="ct-panel-avatar" style={{ width: 28, height: 28, fontSize: 11 }}>
                          {(s.sub_first || 'S')[0].toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{s.sub_first} {s.sub_last}</div>
                          <div style={{ fontSize: 11, color: '#6b7280' }}>{s.sub_email}</div>
                        </div>
                      </div>
                    </td>
                    <td><StatusBadge status={s.status} /></td>
                    <td><span className="cms-date-cell">{fmt(s.submitted_at)}</span></td>
                    <td onClick={e => e.stopPropagation()}>
                      <div className="cms-row-actions">
                        <button className="cms-action-btn" title="Review" onClick={() => openDetail(s)}><Eye size={14} /></button>
                        {s.status === 'pending' && (
                          <>
                            <button className="cms-action-btn green" title="Approve" onClick={() => { openDetail(s); }}>
                              <CheckCircle size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {pages > 1 && (
          <div className="ct-pagination">
            <span className="ct-page-info">Page {page} of {pages} · {total} total</span>
            <div className="ct-page-btns">
              <button className="ct-page-btn" disabled={page <= 1}    onClick={() => { setPage(p => p-1); load(page-1, filter, modFilter, search); }}><ChevronLeft  size={14}/></button>
              <button className="ct-page-btn" disabled={page >= pages} onClick={() => { setPage(p => p+1); load(page+1, filter, modFilter, search); }}><ChevronRight size={14}/></button>
            </div>
          </div>
        )}

        {/* Side panel */}
        {selected && (
          <div className="ct-panel">
            <div className="ct-panel-hdr">
              <div className="ct-panel-hdr-info">
                <div className="ct-panel-avatar">{(selected.sub_first || 'S')[0].toUpperCase()}</div>
                <div style={{ minWidth: 0 }}>
                  <p className="ct-panel-name" style={{ fontSize: 13 }}>{selected.content_title}</p>
                  <span style={{ fontSize: 11, color: '#6b7280' }}>
                    by {selected.sub_first} {selected.sub_last}
                  </span>
                </div>
              </div>
              <button className="ct-panel-close" onClick={() => { setSelected(null); setDetail(null); }}><X size={16} /></button>
            </div>

            {detLoading && <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}><div className="admin-boot-spinner" /></div>}

            {!detLoading && (
              <div className="ct-panel-body">
                {panelMsg && (
                  <div style={{ margin: '12px 16px 0', padding: '10px 14px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CheckCircle size={15} />{panelMsg}
                  </div>
                )}
                {panelErr && (
                  <div style={{ margin: '12px 16px 0', padding: '10px 14px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13 }}>
                    {panelErr}
                  </div>
                )}

                {/* Status + actions */}
                <div className="ct-panel-section">
                  <p className="ct-panel-section-title">Review Decision</p>
                  <div style={{ marginBottom: 12 }}><StatusBadge status={detail?.status || selected.status} /></div>

                  {(detail?.status || selected.status) === 'pending' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <button
                        onClick={doApprove} disabled={acting}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 12, width: '100%',
                          padding: '10px 14px', borderRadius: 8, border: '1.5px solid #bbf7d0',
                          background: '#f0fdf4', color: '#15803d', cursor: acting ? 'not-allowed' : 'pointer',
                          fontWeight: 700, fontSize: 13, opacity: acting ? 0.6 : 1,
                        }}
                      >
                        <span style={{ width: 32, height: 32, borderRadius: 8, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <CheckCircle size={15} />
                        </span>
                        <div>
                          <div>Approve & Publish</div>
                          <div style={{ fontSize: 11, opacity: 0.7 }}>Content goes live immediately</div>
                        </div>
                      </button>

                      <button
                        onClick={() => setShowReject(v => !v)} disabled={acting}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 12, width: '100%',
                          padding: '10px 14px', borderRadius: 8, border: '1.5px solid #fecaca',
                          background: '#fef2f2', color: '#b91c1c', cursor: acting ? 'not-allowed' : 'pointer',
                          fontWeight: 700, fontSize: 13, opacity: acting ? 0.6 : 1,
                        }}
                      >
                        <span style={{ width: 32, height: 32, borderRadius: 8, background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <XCircle size={15} />
                        </span>
                        <div>
                          <div>Reject Submission</div>
                          <div style={{ fontSize: 11, opacity: 0.7 }}>Staff will be notified with your reason</div>
                        </div>
                      </button>

                      {showReject && (
                        <div style={{ marginTop: 4, padding: 12, borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca' }}>
                          <p style={{ fontSize: 12, fontWeight: 600, color: '#991b1b', marginBottom: 6 }}>Rejection Reason</p>
                          <textarea
                            placeholder="Explain what needs to be changed…"
                            value={rejReason}
                            onChange={e => setRejReason(e.target.value)}
                            rows={3}
                            style={{ width: '100%', borderRadius: 6, border: '1px solid #fca5a5', padding: '8px 10px', fontSize: 13, resize: 'vertical', boxSizing: 'border-box', background: '#fff' }}
                          />
                          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                            <button onClick={doReject} disabled={acting}
                              style={{ flex: 1, background: '#dc2626', color: '#fff', border: 'none', padding: '8px 0', borderRadius: 6, cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                              {acting ? 'Rejecting…' : 'Confirm Reject'}
                            </button>
                            <button onClick={() => setShowReject(false)}
                              style={{ padding: '8px 14px', background: '#fff', border: '1px solid #d1d5db', borderRadius: 6, cursor: 'pointer', fontSize: 13 }}>
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {(detail?.status || selected.status) === 'rejected' && detail?.rejection_reason && (
                    <div style={{ padding: 12, borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', fontSize: 13, color: '#991b1b' }}>
                      <strong>Rejection reason:</strong> {detail.rejection_reason}
                    </div>
                  )}
                </div>

                {/* Submission info */}
                <div className="ct-panel-section">
                  <p className="ct-panel-section-title">Submission Details</p>
                  <div className="ct-info-grid">
                    <div className="ct-info-item">
                      <span className="ct-info-label"><User size={11} style={{ display: 'inline', marginRight: 4 }} />Staff</span>
                      <span className="ct-info-value">{selected.sub_first} {selected.sub_last}</span>
                    </div>
                    <div className="ct-info-item">
                      <span className="ct-info-label">Email</span>
                      <span className="ct-info-value" style={{ fontSize: 11 }}>{selected.sub_email}</span>
                    </div>
                    <div className="ct-info-item">
                      <span className="ct-info-label">Module</span>
                      <span className="ct-info-value"><ModuleBadge module={selected.module} /></span>
                    </div>
                    <div className="ct-info-item">
                      <span className="ct-info-label">Submitted</span>
                      <span className="ct-info-value">{fmt(selected.submitted_at)}</span>
                    </div>
                    {detail?.reviewed_at && (
                      <div className="ct-info-item">
                        <span className="ct-info-label">Reviewed</span>
                        <span className="ct-info-value">{fmt(detail.reviewed_at)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Content preview */}
                {detail?.content && (
                  <div className="ct-panel-section">
                    <p className="ct-panel-section-title">Content Preview</p>
                    <div style={{ background: '#f8fafc', borderRadius: 8, padding: 12, border: '1px solid #e2e8f0' }}>
                      <h4 style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
                        {detail.content.title}
                      </h4>
                      {detail.content.excerpt && (
                        <p style={{ margin: '0 0 8px', fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>
                          {detail.content.excerpt}
                        </p>
                      )}
                      {detail.content.event_date && (
                        <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Calendar size={12} />
                          {new Date(detail.content.event_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                          {detail.content.venue_name && ` · ${detail.content.venue_name}`}
                        </div>
                      )}
                      {detail.content.category && (
                        <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                          Category: {detail.content.category}
                        </div>
                      )}
                      {detail.content.banner_url && (
                        <img src={`http://localhost:5000${detail.content.banner_url}`} alt="Banner"
                          style={{ marginTop: 10, width: '100%', borderRadius: 6, maxHeight: 120, objectFit: 'cover' }} />
                      )}
                      {detail.content.featured_image_url && (
                        <img src={`http://localhost:5000${detail.content.featured_image_url}`} alt="Featured"
                          style={{ marginTop: 10, width: '100%', borderRadius: 6, maxHeight: 120, objectFit: 'cover' }} />
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
