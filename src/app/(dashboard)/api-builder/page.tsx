"use client";

import { useState, useEffect, useCallback } from "react";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Section } from "@astryxdesign/core/Section";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { List, ListItem } from "@astryxdesign/core/List";
import { Divider } from "@astryxdesign/core/Divider";
import ApiBuilderForm from "@/components/features/api-builder/apiBuilderForm";
import ApiBuilderTable from "@/components/features/api-builder/apiBuilderTable";
import { useToast } from "@/components/ui/toast";
import { listEndpoints } from "@/lib/service";
import type { ApiEndpoint } from "@/app/types";

export default function ApiBuilderPage() {
  const { showSuccess, showError } = useToast();
  const [endpoints, setEndpoints] = useState<ApiEndpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingEndpoint, setEditingEndpoint] = useState<ApiEndpoint | null>(null);
  const [docsEndpoint, setDocsEndpoint] = useState<ApiEndpoint | null>(null);
  const [deleteSlug, setDeleteSlug] = useState<string | null>(null);

  const fetchEndpoints = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listEndpoints();
      setEndpoints(data);
    } catch {
      showError("Failed to fetch endpoints");
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    fetchEndpoints();
  }, [fetchEndpoints]);

  const handleAdd = () => {
    setEditingEndpoint(null);
    setShowForm(true);
  };

  const handleEdit = (endpoint: ApiEndpoint) => {
    setEditingEndpoint(endpoint);
    setShowForm(true);
  };

  const handleDelete = async (slug: string) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/${slug}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete endpoint");
      setEndpoints((prev) => prev.filter((endpoint) => endpoint.slug !== slug));
      showSuccess("Endpoint deleted");
    } catch {
      showError("Failed to delete endpoint");
    } finally {
      setLoading(false);
      setDeleteSlug(null);
    }
  };

  const handleFormSubmit = async (endpoint: ApiEndpoint, isEdit: boolean) => {
    await fetchEndpoints();
    if (isEdit) {
      showSuccess("Endpoint updated");
    } else {
      showSuccess("Endpoint created");
      setDocsEndpoint(endpoint);
    }
    setShowForm(false);
    setEditingEndpoint(null);
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditingEndpoint(null);
  };

  return (
    <VStack gap={6}>
      <HStack hAlign="between" vAlign="end" gap={4} wrap="wrap">
        <VStack gap={1}>
          <Heading level={1}>API Builder</Heading>
          <Text size="sm" color="secondary">
            Construct Dynamic REST Endpoints
          </Text>
        </VStack>
        {!showForm && (
          <Button
            label="Add Endpoint"
            variant="primary"
            size="sm"
            onClick={handleAdd}
          />
        )}
      </HStack>

      {showForm && (
        <Section padding={6} dividers={["top", "bottom", "start", "end"]}>
          <ApiBuilderForm
            initialData={editingEndpoint || undefined}
            onSubmit={handleFormSubmit}
            onCancel={handleFormCancel}
          />
        </Section>
      )}

      <Section padding={4} dividers={["top", "bottom", "start", "end"]}>
        <ApiBuilderTable
          endpoints={endpoints}
          onEdit={handleEdit}
          onDelete={(slug) => setDeleteSlug(slug)}
          isLoading={loading}
          onViewDocs={(endpoint) => setDocsEndpoint(endpoint)}
        />
      </Section>

      <Dialog
        isOpen={Boolean(docsEndpoint)}
        onOpenChange={(open) => {
          if (!open) setDocsEndpoint(null);
        }}
        width={520}
        padding={5}
      >
        {docsEndpoint && (
          <VStack gap={4}>
            <DialogHeader
              title="API Documentation"
              endContent={<Badge label={docsEndpoint.method} variant="info" />}
            />

            <VStack gap={1}>
              <Text size="xsm" color="secondary" weight="semibold">
                Endpoint URL
              </Text>
              <Section padding={3} variant="muted">
                <Text size="sm" weight="semibold">
                  /api/{docsEndpoint.slug}
                </Text>
              </Section>
            </VStack>

            <Divider />

            <VStack gap={2}>
              <Text size="xsm" color="secondary" weight="semibold">
                Expected Fields
              </Text>
              {docsEndpoint.fields.length === 0 ? (
                <Text size="sm" color="secondary">
                  No fields defined for this endpoint.
                </Text>
              ) : (
                <List hasDividers density="compact">
                  {docsEndpoint.fields.map((field) => (
                    <ListItem
                      key={field.fieldName}
                      label={field.fieldName}
                      description={`Type: ${field.type}`}
                      endContent={
                        field.required ? (
                          <Badge label="Required" variant="warning" />
                        ) : undefined
                      }
                    />
                  ))}
                </List>
              )}
            </VStack>

            <HStack hAlign="end">
              <Button
                label="Close"
                variant="primary"
                size="sm"
                onClick={() => setDocsEndpoint(null)}
              />
            </HStack>
          </VStack>
        )}
      </Dialog>

      <AlertDialog
        isOpen={Boolean(deleteSlug)}
        onOpenChange={(open) => {
          if (!open) setDeleteSlug(null);
        }}
        title="Delete endpoint?"
        description={
          deleteSlug ? `Remove /api/${deleteSlug}? This cannot be undone.` : ""
        }
        actionLabel="Delete"
        onAction={() => {
          if (deleteSlug) handleDelete(deleteSlug);
        }}
      />
    </VStack>
  );
}
