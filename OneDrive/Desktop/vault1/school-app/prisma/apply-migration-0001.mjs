import Database from 'better-sqlite3';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const db = new Database(resolve(__dirname, 'dev.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = OFF');

console.log('Applying migration 0001 — add orphan tables...');

// Tables that may already exist (seeded separately) — safe to repeat
db.exec(`
  CREATE TABLE IF NOT EXISTS Household (
    id TEXT PRIMARY KEY, familyName TEXT NOT NULL, address1 TEXT, address2 TEXT,
    city TEXT, state TEXT, zip TEXT, country TEXT NOT NULL DEFAULT 'US',
    homePhone TEXT, primaryEmail TEXT, notes TEXT, language TEXT NOT NULL DEFAULT 'English',
    maritalStatus TEXT, active INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS Guardian (
    id TEXT PRIMARY KEY, householdId TEXT NOT NULL, userId TEXT,
    firstName TEXT NOT NULL, lastName TEXT NOT NULL,
    relationship TEXT NOT NULL DEFAULT 'Father', gender TEXT, email TEXT,
    cellPhone TEXT, workPhone TEXT, employer TEXT, occupation TEXT,
    isPrimary INTEGER NOT NULL DEFAULT 0, receivesEmail INTEGER NOT NULL DEFAULT 1,
    receivesSMS INTEGER NOT NULL DEFAULT 1, receivesReportCards INTEGER NOT NULL DEFAULT 1,
    canPickup INTEGER NOT NULL DEFAULT 1, hasLegalCustody INTEGER NOT NULL DEFAULT 1,
    emergencyContact INTEGER NOT NULL DEFAULT 1, emergencyPriority INTEGER NOT NULL DEFAULT 1,
    notes TEXT, active INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (householdId) REFERENCES Household(id) ON DELETE CASCADE,
    FOREIGN KEY (userId) REFERENCES User(id)
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS HouseholdStudent (
    id TEXT PRIMARY KEY, householdId TEXT NOT NULL, studentId TEXT NOT NULL,
    custody TEXT NOT NULL DEFAULT 'Full', livesHere INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (householdId) REFERENCES Household(id) ON DELETE CASCADE,
    FOREIGN KEY (studentId) REFERENCES Student(id) ON DELETE CASCADE,
    UNIQUE(householdId, studentId)
  )
`);
try { db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS HouseholdStudent_hh_st ON HouseholdStudent(householdId, studentId)`); } catch (_) {}

db.exec(`
  CREATE TABLE IF NOT EXISTS Conversation (
    id TEXT PRIMARY KEY, type TEXT NOT NULL DEFAULT 'DIRECT', name TEXT,
    createdById TEXT NOT NULL, schoolId TEXT, isMonitored INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (createdById) REFERENCES User(id)
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS ConversationMember (
    id TEXT PRIMARY KEY, conversationId TEXT NOT NULL, userId TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'MEMBER', lastReadAt TEXT, muted INTEGER NOT NULL DEFAULT 0,
    joinedAt TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (conversationId) REFERENCES Conversation(id) ON DELETE CASCADE,
    FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE,
    UNIQUE(conversationId, userId)
  )
`);
try { db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS ConversationMember_conv_user ON ConversationMember(conversationId, userId)`); } catch (_) {}

db.exec(`
  CREATE TABLE IF NOT EXISTS Message (
    id TEXT PRIMARY KEY, conversationId TEXT NOT NULL, senderId TEXT NOT NULL,
    content TEXT NOT NULL, refType TEXT, refId TEXT, refLabel TEXT,
    editedAt TEXT, deletedAt TEXT, createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (conversationId) REFERENCES Conversation(id) ON DELETE CASCADE,
    FOREIGN KEY (senderId) REFERENCES User(id)
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS ChatSettings (
    id TEXT PRIMARY KEY, schoolId TEXT, settingKey TEXT NOT NULL,
    settingValue TEXT NOT NULL, updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS EmergencySession (
    id TEXT PRIMARY KEY, initiatedById TEXT NOT NULL, classId TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    createdAt TEXT NOT NULL DEFAULT (datetime('now')), endedAt TEXT,
    FOREIGN KEY (initiatedById) REFERENCES User(id),
    FOREIGN KEY (classId) REFERENCES Class(id)
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS EmergencyMark (
    id TEXT PRIMARY KEY, sessionId TEXT NOT NULL, studentId TEXT NOT NULL,
    status TEXT NOT NULL, note TEXT, markedById TEXT NOT NULL,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (sessionId) REFERENCES EmergencySession(id) ON DELETE CASCADE,
    FOREIGN KEY (studentId) REFERENCES Student(id) ON DELETE CASCADE,
    FOREIGN KEY (markedById) REFERENCES User(id)
  )
`);

// Net-new tables
db.exec(`
  CREATE TABLE IF NOT EXISTS Incident (
    id TEXT PRIMARY KEY, schoolId TEXT, severity INTEGER NOT NULL DEFAULT 2,
    flagged INTEGER NOT NULL DEFAULT 0, flaggedAt TEXT,
    closed INTEGER NOT NULL DEFAULT 0, closedAt TEXT,
    createdById TEXT NOT NULL,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (createdById) REFERENCES User(id)
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS IncidentNote (
    id TEXT PRIMARY KEY, incidentId TEXT NOT NULL, authorId TEXT NOT NULL,
    content TEXT NOT NULL, createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (incidentId) REFERENCES Incident(id) ON DELETE CASCADE,
    FOREIGN KEY (authorId) REFERENCES User(id)
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS IncidentStudent (
    id TEXT PRIMARY KEY, incidentId TEXT NOT NULL, studentId TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'SUBJECT',
    FOREIGN KEY (incidentId) REFERENCES Incident(id) ON DELETE CASCADE,
    FOREIGN KEY (studentId) REFERENCES Student(id) ON DELETE CASCADE,
    UNIQUE(incidentId, studentId)
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS Notification (
    id TEXT PRIMARY KEY, userId TEXT NOT NULL, kind TEXT NOT NULL,
    title TEXT NOT NULL, body TEXT, read INTEGER NOT NULL DEFAULT 0,
    entityId TEXT, entityType TEXT, schoolId TEXT,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS ReportCard (
    id TEXT PRIMARY KEY, studentId TEXT NOT NULL, termId TEXT, schoolId TEXT,
    published INTEGER NOT NULL DEFAULT 0, publishedAt TEXT, publishedById TEXT,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (studentId) REFERENCES Student(id) ON DELETE CASCADE,
    FOREIGN KEY (termId) REFERENCES Term(id),
    FOREIGN KEY (publishedById) REFERENCES User(id)
  )
`);

// Indexes
const idxs = [
  `CREATE INDEX IF NOT EXISTS idx_guardian_householdId ON Guardian(householdId)`,
  `CREATE INDEX IF NOT EXISTS idx_guardian_userId ON Guardian(userId)`,
  `CREATE INDEX IF NOT EXISTS idx_householdstudent_studentId ON HouseholdStudent(studentId)`,
  `CREATE INDEX IF NOT EXISTS idx_conversation_schoolId ON Conversation(schoolId)`,
  `CREATE INDEX IF NOT EXISTS idx_conversationmember_userId ON ConversationMember(userId)`,
  `CREATE INDEX IF NOT EXISTS idx_message_convId_createdAt ON Message(conversationId, createdAt)`,
  `CREATE INDEX IF NOT EXISTS idx_message_senderId ON Message(senderId)`,
  `CREATE INDEX IF NOT EXISTS idx_emergencysession_status ON EmergencySession(status)`,
  `CREATE INDEX IF NOT EXISTS idx_emergencymark_sessionId ON EmergencyMark(sessionId)`,
  `CREATE INDEX IF NOT EXISTS idx_incident_schoolId ON Incident(schoolId, closed)`,
  `CREATE INDEX IF NOT EXISTS idx_incidentnote_incidentId ON IncidentNote(incidentId)`,
  `CREATE INDEX IF NOT EXISTS idx_incidentstudent_studentId ON IncidentStudent(studentId)`,
  `CREATE INDEX IF NOT EXISTS idx_notification_userId ON Notification(userId, read)`,
  `CREATE INDEX IF NOT EXISTS idx_reportcard_studentId ON ReportCard(studentId, termId)`,
];
for (const sql of idxs) { try { db.exec(sql); } catch (_) {} }

db.pragma('foreign_keys = ON');
db.close();
console.log('Migration 0001 complete — all tables created.');
