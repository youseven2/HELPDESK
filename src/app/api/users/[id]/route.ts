import { NextResponse } from "next/server";
import { getCurrentSession, hashPassword } from "@/lib/auth";
import { getDb, mapUserRow } from "@/lib/db";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Solo el Administrador puede editar usuarios." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const userId = Number(id);
    const db = getDb();

    const current = db
      .prepare("SELECT * FROM users WHERE id = ? LIMIT 1")
      .get(userId) as Record<string, unknown> | undefined;

    if (!current) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }

    const body = await req.json();

    const nombre =
      body.nombre !== undefined
        ? String(body.nombre).trim()
        : String(current.nombre);
    const email =
      body.email !== undefined
        ? String(body.email).trim().toLowerCase()
        : String(current.email);
    const role =
      body.role !== undefined ? String(body.role) : String(current.role);
    const dependencia =
      body.dependencia !== undefined
        ? String(body.dependencia).trim()
        : String(current.dependencia);
    const telefono =
      body.telefono !== undefined
        ? String(body.telefono).trim()
        : String(current.telefono);
    const especialidades =
      body.especialidades !== undefined && Array.isArray(body.especialidades)
        ? JSON.stringify(body.especialidades.map(String))
        : String(current.especialidades);
    const activo =
      body.activo !== undefined ? (body.activo ? 1 : 0) : Number(current.activo);

    if (userId === session.userId && activo === 0) {
      return NextResponse.json(
        { error: "No puede desactivar su propia cuenta de administrador." },
        { status: 400 }
      );
    }

    let passwordHash = String(current.password_hash);
    if (body.newPassword) {
      const np = String(body.newPassword);
      if (np.length < 6) {
        return NextResponse.json(
          { error: "La nueva contraseña debe tener al menos 6 caracteres." },
          { status: 400 }
        );
      }
      passwordHash = hashPassword(np);
    }

    db.prepare(
      `
      UPDATE users
      SET nombre = ?, email = ?, role = ?, especialidades = ?,
          dependencia = ?, telefono = ?, activo = ?, password_hash = ?
      WHERE id = ?
    `
    ).run(
      nombre,
      email,
      role,
      especialidades,
      dependencia,
      telefono,
      activo,
      passwordHash,
      userId
    );

    const updated = db
      .prepare("SELECT * FROM users WHERE id = ?")
      .get(userId) as Record<string, unknown>;

    return NextResponse.json({ user: mapUserRow(updated) });
  } catch (err) {
    console.error("Update user error:", err);
    return NextResponse.json(
      { error: "No se pudo actualizar el usuario." },
      { status: 500 }
    );
  }
}
