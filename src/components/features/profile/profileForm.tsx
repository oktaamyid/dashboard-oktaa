"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import type { Profile } from "@/app/types";
import ImageUploader from "@/components/ui/imageUpload";
import { useToast } from "@/components/ui/toast";
import { uploadImage, deleteImage } from "@/lib/service";
import { profileSchema, type ProfileFormData } from "@/lib/schemas";

interface ProfileFormProps {
  initialData?: Profile;
  onSubmit: (data: Profile) => Promise<void>;
  onCancel: () => void;
}

export default function ProfileForm({
  initialData,
  onSubmit,
  onCancel,
}: ProfileFormProps) {
  const { showSuccess, showError } = useToast();

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: initialData?.name || "",
      username: initialData?.username || "",
      email: initialData?.socialMedia?.mail || "",
      bio: initialData?.bio || "",
      avatarUrl: initialData?.profilePicture || "",
      website: initialData?.website || "",
      instagram: initialData?.socialMedia?.instagram || "",
      linkedin: initialData?.socialMedia?.linkedin || "",
      spotify: initialData?.socialMedia?.spotify || "",
      github: initialData?.socialMedia?.github || "",
      tiktok: initialData?.socialMedia?.tiktok || "",
    },
  });

  const avatarUrl = watch("avatarUrl");

  const onFormSubmit = async (data: ProfileFormData) => {
    try {
      const profileData: Profile = {
        ...initialData,
        id: initialData?.id || "",
        name: data.fullName,
        username: data.username,
        bio: data.bio,
        profilePicture: data.avatarUrl,
        website: data.website,
        socialMedia: {
          ...initialData?.socialMedia,
          mail: data.email,
          instagram: data.instagram,
          linkedin: data.linkedin,
          spotify: data.spotify,
          github: data.github,
          tiktok: data.tiktok,
        },
      };

      await onSubmit(profileData);
      showSuccess("Profile updated");
    } catch (error) {
      console.error(error);
      showError("Failed to save profile");
    }
  };

  const handleImageUpload = async (file: File) => {
    try {
      const { url } = await uploadImage(file);
      setValue("avatarUrl", url, { shouldValidate: true });
      showSuccess("Avatar uploaded");
    } catch {
      showError("Failed to upload avatar");
    }
  };

  const handleImageRemove = async () => {
    const currentUrl = avatarUrl;
    if (currentUrl) {
      setValue("avatarUrl", "", { shouldValidate: true });
      try {
        await deleteImage(currentUrl);
        showSuccess("Avatar removed");
      } catch (error) {
        console.error(error);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)}>
      <VStack gap={6}>
        <VStack gap={1}>
          <Heading level={3}>Edit Configuration</Heading>
          <Text size="sm" color="secondary">
            Update your personal profile information
          </Text>
        </VStack>

        <Grid columns={{ minWidth: 280 }} gap={6}>
          <ImageUploader
            previewImage={avatarUrl || null}
            onFileChange={handleImageUpload}
            onRemoveImage={handleImageRemove}
          />

          <VStack gap={4}>
            <Grid columns={{ minWidth: 220 }} gap={4}>
              <Controller
                control={control}
                name="fullName"
                render={({ field }) => (
                  <TextInput
                    label="Full Name"
                    placeholder="Enter full name"
                    value={field.value}
                    onChange={(val) => field.onChange(val)}
                    isRequired
                    width="100%"
                    status={
                      errors.fullName
                        ? { type: "error", message: errors.fullName.message }
                        : undefined
                    }
                  />
                )}
              />

              <Controller
                control={control}
                name="username"
                render={({ field }) => (
                  <TextInput
                    label="Username"
                    placeholder="Enter username"
                    value={field.value}
                    onChange={(val) => field.onChange(val)}
                    isRequired
                    width="100%"
                    status={
                      errors.username
                        ? { type: "error", message: errors.username.message }
                        : undefined
                    }
                  />
                )}
              />
            </Grid>

            <Grid columns={{ minWidth: 220 }} gap={4}>
              <Controller
                control={control}
                name="email"
                render={({ field }) => (
                  <TextInput
                    label="Email Address"
                    type="email"
                    placeholder="name@example.com"
                    value={field.value}
                    onChange={(val) => field.onChange(val)}
                    isRequired
                    width="100%"
                    status={
                      errors.email
                        ? { type: "error", message: errors.email.message }
                        : undefined
                    }
                  />
                )}
              />

              <Controller
                control={control}
                name="website"
                render={({ field }) => (
                  <TextInput
                    label="Website"
                    type="url"
                    placeholder="https://yourwebsite.com"
                    value={field.value || ""}
                    onChange={(val) => field.onChange(val)}
                    isOptional
                    width="100%"
                    status={
                      errors.website
                        ? { type: "error", message: errors.website.message }
                        : undefined
                    }
                  />
                )}
              />
            </Grid>

            <Controller
              control={control}
              name="bio"
              render={({ field }) => (
                <TextArea
                  label="Bio"
                  placeholder="Tell us about yourself..."
                  value={field.value || ""}
                  onChange={(val) => field.onChange(val)}
                  isOptional
                  rows={4}
                  width="100%"
                  status={
                    errors.bio
                      ? { type: "error", message: errors.bio.message }
                      : undefined
                  }
                />
              )}
            />
          </VStack>
        </Grid>

        <Divider />

        <VStack gap={4}>
          <Heading level={4}>Social Media</Heading>
          <Grid columns={{ minWidth: 220 }} gap={4}>
            <Controller
              control={control}
              name="instagram"
              render={({ field }) => (
                <TextInput
                  label="Instagram"
                  placeholder="@username"
                  value={field.value || ""}
                  onChange={(val) => field.onChange(val)}
                  isOptional
                  width="100%"
                />
              )}
            />
            <Controller
              control={control}
              name="linkedin"
              render={({ field }) => (
                <TextInput
                  label="LinkedIn"
                  placeholder="LinkedIn Profile URL"
                  value={field.value || ""}
                  onChange={(val) => field.onChange(val)}
                  isOptional
                  width="100%"
                />
              )}
            />
            <Controller
              control={control}
              name="spotify"
              render={({ field }) => (
                <TextInput
                  label="Spotify"
                  placeholder="Spotify Profile URL"
                  value={field.value || ""}
                  onChange={(val) => field.onChange(val)}
                  isOptional
                  width="100%"
                />
              )}
            />
            <Controller
              control={control}
              name="github"
              render={({ field }) => (
                <TextInput
                  label="GitHub"
                  placeholder="GitHub Profile URL"
                  value={field.value || ""}
                  onChange={(val) => field.onChange(val)}
                  isOptional
                  width="100%"
                />
              )}
            />
            <Controller
              control={control}
              name="tiktok"
              render={({ field }) => (
                <TextInput
                  label="TikTok"
                  placeholder="@username"
                  value={field.value || ""}
                  onChange={(val) => field.onChange(val)}
                  isOptional
                  width="100%"
                />
              )}
            />
          </Grid>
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
            label={isSubmitting ? "Saving..." : "Save Profile"}
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
          />
        </HStack>
      </VStack>
    </form>
  );
}
