export type UserRole = 'Admin' | 'Engineer' | 'Viewer';

export interface User {
  UserID: number;
  FullName: string;
  Email: string;
  RoleName: UserRole;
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
  StageName: string;
  StageOrder: number;
  UploadedByName: string;
  UploadedAt: string;
  UpdatedAt: string;
  Tags?: string;
  Description?: string;
}

export interface Isometric {
  IsometricID: number;
  ISONumber: string;
  PAndID?: string;
  LineNumber?: string;
  Material?: string;
  CurrentStageID: number;
  StageName: string;
  StageOrder: number;
  CreatedByName: string;
  CreatedAt: string;
  UpdatedAt: string;
  Remarks?: string;
}

export interface Notification {
  NotificationID: number;
  Title: string;
  Message: string;
  Type: string;
  IsRead: boolean;
  ReminderAt?: string;
  CreatedAt: string;
}

export interface ActivityLog {
  LogID: number;
  UserName?: string;
  Action: string;
  EntityType?: string;
  Description?: string;
  CreatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
