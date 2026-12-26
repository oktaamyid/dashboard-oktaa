"use client";

import { useState, useMemo } from "react";
import {
  PencilIcon,
  TrashIcon,
  ChartBarIcon,
  ClipboardDocumentIcon,
} from "@heroicons/react/24/outline";
import { Table, pixel, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Link as AstryxLink } from "@astryxdesign/core/Link";
import { Badge } from "@astryxdesign/core/Badge";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import LinkAnalytics from "@/components/features/links/linkAnalytics";
import type { Link } from "@/app/types";
import { useToast } from "@/components/ui/toast";

interface LinkTableProps {
  links: Link[];
  onEdit: (link: Link) => void;
  onDelete: (id: string) => void;
  isLoading?: boolean;
}

type LinkRow = Record<string, unknown>;

export default function LinkTable({
  links,
  onEdit,
  onDelete,
  isLoading = false,
}: LinkTableProps) {
  const { showSuccess, showError } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [analyticsLink, setAnalyticsLink] = useState<Link | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Link | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredLinks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return links;
    return links.filter((link) =>
      [
        link.nameUrl || "",
        link.originalUrl,
        link.shortUrl || "",
        String(link.clicks || 0),
        link.showToPortal ? "portal" : "",
        link.showConfirmationPage ? "confirm" : "",
      ].some((val) => val.toLowerCase().includes(q))
    );
  }, [links, searchTerm]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await onDelete(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      console.error("Failed to delete link:", error);
      showError("Failed to delete link");
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <VStack gap={3}>
        <Skeleton width={280} height={36} />
        <Skeleton width="100%" height={40} />
        <Skeleton width="100%" height={52} />
        <Skeleton width="100%" height={52} />
      </VStack>
    );
  }

  const columns: TableColumn<LinkRow>[] = [
    {
      key: "nameUrl",
      header: "Name",
      width: proportional(1, { minWidth: 130 }),
      renderCell: (row) => (
        <Text weight="semibold">{(row as unknown as Link).nameUrl || "-"}</Text>
      ),
    },
    {
      key: "originalUrl",
      header: "Destination",
      width: proportional(1.5, { minWidth: 180 }),
      renderCell: (row) => (
        <Text size="xsm" color="secondary" maxLines={1}>
          {(row as unknown as Link).originalUrl}
        </Text>
      ),
    },
    {
      key: "shortUrl",
      header: "Slug",
      width: proportional(0.8, { minWidth: 110 }),
      renderCell: (row) => {
        const slug = (row as unknown as Link).shortUrl;
        return slug ? (
          <AstryxLink href={`/${slug}`} target="_blank" rel="noopener noreferrer">
            /{slug}
          </AstryxLink>
        ) : (
          "-"
        );
      },
    },
    {
      key: "clicks",
      header: "Clicks",
      align: "end",
      width: pixel(80),
      renderCell: (row) => (row as unknown as Link).clicks || 0,
    },
    {
      key: "status",
      header: "Status",
      width: pixel(150),
      renderCell: (row) => {
        const link = row as unknown as Link;
        return (
          <HStack gap={1} wrap="wrap">
            {link.showToPortal && <Badge label="Portal" variant="success" />}
            {link.showConfirmationPage && <Badge label="Confirm" variant="warning" />}
            {!link.showToPortal && !link.showConfirmationPage && (
              <Badge label="Direct" variant="neutral" />
            )}
          </HStack>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      align: "end",
      width: pixel(165),
      renderCell: (row) => {
        const link = row as unknown as Link;
        return (
          <HStack gap={1} hAlign="end" wrap="nowrap">
            {link.shortUrl && (
              <IconButton
                label="Copy short URL"
                variant="ghost"
                size="sm"
                icon={<Icon icon={ClipboardDocumentIcon} size="sm" />}
                onClick={async () => {
                  const fullUrl = `${window.location.origin}/${link.shortUrl}`;
                  await navigator.clipboard.writeText(fullUrl);
                  showSuccess(`Copied /${link.shortUrl}`);
                }}
              />
            )}
            <IconButton
              label="View link analytics"
              variant="ghost"
              size="sm"
              icon={<Icon icon={ChartBarIcon} size="sm" />}
              onClick={() => setAnalyticsLink(link)}
            />
            <IconButton
              label="Edit link"
              variant="secondary"
              size="sm"
              icon={<Icon icon={PencilIcon} size="sm" />}
              onClick={() => onEdit(link)}
            />
            <IconButton
              label="Delete link"
              variant="destructive"
              size="sm"
              icon={<Icon icon={TrashIcon} size="sm" />}
              onClick={() => setDeleteTarget(link)}
            />
          </HStack>
        );
      },
    },
  ];

  return (
    <VStack gap={4}>
      <TextInput
        label="Search"
        type="search"
        placeholder="Filter links by name, slug, or URL..."
        value={searchTerm}
        onChange={(val) => setSearchTerm(val)}
        hasClear
        startIcon="search"
        width={300}
      />

      <Table
        data={filteredLinks as unknown as LinkRow[]}
        columns={columns}
        idKey="id"
        hasHover
        dividers="rows"
        emptyState={
          <EmptyState
            isCompact
            title="No links found"
            description={
              searchTerm
                ? `No links match "${searchTerm}".`
                : "Add your first short link to start tracking clicks."
            }
            actions={
              searchTerm ? (
                <Button
                  label="Clear filter"
                  variant="secondary"
                  size="sm"
                  onClick={() => setSearchTerm("")}
                />
              ) : undefined
            }
          />
        }
      />

      <Dialog
        isOpen={Boolean(analyticsLink)}
        onOpenChange={(open) => {
          if (!open) setAnalyticsLink(null);
        }}
        width={680}
        padding={5}
      >
        {analyticsLink && (
          <VStack gap={4}>
            <DialogHeader
              title={`Analytics: ${analyticsLink.nameUrl || `/${analyticsLink.shortUrl}`}`}
            />
            <LinkAnalytics link={analyticsLink} />
            <HStack hAlign="end">
              <Button
                label="Close"
                variant="primary"
                size="sm"
                onClick={() => setAnalyticsLink(null)}
              />
            </HStack>
          </VStack>
        )}
      </Dialog>

      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete link?"
        description={
          deleteTarget
            ? `Delete short link "/${deleteTarget.shortUrl || deleteTarget.nameUrl}"?`
            : ""
        }
        actionLabel="Delete"
        isActionLoading={isDeleting}
        onAction={handleConfirmDelete}
      />
    </VStack>
  );
}
