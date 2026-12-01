import { notFound } from "next/navigation";
import { keystaticEnabled } from "@/lib/keystatic-gate";
import Keystatic from "../keystatic";

export default function CatalogPage() {
  if (!keystaticEnabled()) notFound();
  return <Keystatic />;
}
