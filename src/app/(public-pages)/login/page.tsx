"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { setCookie } from "cookies-next";
import { signInWithEmailAndPassword } from "firebase/auth";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Button } from "@astryxdesign/core/Button";
import { auth } from "@/lib/firebaseConfig";
import { useToast } from "@/components/ui/toast";
import { ASSETS } from "@/lib/assets";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { showError } = useToast();
  const router = useRouter();

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const token = await userCredential.user.getIdToken();
      setCookie("token", token, { maxAge: 60 * 60 * 24, path: "/" });
      router.push("/");
    } catch (err) {
      console.error(err);
      showError("Invalid credentials. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <Layout height="fill" contentWidth={420}>
      <LayoutContent padding={6}>
        <VStack vAlign="center" hAlign="center" minHeight="calc(100dvh - 48px)" gap={6}>
          <Card width="100%" padding={6}>
            <VStack gap={6}>
              <VStack hAlign="center" gap={3}>
                <Image
                  src={ASSETS.LOGO_LIGHT || ASSETS.APPLE}
                  alt="Oktaa Logo"
                  width={44}
                  height={44}
                />
                <VStack hAlign="center" gap={1}>
                  <Heading level={1} justify="center">
                    Access Portal
                  </Heading>
                  <Text size="sm" color="secondary" justify="center">
                    Enter valid credentials to continue
                  </Text>
                </VStack>
              </VStack>

              <form onSubmit={handleLogin}>
                <VStack gap={4}>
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

                  <TextInput
                    label="Password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(val) => setPassword(val)}
                    isRequired
                    autoComplete="current-password"
                    width="100%"
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    width="100%"
                    isLoading={isLoading}
                    label={isLoading ? "Authenticating..." : "Establish Session"}
                  />
                </VStack>
              </form>

              <Text size="xsm" color="secondary" justify="center">
                SECURE SYSTEM · AUTHORIZED PERSONNEL ONLY
              </Text>
            </VStack>
          </Card>
        </VStack>
      </LayoutContent>
    </Layout>
  );
}
