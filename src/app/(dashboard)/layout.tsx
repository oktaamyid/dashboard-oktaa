"use client";

import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Analytics />
      <AppShell height="fill" contentPadding={0} sideNav={<Sidebar />}>
        <Layout
          height="fill"
          header={<Header />}
          content={<LayoutContent padding={6}>{children}</LayoutContent>}
        />
      </AppShell>
    </>
  );
}
