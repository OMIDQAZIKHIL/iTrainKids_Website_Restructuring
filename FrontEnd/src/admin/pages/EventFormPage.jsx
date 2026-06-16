import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Save, Globe, Image as ImageIcon,
  Plus, X, ExternalLink, Star, Upload, Trash2,
} from 'lucide-react';
import adminApi from '../utils/adminApi';
import RichTextEditor   from '../components/cms/RichTextEditor';
import MediaPickerModal from '../components/cms/MediaPickerModal';

const EMPTY = {
  title: '', description: '', date: '', time: '', endTime: '',
  venue: '', registrationLink: '', status: 'draft',
  featured: false, capacity: '',
};

const API_BASE = 'http://localhost:5000';

export default function EventFormPage() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const isEdit   = Boolean(id);

  const [form,         setForm]         = useState(EMPTY);
  const [banner,       setBanner]       = useState(null);   // { url: '/uploads/...' }
  const [gallery,      setGallery]      = useState([]);     // string[] of URLs
  const [loading,      setLoading]      = useState(isEdit);
  const [saving,       setSaving]       = useState(false);
  const [error,        setError]        = useState('');
  const [success,      setSuccess]      = useState('');
  const [showBanner,   setShowBanner]   = useState(false);
  const [showGallery,  setShowGallery]  = useState(false);
  const [bannerUpload, setBannerUpload] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const bannerInputRef = useRef(null);

  useEffect(() => {
    if (!isEdit) return;
    adminApi.get(`/events/${id}`)
      .then(res => {
        const ev = res.data.data;
        setForm({
          title:            ev.title            || '',
          description:      ev.description      || '',
          date:             ev.date             || '',
          time:             ev.time             || '',
          endTime:          ev.endTime          || '',
          venue:            ev.venue            || '',
          registrationLink: ev.registrationLink || '',
          status:           ev.status           || 'draft',
          featured:         ev.featured         || false,
          capacity:         ev.capacity         || '',
        });
        if (ev.banner)  setBanner({ url: ev.banner });
        if (ev.gallery) setGallery(ev.gallery);
      })
      .catch(() => setError('Failed to load event.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const set = (key, val) => setForm(p => ({ ...p, [key]: val }));

  /* ─── Direct file upload for banner ─── */
  const handleBannerFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerUpload(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'events');
      const res = await adminApi.post('/media', fd);
      setBanner({ url: res.data.data.url });
    } catch {
      setError('Banner upload failed. Check file type (image only).');
    } finally {
      setBannerUpload(false);
      if (bannerInputRef.current) bannerInputRef.current.value = '';
    }
  };

  /* ─── Delete handler ─── */
  const handleDelete = async () => {
    try {
      await adminApi.delete(`/events/${id}`);
      navigate('/admin/events', { replace: true });
    } catch {
      setError('Failed to delete event.');
      setDeleteConfirm(false);
    }
  };

  /* ─── Save handler ─── */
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
        // Always send banner URL (fix: was incorrectly filtered out before)
        banner:  banner?.url || '',
        // Send gallery as JSON string so multer/express.json can parse it
        gallery: JSON.stringify(gallery),
      };

      if (isEdit) {
        await adminApi.put(`/events/${id}`, payload);
        if (statusOverride) setForm(p => ({ ...p, status: statusOverride }));
        setSuccess('Event saved successfully!');
      } else {
        const res = await adminApi.post('/events', payload);
        const newId = res.data.data.id;
        setSuccess('Event created! Redirecting to edit…');
        setTimeout(() => navigate(`/admin/events/${newId}/edit`), 1200);
        return;
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to save event.');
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
      try {
        await adminApi.post(`/events/${id}/gallery`, { urls });
      } catch { /* non-blocking */ }
    }
  };

  const removeGalleryImage = async (imgUrl) => {
    setGallery(prev => prev.filter(u => u !== imgUrl));
    if (isEdit) {
      try { await adminApi.delete(`/events/${id}/gallery`, { data: { imageUrl: imgUrl } }); }
      catch { /* non-blocking */ }
    }
  };

  if (loading) return <div className="cms-loading"><div className="admin-boot-spinner" /><p>Loading event…</p></div>;

  return (
    <div className="cms-editor-page">
      {/* Top bar */}
      <div className="cms-editor-topbar">
        <Link to="/admin/events" className="cms-back-btn">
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
            <Save size={14} /> Save Draft
          </button>
          <button type="button" className="cms-publish-btn" onClick={e => handleSubmit(e, 'published')} disabled={saving}>
            <Globe size={14} /> {saving ? 'Saving…' : 'Publish'}
          </button>
        </div>
      </div>

      {error   && <div className="cms-alert-error">{error}</div>}
      {success && <div className="cms-alert-success">{success}</div>}

      <form id="evForm" onSubmit={e => handleSubmit(e)} className="cms-editor-layout">
        {/* ── Left — main ── */}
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
        </div>

        {/* ── Right — sidebar ── */}
        <div className="cms-editor-sidebar">

          {/* Status */}
          <div className="cms-card">
            <h3 className="cms-card-title">Status</h3>
            <div className="cms-sel-wrap" style={{ marginBottom: 10 }}>
              <select className="cms-sel" value={form.status} onChange={e => set('status', e.target.value)}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="unpublished">Unpublished</option>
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
