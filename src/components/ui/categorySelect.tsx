"use client";

import { useState, useEffect, useCallback, type KeyboardEvent } from "react";
import { PlusIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { collection, getDocs } from "firebase/firestore";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { db } from "@/lib/firebaseConfig";
import type { Link } from "@/app/types";

interface CategorySelectProps {
  label?: string;
  value?: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
}

export default function CategorySelect({
  label = "Category",
  value = "",
  onChange,
  error,
  placeholder = "Select or create category...",
  disabled = false,
}: CategorySelectProps) {
  const [categories, setCategories] = useState<string[]>([]);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const linksSnapshot = await getDocs(collection(db, "links"));
      const links: Link[] = linksSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Link[];

      const categorySet = new Set<string>();
      links.forEach((link) => {
        if (link.category && link.category.trim()) {
          categorySet.add(link.category.trim());
        }
      });

      setCategories(Array.from(categorySet).sort());
    } catch (err) {
      console.error("Error fetching categories:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleAddNewCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (
      !categories.some((cat) => cat.toLowerCase() === trimmed.toLowerCase())
    ) {
      setCategories((prev) => [...prev, trimmed].sort());
    }
    onChange(trimmed);
    setNewCategory("");
    setIsAddingNew(false);
  };

  const handleCancelAdd = () => {
    setNewCategory("");
    setIsAddingNew(false);
  };

  if (isAddingNew) {
    return (
      <VStack gap={2}>
        <HStack gap={2} vAlign="end">
          <TextInput
            label={label}
            placeholder="Enter new category name"
            value={newCategory}
            onChange={(val) => setNewCategory(val)}
            hasAutoFocus
            width="100%"
            status={error ? { type: "error", message: error } : undefined}
            onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddNewCategory();
              } else if (e.key === "Escape") {
                handleCancelAdd();
              }
            }}
          />
          <IconButton
            label="Add category"
            variant="primary"
            size="sm"
            isDisabled={!newCategory.trim()}
            icon={<Icon icon={PlusIcon} size="sm" />}
            onClick={handleAddNewCategory}
          />
          <IconButton
            label="Cancel adding category"
            variant="secondary"
            size="sm"
            icon={<Icon icon={XMarkIcon} size="sm" />}
            onClick={handleCancelAdd}
          />
        </HStack>
      </VStack>
    );
  }

  return (
    <Selector
      label={label}
      placeholder={loading ? "Loading categories..." : placeholder}
      width="100%"
      value={value || undefined}
      isLoading={loading}
      isDisabled={loading || disabled}
      status={error ? { type: "error", message: error } : undefined}
      onChange={(selected) => {
        if (selected === "__ADD_NEW__") {
          setIsAddingNew(true);
        } else {
          onChange(selected || "");
        }
      }}
      options={[
        ...categories.map((category) => ({
          value: category,
          label: category,
        })),
        { type: "divider" as const },
        { value: "__ADD_NEW__", label: "+ Add New Category" },
      ]}
    />
  );
}
