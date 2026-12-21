export type UserRole = "ADMIN" | "TECNICO" | "SOLICITANTE";

export type TicketCategory =
  | "Hardware/PC"
  | "Software/Sistemas"
  | "Redes/Internet"
  | "Impresoras"
  | "Correo Institucional"
  | "Otros";

export type TicketPriority = "Baja" | "Media" | "Alta" | "Crítica";

export type TicketStatus =
  | "Abierto"
  | "Asignado"
  | "En Proceso"
  | "En Espera"
  | "Resuelto"
  | "Cerrado";

export const TICKET_CATEGORIES: TicketCategory[] = [
  "Hardware/PC",
  "Software/Sistemas",
  "Redes/Internet",
  "Impresoras",
  "Correo Institucional",
  "Otros",
];

export const TICKET_PRIORITIES: TicketPriority[] = [
  "Baja",
  "Media",
  "Alta",
  "Crítica",
];

export const TICKET_STATUSES: TicketStatus[] = [
  "Abierto",
  "Asignado",
  "En Proceso",
  "En Espera",
  "Resuelto",
  "Cerrado",
];

export const TECH_SPECIALTIES = [
  "Hardware",
  "Redes",
  "Sistemas",
  "Impresoras",
  "Correo Institucional",
  "Soporte General",
] as const;

export const MPPC_DEPENDENCIAS = [
  "Despacho del Ministro",
  "Oficina de Tecnología de la Información y Comunicación (OTIC)",
  "Oficina de Gestión Humana",
  "Oficina de Gestión Administrativa",
  "Oficina de Gestión Comunicacional",
  "Oficina de Planificación y Presupuesto",
  "Consultoría Jurídica",
  "Viceministerio de Cultura",
  "Viceministerio de Fomento de la Economía Cultural",
  "Centro Nacional del Libro (CENAL)",
  "Instituto de las Artes Escénicas y Musicales (IAEM)",
  "Instituto de las Artes de la Imagen y el Espacio (IARTES)",
  "Biblioteca Nacional de Venezuela",
  "Fundación Museos Nacionales (FMN)",
  "Centro Nacional de Historia",
  "Red de Arte",
];

export const PRIORITY_STYLES: Record<
  TicketPriority,
  { bg: string; text: string; border: string; dot: string }
> = {
  Baja: {
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-300",
    dot: "bg-slate-500",
  },
  Media: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    dot: "bg-blue-600",
  },
  Alta: {
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-300",
    dot: "bg-amber-500",
  },
  Crítica: {
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-300",
    dot: "bg-red-600",
  },
};

export const STATUS_STYLES: Record<
  TicketStatus,
  { bg: string; text: string; border: string; colorHex: string }
> = {
  Abierto: {
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
    colorHex: "#0284c7",
  },
  Asignado: {
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
    colorHex: "#4f46e5",
  },
  "En Proceso": {
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200",
    colorHex: "#d97706",
  },
  "En Espera": {
    bg: "bg-purple-50",
    text: "text-purple-700",
    border: "border-purple-200",
    colorHex: "#7c3aed",
  },
  Resuelto: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    colorHex: "#059669",
  },
  Cerrado: {
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-300",
    colorHex: "#475569",
  },
};

export function formatDateVE(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("es-VE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}
