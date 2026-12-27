import Link from "next/link";
import { Arrow } from "./arrow";

/** The back link, title, and one-line guide at the top of pickers and setups. */
export function PageHead({
  back,
  title,
  aside,
  children,
}: {
  back: { href: string; label: string };
  title: string;
  aside: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        <Link className="back-link" href={back.href}>
          <Arrow back /> {back.label}
        </Link>
        <h1 className="display">{title}</h1>
        <p>{children}</p>
      </div>
      {aside}
    </div>
  );
}
