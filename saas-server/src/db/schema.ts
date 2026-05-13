import { pgTable, uuid, varchar, boolean, timestamp, text, jsonb, integer } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { sql } from 'drizzle-orm';

// ─── Tenants (organizations: shuls, yeshivos, schools, etc.) ─────────────────
export const tenants = pgTable('tenants', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  contactEmail: varchar('contact_email', { length: 255 }).notNull(),
  status: varchar('status', { length: 20 }).notNull().default('active'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Tenant Admins (org login credentials) ───────────────────────────────────
export const tenantAdmins = pgTable('tenant_admins', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  username: varchar('username', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  forcePasswordReset: boolean('force_password_reset').notNull().default(true),
  lastLogin: timestamp('last_login'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Devices (physical Pi screens) ───────────────────────────────────────────
export const devices = pgTable('devices', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull().default('Main Screen'),
  serialNumber: varchar('serial_number', { length: 100 }),
  encryptedIdentityKey: text('encrypted_identity_key'),
  provisioningSecret: varchar('provisioning_secret', { length: 255 }),
  screenTokenHash: varchar('screen_token_hash', { length: 255 }),
  tokenExpiresAt: timestamp('token_expires_at'),
  lastHeartbeatAt: timestamp('last_heartbeat_at'),
  lastHeartbeatIp: varchar('last_heartbeat_ip', { length: 45 }),
  previousHeartbeatIp: varchar('previous_heartbeat_ip', { length: 45 }),
  provisioningLinkCode: varchar('provisioning_link_code', { length: 100 }),
  provisioningLinkExpiresAt: timestamp('provisioning_link_expires_at'),
  status: varchar('status', { length: 20 }).notNull().default('pending'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Super Admins (seller/operator only — you) ────────────────────────────────
export const superAdmins = pgTable('super_admins', {
  id: uuid('id').defaultRandom().primaryKey(),
  username: varchar('username', { length: 100 }).notNull().unique(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  totpSecret: varchar('totp_secret', { length: 100 }),
  totpEnabled: boolean('totp_enabled').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Audit Log (append-only, NEVER update or delete) ─────────────────────────
export const auditLog = pgTable('audit_log', {
  id: uuid('id').defaultRandom().primaryKey(),
  actorType: varchar('actor_type', { length: 30 }).notNull(), // 'system' | 'tenant_admin' | 'super_admin'
  actorId: uuid('actor_id'),
  action: varchar('action', { length: 100 }).notNull(),
  targetType: varchar('target_type', { length: 50 }),
  targetId: uuid('target_id'),
  metadata: jsonb('metadata'),
  digest: varchar('digest', { length: 64 }).notNull(), // SHA-256 hex
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Tenant Settings (one row per tenant) ────────────────────────────────────
export const tenantSettings = pgTable('tenant_settings', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().unique().references(() => tenants.id, { onDelete: 'cascade' }),
  schoolName: varchar('school_name', { length: 255 }).notNull().default(''),
  city: varchar('city', { length: 255 }).notNull().default(''),
  latitude: varchar('latitude', { length: 20 }).notNull().default('40.6501'),
  longitude: varchar('longitude', { length: 20 }).notNull().default('-73.9496'),
  language: varchar('language', { length: 20 }).notNull().default('bilingual'),
  timeFormat: varchar('time_format', { length: 5 }).notNull().default('12h'),
  hebrewFont: varchar('hebrew_font', { length: 100 }).notNull().default('Frank Ruhl Libre'),
  englishFont: varchar('english_font', { length: 100 }).notNull().default('EB Garamond'),
  theme: varchar('theme', { length: 50 }).notNull().default('dark'),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ─── Slides ───────────────────────────────────────────────────────────────────
export const slides = pgTable('slides', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  deviceId: uuid('device_id').references(() => devices.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 50 }).notNull(),
  title: varchar('title', { length: 255 }),
  content: jsonb('content'),
  position: integer('position').notNull().default(0),
  enabled: boolean('enabled').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ─── Schedule Entries ─────────────────────────────────────────────────────────
export const scheduleEntries = pgTable('schedule_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  deviceId: uuid('device_id').references(() => devices.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  startTime: varchar('start_time', { length: 8 }).notNull(),
  endTime: varchar('end_time', { length: 8 }).notNull(),
  daysOfWeek: jsonb('days_of_week').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Takeover Messages ────────────────────────────────────────────────────────
export const takeoverMessages = pgTable('takeover_messages', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  deviceId: uuid('device_id').references(() => devices.id, { onDelete: 'cascade' }),
  text: varchar('text', { length: 1000 }).notNull(),
  style: varchar('style', { length: 50 }).notNull().default('general'),
  durationSeconds: integer('duration_seconds'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── RSS Feeds ────────────────────────────────────────────────────────────────
export const rssFeeds = pgTable('rss_feeds', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  label: varchar('label', { length: 255 }).notNull(),
  url: varchar('url', { length: 2048 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Media Files ──────────────────────────────────────────────────────────────
export const mediaFiles = pgTable('media_files', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  r2Key: varchar('r2_key', { length: 1000 }).notNull(),
  filename: varchar('filename', { length: 500 }).notNull(),
  mimeType: varchar('mime_type', { length: 100 }).notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Relations ────────────────────────────────────────────────────────────────
export const tenantsRelations = relations(tenants, ({ many }) => ({
  admins: many(tenantAdmins),
  devices: many(devices),
}));

export const tenantAdminsRelations = relations(tenantAdmins, ({ one }) => ({
  tenant: one(tenants, { fields: [tenantAdmins.tenantId], references: [tenants.id] }),
}));

export const devicesRelations = relations(devices, ({ one }) => ({
  tenant: one(tenants, { fields: [devices.tenantId], references: [tenants.id] }),
}));

export const tenantSettingsRelations = relations(tenantSettings, ({ one }) => ({
  tenant: one(tenants, { fields: [tenantSettings.tenantId], references: [tenants.id] }),
}));

export const slidesRelations = relations(slides, ({ one }) => ({
  tenant: one(tenants, { fields: [slides.tenantId], references: [tenants.id] }),
  device: one(devices, { fields: [slides.deviceId], references: [devices.id] }),
}));

export const scheduleEntriesRelations = relations(scheduleEntries, ({ one }) => ({
  tenant: one(tenants, { fields: [scheduleEntries.tenantId], references: [tenants.id] }),
  device: one(devices, { fields: [scheduleEntries.deviceId], references: [devices.id] }),
}));

export const takeoverMessagesRelations = relations(takeoverMessages, ({ one }) => ({
  tenant: one(tenants, { fields: [takeoverMessages.tenantId], references: [tenants.id] }),
  device: one(devices, { fields: [takeoverMessages.deviceId], references: [devices.id] }),
}));

export const rssFeedsRelations = relations(rssFeeds, ({ one }) => ({
  tenant: one(tenants, { fields: [rssFeeds.tenantId], references: [tenants.id] }),
}));

export const mediaFilesRelations = relations(mediaFiles, ({ one }) => ({
  tenant: one(tenants, { fields: [mediaFiles.tenantId], references: [tenants.id] }),
}));
