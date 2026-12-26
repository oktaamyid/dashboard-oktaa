"use client";

import type { ReactNode } from "react";
import { Theme } from "@astryxdesign/core/theme";
import "@astryxdesign/theme-neutral/fonts.css";
import { oktaaTheme } from "@/themes/oktaaTheme";

interface AstryxProviderProps {
  children: ReactNode;
}

/**
 * Wraps the application with the extended Oktaa Astryx Theme (pill navigation + neutral surfaces).
 */
export function AstryxProvider({ children }: AstryxProviderProps) {
  return <Theme theme={oktaaTheme}>{children}</Theme>;
}
