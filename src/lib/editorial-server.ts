import "server-only";
import { cache } from "react";
import { loadEditorial } from "./editorial-load";

const editorial = cache(() => loadEditorial(process.cwd()));

export async function getMural() {
  return (await editorial()).mural;
}

export async function getFatos() {
  return (await editorial()).fatos;
}
