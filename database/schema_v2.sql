-- ============================================================
-- PED Project - Schema Update v2
-- Run this in SSMS on PEDProject database
-- ============================================================
USE PEDProject;
GO

-- Update Roles: Admin, Engineer, Viewer
IF NOT EXISTS (SELECT 1 FROM Roles WHERE RoleName = 'Engineer')
    INSERT INTO Roles (RoleName) VALUES ('Engineer');
GO

-- Add file columns to Documents
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Documents') AND name = 'OriginalFileName')
    ALTER TABLE Documents ADD OriginalFileName NVARCHAR(500);
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Documents') AND name = 'StoredFileName')
    ALTER TABLE Documents ADD StoredFileName NVARCHAR(500);
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Documents') AND name = 'FileSize')
    ALTER TABLE Documents ADD FileSize BIGINT;
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('Documents') AND name = 'FileType')
    ALTER TABLE Documents ADD FileType NVARCHAR(100);
GO

-- Activity Log table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'ActivityLog')
CREATE TABLE ActivityLog (
    LogID       INT IDENTITY(1,1) PRIMARY KEY,
    UserID      INT REFERENCES Users(UserID),
    UserName    NVARCHAR(100),
    Action      NVARCHAR(100) NOT NULL,
    EntityType  NVARCHAR(50),
    EntityID    INT,
    Description NVARCHAR(500),
    CreatedAt   DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

-- Notifications table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Notifications')
CREATE TABLE Notifications (
    NotificationID INT IDENTITY(1,1) PRIMARY KEY,
    UserID         INT REFERENCES Users(UserID),
    Title          NVARCHAR(200) NOT NULL,
    Message        NVARCHAR(1000) NOT NULL,
    Type           NVARCHAR(50) DEFAULT 'info',
    IsRead         BIT NOT NULL DEFAULT 0,
    ReminderAt     DATETIME2,
    CreatedAt      DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

-- Seed Engineer user (update hash after running schema)
IF NOT EXISTS (SELECT 1 FROM Users WHERE Email = 'engineer@ped.local')
    INSERT INTO Users (FullName, Email, PasswordHash, RoleID)
    VALUES ('Site Engineer', 'engineer@ped.local', 'REPLACE_WITH_HASH',
            (SELECT RoleID FROM Roles WHERE RoleName = 'Engineer'));

IF NOT EXISTS (SELECT 1 FROM Users WHERE Email = 'viewer@ped.local')
    INSERT INTO Users (FullName, Email, PasswordHash, RoleID)
    VALUES ('Project Viewer', 'viewer@ped.local', 'REPLACE_WITH_HASH',
            (SELECT RoleID FROM Roles WHERE RoleName = 'Viewer'));
GO

-- Sample notifications
IF NOT EXISTS (SELECT 1 FROM Notifications)
INSERT INTO Notifications (UserID, Title, Message, Type, ReminderAt) VALUES
(NULL, 'Weekly Review Due', 'Document review deadline is approaching this Friday.', 'reminder', DATEADD(day,2,GETDATE())),
(NULL, 'Pending Approvals', '3 isometrics are pending stage advancement.', 'warning', NULL),
(NULL, 'System Ready', 'PED system is fully configured and operational.', 'success', NULL);
GO

-- Indexes
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ActivityLog_CreatedAt')
    CREATE INDEX IX_ActivityLog_CreatedAt ON ActivityLog(CreatedAt DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Notifications_User')
    CREATE INDEX IX_Notifications_User ON Notifications(UserID, IsRead);
GO

SELECT 'Schema v2 applied successfully' AS Result;
GO
