import { NoticeProvider } from "@/components/notice";
import { TopBar } from "@/components/top-bar";
import { getViewer } from "@/lib/viewer";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();

  return (
    <NoticeProvider>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <TopBar account={viewer && { name: viewer.name, email: viewer.email }} />
      <main id="main" className="container" tabIndex={-1}>
        {children}
      </main>
    </NoticeProvider>
  );
}
