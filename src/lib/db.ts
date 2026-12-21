import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./auth";
import type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
  UserRole,
} from "./constants";

export interface DbUser {
  id: number;
  username: string;
  email: string;
  nombre: string;
  role: UserRole;
  especialidades: string[];
  dependencia: string;
  telefono: string;
  activo: boolean;
  created_at: string;
}

export interface DbTicket {
  id: number;
  codigo: string;
  solicitante_nombre: string;
  dependencia: string;
  contacto: string;
  categoria: TicketCategory;
  prioridad: TicketPriority;
  asunto: string;
  descripcion: string;
  adjunto_url: string | null;
  estado: TicketStatus;
  tecnico_id: number | null;
  tecnico_nombre: string | null;
  solucion_tecnica: string;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface DbTicketLog {
  id: number;
  ticket_id: number;
  user_id: number | null;
  autor_nombre: string;
  autor_rol: string;
  accion: string;
  detalle: string;
  es_interno: boolean;
  created_at: string;
}

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "mppc-helpdesk")
  : path.join(process.cwd(), "data");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = path.join(DATA_DIR, "helpdesk.db");

declare global {
  var __mppcDb: DatabaseSync | undefined;
  var __mppcDbInitialized: boolean | undefined;
}

export function getUploadsDir(): string {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  return UPLOADS_DIR;
}

export function getDb(): DatabaseSync {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  getUploadsDir();

  if (!global.__mppcDb) {
    global.__mppcDb = new DatabaseSync(DB_PATH);
    global.__mppcDb.exec("PRAGMA journal_mode = WAL;");
    global.__mppcDb.exec("PRAGMA foreign_keys = ON;");
  }

  if (!global.__mppcDbInitialized) {
    initSchemaAndSeed(global.__mppcDb);
    global.__mppcDbInitialized = true;
  }

  return global.__mppcDb;
}

function initSchemaAndSeed(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      nombre TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('ADMIN', 'TECNICO', 'SOLICITANTE')),
      especialidades TEXT NOT NULL DEFAULT '[]',
      dependencia TEXT NOT NULL DEFAULT '',
      telefono TEXT NOT NULL DEFAULT '',
      activo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo TEXT UNIQUE NOT NULL,
      solicitante_nombre TEXT NOT NULL,
      dependencia TEXT NOT NULL,
      contacto TEXT NOT NULL,
      categoria TEXT NOT NULL,
      prioridad TEXT NOT NULL CHECK(prioridad IN ('Baja', 'Media', 'Alta', 'Crítica')),
      asunto TEXT NOT NULL,
      descripcion TEXT NOT NULL,
      adjunto_url TEXT DEFAULT NULL,
      estado TEXT NOT NULL CHECK(estado IN ('Abierto', 'Asignado', 'En Proceso', 'En Espera', 'Resuelto', 'Cerrado')),
      tecnico_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      solucion_tecnica TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      resolved_at TEXT DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS ticket_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      autor_nombre TEXT NOT NULL,
      autor_rol TEXT NOT NULL,
      accion TEXT NOT NULL,
      detalle TEXT NOT NULL,
      es_interno INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      ticket_id INTEGER REFERENCES tickets(id) ON DELETE CASCADE,
      codigo TEXT NOT NULL DEFAULT '',
      titulo TEXT NOT NULL,
      mensaje TEXT NOT NULL,
      tipo TEXT NOT NULL DEFAULT 'TICKET_NUEVO',
      leida INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  const countRow = db.prepare("SELECT COUNT(*) as total FROM users").get() as {
    total: number;
  };
  if (countRow && countRow.total > 0) {
    return;
  }

  const now = new Date();
  const daysAgo = (d: number, hoursOffset = 0) => {
    const dt = new Date(now.getTime() - d * 86400000 + hoursOffset * 3600000);
    return dt.toISOString();
  };

  const defaultPass = hashPassword("123456");

  const insertUser = db.prepare(`
    INSERT INTO users (username, email, nombre, password_hash, role, especialidades, dependencia, telefono, activo, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // 1. Administrador por defecto requerido
  insertUser.run(
    "admin",
    "admin@mincultura.gob.ve",
    "Administrador OTIC",
    defaultPass,
    "ADMIN",
    JSON.stringify(["Sistemas", "Redes", "Soporte General"]),
    "Oficina de Tecnología de la Información y Comunicación (OTIC)",
    "Ext. 1001",
    1,
    daysAgo(45)
  );

  // 2. Técnicos de Soporte de ejemplo
  const tech1 = insertUser.run(
    "c.mendoza",
    "carlos.mendoza@mincultura.gob.ve",
    "Carlos Mendoza",
    defaultPass,
    "TECNICO",
    JSON.stringify(["Redes", "Correo Institucional"]),
    "Oficina de Tecnología de la Información y Comunicación (OTIC)",
    "0412-5551012",
    1,
    daysAgo(40)
  );

  const tech2 = insertUser.run(
    "m.rodriguez",
    "maria.rodriguez@mincultura.gob.ve",
    "María Rodríguez",
    defaultPass,
    "TECNICO",
    JSON.stringify(["Hardware", "Impresoras"]),
    "Oficina de Tecnología de la Información y Comunicación (OTIC)",
    "0414-5551015",
    1,
    daysAgo(38)
  );

  const tech3 = insertUser.run(
    "j.perez",
    "jose.perez@mincultura.gob.ve",
    "José Pérez",
    defaultPass,
    "TECNICO",
    JSON.stringify(["Sistemas", "Hardware", "Soporte General"]),
    "Oficina de Tecnología de la Información y Comunicación (OTIC)",
    "0416-5551018",
    1,
    daysAgo(35)
  );

  // 3. Usuario solicitante de ejemplo
  insertUser.run(
    "a.bolivar",
    "ana.bolivar@mincultura.gob.ve",
    "Ana Bolívar",
    defaultPass,
    "SOLICITANTE",
    JSON.stringify([]),
    "Oficina de Gestión Comunicacional",
    "Ext. 2040",
    1,
    daysAgo(30)
  );

  const insertTicket = db.prepare(`
    INSERT INTO tickets (
      codigo, solicitante_nombre, dependencia, contacto, categoria, prioridad,
      asunto, descripcion, adjunto_url, estado, tecnico_id, solucion_tecnica,
      created_at, updated_at, resolved_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertLog = db.prepare(`
    INSERT INTO ticket_logs (ticket_id, user_id, autor_nombre, autor_rol, accion, detalle, es_interno, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const year = now.getFullYear();
  const sampleTickets = [
    {
      codigo: `MPPC-${year}-0001`,
      solicitante: "Luisa Fernanda Gómez",
      dependencia: "Oficina de Gestión Humana",
      contacto: "Ext. 2110 / lgomez@mincultura.gob.ve",
      categoria: "Impresoras",
      prioridad: "Alta",
      asunto: "Impresora multifuncional de nómina no imprime en red",
      descripcion:
        "La impresora HP LaserJet del área de nómina aparece desconectada en los equipos del departamento desde esta mañana.",
      estado: "Resuelto",
      tecnicoId: Number(tech2.lastInsertRowid),
      solucion:
        "Se reconfiguró la dirección IP estática en el servidor de impresión y se reinició el spooler en los 4 equipos.",
      created: daysAgo(18, 1),
      updated: daysAgo(17, 4),
      resolved: daysAgo(17, 4),
    },
    {
      codigo: `MPPC-${year}-0002`,
      solicitante: "Rafael Antonio Suárez",
      dependencia: "Consultoría Jurídica",
      contacto: "0412-5558901",
      categoria: "Correo Institucional",
      prioridad: "Media",
      asunto: "Buzón de correo institucional lleno, no recibe notificaciones",
      descripcion:
        "El cliente de correo indica cuota excedida al intentar enviar dictámenes legales.",
      estado: "Cerrado",
      tecnicoId: Number(tech1.lastInsertRowid),
      solucion:
        "Se realizó respaldo local de correos de años anteriores (PST) y se amplió la cuota asignada a 10 GB.",
      created: daysAgo(15, 2),
      updated: daysAgo(14, 5),
      resolved: daysAgo(14, 5),
    },
    {
      codigo: `MPPC-${year}-0003`,
      solicitante: "Carmen Elena Briceño",
      dependencia: "Oficina de Planificación y Presupuesto",
      contacto: "Ext. 1405",
      categoria: "Software/Sistemas",
      prioridad: "Crítica",
      asunto: "Error de certificado al acceder al sistema SIGESP",
      descripcion:
        "Al ingresar al módulo de presupuesto aparece advertencia de seguridad y no permite cargar las partidas.",
      estado: "Resuelto",
      tecnicoId: Number(tech3.lastInsertRowid),
      solucion:
        "Se actualizó el certificado raíz institucional en el navegador y se limpió la caché TLS del equipo.",
      created: daysAgo(10, 0),
      updated: daysAgo(10, 3),
      resolved: daysAgo(10, 3),
    },
    {
      codigo: `MPPC-${year}-0004`,
      solicitante: "Pedro Pablo Ramírez",
      dependencia: "Biblioteca Nacional de Venezuela",
      contacto: "pramirez@mincultura.gob.ve",
      categoria: "Redes/Internet",
      prioridad: "Alta",
      asunto: "Intermitencia en enlace de red en sala de catalogación",
      descripcion:
        "Tres estaciones de trabajo pierden conexión cada 15 minutos durante la carga de registros bibliográficos.",
      estado: "En Proceso",
      tecnicoId: Number(tech1.lastInsertRowid),
      solucion: "",
      created: daysAgo(4, 1),
      updated: daysAgo(2, 2),
      resolved: null,
    },
    {
      codigo: `MPPC-${year}-0005`,
      solicitante: "Ana Bolívar",
      dependencia: "Oficina de Gestión Comunicacional",
      contacto: "Ext. 2040 / ana.bolivar@mincultura.gob.ve",
      categoria: "Hardware/PC",
      prioridad: "Media",
      asunto: "Equipo de edición presenta lentitud extrema y ruido en ventilador",
      descripcion:
        "La PC asignada al área de diseño tarda más de 10 minutos en iniciar y el fan cooler suena muy fuerte.",
      estado: "En Espera",
      tecnicoId: Number(tech2.lastInsertRowid),
      solucion: "",
      created: daysAgo(3, 3),
      updated: daysAgo(1, 1),
      resolved: null,
    },
    {
      codigo: `MPPC-${year}-0006`,
      solicitante: "Miguel Ángel Torres",
      dependencia: "Centro Nacional del Libro (CENAL)",
      contacto: "0414-3321908",
      categoria: "Software/Sistemas",
      prioridad: "Baja",
      asunto: "Instalación de LibreOffice y lector PDF actualizado",
      descripcion:
        "Se requiere actualización de suite ofimática en dos computadoras nuevas de la coordinación editorial.",
      estado: "Asignado",
      tecnicoId: Number(tech3.lastInsertRowid),
      solucion: "",
      created: daysAgo(2, 0),
      updated: daysAgo(1, 4),
      resolved: null,
    },
    {
      codigo: `MPPC-${year}-0007`,
      solicitante: "Beatriz Eugenia Silva",
      dependencia: "Despacho del Ministro",
      contacto: "Ext. 1005",
      categoria: "Redes/Internet",
      prioridad: "Crítica",
      asunto: "Sin acceso a internet ni telefonía IP en sala de reuniones",
      descripcion:
        "El punto de red de la sala de videoconferencias no da enlace antes de la reunión ministerial de la tarde.",
      estado: "Abierto",
      tecnicoId: null,
      solucion: "",
      created: daysAgo(0, -3),
      updated: daysAgo(0, -3),
      resolved: null,
    },
    {
      codigo: `MPPC-${year}-0008`,
      solicitante: "Jorge Luis Vargas",
      dependencia: "Fundación Museos Nacionales (FMN)",
      contacto: "jvargas@mincultura.gob.ve",
      categoria: "Otros",
      prioridad: "Baja",
      asunto: "Solicitud de traslado de punto de red y teléfono",
      descripcion:
        "Por reubicación de escritorio en el área de registro de obras se solicita mover el punto de red.",
      estado: "Abierto",
      tecnicoId: null,
      solucion: "",
      created: daysAgo(0, -1),
      updated: daysAgo(0, -1),
      resolved: null,
    },
  ];

  for (const t of sampleTickets) {
    const res = insertTicket.run(
      t.codigo,
      t.solicitante,
      t.dependencia,
      t.contacto,
      t.categoria,
      t.prioridad,
      t.asunto,
      t.descripcion,
      null,
      t.estado,
      t.tecnicoId,
      t.solucion,
      t.created,
      t.updated,
      t.resolved
    );
    const ticketId = Number(res.lastInsertRowid);
    insertLog.run(
      ticketId,
      null,
      t.solicitante,
      "SOLICITANTE",
      "Creación",
      `Ticket registrado en la categoría ${t.categoria} con prioridad ${t.prioridad}.`,
      0,
      t.created
    );
    if (t.tecnicoId) {
      insertLog.run(
        ticketId,
        1,
        "Administrador OTIC",
        "ADMIN",
        "Asignación",
        "Caso asignado al especialista de soporte para su atención.",
        0,
        t.updated
      );
    }
    if (t.solucion) {
      insertLog.run(
        ticketId,
        t.tecnicoId,
        "Especialista de Soporte",
        "TECNICO",
        "Solución registrada",
        t.solucion,
        0,
        t.resolved ?? t.updated
      );
    }
  }
}

export function mapUserRow(row: Record<string, unknown>): DbUser {
  let especialidades: string[] = [];
  try {
    especialidades = JSON.parse(String(row.especialidades || "[]"));
  } catch {
    especialidades = [];
  }
  return {
    id: Number(row.id),
    username: String(row.username),
    email: String(row.email),
    nombre: String(row.nombre),
    role: row.role as UserRole,
    especialidades,
    dependencia: String(row.dependencia || ""),
    telefono: String(row.telefono || ""),
    activo: Boolean(row.activo),
    created_at: String(row.created_at),
  };
}

export function generateNextTicketCode(db: DatabaseSync): string {
  const year = new Date().getFullYear();
  const prefix = `MPPC-${year}-`;
  const row = db
    .prepare(
      `SELECT codigo FROM tickets WHERE codigo LIKE ? ORDER BY id DESC LIMIT 1`
    )
    .get(`${prefix}%`) as { codigo: string } | undefined;

  let nextNum = 1;
  if (row?.codigo) {
    const parts = row.codigo.split("-");
    const lastNum = parseInt(parts[2] || "0", 10);
    if (!Number.isNaN(lastNum)) {
      nextNum = lastNum + 1;
    }
  }
  return `${prefix}${String(nextNum).padStart(4, "0")}`;
}
