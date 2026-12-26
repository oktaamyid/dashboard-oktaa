import { NextResponse } from "next/server";
import { getActivePathRoutes } from "@/lib/service";

export async function GET() {
  try {
    const routes = await getActivePathRoutes();
    const payload = routes.map((r) => ({
      slug: r.slug,
      targetUrl: r.targetUrl,
      stripPrefix: r.stripPrefix,
      seoIndexable: r.seoIndexable,
    }));

    return NextResponse.json(
      {
        host: "web.oktaa.my.id",
        routes: payload,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        },
      }
    );
  } catch (error) {
    console.error("Failed to fetch active path routes:", error);
    return NextResponse.json(
      { error: "Failed to fetch active path routes" },
      { status: 500 }
    );
  }
}
