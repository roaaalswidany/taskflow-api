import { NextRequest, NextResponse } from "next/server";

// The JWT stays in an httpOnly cookie; browser JavaScript never sees it.
const API = process.env.API_URL ?? "http://localhost:3000";
const cookie = { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 86400 } as const;
const fail = (status: number, message: string) =>
  NextResponse.json({ success: false, error: { code: "PROXY_ERROR", message } }, { status });

async function handler(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const path = (await ctx.params).path.join("/");
  const origin = req.headers.get("origin");
  if (req.method !== "GET" && origin && new URL(origin).host !== req.headers.get("host"))
    return fail(403, "Cross-origin request rejected");
  if (path === "auth/logout") {
    const res = NextResponse.json({ success: true, data: null });
    res.cookies.delete("token");
    return res;
  }
  if (!/^(auth\/(login|register|me)|tasks(\/[0-9a-f-]+)?)$/.test(path)) return fail(404, "Not found");
  const token = req.cookies.get("token")?.value;
  const upstream = await fetch(`${API}/api/${path}${req.nextUrl.search}`, {
    method: req.method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: req.method === "GET" || req.method === "DELETE" ? undefined : await req.text(),
    cache: "no-store",
  }).catch(() => null);
  if (!upstream) return fail(502, "API is unreachable");
  if (upstream.status === 204) return new NextResponse(null, { status: 204 });
  const json = await upstream.json().catch(() => null);
  if (!json) return fail(502, "Invalid response from API");
  if (path === "auth/login" && upstream.ok) {
    const res = NextResponse.json({ success: true, data: { user: json.data.user } });
    res.cookies.set("token", json.data.token, cookie);
    return res;
  }
  return NextResponse.json(json, { status: upstream.status });
}
export { handler as GET, handler as POST, handler as PATCH, handler as DELETE };
