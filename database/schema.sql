-- ============================================================
-- PED Project - Microsoft SQL Server Database Schema
-- ============================================================

USE master;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'PEDProject')
BEGIN
    CREATE DATABASE PEDProject;
END
GO

USE PEDProject;
GO

-- ============================================================
-- USERS & ROLES
-- ============================================================
CREATE TABLE Roles (
    RoleID   INT IDENTITY(1,1) PRIMARY KEY,
    RoleName NVARCHAR(50) NOT NULL UNIQUE  -- Admin, Engineer, Viewer
);

CREATE TABLE Users (
    UserID       INT IDENTITY(1,1) PRIMARY KEY,
    FullName     NVARCHAR(100) NOT NULL,
    Email        NVARCHAR(150) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(255) NOT NULL,
    RoleID       INT NOT NULL REFERENCES Roles(RoleID),
    IsActive     BIT NOT NULL DEFAULT 1,
    CreatedAt    DATETIME2 NOT NULL DEFAULT GETDATE(),
    UpdatedAt    DATETIME2 NOT NULL DEFAULT GETDATE()
);

-- ============================================================
-- WORKFLOW STAGES
-- ============================================================
CREATE TABLE WorkflowStages (
    StageID    INT IDENTITY(1,1) PRIMARY KEY,
    StageName  NVARCHAR(100) NOT NULL UNIQUE,
    StageOrder INT NOT NULL,                    -- enforces sequence
    Description NVARCHAR(255)
);

-- ============================================================
-- DOCUMENTS
-- ============================================================
CREATE TABLE Documents (
    DocumentID     INT IDENTITY(1,1) PRIMARY KEY,
    DocumentNumber NVARCHAR(100) NOT NULL UNIQUE,
    FileName       NVARCHAR(255) NOT NULL,
    FilePath       NVARCHAR(500),               -- SharePoint URL or local path
    CurrentStageID INT REFERENCES WorkflowStages(StageID),
    UploadedByID   INT REFERENCES Users(UserID),
    UploadedAt     DATETIME2 NOT NULL DEFAULT GETDATE(),
    UpdatedAt      DATETIME2 NOT NULL DEFAULT GETDATE(),
    IsActive       BIT NOT NULL DEFAULT 1,
    Tags           NVARCHAR(500),
    Description    NVARCHAR(1000)
);

CREATE TABLE DocumentStageHistory (
    HistoryID     INT IDENTITY(1,1) PRIMARY KEY,
    DocumentID    INT NOT NULL REFERENCES Documents(DocumentID),
    StageID       INT NOT NULL REFERENCES WorkflowStages(StageID),
    ChangedByID   INT REFERENCES Users(UserID),
    ChangedAt     DATETIME2 NOT NULL DEFAULT GETDATE(),
    Remarks       NVARCHAR(500)
);

-- ============================================================
-- ISOMETRICS
-- ============================================================
CREATE TABLE Isometrics (
    IsometricID    INT IDENTITY(1,1) PRIMARY KEY,
    ISONumber      NVARCHAR(100) NOT NULL UNIQUE,
    PAndID         NVARCHAR(100),               -- P&ID reference
    LineNumber      NVARCHAR(100),
    Material        NVARCHAR(255),
    CurrentStageID  INT REFERENCES WorkflowStages(StageID),
    CreatedByID     INT REFERENCES Users(UserID),
    CreatedAt       DATETIME2 NOT NULL DEFAULT GETDATE(),
    UpdatedAt       DATETIME2 NOT NULL DEFAULT GETDATE(),
    IsActive        BIT NOT NULL DEFAULT 1,
    Remarks         NVARCHAR(1000)
);

CREATE TABLE IsometricStageHistory (
    HistoryID     INT IDENTITY(1,1) PRIMARY KEY,
    IsometricID   INT NOT NULL REFERENCES Isometrics(IsometricID),
    StageID       INT NOT NULL REFERENCES WorkflowStages(StageID),
    ChangedByID   INT REFERENCES Users(UserID),
    ChangedAt     DATETIME2 NOT NULL DEFAULT GETDATE(),
    Remarks       NVARCHAR(500)
);

-- ============================================================
-- SEED DATA
-- ============================================================

-- Roles
INSERT INTO Roles (RoleName) VALUES ('Admin'), ('Engineer'), ('Viewer');

-- Workflow Stages (sequential order enforced by StageOrder)
INSERT INTO WorkflowStages (StageName, StageOrder, Description) VALUES
('Initiated',    1, 'Document/ISO created and registered'),
('In Progress',  2, 'Under active engineering work'),
('Review',       3, 'Submitted for internal review'),
('Approved',     4, 'Approved by lead engineer'),
('Issued',       5, 'Formally issued to client/site'),
('As-Built',     6, 'As-built revision completed');

-- Default admin user (password: Admin@123 — change in production)
INSERT INTO Users (FullName, Email, PasswordHash, RoleID)
VALUES ('System Admin', 'admin@ped.local',
        '$2b$10$examplehashAdmin123changeMe', 1);

GO

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IX_Documents_Stage    ON Documents(CurrentStageID);
CREATE INDEX IX_Documents_Uploaded ON Documents(UploadedAt);
CREATE INDEX IX_Isometrics_Stage   ON Isometrics(CurrentStageID);
CREATE INDEX IX_Users_Email        ON Users(Email);
GO
