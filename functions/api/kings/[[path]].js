// 31 Dec 2026: a second door to the rooms of Car War: Scrap Kings (kings.boxgames.online), for networks that do not reach that name:
// whoever can open the site can also play. The game tries it by itself when the first door does not answer. Passes WebSockets through.
export async function onRequest({ request, params }) {
  const p = "/" + (Array.isArray(params.path) ? params.path.join("/") : params.path || "");
  if (!/^\/(health|new|quick|r\/\d{5})$/.test(p)) return new Response("404", { status: 404 });
  return fetch("https://kings.boxgames.online" + p + new URL(request.url).search, request);
}
