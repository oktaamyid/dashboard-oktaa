"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  PencilIcon,
  TrashIcon,
  DocumentDuplicateIcon,
  CodeBracketIcon,
} from "@heroicons/react/24/outline";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import {
  Table,
  pixel,
  proportional,
  type TableColumn,
} from "@astryxdesign/core/Table";
import { Badge } from "@astryxdesign/core/Badge";
import { Link as AstryxLink } from "@astryxdesign/core/Link";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Divider } from "@astryxdesign/core/Divider";
import type { PathRoute } from "@/app/types";
import {
  getPathRoutes,
  createPathRoute,
  updatePathRoute,
  deletePathRoute,
} from "@/lib/service";
import { pathRouteSchema } from "@/lib/schemas";
import {
  buildCopyToPrompt,
  CLOUDFLARE_WORKER_SCRIPT,
} from "@/lib/utils/pathRouteTemplates";
import { useToast } from "@/components/ui/toast";

type PathRouteRow = Record<string, unknown>;

export default function PathRoutesManager() {
  const { showSuccess, showError } = useToast();
  const [routes, setRoutes] = useState<PathRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingRoute, setEditingRoute] = useState<PathRoute | null>(null);
  const [slug, setSlug] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [framework, setFramework] = useState<"nextjs" | "vite" | "static">(
    "nextjs"
  );
  const [description, setDescription] = useState("");
  const [stripPrefix, setStripPrefix] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [seoIndexable, setSeoIndexable] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<PathRoute | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showWorkerModal, setShowWorkerModal] = useState(false);

  const fetchRoutes = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPathRoutes();
      setRoutes(data);
    } catch (err) {
      console.error("Error fetching path routes:", err);
      setError("Failed to load path routes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutes();
  }, []);

  const resetForm = () => {
    setEditingRoute(null);
    setSlug("");
    setTargetUrl("");
    setFramework("nextjs");
    setDescription("");
    setStripPrefix(false);
    setIsActive(true);
    setSeoIndexable(true);
    setShowForm(false);
  };

  const openEditForm = (route: PathRoute) => {
    setEditingRoute(route);
    setSlug(route.slug);
    setTargetUrl(route.targetUrl);
    setFramework(route.framework || "nextjs");
    setDescription(route.description || "");
    setStripPrefix(route.stripPrefix);
    setIsActive(route.isActive);
    setSeoIndexable(route.seoIndexable);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = pathRouteSchema.safeParse({
      slug: slug.trim().toLowerCase(),
      targetUrl: targetUrl.trim(),
      framework,
      stripPrefix,
      isActive,
      seoIndexable,
      description: description.trim() || undefined,
    });

    if (!parsed.success) {
      showError(parsed.error.issues[0]?.message || "Invalid path route");
      return;
    }

    setSubmitting(true);
    try {
      if (editingRoute) {
        await updatePathRoute(editingRoute.id, parsed.data);
        setRoutes((prev) =>
          prev.map((r) =>
            r.id === editingRoute.id ? { ...r, ...parsed.data } : r
          )
        );
        showSuccess("Path route updated");
      } else {
        const id = await createPathRoute(parsed.data);
        setRoutes((prev) => [{ id, ...parsed.data }, ...prev]);
        showSuccess("Path route created");
      }
      resetForm();
    } catch (err) {
      console.error(err);
      showError("Failed to save path route");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePathRoute(deleteTarget.id);
      setRoutes((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      showSuccess("Path route deleted");
    } catch (err) {
      console.error(err);
      showError("Failed to delete path route");
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyPrompt = async (route: PathRoute) => {
    const prompt = buildCopyToPrompt(route);
    await navigator.clipboard.writeText(prompt);
    showSuccess(`Copied setup prompt for /${route.slug}`);
  };

  const filteredRoutes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return routes;
    return routes.filter(
      (r) =>
        r.slug.toLowerCase().includes(q) ||
        r.targetUrl.toLowerCase().includes(q) ||
        (r.description || "").toLowerCase().includes(q)
    );
  }, [routes, searchTerm]);

  const columns: TableColumn<PathRouteRow>[] = [
    {
      key: "slug",
      header: "Public Path",
      width: proportional(1, { minWidth: 180 }),
      renderCell: (row) => {
        const r = row as unknown as PathRoute;
        return (
          <VStack gap={0.5}>
            <AstryxLink
              href={`https://web.oktaa.my.id/${r.slug}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              web.oktaa.my.id/{r.slug}
            </AstryxLink>
            {r.description && (
              <Text size="xsm" color="secondary" maxLines={1}>
                {r.description}
              </Text>
            )}
          </VStack>
        );
      },
    },
    {
      key: "targetUrl",
      header: "Target Origin",
      width: proportional(1.2, { minWidth: 200 }),
      renderCell: (row) => (
        <Text size="xsm" color="secondary" maxLines={1}>
          {(row as unknown as PathRoute).targetUrl}
        </Text>
      ),
    },
    {
      key: "status",
      header: "Config",
      width: pixel(190),
      renderCell: (row) => {
        const r = row as unknown as PathRoute;
        return (
          <HStack gap={1} wrap="wrap">
            <Badge
              label={(r.framework || "nextjs").toUpperCase()}
              variant="neutral"
            />
            <Badge
              label={r.isActive ? "Active" : "Paused"}
              variant={r.isActive ? "success" : "warning"}
            />
            {r.seoIndexable && <Badge label="SEO" variant="info" />}
          </HStack>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      align: "end",
      width: pixel(140),
      renderCell: (row) => {
        const r = row as unknown as PathRoute;
        return (
          <HStack gap={1} hAlign="end" wrap="nowrap">
            <IconButton
              label="Copy To Prompt"
              tooltip="Copy To Prompt"
              variant="ghost"
              size="sm"
              icon={<Icon icon={DocumentDuplicateIcon} size="sm" />}
              onClick={() => handleCopyPrompt(r)}
            />
            <IconButton
              label="Edit path route"
              variant="secondary"
              size="sm"
              icon={<Icon icon={PencilIcon} size="sm" />}
              onClick={() => openEditForm(r)}
            />
            <IconButton
              label="Delete path route"
              variant="destructive"
              size="sm"
              icon={<Icon icon={TrashIcon} size="sm" />}
              onClick={() => setDeleteTarget(r)}
            />
          </HStack>
        );
      },
    },
  ];

  return (
    <VStack gap={5}>
      <HStack hAlign="between" vAlign="end" gap={4} wrap="wrap">
        <TextInput
          label="Search Path Routes"
          type="search"
          placeholder="Filter by slug or origin URL..."
          value={searchTerm}
          onChange={(val) => setSearchTerm(val)}
          hasClear
          startIcon="search"
          width={300}
        />

        <HStack gap={2}>
          <Button
            label="Worker Script"
            variant="secondary"
            size="sm"
            icon={<Icon icon={CodeBracketIcon} size="sm" />}
            onClick={() => setShowWorkerModal(true)}
          />
          {!showForm && (
            <Button
              label="New Path Route"
              variant="primary"
              size="sm"
              onClick={() => setShowForm(true)}
            />
          )}
        </HStack>
      </HStack>

      {showForm && (
        <Card padding={6}>
          <form onSubmit={handleSubmit}>
            <VStack gap={5}>
              <VStack gap={1}>
                <Heading level={3}>
                  {editingRoute ? "Edit Path Route" : "Add Path Route"}
                </Heading>
                <Text size="sm" color="secondary">
                  Map web.oktaa.my.id/&lt;slug&gt; to a deployed project origin
                </Text>
              </VStack>

              <Grid columns={{ minWidth: 220 }} gap={4}>
                <TextInput
                  label="Slug"
                  description="Served at web.oktaa.my.id/<slug>"
                  placeholder="e.g. project1"
                  value={slug}
                  onChange={(val) => setSlug(val)}
                  isRequired
                  width="100%"
                />

                <TextInput
                  label="Target Origin URL"
                  type="url"
                  placeholder="https://project1.vercel.app"
                  value={targetUrl}
                  onChange={(val) => setTargetUrl(val)}
                  isRequired
                  width="100%"
                />

                <Selector
                  label="Project Framework"
                  width="100%"
                  value={framework}
                  onChange={(val) => {
                    if (val === "nextjs" || val === "vite" || val === "static") {
                      setFramework(val);
                      setStripPrefix(val === "static");
                    }
                  }}
                  options={[
                    { value: "nextjs", label: "Next.js (uses basePath)" },
                    { value: "vite", label: "Vite / SPA (uses base)" },
                    { value: "static", label: "Static / Root-built" },
                  ]}
                />
              </Grid>

              <TextInput
                label="Description"
                placeholder="Optional project note..."
                value={description}
                onChange={(val) => setDescription(val)}
                isOptional
                width="100%"
              />

              <HStack gap={5} wrap="wrap">
                <Switch
                  label="Active"
                  value={isActive}
                  onChange={(checked) => setIsActive(checked)}
                />
                <Switch
                  label="SEO Indexable (sitemap.xml)"
                  value={seoIndexable}
                  onChange={(checked) => setSeoIndexable(checked)}
                />
                <Switch
                  label="Strip /<slug> Prefix"
                  value={stripPrefix}
                  onChange={(checked) => setStripPrefix(checked)}
                />
              </HStack>

              <Divider />

              <HStack hAlign="end" gap={3}>
                <Button
                  type="button"
                  label="Cancel"
                  variant="secondary"
                  size="sm"
                  onClick={resetForm}
                />
                <Button
                  type="submit"
                  label={
                    submitting
                      ? "Saving..."
                      : editingRoute
                      ? "Save Changes"
                      : "Create Path Route"
                  }
                  variant="primary"
                  size="sm"
                  isLoading={submitting}
                />
              </HStack>
            </VStack>
          </form>
        </Card>
      )}

      <Card padding={4}>
        {loading ? (
          <VStack gap={2}>
            <Skeleton width="100%" height={40} />
            <Skeleton width="100%" height={48} />
            <Skeleton width="100%" height={48} />
          </VStack>
        ) : error ? (
          <EmptyState
            title="Unable to load path routes"
            description={error}
            actions={
              <Button label="Retry" variant="primary" onClick={fetchRoutes} />
            }
          />
        ) : (
          <Table
            data={filteredRoutes as unknown as PathRouteRow[]}
            columns={columns}
            idKey="id"
            hasHover
            dividers="rows"
            emptyState={
              <EmptyState
                isCompact
                title="No path routes yet"
                description="Add a route to host a project under web.oktaa.my.id/<slug>."
                actions={
                  <Button
                    label="New Path Route"
                    variant="primary"
                    size="sm"
                    onClick={() => setShowForm(true)}
                  />
                }
              />
            }
          />
        )}
      </Card>

      <Dialog
        isOpen={showWorkerModal}
        onOpenChange={setShowWorkerModal}
        width={680}
        padding={5}
      >
        <VStack gap={4}>
          <DialogHeader
            title="Cloudflare Worker Router (web.oktaa.my.id/*)"
            subtitle="Deploy this Worker once on Cloudflare and route web.oktaa.my.id/* to it."
          />

          <TextArea
            label="Worker Script"
            value={CLOUDFLARE_WORKER_SCRIPT}
            isReadOnly
            rows={14}
            width="100%"
          />

          <HStack hAlign="end" gap={2}>
            <Button
              label="Copy Worker Script"
              variant="secondary"
              size="sm"
              icon={<Icon icon={DocumentDuplicateIcon} size="sm" />}
              onClick={async () => {
                await navigator.clipboard.writeText(CLOUDFLARE_WORKER_SCRIPT);
                showSuccess("Cloudflare Worker script copied");
              }}
            />
            <Button
              label="Close"
              variant="primary"
              size="sm"
              onClick={() => setShowWorkerModal(false)}
            />
          </HStack>
        </VStack>
      </Dialog>

      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete path route?"
        description={
          deleteTarget
            ? `Remove web.oktaa.my.id/${deleteTarget.slug} -> ${deleteTarget.targetUrl}?`
            : ""
        }
        actionLabel="Delete"
        isActionLoading={deleting}
        onAction={handleConfirmDelete}
      />
    </VStack>
  );
}
