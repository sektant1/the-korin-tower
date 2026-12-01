const handlers = process.env.NODE_ENV === "development"
  ? Promise.all([import("@keystatic/next/route-handler"), import("../../../../../keystatic.config")])
    .then(([{ makeRouteHandler }, { default: config }]) => makeRouteHandler({ config }))
  : null;

export async function GET(request: Request) {
  return handlers ? (await handlers).GET(request) : new Response(null, { status: 404 });
}

export async function POST(request: Request) {
  return handlers ? (await handlers).POST(request) : new Response(null, { status: 404 });
}
