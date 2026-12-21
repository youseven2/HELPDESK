import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "TECNICO")) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `
      SELECT * FROM notifications
      WHERE user_id = ? OR user_id IS NULL
      ORDER BY created_at DESC
      LIMIT 25
    `
    )
    .all(session.userId);

  const unreadCount = rows.filter((r) => !r.leida).length;
  return NextResponse.json({ notifications: rows, unreadCount });
}

export async function PATCH(req: Request) {
  const session = await getCurrentSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "TECNICO")) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const db = getDb();

  if (body.markAll) {
    db.prepare(
      `UPDATE notifications SET leida = 1 WHERE user_id = ? OR user_id IS NULL`
    ).run(session.userId);
  } else if (body.id) {
    db.prepare(
      `UPDATE notifications SET leida = 1 WHERE id = ? AND (user_id = ? OR user_id IS NULL)`
    ).run(Number(body.id), session.userId);
  }

  return NextResponse.json({ ok: true });
}
