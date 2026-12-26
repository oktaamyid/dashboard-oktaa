import type { Subdomain } from "@/app/types";

export async function getSubdomains(): Promise<Subdomain[]> {
  const res = await fetch("/api/subdomains", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch subdomains");
  return res.json();
}

export async function createSubdomain(payload: {
  name: string;
  type: "A" | "CNAME";
  content: string;
  proxied?: boolean;
}): Promise<Subdomain> {
  const res = await fetch("/api/subdomains", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to create subdomain");
  }
  return data;
}

export async function deleteSubdomain(id: string): Promise<void> {
  const res = await fetch(`/api/subdomains?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to delete subdomain");
  }
}
