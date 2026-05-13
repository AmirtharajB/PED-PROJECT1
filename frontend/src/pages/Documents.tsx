import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import { Document, WorkflowStage, User } from '../types';

interface DocumentsProps { user: User | null; }

const STAGE_COLORS: Record<string,string> = {
  'Initiated':'secondary','In Progress':'primary','Review':'info','Approved':'success','Issued':'warning','As-Built':'dark'
};

const formatSize = (bytes?: number) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024*1024) return `${(bytes/1024).toFixed(1)} KB`;
  return `${(bytes/(1024*1024)).toFixed(1)} MB`;
};

const Documents: React.FC<DocumentsProps> = ({ user }) => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [stages, setStages] = useState<WorkflowStage[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [stageModal, setStageModal] = useState<Document | null>(null);
  const [remarks, setRemarks] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({ DocumentNumber:'', CurrentStageID:'', Tags:'', Description:'' });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const pageSize = 15;
  const role = user?.RoleName;
  const canEdit = role === 'Admin' || role === 'Engineer';
  const isAdmin = role === 'Admin';

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (search) params.search = search;
      if (stageFilter) params.stage = stageFilter;
      const res = await api.get('/documents', { params });
      setDocuments(res.data.data);
      setTotal(res.data.total);
    } catch {} finally { setLoading(false); }
  }, [page, search, stageFilter]);

  useEffect(() => { fetchDocuments(); }, [fetchDocuments]);
  useEffect(() => { api.get('/stages').then(r => setStages(r.data.data)).catch(()=>{}); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) { setFormError('Please select a file to upload'); return; }
    setFormError(''); setFormLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', selectedFile);
      fd.append('DocumentNumber', formData.DocumentNumber);
      fd.append('FileName', selectedFile.name);
      fd.append('CurrentStageID', formData.CurrentStageID);
      fd.append('Tags', formData.Tags);
      fd.append('Description', formData.Description);
      await api.post('/documents', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setShowForm(false);
      setSelectedFile(null);
      setFormData({ DocumentNumber:'', CurrentStageID:'', Tags:'', Description:'' });
      fetchDocuments();
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Failed to create document');
    } finally { setFormLoading(false); }
  };

  const nextStage = (doc: Document) => stages.find(s => s.StageOrder === doc.StageOrder + 1);

  const handleAdvanceStage = async () => {
    if (!stageModal) return;
    const next = nextStage(stageModal);
    if (!next) return;
    try {
      await api.put(`/documents/${stageModal.DocumentID}/stage`, { StageID: next.StageID, Remarks: remarks });
      setStageModal(null); setRemarks(''); fetchDocuments();
    } catch (err: any) { alert(err.response?.data?.error || 'Failed to update stage'); }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this document?')) return;
    await api.delete(`/documents/${id}`); fetchDocuments();
  };

  const totalPages = Math.ceil(total / pageSize);

  const getFileIcon = (fileType?: string) => {
    if (!fileType) return '📎';
    if (fileType.includes('pdf')) return '📕';
    if (fileType.includes('word') || fileType.includes('doc')) return '📘';
    if (fileType.includes('excel') || fileType.includes('sheet')) return '📗';
    if (fileType.includes('image')) return '🖼️';
    if (fileType.includes('dwg') || fileType.includes('dxf')) return '📐';
    return '📎';
  };

  return (
    <div className="p-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h4 className="fw-bold mb-0">Documents</h4>
          <p className="text-muted mb-0 small">{total} records · {role === 'Viewer' ? 'Read-only access' : 'You can submit and update documents'}</p>
        </div>
        {canEdit && (
          <button className="btn btn-warning fw-semibold" onClick={() => setShowForm(true)}>+ Upload Document</button>
        )}
      </div>

      {/* Role banner for viewer */}
      {role === 'Viewer' && (
        <div className="alert alert-info py-2 mb-3 small">
          👁️ You have <strong>view-only</strong> access. Contact an Admin or Engineer to upload or update documents.
        </div>
      )}

      {/* Filters */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body py-2">
          <div className="row g-2 align-items-end">
            <div className="col-md-5">
              <input className="form-control form-control-sm" placeholder="Search document number or file name..."
                value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && fetchDocuments()} />
            </div>
            <div className="col-md-3">
              <select className="form-select form-select-sm" value={stageFilter}
                onChange={e => { setStageFilter(e.target.value); setPage(1); }}>
                <option value="">All Stages</option>
                {stages.map(s => <option key={s.StageID} value={s.StageID}>{s.StageName}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <button className="btn btn-sm btn-outline-secondary w-100" onClick={() => { setPage(1); fetchDocuments(); }}>Search</button>
            </div>
            <div className="col-md-2">
              <button className="btn btn-sm btn-link text-muted w-100" onClick={() => { setSearch(''); setStageFilter(''); setPage(1); }}>Clear</button>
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
                <th>File</th>
                <th>Doc Number</th>
                <th>Stage</th>
                <th>Size</th>
                <th>Tags</th>
                <th>Uploaded By</th>
                <th>Date</th>
                {canEdit && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-4 text-muted">
                  <div className="spinner-border spinner-border-sm me-2" />Loading...
                </td></tr>
              ) : documents.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-4 text-muted">No documents found</td></tr>
              ) : documents.map(doc => (
                <tr key={doc.DocumentID}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <span style={{ fontSize: 20 }}>{getFileIcon(doc.FileType)}</span>
                      <div>
                        {doc.FilePath ? (
                          <a href={`http://localhost:5000${doc.FilePath}`} target="_blank" rel="noreferrer"
                            className="fw-semibold text-decoration-none" style={{ fontSize: 13 }}>
                            {doc.OriginalFileName || doc.FileName}
                          </a>
                        ) : (
                          <span className="fw-semibold" style={{ fontSize: 13 }}>{doc.OriginalFileName || doc.FileName}</span>
                        )}
                        <div className="text-muted" style={{ fontSize: 11 }}>{doc.FileType?.split('/').pop()?.toUpperCase()}</div>
                      </div>
                    </div>
                  </td>
                  <td><code style={{ fontSize: 12 }}>{doc.DocumentNumber}</code></td>
                  <td><span className={`badge bg-${STAGE_COLORS[doc.StageName] || 'secondary'}`}>{doc.StageName}</span></td>
                  <td><small className="text-muted">{formatSize(doc.FileSize)}</small></td>
                  <td><small className="text-muted">{doc.Tags || '—'}</small></td>
                  <td><small>{doc.UploadedByName}</small></td>
                  <td><small className="text-muted">{new Date(doc.UpdatedAt).toLocaleDateString()}</small></td>
                  {canEdit && (
                    <td>
                      <div className="d-flex gap-1">
                        {nextStage(doc) && (
                          <button className="btn btn-sm btn-outline-primary" onClick={() => setStageModal(doc)}>
                            Advance →
                          </button>
                        )}
                        {isAdmin && (
                          <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(doc.DocumentID)}>🗑️</button>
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
            <small className="text-muted">Page {page} of {totalPages} · {total} total</small>
            <div className="d-flex gap-1">
              <button className="btn btn-sm btn-outline-secondary" disabled={page===1} onClick={() => setPage(p=>p-1)}>← Prev</button>
              <button className="btn btn-sm btn-outline-secondary" disabled={page===totalPages} onClick={() => setPage(p=>p+1)}>Next →</button>
            </div>
          </div>
        )}
      </div>

      {/* Upload Document Modal */}
      {showForm && (
        <div className="modal d-block" style={{ background:'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">📤 Upload Document</h5>
                <button className="btn-close" onClick={() => setShowForm(false)} />
              </div>
              <form onSubmit={handleCreate}>
                <div className="modal-body">
                  {formError && <div className="alert alert-danger small py-2">{formError}</div>}
                  <div className="row g-3">
                    {/* File upload area */}
                    <div className="col-12">
                      <label className="form-label small fw-semibold">File Upload *</label>
                      <div className="border-2 border-dashed rounded p-4 text-center"
                        style={{ borderStyle:'dashed', borderColor: selectedFile ? '#198754' : '#dee2e6', background: selectedFile ? '#f0fff4' : '#fafafa', cursor:'pointer' }}
                        onClick={() => document.getElementById('fileInput')?.click()}>
                        {selectedFile ? (
                          <>
                            <div style={{ fontSize: 32 }}>✅</div>
                            <div className="fw-semibold text-success">{selectedFile.name}</div>
                            <div className="text-muted small">{formatSize(selectedFile.size)}</div>
                            <button type="button" className="btn btn-sm btn-outline-danger mt-2"
                              onClick={e => { e.stopPropagation(); setSelectedFile(null); }}>Remove</button>
                          </>
                        ) : (
                          <>
                            <div style={{ fontSize: 32 }}>📁</div>
                            <div className="text-muted">Click to select file or drag and drop</div>
                            <div className="text-muted small">PDF, DWG, DXF, Excel, Word, Images (max 50MB)</div>
                          </>
                        )}
                        <input id="fileInput" type="file" style={{ display:'none' }}
                          accept=".pdf,.dwg,.dxf,.xlsx,.xls,.docx,.doc,.png,.jpg,.jpeg"
                          onChange={e => setSelectedFile(e.target.files?.[0] || null)} />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Document Number *</label>
                      <input className="form-control" required placeholder="e.g. DOC-001-A"
                        value={formData.DocumentNumber} onChange={e => setFormData(f => ({...f, DocumentNumber:e.target.value}))} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Initial Stage *</label>
                      <select className="form-select" required value={formData.CurrentStageID}
                        onChange={e => setFormData(f => ({...f, CurrentStageID:e.target.value}))}>
                        <option value="">Select stage</option>
                        {stages.map(s => <option key={s.StageID} value={s.StageID}>{s.StageName}</option>)}
                      </select>
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Tags</label>
                      <input className="form-control" placeholder="e.g. civil, piping, electrical"
                        value={formData.Tags} onChange={e => setFormData(f => ({...f, Tags:e.target.value}))} />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Description</label>
                      <textarea className="form-control" rows={2}
                        value={formData.Description} onChange={e => setFormData(f => ({...f, Description:e.target.value}))} />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                  <button type="submit" className="btn btn-warning fw-semibold" disabled={formLoading}>
                    {formLoading ? <><span className="spinner-border spinner-border-sm me-2"/>Uploading...</> : '📤 Upload Document'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Advance Stage Modal */}
      {stageModal && (
        <div className="modal d-block" style={{ background:'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">Advance Stage</h5>
                <button className="btn-close" onClick={() => setStageModal(null)} />
              </div>
              <div className="modal-body">
                <div className="d-flex align-items-center gap-3 mb-3 p-3 bg-light rounded">
                  <span style={{ fontSize: 24 }}>{getFileIcon(stageModal.FileType)}</span>
                  <div>
                    <div className="fw-semibold">{stageModal.OriginalFileName || stageModal.FileName}</div>
                    <div className="text-muted small">{stageModal.DocumentNumber}</div>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2 mb-3">
                  <span className={`badge bg-${STAGE_COLORS[stageModal.StageName]||'secondary'} px-3 py-2`}>{stageModal.StageName}</span>
                  <span>→</span>
                  <span className={`badge bg-${STAGE_COLORS[nextStage(stageModal)?.StageName||'']||'secondary'} px-3 py-2`}>
                    {nextStage(stageModal)?.StageName}
                  </span>
                </div>
                <label className="form-label small fw-semibold">Remarks (optional)</label>
                <textarea className="form-control" rows={3} value={remarks}
                  onChange={e => setRemarks(e.target.value)} placeholder="Add notes about this stage transition..." />
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setStageModal(null)}>Cancel</button>
                <button className="btn btn-warning fw-semibold" onClick={handleAdvanceStage}>Confirm Advance →</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Documents;
