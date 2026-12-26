"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { setCookie } from "cookies-next";
import {
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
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

const ALLOWED_ADMIN_EMAIL = (
  process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "tiantiantitik@gmail.com"
).toLowerCase();

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const router = useRouter();

  const completeAuthorizedLogin = async (user: User): Promise<boolean> => {
    if (user.email?.toLowerCase() !== ALLOWED_ADMIN_EMAIL) {
      await signOut(auth);
      setErrorMsg("Access denied. This account is not authorized.");
      return false;
    }

    const token = await user.getIdToken();
    setCookie("token", token, { maxAge: 60 * 60 * 24, path: "/" });
    router.push("/");
    return true;
  };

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
      const ok = await completeAuthorizedLogin(userCredential.user);
      if (!ok) {
        setIsLoading(false);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Invalid email or password. Please try again.");
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    setErrorMsg(null);

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const userCredential = await signInWithPopup(auth, provider);
      const ok = await completeAuthorizedLogin(userCredential.user);
      if (!ok) {
        setIsGoogleLoading(false);
      }
    } catch (err: unknown) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      if (
        code !== "auth/popup-closed-by-user" &&
        code !== "auth/cancelled-popup-request"
      ) {
        console.error(err);
        setErrorMsg(
          code === "auth/account-exists-with-different-credential"
            ? "An account already exists with this email using a different sign-in method."
            : "Google sign-in failed. Please try again."
        );
      }
      setIsGoogleLoading(false);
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
                isDisabled={isLoading || isGoogleLoading}
                label={isLoading ? "Signing in..." : "Sign in"}
              />
            </VStack>
          </form>

          <HStack gap={3} vAlign="center" width="100%">
            <Divider />
            <Text size="xsm" color="secondary">
              or
            </Text>
            <Divider />
          </HStack>

          <Button
            type="button"
            variant="secondary"
            width="100%"
            isLoading={isGoogleLoading}
            isDisabled={isLoading || isGoogleLoading}
            onClick={handleGoogleLogin}
            icon={
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
            }
            label={
              isGoogleLoading ? "Signing in with Google..." : "Continue with Google"
            }
          />

          <Divider />

          <HStack hAlign="end" vAlign="center" width="100%">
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
