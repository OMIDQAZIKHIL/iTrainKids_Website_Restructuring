import React, { useState, useEffect, useCallback, useRef } from 'react';
import { X, Upload, Search, Image, Film, FileText, File, Check, FolderOpen } from 'lucide-react';
import { usePortalApi } from '../../../shared/context/PortalApiContext';

const TYPE_ICONS = { image: Image, video: Film, pdf: FileText, document: File };
const TYPE_LABELS = { image: 'Images', video: 'Videos', pdf: 'PDFs', document: 'Documents' };

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaPickerModal({ open, onClose, onSelect, multiple = false, accept = 'all' }) {
  const api = usePortalApi();
  const [files,       setFiles]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [uploading,   setUploading]   = useState(false);
  const [selected,    setSelected]    = useState([]);
  const [search,      setSearch]      = useState('');
  const [typeFilter,  setTypeFilter]  = useState(accept === 'all' ? 'all' : accept);
  const [error,       setError]       = useState('');
  const fileInputRef  = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 200 };
      if (typeFilter !== 'all') params.type = typeFilter;
      if (search) params.search = search;
      const res = await api.get('/media', { params });
      setFiles(res.data || []);
    } catch {
      setError('Failed to load media.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, search]);

  useEffect(() => { if (open) { setSelected([]); load(); } }, [open, load]);

  const handleUpload = async (e) => {
    const fileList = Array.from(e.target.files || []);
    if (!fileList.length) return;
    setUploading(true);
    setError('');
    try {
      for (const file of fileList) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folder', 'root');
        await api.post('/media', fd);
      }
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const toggleSelect = (file) => {
    if (!multiple) {
      setSelected([file]);
      return;
    }
    setSelected(prev =>
      prev.find(f => f.id === file.id)
        ? prev.filter(f => f.id !== file.id)
        : [...prev, file]
    );
  };

  const handleConfirm = () => {
    if (!selected.length) return;
    onSelect(multiple ? selected : selected[0]);
    onClose();
  };

  if (!open) return null;

  return (
    <div className="mpk-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="mpk-modal">
        {/* Header */}
        <div className="mpk-header">
          <div className="mpk-header-left">
            <FolderOpen size={18} />
            <h2>Media Library</h2>
            {selected.length > 0 && (
              <span className="mpk-sel-count">{selected.length} selected</span>
            )}
          </div>
          <div className="mpk-header-right">
            <button
              type="button"
              className="mpk-upload-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              <Upload size={14} />
              {uploading ? 'Uploading…' : 'Upload Files'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              style={{ display: 'none' }}
              onChange={handleUpload}
              accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx"
            />
            <button type="button" className="mpk-close" onClick={onClose}><X size={18} /></button>
          </div>
        </div>

        {/* Filters */}
        <div className="mpk-filters">
          <div className="mpk-search-wrap">
            <Search size={14} className="mpk-search-icon" />
            <input
              className="mpk-search"
              placeholder="Search files…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="mpk-type-tabs">
            {['all', 'image', 'video', 'pdf', 'document'].map(t => (
              <button
                key={t}
                type="button"
                className={`mpk-type-tab${typeFilter === t ? ' active' : ''}`}
                onClick={() => setTypeFilter(t)}
              >
                {t === 'all' ? 'All' : TYPE_LABELS[t]}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="mpk-body">
          {error && <p className="mpk-error">{error}</p>}
          {loading ? (
            <div className="mpk-empty"><div className="admin-boot-spinner" /></div>
          ) : files.length === 0 ? (
            <div className="mpk-empty">
              <Upload size={40} style={{ opacity: 0.3 }} />
              <p>No files yet. Upload some files to get started.</p>
            </div>
          ) : (
            <div className="mpk-grid">
              {files.map(file => {
                const isSelected = selected.find(s => s.id === file.id);
                const Icon = TYPE_ICONS[file.type] || File;
                return (
                  <div
                    key={file.id}
                    className={`mpk-item${isSelected ? ' selected' : ''}`}
                    onClick={() => toggleSelect(file)}
                  >
                    {/* Preview */}
                    <div className="mpk-preview">
                      {file.type === 'image' ? (
                        <img src={`http://localhost:5000${file.url}`} alt={file.originalName} loading="lazy" />
                      ) : (
                        <div className="mpk-file-icon"><Icon size={32} /></div>
                      )}
                      {isSelected && (
                        <div className="mpk-check"><Check size={14} /></div>
                      )}
                    </div>
                    <div className="mpk-item-info">
                      <p className="mpk-item-name">{file.originalName}</p>
                      <p className="mpk-item-meta">{formatBytes(file.size)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mpk-footer">
          <p className="mpk-footer-count">{files.length} file{files.length !== 1 ? 's' : ''}</p>
          <div className="mpk-footer-actions">
            <button type="button" className="mpk-cancel" onClick={onClose}>Cancel</button>
            <button
              type="button"
              className="mpk-confirm"
              onClick={handleConfirm}
              disabled={!selected.length}
            >
              {multiple
                ? `Insert ${selected.length || ''} File${selected.length !== 1 ? 's' : ''}`
                : 'Select File'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
