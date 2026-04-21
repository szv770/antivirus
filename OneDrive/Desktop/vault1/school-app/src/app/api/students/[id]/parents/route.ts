/**
 * CRIT-08 — Parent-student link management.
 *
 * POST   /api/students/[id]/parents  — admin creates a verified link (audit logged)
 * DELETE /api/students/[id]/parents  — admin removes a link     (audit logged)
 *
 * Only ADMIN / SUPERDEV / DEV may call these endpoints.
 * Parents can NEVER create or remove their own links (self-service is blocked).
 */

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

function newId() {
  return randomUUID().replace(/-/g, "").slice(0, 25);
}

const ADMIN_ROLES = ["ADMIN", "SUPERDEV", "DEV"] as const;

function writeAuditLog(
  actorId: string,
  action: string,
  entityId: string | null,
  payload: object
) {
  db.prepare(`
    INSERT INTO AuditLog (id, userId, action, entity, entityId, newValue, createdAt)
    VALUES (?, ?, ?, 'ParentStudent', ?, ?, ?)
  `).run(newId(), actorId, action, entityId, JSON.stringify(payload), new Date().toISOString());
}

/** POST /api/students/[id]/parents — admin creates a parent-student link */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ADMIN_ROLES.includes(user.role as typeof ADMIN_ROLES[number])) {
    return NextResponse.json({ error: "Forbidden: only admins can link parents to students" }, { status: 403 });
  }

  const { id: studentId } = await params;
  const { parentId, relationship = "Parent", isPrimary = false } = await req.json();

  if (!parentId) {
    return NextResponse.json({ error: "parentId is required" }, { status: 400 });
  }

  const student = db.prepare("SELECT id FROM Student WHERE id = ? AND active = 1").get(studentId);
  if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });

  const parent = db.prepare("SELECT id FROM User WHERE id = ? AND role = 'PARENT' AND active = 1").get(parentId);
  if (!parent) return NextResponse.json({ error: "Parent user not found" }, { status: 404 });

  const existing = db.prepare("SELECT id FROM ParentStudent WHERE parentId = ? AND studentId = ?").get(parentId, studentId);
  if (existing) {
    return NextResponse.json({ error: "Link already exists" }, { status: 409 });
  }

  const linkId = newId();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO ParentStudent (id, parentId, studentId, relationship, isPrimary, createdBy, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(linkId, parentId, studentId, relationship, isPrimary ? 1 : 0, user.id, now);

  writeAuditLog(user.id, "PARENT_LINK_CREATED", linkId, { parentId, studentId, relationship, isPrimary });

  return NextResponse.json({ success: true, linkId }, { status: 201 });
}

/** DELETE /api/students/[id]/parents — admin removes a parent-student link */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ADMIN_ROLES.includes(user.role as typeof ADMIN_ROLES[number])) {
    return NextResponse.json({ error: "Forbidden: only admins can remove parent-student links" }, { status: 403 });
  }

  const { id: studentId } = await params;
  const { parentId } = await req.json();

  if (!parentId) {
    return NextResponse.json({ error: "parentId is required" }, { status: 400 });
  }

  const link = db.prepare("SELECT id FROM ParentStudent WHERE parentId = ? AND studentId = ?").get(parentId, studentId) as { id: string } | undefined;
  if (!link) {
    return NextResponse.json({ error: "Link not found" }, { status: 404 });
  }

  db.prepare("DELETE FROM ParentStudent WHERE id = ?").run(link.id);

  writeAuditLog(user.id, "PARENT_LINK_DELETED", link.id, { parentId, studentId });

  return NextResponse.json({ success: true });
}
