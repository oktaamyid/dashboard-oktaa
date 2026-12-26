"use client";

import { useEffect, useState, useMemo } from "react";
import { CursorArrowRippleIcon, ChartBarIcon } from "@heroicons/react/24/outline";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { Section } from "@astryxdesign/core/Section";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Divider } from "@astryxdesign/core/Divider";
import LinkTable from "@/components/features/links/linkTable";
import LinkForm from "@/components/features/links/linkForm";
import { createLink, updateLink, deleteLink } from "@/lib/service";
import type { Link, AnalyticsSummary } from "@/app/types";
import { denormalizeReferer } from "@/lib/utils/normalizeReferer";
import { useToast } from "@/components/ui/toast";

export default function LinksPage() {
  const { showError } = useToast();
  const [links, setLinks] = useState<Link[]>([]);
  const [editingLink, setEditingLink] = useState<Link | null>(null);
  const [isFormVisible, setFormVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [analyticsView, setAnalyticsView] = useState(true);

  const analyticsData = useMemo<AnalyticsSummary | null>(() => {
    if (links.length === 0 && !loading) return null;

    const totalClicks = links.reduce((sum, link) => sum + (link.clicks || 0), 0);
    const averageClicks = links.length > 0 ? totalClicks / links.length : 0;

    const topLinks = [...links]
      .sort((a, b) => (b.clicks || 0) - (a.clicks || 0))
      .slice(0, 5)
      .map((link) => ({
        name: link.nameUrl || link.shortUrl || "Unnamed",
        clicks: link.clicks || 0,
      }));

    const deviceStats = links.reduce(
      (acc, link) => {
        if (link.deviceStats) {
          acc.desktop = (acc.desktop || 0) + (link.deviceStats.desktop || 0);
          acc.mobile = (acc.mobile || 0) + (link.deviceStats.mobile || 0);
          acc.tablet = (acc.tablet || 0) + (link.deviceStats.tablet || 0);
        }
        return acc;
      },
      { desktop: 0, mobile: 0, tablet: 0 }
    );

    const deviceDistribution = [
      { name: "Desktop", value: deviceStats.desktop },
      { name: "Mobile", value: deviceStats.mobile },
      { name: "Tablet", value: deviceStats.tablet },
    ].filter((item) => item.value > 0);

    const referrerStats = links.reduce((acc, link) => {
      if (link.refererStats) {
        Object.entries(link.refererStats).forEach(([referrer, count]) => {
          acc[referrer] = (acc[referrer] || 0) + count;
        });
      }
      return acc;
    }, {} as Record<string, number>);

    const referrerDistribution = Object.entries(referrerStats)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, value]) => ({
        name: denormalizeReferer(name),
        value: Number(value),
      }));

    const geoStats = links.reduce((acc, link) => {
      if (link.geoStats) {
        Object.entries(link.geoStats).forEach(([location, count]) => {
          acc[location] = (acc[location] || 0) + count;
        });
      }
      return acc;
    }, {} as Record<string, number>);

    const geoDistribution = Object.entries(geoStats)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, value]) => ({ name, value }));

    const browserStats = links.reduce((acc, link) => {
      if (link.browserStats) {
        Object.entries(link.browserStats).forEach(([browser, count]) => {
          acc[browser] = (acc[browser] || 0) + count;
        });
      }
      return acc;
    }, {} as Record<string, number>);

    const browserDistribution = Object.entries(browserStats)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, value]) => ({ name, value }));

    return {
      totalClicks,
      averageClicks,
      topLinks,
      deviceDistribution,
      referrerDistribution,
      geoDistribution,
      browserDistribution,
    };
  }, [links, loading]);

  const handleCreateOrUpdate = async (linkData: Omit<Link, "id">) => {
    try {
      if (editingLink) {
        await updateLink(editingLink.id, linkData);
        setLinks(
          links.map((link) =>
            link.id === editingLink.id ? { ...link, ...linkData } : link
          )
        );
      } else {
        const newLink = await createLink(linkData);
        setLinks([...links, { id: newLink.id, ...linkData }]);
      }

      setEditingLink(null);
      setFormVisible(false);
    } catch (error) {
      showError("Failed to save link");
      console.error(error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteLink(id);
      setLinks(links.filter((link) => link.id !== id));
    } catch (error) {
      showError("Failed to delete link");
      console.error(error);
    }
  };

  const handleEdit = (link: Link) => {
    setEditingLink(link);
    setFormVisible(true);
  };

  const handleCancel = () => {
    setEditingLink(null);
    setFormVisible(false);
  };

  useEffect(() => {
    const fetchLinks = async () => {
      try {
        setLoading(true);
        const { getLinks } = await import("@/lib/service");
        const linksData = await getLinks();
        setLinks(linksData);
      } catch (error) {
        console.error("Error fetching links:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchLinks();
  }, []);

  const COLORS = ["#FFFFFF", "#A1A1AA", "#52525B", "#27272A", "#000000"];

  return (
    <VStack gap={6}>
      <HStack hAlign="between" vAlign="end" gap={4} wrap="wrap">
        <VStack gap={1}>
          <Heading level={1}>Links Manager</Heading>
          <Text size="sm" color="secondary">
            Create, track, and analyze short links
          </Text>
        </VStack>
        <HStack gap={2}>
          {!isFormVisible && (
            <Button
              label="Add Link"
              variant="primary"
              size="sm"
              onClick={() => setFormVisible(true)}
            />
          )}
          <Button
            label={analyticsView ? "Hide Metrics" : "Show Metrics"}
            variant="secondary"
            size="sm"
            onClick={() => setAnalyticsView(!analyticsView)}
          />
        </HStack>
      </HStack>

      {isFormVisible && (
        <Section padding={6} dividers={["top", "bottom", "start", "end"]}>
          <VStack gap={4}>
            <Heading level={3}>
              {editingLink ? "Edit Link" : "Create Link"}
            </Heading>
            <LinkForm
              onSubmit={(data) => handleCreateOrUpdate(data)}
              initialData={editingLink || undefined}
              onCancel={handleCancel}
            />
          </VStack>
        </Section>
      )}

      <Section padding={4} dividers={["top", "bottom", "start", "end"]}>
        <div className="w-full overflow-x-auto">
          <LinkTable
            links={links}
            onEdit={handleEdit}
            onDelete={handleDelete}
            isLoading={loading}
          />
        </div>
      </Section>

      {analyticsView && analyticsData && (
        <VStack gap={5}>
          <Divider />
          <Heading level={2}>Click Analytics</Heading>

          <Grid columns={{ minWidth: 220 }} gap={4}>
            <Card padding={4}>
              <HStack hAlign="between" vAlign="center">
                <VStack gap={1}>
                  <Text size="xsm" color="secondary" weight="semibold">
                    Total Clicks
                  </Text>
                  <Heading level={2}>{analyticsData.totalClicks}</Heading>
                </VStack>
                <Icon icon={CursorArrowRippleIcon} size="md" color="secondary" />
              </HStack>
            </Card>
            <Card padding={4}>
              <HStack hAlign="between" vAlign="center">
                <VStack gap={1}>
                  <Text size="xsm" color="secondary" weight="semibold">
                    Avg. Clicks per Link
                  </Text>
                  <Heading level={2}>
                    {Number(analyticsData.averageClicks.toFixed(1))}
                  </Heading>
                </VStack>
                <Icon icon={ChartBarIcon} size="md" color="secondary" />
              </HStack>
            </Card>
          </Grid>

          <Card padding={5}>
            <VStack gap={4}>
              <Heading level={4}>Top Performing Links</Heading>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={analyticsData.topLinks}>
                  <XAxis
                    dataKey="name"
                    stroke="#52525B"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#52525B"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(255,255,255,0.05)" }}
                    contentStyle={{
                      backgroundColor: "#000",
                      borderColor: "#333",
                      color: "#fff",
                      borderRadius: 0,
                    }}
                    itemStyle={{ color: "#fff" }}
                  />
                  <Bar dataKey="clicks" fill="#fff" barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </VStack>
          </Card>

          <Grid columns={{ minWidth: 220 }} gap={4}>
            <Card padding={4}>
              <VStack gap={3}>
                <Text size="xsm" color="secondary" weight="semibold">
                  Device Split
                </Text>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={analyticsData.deviceDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={60}
                      dataKey="value"
                      nameKey="name"
                      stroke="black"
                    >
                      {analyticsData.deviceDistribution.map((_, index) => (
                        <Cell
                          key={`device-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#000",
                        border: "1px solid #333",
                        color: "#fff",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </VStack>
            </Card>

            <Card padding={4}>
              <VStack gap={3}>
                <Text size="xsm" color="secondary" weight="semibold">
                  Top Referrers
                </Text>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={analyticsData.referrerDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={60}
                      dataKey="value"
                      nameKey="name"
                      stroke="black"
                    >
                      {analyticsData.referrerDistribution.map((_, index) => (
                        <Cell
                          key={`ref-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#000",
                        border: "1px solid #333",
                        color: "#fff",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </VStack>
            </Card>

            <Card padding={4}>
              <VStack gap={3}>
                <Text size="xsm" color="secondary" weight="semibold">
                  Locations
                </Text>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={analyticsData.geoDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={60}
                      dataKey="value"
                      nameKey="name"
                      stroke="black"
                    >
                      {analyticsData.geoDistribution.map((_, index) => (
                        <Cell
                          key={`geo-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#000",
                        border: "1px solid #333",
                        color: "#fff",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </VStack>
            </Card>

            <Card padding={4}>
              <VStack gap={3}>
                <Text size="xsm" color="secondary" weight="semibold">
                  Browsers
                </Text>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={analyticsData.browserDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={60}
                      dataKey="value"
                      nameKey="name"
                      stroke="black"
                    >
                      {analyticsData.browserDistribution.map((_, index) => (
                        <Cell
                          key={`browser-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#000",
                        border: "1px solid #333",
                        color: "#fff",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </VStack>
            </Card>
          </Grid>
        </VStack>
      )}
    </VStack>
  );
}
