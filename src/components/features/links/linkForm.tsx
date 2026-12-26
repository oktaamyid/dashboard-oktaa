"use client";

import { useState } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon, PencilIcon, TrashIcon } from "@heroicons/react/24/outline";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Section } from "@astryxdesign/core/Section";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Switch } from "@astryxdesign/core/Switch";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { List, ListItem } from "@astryxdesign/core/List";
import { Divider } from "@astryxdesign/core/Divider";
import type { Link } from "@/app/types";
import CategorySelect from "@/components/ui/categorySelect";
import { useToast } from "@/components/ui/toast";
import { linkSchema, type LinkFormData } from "@/lib/schemas";

interface LinkFormProps {
  initialData?: Link;
  onSubmit: (data: Omit<Link, "id">) => Promise<void>;
  onCancel: () => void;
}

export default function LinkForm({
  initialData,
  onSubmit,
  onCancel,
}: LinkFormProps) {
  const { showSuccess, showError } = useToast();
  const [newUrl, setNewUrl] = useState("");
  const [newUrlName, setNewUrlName] = useState("");
  const [editingUrlIndex, setEditingUrlIndex] = useState<number | null>(null);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LinkFormData>({
    resolver: zodResolver(linkSchema),
    defaultValues: {
      originalUrl: initialData?.originalUrl || "",
      shortUrl: initialData?.shortUrl || "",
      description: initialData?.description || "",
      isPinned: initialData?.isPinned || false,
      showToPortal: initialData?.showToPortal || false,
      category: initialData?.category || "",
      price: initialData?.price || 0,
      nameUrl: initialData?.nameUrl || "",
      useMultipleUrls: initialData?.useMultipleUrls || false,
      multipleUrls: initialData?.multipleUrls || [],
      showConfirmationPage: initialData?.showConfirmationPage || false,
      confirmationPageSettings: {
        customMessage:
          initialData?.confirmationPageSettings?.customMessage || "",
      },
    },
  });

  const { fields, append, update, remove } = useFieldArray({
    control,
    name: "multipleUrls",
  });

  const useMultipleUrls = watch("useMultipleUrls");
  const showToPortal = watch("showToPortal");
  const showConfirmationPage = watch("showConfirmationPage");

  const onAddOrUpdateUrl = () => {
    if (!newUrl) return;
    if (editingUrlIndex !== null) {
      update(editingUrlIndex, { url: newUrl, name: newUrlName });
      setEditingUrlIndex(null);
    } else {
      append({ url: newUrl, name: newUrlName });
    }
    setNewUrl("");
    setNewUrlName("");
  };

  const onEditUrl = (index: number) => {
    const item = fields[index];
    setNewUrl(item.url);
    setNewUrlName(item.name || "");
    setEditingUrlIndex(index);
  };

  const onFormSubmit = async (data: LinkFormData) => {
    try {
      const finalData: Omit<Link, "id"> = {
        ...data,
        originalUrl:
          data.useMultipleUrls &&
          data.multipleUrls &&
          data.multipleUrls.length > 0
            ? data.multipleUrls[0].url
            : data.originalUrl || "",
        category: data.category || "",
        nameUrl: data.nameUrl || "",
        description: data.description || "",
        price: data.price || 0,
        confirmationPageSettings: data.confirmationPageSettings || {
          customMessage: "",
        },
      };

      await onSubmit(finalData);
      showSuccess(initialData ? "Link updated" : "Link created");
    } catch (error) {
      console.error(error);
      showError("Failed to save link");
    }
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)}>
      <VStack gap={5}>
        <VStack gap={1}>
          <Heading level={3}>
            {initialData ? "Edit Link" : "New Short Link"}
          </Heading>
          <Text size="sm" color="secondary">
            Manage redirection rules and portal visibility
          </Text>
        </VStack>

        <Grid columns={{ minWidth: 260 }} gap={4}>
          <Controller
            control={control}
            name="shortUrl"
            render={({ field }) => (
              <TextInput
                label="Short Slug"
                placeholder="e.g. my-link"
                value={field.value}
                onChange={(val) => field.onChange(val)}
                isRequired
                width="100%"
                status={
                  errors.shortUrl
                    ? { type: "error", message: errors.shortUrl.message }
                    : undefined
                }
              />
            )}
          />

          <Controller
            control={control}
            name="originalUrl"
            render={({ field }) => (
              <TextInput
                label="Destination URL"
                type="url"
                placeholder={
                  useMultipleUrls
                    ? "Disabled (Using Multi-Link Rotation)"
                    : "https://..."
                }
                value={field.value || ""}
                onChange={(val) => field.onChange(val)}
                isDisabled={useMultipleUrls}
                width="100%"
                status={
                  errors.originalUrl
                    ? { type: "error", message: errors.originalUrl.message }
                    : undefined
                }
              />
            )}
          />
        </Grid>

        <HStack gap={5} wrap="wrap">
          <Controller
            control={control}
            name="showToPortal"
            render={({ field }) => (
              <Switch
                label="Display on Portal"
                value={field.value}
                onChange={(checked) => field.onChange(checked)}
              />
            )}
          />

          <Controller
            control={control}
            name="useMultipleUrls"
            render={({ field }) => (
              <Switch
                label="Multi-Link Rotation"
                value={field.value}
                onChange={(checked) => {
                  field.onChange(checked);
                  if (checked) setValue("showToPortal", true);
                }}
              />
            )}
          />

          <Controller
            control={control}
            name="isPinned"
            render={({ field }) => (
              <Switch
                label="Pin to Top"
                value={field.value}
                onChange={(checked) => field.onChange(checked)}
              />
            )}
          />
        </HStack>

        {showToPortal && (
          <VStack gap={4}>
            <Divider />
            <Heading level={4}>Portal Details</Heading>

            <Grid columns={{ minWidth: 260 }} gap={4}>
              <Controller
                control={control}
                name="nameUrl"
                render={({ field }) => (
                  <TextInput
                    label="Display Name"
                    placeholder="Link Name"
                    value={field.value || ""}
                    onChange={(val) => field.onChange(val)}
                    width="100%"
                  />
                )}
              />

              <CategorySelect
                label="Category"
                value={watch("category") || ""}
                onChange={(val) => setValue("category", val)}
              />
            </Grid>

            <Grid columns={{ minWidth: 220 }} gap={4}>
              <Controller
                control={control}
                name="description"
                render={({ field }) => (
                  <TextInput
                    label="Brief Description"
                    placeholder="Optional description..."
                    value={field.value || ""}
                    onChange={(val) => field.onChange(val)}
                    isOptional
                    width="100%"
                  />
                )}
              />

              <Controller
                control={control}
                name="price"
                render={({ field }) => (
                  <NumberInput
                    label="Price Value"
                    value={field.value ?? 0}
                    onChange={(val) => field.onChange(val)}
                    step={0.01}
                    min={0}
                    width="100%"
                  />
                )}
              />
            </Grid>

            {useMultipleUrls && (
              <Section padding={4} variant="muted">
                <VStack gap={4}>
                  <Text size="xsm" color="secondary" weight="semibold">
                    Rotation URLs
                  </Text>

                  <HStack gap={3} vAlign="end" wrap="wrap">
                    <TextInput
                      label="Target URL"
                      type="url"
                      placeholder="https://..."
                      value={newUrl}
                      onChange={(val) => setNewUrl(val)}
                      width={260}
                    />
                    <TextInput
                      label="Label (Optional)"
                      placeholder="Label"
                      value={newUrlName}
                      onChange={(val) => setNewUrlName(val)}
                      width={200}
                    />
                    <Button
                      type="button"
                      label={editingUrlIndex !== null ? "Update URL" : "Add URL"}
                      variant="primary"
                      size="sm"
                      isDisabled={!newUrl}
                      icon={
                        <Icon
                          icon={
                            editingUrlIndex !== null ? PencilIcon : PlusIcon
                          }
                          size="sm"
                        />
                      }
                      onClick={onAddOrUpdateUrl}
                    />
                  </HStack>

                  {errors.multipleUrls && (
                    <Text size="xsm" color="accent">
                      {errors.multipleUrls.message}
                    </Text>
                  )}

                  {fields.length > 0 && (
                    <List hasDividers density="compact">
                      {fields.map((field, index) => (
                        <ListItem
                          key={field.id}
                          label={field.name || "Untitled Link"}
                          description={field.url}
                          endContent={
                            <HStack gap={1}>
                              <IconButton
                                label="Edit URL"
                                variant="ghost"
                                size="sm"
                                icon={<Icon icon={PencilIcon} size="sm" />}
                                onClick={() => onEditUrl(index)}
                              />
                              <IconButton
                                label="Remove URL"
                                variant="destructive"
                                size="sm"
                                icon={<Icon icon={TrashIcon} size="sm" />}
                                onClick={() => remove(index)}
                              />
                            </HStack>
                          }
                        />
                      ))}
                    </List>
                  )}
                </VStack>
              </Section>
            )}
          </VStack>
        )}

        <Divider />

        <VStack gap={3}>
          <Controller
            control={control}
            name="showConfirmationPage"
            render={({ field }) => (
              <Switch
                label="Enable Interstitial Confirmation Page"
                value={field.value}
                onChange={(checked) => field.onChange(checked)}
              />
            )}
          />

          {showConfirmationPage && (
            <Controller
              control={control}
              name="confirmationPageSettings.customMessage"
              render={({ field }) => (
                <TextInput
                  label="Custom Interstitial Message"
                  placeholder="e.g. You are leaving oktaa.my.id..."
                  value={field.value || ""}
                  onChange={(val) => field.onChange(val)}
                  width="100%"
                />
              )}
            />
          )}
        </VStack>

        <Divider />

        <HStack hAlign="end" gap={3}>
          <Button
            type="button"
            label="Cancel"
            variant="secondary"
            size="sm"
            isDisabled={isSubmitting}
            onClick={onCancel}
          />
          <Button
            type="submit"
            label={
              isSubmitting
                ? "Saving..."
                : initialData
                ? "Save Changes"
                : "Create Link"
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
