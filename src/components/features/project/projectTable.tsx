"use client";

import { useState, useMemo } from "react";
import {
  PencilIcon,
  TrashIcon,
  EyeIcon,
  EyeSlashIcon,
} from "@heroicons/react/24/outline";
import { Table, pixel, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Link as AstryxLink } from "@astryxdesign/core/Link";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import type { Project } from "@/app/types";
import { deleteImage } from "@/lib/service";
import { useToast } from "@/components/ui/toast";

interface ProjectTableProps {
  projects: Project[];
  onEdit: (project: Project) => void;
  onDelete: (id: string) => void;
  onToggleVisibility: (project: Project) => Promise<void>;
  isLoading?: boolean;
}

type ProjectRow = Record<string, unknown>;

export default function ProjectTable({
  projects,
  onEdit,
  onDelete,
  onToggleVisibility,
  isLoading = false,
}: ProjectTableProps) {
  const { showError } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [visibilityFilter, setVisibilityFilter] = useState<string>("all");
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredProjects = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return projects.filter((project) => {
      const isVisible = project.isVisible !== false;
      if (typeFilter !== "all" && project.type !== typeFilter) return false;
      if (visibilityFilter === "visible" && !isVisible) return false;
      if (visibilityFilter === "hidden" && isVisible) return false;

      if (!q) return true;
      return [
        project.title,
        project.type,
        project.year,
        project.description,
        project.description_id || "",
        project.link || "",
        ...project.technology,
      ].some((val) => val.toLowerCase().includes(q));
    });
  }, [projects, searchTerm, typeFilter, visibilityFilter]);

  const hasActiveFilters =
    searchTerm.trim() !== "" || typeFilter !== "all" || visibilityFilter !== "all";

  const clearFilters = () => {
    setSearchTerm("");
    setTypeFilter("all");
    setVisibilityFilter("all");
  };

  const handleToggle = async (project: Project) => {
    setTogglingId(project.id);
    try {
      await onToggleVisibility(project);
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.image) {
        await deleteImage(deleteTarget.image);
      }
      await onDelete(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      console.error("Failed to delete project or image:", error);
      showError("Failed to delete project");
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <VStack gap={2}>
        <Skeleton width="100%" height={40} />
        <Skeleton width="100%" height={52} />
        <Skeleton width="100%" height={52} />
      </VStack>
    );
  }

  const columns: TableColumn<ProjectRow>[] = [
    {
      key: "title",
      header: "Project",
      width: proportional(1.2, { minWidth: 160 }),
      renderCell: (row) => {
        const project = row as unknown as Project;
        return (
          <VStack gap={0.5}>
            <Text weight="semibold">{project.title}</Text>
            <Text size="xsm" color="secondary" maxLines={1}>
              {project.type} · {project.year}
            </Text>
          </VStack>
        );
      },
    },
    {
      key: "description",
      header: "Description",
      width: proportional(1.5, { minWidth: 200 }),
      renderCell: (row) => (
        <Text size="xsm" color="secondary" maxLines={2}>
          {(row as unknown as Project).description}
        </Text>
      ),
    },
    {
      key: "technology",
      header: "Technologies",
      width: proportional(1, { minWidth: 150 }),
      renderCell: (row) => (
        <Text size="xsm" maxLines={2}>
          {(row as unknown as Project).technology.join(", ")}
        </Text>
      ),
    },
    {
      key: "link",
      header: "Link",
      width: proportional(0.9, { minWidth: 130 }),
      renderCell: (row) => {
        const url = (row as unknown as Project).link;
        return url ? (
          <AstryxLink href={url} target="_blank" rel="noopener noreferrer">
            <Text size="xsm" maxLines={1}>
              {url}
            </Text>
          </AstryxLink>
        ) : (
          "-"
        );
      },
    },
    {
      key: "isVisible",
      header: "Status",
      width: pixel(96),
      renderCell: (row) => {
        const isVisible = (row as unknown as Project).isVisible !== false;
        return (
          <Badge
            label={isVisible ? "Visible" : "Hidden"}
            variant={isVisible ? "success" : "neutral"}
          />
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      align: "end",
      width: pixel(136),
      renderCell: (row) => {
        const project = row as unknown as Project;
        const isVisible = project.isVisible !== false;
        return (
          <HStack gap={2} hAlign="end" wrap="nowrap">
            <IconButton
              label={isVisible ? "Hide project" : "Show project"}
              variant="secondary"
              size="sm"
              isDisabled={togglingId === project.id}
              icon={<Icon icon={isVisible ? EyeIcon : EyeSlashIcon} size="sm" />}
              onClick={() => void handleToggle(project)}
            />
            <IconButton
              label="Edit project"
              variant="secondary"
              size="sm"
              icon={<Icon icon={PencilIcon} size="sm" />}
              onClick={() => onEdit(project)}
            />
            <IconButton
              label="Delete project"
              variant="destructive"
              size="sm"
              icon={<Icon icon={TrashIcon} size="sm" />}
              onClick={() => setDeleteTarget(project)}
            />
          </HStack>
        );
      },
    },
  ];

  return (
    <VStack gap={4}>
      <HStack gap={3} vAlign="end" hAlign="between" wrap="wrap">
        <HStack gap={3} vAlign="end" wrap="wrap">
          <TextInput
            label="Search"
            type="search"
            placeholder="Search title, tech, year, or URL..."
            value={searchTerm}
            onChange={(val) => setSearchTerm(val)}
            hasClear
            width={260}
          />
          <Selector
            label="Type"
            width={140}
            value={typeFilter}
            onChange={(val) => {
              if (val) setTypeFilter(val);
            }}
            options={[
              { value: "all", label: "All Types" },
              { value: "Website", label: "Website" },
              { value: "Mobile", label: "Mobile" },
              { value: "Other", label: "Other" },
            ]}
          />
          <Selector
            label="Status"
            width={140}
            value={visibilityFilter}
            onChange={(val) => {
              if (val) setVisibilityFilter(val);
            }}
            options={[
              { value: "all", label: "All Status" },
              { value: "visible", label: "Visible" },
              { value: "hidden", label: "Hidden" },
            ]}
          />
          {hasActiveFilters && (
            <Button
              type="button"
              label="Clear"
              variant="secondary"
              size="sm"
              onClick={clearFilters}
            />
          )}
        </HStack>
        <Text size="xsm" color="secondary">
          Showing {filteredProjects.length} of {projects.length} projects
        </Text>
      </HStack>

      <Table
        data={filteredProjects as unknown as ProjectRow[]}
        columns={columns}
        idKey="id"
        hasHover
        dividers="rows"
        emptyState={
          <EmptyState
            isCompact
            title={hasActiveFilters ? "No matching projects" : "No projects found"}
            description={
              hasActiveFilters
                ? "Try adjusting your search query or filters."
                : "Add your first project to populate your portfolio."
            }
            actions={
              hasActiveFilters ? (
                <Button
                  type="button"
                  label="Clear Filters"
                  variant="secondary"
                  size="sm"
                  onClick={clearFilters}
                />
              ) : undefined
            }
          />
        }
      />

      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete project?"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.title}" and its uploaded cover image?`
            : ""
        }
        actionLabel="Delete"
        isActionLoading={isDeleting}
        onAction={handleConfirmDelete}
      />
    </VStack>
  );
}
