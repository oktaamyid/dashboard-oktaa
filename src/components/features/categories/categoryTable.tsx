"use client";

import type { Dispatch, SetStateAction } from "react";
import { Table, pixel, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { VStack } from "@astryxdesign/core/Stack";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { Link as AstryxLink } from "@astryxdesign/core/Link";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useToast } from "@/components/ui/toast";

interface Category {
  id: string;
  name: string;
  count: number;
}

interface SortSettings {
  [categoryId: string]: {
    type?: "field" | "manual";
    field?: string;
    direction?: "asc" | "desc";
    order?: string[];
  };
}

interface Props {
  categories: Category[];
  sortSettings: SortSettings;
  onSortChange: (
    categoryId: string,
    field: string,
    direction: "asc" | "desc"
  ) => void;
  setSortSettings: Dispatch<SetStateAction<SortSettings>>;
  isLoading?: boolean;
}

type CategoryRow = Record<string, unknown>;

export default function CategoryTable({
  categories,
  sortSettings,
  onSortChange,
  setSortSettings,
  isLoading = false,
}: Props) {
  const { showSuccess } = useToast();

  if (isLoading) {
    return (
      <VStack gap={2}>
        <Skeleton width="100%" height={40} />
        <Skeleton width="100%" height={52} />
        <Skeleton width="100%" height={52} />
      </VStack>
    );
  }

  const columns: TableColumn<CategoryRow>[] = [
    {
      key: "name",
      header: "Category",
      width: proportional(1, { minWidth: 140 }),
    },
    {
      key: "count",
      header: "Links",
      align: "end",
      width: pixel(80),
    },
    {
      key: "url",
      header: "Portal Anchor",
      width: proportional(1, { minWidth: 140 }),
      renderCell: (row) => {
        const cat = row as unknown as Category;
        const slug = cat.name.toLowerCase().replace(/\s+/g, "-");
        return (
          <AstryxLink
            href={`https://hi.oktaa.my.id/portal#${slug}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            /{cat.name}
          </AstryxLink>
        );
      },
    },
    {
      key: "sortField",
      header: "Sort Field",
      width: pixel(190),
      renderCell: (row) => {
        const cat = row as unknown as Category;
        const categoryId = cat.name.toLowerCase().replace(/\s+/g, "-");
        const currentSort = sortSettings[categoryId] || {
          type: "field",
          field: "createdAt",
          direction: "desc",
        };
        return (
          <Selector
            label="Sort field"
            isLabelHidden
            size="sm"
            width={170}
            value={currentSort.field || "createdAt"}
            onChange={(val) => {
              if (!val) return;
              setSortSettings({
                ...sortSettings,
                [categoryId]: {
                  type: "field",
                  field: val,
                  direction: currentSort.direction || "desc",
                },
              });
            }}
            options={[
              { value: "createdAt", label: "Created Date" },
              { value: "nameUrl", label: "Name (A-Z)" },
              { value: "price", label: "Price" },
              { value: "clicks", label: "Click Count" },
            ]}
          />
        );
      },
    },
    {
      key: "sortDirection",
      header: "Direction",
      width: pixel(160),
      renderCell: (row) => {
        const cat = row as unknown as Category;
        const categoryId = cat.name.toLowerCase().replace(/\s+/g, "-");
        const currentSort = sortSettings[categoryId] || {
          type: "field",
          field: "createdAt",
          direction: "desc",
        };
        return (
          <Selector
            label="Sort direction"
            isLabelHidden
            size="sm"
            width={140}
            value={currentSort.direction || "desc"}
            onChange={(val) => {
              if (!val) return;
              setSortSettings({
                ...sortSettings,
                [categoryId]: {
                  type: "field",
                  field: currentSort.field || "createdAt",
                  direction: val as "asc" | "desc",
                },
              });
            }}
            options={[
              { value: "asc", label: "Ascending" },
              { value: "desc", label: "Descending" },
            ]}
          />
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      align: "end",
      width: pixel(100),
      renderCell: (row) => {
        const cat = row as unknown as Category;
        const categoryId = cat.name.toLowerCase().replace(/\s+/g, "-");
        const currentSort = sortSettings[categoryId] || {
          type: "field",
          field: "createdAt",
          direction: "desc",
        };
        return (
          <Button
            label="Save"
            variant="primary"
            size="sm"
            onClick={() => {
              onSortChange(
                categoryId,
                currentSort.field || "createdAt",
                currentSort.direction || "desc"
              );
              showSuccess("Sort settings saved");
            }}
          />
        );
      },
    },
  ];

  return (
    <Table
      data={categories as unknown as CategoryRow[]}
      columns={columns}
      idKey="id"
      hasHover
      dividers="rows"
      emptyState={
        <EmptyState
          isCompact
          title="No categories found"
          description="Assign a category to your links to manage portal grouping."
        />
      }
    />
  );
}
