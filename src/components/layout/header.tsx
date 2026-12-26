"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteCookie } from "cookies-next";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { Cog6ToothIcon } from "@heroicons/react/24/outline";
import { LayoutHeader } from "@astryxdesign/core/Layout";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { auth } from "@/lib/firebaseConfig";
import Breadcrumbs from "@/components/ui/breadcrumbs";

export default function Header() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(
    auth.currentUser?.email || null
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUserEmail(user?.email || null);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    deleteCookie("token");
    router.push("/login");
  };

  return (
    <LayoutHeader hasDivider padding={0} label="Dashboard navigation bar">
      <HStack
        hAlign="between"
        vAlign="center"
        width="100%"
        gap={4}
        paddingInline={6}
        paddingBlock={3}
      >
        <Breadcrumbs />

        <DropdownMenu
          placement="below"
          alignment="end"
          menuWidth={240}
          button={{
            label: "System Configuration",
            isIconOnly: true,
            variant: "ghost",
            size: "sm",
            icon: <Icon icon={Cog6ToothIcon} size="sm" />,
          }}
          header={
            <VStack gap={0.5} padding={3}>
              <Text size="xsm" color="secondary" weight="semibold">
                Authenticated As
              </Text>
              <Text size="sm" weight="bold">
                {userEmail || "Administrator"}
              </Text>
            </VStack>
          }
          items={[
            {
              label: "System Configuration",
              onClick: () => router.push("/profile"),
            },
            {
              label: "Terminate Session",
              variant: "destructive",
              onClick: handleLogout,
            },
          ]}
        />
      </HStack>
    </LayoutHeader>
  );
}
