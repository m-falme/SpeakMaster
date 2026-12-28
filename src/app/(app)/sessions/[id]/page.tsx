import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SessionReport } from "@/components/session/session-report";
import { scopeFor } from "@/lib/local-items";
import { getSession } from "@/lib/session-data";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Session Report" };

export default async function SessionPage({ params }: PageProps<"/sessions/[id]">) {
  const { id } = await params;
  const [viewer, session] = await Promise.all([getViewer(), getSession(id)]);
  if (!session) notFound();
  const previous = session.retryOf ? await getSession(session.retryOf) : null;

  return <SessionReport scope={scopeFor(viewer?.id)} session={session} previous={previous} />;
}
