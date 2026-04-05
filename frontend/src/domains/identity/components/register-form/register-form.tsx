"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AuthMethodTabs } from "@/domains/identity/components/auth-method-tabs";
import { useAuth } from "@/lib/auth/auth-context";
import { authRepository } from "@/domains/identity/repositories/auth.repository";
import { userRepository } from "@/domains/identity/repositories/user.repository";
import { kycRepository } from "@/domains/identity/repositories/kyc.repository";
import type { AuthMethod } from "@/domains/identity/entities/user";
import { toast } from "sonner";

async function computeNameHash(name: string): Promise<string> {
  const data = new TextEncoder().encode(name);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data.buffer as ArrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return "0x" + hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function RegisterForm() {
  const t = useTranslations();
  const router = useRouter();
  const { setSession, refreshUser } = useAuth();
  const { publicKey, signMessage, connected } = useWallet();
  const [method, setMethod] = useState<AuthMethod>("totp");
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleTotpRegister() {
    if (!email) return;
    setIsLoading(true);
    try {
      const result = await authRepository.registerTotp(email);
      // Store totpUri for next page, navigate to setup
      sessionStorage.setItem("totp-uri", result.totpUri);
      sessionStorage.setItem("totp-email", email);
      router.push("/auth/totp-setup");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleWeb3Register() {
    if (!email || !publicKey || !signMessage) {
      toast.error("Please connect your wallet and enter email");
      return;
    }
    setIsLoading(true);
    try {
      const walletAddress = publicKey.toBase58();

      // 1. Get challenge from server
      const challenge = await authRepository.getChallenge("register", walletAddress, email);

      // 2. Sign the challenge message with wallet
      const messageBytes = new TextEncoder().encode(challenge.message);
      const signatureBytes = await signMessage(messageBytes);
      const signature = Buffer.from(signatureBytes).toString("hex");

      // 3. Get server cluster for network validation
      const networks = await authRepository.getNetworks();

      // 4. Register with signed challenge
      const result = await authRepository.registerWeb3({
        email,
        walletAddress,
        challengeId: challenge.challengeId,
        signature,
        cluster: networks.serverCluster,
      });
      setSession(result.token);

      // 5. Register on-chain user
      const nameHash = await computeNameHash(email);
      try {
        await userRepository.register(walletAddress, nameHash);
      } catch {
        // May already be registered
      }

      // 6. Auto-pass mock KYC for devnet
      try {
        await kycRepository.submitMockKyc(walletAddress);
      } catch {
        // KYC may already exist
      }

      await refreshUser();
      router.push("/dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-semibold">{t("auth.register.title")}</h2>
      </div>

      <AuthMethodTabs value={method} onValueChange={setMethod} />

      {method === "totp" ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t("auth.register.email")}</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alice@example.com"
              autoComplete="email"
            />
          </div>
          <Button
            className="w-full"
            onClick={handleTotpRegister}
            disabled={isLoading || !email}
          >
            {isLoading ? t("common.loading") : t("auth.register.submit")}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t("auth.register.email")}</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alice@example.com"
              autoComplete="email"
            />
          </div>
          <div className="flex justify-center">
            <WalletMultiButton />
          </div>
          {connected && publicKey && (
            <div className="space-y-2">
              <Label>{t("auth.web3.walletAddress")}</Label>
              <p className="rounded-md border bg-muted/50 p-2 font-mono text-xs break-all">
                {publicKey.toBase58()}
              </p>
            </div>
          )}
          <Button
            className="w-full"
            onClick={handleWeb3Register}
            disabled={isLoading || !email || !connected || !publicKey}
          >
            {isLoading ? t("common.loading") : t("auth.register.submit")}
          </Button>
        </div>
      )}

      <p className="text-center text-sm text-muted-foreground">
        {t("auth.register.hasAccount")}{" "}
        <a href="/auth/login" className="text-primary hover:underline">
          {t("auth.register.loginLink")}
        </a>
      </p>
    </div>
  );
}
