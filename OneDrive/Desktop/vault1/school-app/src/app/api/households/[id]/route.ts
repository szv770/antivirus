import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { randomUUID } from "crypto";

function cuid() {
  return randomUUID().replace(/-/g, "").slice(0, 25);
}

interface HouseholdRow {
  id: string;
  familyName: string;
  address1: string | null;
  address2: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  country: string | null;
  homePhone: string | null;
  primaryEmail: string | null;
  notes: string | null;
  language: string | null;
  maritalStatus: string | null;
  active: number;
  createdAt: string;
  updatedAt: string;
}

interface GuardianRow {
  id: string;
  householdId: string;
  userId: string | null;
  firstName: string;
  lastName: string;
  relationship: string;
  gender: string | null;
  email: string | null;
  cellPhone: string | null;
  workPhone: string | null;
  employer: string | null;
  occupation: string | null;
  isPrimary: number;
  receivesEmail: number;
  receivesSMS: number;
  receivesReportCards: number;
  canPickup: number;
  hasLegalCustody: number;
  emergencyContact: number;
  emergencyPriority: number;
  notes: string | null;
  active: number;
}

interface HouseholdStudentRow {
  id: string;
  studentId: string;
  studentFirstName: string;
  studentLastName: string;
  gradeName: string | null;
  gradeId: string | null;
  custody: string;
  livesHere: number;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPERDEV" && user.role !== "DEV")) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await params;

  const household = db.prepare(`
    SELECT * FROM Household WHERE id = ? AND active = 1
  `).get(id) as HouseholdRow | undefined;

  if (!household) {
    return NextResponse.json({ error: "Household not found" }, { status: 404 });
  }

  const guardians = db.prepare(`
    SELECT * FROM Guardian WHERE householdId = ? AND active = 1
    ORDER BY isPrimary DESC, emergencyPriority ASC
  `).all(id) as GuardianRow[];

  const students = db.prepare(`
    SELECT hs.id, hs.studentId, hs.custody, hs.livesHere,
           s.firstName as studentFirstName, s.lastName as studentLastName,
           g.name as gradeName, g.id as gradeId
    FROM HouseholdStudent hs
    JOIN Student s ON hs.studentId = s.id
    LEFT JOIN GradeLevel g ON s.gradeId = g.id
    WHERE hs.householdId = ? AND s.active = 1
  `).all(id) as HouseholdStudentRow[];

  return NextResponse.json({
    household: {
      id: household.id,
      familyName: household.familyName,
      address1: household.address1,
      address2: household.address2,
      city: household.city,
      state: household.state,
      zip: household.zip,
      country: household.country,
      homePhone: household.homePhone,
      primaryEmail: household.primaryEmail,
      notes: household.notes,
      language: household.language,
      maritalStatus: household.maritalStatus,
      createdAt: household.createdAt,
      updatedAt: household.updatedAt,
    },
    guardians: guardians.map((g) => ({
      id: g.id,
      firstName: g.firstName,
      lastName: g.lastName,
      relationship: g.relationship,
      gender: g.gender,
      email: g.email,
      cellPhone: g.cellPhone,
      workPhone: g.workPhone,
      employer: g.employer,
      occupation: g.occupation,
      isPrimary: !!g.isPrimary,
      receivesEmail: !!g.receivesEmail,
      receivesSMS: !!g.receivesSMS,
      receivesReportCards: !!g.receivesReportCards,
      canPickup: !!g.canPickup,
      hasLegalCustody: !!g.hasLegalCustody,
      emergencyContact: !!g.emergencyContact,
      emergencyPriority: g.emergencyPriority,
      userId: g.userId,
      notes: g.notes,
    })),
    students: students.map((s) => ({
      id: s.studentId,
      firstName: s.studentFirstName,
      lastName: s.studentLastName,
      grade: s.gradeId ? { id: s.gradeId, name: s.gradeName } : null,
      custody: s.custody,
      livesHere: !!s.livesHere,
      linkId: s.id,
    })),
  });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPERDEV" && user.role !== "DEV")) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await params;
  const now = new Date().toISOString();

  try {
    const existing = db.prepare("SELECT id FROM Household WHERE id = ? AND active = 1").get(id) as { id: string } | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Household not found" }, { status: 404 });
    }

    const data = await req.json();

    // Update household fields
    if (data.household) {
      const h = data.household;
      db.prepare(`
        UPDATE Household SET
          familyName = COALESCE(?, familyName),
          address1 = ?, address2 = ?, city = ?, state = ?, zip = ?,
          country = COALESCE(?, country),
          homePhone = ?, primaryEmail = ?, notes = ?,
          language = COALESCE(?, language),
          maritalStatus = ?,
          updatedAt = ?
        WHERE id = ?
      `).run(
        h.familyName || null,
        h.address1 !== undefined ? h.address1 || null : null,
        h.address2 !== undefined ? h.address2 || null : null,
        h.city !== undefined ? h.city || null : null,
        h.state !== undefined ? h.state || null : null,
        h.zip !== undefined ? h.zip || null : null,
        h.country || null,
        h.homePhone !== undefined ? h.homePhone || null : null,
        h.primaryEmail !== undefined ? h.primaryEmail || null : null,
        h.notes !== undefined ? h.notes || null : null,
        h.language || null,
        h.maritalStatus !== undefined ? h.maritalStatus || null : null,
        now,
        id,
      );
    }

    // Update guardians
    if (data.guardians && Array.isArray(data.guardians)) {
      // Get existing guardian IDs
      const existingGuardians = db.prepare("SELECT id FROM Guardian WHERE householdId = ?").all(id) as { id: string }[];
      const existingIds = new Set(existingGuardians.map((g) => g.id));
      const incomingIds = new Set<string>();

      for (const g of data.guardians) {
        if (!g.firstName || !g.lastName) continue;

        if (g.id && existingIds.has(g.id)) {
          // Update existing guardian
          incomingIds.add(g.id);

          // Auto-link to user if email matches
          let userId = g.userId || null;
          if (g.email && !userId) {
            const existingUser = db.prepare("SELECT id FROM User WHERE email = ?").get(g.email.toLowerCase()) as { id: string } | undefined;
            if (existingUser) userId = existingUser.id;
          }

          db.prepare(`
            UPDATE Guardian SET
              firstName = ?, lastName = ?, relationship = ?,
              gender = ?, email = ?, cellPhone = ?, workPhone = ?,
              employer = ?, occupation = ?,
              isPrimary = ?, receivesEmail = ?, receivesSMS = ?,
              receivesReportCards = ?, canPickup = ?, hasLegalCustody = ?,
              emergencyContact = ?, emergencyPriority = ?, notes = ?,
              userId = ?, updatedAt = ?
            WHERE id = ?
          `).run(
            g.firstName, g.lastName, g.relationship || "Father",
            g.gender || null, g.email ? g.email.toLowerCase() : null,
            g.cellPhone || null, g.workPhone || null,
            g.employer || null, g.occupation || null,
            g.isPrimary ? 1 : 0, g.receivesEmail !== false ? 1 : 0,
            g.receivesSMS !== false ? 1 : 0, g.receivesReportCards !== false ? 1 : 0,
            g.canPickup !== false ? 1 : 0, g.hasLegalCustody !== false ? 1 : 0,
            g.emergencyContact !== false ? 1 : 0, g.emergencyPriority || 1,
            g.notes || null, userId, now,
            g.id,
          );
        } else {
          // New guardian
          let userId: string | null = null;
          if (g.email) {
            const existingUser = db.prepare("SELECT id FROM User WHERE email = ?").get(g.email.toLowerCase()) as { id: string } | undefined;
            if (existingUser) {
              userId = existingUser.id;
            } else if (g.createAccount !== false) {
              userId = cuid();
              const tempPassword = randomUUID().slice(0, 12);
              const passwordHash = await hashPassword(tempPassword);
              db.prepare(`
                INSERT INTO User (id, email, passwordHash, firstName, lastName, role, phone, active, createdAt, updatedAt)
                VALUES (?, ?, ?, ?, ?, 'PARENT', ?, 1, ?, ?)
              `).run(userId, g.email.toLowerCase(), passwordHash, g.firstName, g.lastName, g.cellPhone || null, now, now);
            }
          }

          const newId = cuid();
          incomingIds.add(newId);
          db.prepare(`
            INSERT INTO Guardian (id, householdId, userId, firstName, lastName, relationship, gender, email, cellPhone, workPhone, employer, occupation, isPrimary, receivesEmail, receivesSMS, receivesReportCards, canPickup, hasLegalCustody, emergencyContact, emergencyPriority, notes, active, createdAt, updatedAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
          `).run(
            newId, id, userId,
            g.firstName, g.lastName, g.relationship || "Father",
            g.gender || null, g.email ? g.email.toLowerCase() : null,
            g.cellPhone || null, g.workPhone || null,
            g.employer || null, g.occupation || null,
            g.isPrimary ? 1 : 0, g.receivesEmail !== false ? 1 : 0,
            g.receivesSMS !== false ? 1 : 0, g.receivesReportCards !== false ? 1 : 0,
            g.canPickup !== false ? 1 : 0, g.hasLegalCustody !== false ? 1 : 0,
            g.emergencyContact !== false ? 1 : 0, g.emergencyPriority || 1,
            g.notes || null, now, now,
          );
        }
      }

      // Soft-delete guardians not in incoming list
      for (const existingId of existingIds) {
        if (!incomingIds.has(existingId)) {
          db.prepare("UPDATE Guardian SET active = 0, updatedAt = ? WHERE id = ?").run(now, existingId);
        }
      }
    }

    // Update student links
    if (data.studentLinks && Array.isArray(data.studentLinks)) {
      // Remove existing links
      db.prepare("DELETE FROM HouseholdStudent WHERE householdId = ?").run(id);

      // Re-create links
      const insertLink = db.prepare(`
        INSERT OR IGNORE INTO HouseholdStudent (id, householdId, studentId, custody, livesHere)
        VALUES (?, ?, ?, ?, ?)
      `);
      for (const link of data.studentLinks) {
        if (!link.studentId) continue;
        insertLink.run(
          cuid(),
          id,
          link.studentId,
          link.custody || "Full",
          link.livesHere !== false ? 1 : 0,
        );
      }
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update household" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPERDEV" && user.role !== "DEV")) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const now = new Date().toISOString();
    db.prepare("UPDATE Household SET active = 0, updatedAt = ? WHERE id = ?").run(now, id);
    // Also soft-delete guardians
    db.prepare("UPDATE Guardian SET active = 0, updatedAt = ? WHERE householdId = ?").run(now, id);

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete household" }, { status: 500 });
  }
}
