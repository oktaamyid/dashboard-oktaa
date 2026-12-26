"use client";

import { useState, useEffect } from "react";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import ProjectForm from "@/components/features/project/projectForm";
import ProjectTable from "@/components/features/project/projectTable";
import type { Project } from "@/app/types";
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
} from "@/lib/service";
import { useToast } from "@/components/ui/toast";
import DownloadPortfolioButton from "@/components/pdf/DownloadPortfolioButton";

export default function ProjectsPage() {
  const { showSuccess, showError } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [showForm, setShowForm] = useState(false);

  const fetchProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const fetchedProjects = await getProjects();
      setProjects(fetchedProjects);
    } catch (err) {
      console.error("Error fetching projects:", err);
      setError("Failed to load projects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleSubmit = async (data: Omit<Project, "id">) => {
    if (editingProject) {
      await updateProject(editingProject.id, data);
      setProjects(
        projects.map((p) => (p.id === editingProject.id ? { ...p, ...data } : p))
      );
      setEditingProject(null);
      setShowForm(false);
    } else {
      const newProjectId = await createProject(data);
      setProjects([...projects, { id: newProjectId, ...data }]);
      setShowForm(false);
    }
  };

  const handleEdit = (project: Project) => {
    setEditingProject(project);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProject(id);
      setProjects(projects.filter((p) => p.id !== id));
      showSuccess("Project deleted");
    } catch (err) {
      showError("Failed to delete project");
      console.error("Error deleting project:", err);
    }
  };

  const handleToggleVisibility = async (project: Project) => {
    const nextVisible = !(project.isVisible !== false);
    try {
      await updateProject(project.id, { isVisible: nextVisible });
      setProjects((prev) =>
        prev.map((p) =>
          p.id === project.id ? { ...p, isVisible: nextVisible } : p
        )
      );
      showSuccess(nextVisible ? "Project is now visible" : "Project hidden");
    } catch (err) {
      showError("Failed to update project visibility");
      console.error("Error updating project visibility:", err);
    }
  };

  const handleCancel = () => {
    setEditingProject(null);
    setShowForm(false);
  };

  return (
    <VStack gap={6}>
      <HStack hAlign="between" vAlign="end" gap={4} wrap="wrap">
        <VStack gap={1}>
          <Heading level={1}>Projects</Heading>
          <Text size="sm" color="secondary">
            Manage Portfolio Items
          </Text>
        </VStack>
        <HStack gap={3} vAlign="center">
          <DownloadPortfolioButton projects={projects} />
          {!showForm && (
            <Button
              label="New Project"
              variant="primary"
              size="sm"
              onClick={() => setShowForm(true)}
            />
          )}
        </HStack>
      </HStack>

      {showForm && (
        <Card padding={6}>
          <ProjectForm
            initialData={editingProject || undefined}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
          />
        </Card>
      )}

      <Card padding={4}>
        {loading ? (
          <VStack gap={2}>
            <Skeleton width="100%" height={40} />
            <Skeleton width="100%" height={56} />
            <Skeleton width="100%" height={56} />
          </VStack>
        ) : error ? (
          <EmptyState
            title="Unable to load projects"
            description={error}
            actions={<Button label="Retry" variant="primary" onClick={fetchProjects} />}
          />
        ) : (
          <div className="w-full overflow-x-auto">
            <ProjectTable
              projects={projects}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onToggleVisibility={handleToggleVisibility}
              isLoading={loading}
            />
          </div>
        )}
      </Card>
    </VStack>
  );
}
