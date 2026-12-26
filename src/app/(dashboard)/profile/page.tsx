"use client";

import { useState, useEffect } from "react";
import { VStack } from "@astryxdesign/core/Stack";
import { Section } from "@astryxdesign/core/Section";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";
import ProfileForm from "@/components/features/profile/profileForm";
import { getProfile, updateProfile } from "@/lib/service";
import type { Profile } from "@/app/types";

export default function EditProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const profileData = await getProfile();
      setProfile(profileData);
    } catch (err) {
      console.error("Failed to fetch portal config:", err);
      setError("Failed to load profile settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSubmit = async (updatedProfile: Profile) => {
    await updateProfile(updatedProfile);
    setProfile(updatedProfile);
  };

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={1}>Portal Configuration</Heading>
        <Text size="sm" color="secondary">
          System-wide Settings & Preferences
        </Text>
      </VStack>

      <Section padding={6} dividers={["top", "bottom", "start", "end"]}>
        {loading ? (
          <VStack gap={3}>
            <Skeleton width="40%" height={24} />
            <Skeleton width="100%" height={40} />
            <Skeleton width="100%" height={40} />
            <Skeleton width="100%" height={96} />
          </VStack>
        ) : error || !profile ? (
          <EmptyState
            title="Unable to load configuration"
            description={error || "Profile document was not found."}
            actions={<Button label="Retry" variant="primary" onClick={fetchProfile} />}
          />
        ) : (
          <ProfileForm
            initialData={profile}
            onSubmit={handleSubmit}
            onCancel={() => window.history.back()}
          />
        )}
      </Section>
    </VStack>
  );
}
