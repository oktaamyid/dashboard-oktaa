"use client";

import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Divider } from "@astryxdesign/core/Divider";
import { useToast } from "@/components/ui/toast";
import { apiEndpointSchema, type ApiEndpointFormData } from "@/lib/schemas";
import type { ApiEndpoint } from "@/app/types";

interface ApiBuilderFormProps {
  initialData?: ApiEndpoint;
  onSubmit: (data: ApiEndpoint, isEdit: boolean) => Promise<void>;
  onCancel: () => void;
}

export default function ApiBuilderForm({
  initialData,
  onSubmit,
  onCancel,
}: ApiBuilderFormProps) {
  const { showError } = useToast();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ApiEndpointFormData>({
    resolver: zodResolver(apiEndpointSchema),
    defaultValues: {
      name: initialData?.name || "",
      slug: initialData?.slug || "",
      method: (initialData?.method as "GET" | "POST") || "GET",
      fields:
        initialData?.fields?.map((f) => ({
          fieldName: f.fieldName,
          type: f.type as "text" | "number" | "boolean" | "date",
          required: f.required,
          defaultValue:
            f.defaultValue === null || f.defaultValue === undefined
              ? undefined
              : f.defaultValue,
        })) || [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "fields",
  });

  const onFormSubmit = async (data: ApiEndpointFormData) => {
    try {
      const apiData: ApiEndpoint = {
        id: initialData?.id || "",
        slug: data.slug,
        method: data.method,
        name: data.name,
        fields: data.fields.map((f) => ({
          fieldName: f.fieldName,
          type: f.type,
          required: f.required,
          defaultValue: f.defaultValue ?? null,
        })),
      };

      await onSubmit(apiData, Boolean(initialData));
    } catch (error) {
      console.error(error);
      showError("Failed to save endpoint");
    }
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)}>
      <VStack gap={5}>
        <VStack gap={1}>
          <Heading level={3}>
            {initialData ? "Edit Endpoint" : "Create Endpoint"}
          </Heading>
          <Text size="sm" color="secondary">
            Define your dynamic REST API schema
          </Text>
        </VStack>

        <Grid columns={{ minWidth: 240 }} gap={4}>
          <Controller
            control={control}
            name="method"
            render={({ field }) => (
              <Selector
                label="HTTP Method"
                width="100%"
                value={field.value}
                onChange={(val) => {
                  if (val) field.onChange(val);
                }}
                options={[
                  { value: "GET", label: "GET (Fetch Data)" },
                  { value: "POST", label: "POST (Submit Data)" },
                ]}
                status={
                  errors.method
                    ? { type: "error", message: errors.method.message }
                    : undefined
                }
              />
            )}
          />

          <Controller
            control={control}
            name="slug"
            render={({ field }) => (
              <TextInput
                label="Endpoint Slug"
                placeholder="e.g. users"
                value={field.value}
                onChange={(val) => field.onChange(val)}
                isRequired
                width="100%"
                status={
                  errors.slug
                    ? { type: "error", message: errors.slug.message }
                    : undefined
                }
              />
            )}
          />
        </Grid>

        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <TextInput
              label="Description / Name"
              placeholder="e.g. Get All Active Users"
              value={field.value}
              onChange={(val) => field.onChange(val)}
              isRequired
              width="100%"
              status={
                errors.name
                  ? { type: "error", message: errors.name.message }
                  : undefined
              }
            />
          )}
        />

        <Divider />

        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center">
            <Heading level={4}>Schema Fields</Heading>
            <Button
              type="button"
              label="Add Field"
              variant="secondary"
              size="sm"
              icon={<Icon icon={PlusIcon} size="sm" />}
              onClick={() =>
                append({ fieldName: "", type: "text", required: false })
              }
            />
          </HStack>

          {fields.length === 0 ? (
            <EmptyState
              isCompact
              title="No fields defined"
              description="This endpoint will return or accept raw payloads until fields are added."
            />
          ) : (
            <VStack gap={3}>
              {fields.map((field, index) => (
                <Card key={field.id} padding={4}>
                  <HStack gap={3} vAlign="end" wrap="wrap">
                    <Controller
                      control={control}
                      name={`fields.${index}.fieldName`}
                      render={({ field: f }) => (
                        <TextInput
                          label="Field Name"
                          placeholder="key_name"
                          value={f.value}
                          onChange={(val) => f.onChange(val)}
                          width={220}
                          status={
                            errors.fields?.[index]?.fieldName
                              ? {
                                  type: "error",
                                  message:
                                    errors.fields[index]?.fieldName?.message,
                                }
                              : undefined
                          }
                        />
                      )}
                    />

                    <Controller
                      control={control}
                      name={`fields.${index}.type`}
                      render={({ field: f }) => (
                        <Selector
                          label="Data Type"
                          width={170}
                          value={f.value}
                          onChange={(val) => {
                            if (val) f.onChange(val);
                          }}
                          options={[
                            { value: "text", label: "Text String" },
                            { value: "number", label: "Number" },
                            { value: "boolean", label: "Boolean" },
                            { value: "date", label: "Date/Time" },
                          ]}
                        />
                      )}
                    />

                    <Controller
                      control={control}
                      name={`fields.${index}.required`}
                      render={({ field: f }) => (
                        <CheckboxInput
                          label="Required"
                          value={f.value}
                          onChange={(checked) => f.onChange(checked)}
                        />
                      )}
                    />

                    <IconButton
                      label="Remove field"
                      variant="destructive"
                      size="sm"
                      icon={<Icon icon={TrashIcon} size="sm" />}
                      onClick={() => remove(index)}
                    />
                  </HStack>
                </Card>
              ))}
            </VStack>
          )}
        </VStack>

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
            label={
              isSubmitting
                ? "Saving..."
                : initialData
                ? "Update Endpoint"
                : "Create Endpoint"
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
