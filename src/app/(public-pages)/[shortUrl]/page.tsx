"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, use } from "react";
import Image from "next/image";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Section } from "@astryxdesign/core/Section";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Button } from "@astryxdesign/core/Button";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Divider } from "@astryxdesign/core/Divider";
import { ASSETS } from "@/lib/assets";

export default function ShortUrlPage(props: {
  params: Promise<{ shortUrl?: string }>;
}) {
  const params = use(props.params);
  const router = useRouter();
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [customMessage, setCustomMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (err) {
      console.error("Adsense script error:", err);
    }

    if (!params?.shortUrl) {
      router.replace("/404");
      return;
    }

    const fetchOriginalUrl = async () => {
      try {
        const refParam =
          typeof document !== "undefined" && document.referrer
            ? `?ref=${encodeURIComponent(document.referrer)}`
            : "";
        const res = await fetch(
          `/api/links/${encodeURIComponent(params.shortUrl || "")}${refParam}`
        );
        if (!res.ok) {
          setError(true);
          window.location.replace("/404");
          return;
        }

        const data = await res.json();

        if (!data.showConfirmationPage) {
          window.location.replace(data.originalUrl);
          return;
        }

        setOriginalUrl(data.originalUrl);
        setCustomMessage(data.confirmationPageSettings?.customMessage || null);
      } catch (err) {
        console.error("Fetch error:", err);
        setError(true);
        window.location.replace("/404");
      } finally {
        setLoading(false);
      }
    };

    fetchOriginalUrl();
  }, [params?.shortUrl, router]);

  const handleBack = () => router.back();
  const handleContinue = () => {
    if (originalUrl) window.location.href = originalUrl;
  };

  if (loading) {
    return (
      <Layout height="fill" contentWidth={480}>
        <LayoutContent padding={6}>
          <VStack vAlign="center" hAlign="center" minHeight="calc(100dvh - 48px)" gap={4}>
            <Skeleton width={56} height={56} radius="rounded" />
            <Card width="100%" padding={6}>
              <VStack gap={4}>
                <Skeleton width="60%" height={20} />
                <Skeleton width="100%" height={36} />
                <Skeleton width="100%" height={40} />
              </VStack>
            </Card>
          </VStack>
        </LayoutContent>
      </Layout>
    );
  }

  if (error) {
    return null;
  }

  return (
    <Layout height="fill" contentWidth={480}>
      <LayoutContent padding={6}>
        <VStack vAlign="center" hAlign="center" minHeight="calc(100dvh - 48px)" gap={6}>
          <Image
            src={ASSETS.LOGO_LIGHT}
            alt="Oktaa Logo"
            width={48}
            height={48}
          />

          <Card width="100%" padding={6}>
            <VStack gap={5}>
              <VStack hAlign="center" gap={1}>
                <Text size="xsm" color="secondary" weight="semibold">
                  Link Verification
                </Text>
                <Heading level={2} justify="center">
                  oktaa.my.id/{params.shortUrl}
                </Heading>
              </VStack>

              {customMessage && (
                <Section padding={4} variant="muted">
                  <VStack gap={1}>
                    <Text size="xsm" color="secondary" weight="semibold">
                      Note from creator
                    </Text>
                    <Text size="sm">{customMessage}</Text>
                  </VStack>
                </Section>
              )}

              <TextInput
                label="Destination URL"
                value={originalUrl || ""}
                isReadOnly
                width="100%"
              />

              <Text size="xsm" color="secondary" justify="center">
                Clicking Continue will redirect you to an external website.
              </Text>

              <Divider />

              <HStack gap={3} hAlign="between">
                <Button
                  label="Cancel"
                  variant="secondary"
                  width="100%"
                  onClick={handleBack}
                />
                <Button
                  label="Continue"
                  variant="primary"
                  width="100%"
                  onClick={handleContinue}
                />
              </HStack>
            </VStack>
          </Card>

          <Section padding={3} width="100%" dividers={["top", "bottom", "start", "end"]}>
            <VStack gap={2} hAlign="center">
              <Text size="xsm" color="secondary">
                Sponsored
              </Text>
              <ins
                className="adsbygoogle"
                style={{ display: "block", width: "100%" }}
                data-ad-client="ca-pub-8320640493505504"
                data-ad-slot="9039091075"
                data-ad-format="auto"
                data-full-width-responsive="true"
              />
            </VStack>
          </Section>
        </VStack>
      </LayoutContent>
    </Layout>
  );
}
