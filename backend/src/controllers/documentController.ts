import { Response } from 'express';
import path from 'path';
import fs from 'fs';
import { AuthRequest } from '../middleware/auth';
import { getPool } from '../config/db';

const UPLOAD_DIR = path.join(__dirname, '../../uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

async function logActivity(userId: number, userName: string, action: string, entityType: string, entityId: number, description: string) {
  try {
    const pool = await getPool();
    await pool.request()
      .input('UserID', userId).input('UserName', userName)
      .input('Action', action).input('EntityType', entityType)
      .input('EntityID', entityId).input('Description', description)
      .query(`INSERT INTO ActivityLog (UserID,UserName,Action,EntityType,EntityID,Description) VALUES (@UserID,@UserName,@Action,@EntityType,@EntityID,@Description)`);
  } catch {}
}

// GET /api/documents
export const getDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  const { page = 1, pageSize = 20, stage, search } = req.query;
  try {
    const pool = await getPool();
    const request = pool.request()
      .input('Offset', (Number(page) - 1) * Number(pageSize))
      .input('PageSize', Number(pageSize));
    let where = 'WHERE d.IsActive = 1';
    if (stage) { request.input('StageID', stage); where += ' AND d.CurrentStageID = @StageID'; }
    if (search) { request.input('Search', `%${search}%`); where += ' AND (d.DocumentNumber LIKE @Search OR d.FileName LIKE @Search OR d.OriginalFileName LIKE @Search)'; }
    const result = await request.query(`
      SELECT d.*, ws.StageName, ws.StageOrder, u.FullName AS UploadedByName
      FROM Documents d
      LEFT JOIN WorkflowStages ws ON d.CurrentStageID = ws.StageID
      LEFT JOIN Users u ON d.UploadedByID = u.UserID
      ${where} ORDER BY d.UpdatedAt DESC
      OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;
      SELECT COUNT(*) AS Total FROM Documents d ${where};
    `);
    res.json({ success: true, data: result.recordsets[0], total: result.recordsets[1][0].Total, page: Number(page), pageSize: Number(pageSize) });
  } catch { res.status(500).json({ success: false, error: 'Failed to fetch documents' }); }
};

// GET /api/documents/:id
export const getDocumentById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pool = await getPool();
    const result = await pool.request().input('DocumentID', req.params.id).query(`
      SELECT d.*, ws.StageName, ws.StageOrder, u.FullName AS UploadedByName
      FROM Documents d
      LEFT JOIN WorkflowStages ws ON d.CurrentStageID = ws.StageID
      LEFT JOIN Users u ON d.UploadedByID = u.UserID
      WHERE d.DocumentID = @DocumentID AND d.IsActive = 1
    `);
    if (!result.recordset[0]) { res.status(404).json({ success: false, error: 'Not found' }); return; }
    res.json({ success: true, data: result.recordset[0] });
  } catch { res.status(500).json({ success: false, error: 'Server error' }); }
};

// POST /api/documents — Admin + Engineer
export const createDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  const dto = req.body;
  const file = (req as any).file;
  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('DocumentNumber', dto.DocumentNumber)
      .input('FileName', file ? file.originalname : dto.FileName)
      .input('OriginalFileName', file ? file.originalname : null)
      .input('StoredFileName', file ? file.filename : null)
      .input('FilePath', file ? `/api/documents/file/${file.filename}` : (dto.FilePath || null))
      .input('FileSize', file ? file.size : null)
      .input('FileType', file ? file.mimetype : null)
      .input('CurrentStageID', dto.CurrentStageID)
      .input('UploadedByID', req.user!.userId)
      .input('Tags', dto.Tags || null)
      .input('Description', dto.Description || null)
      .query(`
        INSERT INTO Documents (DocumentNumber,FileName,OriginalFileName,StoredFileName,FilePath,FileSize,FileType,CurrentStageID,UploadedByID,Tags,Description)
        OUTPUT INSERTED.*
        VALUES (@DocumentNumber,@FileName,@OriginalFileName,@StoredFileName,@FilePath,@FileSize,@FileType,@CurrentStageID,@UploadedByID,@Tags,@Description)
      `);
    await logActivity(req.user!.userId, req.user!.fullName, 'CREATE_DOC', 'Document', result.recordset[0].DocumentID, `Created document ${dto.DocumentNumber}`);
    res.status(201).json({ success: true, data: result.recordset[0] });
  } catch (err: any) {
    if (err.number === 2627) res.status(409).json({ success: false, error: 'Document number already exists' });
    else res.status(500).json({ success: false, error: 'Failed to create document' });
  }
};

// PUT /api/documents/:id/stage — Admin + Engineer
export const updateDocumentStage = async (req: AuthRequest, res: Response): Promise<void> => {
  const { StageID, Remarks } = req.body;
  const documentId = req.params.id;
  try {
    const pool = await getPool();
    const current = await pool.request().input('DocumentID', documentId)
      .query(`SELECT ws.StageOrder, ws.StageName, d.DocumentNumber FROM Documents d JOIN WorkflowStages ws ON d.CurrentStageID = ws.StageID WHERE d.DocumentID = @DocumentID`);
    const next = await pool.request().input('StageID', StageID)
      .query(`SELECT StageOrder, StageName FROM WorkflowStages WHERE StageID = @StageID`);
    if (!current.recordset[0] || !next.recordset[0]) { res.status(404).json({ success: false, error: 'Not found' }); return; }
    if (next.recordset[0].StageOrder !== current.recordset[0].StageOrder + 1) {
      res.status(400).json({ success: false, error: 'Stages must progress sequentially' }); return;
    }
    await pool.request().input('DocumentID', documentId).input('StageID', StageID)
      .query(`UPDATE Documents SET CurrentStageID=@StageID, UpdatedAt=GETDATE() WHERE DocumentID=@DocumentID`);
    await pool.request().input('DocumentID', documentId).input('StageID', StageID)
      .input('ChangedByID', req.user!.userId).input('Remarks', Remarks || null)
      .query(`INSERT INTO DocumentStageHistory (DocumentID,StageID,ChangedByID,Remarks) VALUES (@DocumentID,@StageID,@ChangedByID,@Remarks)`);
    await logActivity(req.user!.userId, req.user!.fullName, 'ADVANCE_STAGE', 'Document', Number(documentId),
      `Advanced ${current.recordset[0].DocumentNumber} from ${current.recordset[0].StageName} to ${next.recordset[0].StageName}`);
    res.json({ success: true, message: 'Stage updated successfully' });
  } catch { res.status(500).json({ success: false, error: 'Failed to update stage' }); }
};

// DELETE /api/documents/:id — Admin only
export const deleteDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pool = await getPool();
    await pool.request().input('DocumentID', req.params.id)
      .query(`UPDATE Documents SET IsActive=0 WHERE DocumentID=@DocumentID`);
    await logActivity(req.user!.userId, req.user!.fullName, 'DELETE_DOC', 'Document', Number(req.params.id), `Deleted document ID ${req.params.id}`);
    res.json({ success: true, message: 'Document deleted' });
  } catch { res.status(500).json({ success: false, error: 'Failed to delete document' }); }
};

// GET /api/documents/file/:filename — serve uploaded file
export const serveFile = async (req: AuthRequest, res: Response): Promise<void> => {
  const filePath = path.join(UPLOAD_DIR, req.params.filename);
  if (!fs.existsSync(filePath)) { res.status(404).json({ success: false, error: 'File not found' }); return; }
  res.sendFile(filePath);
};
