import Link from "next/link";
import {
  PlusCircle,
  Search,
  ShieldCheck,
  Monitor,
  Wifi,
  Printer,
  Mail,
  Wrench,
  ArrowRight,
  Clock,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

export default async function HomePage() {
  const session = await getCurrentSession();

  const categories = [
    {
      icon: Monitor,
      title: "Hardware / PC",
      desc: "Fallas de equipos, monitores, teclados y periféricos.",
    },
    {
      icon: Wrench,
      title: "Software / Sistemas",
      desc: "SIGESP, ofimática, navegadores y sistemas internos.",
    },
    {
      icon: Wifi,
      title: "Redes / Internet",
      desc: "Puntos de red, Wi-Fi institucional y telefonía IP.",
    },
    {
      icon: Printer,
      title: "Impresoras",
      desc: "Configuración en red, atascos y escáneres.",
    },
    {
      icon: Mail,
      title: "Correo Institucional",
      desc: "Cuentas @mincultura.gob.ve, cuotas y acceso.",
    },
    {
      icon: ShieldCheck,
      title: "Soporte Especializado",
      desc: "Atención directa por especialistas de la OTIC.",
    },
  ];

  return (
    <AppShell user={session}>
      <div className="space-y-8">
        {/* Hero Institucional */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2C59] via-[#153B75] to-[#1E4B8F] p-6 text-white shadow-md md:p-10">
          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl bg-white px-3.5 py-2 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo-mppc.png"
                  alt="Ministerio del Poder Popular para la Cultura"
                  className="h-9 w-auto object-contain sm:h-10"
                />
              </div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-amber-300 backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                Oficina de Tecnología de la Información y Comunicación (OTIC)
              </div>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">
              Mesa de Ayuda y Soporte Técnico — MPPC
            </h1>
            <p className="text-sm text-blue-100 sm:text-base leading-relaxed">
              Plataforma institucional del Ministerio del Poder Popular para la
              Cultura para el registro, seguimiento y resolución ágil de
              incidencias tecnológicas en todas las dependencias y entes
              adscritos.
            </p>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
              <Link
                href="/nuevo-ticket"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-sm hover:bg-amber-400 transition"
              >
                <PlusCircle className="h-5 w-5" />
                Crear Ticket de Soporte
              </Link>
              <Link
                href="/consultar"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 px-5 py-3 text-sm font-semibold text-white backdrop-blur hover:bg-white/25 transition"
              >
                <Search className="h-5 w-5" />
                Consultar Estado por Código
              </Link>
              {session &&
                (session.role === "ADMIN" || session.role === "TECNICO") && (
                  <Link
                    href="/panel"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition"
                  >
                    Ir al Panel de Gestión
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
            </div>
          </div>
        </section>

        {/* Consulta rápida por código */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                ¿Ya tienes un ticket registrado?
              </h2>
              <p className="text-xs text-slate-500 sm:text-sm">
                Ingresa tu código correlativo (ej.{" "}
                <span className="font-mono font-semibold text-[#0F2C59]">
                  MPPC-2026-0001
                </span>
                ) para ver el avance y diagnóstico en tiempo real.
              </p>
            </div>
            <form
              action="/consultar"
              method="GET"
              className="flex w-full gap-2 md:w-auto"
            >
              <input
                type="text"
                name="codigo"
                placeholder="Ej: MPPC-2026-0001"
                required
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-mono uppercase text-slate-900 placeholder:normal-case placeholder:font-sans focus:border-[#0F2C59] focus:bg-white focus:outline-none md:w-60"
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-[#0F2C59] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E4B8F] transition"
              >
                Buscar
              </button>
            </form>
          </div>
        </section>

        {/* Categorías de Atención */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Áreas de Atención Técnica
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Clock className="h-4 w-4 text-[#0F2C59]" />
              Atención continua en horario institucional
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <div
                  key={cat.title}
                  className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-blue-200 transition"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#0F2C59]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {cat.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {cat.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
