"use client";

import { useEffect, useMemo, useState } from "react";
import {
  LinkIcon,
  FolderIcon,
  BriefcaseIcon,
  GlobeAltIcon,
} from "@heroicons/react/24/outline";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { Section } from "@astryxdesign/core/Section";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { Badge } from "@astryxdesign/core/Badge";
import { Link as AstryxLink } from "@astryxdesign/core/Link";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";
import {
  getExperiences,
  getProjects,
  getLinks,
  getSubdomains,
} from "@/lib/service";
import type { Experience, Project, Link, Subdomain } from "@/app/types";
import { formatArrayCell } from "@/lib/utils/formatArray";
import DownloadPortfolioButton from "@/components/pdf/DownloadPortfolioButton";

type DataSource = "Projects" | "Links" | "Experiences" | "Subdomains";
type OverviewRecord = Record<string, unknown>;

function StatCard({
  title,
  value,
  icon,
  isLoading,
}: {
  title: string;
  value: number;
  icon: IconType;
  isLoading: boolean;
}) {
  return (
    <Card padding={4}>
      <HStack hAlign="between" vAlign="center" gap={3}>
        <VStack gap={1}>
          <Text size="xsm" color="secondary" weight="semibold">
            {title}
          </Text>
          {isLoading ? (
            <Skeleton width={48} height={28} />
          ) : (
            <Heading level={2}>{value}</Heading>
          )}
        </VStack>
        <Icon icon={icon} size="md" color="secondary" />
      </HStack>
    </Card>
  );
}

export default function Overview() {
  const [selectedTable, setSelectedTable] = useState<DataSource>("Projects");
  const [projects, setProjects] = useState<Project[]>([]);
  const [links, setLinks] = useState<Link[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [subdomains, setSubdomains] = useState<Subdomain[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [projectsData, linksData, experiencesData, subdomainsData] =
        await Promise.all([
          getProjects(),
          getLinks(),
          getExperiences(),
          getSubdomains(),
        ]);
      setProjects(projectsData);
      setLinks(linksData);
      setExperiences(experiencesData);
      setSubdomains(subdomainsData);
    } catch (err) {
      console.error("Error fetching data: ", err);
      setError("Failed to load dashboard records. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const tableData: OverviewRecord[] = useMemo(() => {
    switch (selectedTable) {
      case "Projects":
        return projects as unknown as OverviewRecord[];
      case "Links":
        return links as unknown as OverviewRecord[];
      case "Experiences":
        return experiences as unknown as OverviewRecord[];
      case "Subdomains":
        return subdomains as unknown as OverviewRecord[];
    }
  }, [selectedTable, projects, links, experiences, subdomains]);

  const filteredData = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return tableData;
    return tableData.filter((item) =>
      Object.values(item).some((value) =>
        value !== null &&
        value !== undefined &&
        value.toString().toLowerCase().includes(q)
      )
    );
  }, [tableData, searchTerm]);

  const columns: TableColumn<OverviewRecord>[] = useMemo(() => {
    switch (selectedTable) {
      case "Projects":
        return [
          { key: "title", header: "Project Title" },
          {
            key: "description",
            header: "Brief",
            renderCell: (row) => (
              <Text maxLines={2}>{(row as unknown as Project).description}</Text>
            ),
          },
          {
            key: "technology",
            header: "Tech Stack",
            renderCell: (row) =>
              formatArrayCell((row as unknown as Project).technology),
          },
        ];
      case "Links":
        return [
          {
            key: "nameUrl",
            header: "Link Name",
            renderCell: (row) => (
              <Text weight="semibold">{(row as unknown as Link).nameUrl || "-"}</Text>
            ),
          },
          {
            key: "originalUrl",
            header: "Destination",
            renderCell: (row) => (
              <Text size="xsm" color="secondary" maxLines={1}>
                {(row as unknown as Link).originalUrl}
              </Text>
            ),
          },
          {
            key: "shortUrl",
            header: "Slug",
            renderCell: (row) => {
              const slug = (row as unknown as Link).shortUrl;
              return slug ? (
                <AstryxLink href={`/${slug}`} target="_blank" rel="noopener noreferrer">
                  /{slug}
                </AstryxLink>
              ) : (
                "-"
              );
            },
          },
          {
            key: "clicks",
            header: "Hits",
            align: "end",
            renderCell: (row) => (row as unknown as Link).clicks ?? 0,
          },
          {
            key: "status",
            header: "Config",
            renderCell: (row) => {
              const link = row as unknown as Link;
              return (
                <HStack gap={1}>
                  {link.showToPortal && <Badge label="Portal" variant="success" />}
                  {link.showConfirmationPage && (
                    <Badge label="Confirm" variant="warning" />
                  )}
                  {!link.showToPortal && !link.showConfirmationPage && (
                    <Badge label="Direct" variant="neutral" />
                  )}
                </HStack>
              );
            },
          },
        ];
      case "Experiences":
        return [
          { key: "company", header: "Organization" },
          { key: "role", header: "Position" },
          { key: "year", header: "Period" },
          {
            key: "techStack",
            header: "Technologies",
            renderCell: (row) =>
              formatArrayCell((row as unknown as Experience).techStack),
          },
        ];
      case "Subdomains":
        return [
          { key: "name", header: "Subdomain" },
          {
            key: "type",
            header: "Record Type",
            renderCell: (row) => (
              <Badge label={(row as unknown as Subdomain).type} variant="neutral" />
            ),
          },
          { key: "content", header: "Target" },
        ];
    }
  }, [selectedTable]);

  return (
    <VStack gap={6}>
      <HStack hAlign="between" vAlign="end" gap={4} wrap="wrap">
        <VStack gap={1}>
          <Heading level={1}>Overview</Heading>
          <Text size="sm" color="secondary">
            System Status & Analytics
          </Text>
        </VStack>
        <DownloadPortfolioButton projects={projects} />
      </HStack>

      <Grid columns={{ minWidth: 200 }} gap={4}>
        <StatCard
          title="Projects"
          value={projects.length}
          icon={FolderIcon}
          isLoading={loading}
        />
        <StatCard
          title="Active Links"
          value={links.length}
          icon={LinkIcon}
          isLoading={loading}
        />
        <StatCard
          title="Experiences"
          value={experiences.length}
          icon={BriefcaseIcon}
          isLoading={loading}
        />
        <StatCard
          title="Subdomains"
          value={subdomains.length}
          icon={GlobeAltIcon}
          isLoading={loading}
        />
      </Grid>

      <Section padding={5} dividers={["top", "bottom", "start", "end"]}>
        <VStack gap={5}>
          <HStack hAlign="between" vAlign="end" gap={4} wrap="wrap">
            <Selector
              label="Data Source"
              width={260}
              value={selectedTable}
              onChange={(val) => {
                if (val) setSelectedTable(val as DataSource);
              }}
              options={[
                { label: "Projects Directory", value: "Projects" },
                { label: "Short Links", value: "Links" },
                { label: "Experience Log", value: "Experiences" },
                { label: "Subdomains", value: "Subdomains" },
              ]}
            />

            <TextInput
              label="Global Search"
              type="search"
              placeholder="Filter records..."
              value={searchTerm}
              onChange={(val) => setSearchTerm(val)}
              hasClear
              startIcon="search"
              width={280}
            />
          </HStack>

          {loading ? (
            <VStack gap={2}>
              <Skeleton width="100%" height={40} />
              <Skeleton width="100%" height={40} />
              <Skeleton width="100%" height={40} />
              <Skeleton width="100%" height={40} />
            </VStack>
          ) : error ? (
            <EmptyState
              title="Unable to load records"
              description={error}
              actions={
                <Button label="Retry" variant="primary" onClick={fetchData} />
              }
            />
          ) : (
            <Table
              data={filteredData}
              columns={columns}
              idKey="id"
              hasHover
              dividers="rows"
              emptyState={
                <EmptyState
                  isCompact
                  title={`No ${selectedTable.toLowerCase()} found`}
                  description={
                    searchTerm
                      ? `No records match "${searchTerm}".`
                      : `No ${selectedTable.toLowerCase()} have been added yet.`
                  }
                  actions={
                    searchTerm ? (
                      <Button
                        label="Clear filter"
                        variant="secondary"
                        onClick={() => setSearchTerm("")}
                      />
                    ) : undefined
                  }
                />
              }
            />
          )}
        </VStack>
      </Section>
    </VStack>
  );
}
