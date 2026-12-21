import { NextResponse } from "next/server";
import { getCurrentSession, hashPassword, verifyPassword } from "@/lib/auth";
import { getDb, mapUserRow } from "@/lib/db";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM users WHERE id = ? LIMIT 1")
    .get(session.userId) as Record<string, unknown> | undefined;

  if (!row || !row.activo) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({ user: mapUserRow(row) });
}

export async function PATCH(req: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");

    if (!currentPassword || newPassword.length < 6) {
      return NextResponse.json(
        {
          error:
            "Debe ingresar su contraseña actual y una nueva contraseña de al menos 6 caracteres.",
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const row = db
      .prepare("SELECT * FROM users WHERE id = ? LIMIT 1")
      .get(session.userId) as Record<string, unknown> | undefined;

    if (!row || !verifyPassword(currentPassword, String(row.password_hash))) {
      return NextResponse.json(
        { error: "La contraseña actual es incorrecta." },
        { status: 400 }
      );
    }

    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
      hashPassword(newPassword),
      session.userId
    );

    return NextResponse.json({ ok: true, message: "Contraseña actualizada." });
  } catch (err) {
    console.error("Update password error:", err);
    return NextResponse.json(
      { error: "No se pudo actualizar la contraseña." },
      { status: 500 }
    );
  }
}
