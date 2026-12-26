import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { CloudflareResponse, DnsRecord } from "@/app/types";

const createSubdomainSchema = z.object({
  name: z.string().min(1, "Subdomain name is required"),
  type: z.enum(["A", "CNAME"]),
  content: z.string().min(1, "Target content is required"),
  proxied: z.boolean().optional().default(true),
});

function getCloudflareConfig() {
  const zoneId = process.env.CLOUDFLARE_ZONE_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!zoneId || !token) {
    throw new Error("Missing Cloudflare DNS credentials");
  }
  return { zoneId, token };
}

export async function GET() {
  try {
    const { zoneId, token } = getCloudflareConfig();
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${zoneId}/dns_records`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    const json = (await res.json()) as CloudflareResponse;

    if (!json.success) {
      return NextResponse.json(
        { success: false, message: "Failed to fetch DNS records" },
        { status: 500 }
      );
    }

    const filtered = json.result
      .filter(
        (r): r is (typeof json.result)[0] & { type: "A" | "CNAME" } =>
          r.type === "A" || r.type === "CNAME"
      )
      .map(
        (r): DnsRecord => ({
          id: r.id,
          name: r.name,
          type: r.type,
          content: r.content,
        })
      );

    return NextResponse.json(filtered);
  } catch (error) {
    console.error("Subdomains GET error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch DNS records" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createSubdomainSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid DNS payload" },
        { status: 400 }
      );
    }

    const { zoneId, token } = getCloudflareConfig();
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${zoneId}/dns_records`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: parsed.data.type,
          name: parsed.data.name,
          content: parsed.data.content,
          proxied: parsed.data.proxied,
          ttl: 1,
        }),
      }
    );

    const json = (await res.json()) as {
      success: boolean;
      result?: { id: string; name: string; type: "A" | "CNAME"; content: string };
      errors?: { message: string }[];
    };

    if (!json.success || !json.result) {
      return NextResponse.json(
        {
          error:
            json.errors?.[0]?.message || "Failed to create Cloudflare DNS record",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        id: json.result.id,
        name: json.result.name,
        type: json.result.type,
        content: json.result.content,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Subdomains POST error:", error);
    return NextResponse.json(
      { error: "Failed to create DNS record" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Record ID is required" },
        { status: 400 }
      );
    }

    const { zoneId, token } = getCloudflareConfig();
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${zoneId}/dns_records/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const json = (await res.json()) as {
      success: boolean;
      errors?: { message: string }[];
    };

    if (!json.success) {
      return NextResponse.json(
        {
          error:
            json.errors?.[0]?.message || "Failed to delete Cloudflare DNS record",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Subdomains DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete DNS record" },
      { status: 500 }
    );
  }
}
