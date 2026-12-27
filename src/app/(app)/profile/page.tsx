import type { Metadata } from "next";
import { LaterPage } from "@/components/later-page";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return <LaterPage feature="profile" title="Profile" />;
}
