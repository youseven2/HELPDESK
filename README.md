# Mesa de Ayuda OTIC — MPPC (Helpdesk PWA)

Aplicación Web Progresiva (PWA) de sistema Helpdesk y gestión de tickets de soporte técnico diseñada para el **Ministerio del Poder Popular para la Cultura de Venezuela (MPPC)**.

## Características principales

- **PWA Instalable (Android, iOS y Escritorio):** `manifest.json`, iconos PNG/SVG y Service Worker (`public/sw.js`) con soporte offline básico y modo pantalla completa (`standalone`).
- **Diseño 100% Responsivo (Mobile-First):** Menú lateral colapsable en PC y barra de navegación inferior fija en dispositivos móviles.
- **Roles y Autenticación:**
  - **Administrador:** Control total, gestión de técnicos/especialidades, asignación de tickets, dashboard KPI y reportes.
  - **Técnico de Soporte:** Cola general y casos asignados, cambio de estados, soluciones técnicas, comentarios públicos y notas internas.
  - **Solicitante:** Registro rápido de tickets (con foto/captura desde el celular) y consulta pública de estado mediante código correlativo (`MPPC-2026-XXXX`).
- **Base de Datos Persistente:** SQLite integrado (`node:sqlite`) con inicialización automática de esquema y datos de ejemplo (`data/helpdesk.db`).
- **Reportes:** KPIs, 4 gráficos interactivos, exportación a CSV/Excel (UTF-8 BOM) y vista imprimible (PDF).

## Credenciales iniciales (Seed)

- **Administrador:** Usuario `admin` o `admin@mincultura.gob.ve` | Contraseña: `123456`
- **Técnico de ejemplo:** Usuario `c.mendoza` | Contraseña: `123456`

> **Nota de seguridad:** Cambie la contraseña del administrador desde **Mi Perfil** luego del primer inicio de sesión y configure `SESSION_SECRET` en producción.

## Requisitos e Instalación

- **Node.js** 22.5+ (probado en Node.js v26)
- **npm** 10+

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar en modo desarrollo
npm run dev

# 3. Compilar e iniciar en producción
npm run build
npm start
```

La aplicación estará disponible en `http://localhost:3000`.
