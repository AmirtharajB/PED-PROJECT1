import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { getPool } from '../config/db';

// GET /api/stages
export const getStages = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pool = await getPool();
    const result = await pool.request()
      .query(`SELECT * FROM WorkflowStages ORDER BY StageOrder ASC`);
    res.json({ success: true, data: result.recordset });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch stages' });
  }
};

// GET /api/stages/summary  — count of docs & isos per stage
export const getStageSummary = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT ws.StageID, ws.StageName, ws.StageOrder,
        (SELECT COUNT(*) FROM Documents d WHERE d.CurrentStageID = ws.StageID AND d.IsActive = 1) AS DocumentCount,
        (SELECT COUNT(*) FROM Isometrics i WHERE i.CurrentStageID = ws.StageID AND i.IsActive = 1) AS IsometricCount
      FROM WorkflowStages ws
      ORDER BY ws.StageOrder ASC
    `);
    res.json({ success: true, data: result.recordset });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch stage summary' });
  }
};
