import React, { useState, useEffect, useCallback } from 'react';
import {
  Globe, MapPin, Plus, Edit2, Trash2, RefreshCw,
  CheckCircle, XCircle, AlertCircle, X, Users,
} from 'lucide-react';
import adminApi from '../utils/adminApi';

function Badge({ active }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '2px 9px', borderRadius: 20, fontSize: 11, fontWeight: 700,
      background: active ? '#d1fae5' : '#f3f4f6',
      color: active ? '#065f46' : '#6b7280',
    }}>
      <span style={{
        width: 5, height: 5, borderRadius: '50%',
        background: active ? '#10b981' : '#9ca3af', flexShrink: 0,
      }} />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(6,21,40,0.55)', backdropFilter: 'blur(3px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div style={{
        background: '#fff', borderRadius: 14, width: '100%', maxWidth: 460,
        boxShadow: '0 20px 60px rgba(0,0,0,0.22)', overflow: 'hidden',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 22px 14px', borderBottom: '1px solid #f1f5f9',
        }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>{title}</h3>
          <button onClick={onClose} style={{
            width: 30, height: 30, borderRadius: 7, border: '1px solid #e2e8f0',
            background: '#f8fafc', cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center', color: '#64748b',
          }}><X size={14} /></button>
        </div>
        <div style={{ padding: '18px 22px 22px' }}>{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 5, color: '#374151' }}>
        {label}
      </label>
      {children}
    </div>
  );
}

const inputStyle = {
  width: '100%', padding: '9px 12px', borderRadius: 7,
  border: '1.5px solid #e2e8f0', fontSize: 13, boxSizing: 'border-box',
  outline: 'none',
};

export default function BranchManagementPage() {
  const [countries,        setCountries]        = useState([]);
  const [branches,         setBranches]         = useState([]);
  const [loading,          setLoading]          = useState(false);
  const [error,            setError]            = useState('');
  const [selectedCountry,  setSelectedCountry]  = useState(null);

  // Country modal state
  const [countryModal, setCountryModal] = useState(null); // null | { mode: 'create'|'edit', data? }
  const [countryForm,  setCountryForm]  = useState({ name: '', code: '', sort_order: 0 });
  const [countryErr,   setCountryErr]   = useState('');
  const [countrySaving, setCountrySaving] = useState(false);

  // Branch modal state
  const [branchModal,  setBranchModal]  = useState(null); // null | { mode: 'create'|'edit', data? }
  const [branchForm,   setBranchForm]   = useState({ name: '', sort_order: 0 });
  const [branchErr,    setBranchErr]    = useState('');
  const [branchSaving, setBranchSaving] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'country'|'branch', item }
  const [deleting,     setDeleting]     = useState(false);
  const [deleteErr,    setDeleteErr]    = useState('');

  const [flash, setFlash] = useState('');

  const showFlash = (msg) => {
    setFlash(msg);
    setTimeout(() => setFlash(''), 3000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [cr, br] = await Promise.all([
        adminApi.get('/branch-management'),
        adminApi.get('/branch-management/branches'),
      ]);
      setCountries(cr.data || []);
      setBranches(br.data || []);
    } catch (e) {
      setError(e?.message || 'Failed to load data.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // ── Country actions ──────────────────────────────────────────
  const openCreateCountry = () => {
    setCountryForm({ name: '', code: '', sort_order: 0 });
    setCountryErr(''); setCountryModal({ mode: 'create' });
  };
  const openEditCountry = (c) => {
    setCountryForm({ name: c.name, code: c.code, sort_order: c.sort_order, is_active: c.is_active });
    setCountryErr(''); setCountryModal({ mode: 'edit', data: c });
  };
  const saveCountry = async (e) => {
    e.preventDefault(); setCountryErr('');
    setCountrySaving(true);
    try {
      if (countryModal.mode === 'create') {
        await adminApi.post('/branch-management', countryForm);
        showFlash('Country created.');
      } else {
        await adminApi.put(`/branch-management/${countryModal.data.id}`, countryForm);
        showFlash('Country updated.');
      }
      setCountryModal(null);
      loadAll();
    } catch (e) { setCountryErr(e?.message || 'Failed to save country.'); }
    finally { setCountrySaving(false); }
  };
  const toggleCountryActive = async (c) => {
    try {
      await adminApi.put(`/branch-management/${c.id}`, { is_active: c.is_active ? 0 : 1 });
      showFlash(`Country ${c.is_active ? 'deactivated' : 'activated'}.`);
      loadAll();
    } catch (e) { setError(e?.message || 'Failed to update country.'); }
  };

  // ── Branch actions ───────────────────────────────────────────
  const openCreateBranch = () => {
    setBranchForm({ name: '', sort_order: 0 });
    setBranchErr(''); setBranchModal({ mode: 'create' });
  };
  const openEditBranch = (b) => {
    setBranchForm({ name: b.name, sort_order: b.sort_order, is_active: b.is_active });
    setBranchErr(''); setBranchModal({ mode: 'edit', data: b });
  };
  const saveBranch = async (e) => {
    e.preventDefault(); setBranchErr('');
    setBranchSaving(true);
    try {
      if (branchModal.mode === 'create') {
        await adminApi.post('/branch-management/branches', { ...branchForm, country_id: selectedCountry.id });
        showFlash('Branch created.');
      } else {
        await adminApi.put(`/branch-management/branches/${branchModal.data.id}`, branchForm);
        showFlash('Branch updated.');
      }
      setBranchModal(null);
      loadAll();
    } catch (e) { setBranchErr(e?.message || 'Failed to save branch.'); }
    finally { setBranchSaving(false); }
  };
  const toggleBranchActive = async (b) => {
    try {
      await adminApi.put(`/branch-management/branches/${b.id}`, { is_active: b.is_active ? 0 : 1 });
      showFlash(`Branch ${b.is_active ? 'deactivated' : 'activated'}.`);
      loadAll();
    } catch (e) { setError(e?.message || 'Failed to update branch.'); }
  };

  // ── Delete ───────────────────────────────────────────────────
  const confirmDelete = async () => {
    setDeleting(true); setDeleteErr('');
    try {
      if (deleteTarget.type === 'country') {
        await adminApi.delete(`/branch-management/${deleteTarget.item.id}`);
        if (selectedCountry?.id === deleteTarget.item.id) setSelectedCountry(null);
        showFlash('Country deleted.');
      } else {
        await adminApi.delete(`/branch-management/branches/${deleteTarget.item.id}`);
        showFlash('Branch deleted.');
      }
      setDeleteTarget(null);
      loadAll();
    } catch (e) { setDeleteErr(e?.message || 'Failed to delete.'); }
    finally { setDeleting(false); }
  };

  const countryBranches = branches.filter(b => b.country_id === selectedCountry?.id);

  const cardStyle = {
    background: '#fff', borderRadius: 12,
    border: '1px solid #e2e8f0',
    boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
    overflow: 'hidden',
  };
  const hdrStyle = {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '14px 18px', borderBottom: '1px solid #f1f5f9',
  };
  const btnPrimary = {
    display: 'flex', alignItems: 'center', gap: 6,
    background: '#1e40af', color: '#fff', border: 'none',
    borderRadius: 7, padding: '7px 14px', cursor: 'pointer',
    fontWeight: 700, fontSize: 12,
  };
  const btnIcon = (color = '#374151') => ({
    width: 28, height: 28, borderRadius: 6, border: '1px solid #e2e8f0',
    background: '#f8fafc', cursor: 'pointer', display: 'flex',
    alignItems: 'center', justifyContent: 'center', color,
  });

  return (
    <div className="cms-page">
      <div className="cms-page-hdr">
        <div>
          <h1 className="cms-page-title">Branch Management</h1>
          <p className="cms-page-sub">Manage countries and branches for staff assignment</p>
        </div>
        <button onClick={loadAll} style={{ ...btnPrimary, background: '#f1f5f9', color: '#374151' }} disabled={loading}>
          <RefreshCw size={13} className={loading ? 'spin' : ''} /> Refresh
        </button>
      </div>

      {flash && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16,
          padding: '10px 16px', borderRadius: 8,
          background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d', fontSize: 13,
        }}>
          <CheckCircle size={15} />{flash}
        </div>
      )}
      {error && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16,
          padding: '10px 16px', borderRadius: 8,
          background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13,
        }}>
          <AlertCircle size={15} />{error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }}>

        {/* ── Countries ──────────────────────────────────────── */}
        <div style={cardStyle}>
          <div style={hdrStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Globe size={16} style={{ color: '#1e40af' }} />
              <span style={{ fontWeight: 800, fontSize: 14, color: '#0f172a' }}>Countries</span>
              <span style={{
                padding: '1px 8px', borderRadius: 12, fontSize: 11,
                background: '#eff6ff', color: '#1e40af', fontWeight: 700,
              }}>{countries.length}</span>
            </div>
            <button onClick={openCreateCountry} style={btnPrimary}>
              <Plus size={13} /> Add Country
            </button>
          </div>

          {loading && !countries.length ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}>
              <div className="admin-boot-spinner" />
            </div>
          ) : countries.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
              No countries yet. Add one to get started.
            </div>
          ) : (
            <div>
              {countries.map(c => (
                <div
                  key={c.id}
                  onClick={() => setSelectedCountry(c)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '11px 18px', cursor: 'pointer',
                    borderBottom: '1px solid #f8fafc',
                    background: selectedCountry?.id === c.id ? '#eff6ff' : 'transparent',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => { if (selectedCountry?.id !== c.id) e.currentTarget.style.background = '#f8fafc'; }}
                  onMouseLeave={e => { if (selectedCountry?.id !== c.id) e.currentTarget.style.background = 'transparent'; }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <span style={{
                      width: 32, height: 22, borderRadius: 4,
                      background: '#f1f5f9', border: '1px solid #e2e8f0',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 10, fontWeight: 800, color: '#475569', flexShrink: 0,
                    }}>{c.code}</span>
                    <div>
                      <span style={{ fontWeight: 600, fontSize: 13, color: '#0f172a' }}>{c.name}</span>
                      <span style={{ display: 'block', fontSize: 11, color: '#9ca3af' }}>
                        {c.branch_count} {c.branch_count === 1 ? 'branch' : 'branches'}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Badge active={c.is_active} />
                    <button
                      onClick={e => { e.stopPropagation(); openEditCountry(c); }}
                      style={btnIcon()}
                      title="Edit"
                    ><Edit2 size={12} /></button>
                    <button
                      onClick={e => { e.stopPropagation(); toggleCountryActive(c); }}
                      style={btnIcon(c.is_active ? '#c2410c' : '#15803d')}
                      title={c.is_active ? 'Deactivate' : 'Activate'}
                    >{c.is_active ? <XCircle size={12} /> : <CheckCircle size={12} />}</button>
                    <button
                      onClick={e => { e.stopPropagation(); setDeleteErr(''); setDeleteTarget({ type: 'country', item: c }); }}
                      style={btnIcon('#b91c1c')}
                      title="Delete"
                    ><Trash2 size={12} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Branches ───────────────────────────────────────── */}
        <div style={cardStyle}>
          <div style={hdrStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <MapPin size={16} style={{ color: '#1e40af' }} />
              <span style={{ fontWeight: 800, fontSize: 14, color: '#0f172a' }}>
                {selectedCountry ? `${selectedCountry.name} — Branches` : 'Branches'}
              </span>
              {selectedCountry && (
                <span style={{
                  padding: '1px 8px', borderRadius: 12, fontSize: 11,
                  background: '#eff6ff', color: '#1e40af', fontWeight: 700,
                }}>{countryBranches.length}</span>
              )}
            </div>
            {selectedCountry && (
              <button onClick={openCreateBranch} style={btnPrimary}>
                <Plus size={13} /> Add Branch
              </button>
            )}
          </div>

          {!selectedCountry ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
              <Globe size={28} style={{ color: '#d1d5db', marginBottom: 10 }} />
              <p style={{ margin: 0 }}>Select a country to manage its branches</p>
            </div>
          ) : loading && !countryBranches.length ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}>
              <div className="admin-boot-spinner" />
            </div>
          ) : countryBranches.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
              No branches for this country. Add one above.
            </div>
          ) : (
            <div>
              {countryBranches.map(b => (
                <div key={b.id} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '11px 18px', borderBottom: '1px solid #f8fafc',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 8, background: '#f1f5f9',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      <MapPin size={14} style={{ color: '#64748b' }} />
                    </div>
                    <div>
                      <span style={{ fontWeight: 600, fontSize: 13, color: '#0f172a' }}>{b.name}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#9ca3af', marginTop: 1 }}>
                        <Users size={10} /> {b.staff_count} staff
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Badge active={b.is_active} />
                    <button onClick={() => openEditBranch(b)} style={btnIcon()} title="Edit">
                      <Edit2 size={12} />
                    </button>
                    <button
                      onClick={() => toggleBranchActive(b)}
                      style={btnIcon(b.is_active ? '#c2410c' : '#15803d')}
                      title={b.is_active ? 'Deactivate' : 'Activate'}
                    >{b.is_active ? <XCircle size={12} /> : <CheckCircle size={12} />}</button>
                    <button
                      onClick={() => { setDeleteErr(''); setDeleteTarget({ type: 'branch', item: b }); }}
                      style={btnIcon('#b91c1c')}
                      title="Delete"
                    ><Trash2 size={12} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Country Modal ─────────────────────────────────────── */}
      {countryModal && (
        <Modal
          title={countryModal.mode === 'create' ? 'Add Country' : 'Edit Country'}
          onClose={() => setCountryModal(null)}
        >
          <form onSubmit={saveCountry}>
            {countryErr && (
              <div style={{
                padding: '9px 12px', borderRadius: 7, marginBottom: 14,
                background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13,
              }}>{countryErr}</div>
            )}
            <Field label="Country Name *">
              <input
                required value={countryForm.name}
                onChange={e => setCountryForm(f => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Malaysia"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#3b82f6'}
                onBlur={e => e.target.style.borderColor = '#e2e8f0'}
              />
            </Field>
            <Field label="Country Code *">
              <input
                required value={countryForm.code}
                onChange={e => setCountryForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="e.g. MY"
                maxLength={10}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#3b82f6'}
                onBlur={e => e.target.style.borderColor = '#e2e8f0'}
              />
            </Field>
            <Field label="Sort Order">
              <input
                type="number" value={countryForm.sort_order}
                onChange={e => setCountryForm(f => ({ ...f, sort_order: parseInt(e.target.value) || 0 }))}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#3b82f6'}
                onBlur={e => e.target.style.borderColor = '#e2e8f0'}
              />
            </Field>
            {countryModal.mode === 'edit' && (
              <Field label="Status">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={!!countryForm.is_active}
                    onChange={e => setCountryForm(f => ({ ...f, is_active: e.target.checked ? 1 : 0 }))}
                    style={{ accentColor: '#1e40af', width: 14, height: 14 }}
                  />
                  Active
                </label>
              </Field>
            )}
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button type="button" onClick={() => setCountryModal(null)} style={{
                flex: 1, padding: '9px 0', borderRadius: 7, border: '1.5px solid #e2e8f0',
                background: '#fff', color: '#374151', fontWeight: 600, fontSize: 13, cursor: 'pointer',
              }}>Cancel</button>
              <button type="submit" disabled={countrySaving} style={{
                flex: 1, padding: '9px 0', borderRadius: 7, border: 'none',
                background: countrySaving ? '#93c5fd' : '#1e40af',
                color: '#fff', fontWeight: 700, fontSize: 13,
                cursor: countrySaving ? 'not-allowed' : 'pointer',
              }}>{countrySaving ? 'Saving…' : 'Save Country'}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Branch Modal ──────────────────────────────────────── */}
      {branchModal && (
        <Modal
          title={branchModal.mode === 'create' ? `Add Branch — ${selectedCountry?.name}` : 'Edit Branch'}
          onClose={() => setBranchModal(null)}
        >
          <form onSubmit={saveBranch}>
            {branchErr && (
              <div style={{
                padding: '9px 12px', borderRadius: 7, marginBottom: 14,
                background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13,
              }}>{branchErr}</div>
            )}
            <Field label="Branch Name *">
              <input
                required value={branchForm.name}
                onChange={e => setBranchForm(f => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Kuala Lumpur"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#3b82f6'}
                onBlur={e => e.target.style.borderColor = '#e2e8f0'}
              />
            </Field>
            <Field label="Sort Order">
              <input
                type="number" value={branchForm.sort_order}
                onChange={e => setBranchForm(f => ({ ...f, sort_order: parseInt(e.target.value) || 0 }))}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#3b82f6'}
                onBlur={e => e.target.style.borderColor = '#e2e8f0'}
              />
            </Field>
            {branchModal.mode === 'edit' && (
              <Field label="Status">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={!!branchForm.is_active}
                    onChange={e => setBranchForm(f => ({ ...f, is_active: e.target.checked ? 1 : 0 }))}
                    style={{ accentColor: '#1e40af', width: 14, height: 14 }}
                  />
                  Active
                </label>
              </Field>
            )}
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button type="button" onClick={() => setBranchModal(null)} style={{
                flex: 1, padding: '9px 0', borderRadius: 7, border: '1.5px solid #e2e8f0',
                background: '#fff', color: '#374151', fontWeight: 600, fontSize: 13, cursor: 'pointer',
              }}>Cancel</button>
              <button type="submit" disabled={branchSaving} style={{
                flex: 1, padding: '9px 0', borderRadius: 7, border: 'none',
                background: branchSaving ? '#93c5fd' : '#1e40af',
                color: '#fff', fontWeight: 700, fontSize: 13,
                cursor: branchSaving ? 'not-allowed' : 'pointer',
              }}>{branchSaving ? 'Saving…' : 'Save Branch'}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Delete Confirm ────────────────────────────────────── */}
      {deleteTarget && (
        <div className="cms-confirm-overlay" onClick={e => e.target === e.currentTarget && !deleting && setDeleteTarget(null)}>
          <div className="cms-confirm-modal">
            <div className="cms-confirm-icon">🗑️</div>
            <h3 style={{ marginBottom: 8 }}>
              Delete {deleteTarget.type === 'country' ? 'Country' : 'Branch'}?
            </h3>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: deleteErr ? 12 : 20 }}>
              {deleteTarget.type === 'country'
                ? `Delete "${deleteTarget.item.name}"? All branches must be removed first.`
                : `Delete "${deleteTarget.item.name}"? Staff must be reassigned first.`}
            </p>
            {deleteErr && (
              <div style={{
                padding: '8px 12px', borderRadius: 7, marginBottom: 16,
                background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13,
              }}>{deleteErr}</div>
            )}
            <div className="cms-confirm-actions">
              <button className="cms-confirm-cancel" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
              <button className="cms-confirm-del" onClick={confirmDelete} disabled={deleting}>
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
