import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PresentationSetup } from "@/components/setup/presentation-setup";
import { PRESENTATIONS, type PresentationKind } from "@/lib/rooms";

type Props = PageProps<"/setup/presentations/[kind]">;

const isKind = (value: string): value is PresentationKind => Object.hasOwn(PRESENTATIONS, value);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { kind } = await params;
  if (!isKind(kind)) return {};
  return { title: kind === "public-speaking" ? "Public Speaking Setup" : "Presentation Setup" };
}

export default async function PresentationSetupPage({ params }: Props) {
  const { kind } = await params;
  if (!isKind(kind)) notFound();
  return <PresentationSetup key={kind} initialKind={kind} />;
}
