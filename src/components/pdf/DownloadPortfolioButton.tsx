"use client";

import { useState, useEffect, useMemo } from "react";
import { pdf } from "@react-pdf/renderer";
import { ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { PortfolioPDF, sortProjectsByLatest } from "./PortfolioPDF";
import type { Project } from "@/app/types";
import { getProjects } from "@/lib/service";

interface DownloadPortfolioButtonProps {
  projects?: Project[];
  size?: "sm" | "md";
}

export default function DownloadPortfolioButton({
  projects: initialProjects,
  size = "sm",
}: DownloadPortfolioButtonProps) {
  const [projects, setProjects] = useState<Project[]>(initialProjects || []);
  const [loading, setLoading] = useState(
    !initialProjects || initialProjects.length === 0
  );
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!initialProjects || initialProjects.length === 0) {
      const fetchData = async () => {
        try {
          const data = await getProjects();
          setProjects(data);
        } catch (error) {
          console.error("Error fetching projects for PDF:", error);
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    } else {
      setProjects(initialProjects);
      setLoading(false);
    }
  }, [initialProjects]);

  const sortedProjects = useMemo(
    () => sortProjectsByLatest(projects.filter((p) => p.isVisible !== false)),
    [projects]
  );

  const handleDownload = async () => {
    if (loading || generating) return;
    setGenerating(true);
    try {
      const blob = await pdf(
        <PortfolioPDF projects={sortedProjects} />
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "Firtiansyah_Okta_Portfolio.pdf";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error generating portfolio PDF:", error);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Button
      label={
        loading
          ? "Preparing PDF..."
          : generating
          ? "Generating PDF..."
          : "Portfolio PDF"
      }
      variant="secondary"
      size={size}
      isDisabled={loading}
      isLoading={loading || generating}
      icon={<Icon icon={ArrowDownTrayIcon} size="sm" />}
      onClick={handleDownload}
    />
  );
}
