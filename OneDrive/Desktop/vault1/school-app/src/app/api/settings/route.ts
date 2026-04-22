import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

interface SettingRow {
  settingKey: string;
  settingValue: string;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = db.prepare(
    "SELECT settingKey, settingValue FROM UserSettings WHERE userId = ?"
  ).all(user.id) as SettingRow[];

  const settings: Record<string, string> = {};
  for (const row of rows) {
    settings[row.settingKey] = row.settingValue;
  }

  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const now = new Date().toISOString();

    const upsert = db.prepare(`
      INSERT INTO UserSettings (id, userId, settingKey, settingValue, updatedAt)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(userId, settingKey) DO UPDATE SET settingValue = excluded.settingValue, updatedAt = excluded.updatedAt
    `);

    const transaction = db.transaction(() => {
      for (const [key, value] of Object.entries(body)) {
        const id = randomUUID().replace(/-/g, "").slice(0, 25);
        upsert.run(id, user.id, key, String(value), now);
      }
    });

    transaction();

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Settings PUT error:", e);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
