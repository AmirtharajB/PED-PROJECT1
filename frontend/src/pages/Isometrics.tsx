import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import { Isometric, WorkflowStage, User } from '../types';

interface IsometricsProps {
  user: User | null;
}

const STAGE_COLORS: Record<string, string> = {
  'Initiated':   'secondary',
  'In Progress': 'primary',
  'Review':      'info',
  'Approved':    'success',
  'Issued':      'warning',
  'As-Built':    'dark',
};

const Isometrics: React.FC<IsometricsProps> = ({ user }) => {
  const [isometrics, setIsometrics] = useState<Isometric[]>([]);
  const [stages, setStages] = useState<WorkflowStage[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [stageModal, setStageModal] = useState<Isometric | null>(null);
  const [remarks, setRemarks] = useState('');
  const [formData, setFormData] = useState({
    ISONumber: '', PAndID: '', LineNumber: '',
    Material: '', CurrentStageID: '', Remarks: '',
  });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const pageSize = 15;
  const canEdit = user?.RoleName === 'Admin' || user?.RoleName === 'Engineer';

  const fetchIsometrics = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (search) params.search = search;
      if (stageFilter) params.stage = stageFilter;
      const res = await api.get('/isometrics', { params });
      setIsometrics(res.data.data);
      setTotal(res.data.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, search, stageFilter]);

  useEffect(() => { fetchIsometrics(); }, [fetchIsometrics]);

  useEffect(() => {
    api.get('/stages').then(res => setStages(res.data.data)).catch(console.error);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);
    try {
      await api.post('/isometrics', {
        ...formData,
        CurrentStageID: Number(formData.CurrentStageID),
      });
      setShowForm(false);
      setFormData({ ISONumber: '', PAndID: '', LineNumber: '', Material: '', CurrentStageID: '', Remarks: '' });
      fetchIsometrics();
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Failed to create isometric');
    } finally {
      setFormLoading(false);
    }
  };

  const nextStage = (iso: Isometric) =>
    stages.find(s => s.StageOrder === iso.StageOrder + 1);

  const handleAdvanceStage = async () => {
    if (!stageModal) return;
    const next = nextStage(stageModal);
    if (!next) return;
    try {
      await api.put(`/isometrics/${stageModal.IsometricID}/stage`, {
        StageID: next.StageID,
        Remarks: remarks,
      });
      setStageModal(null);
      setRemarks('');
      fetchIsometrics();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to update stage');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this isometric?')) return;
    await api.delete(`/isometrics/${id}`);
    fetchIsometrics();
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="p-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h4 className="fw-bold mb-0">Isometrics</h4>
          <p className="text-muted mb-0 small">{total} records found</p>
        </div>
        {canEdit && (
          <button className="btn btn-warning fw-semibold" onClick={() => setShowForm(true)}>
            + New Isometric
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body py-2">
          <div className="row g-2 align-items-end">
            <div className="col-md-5">
              <input
                className="form-control form-control-sm"
                placeholder="Search ISO number, P&ID, line number..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && fetchIsometrics()}
              />
            </div>
            <div className="col-md-3">
              <select
                className="form-select form-select-sm"
                value={stageFilter}
                onChange={e => { setStageFilter(e.target.value); setPage(1); }}
              >
                <option value="">All Stages</option>
                {stages.map(s => (
                  <option key={s.StageID} value={s.StageID}>{s.StageName}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <button className="btn btn-sm btn-outline-secondary w-100" onClick={() => { setPage(1); fetchIsometrics(); }}>
                Search
              </button>
            </div>
            <div className="col-md-2">
              <button className="btn btn-sm btn-link text-muted w-100"
                onClick={() => { setSearch(''); setStageFilter(''); setPage(1); }}>
                Clear
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th>ISO Number</th>
                <th>P&amp;ID</th>
                <th>Line Number</th>
                <th>Material</th>
                <th>Stage</th>
                <th>Created By</th>
                <th>Updated</th>
                {canEdit && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-4 text-muted">Loading...</td></tr>
              ) : isometrics.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-4 text-muted">No isometrics found</td></tr>
              ) : isometrics.map(iso => (
                <tr key={iso.IsometricID}>
                  <td className="fw-semibold">{iso.ISONumber}</td>
                  <td>{iso.PAndID || '—'}</td>
                  <td>{iso.LineNumber || '—'}</td>
                  <td><small>{iso.Material || '—'}</small></td>
                  <td>
                    <span className={`badge bg-${STAGE_COLORS[iso.StageName] || 'secondary'}`}>
                      {iso.StageName}
                    </span>
                  </td>
                  <td><small>{iso.CreatedByName}</small></td>
                  <td><small className="text-muted">{new Date(iso.UpdatedAt).toLocaleDateString()}</small></td>
                  {canEdit && (
                    <td>
                      <div className="d-flex gap-1">
                        {nextStage(iso) && (
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => setStageModal(iso)}
                          >
                            Advance
                          </button>
                        )}
                        {user?.RoleName === 'Admin' && (
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDelete(iso.IsometricID)}
                          >
                            Del
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="card-footer bg-white d-flex justify-content-between align-items-center">
            <small className="text-muted">Page {page} of {totalPages}</small>
            <div className="d-flex gap-1">
              <button className="btn btn-sm btn-outline-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <button className="btn btn-sm btn-outline-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Create Isometric Modal */}
      {showForm && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">New Isometric</h5>
                <button className="btn-close" onClick={() => setShowForm(false)} />
              </div>
              <form onSubmit={handleCreate}>
                <div className="modal-body">
                  {formError && <div className="alert alert-danger small py-2">{formError}</div>}
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">ISO Number *</label>
                      <input className="form-control" required placeholder="e.g. ISO-001-A"
                        value={formData.ISONumber}
                        onChange={e => setFormData(f => ({ ...f, ISONumber: e.target.value }))} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">P&amp;ID Reference</label>
                      <input className="form-control" placeholder="e.g. PID-100"
                        value={formData.PAndID}
                        onChange={e => setFormData(f => ({ ...f, PAndID: e.target.value }))} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Line Number</label>
                      <input className="form-control" placeholder="e.g. 6&quot;-CS-1001-A1A"
                        value={formData.LineNumber}
                        onChange={e => setFormData(f => ({ ...f, LineNumber: e.target.value }))} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Material</label>
                      <input className="form-control" placeholder="e.g. Carbon Steel A106 Gr.B"
                        value={formData.Material}
                        onChange={e => setFormData(f => ({ ...f, Material: e.target.value }))} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Initial Stage *</label>
                      <select className="form-select" required value={formData.CurrentStageID}
                        onChange={e => setFormData(f => ({ ...f, CurrentStageID: e.target.value }))}>
                        <option value="">Select stage</option>
                        {stages.map(s => <option key={s.StageID} value={s.StageID}>{s.StageName}</option>)}
                      </select>
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Remarks</label>
                      <textarea className="form-control" rows={2}
                        value={formData.Remarks}
                        onChange={e => setFormData(f => ({ ...f, Remarks: e.target.value }))} />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                  <button type="submit" className="btn btn-warning fw-semibold" disabled={formLoading}>
                    {formLoading ? 'Creating...' : 'Create Isometric'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Advance Stage Modal */}
      {stageModal && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">Advance Stage</h5>
                <button className="btn-close" onClick={() => setStageModal(null)} />
              </div>
              <div className="modal-body">
                <p className="mb-1"><strong>{stageModal.ISONumber}</strong></p>
                <p className="text-muted small mb-3">
                  {stageModal.StageName} → {nextStage(stageModal)?.StageName}
                </p>
                <label className="form-label small fw-semibold">Remarks (optional)</label>
                <textarea className="form-control" rows={3} value={remarks}
                  onChange={e => setRemarks(e.target.value)}
                  placeholder="Add notes about this stage transition..." />
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setStageModal(null)}>Cancel</button>
                <button className="btn btn-warning fw-semibold" onClick={handleAdvanceStage}>
                  Confirm Advance
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Isometrics;
