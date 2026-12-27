import type { Metadata } from "next";
import { Lobby } from "@/components/lobby";
import { firstName } from "@/lib/auth-rules";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Lobby" };

export default async function LobbyPage() {
  const viewer = await getViewer();
  return <Lobby name={firstName(viewer?.name)} />;
}
