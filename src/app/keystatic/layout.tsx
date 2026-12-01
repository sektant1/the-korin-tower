import { notFound } from "next/navigation";
import { keystaticEnabled } from "@/lib/keystatic-gate";
import "./keystatic.css";

export const metadata = { title: "Catálogo | A Torre de Korin", robots: { index: false } };

export default function CatalogLayout({ children }: { children: React.ReactNode }) {
  if (!keystaticEnabled()) notFound();
  return <div data-korin-editor>{children}</div>;
}
