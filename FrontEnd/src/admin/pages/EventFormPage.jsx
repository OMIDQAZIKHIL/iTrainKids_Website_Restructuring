import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Save, Globe, Image as ImageIcon,
  Plus, X, XCircle, ExternalLink, Star, Upload, Trash2,
  Paperclip, FileText, Download, File, SendHorizontal,
} from 'lucide-react';
import { usePortalApi, usePortalRole } from '../../shared/context/PortalApiContext';
import RichTextEditor   from '../components/cms/RichTextEditor';
import MediaPickerModal from '../components/cms/MediaPickerModal';

const EMPTY = {
  title: '', description: '', date: '', time: '', endTime: '',
  venue: '', registrationLink: '', status: 'draft',
  featured: false, capacity: '',
};

const API_BASE = 'http://localhost:5000';

const ACCEPTED = 'image/*,video/*,application/pdf,.doc,.docx,.xls,.xlsx,.txt';

function formatBytes(n) {
  if (!n) return '0 B';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function AttachIcon({ mime }) {
  if (!mime) return <File size={15} />;
  if (mime.startsWith('image/')) return <ImageIcon size={15} style={{ color: '#a5b4fc' }} />;
  if (mime.startsWith('video/')) return <File size={15} style={{ color: '#f59e0b' }} />;
  if (mime === 'application/pdf') return <FileText size={15} style={{ color: '#f87171' }} />;
  return <FileText size={15} style={{ color: '#94a3b8' }} />;
}

export default function EventFormPage() {
  const api      = usePortalApi();
  const role     = usePortalRole();
  const isStaff  = role === 'admin';
  const { id }   = useParams();
  const navigate = useNavigate();
  const isEdit   = Boolean(id);
  const listPath = isStaff ? '/staff/events' : '/admin/events';

  const [form,             setForm]             = useState(EMPTY);
  const [banner,           setBanner]           = useState(null);
  const [gallery,          setGallery]          = useState([]);
  const [attachments,      setAttachments]      = useState([]);
  const [pendingFiles,     setPendingFiles]     = useState([]);
  const [loading,          setLoading]          = useState(isEdit);
  const [saving,           setSaving]           = useState(false);
  const [attachUploading,  setAttachUploading]  = useState(false);
  const [error,            setError]            = useState('');
  const [success,          setSuccess]          = useState('');
  const [rejectionReason,  setRejectionReason]  = useState('');
  const [approvalStatus,   setApprovalStatus]   = useState('');
  const [showBanner,       setShowBanner]       = useState(false);
  const [showGallery,      setShowGallery]      = useState(false);
  const [bannerUpload,     setBannerUpload]     = useState(false);
  const [deleteConfirm,    setDeleteConfirm]    = useState(false);
  const bannerInputRef = useRef(null);
  const attachInputRef = useRef(null);

  /* ─── Load event (edit mode) ─── */
  useEffect(() => {
    if (!isEdit) return;
    api.get(`/events/${id}`)
      .then(res => {
        const ev = res.data;
        setForm({
          title:            ev.title            || '',
          description:      ev.description      || '',
          date:             ev.event_date       || ev.date || '',
          time:             ev.start_time       || ev.time || '',
          endTime:          ev.end_time         || ev.endTime || '',
          venue:            ev.venue_name       || ev.venue || '',
          registrationLink: ev.registration_link || ev.registrationLink || '',
          status:           ev.status           || 'draft',
          featured:         ev.is_featured      ? true : (ev.featured || false),
          capacity:         ev.capacity         || '',
        });
        if (ev.banner_url || ev.banner) setBanner({ url: ev.banner_url || ev.banner });
        if (ev.gallery)     setGallery(ev.gallery);
        if (ev.attachments) setAttachments(ev.attachments);
        setApprovalStatus(ev.approval_status || '');
        setRejectionReason(ev.rejection_reason || '');
      })
      .catch(() => setError('Failed to load event.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const set = (key, val) => setForm(p => ({ ...p, [key]: val }));

  /* ─── Banner upload ─── */
  const handleBannerFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerUpload(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'events');
      const res = await api.post('/media', fd);
      setBanner({ url: res.data.url });
    } catch {
      setError('Banner upload failed — check file type (images only).');
    } finally {
      setBannerUpload(false);
      if (bannerInputRef.current) bannerInputRef.current.value = '';
    }
  };

  /* ─── Attachment file picker ─── */
  const handleAttachFiles = useCallback(async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (attachInputRef.current) attachInputRef.current.value = '';

    if (!isEdit) {
      // Queue for upload after event creation
      setPendingFiles(prev => [...prev, ...files]);
      return;
    }

    // Edit mode: upload immediately
    setAttachUploading(true);
    setError('');
    const uploaded = [];
    for (const file of files) {
      try {
        const fd = new FormData();
        fd.append('file', file);
        const res = await api.post(`/events/${id}/attachments`, fd);
        uploaded.push(res.data);
      } catch (err) {
        setError(`Failed to upload "${file.name}": ${err?.message || 'unknown error'}`);
      }
    }
    if (uploaded.length) setAttachments(prev => [...prev, ...uploaded]);
    setAttachUploading(false);
  }, [id, isEdit]);

  const removePending = (idx) =>
    setPendingFiles(prev => prev.filter((_, i) => i !== idx));

  const handleDeleteAttachment = async (attId) => {
    try {
      await api.delete(`/events/${id}/attachments/${attId}`);
      setAttachments(prev => prev.filter(a => a.id !== attId));
    } catch {
      setError('Failed to delete attachment.');
    }
  };

  /* ─── Upload pending files after create ─── */
  const uploadPendingFiles = async (eventId) => {
    for (const file of pendingFiles) {
      try {
        const fd = new FormData();
        fd.append('file', file);
        await api.post(`/events/${eventId}/attachments`, fd);
      } catch { /* non-blocking — event already saved */ }
    }
  };

  /* ─── Submit for Approval ─── */
  const handleSubmitForApproval = async () => {
    if (!isEdit) { setError('Save the event first before submitting for approval.'); return; }
    setSaving(true); setError(''); setSuccess('');
    try {
      const res = await api.post(`/events/${id}/submit`);
      setSuccess(res.message || 'Submitted for Super Admin approval!');
    } catch (e) { setError(e?.message || 'Failed to submit for approval.'); }
    finally { setSaving(false); }
  };

  /* ─── Delete event ─── */
  const handleDelete = async () => {
    try {
      await api.delete(`/events/${id}`);
      navigate(listPath, { replace: true });
    } catch {
      setError('Failed to delete event.');
      setDeleteConfirm(false);
    }
  };

  /* ─── Save ─── */
  const handleSubmit = async (e, statusOverride) => {
    if (e) e.preventDefault();
    if (!form.title || !form.date) { setError('Title and date are required.'); return; }
    setSaving(true); setError(''); setSuccess('');

    try {
      const payload = {
        ...form,
        status:   statusOverride || form.status,
        capacity: form.capacity || 0,
        featured: form.featured ? 'true' : 'false',
        banner:   banner?.url || '',
        gallery:  JSON.stringify(gallery),
      };

      if (isEdit) {
        await api.put(`/events/${id}`, payload);
        if (statusOverride) setForm(p => ({ ...p, status: statusOverride }));
        setSuccess('Event saved successfully!');
      } else {
        const res   = await api.post('/events', payload);
        const newId = res.data.id;
        if (pendingFiles.length) await uploadPendingFiles(newId);
        setSuccess(`Event created!${pendingFiles.length ? ` ${pendingFiles.length} file(s) uploaded.` : ''} Redirecting…`);
        setTimeout(() => navigate(`${listPath}/${newId}/edit`), 1200);
        return;
      }
    } catch (err) {
      setError(err?.message || 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  /* ─── Gallery helpers ─── */
  const addGalleryFromMedia = async (files) => {
    const urls = (Array.isArray(files) ? files : [files]).map(f => f.url);
    const next = [...gallery, ...urls.filter(u => !gallery.includes(u))];
    setGallery(next);
    if (isEdit) {
      try { await api.post(`/events/${id}/gallery`, { urls }); }
      catch { /* non-blocking */ }
    }
  };

  const removeGalleryImage = async (imgUrl) => {
    setGallery(prev => prev.filter(u => u !== imgUrl));
    if (isEdit) {
      try { await api.delete(`/events/${id}/gallery`, { data: { imageUrl: imgUrl } }); }
      catch { /* non-blocking */ }
    }
  };

  if (loading) return <div className="cms-loading"><div className="admin-boot-spinner" /><p>Loading event…</p></div>;

  const totalAttachments = attachments.length + pendingFiles.length;

  return (
    <div className="cms-editor-page">
      {/* Top bar */}
      <div className="cms-editor-topbar">
        <Link to={listPath} className="cms-back-btn">
          <ArrowLeft size={16} /> Events
        </Link>
        <h2 className="cms-editor-title">{isEdit ? 'Edit Event' : 'New Event'}</h2>
        <div className="cms-editor-actions">
          {isEdit && (
            <button type="button" className="cms-delete-btn" onClick={() => setDeleteConfirm(true)}>
              <Trash2 size={14} /> Delete
            </button>
          )}
          <button type="button" className="cms-save-draft-btn" onClick={e => handleSubmit(e, 'draft')} disabled={saving}>
            <Save size={14} /> {saving ? 'Saving…' : 'Save Draft'}
          </button>
          {isStaff ? (
            <button type="button" className="cms-publish-btn" style={{ background: '#d97706' }}
              onClick={handleSubmitForApproval} disabled={saving || !isEdit}>
              <SendHorizontal size={14} /> Submit for Approval
            </button>
          ) : (
            <button type="button" className="cms-publish-btn" onClick={e => handleSubmit(e, 'published')} disabled={saving}>
              <Globe size={14} /> {saving ? 'Saving…' : 'Publish'}
            </button>
          )}
        </div>
      </div>

      {error   && <div className="cms-alert-error">{error}</div>}
      {success && <div className="cms-alert-success">{success}</div>}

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
              This event was rejected by the Super Admin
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

      <form id="evForm" onSubmit={e => handleSubmit(e)} className="cms-editor-layout">
        {/* ── Left — main content ── */}
        <div className="cms-editor-main">

          {/* Title + Description */}
          <div className="cms-card">
            <div className="cms-field">
              <label className="cms-label">Event Title *</label>
              <input
                className="cms-input cms-input-lg"
                placeholder="e.g. iTrainKids Summer Coding Bootcamp 2025"
                value={form.title}
                onChange={e => set('title', e.target.value)}
                required
              />
            </div>
            <div className="cms-field">
              <label className="cms-label">Description</label>
              <RichTextEditor
                value={form.description}
                onChange={val => set('description', val)}
                placeholder="Describe what attendees will experience, learn, and take away…"
                minHeight={280}
              />
            </div>
          </div>

          {/* Date & Time */}
          <div className="cms-card">
            <h3 className="cms-card-title">Date &amp; Time</h3>
            <div className="cms-row-3">
              <div className="cms-field">
                <label className="cms-label">Date *</label>
                <input className="cms-input" type="date" value={form.date} onChange={e => set('date', e.target.value)} required />
              </div>
              <div className="cms-field">
                <label className="cms-label">Start Time</label>
                <input className="cms-input" type="time" value={form.time} onChange={e => set('time', e.target.value)} />
              </div>
              <div className="cms-field">
                <label className="cms-label">End Time</label>
                <input className="cms-input" type="time" value={form.endTime} onChange={e => set('endTime', e.target.value)} />
              </div>
            </div>
          </div>

          {/* Gallery */}
          <div className="cms-card">
            <div className="cms-card-hdr-row">
              <h3 className="cms-card-title">Event Gallery</h3>
              <button type="button" className="cms-mini-btn" onClick={() => setShowGallery(true)}>
                <Plus size={13} /> Add from Library
              </button>
            </div>
            {gallery.length === 0 ? (
              <div className="cms-gallery-empty" onClick={() => setShowGallery(true)}>
                <ImageIcon size={28} style={{ opacity: 0.3 }} />
                <p>No gallery images yet — click "Add from Library" or upload to Media Library first.</p>
              </div>
            ) : (
              <div className="cms-gallery-grid">
                {gallery.map((url, i) => (
                  <div key={i} className="cms-gallery-item">
                    <img src={`${API_BASE}${url}`} alt="" />
                    <button type="button" className="cms-gallery-del" onClick={() => removeGalleryImage(url)}>
                      <X size={12} />
                    </button>
                  </div>
                ))}
                <div className="cms-gallery-add" onClick={() => setShowGallery(true)}><Plus size={20} /></div>
              </div>
            )}
          </div>

          {/* Attachments */}
          <div className="cms-card">
            <div className="cms-card-hdr-row">
              <h3 className="cms-card-title">
                <Paperclip size={15} style={{ marginRight: 6 }} />
                Attachments
                {totalAttachments > 0 && (
                  <span style={{ marginLeft: 8, background: 'var(--itk-blue, #4f46e5)', color: '#fff', borderRadius: 20, padding: '1px 8px', fontSize: '.7rem' }}>
                    {totalAttachments}
                  </span>
                )}
              </h3>
              <button
                type="button"
                className="cms-mini-btn"
                onClick={() => attachInputRef.current?.click()}
                disabled={attachUploading}
              >
                {attachUploading
                  ? <><div className="admin-boot-spinner" style={{ width: 12, height: 12 }} /> Uploading…</>
                  : <><Upload size={13} /> Upload Files</>
                }
              </button>
            </div>

            {/* Saved attachments (edit mode) */}
            {attachments.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: pendingFiles.length ? 12 : 0 }}>
                {attachments.map(att => (
                  <div key={att.id} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    background: 'var(--cms-field-bg, #f8f9fa)', borderRadius: 8,
                    padding: '8px 12px', border: '1px solid var(--cms-border, #e2e8f0)',
                  }}>
                    <span style={{ flexShrink: 0 }}>
                      <AttachIcon mime={att.mime_type} />
                    </span>
                    <span style={{ flex: 1, fontSize: '.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                      title={att.original_name}>
                      {att.original_name}
                    </span>
                    <span style={{ fontSize: '.72rem', color: '#94a3b8', flexShrink: 0 }}>
                      {formatBytes(att.file_size_bytes)}
                    </span>
                    <a
                      href={`${API_BASE}${att.file_url}`}
                      target="_blank"
                      rel="noreferrer"
                      className="cms-mini-btn"
                      style={{ flexShrink: 0 }}
                    >
                      <Download size={12} />
                    </a>
                    <button
                      type="button"
                      className="cms-mini-btn red"
                      style={{ flexShrink: 0 }}
                      onClick={() => handleDeleteAttachment(att.id)}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Pending files (queued for upload on save — create mode) */}
            {pendingFiles.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {!isEdit && (
                  <p style={{ fontSize: '.74rem', color: '#f59e0b', marginBottom: 4 }}>
                    ⏳ {pendingFiles.length} file(s) will be uploaded when you save the event.
                  </p>
                )}
                {pendingFiles.map((f, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    background: '#fef3c733', borderRadius: 8,
                    padding: '8px 12px', border: '1px solid #fbbf2444',
                  }}>
                    <Paperclip size={14} style={{ color: '#f59e0b', flexShrink: 0 }} />
                    <span style={{ flex: 1, fontSize: '.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {f.name}
                    </span>
                    <span style={{ fontSize: '.72rem', color: '#94a3b8', flexShrink: 0 }}>
                      {formatBytes(f.size)}
                    </span>
                    <button
                      type="button"
                      className="cms-mini-btn"
                      style={{ flexShrink: 0 }}
                      onClick={() => removePending(i)}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {totalAttachments === 0 && !attachUploading && (
              <div
                style={{ textAlign: 'center', padding: '20px 12px', cursor: 'pointer', borderRadius: 8, border: '1px dashed var(--cms-border, #e2e8f0)' }}
                onClick={() => attachInputRef.current?.click()}
              >
                <Paperclip size={24} style={{ opacity: 0.3, display: 'block', margin: '0 auto 8px' }} />
                <p style={{ fontSize: '.8rem', opacity: 0.6 }}>
                  Upload PDFs, images, documents, spreadsheets, videos…
                </p>
              </div>
            )}

            <input
              ref={attachInputRef}
              type="file"
              multiple
              accept={ACCEPTED}
              style={{ display: 'none' }}
              onChange={handleAttachFiles}
            />
          </div>
        </div>

        {/* ── Right — sidebar ── */}
        <div className="cms-editor-sidebar">

          {/* Status */}
          <div className="cms-card">
            <h3 className="cms-card-title">Status</h3>
            {isStaff && (
              <p style={{ fontSize: 12, color: '#92400e', marginBottom: 8, padding: '6px 10px', background: '#fffbeb', borderRadius: 6, border: '1px solid #fde68a' }}>
                Save as draft, then use "Submit for Approval" to request publishing.
              </p>
            )}
            <div className="cms-sel-wrap" style={{ marginBottom: 10 }}>
              <select className="cms-sel" value={form.status} onChange={e => set('status', e.target.value)} disabled={isStaff}>
                <option value="draft">Draft</option>
                {!isStaff && <option value="published">Published</option>}
                {!isStaff && <option value="unpublished">Unpublished</option>}
              </select>
            </div>
            <label className="cms-check-row">
              <input type="checkbox" checked={form.featured} onChange={e => set('featured', e.target.checked)} />
              <span><Star size={13} style={{ marginRight: 5 }} />Featured Event</span>
            </label>
          </div>

          {/* Banner */}
          <div className="cms-card">
            <h3 className="cms-card-title">Event Banner</h3>
            {banner ? (
              <div className="cms-banner-preview">
                <img src={`${API_BASE}${banner.url}`} alt="Banner" />
                <div className="cms-banner-actions">
                  <button type="button" className="cms-mini-btn" onClick={() => setShowBanner(true)}>Library</button>
                  <button type="button" className="cms-mini-btn" onClick={() => bannerInputRef.current?.click()}>
                    <Upload size={11} /> Upload
                  </button>
                  <button type="button" className="cms-mini-btn red" onClick={() => setBanner(null)}>Remove</button>
                </div>
              </div>
            ) : (
              <div>
                <div className="cms-media-placeholder" style={{ marginBottom: 8 }} onClick={() => setShowBanner(true)}>
                  {bannerUpload
                    ? <><div className="admin-boot-spinner" style={{ width: 24, height: 24 }} /><p>Uploading…</p></>
                    : <><ImageIcon size={28} style={{ opacity: 0.3 }} /><p>Choose from media library</p></>
                  }
                </div>
                <button
                  type="button"
                  className="cms-mini-btn"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => bannerInputRef.current?.click()}
                  disabled={bannerUpload}
                >
                  <Upload size={13} /> Upload Image Directly
                </button>
              </div>
            )}
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleBannerFile}
            />
          </div>

          {/* Location */}
          <div className="cms-card">
            <h3 className="cms-card-title">Location</h3>
            <div className="cms-field">
              <label className="cms-label">Venue / Address</label>
              <input
                className="cms-input"
                placeholder="e.g. KLCC Convention Centre, Hall 3"
                value={form.venue}
                onChange={e => set('venue', e.target.value)}
              />
            </div>
          </div>

          {/* Registration */}
          <div className="cms-card">
            <h3 className="cms-card-title">Registration</h3>
            <div className="cms-field">
              <label className="cms-label">Registration Link</label>
              <div className="cms-input-icon-wrap">
                <input
                  className="cms-input"
                  type="url"
                  placeholder="https://forms.example.com/…"
                  value={form.registrationLink}
                  onChange={e => set('registrationLink', e.target.value)}
                />
                {form.registrationLink && (
                  <a href={form.registrationLink} target="_blank" rel="noreferrer" className="cms-input-link-icon">
                    <ExternalLink size={13} />
                  </a>
                )}
              </div>
            </div>
            <div className="cms-field">
              <label className="cms-label">Capacity (0 = unlimited)</label>
              <input
                className="cms-input" type="number" min="0"
                placeholder="0"
                value={form.capacity}
                onChange={e => set('capacity', e.target.value)}
              />
            </div>
          </div>
        </div>
      </form>

      {/* Media pickers */}
      <MediaPickerModal
        open={showBanner}
        onClose={() => setShowBanner(false)}
        onSelect={file => setBanner({ url: file.url })}
        accept="image"
      />
      <MediaPickerModal
        open={showGallery}
        onClose={() => setShowGallery(false)}
        onSelect={addGalleryFromMedia}
        multiple
        accept="image"
      />

      {deleteConfirm && (
        <div className="cms-confirm-overlay" onClick={() => setDeleteConfirm(false)}>
          <div className="cms-confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="cms-confirm-icon" style={{ color: '#ef4444', fontSize: 32 }}>
              <Trash2 size={32} />
            </div>
            <h3>Delete Event?</h3>
            <p>"{form.title}" will be permanently deleted. This cannot be undone.</p>
            <div className="cms-confirm-actions">
              <button className="cms-confirm-cancel" onClick={() => setDeleteConfirm(false)}>Cancel</button>
              <button className="cms-confirm-del" onClick={handleDelete}>Delete Event</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
