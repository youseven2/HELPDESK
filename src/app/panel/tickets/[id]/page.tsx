import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { TicketDetailClient } from "@/components/TicketDetailClient";

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getCurrentSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "TECNICO")) {
    redirect("/login");
  }

  const { id } = await params;

  return (
    <AppShell user={session}>
      <TicketDetailClient ticketId={id} session={session} />
    </AppShell>
  );
}
