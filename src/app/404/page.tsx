"use client";

import Image from "next/image";
import Link from "next/link";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Divider } from "@astryxdesign/core/Divider";
import { Button } from "@astryxdesign/core/Button";
import { ASSETS } from "@/lib/assets";

export default function NotFoundPage() {
  return (
    <Layout height="fill" contentWidth={460}>
      <LayoutContent padding={6}>
        <VStack vAlign="center" hAlign="center" minHeight="calc(100dvh - 48px)" gap={6}>
          <Card width="100%" padding={6}>
            <VStack hAlign="center" gap={4}>
              <Image
                src={ASSETS.LOGO_LIGHT}
                alt="Oktaa Logo"
                width={56}
                height={56}
              />

              <Heading level={1} type="display-1" justify="center">
                404
              </Heading>

              <Divider />

              <Heading level={2} justify="center">
                Page Not Found
              </Heading>

              <Text size="sm" color="secondary" justify="center">
                The requested link or resource does not exist or has been removed.
              </Text>

              <Button
                label="Back to Dashboard"
                variant="primary"
                as={Link}
                href="/"
              />
            </VStack>
          </Card>
        </VStack>
      </LayoutContent>
    </Layout>
  );
}
