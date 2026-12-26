"use client";

import { useState, type FormEvent } from "react";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { useToast } from "@/components/ui/toast";

interface Category {
  id: string;
  name: string;
}

interface Props {
  categories: Category[];
  onMerge: (mergeFrom: string, mergeTo: string) => Promise<void>;
  onCancel: () => void;
}

export default function CategoryMergeForm({
  categories,
  onMerge,
  onCancel,
}: Props) {
  const { showSuccess, showError } = useToast();
  const [mergeFrom, setMergeFrom] = useState("");
  const [mergeTo, setMergeTo] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!mergeFrom || !mergeTo) {
      showError("Choose two categories to merge");
      return;
    }

    if (mergeFrom === mergeTo) {
      showError("Source and Target categories cannot be the same");
      return;
    }

    try {
      setIsSubmitting(true);
      await onMerge(mergeFrom, mergeTo);
      showSuccess("Categories merged");
      setMergeFrom("");
      setMergeTo("");
    } catch (error) {
      showError("Failed to merge categories");
      console.error("Merge error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const options = categories.map((cat) => ({
    value: cat.name,
    label: cat.name,
  }));

  return (
    <form onSubmit={handleSubmit}>
      <VStack gap={5}>
        <VStack gap={1}>
          <Heading level={3}>Merge Categories</Heading>
          <Text size="sm" color="secondary">
            Consolidate duplicate categories into a single group
          </Text>
        </VStack>

        <Grid columns={{ minWidth: 220 }} gap={4}>
          <Selector
            label="Source Category"
            placeholder="Select source category"
            width="100%"
            value={mergeFrom || undefined}
            onChange={(val) => setMergeFrom(val || "")}
            options={options}
          />
          <Selector
            label="Target Category"
            placeholder="Select target category"
            width="100%"
            value={mergeTo || undefined}
            onChange={(val) => setMergeTo(val || "")}
            options={options}
          />
        </Grid>

        <Divider />

        <HStack hAlign="end" gap={3}>
          <Button
            type="button"
            label="Cancel"
            variant="secondary"
            size="sm"
            onClick={onCancel}
          />
          <Button
            type="submit"
            label={isSubmitting ? "Merging..." : "Merge"}
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
            isDisabled={!mergeFrom || !mergeTo}
          />
        </HStack>
      </VStack>
    </form>
  );
}
