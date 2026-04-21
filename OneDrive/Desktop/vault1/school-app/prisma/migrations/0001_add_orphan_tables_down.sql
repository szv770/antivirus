-- ============================================================
-- MIGRATION 0001 DOWN — Remove net-new orphan tables
-- Phase 2, Step 1 (reverse)
--
-- Only drops tables that were newly CREATED by this migration.
-- Tables that already existed (Household, Guardian, Conversation,
-- EmergencySession, etc.) are left in place to preserve seed data.
-- ============================================================

-- Drop net-new tables in reverse dependency order
DROP TABLE IF EXISTS ReportCard;
DROP TABLE IF EXISTS Notification;
DROP TABLE IF EXISTS IncidentStudent;
DROP TABLE IF EXISTS IncidentNote;
DROP TABLE IF EXISTS Incident;

-- Note: Household, Guardian, HouseholdStudent, Conversation,
-- ConversationMember, Message, ChatSettings, EmergencySession,
-- EmergencyMark were pre-existing and are NOT dropped here.
-- To roll back those tables, restore from backup.
