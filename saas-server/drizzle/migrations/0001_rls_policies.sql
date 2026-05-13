-- Enable RLS on tenant-scoped tables
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;

-- Policy: app code must SET LOCAL app.current_tenant_id before querying
-- Returns NULL (no error) if setting not present, which means no rows (safe default)
CREATE POLICY tenant_isolation ON devices
  USING (
    current_setting('app.current_tenant_id', true) IS NOT NULL
    AND tenant_id = current_setting('app.current_tenant_id', true)::uuid
  );

-- Super admin bypass role (used by super admin session)
-- NOTE: This is a placeholder. In production, configure a DB role that bypasses RLS.
-- For now, all queries from the app code use SET LOCAL to scope correctly.
