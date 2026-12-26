"use client";

import { useEffect, useState } from "react";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Section } from "@astryxdesign/core/Section";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Table, pixel, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import {
  getExperiences,
  createExperience,
  updateExperience,
  deleteExperience,
} from "@/lib/service";
import type { Experience } from "@/app/types";
import ExperienceForm from "@/components/features/experiences/experienceForm";
import { useToast } from "@/components/ui/toast";

type ExperienceRow = Record<string, unknown>;

export default function Experiences() {
  const { showSuccess, showError } = useToast();
  const [data, setData] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingExperience, setEditingExperience] = useState<Experience | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Experience | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const experiences = await getExperiences();
      setData(experiences);
    } catch (err) {
      console.error("Error fetching experiences:", err);
      setError("Failed to load experiences.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (formData: Omit<Experience, "id">) => {
    if (editingExperience) {
      await updateExperience(editingExperience.id, formData);
      setData(
        data.map((item) =>
          item.id === editingExperience.id ? { ...item, ...formData } : item
        )
      );
      setEditingExperience(null);
      setShowForm(false);
    } else {
      const newId = await createExperience(formData);
      setData([...data, { id: newId, ...formData }]);
      setShowForm(false);
    }
  };

  const handleEdit = (experience: Experience) => {
    setEditingExperience(experience);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteExperience(id);
      setData(data.filter((item) => item.id !== id));
      showSuccess("Experience deleted");
    } catch (err) {
      showError("Failed to delete experience");
      console.error("Error deleting experience:", err);
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleCancel = () => {
    setEditingExperience(null);
    setShowForm(false);
  };

  const columns: TableColumn<ExperienceRow>[] = [
    { key: "company", header: "Company", width: proportional(1, { minWidth: 160 }) },
    { key: "role", header: "Role", width: proportional(1, { minWidth: 180 }) },
    { key: "year", header: "Period", width: pixel(130) },
    {
      key: "actions",
      header: "Actions",
      align: "end",
      width: pixel(170),
      renderCell: (row) => {
        const exp = row as unknown as Experience;
        return (
          <HStack gap={2} hAlign="end" wrap="nowrap">
            <Button
              label="Edit"
              variant="secondary"
              size="sm"
              onClick={() => handleEdit(exp)}
            />
            <Button
              label="Delete"
              variant="destructive"
              size="sm"
              onClick={() => setDeleteTarget(exp)}
            />
          </HStack>
        );
      },
    },
  ];

  return (
    <VStack gap={6}>
      <HStack hAlign="between" vAlign="end" gap={4} wrap="wrap">
        <VStack gap={1}>
          <Heading level={1}>Experiences</Heading>
          <Text size="sm" color="secondary">
            Work and Organization History
          </Text>
        </VStack>
        {!showForm && (
          <Button
            label="New Experience"
            variant="primary"
            size="sm"
            onClick={() => setShowForm(true)}
          />
        )}
      </HStack>

      {showForm && (
        <Section padding={6} dividers={["top", "bottom", "start", "end"]}>
          <ExperienceForm
            initialData={editingExperience || undefined}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
          />
        </Section>
      )}

      <Section padding={4} dividers={["top", "bottom", "start", "end"]}>
        {loading ? (
          <VStack gap={2}>
            <Skeleton width="100%" height={40} />
            <Skeleton width="100%" height={52} />
            <Skeleton width="100%" height={52} />
          </VStack>
        ) : error ? (
          <EmptyState
            title="Unable to load experiences"
            description={error}
            actions={<Button label="Retry" variant="primary" onClick={fetchData} />}
          />
        ) : (
          <Table
            data={data as unknown as ExperienceRow[]}
            columns={columns}
            idKey="id"
            hasHover
            dividers="rows"
            emptyState={
              <EmptyState
                isCompact
                title="No experiences yet"
                description="Add a work or organization entry to display on your portfolio."
                actions={
                  <Button
                    label="New Experience"
                    variant="primary"
                    size="sm"
                    onClick={() => setShowForm(true)}
                  />
                }
              />
            }
          />
        )}
      </Section>

      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete experience?"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.role} at ${deleteTarget.company}?`
            : ""
        }
        actionLabel="Delete"
        onAction={() => {
          if (deleteTarget) handleDelete(deleteTarget.id);
        }}
      />
    </VStack>
  );
}
