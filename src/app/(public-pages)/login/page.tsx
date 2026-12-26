"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { setCookie } from "cookies-next";
import { signInWithEmailAndPassword } from "firebase/auth";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Divider } from "@astryxdesign/core/Divider";
import { Banner } from "@astryxdesign/core/Banner";
import { Link as AstryxLink } from "@astryxdesign/core/Link";
import { auth } from "@/lib/firebaseConfig";
import { ASSETS } from "@/lib/assets";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );
      const token = await userCredential.user.getIdToken();
      setCookie("token", token, { maxAge: 60 * 60 * 24, path: "/" });
      router.push("/");
    } catch (err) {
      console.error(err);
      setErrorMsg("Invalid email or password. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <Layout height="fill" contentWidth={400}>
      <LayoutContent padding={6}>
        <VStack
          vAlign="center"
          hAlign="start"
          minHeight="calc(100dvh - 48px)"
          gap={6}
          width="100%"
        >
          <VStack gap={4} width="100%">
            <Image
              src={ASSETS.LOGO_LIGHT || ASSETS.APPLE}
              alt="Oktaa Logo"
              width={36}
              height={36}
            />
            <VStack gap={1}>
              <Heading level={1}>Sign in to OKTAA.</Heading>
              <Text size="sm" color="secondary">
                Admin workspace for oktaa.my.id
              </Text>
            </VStack>
          </VStack>

          <Divider />

          {errorMsg && (
            <Banner
              status="error"
              title={errorMsg}
              isDismissable
              dismissLabel="Dismiss error"
              onDismiss={() => setErrorMsg(null)}
            />
          )}

          <form onSubmit={handleLogin} className="w-full">
            <VStack gap={4} width="100%">
              <TextInput
                label="Email Address"
                type="email"
                placeholder="user@example.com"
                value={email}
                onChange={(val) => setEmail(val)}
                isRequired
                autoComplete="email"
                width="100%"
              />

              <HStack gap={2} vAlign="end" width="100%">
                <TextInput
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(val) => setPassword(val)}
                  isRequired
                  autoComplete="current-password"
                  width="100%"
                />
                <IconButton
                  type="button"
                  label={showPassword ? "Hide password" : "Show password"}
                  variant="secondary"
                  size="md"
                  icon={
                    <Icon
                      icon={showPassword ? EyeSlashIcon : EyeIcon}
                      size="sm"
                    />
                  }
                  onClick={() => setShowPassword((prev) => !prev)}
                />
              </HStack>

              <Button
                type="submit"
                variant="primary"
                width="100%"
                isLoading={isLoading}
                label={isLoading ? "Signing in..." : "Sign in"}
              />
            </VStack>
          </form>

          <Divider />

          <HStack hAlign="between" vAlign="center" width="100%">
            <Text size="xsm" color="secondary">
              Personal CMS & Shortener
            </Text>
            <AstryxLink
              href="https://hi.oktaa.my.id"
              target="_blank"
              rel="noopener noreferrer"
            >
              hi.oktaa.my.id
            </AstryxLink>
          </HStack>
        </VStack>
      </LayoutContent>
    </Layout>
  );
}
