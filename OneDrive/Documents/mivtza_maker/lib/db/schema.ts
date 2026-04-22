import { sqliteTable, text, integer, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const moisdos = sqliteTable('moisdos', {
  id:          text('id').primaryKey(),
  clerkOrgId:  text('clerk_org_id').unique().notNull(),
  name:        text('name').notNull(),
  nameHeb:     text('name_heb'),
  tier:        text('tier', { enum: ['TRIAL', 'ACTIVE', 'ENTERPRISE'] })
                 .notNull()
                 .default('TRIAL'),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull(),
})

export const students = sqliteTable('students', {
  id:          text('id').primaryKey(),
  moisedId:    text('moised_id').notNull().references(() => moisdos.id),
  firstName:   text('first_name').notNull(),
  lastName:    text('last_name').notNull(),
  nameHeb:     text('name_heb'),
  code:        text('code').notNull(),
  grade:       text('grade'),
  bunk:        text('bunk'),
  metadata:    text('metadata'),             // arbitrary JSON blob — parse before use
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull(),
}, (t) => ({
  uniqueCode: uniqueIndex('students_moised_code_idx').on(t.moisedId, t.code),
}))

export const mivtzas = sqliteTable('mivtzas', {
  id:          text('id').primaryKey(),
  moisedId:    text('moised_id').notNull().references(() => moisdos.id),
  title:       text('title').notNull(),
  titleHeb:    text('title_heb').notNull(),
  type:        text('type', { enum: ['BINARY', 'QUANTITATIVE', 'TIME_BASED'] }).notNull(),
  startDate:   integer('start_date', { mode: 'timestamp' }).notNull(),
  endDate:     integer('end_date', { mode: 'timestamp' }).notNull(),
  hebStart:    text('heb_start'),
  isActive:    integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull(),
})

// NOTE: levels does not carry moised_id — tenant isolation is via mivtza_id → mivtzas.moised_id join.
// This is deliberate: levels are always queried through their parent mivtza.
export const levels = sqliteTable('levels', {
  id:          text('id').primaryKey(),
  mivtzaId:    text('mivtza_id').notNull().references(() => mivtzas.id),
  letter:      text('letter', { enum: ['ALEF', 'BET', 'GIMEL', 'DALET', 'HEY'] }).notNull(),
  nameHeb:     text('name_heb').notNull(),
  minPoints:   integer('min_points').notNull(),
  maxPoints:   integer('max_points'),
  color:       text('color', { enum: ['gold', 'blue', 'violet', 'pink', 'emerald'] }).notNull(),
}, (t) => ({
  uniqueLetter: uniqueIndex('levels_mivtza_letter_idx').on(t.mivtzaId, t.letter),
}))

export const missionEntries = sqliteTable('mission_entries', {
  id:          text('id').primaryKey(),
  moisedId:    text('moised_id').notNull().references(() => moisdos.id),
  mivtzaId:    text('mivtza_id').notNull().references(() => mivtzas.id),
  studentId:   text('student_id').notNull().references(() => students.id),
  levelId:     text('level_id').notNull().references(() => levels.id),
  points:      integer('points').notNull().default(1),
  loggedBy:    text('logged_by').notNull(),
  loggedAt:    integer('logged_at', { mode: 'timestamp' }).notNull(),
  note:        text('note'),
})

// NOTE: thresholdRules does not carry moised_id — tenant isolation is via mivtza_id → mivtzas.moised_id.
export const thresholdRules = sqliteTable('threshold_rules', {
  id:             text('id').primaryKey(),
  mivtzaId:       text('mivtza_id').notNull().references(() => mivtzas.id),
  name:           text('name').notNull(),
  conditionJson:  text('condition_json').notNull(),
  badgeLabel:     text('badge_label').notNull(),
  isActive:       integer('is_active', { mode: 'boolean' }).notNull().default(true),
})

export const badges = sqliteTable('badges', {
  id:          text('id').primaryKey(),
  moisedId:    text('moised_id').notNull().references(() => moisdos.id),
  studentId:   text('student_id').notNull().references(() => students.id),
  ruleId:      text('rule_id').notNull().references(() => thresholdRules.id),
  label:       text('label').notNull(),
  awardedAt:   integer('awarded_at', { mode: 'timestamp' }).notNull(),
})

export const auditLog = sqliteTable('audit_log', {
  id:          text('id').primaryKey(),
  moisedId:    text('moised_id').references(() => moisdos.id), // null = god-mode system events (e.g., org creation, impersonation) that have no tenant scope
  actorId:     text('actor_id').notNull(),
  actorRole:   text('actor_role').notNull(),
  action:      text('action').notNull(),
  targetId:    text('target_id'),
  payloadJson: text('payload_json'),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull(),
})
