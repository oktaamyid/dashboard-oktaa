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
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Divider } from "@astryxdesign/core/Divider";
import type { Project } from "@/app/types";
import ImageUploader from "@/components/ui/imageUpload";
import { useToast } from "@/components/ui/toast";
import { uploadImage, deleteImage } from "@/lib/service";
import { projectSchema, type ProjectFormData } from "@/lib/schemas";

interface ProjectFormProps {
  initialData?: Project;
  onSubmit: (data: Omit<Project, "id">) => Promise<void>;
  onCancel?: () => void;
}

export default function ProjectForm({
  initialData,
  onSubmit,
  onCancel,
}: ProjectFormProps) {
  const { showSuccess, showError } = useToast();
  const [uploadProgress, setUploadProgress] = useState(0);
  const [techInput, setTechInput] = useState("");

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormData>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      title: initialData?.title || "",
      type: initialData?.type || "Website",
      year: initialData?.year || new Date().getFullYear().toString(),
      image: initialData?.image || "",
      description: initialData?.description || "",
      description_id: initialData?.description_id || "",
      link: initialData?.link || "",
      technology: initialData?.technology || [],
    },
  });

  const technology = watch("technology") || [];
  const image = watch("image");

  const handleFileChange = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      showError("Please upload an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showError("File size is too large (maximum 5MB)");
      return;
    }

    const interval = setInterval(() => {
      setUploadProgress((prev) => (prev >= 95 ? 95 : prev + 5));
    }, 100);

    try {
      const { url } = await uploadImage(file);
      setValue("image", url, { shouldDirty: true });
      showSuccess("Image uploaded");
    } catch (error) {
      console.error(error);
      showError("Failed to upload image");
    } finally {
      clearInterval(interval);
      setUploadProgress(0);
    }
  };

  const handleRemoveImage = async () => {
    if (image && image !== initialData?.image) {
      try {
        await deleteImage(image);
      } catch (err) {
        console.error("Failed to delete temp image", err);
      }
    }
    setValue("image", "");
  };

  const addTechnology = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const newTech = techInput.trim();
      if (newTech && !technology.includes(newTech)) {
        setValue("technology", [...technology, newTech], {
          shouldValidate: true,
        });
        setTechInput("");
      }
    }
  };

  const removeTechnology = (tech: string) => {
    setValue(
      "technology",
      technology.filter((t) => t !== tech),
      { shouldValidate: true }
    );
  };

  const onFormSubmit = async (data: ProjectFormData) => {
    try {
      await onSubmit({
        ...data,
        image: data.image || "",
        link: data.link || "",
        description_id: data.description_id || "",
      });
      showSuccess("Project saved");
    } catch (error) {
      console.error(error);
      showError("Failed to save project");
    }
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)}>
      <VStack gap={5}>
        <VStack gap={1}>
          <Heading level={3}>
            {initialData ? "Edit Project" : "New Project"}
          </Heading>
          <Text size="sm" color="secondary">
            {initialData
              ? "Update existing project details"
              : "Add a new project to your portfolio"}
          </Text>
        </VStack>

        <Grid columns={{ minWidth: 280 }} gap={5}>
          <VStack gap={4}>
            <Controller
              control={control}
              name="title"
              render={({ field }) => (
                <TextInput
                  label="Project Title"
                  placeholder="e.g. Portfolio Dashboard"
                  value={field.value}
                  onChange={(val) => field.onChange(val)}
                  isRequired
                  width="100%"
                  status={
                    errors.title
                      ? { type: "error", message: errors.title.message }
                      : undefined
                  }
                />
              )}
            />

            <Grid columns={2} gap={3}>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Selector
                    label="Type"
                    width="100%"
                    value={field.value}
                    onChange={(val) => {
                      if (val) field.onChange(val);
                    }}
                    options={[
                      { value: "Website", label: "Website" },
                      { value: "Mobile", label: "Mobile" },
                      { value: "Other", label: "Other" },
                    ]}
                    status={
                      errors.type
                        ? { type: "error", message: errors.type.message }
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
                    placeholder="e.g. 2025"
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
            </Grid>

            <Controller
              control={control}
              name="link"
              render={({ field }) => (
                <TextInput
                  label="Project URL"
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

            <VStack gap={2}>
              <TextInput
                label="Tech Stack (Press Enter)"
                placeholder="Type and press Enter..."
                value={techInput}
                onChange={(val) => setTechInput(val)}
                onKeyDown={addTechnology}
                width="100%"
                status={
                  errors.technology
                    ? { type: "error", message: errors.technology.message }
                    : undefined
                }
              />
              {technology.length > 0 && (
                <HStack gap={1} wrap="wrap">
                  {technology.map((tech) => (
                    <Button
                      key={tech}
                      type="button"
                      label={tech}
                      variant="secondary"
                      size="sm"
                      endContent={<Icon icon={XMarkIcon} size="xsm" />}
                      onClick={() => removeTechnology(tech)}
                    />
                  ))}
                </HStack>
              )}
            </VStack>
          </VStack>

          <VStack gap={2}>
            <ImageUploader
              previewImage={image || null}
              onFileChange={handleFileChange}
              onRemoveImage={handleRemoveImage}
            />
            {uploadProgress > 0 && (
              <Text size="xsm" color="secondary">
                Uploading... {uploadProgress}%
              </Text>
            )}
          </VStack>
        </Grid>

        <Grid columns={{ minWidth: 260 }} gap={4}>
          <Controller
            control={control}
            name="description"
            render={({ field }) => (
              <TextArea
                label="Description (EN)"
                placeholder="Short description in English..."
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
                placeholder="Deskripsi singkat dalam Bahasa Indonesia..."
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
                ? "Update Project"
                : "Save Project"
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
