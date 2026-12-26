"use client";

import type { ReactNode } from "react";
import { useToast as useAstryxToast } from "@astryxdesign/core/Toast";

interface ToastOptions {
  autoClose?: boolean;
  duration?: number;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useToast() {
  const showAstryxToast = useAstryxToast();

  const showSuccess = (message: string, options?: ToastOptions) => {
    showAstryxToast({
      body: message,
      type: "info",
      isAutoHide: options?.autoClose ?? true,
      autoHideDuration: options?.duration ?? 5000,
    });
  };

  const showError = (message: string, options?: ToastOptions) => {
    showAstryxToast({
      body: message,
      type: "error",
      isAutoHide: options?.autoClose ?? true,
      autoHideDuration: options?.duration ?? 5000,
    });
  };

  const showWarning = (message: string, options?: ToastOptions) => {
    showAstryxToast({
      body: message,
      type: "info",
      isAutoHide: options?.autoClose ?? true,
      autoHideDuration: options?.duration ?? 5000,
    });
  };

  const showInfo = (message: string, options?: ToastOptions) => {
    showAstryxToast({
      body: message,
      type: "info",
      isAutoHide: options?.autoClose ?? true,
      autoHideDuration: options?.duration ?? 5000,
    });
  };

  return {
    showSuccess,
    showError,
    showWarning,
    showInfo,
  };
}

export default ToastProvider;
