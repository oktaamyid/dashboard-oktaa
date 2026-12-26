"use client";

import { useState } from "react";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/outline";
import { Table, pixel, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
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
  isLoading?: boolean;
}

type ProjectRow = Record<string, unknown>;

export default function ProjectTable({
  projects,
  onEdit,
  onDelete,
  isLoading = false,
}: ProjectTableProps) {
  const { showError } = useToast();
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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
      header: "Title",
      width: proportional(1, { minWidth: 160 }),
    },
    {
      key: "description",
      header: "Description",
      width: proportional(1.5, { minWidth: 220 }),
      renderCell: (row) => (
        <Text maxLines={2}>{(row as unknown as Project).description}</Text>
      ),
    },
    {
      key: "link",
      header: "Link",
      width: proportional(1, { minWidth: 160 }),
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
      key: "technology",
      header: "Technologies",
      width: proportional(1, { minWidth: 160 }),
      renderCell: (row) => (row as unknown as Project).technology.join(", "),
    },
    {
      key: "actions",
      header: "Actions",
      align: "end",
      width: pixel(100),
      renderCell: (row) => {
        const project = row as unknown as Project;
        return (
          <HStack gap={2} hAlign="end" wrap="nowrap">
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
    <>
      <Table
        data={projects as unknown as ProjectRow[]}
        columns={columns}
        idKey="id"
        hasHover
        dividers="rows"
        emptyState={
          <EmptyState
            isCompact
            title="No projects found"
            description="Add your first project to populate your portfolio."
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
    </>
  );
}
