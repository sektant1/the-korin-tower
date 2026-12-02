import { readKeystaticTree } from "@/lib/keystatic-tree";

const enabled = process.env.NODE_ENV === "development";
let handlers: ReturnType<typeof loadHandlers> | undefined;

async function loadHandlers() {
  const [{ makeRouteHandler }, { default: config }] = await Promise.all([
    import("@keystatic/next/route-handler"),
    import("../../../../../keystatic.config"),
  ]);
  return makeRouteHandler({ config });
}

export async function GET(request: Request) {
  if (!enabled) return new Response(null, { status: 404 });
  if (new URL(request.url).pathname === "/api/keystatic/tree") {
    if (request.headers.get("no-cors") !== "1") return new Response("Bad Request", { status: 400 });
    return Response.json(await readKeystaticTree(process.cwd()));
  }
  return (await (handlers ??= loadHandlers())).GET(request);
}

export async function POST(request: Request) {
  if (!enabled) return new Response(null, { status: 404 });
  return (await (handlers ??= loadHandlers())).POST(request);
}
