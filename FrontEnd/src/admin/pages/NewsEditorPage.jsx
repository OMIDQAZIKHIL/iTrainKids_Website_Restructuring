import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Save, Globe, Image as ImageIcon, Clock,
  Tag, Search, X, XCircle, Eye, Info, ChevronDown, Trash2, SendHorizontal,
} from 'lucide-react';
import { usePortalApi, usePortalRole } from '../../shared/context/PortalApiContext';
import RichTextEditor   from '../components/cms/RichTextEditor';
import MediaPickerModal from '../components/cms/MediaPickerModal';

const CATEGORIES = [
  'Announcements', 'Education', 'Events', 'STEM', 'Success Stories', 'Updates', 'Tips & Guides',
];

const EMPTY = {
  title:           '',
  slug:            '',
  content:         '',
  excerpt:         '',
  category:        'Announcements',
  tags:            [],
  seoTitle:        '',
  metaDescription: '',
  status:          'draft',
  scheduledAt:     '',
};

function slugify(text) {
  return text.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function NewsEditorPage() {
  const api      = usePortalApi();
  const role     = usePortalRole();
  const isStaff  = role === 'admin';
  const { id }   = useParams();
  const navigate = useNavigate();
  const isEdit   = Boolean(id);
  const listPath = isStaff ? '/staff/news' : '/admin/news';

  const [form,            setForm]            = useState(EMPTY);
  const [featuredImage,   setFeaturedImage]   = useState(null);
  const [tagInput,        setTagInput]        = useState('');
  const [loading,         setLoading]         = useState(isEdit);
  const [saving,          setSaving]          = useState(false);
  const [autoSaved,       setAutoSaved]       = useState(null);
  const [error,           setError]           = useState('');
  const [showMedia,       setShowMedia]       = useState(false);
  const [seoOpen,         setSeoOpen]         = useState(false);
  const [activeTab,       setActiveTab]       = useState('write');
  const [deleteConfirm,   setDeleteConfirm]   = useState(false);
  const [approvalStatus,  setApprovalStatus]  = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const autoSaveTimer   = useRef(null);

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/news/${id}`)
      .then(res => {
        const p = res.data;
        setForm({
          title:           p.title           || '',
          slug:            p.slug            || '',
          content:         p.content         || '',
          excerpt:         p.excerpt         || '',
          category:        p.category        || 'Announcements',
          tags:            p.tags            || [],
          seoTitle:        p.seoTitle        || '',
          metaDescription: p.metaDescription || '',
          status:          p.status          || 'draft',
          scheduledAt:     p.scheduledAt     || '',
        });
        if (p.featuredImage) setFeaturedImage({ url: p.featuredImage });
        setApprovalStatus(p.approval_status || '');
        setRejectionReason(p.rejection_reason || '');
      })
      .catch(() => setError('Failed to load post.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const set = (key, val) => {
    setForm(prev => {
      const next = { ...prev, [key]: val };
      // Auto-generate slug from title
      if (key === 'title' && (!prev.slug || prev.slug === slugify(prev.title))) {
        next.slug = slugify(val);
      }
      // Auto-fill SEO title from title
      if (key === 'title' && !prev.seoTitle) {
        next.seoTitle = val;
      }
      return next;
    });
    // Autosave indicator
    clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      setAutoSaved(new Date().toLocaleTimeString());
    }, 1500);
  };

  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !form.tags.includes(tag)) {
      setForm(p => ({ ...p, tags: [...p.tags, tag] }));
    }
    setTagInput('');
  };

  const removeTag = (tag) => setForm(p => ({ ...p, tags: p.tags.filter(t => t !== tag) }));

  const submitForApproval = async () => {
    if (!isEdit) { setError('Save the post first before submitting for approval.'); return; }
    setSaving(true); setError('');
    try {
      const res = await api.post(`/news/${id}/submit`);
      setAutoSaved(res.message || 'Submitted for approval!');
    } catch (e) { setError(e?.message || 'Failed to submit for approval.'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/news/${id}`);
      navigate(listPath, { replace: true });
    } catch {
      setError('Failed to delete post.');
      setDeleteConfirm(false);
    }
  };

  const save = async (status = null) => {
    if (!form.title.trim()) { setError('Post title is required.'); return; }
    setSaving(true); setError('');
    const payload = { ...form, status: status || form.status };
    if (status === 'published' && !payload.scheduledAt) payload.scheduledAt = null;

    try {
      if (isEdit) {
        await api.put(`/news/${id}`, payload);
        if (status) setForm(p => ({ ...p, status }));
        setAutoSaved(new Date().toLocaleTimeString());
      } else {
        const res = await api.post('/news', payload);
        navigate(`${listPath}/${res.data.id}/edit`, { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Failed to save post.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="cms-loading"><div className="admin-boot-spinner" /><p>Loading…</p></div>;

  return (
    <div className="cms-news-editor">
      {/* Top bar */}
      <div className="cms-editor-topbar">
        <Link to={listPath} className="cms-back-btn">
          <ArrowLeft size={16} /> Posts
        </Link>
        <div className="cms-editor-topbar-center">
          <h2 className="cms-editor-title">{isEdit ? 'Edit Post' : 'New Post'}</h2>
          {autoSaved && <span className="cms-autosave">{autoSaved}</span>}
        </div>
        <div className="cms-editor-actions">
          {isEdit && (
            <button type="button" className="cms-delete-btn" onClick={() => setDeleteConfirm(true)}>
              <Trash2 size={14} /> Delete
            </button>
          )}
          <button type="button" className="cms-save-draft-btn" onClick={() => save('draft')} disabled={saving}>
            <Save size={14} /> {saving ? 'Saving…' : 'Save Draft'}
          </button>
          <button type="button" className="cms-preview-btn" onClick={() => setActiveTab('preview')} disabled={!form.content}>
            <Eye size={14} /> Preview
          </button>
          {isStaff ? (
            <button type="button" className="cms-publish-btn" style={{ background: '#d97706' }}
              onClick={submitForApproval} disabled={saving || !isEdit}>
              <SendHorizontal size={14} /> Submit for Approval
            </button>
          ) : (
            <button type="button" className="cms-publish-btn" onClick={() => save('published')} disabled={saving}>
              <Globe size={14} /> {saving ? 'Saving…' : 'Publish'}
            </button>
          )}
        </div>
      </div>

      {error && <div className="cms-alert-error">{error}</div>}

      {isStaff && approvalStatus === 'rejected' && (
        <div style={{
          padding: '14px 18px', borderRadius: 10,
          background: '#fef2f2', border: '1.5px solid #fca5a5',
          display: 'flex', gap: 12, alignItems: 'flex-start',
        }}>
          <div style={{
            width: 36, height: 36, borderRadius: 8, background: '#fee2e2',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <XCircle size={20} style={{ color: '#dc2626' }} />
          </div>
          <div>
            <p style={{ fontSize: 14, fontWeight: 800, color: '#991b1b', margin: '0 0 4px' }}>
              This post was rejected by the Super Admin
            </p>
            {rejectionReason ? (
              <p style={{ fontSize: 13, color: '#b91c1c', margin: 0, lineHeight: 1.5 }}>
                <strong>Reason:</strong> {rejectionReason}
              </p>
            ) : (
              <p style={{ fontSize: 13, color: '#b91c1c', margin: 0 }}>No reason was provided.</p>
            )}
            <p style={{ fontSize: 12, color: '#dc2626', margin: '6px 0 0', opacity: 0.8 }}>
              Please make the necessary changes and re-submit for approval.
            </p>
          </div>
        </div>
      )}

      <div className="cms-news-layout">
        {/* ── Main column ── */}
        <div className="cms-news-main">

          {/* Title */}
          <input
            className="cms-news-title-input"
            placeholder="Post title…"
            value={form.title}
            onChange={e => set('title', e.target.value)}
          />

          {/* URL slug */}
          <div className="cms-slug-row">
            <span className="cms-slug-label">Permalink:</span>
            <span className="cms-slug-base">/blog/</span>
            <input
              className="cms-slug-input"
              value={form.slug}
              onChange={e => set('slug', slugify(e.target.value))}
              placeholder="post-url-slug"
            />
          </div>

          {/* Write / Preview tabs */}
          <div className="cms-tab-bar">
            <button className={`cms-tab${activeTab === 'write' ? ' active' : ''}`} onClick={() => setActiveTab('write')}>Write</button>
            <button className={`cms-tab${activeTab === 'preview' ? ' active' : ''}`} onClick={() => setActiveTab('preview')}>Preview</button>
          </div>

          {activeTab === 'write' ? (
            <RichTextEditor
              value={form.content}
              onChange={val => set('content', val)}
              placeholder="Start writing your post…"
              minHeight={460}
            />
          ) : (
            <div className="cms-preview-pane">
              <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 16, color: 'var(--text)' }}>{form.title || 'Untitled Post'}</h1>
              {form.excerpt && <p style={{ fontSize: 16, color: 'var(--text-2)', marginBottom: 24, lineHeight: 1.7, borderLeft: '3px solid var(--itk-blue)', paddingLeft: 16 }}>{form.excerpt}</p>}
              <div className="cms-preview-content" dangerouslySetInnerHTML={{ __html: form.content || '<p style="color:#7390b0">No content yet…</p>' }} />
            </div>
          )}

          {/* Excerpt */}
          <div className="cms-card" style={{ marginTop: 20 }}>
            <h3 className="cms-card-title">Excerpt</h3>
            <textarea
              className="cms-textarea"
              rows={3}
              placeholder="Short summary shown in post listings and search results…"
              value={form.excerpt}
              onChange={e => set('excerpt', e.target.value)}
            />
            <p className="cms-field-hint">{form.excerpt.length}/300 characters</p>
          </div>

          {/* SEO panel (accordion) */}
          <div className="cms-card cms-seo-card">
            <button type="button" className="cms-seo-toggle" onClick={() => setSeoOpen(v => !v)}>
              <div className="cms-seo-toggle-left">
                <Search size={15} />
                <span>Search Engine Optimisation (SEO)</span>
              </div>
              <ChevronDown size={15} style={{ transform: seoOpen ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
            </button>

            {seoOpen && (
              <div className="cms-seo-body">
                {/* SERP preview */}
                <div className="cms-serp-preview">
                  <p className="cms-serp-title">{form.seoTitle || form.title || 'Page Title'}</p>
                  <p className="cms-serp-url">https://itrainkids.com/blog/{form.slug || 'post-slug'}</p>
                  <p className="cms-serp-desc">{form.metaDescription || form.excerpt || 'Meta description will appear here…'}</p>
                </div>
                <div className="cms-field">
                  <label className="cms-label">SEO Title</label>
                  <input
                    className="cms-input"
                    placeholder="SEO optimised title for search engines"
                    value={form.seoTitle}
                    onChange={e => set('seoTitle', e.target.value)}
                    maxLength={70}
                  />
                  <p className="cms-field-hint">{form.seoTitle.length}/70 — {form.seoTitle.length < 50 ? 'Too short' : form.seoTitle.length > 60 ? 'Too long' : '✓ Good length'}</p>
                </div>
                <div className="cms-field">
                  <label className="cms-label">Meta Description</label>
                  <textarea
                    className="cms-textarea"
                    rows={3}
                    placeholder="Describe this page for search engines (aim for 150–160 chars)"
                    value={form.metaDescription}
                    onChange={e => set('metaDescription', e.target.value)}
                    maxLength={165}
                  />
                  <p className="cms-field-hint">{form.metaDescription.length}/165 — {form.metaDescription.length < 120 ? 'Could be longer' : form.metaDescription.length > 160 ? 'Too long' : '✓ Good length'}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Sidebar ── */}
        <div className="cms-news-sidebar">

          {/* Publish */}
          <div className="cms-card">
            <h3 className="cms-card-title">Publish</h3>
            {isStaff && (
              <p style={{ fontSize: 12, color: '#92400e', marginBottom: 8, padding: '6px 10px', background: '#fffbeb', borderRadius: 6, border: '1px solid #fde68a' }}>
                Save as Draft, then use "Submit for Approval" to request publishing.
              </p>
            )}
            <div className="cms-field">
              <label className="cms-label">Status</label>
              <div className="cms-sel-wrap">
                <select className="cms-sel" value={form.status} onChange={e => set('status', e.target.value)} disabled={isStaff}>
                  <option value="draft">Draft</option>
                  {!isStaff && <option value="published">Published</option>}
                  {!isStaff && <option value="scheduled">Scheduled</option>}
                </select>
              </div>
            </div>
            {form.status === 'scheduled' && (
              <div className="cms-field">
                <label className="cms-label">Schedule Date &amp; Time</label>
                <input
                  className="cms-input"
                  type="datetime-local"
                  value={form.scheduledAt}
                  onChange={e => set('scheduledAt', e.target.value)}
                />
              </div>
            )}
            <button
              type="button"
              className="cms-publish-btn"
              style={{ width: '100%', marginTop: 8 }}
              onClick={() => save(form.status === 'draft' ? 'published' : form.status)}
              disabled={saving}
            >
              <Globe size={14} /> {saving ? 'Saving…' : form.status === 'draft' ? 'Publish Now' : 'Save Changes'}
            </button>
            <button
              type="button"
              className="cms-save-draft-btn"
              style={{ width: '100%', marginTop: 6 }}
              onClick={() => save('draft')}
              disabled={saving}
            >
              <Save size={14} /> Save Draft
            </button>
          </div>

          {/* Featured image */}
          <div className="cms-card">
            <h3 className="cms-card-title">Featured Image</h3>
            {featuredImage ? (
              <div className="cms-banner-preview">
                <img src={`http://localhost:5000${featuredImage.url}`} alt="Featured" />
                <div className="cms-banner-actions">
                  <button type="button" className="cms-mini-btn" onClick={() => setShowMedia(true)}>Change</button>
                  <button type="button" className="cms-mini-btn red" onClick={() => setFeaturedImage(null)}>Remove</button>
                </div>
              </div>
            ) : (
              <div className="cms-media-placeholder" onClick={() => setShowMedia(true)}>
                <ImageIcon size={28} style={{ opacity: 0.3 }} />
                <p>Set featured image</p>
              </div>
            )}
          </div>

          {/* Category */}
          <div className="cms-card">
            <h3 className="cms-card-title">Category</h3>
            <div className="cms-sel-wrap">
              <select className="cms-sel" value={form.category} onChange={e => set('category', e.target.value)}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {/* Tags */}
          <div className="cms-card">
            <h3 className="cms-card-title">Tags</h3>
            <div className="cms-tag-input-row">
              <input
                className="cms-input"
                placeholder="Add tag…"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
              />
              <button type="button" className="cms-tag-add-btn" onClick={addTag}>Add</button>
            </div>
            <div className="cms-tags-wrap">
              {form.tags.map(t => (
                <span key={t} className="cms-tag-pill-rm">
                  {t}
                  <button type="button" onClick={() => removeTag(t)}><X size={10} /></button>
                </span>
              ))}
              {form.tags.length === 0 && <p className="cms-field-hint">No tags yet</p>}
            </div>
          </div>

          {/* Schedule hint */}
          {form.status === 'scheduled' && form.scheduledAt && (
            <div className="cms-schedule-hint">
              <Clock size={14} />
              <span>Will publish on {new Date(form.scheduledAt).toLocaleString('en-GB')}</span>
            </div>
          )}
        </div>
      </div>

      {/* Media picker */}
      <MediaPickerModal
        open={showMedia}
        onClose={() => setShowMedia(false)}
        onSelect={file => setFeaturedImage({ url: file.url })}
        accept="image"
      />

      {deleteConfirm && (
        <div className="cms-confirm-overlay" onClick={() => setDeleteConfirm(false)}>
          <div className="cms-confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="cms-confirm-icon" style={{ color: '#ef4444' }}>
              <Trash2 size={32} />
            </div>
            <h3>Delete Post?</h3>
            <p>"{form.title}" will be permanently deleted. This cannot be undone.</p>
            <div className="cms-confirm-actions">
              <button className="cms-confirm-cancel" onClick={() => setDeleteConfirm(false)}>Cancel</button>
              <button className="cms-confirm-del" onClick={handleDelete}>Delete Post</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
