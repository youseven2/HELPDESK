import {
  PRIORITY_STYLES,
  STATUS_STYLES,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/constants";

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const s = PRIORITY_STYLES[priority] || PRIORITY_STYLES.Media;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${s.bg} ${s.text} ${s.border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {priority}
    </span>
  );
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.Abierto;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${s.bg} ${s.text} ${s.border}`}
    >
      {status}
    </span>
  );
}
