import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

const MAX_BYTES = 16 * 1024;

// PUT {...}: preferências do editor na conta. O cliente mescla com os padrões ao ler.
export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "not signed in" }, { status: 401 });
  const raw = await req.text();
  if (raw.length > MAX_BYTES) return NextResponse.json({ error: "settings too large" }, { status: 413 });
  let settings: unknown;
  try {
    settings = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
    return NextResponse.json({ error: "expected an object" }, { status: 400 });
  }
  await prisma.user.update({ where: { id: user.id }, data: { settings: settings as object } });
  return NextResponse.json({ ok: true });
}
