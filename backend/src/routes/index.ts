import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { login, getMe } from '../controllers/authController';
import { getDocuments, getDocumentById, createDocument, updateDocumentStage, deleteDocument, serveFile } from '../controllers/documentController';
import { getIsometrics, getIsometricById, createIsometric, updateIsometricStage, deleteIsometric } from '../controllers/isometricController';
import { getStages, getStageSummary } from '../controllers/stageController';
import { getNotifications, markAsRead, markAllAsRead, getActivity } from '../controllers/notificationController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// File upload config — stores original filename, saves with uuid
const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../uploads'),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['.pdf', '.dwg', '.dxf', '.xlsx', '.xls', '.docx', '.doc', '.png', '.jpg', '.jpeg'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('File type not allowed'));
  },
});

// Auth
router.post('/auth/login', login);
router.get('/auth/me', authenticate, getMe);

// Stages
router.get('/stages', authenticate, getStages);
router.get('/stages/summary', authenticate, getStageSummary);

// Documents — role-based
router.get('/documents', authenticate, getDocuments);                                          // All roles
router.get('/documents/file/:filename', authenticate, serveFile);                              // All roles
router.get('/documents/:id', authenticate, getDocumentById);                                   // All roles
router.post('/documents', authenticate, authorize('Admin', 'Engineer'), upload.single('file'), createDocument);  // Admin + Engineer
router.put('/documents/:id/stage', authenticate, authorize('Admin', 'Engineer'), updateDocumentStage);           // Admin + Engineer
router.delete('/documents/:id', authenticate, authorize('Admin'), deleteDocument);             // Admin only

// Isometrics — role-based
router.get('/isometrics', authenticate, getIsometrics);                                        // All roles
router.get('/isometrics/:id', authenticate, getIsometricById);                                 // All roles
router.post('/isometrics', authenticate, authorize('Admin', 'Engineer'), createIsometric);     // Admin + Engineer
router.put('/isometrics/:id/stage', authenticate, authorize('Admin', 'Engineer'), updateIsometricStage); // Admin + Engineer
router.delete('/isometrics/:id', authenticate, authorize('Admin'), deleteIsometric);           // Admin only

// Notifications
router.get('/notifications', authenticate, getNotifications);
router.put('/notifications/read-all', authenticate, markAllAsRead);
router.put('/notifications/:id/read', authenticate, markAsRead);

// Activity log
router.get('/activity', authenticate, getActivity);

export default router;
