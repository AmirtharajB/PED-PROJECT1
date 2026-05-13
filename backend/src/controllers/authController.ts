import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getPool } from '../config/db';

export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;
  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('Email', email)
      .query(`
        SELECT u.UserID, u.FullName, u.Email, u.PasswordHash, u.IsActive, r.RoleName
        FROM Users u JOIN Roles r ON u.RoleID = r.RoleID
        WHERE u.Email = @Email
      `);
    const user = result.recordset[0];
    if (!user || !user.IsActive) {
      res.status(401).json({ success: false, error: 'Invalid credentials' }); return;
    }
    const valid = await bcrypt.compare(password, user.PasswordHash);
    if (!valid) {
      res.status(401).json({ success: false, error: 'Invalid credentials' }); return;
    }
    const token = jwt.sign(
      { userId: user.UserID, email: user.Email, role: user.RoleName, fullName: user.FullName },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );
    res.json({ success: true, data: { token, user: { UserID: user.UserID, FullName: user.FullName, Email: user.Email, RoleName: user.RoleName } } });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

export const getMe = async (req: Request, res: Response): Promise<void> => {
  const authReq = req as any;
  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('UserID', authReq.user.userId)
      .query(`SELECT u.UserID, u.FullName, u.Email, u.IsActive, u.CreatedAt, r.RoleName FROM Users u JOIN Roles r ON u.RoleID = r.RoleID WHERE u.UserID = @UserID`);
    res.json({ success: true, data: result.recordset[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Server error' });
  }
};
