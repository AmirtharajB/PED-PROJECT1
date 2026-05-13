import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { getPool } from '../config/db';
import { CreateIsometricDTO, UpdateDocumentStageDTO } from '../models/types';

// GET /api/isometrics
export const getIsometrics = async (req: AuthRequest, res: Response): Promise<void> => {
  const { page = 1, pageSize = 20, stage, search } = req.query;
  try {
    const pool = await getPool();
    const request = pool.request()
      .input('Offset', (Number(page) - 1) * Number(pageSize))
      .input('PageSize', Number(pageSize));

    let where = 'WHERE i.IsActive = 1';
    if (stage) { request.input('StageID', stage); where += ' AND i.CurrentStageID = @StageID'; }
    if (search) { request.input('Search', `%${search}%`); where += ' AND (i.ISONumber LIKE @Search OR i.PAndID LIKE @Search OR i.LineNumber LIKE @Search)'; }

    const result = await request.query(`
      SELECT i.*, ws.StageName, ws.StageOrder, u.FullName AS CreatedByName
      FROM Isometrics i
      LEFT JOIN WorkflowStages ws ON i.CurrentStageID = ws.StageID
      LEFT JOIN Users u ON i.CreatedByID = u.UserID
      ${where}
      ORDER BY i.UpdatedAt DESC
      OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;

      SELECT COUNT(*) AS Total FROM Isometrics i ${where};
    `);

    res.json({
      success: true,
      data: result.recordsets[0],
      total: result.recordsets[1][0].Total,
      page: Number(page),
      pageSize: Number(pageSize),
    });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch isometrics' });
  }
};

// GET /api/isometrics/:id
export const getIsometricById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('IsometricID', req.params.id)
      .query(`
        SELECT i.*, ws.StageName, ws.StageOrder, u.FullName AS CreatedByName
        FROM Isometrics i
        LEFT JOIN WorkflowStages ws ON i.CurrentStageID = ws.StageID
        LEFT JOIN Users u ON i.CreatedByID = u.UserID
        WHERE i.IsometricID = @IsometricID AND i.IsActive = 1
      `);
    if (!result.recordset[0]) { res.status(404).json({ success: false, error: 'Not found' }); return; }
    res.json({ success: true, data: result.recordset[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// POST /api/isometrics
export const createIsometric = async (req: AuthRequest, res: Response): Promise<void> => {
  const dto: CreateIsometricDTO = req.body;
  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('ISONumber', dto.ISONumber)
      .input('PAndID', dto.PAndID || null)
      .input('LineNumber', dto.LineNumber || null)
      .input('Material', dto.Material || null)
      .input('CurrentStageID', dto.CurrentStageID)
      .input('CreatedByID', req.user!.userId)
      .input('Remarks', dto.Remarks || null)
      .query(`
        INSERT INTO Isometrics (ISONumber, PAndID, LineNumber, Material, CurrentStageID, CreatedByID, Remarks)
        OUTPUT INSERTED.*
        VALUES (@ISONumber, @PAndID, @LineNumber, @Material, @CurrentStageID, @CreatedByID, @Remarks)
      `);
    res.status(201).json({ success: true, data: result.recordset[0] });
  } catch (err: any) {
    if (err.number === 2627) {
      res.status(409).json({ success: false, error: 'ISO number already exists' });
    } else {
      res.status(500).json({ success: false, error: 'Failed to create isometric' });
    }
  }
};

// PUT /api/isometrics/:id/stage
export const updateIsometricStage = async (req: AuthRequest, res: Response): Promise<void> => {
  const dto: UpdateDocumentStageDTO = req.body;
  const isometricId = req.params.id;
  try {
    const pool = await getPool();

    const current = await pool.request()
      .input('IsometricID', isometricId)
      .query(`SELECT ws.StageOrder FROM Isometrics i JOIN WorkflowStages ws ON i.CurrentStageID = ws.StageID WHERE i.IsometricID = @IsometricID`);
    const next = await pool.request()
      .input('StageID', dto.StageID)
      .query(`SELECT StageOrder FROM WorkflowStages WHERE StageID = @StageID`);

    if (!current.recordset[0] || !next.recordset[0]) {
      res.status(404).json({ success: false, error: 'Not found' }); return;
    }
    if (next.recordset[0].StageOrder !== current.recordset[0].StageOrder + 1) {
      res.status(400).json({ success: false, error: 'Stages must progress sequentially' }); return;
    }

    await pool.request()
      .input('IsometricID', isometricId)
      .input('StageID', dto.StageID)
      .query(`UPDATE Isometrics SET CurrentStageID = @StageID, UpdatedAt = GETDATE() WHERE IsometricID = @IsometricID`);

    await pool.request()
      .input('IsometricID', isometricId)
      .input('StageID', dto.StageID)
      .input('ChangedByID', req.user!.userId)
      .input('Remarks', dto.Remarks || null)
      .query(`INSERT INTO IsometricStageHistory (IsometricID, StageID, ChangedByID, Remarks) VALUES (@IsometricID, @StageID, @ChangedByID, @Remarks)`);

    res.json({ success: true, message: 'Stage updated' });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to update stage' });
  }
};

// DELETE /api/isometrics/:id
export const deleteIsometric = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pool = await getPool();
    await pool.request()
      .input('IsometricID', req.params.id)
      .query(`UPDATE Isometrics SET IsActive = 0 WHERE IsometricID = @IsometricID`);
    res.json({ success: true, message: 'Isometric deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to delete isometric' });
  }
};
