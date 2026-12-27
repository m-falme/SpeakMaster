import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PanelSetup } from "@/components/setup/panel-setup";
import { scopeFor } from "@/lib/local-items";
import { PANELS, type PanelFormat } from "@/lib/rooms";
import { getProfileField, getViewer } from "@/lib/viewer";

type Props = PageProps<"/setup/panels/[format]">;

const isFormat = (value: string): value is PanelFormat => Object.hasOwn(PANELS, value);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { format } = await params;
  return isFormat(format) ? { title: `${PANELS[format].name} Setup` } : {};
}

export default async function PanelSetupPage({ params }: Props) {
  const { format } = await params;
  if (!isFormat(format)) notFound();

  const [viewer, profileField] = await Promise.all([getViewer(), getProfileField()]);
  return (
    <PanelSetup
      key={format}
      format={format}
      scope={scopeFor(viewer?.id)}
      profileField={profileField}
    />
  );
}
