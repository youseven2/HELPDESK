export function formatWhatsAppPhone(raw: string | null | undefined): string {
  if (!raw) return "";
  // Extraer el primer bloque de dígitos con al menos 10 números
  const matches = raw.match(/\+?\d[\d\s\-().]{8,}\d/g);
  const candidate = matches ? matches[0] : raw;
  let digits = candidate.replace(/\D/g, "");
  if (digits.length < 10) return "";
  if (digits.startsWith("0") && digits.length === 11) {
    digits = "58" + digits.slice(1);
  } else if (digits.length === 10 && !digits.startsWith("58")) {
    digits = "58" + digits;
  }
  return digits;
}

export function buildTicketCreatedWhatsAppUrl(
  ticket: {
    codigo: string;
    solicitante_nombre: string;
    dependencia: string;
    categoria: string;
    prioridad: string;
    asunto: string;
    contacto?: string;
  },
  origin: string,
  targetPhone?: string
): string {
  const trackUrl = `${origin}/consultar?codigo=${encodeURIComponent(ticket.codigo)}`;
  const text = [
    `*MESA DE AYUDA OTIC - MPPC*`,
    `Se ha registrado un nuevo ticket de soporte técnico:`,
    ``,
    `*Código:* ${ticket.codigo}`,
    `*Solicitante:* ${ticket.solicitante_nombre}`,
    `*Dependencia:* ${ticket.dependencia}`,
    `*Categoría:* ${ticket.categoria}`,
    `*Prioridad:* ${ticket.prioridad}`,
    `*Asunto:* ${ticket.asunto}`,
    ``,
    `Consulte el estado aquí: ${trackUrl}`,
  ].join("\n");

  const phone = formatWhatsAppPhone(targetPhone || ticket.contacto);
  const base = phone ? `https://wa.me/${phone}` : `https://wa.me/`;
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function buildAnalystAssignedWhatsAppUrl(
  ticket: {
    id: number;
    codigo: string;
    solicitante_nombre: string;
    dependencia: string;
    contacto: string;
    categoria: string;
    prioridad: string;
    asunto: string;
  },
  analystPhone: string | null | undefined,
  analystName: string | null | undefined,
  origin: string
): string {
  const ticketUrl = `${origin}/panel/tickets/${ticket.id}`;
  const text = [
    `*NOTIFICACIÓN DE ASIGNACIÓN - OTIC MPPC*`,
    `Hola${analystName ? ` ${analystName}` : ""}, se te ha asignado un caso de soporte técnico:`,
    ``,
    `*Código:* ${ticket.codigo}`,
    `*Prioridad:* ${ticket.prioridad}`,
    `*Categoría:* ${ticket.categoria}`,
    `*Solicitante:* ${ticket.solicitante_nombre} (${ticket.contacto})`,
    `*Dependencia:* ${ticket.dependencia}`,
    `*Asunto:* ${ticket.asunto}`,
    ``,
    `Gestionar ticket: ${ticketUrl}`,
  ].join("\n");

  const phone = formatWhatsAppPhone(analystPhone);
  const base = phone ? `https://wa.me/${phone}` : `https://wa.me/`;
  return `${base}?text=${encodeURIComponent(text)}`;
}
