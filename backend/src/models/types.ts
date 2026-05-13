export type UserRole = 'Admin' | 'Engineer' | 'Viewer';

export interface User {
  UserID: number;
  FullName: string;
  Email: string;
  RoleID: number;
  RoleName: UserRole;
  IsActive: boolean;
  CreatedAt: Date;
}

export interface JwtPayload {
  userId: number;
  email: string;
  role: UserRole;
  fullName: string;
}

export interface WorkflowStage {
  StageID: number;
  StageName: string;
  StageOrder: number;
  Description: string;
  DocumentCount?: number;
  IsometricCount?: number;
}

export interface Document {
  DocumentID: number;
  DocumentNumber: string;
  FileName: string;
  OriginalFileName?: string;
  StoredFileName?: string;
  FilePath?: string;
  FileSize?: number;
  FileType?: string;
  CurrentStageID: number;
  StageName?: string;
  StageOrder?: number;
  UploadedByID: number;
  UploadedByName?: string;
  UploadedAt: Date;
  UpdatedAt: Date;
  IsActive: boolean;
  Tags?: string;
  Description?: string;
}

export interface CreateDocumentDTO {
  DocumentNumber: string;
  FileName: string;
  FilePath?: string;
  CurrentStageID: number;
  Tags?: string;
  Description?: string;
}

export interface UpdateDocumentStageDTO {
  StageID: number;
  Remarks?: string;
}

export interface Isometric {
  IsometricID: number;
  ISONumber: string;
  PAndID?: string;
  LineNumber?: string;
  Material?: string;
  CurrentStageID: number;
  StageName?: string;
  StageOrder?: number;
  CreatedByID: number;
  CreatedByName?: string;
  CreatedAt: Date;
  UpdatedAt: Date;
  IsActive: boolean;
  Remarks?: string;
}

export interface CreateIsometricDTO {
  ISONumber: string;
  PAndID?: string;
  LineNumber?: string;
  Material?: string;
  CurrentStageID: number;
  Remarks?: string;
}

export interface Notification {
  NotificationID: number;
  UserID?: number;
  Title: string;
  Message: string;
  Type: string;
  IsRead: boolean;
  ReminderAt?: Date;
  CreatedAt: Date;
}

export interface ActivityLog {
  LogID: number;
  UserID: number;
  UserName?: string;
  Action: string;
  EntityType?: string;
  EntityID?: number;
  Description?: string;
  CreatedAt: Date;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}
