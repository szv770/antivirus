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
  householdId: string;
  studentId: string;
  studentFirstName: string;
  studentLastName: string;
  gradeName: string | null;
  gradeId: string | null;
  custody: string;
  livesHere: number;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const search = req.nextUrl.searchParams.get("search") || "";

  let householdQuery = `
    SELECT h.*
    FROM Household h
    WHERE h.active = 1
  `;
  const params: string[] = [];

  if (search) {
    householdQuery += ` AND (
      h.familyName LIKE ?
      OR h.primaryEmail LIKE ?
      OR h.city LIKE ?
      OR h.homePhone LIKE ?
      OR EXISTS (
        SELECT 1 FROM Guardian g WHERE g.householdId = h.id
        AND (g.firstName || ' ' || g.lastName LIKE ? OR g.email LIKE ? OR g.cellPhone LIKE ?)
      )
      OR EXISTS (
        SELECT 1 FROM HouseholdStudent hs
        JOIN Student s ON hs.studentId = s.id
        WHERE hs.householdId = h.id
        AND (s.firstName || ' ' || s.lastName LIKE ?)
      )
    )`;
    const s = `%${search}%`;
    params.push(s, s, s, s, s, s, s, s);
  }

  householdQuery += " ORDER BY h.familyName ASC";

  const households = db.prepare(householdQuery).all(...params) as HouseholdRow[];

  // Get all guardians for active households
  const guardians = db.prepare(`
    SELECT g.*
    FROM Guardian g
    JOIN Household h ON g.householdId = h.id
    WHERE h.active = 1 AND g.active = 1
    ORDER BY g.isPrimary DESC, g.emergencyPriority ASC
  `).all() as GuardianRow[];

  // Get all linked students
  const linkedStudents = db.prepare(`
    SELECT hs.householdId, hs.studentId, hs.custody, hs.livesHere,
           s.firstName as studentFirstName, s.lastName as studentLastName,
           g.name as gradeName, g.id as gradeId
    FROM HouseholdStudent hs
    JOIN Student s ON hs.studentId = s.id
    LEFT JOIN GradeLevel g ON s.gradeId = g.id
    JOIN Household h ON hs.householdId = h.id
    WHERE h.active = 1 AND s.active = 1
  `).all() as HouseholdStudentRow[];

  // Build maps
  const guardianMap = new Map<string, GuardianRow[]>();
  for (const g of guardians) {
    if (!guardianMap.has(g.householdId)) guardianMap.set(g.householdId, []);
    guardianMap.get(g.householdId)!.push(g);
  }

  const studentMap = new Map<string, HouseholdStudentRow[]>();
  for (const s of linkedStudents) {
    if (!studentMap.has(s.householdId)) studentMap.set(s.householdId, []);
    studentMap.get(s.householdId)!.push(s);
  }

  const result = households.map((h) => ({
    id: h.id,
    familyName: h.familyName,
    address1: h.address1,
    address2: h.address2,
    city: h.city,
    state: h.state,
    zip: h.zip,
    country: h.country,
    homePhone: h.homePhone,
    primaryEmail: h.primaryEmail,
    notes: h.notes,
    language: h.language,
    maritalStatus: h.maritalStatus,
    createdAt: h.createdAt,
    updatedAt: h.updatedAt,
    guardians: (guardianMap.get(h.id) || []).map((g) => ({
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
    students: (studentMap.get(h.id) || []).map((s) => ({
      id: s.studentId,
      firstName: s.studentFirstName,
      lastName: s.studentLastName,
      grade: s.gradeId ? { id: s.gradeId, name: s.gradeName } : null,
      custody: s.custody,
      livesHere: !!s.livesHere,
    })),
  }));

  return NextResponse.json({ households: result });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPERDEV" && user.role !== "DEV")) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const data = await req.json();
    const {
      familyName, address1, address2, city, state, zip, country,
      homePhone, primaryEmail, notes, language, maritalStatus,
      guardians, studentLinks,
    } = data;

    if (!familyName) {
      return NextResponse.json({ error: "Family name is required" }, { status: 400 });
    }

    const now = new Date().toISOString();
    const householdId = cuid();

    // Create household
    db.prepare(`
      INSERT INTO Household (id, familyName, address1, address2, city, state, zip, country, homePhone, primaryEmail, notes, language, maritalStatus, active, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(
      householdId,
      familyName,
      address1 || null,
      address2 || null,
      city || null,
      state || null,
      zip || null,
      country || "US",
      homePhone || null,
      primaryEmail || null,
      notes || null,
      language || "English",
      maritalStatus || null,
      now,
      now,
    );

    // Create guardians
    if (guardians && Array.isArray(guardians)) {
      const insertGuardian = db.prepare(`
        INSERT INTO Guardian (id, householdId, userId, firstName, lastName, relationship, gender, email, cellPhone, workPhone, employer, occupation, isPrimary, receivesEmail, receivesSMS, receivesReportCards, canPickup, hasLegalCustody, emergencyContact, emergencyPriority, notes, active, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
      `);

      for (const g of guardians) {
        if (!g.firstName || !g.lastName) continue;

        // Auto-create User account for guardians with email
        let userId: string | null = null;
        if (g.email) {
          const existingUser = db.prepare("SELECT id FROM User WHERE email = ?").get(g.email.toLowerCase()) as { id: string } | undefined;
          if (existingUser) {
            userId = existingUser.id;
          } else if (g.createAccount !== false) {
            // Create a parent account
            userId = cuid();
            const tempPassword = randomUUID().slice(0, 12);
            const passwordHash = await hashPassword(tempPassword);
            db.prepare(`
              INSERT INTO User (id, email, passwordHash, firstName, lastName, role, phone, active, createdAt, updatedAt)
              VALUES (?, ?, ?, ?, ?, 'PARENT', ?, 1, ?, ?)
            `).run(userId, g.email.toLowerCase(), passwordHash, g.firstName, g.lastName, g.cellPhone || null, now, now);
          }
        }

        insertGuardian.run(
          cuid(),
          householdId,
          userId,
          g.firstName,
          g.lastName,
          g.relationship || "Father",
          g.gender || null,
          g.email ? g.email.toLowerCase() : null,
          g.cellPhone || null,
          g.workPhone || null,
          g.employer || null,
          g.occupation || null,
          g.isPrimary ? 1 : 0,
          g.receivesEmail !== false ? 1 : 0,
          g.receivesSMS !== false ? 1 : 0,
          g.receivesReportCards !== false ? 1 : 0,
          g.canPickup !== false ? 1 : 0,
          g.hasLegalCustody !== false ? 1 : 0,
          g.emergencyContact !== false ? 1 : 0,
          g.emergencyPriority || 1,
          g.notes || null,
          now,
          now,
        );
      }
    }

    // Link students
    if (studentLinks && Array.isArray(studentLinks)) {
      const insertLink = db.prepare(`
        INSERT OR IGNORE INTO HouseholdStudent (id, householdId, studentId, custody, livesHere)
        VALUES (?, ?, ?, ?, ?)
      `);
      for (const link of studentLinks) {
        if (!link.studentId) continue;
        insertLink.run(
          cuid(),
          householdId,
          link.studentId,
          link.custody || "Full",
          link.livesHere !== false ? 1 : 0,
        );
      }
    }

    return NextResponse.json({ household: { id: householdId, familyName } }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create household" }, { status: 500 });
  }
}
