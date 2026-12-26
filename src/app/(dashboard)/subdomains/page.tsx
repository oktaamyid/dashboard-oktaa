"use client";

import { useEffect, useState } from "react";
import { VStack } from "@astryxdesign/core/Stack";
import { Section } from "@astryxdesign/core/Section";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Table, pixel, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Badge } from "@astryxdesign/core/Badge";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";
import { getSubdomains } from "@/lib/service";
import type { Subdomain } from "@/app/types";

type SubdomainRow = Record<string, unknown>;

export default function SubdomainsPage() {
  const [data, setData] = useState<Subdomain[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const subdomains = await getSubdomains();
      setData(subdomains);
    } catch (err) {
      console.error("Error fetching subdomains:", err);
      setError("Failed to load DNS records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const columns: TableColumn<SubdomainRow>[] = [
    { key: "name", header: "Subdomain", width: proportional(1, { minWidth: 200 }) },
    {
      key: "type",
      header: "Record Type",
      width: pixel(110),
      renderCell: (row) => (
        <Badge label={(row as unknown as Subdomain).type} variant="neutral" />
      ),
    },
    { key: "content", header: "Target", width: proportional(1, { minWidth: 240 }) },
  ];

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={1}>Subdomains</Heading>
        <Text size="sm" color="secondary">
          Manage Cloudflare DNS Routing
        </Text>
      </VStack>

      <Section padding={4} dividers={["top", "bottom", "start", "end"]}>
        {loading ? (
          <VStack gap={2}>
            <Skeleton width="100%" height={40} />
            <Skeleton width="100%" height={48} />
            <Skeleton width="100%" height={48} />
          </VStack>
        ) : error ? (
          <EmptyState
            title="Unable to load subdomains"
            description={error}
            actions={<Button label="Retry" variant="primary" onClick={fetchData} />}
          />
        ) : (
          <Table
            data={data as unknown as SubdomainRow[]}
            columns={columns}
            idKey="id"
            hasHover
            dividers="rows"
            emptyState={
              <EmptyState
                isCompact
                title="No DNS records found"
                description="No A or CNAME records were returned for this zone."
              />
            }
          />
        )}
      </Section>
    </VStack>
  );
}
