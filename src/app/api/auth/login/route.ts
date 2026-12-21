import { NextResponse } from "next/server";
import { getDb, mapUserRow } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  signSession,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || body.username || body.email || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Debe ingresar usuario o correo y contraseña." },
        { status: 400 }
      );
    }

    const db = getDb();
    const row = db
      .prepare(
        `SELECT * FROM users WHERE lower(username) = ? OR lower(email) = ? LIMIT 1`
      )
      .get(identifier, identifier) as Record<string, unknown> | undefined;

    if (!row) {
      return NextResponse.json(
        { error: "Credenciales inválidas. Verifique sus datos." },
        { status: 401 }
      );
    }

    if (!row.activo) {
      return NextResponse.json(
        {
          error:
            "Su cuenta se encuentra desactivada. Contacte al Administrador OTIC.",
        },
        { status: 403 }
      );
    }

    const valid = verifyPassword(password, String(row.password_hash));
    if (!valid) {
      return NextResponse.json(
        { error: "Credenciales inválidas. Verifique sus datos." },
        { status: 401 }
      );
    }

    const user = mapUserRow(row);
    const token = signSession({
      userId: user.id,
      username: user.username,
      email: user.email,
      nombre: user.nombre,
      role: user.role,
    });

    const res = NextResponse.json({ user });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Error interno al iniciar sesión." },
      { status: 500 }
    );
  }
}
