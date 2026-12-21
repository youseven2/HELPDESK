import { NextResponse } from "next/server";
import { getCurrentSession, hashPassword } from "@/lib/auth";
import { type UserRole } from "@/lib/constants";
import { getDb, mapUserRow } from "@/lib/db";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "TECNICO")) {
    return NextResponse.json({ error: "Acceso no autorizado." }, { status: 401 });
  }

  const db = getDb();
  if (session.role === "ADMIN") {
    const rows = db
      .prepare("SELECT * FROM users ORDER BY role ASC, nombre ASC")
      .all();
    return NextResponse.json({ users: rows.map(mapUserRow) });
  }

  // Para técnicos: devolver técnicos activos para visualización
  const rows = db
    .prepare(
      "SELECT * FROM users WHERE role IN ('TECNICO', 'ADMIN') AND activo = 1 ORDER BY nombre ASC"
    )
    .all();
  return NextResponse.json({ users: rows.map(mapUserRow) });
}

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Solo el Administrador puede crear usuarios." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const username = String(body.username || "").trim().toLowerCase();
    const email = String(body.email || "").trim().toLowerCase();
    const nombre = String(body.nombre || "").trim();
    const password = String(body.password || "");
    const role = String(body.role || "TECNICO") as UserRole;
    const especialidades = Array.isArray(body.especialidades)
      ? body.especialidades.map(String)
      : [];
    const dependencia = String(
      body.dependencia ||
        "Oficina de Tecnología de la Información y Comunicación (OTIC)"
    ).trim();
    const telefono = String(body.telefono || "").trim();

    if (!username || !email || !nombre || password.length < 6) {
      return NextResponse.json(
        {
          error:
            "Complete nombre, usuario, correo y una contraseña de al menos 6 caracteres.",
        },
        { status: 400 }
      );
    }

    if (!["ADMIN", "TECNICO", "SOLICITANTE"].includes(role)) {
      return NextResponse.json({ error: "Rol inválido." }, { status: 400 });
    }

    const db = getDb();
    const exists = db
      .prepare(
        "SELECT id FROM users WHERE lower(username) = ? OR lower(email) = ?"
      )
      .get(username, email);

    if (exists) {
      return NextResponse.json(
        { error: "Ya existe un usuario con ese nombre de usuario o correo." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const res = db
      .prepare(
        `
        INSERT INTO users (username, email, nombre, password_hash, role, especialidades, dependencia, telefono, activo, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `
      )
      .run(
        username,
        email,
        nombre,
        hashPassword(password),
        role,
        JSON.stringify(especialidades),
        dependencia,
        telefono,
        now
      );

    const created = db
      .prepare("SELECT * FROM users WHERE id = ?")
      .get(Number(res.lastInsertRowid));

    return NextResponse.json(
      { user: created ? mapUserRow(created) : null },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create user error:", err);
    return NextResponse.json(
      { error: "No se pudo crear el usuario." },
      { status: 500 }
    );
  }
}
