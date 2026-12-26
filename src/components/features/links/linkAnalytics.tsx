import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Divider } from "@astryxdesign/core/Divider";
import type { Link } from "@/app/types";
import { denormalizeReferer } from "@/lib/utils/normalizeReferer";

interface LinkAnalyticsProps {
  link: Link;
}

function MetricBreakdownCard({
  title,
  items,
  total,
}: {
  title: string;
  items: { label: string; count: number }[];
  total: number;
}) {
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <Text size="xsm" color="secondary" weight="semibold">
          {title}
        </Text>
        <Divider />
        {items.length > 0 ? (
          <VStack gap={3}>
            {items.map((item) => {
              const pct = Math.round((item.count / (total || 1)) * 100);
              return (
                <VStack key={item.label} gap={1}>
                  <HStack hAlign="between" vAlign="center" gap={2}>
                    <Text size="sm" maxLines={1}>
                      {item.label}
                    </Text>
                    <Text size="xsm" color="secondary" weight="semibold">
                      {item.count} ({pct}%)
                    </Text>
                  </HStack>
                  <ProgressBar
                    label={item.label}
                    isLabelHidden
                    value={item.count}
                    max={total || 1}
                    variant="neutral"
                  />
                </VStack>
              );
            })}
          </VStack>
        ) : (
          <Text size="xsm" color="secondary">
            No data recorded
          </Text>
        )}
      </VStack>
    </Card>
  );
}

export default function LinkAnalytics({ link }: LinkAnalyticsProps) {
  const totalClicks = link.clicks || 0;

  if (!totalClicks) {
    return (
      <EmptyState
        isCompact
        title="No analytics data yet"
        description="Click metrics will appear once visitors open this short link."
      />
    );
  }

  const deviceItems = [
    { label: "Desktop", count: link.deviceStats?.desktop || 0 },
    { label: "Mobile", count: link.deviceStats?.mobile || 0 },
    { label: "Tablet", count: link.deviceStats?.tablet || 0 },
  ].filter((item) => item.count > 0);

  const browserItems = Object.entries(link.browserStats || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, count]) => ({ label, count }));

  const geoItems = Object.entries(link.geoStats || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, count]) => ({ label, count }));

  const refererItems = Object.entries(link.refererStats || {})
    .map(([referer, count]) => ({
      label: denormalizeReferer(referer) || "Direct",
      count: Number(count),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return (
    <VStack gap={4}>
      <Card padding={5}>
        <VStack hAlign="center" gap={1}>
          <Heading level={1}>{totalClicks}</Heading>
          <Text size="xsm" color="secondary" weight="semibold">
            Total Clicks
          </Text>
        </VStack>
      </Card>

      <Grid columns={{ minWidth: 220 }} gap={4}>
        <MetricBreakdownCard
          title="Device Types"
          items={deviceItems}
          total={totalClicks}
        />
        <MetricBreakdownCard
          title="Top Browsers"
          items={browserItems}
          total={totalClicks}
        />
        <MetricBreakdownCard
          title="Top Locations"
          items={geoItems}
          total={totalClicks}
        />
        <MetricBreakdownCard
          title="Top Referrers"
          items={refererItems}
          total={totalClicks}
        />
      </Grid>
    </VStack>
  );
}
