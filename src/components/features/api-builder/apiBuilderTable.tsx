"use client";

import type { ReactNode } from "react";
import {
  PencilIcon,
  TrashIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";
import { Table, pixel, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import type { ApiEndpoint } from "@/app/types";

interface ApiBuilderTableProps {
  endpoints: ApiEndpoint[];
  onEdit: (endpoint: ApiEndpoint) => void;
  onDelete: (id: string) => void;
  isLoading?: boolean;
  renderActions?: (endpoint: ApiEndpoint) => ReactNode;
  onViewDocs: (endpoint: ApiEndpoint) => void;
}

type EndpointRow = Record<string, unknown>;

export default function ApiBuilderTable({
  endpoints,
  onEdit,
  onDelete,
  isLoading = false,
  renderActions,
  onViewDocs,
}: ApiBuilderTableProps) {
  if (isLoading) {
    return (
      <VStack gap={2}>
        <Skeleton width="100%" height={40} />
        <Skeleton width="100%" height={52} />
        <Skeleton width="100%" height={52} />
      </VStack>
    );
  }

  const columns: TableColumn<EndpointRow>[] = [
    {
      key: "name",
      header: "Name",
      width: proportional(1, { minWidth: 150 }),
    },
    {
      key: "slug",
      header: "Slug",
      width: proportional(1, { minWidth: 150 }),
      renderCell: (row) => (
        <Text size="sm" weight="semibold">
          /{(row as unknown as ApiEndpoint).slug}
        </Text>
      ),
    },
    {
      key: "method",
      header: "Method",
      width: pixel(100),
      renderCell: (row) => (
        <Badge label={(row as unknown as ApiEndpoint).method} variant="info" />
      ),
    },
    {
      key: "fields",
      header: "Fields",
      align: "end",
      width: pixel(80),
      renderCell: (row) => (row as unknown as ApiEndpoint).fields.length,
    },
    {
      key: "actions",
      header: "Actions",
      align: "end",
      width: pixel(140),
      renderCell: (row) => {
        const endpoint = row as unknown as ApiEndpoint;
        return (
          <HStack gap={1} hAlign="end" wrap="nowrap">
            <IconButton
              label="Edit endpoint"
              variant="secondary"
              size="sm"
              icon={<Icon icon={PencilIcon} size="sm" />}
              onClick={() => onEdit(endpoint)}
            />
            <IconButton
              label="Delete endpoint"
              variant="destructive"
              size="sm"
              icon={<Icon icon={TrashIcon} size="sm" />}
              onClick={() => onDelete(endpoint.slug)}
            />
            <IconButton
              label="View API docs"
              variant="primary"
              size="sm"
              icon={<Icon icon={DocumentTextIcon} size="sm" />}
              onClick={() => onViewDocs(endpoint)}
            />
            {renderActions && renderActions(endpoint)}
          </HStack>
        );
      },
    },
  ];

  return (
    <Table
      data={endpoints as unknown as EndpointRow[]}
      columns={columns}
      idKey="id"
      hasHover
      dividers="rows"
      emptyState={
        <EmptyState
          isCompact
          title="No endpoints yet"
          description="Create a custom endpoint to serve dynamic JSON data."
        />
      }
    />
  );
}
