import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BoardroomSetup } from "@/components/setup/boardroom-setup";
import { BOARD_ROLES, type BoardRole } from "@/lib/rooms";

type Props = PageProps<"/setup/boardroom/[role]">;

const isRole = (value: string): value is BoardRole => Object.hasOwn(BOARD_ROLES, value);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { role } = await params;
  return isRole(role) ? { title: `Boardroom Setup · ${BOARD_ROLES[role].name}` } : {};
}

export default async function BoardroomSetupPage({ params }: Props) {
  const { role } = await params;
  if (!isRole(role)) notFound();
  return <BoardroomSetup key={role} role={role} />;
}
