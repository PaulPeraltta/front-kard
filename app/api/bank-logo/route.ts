import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const domain = request.nextUrl.searchParams.get("domain");
  if (!domain) return NextResponse.json({ error: "Missing domain" }, { status: 400 });

  const imageHeaders = {
    "Cache-Control": "public, max-age=604800, stale-while-revalidate=86400",
  };

  // 1. Try Clearbit
  try {
    const res = await fetch(`https://logo.clearbit.com/${domain}`, {
      headers: { "User-Agent": "Kard/1.0" },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const ct = res.headers.get("Content-Type") ?? "";
      if (ct.startsWith("image/")) {
        return new NextResponse(await res.arrayBuffer(), {
          headers: { "Content-Type": ct, ...imageHeaders },
        });
      }
    }
  } catch {}

  // 2. Try Google favicons — follow redirect to t1.gstatic.com manually
  try {
    const googleUrl = `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${domain}&size=64`;
    const res = await fetch(googleUrl, {
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const ct = res.headers.get("Content-Type") ?? "";
      if (ct.startsWith("image/")) {
        return new NextResponse(await res.arrayBuffer(), {
          headers: { "Content-Type": ct, ...imageHeaders },
        });
      }
    }
  } catch {}

  return NextResponse.json({ error: "Logo not found" }, { status: 404 });
}
