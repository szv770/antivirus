/**
 * Security test helpers — in-memory SQLite matching the app schema.
 * Keeps tests fast and hermetic: no disk I/O, no shared state between runs.
 */
import Database from "better-sqlite3";
import jwt from "jsonwebtoken";

// ─── Schema DDL (mirrors prisma/schema.prisma + seed tables) ──────────────────

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS User (
  id           TEXT PRIMARY KEY,
  email        TEXT UNIQUE NOT NULL,
  passwordHash TEXT NOT NULL,
  firstName    TEXT NOT NULL,
  lastName     TEXT NOT NULL,
  role         TEXT NOT NULL,
  phone        TEXT,
  avatarUrl    TEXT,
  active       INTEGER NOT NULL DEFAULT 1,
  failedLoginAttempts INTEGER NOT NULL DEFAULT 0,
  lockedUntil  TEXT,
  createdAt    TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS Student (
  id          TEXT PRIMARY KEY,
  firstName   TEXT NOT NULL,
  lastName    TEXT NOT NULL,
  hebrewName  TEXT,
  dateOfBirth TEXT,
  gradeId     TEXT,
  dormRoom    TEXT,
  studentId   TEXT,
  photoUrl    TEXT,
  active      INTEGER NOT NULL DEFAULT 1,
  notes       TEXT,
  userId      TEXT UNIQUE,
  createdAt   TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ParentStudent (
  id           TEXT PRIMARY KEY,
  parentId     TEXT NOT NULL,
  studentId    TEXT NOT NULL,
  relationship TEXT NOT NULL DEFAULT 'Parent',
  isPrimary    INTEGER NOT NULL DEFAULT 0,
  createdBy    TEXT,
  createdAt    TEXT,
  guardianId   TEXT,
  UNIQUE(parentId, studentId)
);

CREATE TABLE IF NOT EXISTS GradeLevel (
  id       TEXT PRIMARY KEY,
  name     TEXT NOT NULL,
  nameHe   TEXT,
  schoolId TEXT NOT NULL,
  "order"  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Class (
  id       TEXT PRIMARY KEY,
  name     TEXT NOT NULL,
  schoolId TEXT NOT NULL,
  gradeId  TEXT
);

CREATE TABLE IF NOT EXISTS ClassTeacher (
  id        TEXT PRIMARY KEY,
  classId   TEXT NOT NULL,
  teacherId TEXT NOT NULL,
  role      TEXT NOT NULL DEFAULT 'PRIMARY',
  UNIQUE(classId, teacherId)
);

CREATE TABLE IF NOT EXISTS ClassStudent (
  id        TEXT PRIMARY KEY,
  classId   TEXT NOT NULL,
  studentId TEXT NOT NULL,
  UNIQUE(classId, studentId)
);

CREATE TABLE IF NOT EXISTS Subject (
  id     TEXT PRIMARY KEY,
  name   TEXT NOT NULL,
  nameHe TEXT,
  "order" INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS GradeCategory (
  id        TEXT PRIMARY KEY,
  name      TEXT NOT NULL,
  subjectId TEXT NOT NULL,
  weight    REAL NOT NULL DEFAULT 100,
  "order"   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Assignment (
  id                  TEXT PRIMARY KEY,
  title               TEXT NOT NULL,
  categoryId          TEXT NOT NULL,
  maxPoints           REAL NOT NULL DEFAULT 100,
  date                TEXT NOT NULL,
  dateEnd             TEXT,
  description         TEXT,
  publishedToStudents INTEGER NOT NULL DEFAULT 0,
  gradingMode         TEXT NOT NULL DEFAULT 'POINTS',
  includeFinal        INTEGER NOT NULL DEFAULT 1,
  parentNotifyBelow   INTEGER,
  createdAt           TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS RubricScale (
  id           TEXT PRIMARY KEY,
  assignmentId TEXT NOT NULL,
  label        TEXT NOT NULL,
  description  TEXT,
  points       REAL NOT NULL,
  "order"      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS GradeEntry (
  id           TEXT PRIMARY KEY,
  assignmentId TEXT NOT NULL,
  studentId    TEXT NOT NULL,
  points       REAL,
  code         TEXT,
  comment      TEXT,
  createdAt    TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt    TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(assignmentId, studentId)
);

CREATE TABLE IF NOT EXISTS AttendanceRecord (
  id         TEXT PRIMARY KEY,
  studentId  TEXT NOT NULL,
  classId    TEXT,
  periodId   TEXT,
  date       TEXT NOT NULL,
  status     TEXT NOT NULL,
  minutes    INTEGER,
  excused    INTEGER NOT NULL DEFAULT 0,
  reason     TEXT,
  note       TEXT,
  staffNote  TEXT,
  markedById TEXT NOT NULL,
  createdAt  TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(studentId, date, periodId)
);

CREATE TABLE IF NOT EXISTS EditSuggestion (
  id             TEXT PRIMARY KEY,
  studentId      TEXT NOT NULL,
  suggestedById  TEXT NOT NULL,
  field          TEXT NOT NULL,
  currentValue   TEXT,
  suggestedValue TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'PENDING',
  createdAt      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS AuditLog (
  id        TEXT PRIMARY KEY,
  userId    TEXT NOT NULL,
  action    TEXT NOT NULL,
  entity    TEXT NOT NULL,
  entityId  TEXT,
  oldValue  TEXT,
  newValue  TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS Incident (
  id          TEXT PRIMARY KEY,
  schoolId    TEXT,
  severity    INTEGER NOT NULL DEFAULT 2,
  flagged     INTEGER NOT NULL DEFAULT 0,
  flaggedAt   TEXT,
  closed      INTEGER NOT NULL DEFAULT 0,
  closedAt    TEXT,
  createdById TEXT NOT NULL,
  createdAt   TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS IncidentNote (
  id         TEXT PRIMARY KEY,
  incidentId TEXT NOT NULL,
  authorId   TEXT NOT NULL,
  content    TEXT NOT NULL,
  createdAt  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS IncidentStudent (
  id            TEXT PRIMARY KEY,
  incidentId    TEXT NOT NULL,
  studentId     TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'SUBJECT',
  parentVisible INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Notification (
  id         TEXT PRIMARY KEY,
  userId     TEXT NOT NULL,
  kind       TEXT NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT,
  entityId   TEXT,
  entityType TEXT,
  schoolId   TEXT,
  read       INTEGER NOT NULL DEFAULT 0,
  createdAt  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ReportCard (
  id            TEXT PRIMARY KEY,
  studentId     TEXT NOT NULL,
  type          TEXT NOT NULL DEFAULT 'REPORT_CARD',
  termId        TEXT,
  schoolId      TEXT,
  dateStart     TEXT,
  dateEnd       TEXT,
  published     INTEGER NOT NULL DEFAULT 0,
  publishedAt   TEXT,
  publishedById TEXT,
  createdById   TEXT NOT NULL,
  createdAt     TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS AbsenceRequest (
  id          TEXT PRIMARY KEY,
  studentId   TEXT NOT NULL,
  requestedBy TEXT NOT NULL,
  dateStart   TEXT NOT NULL,
  dateEnd     TEXT NOT NULL,
  reason      TEXT,
  note        TEXT,
  status      TEXT NOT NULL DEFAULT 'PENDING',
  decidedBy   TEXT,
  decidedAt   TEXT,
  createdAt   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS Conversation (
  id          TEXT PRIMARY KEY,
  type        TEXT NOT NULL DEFAULT 'DIRECT',
  name        TEXT,
  createdById TEXT NOT NULL,
  schoolId    TEXT,
  isMonitored INTEGER NOT NULL DEFAULT 1,
  createdAt   TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ConversationMember (
  id             TEXT PRIMARY KEY,
  conversationId TEXT NOT NULL,
  userId         TEXT NOT NULL,
  role           TEXT NOT NULL DEFAULT 'MEMBER',
  lastReadAt     TEXT,
  muted          INTEGER NOT NULL DEFAULT 0,
  joinedAt       TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(conversationId, userId)
);

CREATE TABLE IF NOT EXISTS Message (
  id             TEXT PRIMARY KEY,
  conversationId TEXT NOT NULL,
  senderId       TEXT NOT NULL,
  content        TEXT NOT NULL,
  refType        TEXT,
  refId          TEXT,
  refLabel       TEXT,
  editedAt       TEXT,
  deletedAt      TEXT,
  createdAt      TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

// ─── In-memory DB factory ──────────────────────────────────────────────────────

export function createTestDb(): Database.Database {
  const db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA_SQL);
  return db;
}

// ─── User fixture helpers ──────────────────────────────────────────────────────

let _seq = 0;
function uid(prefix = "u"): string {
  return `${prefix}_${++_seq}_${Math.random().toString(36).slice(2, 7)}`;
}

export interface TestUser {
  id: string;
  email: string;
  role: string;
  firstName: string;
  lastName: string;
  passwordHash: string;
}

/**
 * Insert a user row directly into a test DB and return the record.
 * password is not hashed here — for auth tests, supply the hash explicitly.
 */
export function seedUser(
  db: Database.Database,
  overrides: Partial<TestUser> & { passwordHash?: string; active?: number } = {}
): TestUser {
  const user: TestUser = {
    id: overrides.id ?? uid("user"),
    email: overrides.email ?? `${uid("mail")}@test.example`,
    role: overrides.role ?? "TEACHER",
    firstName: overrides.firstName ?? "Test",
    lastName: overrides.lastName ?? "User",
    passwordHash: overrides.passwordHash ?? "$$hashed$$",
  };
  db.prepare(`
    INSERT INTO User (id, email, passwordHash, firstName, lastName, role, active)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(user.id, user.email, user.passwordHash, user.firstName, user.lastName, user.role, overrides.active ?? 1);
  return user;
}

export function seedStudent(
  db: Database.Database,
  overrides: Partial<{ id: string; firstName: string; lastName: string; active: number }> = {}
) {
  const s = {
    id: overrides.id ?? uid("stu"),
    firstName: overrides.firstName ?? "Moishe",
    lastName: overrides.lastName ?? "Goldberg",
    active: overrides.active ?? 1,
  };
  db.prepare(`
    INSERT INTO Student (id, firstName, lastName, active)
    VALUES (?, ?, ?, ?)
  `).run(s.id, s.firstName, s.lastName, s.active);
  return s;
}

// ─── JWT helpers ──────────────────────────────────────────────────────────────

/** Sign a token with a given secret (for testing rejection of wrong-secret tokens). */
export function signToken(
  payload: { userId: string; role: string },
  secret: string,
  algorithm: jwt.Algorithm = "HS256"
): string {
  return jwt.sign(payload, secret, { expiresIn: "1h", algorithm });
}

/** Decode without verification — useful for asserting payload shape. */
export function decodeToken(token: string) {
  return jwt.decode(token);
}
