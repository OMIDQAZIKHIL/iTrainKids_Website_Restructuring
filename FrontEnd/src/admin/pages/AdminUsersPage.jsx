import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Users, Clock, CheckCircle, AlertCircle, Search, RefreshCw,
  ShieldCheck, ShieldOff, UserCheck, UserX, UserMinus, Key,
  ChevronLeft, ChevronRight, Eye, EyeOff, X, Trash2, Lock,
  Mail, Phone, Calendar, User, Globe, MapPin,
} from 'lucide-react';
import adminApi from '../utils/adminApi';

/* ── Constants ───────────────────────────────────────────────── */
const STATUS_TABS = [
  ['all',         'All'],
  ['pending',     'Pending'],
  ['approved',    'Approved'],
  ['rejected',    'Rejected'],
  ['suspended',   'Suspended'],
  ['deactivated', 'Deactivated'],
];

const STATUS_STYLE = {
  pending:     { bg: '#fef3c7', color: '#92400e', dot: '#f59e0b', label: 'Pending'     },
  approved:    { bg: '#d1fae5', color: '#065f46', dot: '#10b981', label: 'Approved'    },
  rejected:    { bg: '#fee2e2', color: '#991b1b', dot: '#ef4444', label: 'Rejected'    },
  suspended:   { bg: '#ffedd5', color: '#9a3412', dot: '#f97316', label: 'Suspended'   },
  deactivated: { bg: '#f3f4f6', color: '#374151', dot: '#9ca3af', label: 'Deactivated' },
};

const ALL_PERMISSIONS = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'contacts',  label: 'Contact Management' },
  { key: 'franchise', label: 'Franchise Management' },
  { key: 'careers',   label: 'Career Applications' },
  { key: 'events',    label: 'Events Management' },
  { key: 'news',      label: 'News & Blog' },
  { key: 'media',     label: 'Media Library' },
  { key: 'locations', label: 'Locations Management' },
  { key: 'reports',   label: 'Reports & Analytics' },
  { key: 'settings',  label: 'System Settings' },
];

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]).{8,}$/;
const EMPTY_FORM = { firstName: '', lastName: '', email: '', phone: '', password: '', permissions: [], notes: '' };

/* ── Sub-components ──────────────────────────────────────────── */
function MiniStat({ icon: Icon, label, value, color }) {
  return (
    <div className={`ct-mini-stat ct-mini-${color}`}>
      <Icon size={18} />
      <div>
        <span className="ct-mini-val">{value ?? 0}</span>
        <span className="ct-mini-label">{label}</span>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.deactivated;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '3px 10px', borderRadius: 20,
      fontSize: 12, fontWeight: 700,
      background: s.bg, color: s.color,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {s.label}
    </span>
  );
}

function ActionBtn({ icon: Icon, label, desc, onClick, disabled, variant = 'default' }) {
  const variants = {
    default:  { bg: '#f8fafc', border: '#e2e8f0', color: '#374151', hoverBg: '#f1f5f9' },
    green:    { bg: '#f0fdf4', border: '#bbf7d0', color: '#15803d', hoverBg: '#dcfce7' },
    orange:   { bg: '#fff7ed', border: '#fed7aa', color: '#c2410c', hoverBg: '#ffedd5' },
    red:      { bg: '#fef2f2', border: '#fecaca', color: '#b91c1c', hoverBg: '#fee2e2' },
    gray:     { bg: '#f9fafb', border: '#e5e7eb', color: '#4b5563', hoverBg: '#f3f4f6' },
  };
  const v = variants[variant] || variants.default;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'flex', alignItems: 'center', gap: 12, width: '100%',
        padding: '10px 14px', borderRadius: 8,
        border: `1px solid ${v.border}`,
        background: v.bg, color: v.color,
        cursor: disabled ? 'not-allowed' : 'pointer',
        textAlign: 'left', transition: 'background 0.15s',
        opacity: disabled ? 0.6 : 1,
      }}
      onMouseEnter={e => !disabled && (e.currentTarget.style.background = v.hoverBg)}
      onMouseLeave={e => !disabled && (e.currentTarget.style.background = v.bg)}
    >
      <span style={{
        width: 32, height: 32, borderRadius: 8,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: v.hoverBg, flexShrink: 0,
      }}>
        <Icon size={15} />
      </span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 13 }}>{label}</div>
        {desc && <div style={{ fontSize: 11, opacity: 0.7, marginTop: 1 }}>{desc}</div>}
      </div>
    </button>
  );
}

function fmtDate(d)     { if (!d) return '—'; return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
function fmtDateTime(d) { if (!d) return '—'; return new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }

/* ── Main Component ──────────────────────────────────────────── */
export default function AdminUsersPage() {
  const [admins,      setAdmins]      = useState([]);
  const [counts,      setCounts]      = useState({ all: 0 });
  const [total,       setTotal]       = useState(0);
  const [page,        setPage]        = useState(1);
  const [pages,       setPages]       = useState(1);
  const [filter,      setFilter]      = useState('all');
  const [search,      setSearch]      = useState('');
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [branchFilter,  setBranchFilter]  = useState('');
  const [countryList,   setCountryList]   = useState([]);
  const [branchList,    setBranchList]    = useState([]);

  const [selected,      setSelected]      = useState(null);
  const [selectedPerms, setSelectedPerms] = useState([]);
  const [panelLoading,  setPanelLoading]  = useState(false);
  const [panelError,    setPanelError]    = useState('');
  const [panelMsg,      setPanelMsg]      = useState('');
  const [statusAction,  setStatusAction]  = useState('');
  const [rejReason,     setRejReason]     = useState('');
  const [savingPerms,   setSavingPerms]   = useState(false);

  const [showCreate,  setShowCreate]  = useState(false);
  const [createForm,  setCreateForm]  = useState(EMPTY_FORM);
  const [createError, setCreateError] = useState('');
  const [creating,    setCreating]    = useState(false);
  const [showPass,    setShowPass]    = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting,     setDeleting]     = useState(false);
  const [resetTarget,  setResetTarget]  = useState(null);
  const [resetting,    setResetting]    = useState(false);

  const searchTimer = useRef(null);

  const load = useCallback(async (p = page, f = filter, s = search, c = countryFilter, b = branchFilter) => {
    setLoading(true); setError('');
    try {
      const params = { page: p, limit: 15, status: f, search: s };
      if (c) params.country = c;
      if (b) params.branch  = b;
      const res = await adminApi.get('/admin-users', { params });
      setAdmins(res.data || []);
      setTotal(res.total || 0);
      setPages(res.pages || 1);
      setCounts(res.counts || { all: 0 });
      if (res.countryList) setCountryList(res.countryList);
      if (res.branchList)  setBranchList(res.branchList);
    } catch (e) {
      setError(e?.message || 'Failed to load admin accounts.');
    } finally { setLoading(false); }
  }, [page, filter, search, countryFilter, branchFilter]);

  useEffect(() => { load(page, filter, search, countryFilter, branchFilter); }, [page, filter]); // eslint-disable-line

  const handleSearch = (v) => {
    setSearch(v);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setPage(1); load(1, filter, v, countryFilter, branchFilter); }, 400);
  };
  const handleFilter = (f) => { setFilter(f); setPage(1); load(1, f, search, countryFilter, branchFilter); };

  const handleCountryFilter = (c) => {
    setCountryFilter(c); setBranchFilter(''); setPage(1);
    load(1, filter, search, c, '');
  };
  const handleBranchFilter = (b) => {
    setBranchFilter(b); setPage(1);
    load(1, filter, search, countryFilter, b);
  };

  const openPanel = async (row) => {
    setSelected(row); setSelectedPerms([]);
    setPanelError(''); setPanelMsg(''); setStatusAction(''); setRejReason('');
    setPanelLoading(true);
    try {
      const res = await adminApi.get(`/admin-users/${row.id}`);
      setSelected(res.data);
      setSelectedPerms(res.data.permissions || []);
    } catch { setPanelError('Failed to load admin details.'); }
    finally { setPanelLoading(false); }
  };
  const closePanel = () => { setSelected(null); setPanelError(''); setPanelMsg(''); setStatusAction(''); };

  const applyStatus = async (newStatus, reason) => {
    setPanelLoading(true); setPanelMsg(''); setPanelError('');
    try {
      const res = await adminApi.patch(`/admin-users/${selected.id}/status`, { status: newStatus, reason });
      setSelected({ ...res.data, permissions: selectedPerms });
      setStatusAction(''); setRejReason('');
      setPanelMsg(`Account status changed to ${newStatus}.`);
      load(page, filter, search);
    } catch (e) { setPanelError(e?.message || 'Failed to update status.'); }
    finally { setPanelLoading(false); }
  };

  const togglePerm = (key) =>
    setSelectedPerms(prev => prev.includes(key) ? prev.filter(p => p !== key) : [...prev, key]);

  const savePermissions = async () => {
    setSavingPerms(true); setPanelMsg(''); setPanelError('');
    try {
      await adminApi.put(`/admin-users/${selected.id}/permissions`, { permissions: selectedPerms });
      setPanelMsg('Permissions saved successfully.');
    } catch (e) { setPanelError(e?.message || 'Failed to save permissions.'); }
    finally { setSavingPerms(false); }
  };

  const doResetPassword = async () => {
    setResetting(true);
    try {
      await adminApi.post(`/admin-users/${resetTarget.id}/reset-password`);
      setResetTarget(null);
      setPanelMsg(`Password reset email sent to ${resetTarget.email}.`);
    } catch (e) { setPanelError(e?.message || 'Failed to send password reset.'); }
    finally { setResetting(false); }
  };

  const doDelete = async () => {
    setDeleting(true);
    try {
      await adminApi.delete(`/admin-users/${deleteTarget.id}`);
      setDeleteTarget(null); closePanel(); load(page, filter, search);
    } catch (e) { setPanelError(e?.message || 'Failed to delete admin account.'); }
    finally { setDeleting(false); }
  };

  const handleCreate = async (e) => {
    e.preventDefault(); setCreateError('');
    if (!PASSWORD_REGEX.test(createForm.password)) {
      setCreateError('Password must be 8+ chars with uppercase, lowercase, number, and special character.');
      return;
    }
    setCreating(true);
    try {
      await adminApi.post('/admin-users', createForm);
      setShowCreate(false); setCreateForm(EMPTY_FORM);
      load(1, 'pending', ''); setFilter('pending'); setPage(1);
    } catch (e) { setCreateError(e?.message || 'Failed to create admin account.'); }
    finally { setCreating(false); }
  };

  const renderStatusActions = () => {
    if (!selected) return null;
    const s = selected.approval_status;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {(s === 'pending' || s === 'rejected') && (
          <ActionBtn icon={UserCheck} label="Approve Account" desc="Grant login access to the staff portal"
            variant="green" onClick={() => applyStatus('approved')} disabled={panelLoading} />
        )}
        {s === 'pending' && (
          <ActionBtn icon={UserX} label="Reject Application" desc="Deny access with optional reason"
            variant="red"
            onClick={() => setStatusAction(statusAction === 'reject' ? '' : 'reject')}
            disabled={panelLoading}
          />
        )}
        {s === 'approved' && (
          <ActionBtn icon={ShieldOff} label="Suspend Account" desc="Temporarily block login access"
            variant="orange" onClick={() => applyStatus('suspended')} disabled={panelLoading} />
        )}
        {(s === 'suspended' || s === 'deactivated') && (
          <ActionBtn icon={ShieldCheck} label="Reactivate Account" desc="Restore full login access"
            variant="green" onClick={() => applyStatus('approved')} disabled={panelLoading} />
        )}
        {(s === 'approved' || s === 'suspended') && (
          <ActionBtn icon={UserMinus} label="Deactivate Account" desc="Permanently revoke access"
            variant="gray" onClick={() => applyStatus('deactivated')} disabled={panelLoading} />
        )}

        {statusAction === 'reject' && (
          <div style={{
            marginTop: 4, padding: 12, borderRadius: 8,
            background: '#fef2f2', border: '1px solid #fecaca',
          }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: '#991b1b', marginBottom: 6 }}>
              Rejection Reason (optional)
            </p>
            <textarea
              placeholder="Explain why this application was rejected…"
              value={rejReason}
              onChange={e => setRejReason(e.target.value)}
              rows={3}
              style={{
                width: '100%', borderRadius: 6, border: '1px solid #fca5a5',
                padding: '8px 10px', fontSize: 13, resize: 'vertical',
                boxSizing: 'border-box', background: '#fff',
              }}
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button
                onClick={() => applyStatus('rejected', rejReason)}
                disabled={panelLoading}
                style={{
                  flex: 1, background: '#dc2626', color: '#fff', border: 'none',
                  padding: '8px 0', borderRadius: 6, cursor: 'pointer', fontWeight: 700, fontSize: 13,
                }}
              >Confirm Reject</button>
              <button
                onClick={() => setStatusAction('')}
                style={{
                  padding: '8px 14px', background: '#fff', color: '#374151',
                  border: '1px solid #d1d5db', borderRadius: 6, cursor: 'pointer', fontSize: 13,
                }}
              >Cancel</button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const hasPanel = !!selected;

  return (
    <div className={`cms-page ct-page${hasPanel ? ' has-panel' : ''}`}>

      {/* ── Page header ─────────────────────────────────────────── */}
      <div className="cms-page-hdr">
        <div>
          <h1 className="cms-page-title">Admin Users</h1>
          <p className="cms-page-sub">Manage admin accounts, permissions and access</p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setCreateForm(EMPTY_FORM); setCreateError(''); }}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: '#1e40af', color: '#fff', border: 'none',
            borderRadius: 8, padding: '9px 18px', cursor: 'pointer',
            fontWeight: 700, fontSize: 13, flexShrink: 0,
          }}
        >
          + New Admin
        </button>
      </div>

      {/* ── Stats ───────────────────────────────────────────────── */}
      <div className="ct-stats">
        <MiniStat icon={Users}       label="Total"     value={counts.all}       color="dark"   />
        <MiniStat icon={Clock}       label="Pending"   value={counts.pending}   color="pink"   />
        <MiniStat icon={CheckCircle} label="Approved"  value={counts.approved}  color="green"  />
        <MiniStat icon={AlertCircle} label="Suspended" value={counts.suspended} color="orange" />
      </div>

      {error && <div className="cms-alert-error">{error}</div>}

      {/* ── Filters ─────────────────────────────────────────────── */}
      <div className="cms-filters-bar ct-filters">
        <div className="cms-status-tabs" style={{ flexWrap: 'wrap' }}>
          {STATUS_TABS.map(([val, lbl]) => (
            <button
              key={val}
              className={`cms-status-tab${filter === val ? ' active' : ''}`}
              onClick={() => handleFilter(val)}
            >
              {lbl}
              <span className="cms-tab-count">{counts[val] ?? ''}</span>
            </button>
          ))}
        </div>
        <div className="ct-filters-right">
          {countryList.length > 0 && (
            <select
              value={countryFilter}
              onChange={e => handleCountryFilter(e.target.value)}
              style={{
                padding: '7px 10px', borderRadius: 7, border: '1px solid #e2e8f0',
                fontSize: 13, color: '#374151', background: '#fff', cursor: 'pointer',
              }}
            >
              <option value="">All Countries</option>
              {countryList.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
          {countryFilter && branchList.filter(b => b.country_id === parseInt(countryFilter)).length > 0 && (
            <select
              value={branchFilter}
              onChange={e => handleBranchFilter(e.target.value)}
              style={{
                padding: '7px 10px', borderRadius: 7, border: '1px solid #e2e8f0',
                fontSize: 13, color: '#374151', background: '#fff', cursor: 'pointer',
              }}
            >
              <option value="">All Branches</option>
              {branchList
                .filter(b => b.country_id === parseInt(countryFilter))
                .map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}
          <div className="cms-search-wrap">
            <Search size={15} />
            <input
              className="cms-search"
              placeholder="Search by name or email…"
              value={search}
              onChange={e => handleSearch(e.target.value)}
            />
          </div>
          <button className="cms-refresh-btn" onClick={() => load(page, filter, search, countryFilter, branchFilter)} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
          </button>
        </div>
      </div>

      {/* ── Table + panel ───────────────────────────────────────── */}
      <div className="ct-main">
        <div className="cms-table-wrap">
          {loading && <div className="cms-loading"><div className="admin-boot-spinner" /></div>}
          {!loading && (
            <table className="cms-table">
              <thead>
                <tr>
                  <th>Admin</th>
                  <th>Status</th>
                  <th>Country / Branch</th>
                  <th>Permissions</th>
                  <th>Created</th>
                  <th>Last Login</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {admins.length === 0 && (
                  <tr>
                    <td colSpan={7}>
                      <div className="cms-empty"><Users size={32} /><p>No admin accounts found</p></div>
                    </td>
                  </tr>
                )}
                {admins.map(a => (
                  <tr key={a.id} style={{ cursor: 'pointer' }} onClick={() => openPanel(a)}>
                    <td>
                      <div className="ct-submitter">
                        <div className="ct-panel-avatar">{(a.first_name || '?')[0].toUpperCase()}</div>
                        <div>
                          <strong style={{ fontSize: 13 }}>{a.first_name} {a.last_name}</strong>
                          <span style={{ display: 'block', fontSize: 12, color: '#6b7280' }}>{a.email}</span>
                        </div>
                      </div>
                    </td>
                    <td><StatusBadge status={a.approval_status} /></td>
                    <td>
                      {a.country_name ? (
                        <span style={{ fontSize: 12, color: '#374151' }}>
                          <span style={{ fontWeight: 600 }}>{a.country_name}</span>
                          {a.branch_name && <span style={{ color: '#6b7280' }}> — {a.branch_name}</span>}
                        </span>
                      ) : <span style={{ color: '#9ca3af', fontSize: 12 }}>—</span>}
                    </td>
                    <td>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        fontSize: 12, color: '#6b7280', fontWeight: 500,
                      }}>
                        {a.permission_count != null
                          ? <><span style={{ fontWeight: 700, color: '#1e40af' }}>{a.permission_count}</span> / {ALL_PERMISSIONS.length}</>
                          : '—'}
                      </span>
                    </td>
                    <td><span className="cms-date-cell">{fmtDate(a.account_created_at)}</span></td>
                    <td><span className="cms-date-cell">{fmtDate(a.last_login_at)}</span></td>
                    <td onClick={e => e.stopPropagation()}>
                      <div className="cms-row-actions">
                        <button className="cms-action-btn" title="View" onClick={() => openPanel(a)}><Eye size={14} /></button>
                        <button className="cms-action-btn red" title="Delete" onClick={() => setDeleteTarget(a)}><Trash2 size={14} /></button>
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
              <button className="ct-page-btn" disabled={page <= 1}    onClick={() => { setPage(p => p-1); load(page-1, filter, search); }}><ChevronLeft  size={14}/></button>
              <button className="ct-page-btn" disabled={page >= pages} onClick={() => { setPage(p => p+1); load(page+1, filter, search); }}><ChevronRight size={14}/></button>
            </div>
          </div>
        )}

        {/* ── Side panel ──────────────────────────────────────── */}
        {selected && (
          <div className="ct-panel">
            {/* Header */}
            <div className="ct-panel-hdr">
              <div className="ct-panel-hdr-info">
                <div className="ct-panel-avatar" style={{ fontSize: 16, fontWeight: 800 }}>
                  {(selected.first_name || '?')[0].toUpperCase()}
                </div>
                <div style={{ minWidth: 0 }}>
                  <p className="ct-panel-name">{selected.first_name} {selected.last_name}</p>
                  <span style={{ fontSize: 12, color: '#6b7280', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {selected.email}
                  </span>
                </div>
              </div>
              <button className="ct-panel-close" onClick={closePanel}><X size={16} /></button>
            </div>

            {panelLoading && (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}>
                <div className="admin-boot-spinner" />
              </div>
            )}

            {!panelLoading && (
              <div className="ct-panel-body">

                {/* Flash messages */}
                {panelMsg && (
                  <div style={{
                    margin: '12px 16px 0', padding: '10px 14px', borderRadius: 8,
                    background: '#f0fdf4', border: '1px solid #bbf7d0',
                    color: '#15803d', fontSize: 13, fontWeight: 500,
                    display: 'flex', alignItems: 'center', gap: 8,
                  }}>
                    <CheckCircle size={15} />{panelMsg}
                  </div>
                )}
                {panelError && (
                  <div style={{
                    margin: '12px 16px 0', padding: '10px 14px', borderRadius: 8,
                    background: '#fef2f2', border: '1px solid #fecaca',
                    color: '#b91c1c', fontSize: 13,
                  }}>
                    {panelError}
                  </div>
                )}

                {/* Account Status */}
                <div className="ct-panel-section">
                  <p className="ct-panel-section-title">Account Status</p>
                  <div style={{ marginBottom: 12 }}>
                    <StatusBadge status={selected.approval_status} />
                  </div>
                  {renderStatusActions()}
                </div>

                {/* Details */}
                <div className="ct-panel-section">
                  <p className="ct-panel-section-title">Details</p>
                  <div className="ct-info-grid">
                    <div className="ct-info-item">
                      <span className="ct-info-label"><Phone size={12} style={{ display: 'inline', marginRight: 4 }} />Phone</span>
                      <span className="ct-info-value">{selected.phone || '—'}</span>
                    </div>
                    <div className="ct-info-item">
                      <span className="ct-info-label"><Globe size={12} style={{ display: 'inline', marginRight: 4 }} />Country</span>
                      <span className="ct-info-value">{selected.country_name || '—'}</span>
                    </div>
                    <div className="ct-info-item">
                      <span className="ct-info-label"><MapPin size={12} style={{ display: 'inline', marginRight: 4 }} />Branch</span>
                      <span className="ct-info-value">{selected.branch_name || '—'}</span>
                    </div>
                    <div className="ct-info-item">
                      <span className="ct-info-label"><User size={12} style={{ display: 'inline', marginRight: 4 }} />Created By</span>
                      <span className="ct-info-value">
                        {selected.cb_first ? `${selected.cb_first} ${selected.cb_last}` : 'Super Admin'}
                      </span>
                    </div>
                    <div className="ct-info-item">
                      <span className="ct-info-label"><Calendar size={12} style={{ display: 'inline', marginRight: 4 }} />Created</span>
                      <span className="ct-info-value">{fmtDate(selected.account_created_at || selected.created_at)}</span>
                    </div>
                    {selected.approved_at && (
                      <div className="ct-info-item">
                        <span className="ct-info-label"><CheckCircle size={12} style={{ display: 'inline', marginRight: 4 }} />Approved</span>
                        <span className="ct-info-value">{fmtDateTime(selected.approved_at)}</span>
                      </div>
                    )}
                    <div className="ct-info-item">
                      <span className="ct-info-label"><Mail size={12} style={{ display: 'inline', marginRight: 4 }} />Last Login</span>
                      <span className="ct-info-value">{fmtDateTime(selected.last_login_at)}</span>
                    </div>
                    {selected.rejection_reason && (
                      <div className="ct-info-item" style={{ flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                        <span className="ct-info-label">Rejection Reason</span>
                        <span className="ct-info-value" style={{ textAlign: 'left', color: '#b91c1c' }}>{selected.rejection_reason}</span>
                      </div>
                    )}
                    {selected.notes && (
                      <div className="ct-info-item" style={{ flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                        <span className="ct-info-label">Notes</span>
                        <span className="ct-info-value" style={{ textAlign: 'left' }}>{selected.notes}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Permissions */}
                <div className="ct-panel-section">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <p className="ct-panel-section-title" style={{ margin: 0 }}>Permissions</p>
                    <span style={{ fontSize: 11, color: '#6b7280' }}>
                      {selectedPerms.length} / {ALL_PERMISSIONS.length} enabled
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 8px', marginBottom: 12 }}>
                    {ALL_PERMISSIONS.map(({ key, label }) => {
                      const checked = selectedPerms.includes(key);
                      return (
                        <label key={key} style={{
                          display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5,
                          cursor: 'pointer', padding: '7px 10px', borderRadius: 6,
                          border: `1px solid ${checked ? '#bfdbfe' : '#e5e7eb'}`,
                          background: checked ? '#eff6ff' : '#fafafa',
                          transition: 'all 0.15s',
                        }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePerm(key)}
                            style={{ accentColor: '#1e40af', width: 13, height: 13 }}
                          />
                          <span style={{ color: checked ? '#1e40af' : '#374151', fontWeight: checked ? 600 : 400 }}>
                            {label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      onClick={savePermissions} disabled={savingPerms}
                      style={{
                        flex: 1, background: '#1e40af', color: '#fff', border: 'none',
                        padding: '9px 0', borderRadius: 7, cursor: savingPerms ? 'not-allowed' : 'pointer',
                        fontWeight: 700, fontSize: 13, opacity: savingPerms ? 0.7 : 1,
                      }}
                    >
                      {savingPerms ? 'Saving…' : 'Save Permissions'}
                    </button>
                    <button
                      onClick={() => setSelectedPerms(selected.permissions || [])}
                      style={{
                        padding: '9px 14px', background: '#f8fafc', color: '#374151',
                        border: '1px solid #e2e8f0', borderRadius: 7, cursor: 'pointer', fontSize: 13,
                      }}
                    >
                      Reset
                    </button>
                  </div>
                </div>

                {/* Security */}
                <div className="ct-panel-section">
                  <p className="ct-panel-section-title">Security</p>
                  <ActionBtn
                    icon={Lock}
                    label="Send Password Reset"
                    desc="Email a reset link to this admin"
                    variant="default"
                    onClick={() => setResetTarget(selected)}
                    disabled={panelLoading}
                  />
                </div>

                {/* Danger zone */}
                <div className="ct-panel-section ct-danger-zone">
                  <p className="ct-panel-section-title" style={{ color: '#dc2626' }}>Danger Zone</p>
                  <button className="ct-delete-btn" onClick={() => setDeleteTarget(selected)}>
                    <Trash2 size={14} />Delete Admin Account
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Create Admin Modal ──────────────────────────────────── */}
      {showCreate && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(6,21,40,0.6)', backdropFilter: 'blur(3px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '16px',
          }}
          onClick={e => e.target === e.currentTarget && setShowCreate(false)}
        >
          <div style={{
            background: '#fff', borderRadius: 16,
            width: '100%', maxWidth: 580,
            maxHeight: '90vh',
            display: 'flex', flexDirection: 'column',
            boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
            overflow: 'hidden',
          }}>

            {/* ── Modal header (fixed) */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '20px 24px 16px',
              borderBottom: '1px solid #f1f5f9',
              flexShrink: 0,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: 'linear-gradient(135deg, #1e40af, #3b82f6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <User size={18} color="#fff" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                    Create Admin Account
                  </h3>
                  <p style={{ margin: 0, fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                    Account starts as <strong style={{ color: '#92400e' }}>Pending</strong> — approve it after creation.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCreate(false)}
                style={{
                  width: 32, height: 32, borderRadius: 8, border: '1px solid #e2e8f0',
                  background: '#f8fafc', cursor: 'pointer', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', color: '#64748b',
                  flexShrink: 0,
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* ── Modal body (scrollable) */}
            <form
              id="create-admin-form"
              onSubmit={handleCreate}
              style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}
            >
              {createError && (
                <div style={{
                  background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c',
                  padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 18,
                  display: 'flex', alignItems: 'center', gap: 8,
                }}>
                  <AlertCircle size={15} />{createError}
                </div>
              )}

              {/* Name row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
                {[['First Name', 'firstName'], ['Last Name', 'lastName']].map(([lbl, k]) => (
                  <div key={k}>
                    <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 6, color: '#374151' }}>
                      {lbl} <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      required
                      value={createForm[k]}
                      onChange={e => setCreateForm(f => ({ ...f, [k]: e.target.value }))}
                      style={{
                        width: '100%', padding: '10px 12px', borderRadius: 8,
                        border: '1.5px solid #e2e8f0', fontSize: 13, boxSizing: 'border-box',
                        outline: 'none', transition: 'border-color 0.15s',
                      }}
                      onFocus={e => e.target.style.borderColor = '#3b82f6'}
                      onBlur={e => e.target.style.borderColor = '#e2e8f0'}
                    />
                  </div>
                ))}
              </div>

              {/* Email */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 6, color: '#374151' }}>
                  Email Address <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <input
                    required type="email"
                    value={createForm.email}
                    onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="admin@example.com"
                    style={{
                      width: '100%', padding: '10px 12px 10px 36px', borderRadius: 8,
                      border: '1.5px solid #e2e8f0', fontSize: 13, boxSizing: 'border-box',
                    }}
                    onFocus={e => e.target.style.borderColor = '#3b82f6'}
                    onBlur={e => e.target.style.borderColor = '#e2e8f0'}
                  />
                </div>
              </div>

              {/* Phone */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 6, color: '#374151' }}>
                  Phone <span style={{ color: '#94a3b8', fontWeight: 400 }}>(optional)</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Phone size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <input
                    type="tel"
                    value={createForm.phone}
                    onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))}
                    placeholder="+1 234 567 8900"
                    style={{
                      width: '100%', padding: '10px 12px 10px 36px', borderRadius: 8,
                      border: '1.5px solid #e2e8f0', fontSize: 13, boxSizing: 'border-box',
                    }}
                    onFocus={e => e.target.style.borderColor = '#3b82f6'}
                    onBlur={e => e.target.style.borderColor = '#e2e8f0'}
                  />
                </div>
              </div>

              {/* Password */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 6, color: '#374151' }}>
                  Password <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <input
                    required type={showPass ? 'text' : 'password'}
                    value={createForm.password}
                    onChange={e => setCreateForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="Min 8 chars, upper + lower + number + special"
                    style={{
                      width: '100%', padding: '10px 40px 10px 36px', borderRadius: 8,
                      border: '1.5px solid #e2e8f0', fontSize: 13, boxSizing: 'border-box',
                    }}
                    onFocus={e => e.target.style.borderColor = '#3b82f6'}
                    onBlur={e => e.target.style.borderColor = '#e2e8f0'}
                  />
                  <button type="button" onClick={() => setShowPass(v => !v)}
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0 }}>
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Permissions */}
              <div style={{
                marginBottom: 20, padding: 16, borderRadius: 10,
                background: '#f8fafc', border: '1px solid #e2e8f0',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div>
                    <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>
                      Initial Permissions
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: 11, color: '#94a3b8' }}>
                      You can change these anytime from the admin panel
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button"
                      onClick={() => setCreateForm(f => ({ ...f, permissions: ALL_PERMISSIONS.map(p => p.key) }))}
                      style={{ fontSize: 11, fontWeight: 600, color: '#1e40af', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 5, padding: '3px 8px', cursor: 'pointer' }}>
                      All
                    </button>
                    <button type="button"
                      onClick={() => setCreateForm(f => ({ ...f, permissions: [] }))}
                      style={{ fontSize: 11, fontWeight: 600, color: '#64748b', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 5, padding: '3px 8px', cursor: 'pointer' }}>
                      None
                    </button>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 8px' }}>
                  {ALL_PERMISSIONS.map(({ key, label }) => {
                    const checked = createForm.permissions.includes(key);
                    return (
                      <label key={key} style={{
                        display: 'flex', alignItems: 'center', gap: 9, fontSize: 12.5,
                        cursor: 'pointer', padding: '8px 10px', borderRadius: 7,
                        border: `1.5px solid ${checked ? '#bfdbfe' : '#e2e8f0'}`,
                        background: checked ? '#eff6ff' : '#fff',
                        transition: 'all 0.15s',
                      }}>
                        <input
                          type="checkbox" checked={checked}
                          onChange={() => setCreateForm(f => ({
                            ...f,
                            permissions: f.permissions.includes(key)
                              ? f.permissions.filter(p => p !== key)
                              : [...f.permissions, key],
                          }))}
                          style={{ accentColor: '#1e40af', width: 14, height: 14, flexShrink: 0 }}
                        />
                        <span style={{ color: checked ? '#1e40af' : '#374151', fontWeight: checked ? 600 : 400 }}>
                          {label}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {createForm.permissions.length > 0 && (
                  <p style={{ margin: '10px 0 0', fontSize: 11, color: '#64748b' }}>
                    {createForm.permissions.length} of {ALL_PERMISSIONS.length} permissions selected
                  </p>
                )}
              </div>

              {/* Notes */}
              <div style={{ marginBottom: 4 }}>
                <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 6, color: '#374151' }}>
                  Notes <span style={{ color: '#94a3b8', fontWeight: 400 }}>(optional)</span>
                </label>
                <textarea
                  value={createForm.notes}
                  onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value }))}
                  rows={2}
                  placeholder="Internal notes about this admin account…"
                  style={{
                    width: '100%', padding: '10px 12px', borderRadius: 8,
                    border: '1.5px solid #e2e8f0', fontSize: 13, resize: 'vertical',
                    boxSizing: 'border-box', fontFamily: 'inherit',
                  }}
                  onFocus={e => e.target.style.borderColor = '#3b82f6'}
                  onBlur={e => e.target.style.borderColor = '#e2e8f0'}
                />
              </div>
            </form>

            {/* ── Modal footer (fixed) */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '16px 24px 20px',
              borderTop: '1px solid #f1f5f9',
              flexShrink: 0,
              background: '#fafafa',
            }}>
              <p style={{ margin: 0, fontSize: 11.5, color: '#94a3b8' }}>
                🔒 Account will require your approval before login
              </p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  style={{
                    padding: '10px 20px', borderRadius: 8, border: '1.5px solid #e2e8f0',
                    background: '#fff', color: '#374151', fontWeight: 600, fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="create-admin-form"
                  disabled={creating}
                  style={{
                    padding: '10px 24px', borderRadius: 8, border: 'none',
                    background: creating ? '#93c5fd' : '#1e40af',
                    color: '#fff', fontWeight: 700, fontSize: 13,
                    cursor: creating ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: 8,
                    transition: 'background 0.15s',
                  }}
                >
                  {creating ? (
                    <><span style={{ width: 14, height: 14, border: '2px solid #fff', borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />Creating…</>
                  ) : (
                    <><User size={14} />Create Account</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Reset Password Confirm ──────────────────────────────── */}
      {resetTarget && (
        <div className="cms-confirm-overlay" onClick={e => e.target === e.currentTarget && !resetting && setResetTarget(null)}>
          <div className="cms-confirm-modal">
            <div className="cms-confirm-icon">🔑</div>
            <h3 style={{ marginBottom: 8 }}>Send Password Reset?</h3>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>
              A reset link will be sent to <strong>{resetTarget.email}</strong>.
            </p>
            <div className="cms-confirm-actions">
              <button className="cms-confirm-cancel" onClick={() => setResetTarget(null)} disabled={resetting}>Cancel</button>
              <button onClick={doResetPassword} disabled={resetting}
                style={{ background: '#1e40af', color: '#fff', border: 'none', padding: '9px 20px', borderRadius: 6, cursor: 'pointer', fontWeight: 700 }}>
                {resetting ? 'Sending…' : 'Send Reset Link'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirm ──────────────────────────────────────── */}
      {deleteTarget && (
        <div className="cms-confirm-overlay" onClick={e => e.target === e.currentTarget && !deleting && setDeleteTarget(null)}>
          <div className="cms-confirm-modal">
            <div className="cms-confirm-icon">🗑️</div>
            <h3 style={{ marginBottom: 8 }}>Delete Admin Account?</h3>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>
              This will permanently delete <strong>{deleteTarget.first_name} {deleteTarget.last_name}</strong>'s
              account and revoke all active sessions. This cannot be undone.
            </p>
            <div className="cms-confirm-actions">
              <button className="cms-confirm-cancel" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
              <button className="cms-confirm-del" onClick={doDelete} disabled={deleting}>
                {deleting ? 'Deleting…' : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
