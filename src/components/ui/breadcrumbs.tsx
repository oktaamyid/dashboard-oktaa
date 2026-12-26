"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Breadcrumbs as AstryxBreadcrumbs, BreadcrumbItem } from "@astryxdesign/core/Breadcrumbs";

const PATH_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  projects: "Projects",
  links: "Links",
  categories: "Categories",
  experiences: "Experiences",
  subdomains: "Subdomains",
  "api-builder": "API Builder",
  settings: "Settings",
  profile: "Profile",
};

export default function Breadcrumbs() {
  const pathname = usePathname();

  const pathSegments = pathname
    .replace(/^\/|\/$/g, "")
    .split("/")
    .filter((segment) => segment !== "");

  const breadcrumbItems = pathSegments.map((segment, index) => {
    const label =
      PATH_LABELS[segment.toLowerCase()] ||
      segment.charAt(0).toUpperCase() + segment.slice(1);

    const href = "/" + pathSegments.slice(0, index + 1).join("/");
    const isLast = index === pathSegments.length - 1;

    return { label, href, isLast };
  });

  if (breadcrumbItems.length === 0) {
    breadcrumbItems.push({
      label: "Dashboard",
      href: "/",
      isLast: true,
    });
  }

  return (
    <AstryxBreadcrumbs variant="supporting">
      {breadcrumbItems.map((item) => (
        <BreadcrumbItem
          key={item.href}
          as={item.isLast ? undefined : Link}
          href={item.isLast ? undefined : item.href}
          isCurrent={item.isLast}
        >
          {item.label}
        </BreadcrumbItem>
      ))}
    </AstryxBreadcrumbs>
  );
}
