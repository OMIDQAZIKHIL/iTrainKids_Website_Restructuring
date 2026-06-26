import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, Search, Newspaper, Edit3, Trash2, Eye,
  Clock, RefreshCw, Tag, SendHorizontal, CheckCircle,
} from 'lucide-react';
import { usePortalApi, usePortalRole } from '../../shared/context/PortalApiContext';

const STATUS_META = {
  published: { label: 'Published', color: '#01956a', bg: 'rgba(1,149,106,0.1)' },
  draft:     { label: 'Draft',     color: '#7390b0', bg: 'rgba(115,144,176,0.12)' },
  scheduled: { label: 'Scheduled', color: '#ffc700', bg: 'rgba(255,199,0,0.12)' },
};
const APPROVAL_META = {
  pending:  { label: 'Pending Review', color: '#d97706', bg: '#fef3c7' },
  approved: { label: 'Approved',       color: '#01956a', bg: 'rgba(1,149,106,0.1)' },
  rejected: { label: 'Rejected',       color: '#dc2626', bg: '#fee2e2' },
};

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function NewsPage() {
  const api      = usePortalApi();
  const role     = usePortalRole();
  const isStaff  = role === 'admin';
  const basePath = isStaff ? '/staff/news' : '/admin/news';

  const [posts,         setPosts]         = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [filter,        setFilter]        = useState('all');
  const [catFilter,     setCatFilter]     = useState('all');
  const [search,        setSearch]        = useState('');
  const [categories,    setCategories]    = useState([]);
  const [deleteTarget,  setDeleteTarget]  = useState(null);
  const [error,         setError]         = useState('');
  const [submitMsg,     setSubmitMsg]     = useState('');
  const [actionLoading, setActionLoading] = useState({});

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = {};
      if (filter    !== 'all') params.status   = filter;
      if (catFilter !== 'all') params.category = catFilter;
      if (search)              params.search   = search;
      const res = await api.get('/news', { params });
      setPosts(res.data || []);
      setCategories(res.categories || []);
    } catch { setError('Failed to load posts.'); }
    finally { setLoading(false); }
  }, [filter, catFilter, search]);

  useEffect(() => { load(); }, [load]);

  const submitForApproval = async (post) => {
    setActionLoading(p => ({ ...p, [post.id]: true }));
    setSubmitMsg(''); setError('');
    try {
      const res = await api.post(`/news/${post.id}/submit`);
      setSubmitMsg(res.message || 'Submitted for approval.');
      setPosts(prev => prev.map(p => p.id === post.id ? { ...p, approvalStatus: 'pending' } : p));
    } catch (e) { setError(e?.message || 'Failed to submit.'); }
    finally { setActionLoading(p => ({ ...p, [post.id]: false })); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/news/${deleteTarget.id}`);
      setPosts(prev => prev.filter(p => p.id !== deleteTarget.id));
    } catch { setError('Failed to delete post.'); }
    finally { setDeleteTarget(null); }
  };

  const COUNTS = {
    all:       posts.length,
    published: posts.filter(p => p.status === 'published').length,
    draft:     posts.filter(p => p.status === 'draft').length,
    scheduled: posts.filter(p => p.status === 'scheduled').length,
  };

  return (
    <div className="cms-page">
      <div className="cms-page-hdr">
        <div>
          <h2 className="cms-page-title">News &amp; Blog</h2>
          <p className="cms-page-sub">
            {isStaff
              ? 'Write posts as drafts and submit them for Super Admin approval'
              : 'Create, manage, and publish blog posts and news articles'}
          </p>
        </div>
        <Link to={`${basePath}/new`} className="cms-add-btn">
          <Plus size={16} /> New Post
        </Link>
      </div>

      {error     && <div className="cms-alert-error">{error}</div>}
      {submitMsg && <div className="cms-alert-success">{submitMsg}</div>}

      {isStaff && (
        <div style={{ padding: '10px 14px', borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 13, color: '#92400e', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Clock size={14} />
          <span>As a Staff member, your posts must be submitted for Super Admin approval before they appear on the website.</span>
        </div>
      )}

      {/* Filters */}
      <div className="cms-filters-bar">
        <div className="cms-status-tabs">
          {[['all','All'], ['published','Published'], ['draft','Drafts'], ['scheduled','Scheduled']].map(([val, lbl]) => (
            <button key={val} className={`cms-status-tab${filter === val ? ' active' : ''}`} onClick={() => setFilter(val)}>
              {lbl} <span className="cms-tab-count">{COUNTS[val]}</span>
            </button>
          ))}
        </div>
        <div className="cms-filters-right">
          <select className="cms-sel-sm" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
            <option value="all">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="cms-search-wrap">
            <Search size={14} className="cms-search-icon" />
            <input className="cms-search" placeholder="Search posts…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button className="cms-refresh-btn" onClick={load} title="Refresh"><RefreshCw size={14} /></button>
        </div>
      </div>

      <div className="cms-post-list">
        {loading ? (
          <div className="cms-loading"><div className="admin-boot-spinner" /><p>Loading posts…</p></div>
        ) : posts.length === 0 ? (
          <div className="cms-empty">
            <Newspaper size={44} style={{ opacity: 0.2 }} />
            <p>No posts found. <Link to={`${basePath}/new`} className="auth-text-link">Write your first post →</Link></p>
          </div>
        ) : (
          posts.map(post => {
            const approvalSt = post.approvalStatus || post.approval_status;
            const aMeta = approvalSt && approvalSt !== 'draft' ? APPROVAL_META[approvalSt] : null;
            return (
              <div key={post.id} className="cms-post-card">
                <div className="cms-post-thumb">
                  {post.featuredImage
                    ? <img src={`http://localhost:5000${post.featuredImage}`} alt="" />
                    : <div className="cms-post-thumb-empty"><Newspaper size={22} /></div>
                  }
                </div>
                <div className="cms-post-body">
                  <div className="cms-post-meta-top">
                    <span className="cms-post-cat">{post.category}</span>
                    <span className="cms-status-badge" style={{ color: STATUS_META[post.status]?.color || '#7390b0', background: STATUS_META[post.status]?.bg || 'rgba(115,144,176,0.12)' }}>
                      {STATUS_META[post.status]?.label || post.status}
                    </span>
                    {aMeta && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 700, color: aMeta.color, background: aMeta.bg }}>
                        {approvalSt === 'approved' && <CheckCircle size={10} />}
                        {aMeta.label}
                      </span>
                    )}
                  </div>
                  <Link to={`${basePath}/${post.id}/edit`} className="cms-post-title">{post.title}</Link>
                  {isStaff && approvalSt === 'rejected' && (post.rejection_reason || post.approval_status === 'rejected') && (
                    <div style={{
                      marginTop: 6, marginBottom: 4,
                      padding: '8px 12px',
                      background: '#fef2f2', border: '1px solid #fca5a5',
                      borderRadius: 8, fontSize: 12, color: '#b91c1c',
                      display: 'flex', alignItems: 'flex-start', gap: 6,
                    }}>
                      <span style={{ fontWeight: 800, flexShrink: 0 }}>Rejected:</span>
                      <span>{post.rejection_reason || 'No reason provided. Please edit and re-submit.'}</span>
                    </div>
                  )}
                  <p className="cms-post-excerpt">{post.excerpt}</p>
                  <div className="cms-post-meta-bottom">
                    {post.tags?.length > 0 && (
                      <div className="cms-post-tags">
                        <Tag size={11} />
                        {post.tags.slice(0, 4).map(t => <span key={t} className="cms-tag-pill">{t}</span>)}
                      </div>
                    )}
                    <div className="cms-post-date">
                      <Clock size={11} />
                      {post.status === 'published' && post.publishedAt
                        ? `Published ${formatDate(post.publishedAt)}`
                        : `Updated ${formatDate(post.updatedAt)}`}
                    </div>
                    {post.views > 0 && <div className="cms-post-views"><Eye size={11} /> {post.views.toLocaleString()} views</div>}
                  </div>
                </div>
                <div className="cms-post-actions">
                  <Link to={`${basePath}/${post.id}/edit`} className="cms-action-btn" title="Edit"><Edit3 size={14} /></Link>
                  {isStaff && (!approvalSt || approvalSt === 'draft' || approvalSt === 'rejected') && (
                    <button className="cms-action-btn" title="Submit for Approval" style={{ color: '#d97706' }}
                      onClick={() => submitForApproval(post)} disabled={!!actionLoading[post.id]}>
                      <SendHorizontal size={14} />
                    </button>
                  )}
                  <button className="cms-action-btn red" title="Delete" onClick={() => setDeleteTarget(post)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {deleteTarget && (
        <div className="cms-confirm-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="cms-confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="cms-confirm-icon">🗑️</div>
            <h3>Delete Post?</h3>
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
