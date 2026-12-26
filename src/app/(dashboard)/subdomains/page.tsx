"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { TrashIcon } from "@heroicons/react/24/outline";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import {
  Table,
  pixel,
  proportional,
  type TableColumn,
} from "@astryxdesign/core/Table";
import { Badge } from "@astryxdesign/core/Badge";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Divider } from "@astryxdesign/core/Divider";
import {
  getSubdomains,
  createSubdomain,
  deleteSubdomain,
} from "@/lib/service";
import type { Subdomain } from "@/app/types";
import { useToast } from "@/components/ui/toast";
import PathRoutesManager from "@/components/features/subdomains/pathRoutesManager";

type SubdomainRow = Record<string, unknown>;

export default function SubdomainsPage() {
  const { showSuccess, showError } = useToast();
  const [activeTab, setActiveTab] = useState<"dns" | "routes">("dns");
  const [data, setData] = useState<Subdomain[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [recordName, setRecordName] = useState("");
  const [recordType, setRecordType] = useState<"A" | "CNAME">("CNAME");
  const [recordContent, setRecordContent] = useState("");
  const [proxied, setProxied] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Subdomain | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const filteredData = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return data;
    return data.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q)
    );
  }, [data, searchTerm]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!recordName.trim() || !recordContent.trim()) {
      showError("Subdomain name and target are required");
      return;
    }
    setSubmitting(true);
    try {
      const created = await createSubdomain({
        name: recordName.trim(),
        type: recordType,
        content: recordContent.trim(),
        proxied,
      });
      setData((prev) => [created, ...prev]);
      setRecordName("");
      setRecordContent("");
      setShowForm(false);
      showSuccess("DNS record created");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to create record");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSubdomain(deleteTarget.id);
      setData((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      showSuccess("DNS record deleted");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to delete record");
    } finally {
      setDeleting(false);
    }
  };

  const columns: TableColumn<SubdomainRow>[] = [
    {
      key: "name",
      header: "Subdomain",
      width: proportional(1, { minWidth: 200 }),
    },
    {
      key: "type",
      header: "Record Type",
      width: pixel(110),
      renderCell: (row) => (
        <Badge label={(row as unknown as Subdomain).type} variant="neutral" />
      ),
    },
    {
      key: "content",
      header: "Target",
      width: proportional(1, { minWidth: 220 }),
    },
    {
      key: "actions",
      header: "Actions",
      align: "end",
      width: pixel(80),
      renderCell: (row) => {
        const record = row as unknown as Subdomain;
        return (
          <IconButton
            label="Delete DNS record"
            variant="destructive"
            size="sm"
            icon={<Icon icon={TrashIcon} size="sm" />}
            onClick={() => setDeleteTarget(record)}
          />
        );
      },
    },
  ];

  return (
    <VStack gap={6}>
      <HStack hAlign="between" vAlign="end" gap={4} wrap="wrap">
        <VStack gap={1}>
          <Heading level={1}>Subdomains & Routing</Heading>
          <Text size="sm" color="secondary">
            Manage Cloudflare DNS records and centralized web.oktaa.my.id/* path routes
          </Text>
        </VStack>
        {activeTab === "dns" && !showForm && (
          <Button
            label="New Record"
            variant="primary"
            size="sm"
            onClick={() => setShowForm(true)}
          />
        )}
      </HStack>

      <TabList
        value={activeTab}
        onChange={(val) => setActiveTab(val as "dns" | "routes")}
        hasDivider
      >
        <Tab value="dns" label="Cloudflare DNS Records" />
        <Tab value="routes" label="Path Routes (web.oktaa.my.id/*)" />
      </TabList>

      {activeTab === "routes" ? (
        <PathRoutesManager />
      ) : (
        <VStack gap={5}>
          {showForm && (
            <Card padding={6}>
              <form onSubmit={handleCreate}>
                <VStack gap={5}>
                  <VStack gap={1}>
                    <Heading level={3}>Add DNS Record</Heading>
                    <Text size="sm" color="secondary">
                      Create an A or CNAME record on Cloudflare
                    </Text>
                  </VStack>

                  <Grid columns={{ minWidth: 220 }} gap={4}>
                    <TextInput
                      label="Subdomain"
                      placeholder="e.g. app or app.oktaa.my.id"
                      value={recordName}
                      onChange={(val) => setRecordName(val)}
                      isRequired
                      width="100%"
                    />

                    <Selector
                      label="Record Type"
                      width="100%"
                      value={recordType}
                      onChange={(val) => {
                        if (val === "A" || val === "CNAME") setRecordType(val);
                      }}
                      options={[
                        { value: "CNAME", label: "CNAME (Alias)" },
                        { value: "A", label: "A (IPv4 Address)" },
                      ]}
                    />

                    <TextInput
                      label="Target"
                      placeholder={
                        recordType === "A"
                          ? "e.g. 128.199.118.244"
                          : "e.g. cname.vercel-dns.com"
                      }
                      value={recordContent}
                      onChange={(val) => setRecordContent(val)}
                      isRequired
                      width="100%"
                    />
                  </Grid>

                  <Switch
                    label="Cloudflare Proxy (Orange Cloud)"
                    value={proxied}
                    onChange={(checked) => setProxied(checked)}
                  />

                  <Divider />

                  <HStack hAlign="end" gap={3}>
                    <Button
                      type="button"
                      label="Cancel"
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowForm(false)}
                    />
                    <Button
                      type="submit"
                      label={submitting ? "Creating..." : "Create Record"}
                      variant="primary"
                      size="sm"
                      isLoading={submitting}
                    />
                  </HStack>
                </VStack>
              </form>
            </Card>
          )}

          <Card padding={4}>
            <VStack gap={4}>
              <TextInput
                label="Search"
                type="search"
                placeholder="Filter by subdomain, type, or target..."
                value={searchTerm}
                onChange={(val) => setSearchTerm(val)}
                hasClear
                startIcon="search"
                width={300}
              />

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
                  actions={
                    <Button
                      label="Retry"
                      variant="primary"
                      onClick={fetchData}
                    />
                  }
                />
              ) : (
                <Table
                  data={filteredData as unknown as SubdomainRow[]}
                  columns={columns}
                  idKey="id"
                  hasHover
                  dividers="rows"
                  emptyState={
                    <EmptyState
                      isCompact
                      title="No DNS records found"
                      description={
                        searchTerm
                          ? `No records match "${searchTerm}".`
                          : "No A or CNAME records were returned for this zone."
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
              )}
            </VStack>
          </Card>

          <AlertDialog
            isOpen={Boolean(deleteTarget)}
            onOpenChange={(open) => {
              if (!open) setDeleteTarget(null);
            }}
            title="Delete DNS record?"
            description={
              deleteTarget
                ? `Remove ${deleteTarget.type} record for ${deleteTarget.name}?`
                : ""
            }
            actionLabel="Delete"
            isActionLoading={deleting}
            onAction={handleConfirmDelete}
          />
        </VStack>
      )}
    </VStack>
  );
}
