import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { getCurrentSession } from "@/lib/auth";
import {
  TICKET_CATEGORIES,
  TICKET_STATUSES,
  formatDateVE,
} from "@/lib/constants";
import { getDb } from "@/lib/db";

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
  const tickets = db
    .prepare(
      `
      SELECT t.*, u.nombre AS tecnico_nombre
      FROM tickets t
      LEFT JOIN users u ON u.id = t.tecnico_id
      ${whereClause}
      ORDER BY t.created_at DESC
    `
    )
    .all(...params) as Array<Record<string, unknown>>;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Mesa de Ayuda OTIC - MPPC";
  workbook.created = new Date();

  // Hoja 1: Listado detallado de Tickets
  const sheet = workbook.addWorksheet("Tickets de Soporte", {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  // Banner institucional (Fila 1 y 2)
  sheet.mergeCells("A1:L1");
  const titleCell = sheet.getCell("A1");
  titleCell.value =
    "MINISTERIO DEL PODER POPULAR PARA LA CULTURA (MPPC) — MESA DE AYUDA OTIC";
  titleCell.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FFFFFFFF" } };
  titleCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0F2C59" },
  };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };
  sheet.getRow(1).height = 30;

  sheet.mergeCells("A2:L2");
  const subCell = sheet.getCell("A2");
  subCell.value = `Reporte Oficial de Gestión de Tickets | Generado por: ${session.nombre} | Fecha: ${formatDateVE(new Date().toISOString())}`;
  subCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF334155" } };
  subCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFE2E8F0" },
  };
  subCell.alignment = { horizontal: "center", vertical: "middle" };
  sheet.getRow(2).height = 20;

  sheet.getRow(3).height = 8;

  const columns = [
    { header: "Código", key: "codigo", width: 18 },
    { header: "Asunto", key: "asunto", width: 34 },
    { header: "Solicitante", key: "solicitante", width: 24 },
    { header: "Dependencia / Oficina", key: "dependencia", width: 32 },
    { header: "Contacto", key: "contacto", width: 24 },
    { header: "Categoría", key: "categoria", width: 20 },
    { header: "Prioridad", key: "prioridad", width: 13 },
    { header: "Estado", key: "estado", width: 15 },
    { header: "Analista Asignado", key: "tecnico", width: 22 },
    { header: "Solución Técnica", key: "solucion", width: 36 },
    { header: "Fecha Registro", key: "creado", width: 22 },
    { header: "Fecha Resolución", key: "resuelto", width: 22 },
  ];

  // Configurar anchos de columna
  columns.forEach((col, idx) => {
    sheet.getColumn(idx + 1).width = col.width;
  });

  // Fila 4: Encabezados de tabla con nombre en cada celda
  const headerRow = sheet.getRow(4);
  headerRow.height = 26;
  columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1E4B8F" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FF0F2C59" } },
      bottom: { style: "medium", color: { argb: "FF0F2C59" } },
      left: { style: "thin", color: { argb: "FF3B82F6" } },
      right: { style: "thin", color: { argb: "FF3B82F6" } },
    };
  });

  sheet.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: 4, column: columns.length },
  };

  // Filas de datos
  tickets.forEach((t, index) => {
    const rowNum = 5 + index;
    const row = sheet.getRow(rowNum);
    const values = [
      String(t.codigo || ""),
      String(t.asunto || ""),
      String(t.solicitante_nombre || ""),
      String(t.dependencia || ""),
      String(t.contacto || ""),
      String(t.categoria || ""),
      String(t.prioridad || ""),
      String(t.estado || ""),
      t.tecnico_nombre ? String(t.tecnico_nombre) : "Sin asignar",
      t.solucion_tecnica ? String(t.solucion_tecnica) : "—",
      formatDateVE(String(t.created_at || "")),
      formatDateVE(t.resolved_at ? String(t.resolved_at) : null),
    ];

    const isEven = index % 2 === 0;
    values.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      cell.value = val;
      cell.font = {
        name: "Calibri",
        size: 10,
        bold: colIdx === 0,
        color: { argb: colIdx === 0 ? "FF0F2C59" : "FF1E293B" },
      };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: isEven ? "FFFFFFFF" : "FFF8FAFC" },
      };
      cell.alignment = {
        horizontal:
          colIdx === 0 || colIdx === 6 || colIdx === 7 ? "center" : "left",
        vertical: "middle",
        wrapText: true,
      };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };

      // Resaltar prioridad Crítica/Alta
      if (colIdx === 6 && val === "Crítica") {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEE2E2" } };
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFB91C1C" } };
      } else if (colIdx === 6 && val === "Alta") {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } };
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFB45309" } };
      }

      // Resaltar estado Resuelto/Cerrado
      if (colIdx === 7 && (val === "Resuelto" || val === "Cerrado")) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD1FAE5" } };
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF047857" } };
      }
    });
    row.height = 24;
  });

  // Hoja 2: Resumen Estadístico
  const summarySheet = workbook.addWorksheet("Resumen Estadístico");
  summarySheet.getColumn(1).width = 32;
  summarySheet.getColumn(2).width = 18;

  summarySheet.mergeCells("A1:B1");
  const sTitle = summarySheet.getCell("A1");
  sTitle.value = "RESUMEN ESTADÍSTICO — OTIC MPPC";
  sTitle.font = { name: "Calibri", size: 13, bold: true, color: { argb: "FFFFFFFF" } };
  sTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F2C59" } };
  sTitle.alignment = { horizontal: "center", vertical: "middle" };
  summarySheet.getRow(1).height = 28;

  const addSummarySection = (startRow: number, title: string, items: Array<[string, number]>) => {
    const hRow = summarySheet.getRow(startRow);
    hRow.getCell(1).value = title;
    hRow.getCell(2).value = "Cantidad";
    [1, 2].forEach((c) => {
      const cell = hRow.getCell(c);
      cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E4B8F" } };
      cell.alignment = { horizontal: c === 2 ? "center" : "left", vertical: "middle" };
    });
    hRow.height = 22;

    items.forEach(([label, count], idx) => {
      const r = summarySheet.getRow(startRow + 1 + idx);
      r.getCell(1).value = label;
      r.getCell(2).value = count;
      [1, 2].forEach((c) => {
        const cell = r.getCell(c);
        cell.font = { name: "Calibri", size: 10, color: { argb: "FF0F172A" } };
        cell.alignment = { horizontal: c === 2 ? "center" : "left", vertical: "middle" };
        cell.border = {
          top: { style: "thin", color: { argb: "FFE2E8F0" } },
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
          left: { style: "thin", color: { argb: "FFE2E8F0" } },
          right: { style: "thin", color: { argb: "FFE2E8F0" } },
        };
      });
      r.height = 20;
    });
    return startRow + items.length + 2;
  };

  const nextRow = addSummarySection(3, "Distribución por Estado", [
    ...TICKET_STATUSES.map(
      (s): [string, number] => [s, tickets.filter((t) => t.estado === s).length]
    ),
    ["TOTAL DE TICKETS", tickets.length],
  ]);

  addSummarySection(
    nextRow,
    "Distribución por Categoría",
    TICKET_CATEGORIES.map((c): [string, number] => [
      c,
      tickets.filter((t) => t.categoria === c).length,
    ])
  );

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `Reporte_Tickets_MPPC_${new Date().toISOString().slice(0, 10)}.xlsx`;

  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
