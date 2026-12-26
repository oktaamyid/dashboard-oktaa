"use client";

import { useState, type KeyboardEvent } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Divider } from "@astryxdesign/core/Divider";
import type { Experience } from "@/app/types";
import { useToast } from "@/components/ui/toast";
import { experienceSchema, type ExperienceFormData } from "@/lib/schemas";

interface ExperienceFormProps {
  initialData?: Experience;
  onSubmit: (data: Omit<Experience, "id">) => Promise<void>;
  onCancel?: () => void;
}

export default function ExperienceForm({
  initialData,
  onSubmit,
  onCancel,
}: ExperienceFormProps) {
  const { showSuccess, showError } = useToast();
  const [techInput, setTechInput] = useState("");

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ExperienceFormData>({
    resolver: zodResolver(experienceSchema),
    defaultValues: {
      company: initialData?.company || "",
      role: initialData?.role || "",
      year: initialData?.year || "",
      description: initialData?.description || "",
      description_id: initialData?.description_id || "",
      logo: initialData?.logo || "",
      link: initialData?.link || "",
      techStack: initialData?.techStack || [],
    },
  });

  const techStack = watch("techStack") || [];

  const addTechStack = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const newTech = techInput.trim();
      if (newTech && !techStack.includes(newTech)) {
        setValue("techStack", [...techStack, newTech], { shouldValidate: true });
        setTechInput("");
      }
    }
  };

  const removeTechStack = (tech: string) => {
    setValue(
      "techStack",
      techStack.filter((t) => t !== tech),
      { shouldValidate: true }
    );
  };

  const onFormSubmit = async (data: ExperienceFormData) => {
    try {
      await onSubmit({
        ...data,
        logo: data.logo || "",
        link: data.link || "",
        techStack: data.techStack || [],
      });
      showSuccess("Experience saved");
    } catch (error) {
      console.error(error);
      showError("Failed to save experience");
    }
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)}>
      <VStack gap={5}>
        <VStack gap={1}>
          <Heading level={3}>
            {initialData ? "Edit Experience" : "Add Experience"}
          </Heading>
          <Text size="sm" color="secondary">
            {initialData
              ? "Update work or organization details"
              : "Add a new role to your portfolio"}
          </Text>
        </VStack>

        <Grid columns={{ minWidth: 280 }} gap={5}>
          <VStack gap={4}>
            <Controller
              control={control}
              name="company"
              render={({ field }) => (
                <TextInput
                  label="Company"
                  placeholder="e.g. Cretivox"
                  value={field.value}
                  onChange={(val) => field.onChange(val)}
                  isRequired
                  width="100%"
                  status={
                    errors.company
                      ? { type: "error", message: errors.company.message }
                      : undefined
                  }
                />
              )}
            />

            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <TextInput
                  label="Role"
                  placeholder="e.g. Frontend Developer Intern"
                  value={field.value}
                  onChange={(val) => field.onChange(val)}
                  isRequired
                  width="100%"
                  status={
                    errors.role
                      ? { type: "error", message: errors.role.message }
                      : undefined
                  }
                />
              )}
            />

            <Controller
              control={control}
              name="year"
              render={({ field }) => (
                <TextInput
                  label="Year"
                  placeholder="e.g. 2025 - Present"
                  value={field.value}
                  onChange={(val) => field.onChange(val)}
                  isRequired
                  width="100%"
                  status={
                    errors.year
                      ? { type: "error", message: errors.year.message }
                      : undefined
                  }
                />
              )}
            />

            <Controller
              control={control}
              name="link"
              render={({ field }) => (
                <TextInput
                  label="Company URL"
                  type="url"
                  placeholder="https://..."
                  value={field.value || ""}
                  onChange={(val) => field.onChange(val)}
                  isOptional
                  width="100%"
                  status={
                    errors.link
                      ? { type: "error", message: errors.link.message }
                      : undefined
                  }
                />
              )}
            />
          </VStack>

          <VStack gap={4}>
            <Controller
              control={control}
              name="description"
              render={({ field }) => (
                <TextArea
                  label="Description (EN)"
                  placeholder="Describe your responsibilities and impact..."
                  value={field.value}
                  onChange={(val) => field.onChange(val)}
                  isRequired
                  rows={3}
                  width="100%"
                  status={
                    errors.description
                      ? { type: "error", message: errors.description.message }
                      : undefined
                  }
                />
              )}
            />

            <Controller
              control={control}
              name="description_id"
              render={({ field }) => (
                <TextArea
                  label="Description (ID)"
                  placeholder="Deskripsikan tanggung jawab dan dampak anda..."
                  value={field.value || ""}
                  onChange={(val) => field.onChange(val)}
                  isOptional
                  rows={3}
                  width="100%"
                  status={
                    errors.description_id
                      ? { type: "error", message: errors.description_id.message }
                      : undefined
                  }
                />
              )}
            />

            <VStack gap={2}>
              <TextInput
                label="Tech Stack (Press Enter)"
                placeholder="Type and press Enter..."
                value={techInput}
                onChange={(val) => setTechInput(val)}
                onKeyDown={addTechStack}
                width="100%"
                status={
                  errors.techStack
                    ? { type: "error", message: errors.techStack.message }
                    : undefined
                }
              />
              {techStack.length > 0 && (
                <HStack gap={1} wrap="wrap">
                  {techStack.map((tech) => (
                    <Button
                      key={tech}
                      type="button"
                      label={tech}
                      variant="secondary"
                      size="sm"
                      endContent={<Icon icon={XMarkIcon} size="xsm" />}
                      onClick={() => removeTechStack(tech)}
                    />
                  ))}
                </HStack>
              )}
            </VStack>
          </VStack>
        </Grid>

        <Divider />

        <HStack hAlign="end" gap={3}>
          {onCancel && (
            <Button
              type="button"
              label="Cancel"
              variant="secondary"
              size="sm"
              onClick={onCancel}
            />
          )}
          <Button
            type="submit"
            label={
              isSubmitting
                ? "Saving..."
                : initialData
                ? "Update Experience"
                : "Save Experience"
            }
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
          />
        </HStack>
      </VStack>
    </form>
  );
}
