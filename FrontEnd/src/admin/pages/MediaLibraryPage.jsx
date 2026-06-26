import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Upload, Search, Grid3x3, List, Trash2, Copy, X,
  Image, Film, FileText, File, FolderOpen, Eye, RefreshCw,
  ChevronDown,
} from 'lucide-react';
import { usePortalApi } from '../../shared/context/PortalApiContext';

const TYPE_ICONS  = { image: Image, video: Film, pdf: FileText, document: File };
const TYPE_COLORS = { image: '#0a55c5', video: '#ff0062', pdf: '#ea580c', document: '#01956a' };
const TYPE_BG     = { image: 'rgba(10,85,197,0.08)', video: 'rgba(255,0,98,0.08)', pdf: 'rgba(234,88,12,0.08)', document: 'rgba(1,149,106,0.08)' };

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024)            return `${bytes} B`;
  if (bytes < 1024 * 1024)    return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function PreviewPanel({ file, onClose, onDelete }) {
  const [copied, setCopied] = useState(false);
  if (!file) return null;

  const fullUrl = `http://localhost:5000${file.url}`;
  const Icon    = TYPE_ICONS[file.type] || File;

  const copyUrl = () => {
    navigator.clipboard.writeText(fullUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="ml-preview-panel">
      <div className="ml-preview-hdr">
        <h3>File Details</h3>
        <button type="button" className="ml-preview-close" onClick={onClose}><X size={16} /></button>
      </div>

      <div className="ml-preview-thumb">
        {file.type === 'image' ? (
          <img src={fullUrl} alt={file.originalName} />
        ) : (
          <div className="ml-preview-icon" style={{ background: TYPE_BG[file.type], color: TYPE_COLORS[file.type] }}>
            <Icon size={48} />
          </div>
        )}
      </div>

      <div className="ml-preview-meta">
        <div className="ml-meta-row"><span>Name</span><strong>{file.originalName}</strong></div>
        <div className="ml-meta-row"><span>Type</span><strong className="ml-type-badge" style={{ background: TYPE_BG[file.type], color: TYPE_COLORS[file.type] }}>{file.type.toUpperCase()}</strong></div>
        <div className="ml-meta-row"><span>Size</span><strong>{formatBytes(file.size)}</strong></div>
        <div className="ml-meta-row"><span>Folder</span><strong>{file.folder || 'root'}</strong></div>
        <div className="ml-meta-row"><span>Uploaded</span><strong>{formatDate(file.createdAt)}</strong></div>
      </div>

      <div className="ml-preview-url">
        <label>File URL</label>
        <div className="ml-url-row">
          <input readOnly value={fullUrl} />
          <button type="button" onClick={copyUrl} className={`ml-copy-btn${copied ? ' copied' : ''}`}>
            {copied ? '✓ Copied' : <><Copy size={12} /> Copy</>}
          </button>
        </div>
      </div>

      {file.type === 'image' && (
        <a href={fullUrl} target="_blank" rel="noreferrer" className="ml-preview-view-btn">
          <Eye size={14} /> View Full Size
        </a>
      )}

      <button type="button" className="ml-preview-delete-btn" onClick={() => onDelete(file)}>
        <Trash2 size={14} /> Delete File
      </button>
    </div>
  );
}

export default function MediaLibraryPage() {
  const api = usePortalApi();
  const [files,       setFiles]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [uploading,   setUploading]   = useState(false);
  const [uploadPct,   setUploadPct]   = useState(0);
  const [selected,    setSelected]    = useState(null);
  const [search,      setSearch]      = useState('');
  const [typeFilter,  setTypeFilter]  = useState('all');
  const [folderFilter,setFolderFilter]= useState('all');
  const [folders,     setFolders]     = useState([]);
  const [viewMode,    setViewMode]    = useState('grid'); // 'grid' | 'list'
  const [dragOver,    setDragOver]    = useState(false);
  const [error,       setError]       = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const fileInputRef  = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { limit: 200 };
      if (typeFilter   !== 'all') params.type   = typeFilter;
      if (folderFilter !== 'all') params.folder = folderFilter;
      if (search) params.search = search;
      const [filesRes, foldersRes] = await Promise.all([
        api.get('/media', { params }),
        api.get('/media/folders'),
      ]);
      setFiles(filesRes.data || []);
      setFolders(foldersRes.data || []);
    } catch {
      setError('Failed to load media files.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, folderFilter, search]);

  useEffect(() => { load(); }, [load]);

  const uploadFiles = async (fileList) => {
    if (!fileList.length) return;
    setUploading(true);
    setUploadPct(0);
    setError('');
    try {
      for (let i = 0; i < fileList.length; i++) {
        const fd = new FormData();
        fd.append('file', fileList[i]);
        fd.append('folder', folderFilter !== 'all' ? folderFilter : 'root');
        await api.post('/media', fd, {
          onUploadProgress: (e) => {
            const fileProgress = Math.round((e.loaded / e.total) * 100);
            setUploadPct(Math.round(((i + fileProgress / 100) / fileList.length) * 100));
          },
        });
      }
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || 'Upload failed. Check file type and size (max 50MB).');
    } finally {
      setUploading(false);
      setUploadPct(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = Array.from(e.dataTransfer.files);
    uploadFiles(dropped);
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await api.delete(`/media/${deleteConfirm.id}`);
      if (selected?.id === deleteConfirm.id) setSelected(null);
      await load();
    } catch {
      setError('Failed to delete file.');
    } finally {
      setDeleteConfirm(null);
    }
  };

  const Icon = selected ? (TYPE_ICONS[selected.type] || File) : null;

  return (
    <div className={`ml-page${selected ? ' has-preview' : ''}`}>

      {/* Upload zone */}
      <div
        className={`ml-drop-zone${dragOver ? ' drag-over' : ''}`}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef} type="file" multiple style={{ display: 'none' }}
          onChange={e => uploadFiles(Array.from(e.target.files || []))}
          accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx"
        />
        {uploading ? (
          <div className="ml-upload-progress">
            <div className="ml-upload-bar" style={{ width: `${uploadPct}%` }} />
            <span>Uploading… {uploadPct}%</span>
          </div>
        ) : (
          <>
            <Upload size={22} />
            <span><strong>Click to upload</strong> or drag &amp; drop files here</span>
            <span className="ml-drop-hint">Images, Videos, PDFs, Documents — max 50 MB each</span>
          </>
        )}
      </div>

      {error && <div className="ml-error">{error} <button onClick={() => setError('')}><X size={12} /></button></div>}

      {/* Toolbar */}
      <div className="ml-toolbar">
        <div className="ml-search-wrap">
          <Search size={14} className="ml-search-icon" />
          <input
            className="ml-search"
            placeholder="Search files…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="ml-filters">
          <div className="ml-sel-wrap">
            <select className="ml-sel" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
              <option value="all">All Types</option>
              <option value="image">Images</option>
              <option value="video">Videos</option>
              <option value="pdf">PDFs</option>
              <option value="document">Documents</option>
            </select>
            <ChevronDown size={12} className="ml-sel-arrow" />
          </div>

          {folders.length > 0 && (
            <div className="ml-sel-wrap">
              <select className="ml-sel" value={folderFilter} onChange={e => setFolderFilter(e.target.value)}>
                <option value="all">All Folders</option>
                {folders.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
              <ChevronDown size={12} className="ml-sel-arrow" />
            </div>
          )}
        </div>

        <div className="ml-view-toggle">
          <button className={`ml-view-btn${viewMode === 'grid' ? ' active' : ''}`} onClick={() => setViewMode('grid')}>
            <Grid3x3 size={15} />
          </button>
          <button className={`ml-view-btn${viewMode === 'list' ? ' active' : ''}`} onClick={() => setViewMode('list')}>
            <List size={15} />
          </button>
          <button className="ml-view-btn" onClick={load} title="Refresh"><RefreshCw size={14} /></button>
        </div>
      </div>

      {/* Count */}
      <p className="ml-count">{files.length} file{files.length !== 1 ? 's' : ''}</p>

      {/* Main area */}
      <div className="ml-main">
        {/* Grid / List */}
        <div className="ml-files-area">
          {loading ? (
            <div className="ml-empty"><div className="admin-boot-spinner" /><p>Loading…</p></div>
          ) : files.length === 0 ? (
            <div className="ml-empty">
              <FolderOpen size={48} style={{ opacity: 0.2 }} />
              <p style={{ marginTop: 12, color: 'var(--text-3)' }}>
                {search || typeFilter !== 'all' ? 'No files match your search.' : 'No files yet. Upload your first file above.'}
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="ml-grid">
              {files.map(file => {
                const FileIcon = TYPE_ICONS[file.type] || File;
                const isActive = selected?.id === file.id;
                return (
                  <div
                    key={file.id}
                    className={`ml-grid-item${isActive ? ' active' : ''}`}
                    onClick={() => setSelected(isActive ? null : file)}
                  >
                    <div className="ml-grid-thumb">
                      {file.type === 'image' ? (
                        <img src={`http://localhost:5000${file.url}`} alt={file.originalName} loading="lazy" />
                      ) : (
                        <div className="ml-grid-icon" style={{ background: TYPE_BG[file.type], color: TYPE_COLORS[file.type] }}>
                          <FileIcon size={28} />
                        </div>
                      )}
                      <div className="ml-grid-overlay">
                        <button
                          type="button"
                          className="ml-grid-del"
                          onClick={e => { e.stopPropagation(); setDeleteConfirm(file); }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                    <div className="ml-grid-info">
                      <p className="ml-grid-name">{file.originalName}</p>
                      <p className="ml-grid-size">{formatBytes(file.size)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* List view */
            <div className="ml-list">
              <div className="ml-list-head">
                <span>Name</span><span>Type</span><span>Size</span><span>Folder</span><span>Date</span><span></span>
              </div>
              {files.map(file => {
                const FileIcon = TYPE_ICONS[file.type] || File;
                const isActive = selected?.id === file.id;
                return (
                  <div
                    key={file.id}
                    className={`ml-list-row${isActive ? ' active' : ''}`}
                    onClick={() => setSelected(isActive ? null : file)}
                  >
                    <span className="ml-list-name">
                      <span className="ml-list-icon" style={{ background: TYPE_BG[file.type], color: TYPE_COLORS[file.type] }}>
                        <FileIcon size={14} />
                      </span>
                      {file.originalName}
                    </span>
                    <span>
                      <span className="ml-type-pill" style={{ background: TYPE_BG[file.type], color: TYPE_COLORS[file.type] }}>
                        {file.type}
                      </span>
                    </span>
                    <span>{formatBytes(file.size)}</span>
                    <span>{file.folder || 'root'}</span>
                    <span>{formatDate(file.createdAt)}</span>
                    <span>
                      <button
                        type="button"
                        className="ml-list-del"
                        onClick={e => { e.stopPropagation(); setDeleteConfirm(file); }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Preview panel */}
        {selected && (
          <PreviewPanel
            file={selected}
            onClose={() => setSelected(null)}
            onDelete={f => setDeleteConfirm(f)}
          />
        )}
      </div>

      {/* Delete confirm */}
      {deleteConfirm && (
        <div className="cms-confirm-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="cms-confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="cms-confirm-icon">🗑️</div>
            <h3>Delete File?</h3>
            <p>"{deleteConfirm.originalName}" will be permanently deleted. This cannot be undone.</p>
            <div className="cms-confirm-actions">
              <button className="cms-confirm-cancel" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="cms-confirm-del"    onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
