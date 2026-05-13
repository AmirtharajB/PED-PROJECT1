import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { getPool } from '../config/db';

// GET /api/notifications
export const getNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('UserID', req.user!.userId)
      .query(`
        SELECT TOP 20 * FROM Notifications
        WHERE (UserID = @UserID OR UserID IS NULL)
        ORDER BY CreatedAt DESC
      `);
    const unread = result.recordset.filter((n: any) => !n.IsRead).length;
    res.json({ success: true, data: result.recordset, unreadCount: unread });
  } catch { res.status(500).json({ success: false, error: 'Failed to fetch notifications' }); }
};

// PUT /api/notifications/:id/read
export const markAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pool = await getPool();
    await pool.request().input('NotificationID', req.params.id)
      .query(`UPDATE Notifications SET IsRead=1 WHERE NotificationID=@NotificationID`);
    res.json({ success: true });
  } catch { res.status(500).json({ success: false, error: 'Failed to mark as read' }); }
};

// PUT /api/notifications/read-all
export const markAllAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pool = await getPool();
    await pool.request().input('UserID', req.user!.userId)
      .query(`UPDATE Notifications SET IsRead=1 WHERE UserID=@UserID OR UserID IS NULL`);
    res.json({ success: true });
  } catch { res.status(500).json({ success: false, error: 'Failed to mark all as read' }); }
};

// GET /api/activity
export const getActivity = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT TOP 15 * FROM ActivityLog ORDER BY CreatedAt DESC
    `);
    res.json({ success: true, data: result.recordset });
  } catch { res.status(500).json({ success: false, error: 'Failed to fetch activity' }); }
};
