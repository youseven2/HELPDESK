import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  type TicketCategory,
  type TicketPriority,
} from "@/lib/constants";
import {
  generateNextTicketCode,
  getDb,
  getUploadsDir,
} from "@/lib/db";

export async function GET(req: Request) {
  const session = await getCurrentSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "TECNICO")) {
    return NextResponse.json({ error: "Acceso no autorizado." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const estado = (searchParams.get("estado") || "").trim();
  const prioridad = (searchParams.get("prioridad") || "").trim();
  const tecnicoId = (searchParams.get("tecnicoId") || "").trim();
  const dependencia = (searchParams.get("dependencia") || "").trim();
  const desde = (searchParams.get("desde") || "").trim();
  const hasta = (searchParams.get("hasta") || "").trim();
  const soloMios = searchParams.get("soloMios") === "1";

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (q) {
    conditions.push(
      `(t.codigo LIKE ? OR t.asunto LIKE ? OR t.solicitante_nombre LIKE ? OR t.dependencia LIKE ?)`
    );
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  if (estado) {
    conditions.push(`t.estado = ?`);
    params.push(estado);
  }
  if (prioridad) {
    conditions.push(`t.prioridad = ?`);
    params.push(prioridad);
  }
  if (tecnicoId === "unassigned") {
    conditions.push(`t.tecnico_id IS NULL`);
  } else if (tecnicoId) {
    conditions.push(`t.tecnico_id = ?`);
    params.push(Number(tecnicoId));
  }
  if (soloMios) {
    conditions.push(`t.tecnico_id = ?`);
    params.push(session.userId);
  }
  if (dependencia) {
    conditions.push(`t.dependencia LIKE ?`);
    params.push(`%${dependencia}%`);
  }
  if (desde) {
    conditions.push(`date(t.created_at) >= date(?)`);
    params.push(desde);
  }
  if (hasta) {
    conditions.push(`date(t.created_at) <= date(?)`);
    params.push(hasta);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const db = getDb();
  const rows = db
    .prepare(
      `
      SELECT t.*, u.nombre AS tecnico_nombre
      FROM tickets t
      LEFT JOIN users u ON u.id = t.tecnico_id
      ${whereClause}
      ORDER BY t.created_at DESC
    `
    )
    .all(...params);

  return NextResponse.json({ tickets: rows });
}

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let solicitante_nombre = "";
    let dependencia = "";
    let contacto = "";
    let categoria = "";
    let prioridad = "";
    let asunto = "";
    let descripcion = "";
    let adjunto_url: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      solicitante_nombre = String(formData.get("solicitante_nombre") || "").trim();
      dependencia = String(formData.get("dependencia") || "").trim();
      contacto = String(formData.get("contacto") || "").trim();
      categoria = String(formData.get("categoria") || "").trim();
      prioridad = String(formData.get("prioridad") || "").trim();
      asunto = String(formData.get("asunto") || "").trim();
      descripcion = String(formData.get("descripcion") || "").trim();

      const file = formData.get("adjunto");
      if (file instanceof File && file.size > 0) {
        if (file.size > 8 * 1024 * 1024) {
          return NextResponse.json(
            { error: "La imagen adjunta no debe superar los 8 MB." },
            { status: 400 }
          );
        }
        const allowed = ["image/png", "image/jpeg", "image/webp", "image/gif"];
        if (!allowed.includes(file.type)) {
          return NextResponse.json(
            { error: "Solo se permiten imágenes (PNG, JPG, WEBP o GIF)." },
            { status: 400 }
          );
        }
        const ext =
          file.type === "image/png"
            ? ".png"
            : file.type === "image/webp"
              ? ".webp"
              : file.type === "image/gif"
                ? ".gif"
                : ".jpg";
        const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
        const buf = Buffer.from(await file.arrayBuffer());
        fs.writeFileSync(path.join(getUploadsDir(), filename), buf);
        adjunto_url = `/api/uploads/${filename}`;
      }
    } else {
      const body = await req.json();
      solicitante_nombre = String(body.solicitante_nombre || "").trim();
      dependencia = String(body.dependencia || "").trim();
      contacto = String(body.contacto || "").trim();
      categoria = String(body.categoria || "").trim();
      prioridad = String(body.prioridad || "").trim();
      asunto = String(body.asunto || "").trim();
      descripcion = String(body.descripcion || "").trim();
    }

    if (
      !solicitante_nombre ||
      !dependencia ||
      !contacto ||
      !asunto ||
      !descripcion
    ) {
      return NextResponse.json(
        { error: "Todos los campos obligatorios deben ser completados." },
        { status: 400 }
      );
    }

    if (!TICKET_CATEGORIES.includes(categoria as TicketCategory)) {
      return NextResponse.json(
        { error: "Categoría de incidente inválida." },
        { status: 400 }
      );
    }

    if (!TICKET_PRIORITIES.includes(prioridad as TicketPriority)) {
      return NextResponse.json(
        { error: "Nivel de prioridad inválido." },
        { status: 400 }
      );
    }

    const session = await getCurrentSession();
    const db = getDb();
    const codigo = generateNextTicketCode(db);
    const now = new Date().toISOString();

    const result = db
      .prepare(
        `
        INSERT INTO tickets (
          codigo, solicitante_nombre, dependencia, contacto, categoria, prioridad,
          asunto, descripcion, adjunto_url, estado, tecnico_id, solucion_tecnica,
          created_at, updated_at, resolved_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Abierto', NULL, '', ?, ?, NULL)
      `
      )
      .run(
        codigo,
        solicitante_nombre,
        dependencia,
        contacto,
        categoria,
        prioridad,
        asunto,
        descripcion,
        adjunto_url,
        now,
        now
      );

    const ticketId = Number(result.lastInsertRowid);
    db.prepare(
      `
      INSERT INTO ticket_logs (ticket_id, user_id, autor_nombre, autor_rol, accion, detalle, es_interno, created_at)
      VALUES (?, ?, ?, ?, 'Creación', ?, 0, ?)
    `
    ).run(
      ticketId,
      session?.userId ?? null,
      session?.nombre ?? solicitante_nombre,
      session?.role ?? "SOLICITANTE",
      `Ticket registrado en la categoría ${categoria} con prioridad ${prioridad}.`,
      now
    );

    // Notificación en la aplicación para todo el personal de soporte (user_id = NULL)
    db.prepare(
      `
      INSERT INTO notifications (user_id, ticket_id, codigo, titulo, mensaje, tipo, leida, created_at)
      VALUES (NULL, ?, ?, ?, ?, 'TICKET_NUEVO', 0, ?)
    `
    ).run(
      ticketId,
      codigo,
      `Nuevo Ticket ${codigo} (${prioridad})`,
      `${solicitante_nombre} (${dependencia}) reportó: ${asunto}`,
      now
    );

    const created = db
      .prepare("SELECT * FROM tickets WHERE id = ?")
      .get(ticketId);

    return NextResponse.json({ ticket: created }, { status: 201 });
  } catch (err) {
    console.error("Create ticket error:", err);
    return NextResponse.json(
      { error: "No se pudo registrar el ticket." },
      { status: 500 }
    );
  }
}
