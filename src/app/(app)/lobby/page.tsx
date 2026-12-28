import type { Metadata } from "next";
import { LastSession } from "@/components/last-session";
import { Lobby } from "@/components/lobby";
import { firstName } from "@/lib/auth-rules";
import { getLastSession } from "@/lib/session-data";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Lobby" };

export default async function LobbyPage() {
  const [viewer, session] = await Promise.all([getViewer(), getLastSession()]);
  return (
    <Lobby name={firstName(viewer?.name)}>
      <LastSession session={session} />
    </Lobby>
  );
}
