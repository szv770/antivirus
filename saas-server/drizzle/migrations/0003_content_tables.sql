-- Migration: 0003_content_tables
-- Phase 4: content tables for slides, schedule, messages, settings, RSS feeds, media

CREATE TABLE IF NOT EXISTS "tenant_settings" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY NOT NULL,
  "tenant_id" uuid NOT NULL UNIQUE REFERENCES "tenants"("id") ON DELETE CASCADE,
  "school_name" varchar(255) NOT NULL DEFAULT '',
  "city" varchar(255) NOT NULL DEFAULT '',
  "latitude" varchar(20) NOT NULL DEFAULT '40.6501',
  "longitude" varchar(20) NOT NULL DEFAULT '-73.9496',
  "language" varchar(20) NOT NULL DEFAULT 'bilingual',
  "time_format" varchar(5) NOT NULL DEFAULT '12h',
  "hebrew_font" varchar(100) NOT NULL DEFAULT 'Frank Ruhl Libre',
  "english_font" varchar(100) NOT NULL DEFAULT 'EB Garamond',
  "theme" varchar(50) NOT NULL DEFAULT 'dark',
  "updated_at" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "slides" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY NOT NULL,
  "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "device_id" uuid REFERENCES "devices"("id") ON DELETE CASCADE,
  "type" varchar(50) NOT NULL,
  "title" varchar(255),
  "content" jsonb,
  "position" integer NOT NULL DEFAULT 0,
  "enabled" boolean NOT NULL DEFAULT true,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "schedule_entries" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY NOT NULL,
  "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "device_id" uuid REFERENCES "devices"("id") ON DELETE CASCADE,
  "name" varchar(255) NOT NULL,
  "start_time" varchar(8) NOT NULL,
  "end_time" varchar(8) NOT NULL,
  "days_of_week" jsonb NOT NULL,
  "created_at" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "takeover_messages" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY NOT NULL,
  "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "device_id" uuid REFERENCES "devices"("id") ON DELETE CASCADE,
  "text" varchar(1000) NOT NULL,
  "style" varchar(50) NOT NULL DEFAULT 'general',
  "duration_seconds" integer,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "rss_feeds" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY NOT NULL,
  "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "label" varchar(255) NOT NULL,
  "url" varchar(2048) NOT NULL,
  "created_at" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "media_files" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY NOT NULL,
  "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "r2_key" varchar(1000) NOT NULL,
  "filename" varchar(500) NOT NULL,
  "mime_type" varchar(100) NOT NULL,
  "size_bytes" integer NOT NULL,
  "created_at" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint

-- Enable RLS on all new tables
ALTER TABLE "tenant_settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "slides" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "schedule_entries" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "takeover_messages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "rss_feeds" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "media_files" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

-- RLS policies: tenant isolation via app.current_tenant_id session variable
CREATE POLICY "tenant_settings_tenant_isolation" ON "tenant_settings"
  USING (tenant_id::text = current_setting('app.current_tenant_id', true));

CREATE POLICY "slides_tenant_isolation" ON "slides"
  USING (tenant_id::text = current_setting('app.current_tenant_id', true));

CREATE POLICY "schedule_entries_tenant_isolation" ON "schedule_entries"
  USING (tenant_id::text = current_setting('app.current_tenant_id', true));

CREATE POLICY "takeover_messages_tenant_isolation" ON "takeover_messages"
  USING (tenant_id::text = current_setting('app.current_tenant_id', true));

CREATE POLICY "rss_feeds_tenant_isolation" ON "rss_feeds"
  USING (tenant_id::text = current_setting('app.current_tenant_id', true));

CREATE POLICY "media_files_tenant_isolation" ON "media_files"
  USING (tenant_id::text = current_setting('app.current_tenant_id', true));
