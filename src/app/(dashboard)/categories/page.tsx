"use client";

import { useState, useEffect } from "react";
import { collection, getDocs, updateDoc } from "firebase/firestore";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Section } from "@astryxdesign/core/Section";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { db } from "@/lib/firebaseConfig";
import type { Link } from "@/app/types";
import { getProfile, updateProfile } from "@/lib/service";
import CategoryTable from "@/components/features/categories/categoryTable";
import CategoryMergeForm from "@/components/features/categories/categoryMergeForm";

interface Category {
  id: string;
  name: string;
  count: number;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormVisible, setFormVisible] = useState(false);
  const [sortSettings, setSortSettings] = useState<{
    [categoryId: string]: {
      type?: "field" | "manual";
      field?: string;
      direction?: "asc" | "desc";
      order?: string[];
    };
  }>({});

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const [linksResult, profileResult] = await Promise.allSettled([
          getDocs(collection(db, "links")),
          getProfile(),
        ]);

        const links: Link[] =
          linksResult.status === "fulfilled"
            ? (linksResult.value.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
              })) as Link[])
            : [];

        const profile =
          profileResult.status === "fulfilled" ? profileResult.value : null;

        const categoryMap = new Map<string, number>();
        links.forEach((link) => {
          if (link.category) {
            const categoryKey = link.category.toLowerCase();
            categoryMap.set(categoryKey, (categoryMap.get(categoryKey) || 0) + 1);
          }
        });

        const dynamicCategories: Category[] = Array.from(
          categoryMap.entries()
        ).map(([name, count]) => ({
          id: name.replace(/\s+/g, "-"),
          name,
          count,
        }));

        setCategories(dynamicCategories);

        if (profile?.categorySortSettings) {
          setSortSettings(profile.categorySortSettings);
        }
      } catch (error) {
        console.error("Error fetching categories:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCategories();
  }, []);

  const handleSaveSort = async (
    categoryId: string,
    field: string,
    direction: "asc" | "desc"
  ) => {
    const newSortSettings = {
      ...sortSettings,
      [categoryId]: { type: "field" as const, field, direction },
    };
    await updateProfile({ categorySortSettings: newSortSettings });
    setSortSettings(newSortSettings);
  };

  const handleMergeCategories = async (mergeFrom: string, mergeTo: string) => {
    const querySnapshot = await getDocs(collection(db, "links"));
    const batchUpdates = querySnapshot.docs
      .filter(
        (doc) => doc.data().category?.toLowerCase() === mergeFrom.toLowerCase()
      )
      .map((doc) => updateDoc(doc.ref, { category: mergeTo }));

    await Promise.all(batchUpdates);

    setCategories((prev) =>
      prev
        .map((cat) =>
          cat.name.toLowerCase() === mergeFrom.toLowerCase() ? null : cat
        )
        .filter((cat): cat is Category => cat !== null)
        .map((cat) =>
          cat.name.toLowerCase() === mergeTo.toLowerCase()
            ? {
                ...cat,
                count:
                  cat.count +
                  (categories.find(
                    (c) => c.name.toLowerCase() === mergeFrom.toLowerCase()
                  )?.count || 0),
              }
            : cat
        )
    );

    const oldKey = mergeFrom.toLowerCase().replace(/\s+/g, "-");
    if (sortSettings[oldKey]) {
      const newSortSettings = { ...sortSettings };
      newSortSettings[mergeTo.toLowerCase().replace(/\s+/g, "-")] =
        newSortSettings[oldKey];
      delete newSortSettings[oldKey];
      await updateProfile({ categorySortSettings: newSortSettings });
      setSortSettings(newSortSettings);
    }
    setFormVisible(false);
  };

  return (
    <VStack gap={6}>
      <HStack hAlign="between" vAlign="end" gap={4} wrap="wrap">
        <VStack gap={1}>
          <Heading level={1}>Categories</Heading>
          <Text size="sm" color="secondary">
            Organize Portal Link Groups
          </Text>
        </VStack>
        {!isFormVisible && (
          <Button
            label="Merge Category"
            variant="primary"
            size="sm"
            onClick={() => setFormVisible(true)}
          />
        )}
      </HStack>

      {isFormVisible && (
        <Section padding={6} dividers={["top", "bottom", "start", "end"]}>
          <CategoryMergeForm
            categories={categories}
            onMerge={handleMergeCategories}
            onCancel={() => setFormVisible(false)}
          />
        </Section>
      )}

      <Section padding={4} dividers={["top", "bottom", "start", "end"]}>
        <CategoryTable
          categories={categories}
          sortSettings={sortSettings}
          onSortChange={handleSaveSort}
          setSortSettings={setSortSettings}
          isLoading={loading}
        />
      </Section>
    </VStack>
  );
}
