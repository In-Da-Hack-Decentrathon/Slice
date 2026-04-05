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
import { TotpCodeInput } from "@/domains/identity/components/totp-code-input";
import { useAuth } from "@/lib/auth/auth-context";
import { authRepository } from "@/domains/identity/repositories/auth.repository";
import type { AuthMethod } from "@/domains/identity/entities/user";
import { toast } from "sonner";

export function LoginForm() {
  const t = useTranslations();
  const router = useRouter();
  const { setSession, refreshUser } = useAuth();
  const { publicKey, signMessage, connected } = useWallet();
  const [method, setMethod] = useState<AuthMethod>("totp");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleTotpLogin() {
    if (!email || code.length !== 6) return;
    setIsLoading(true);
    try {
      const session = await authRepository.loginTotp(email, code);
      setSession(session.token);
      await refreshUser();
      router.push("/dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleWeb3Login() {
    if (!publicKey || !signMessage) {
      toast.error("Please connect your wallet first");
      return;
    }
    setIsLoading(true);
    try {
      const walletAddress = publicKey.toBase58();

      // 1. Get challenge from server
      const challenge = await authRepository.getChallenge("login", walletAddress);

      // 2. Sign the challenge message with wallet
      const messageBytes = new TextEncoder().encode(challenge.message);
      const signatureBytes = await signMessage(messageBytes);
      const signature = Buffer.from(signatureBytes).toString("hex");

      // 3. Get server cluster for network validation
      const networks = await authRepository.getNetworks();

      // 4. Login with signed challenge
      const session = await authRepository.loginWeb3({
        walletAddress,
        challengeId: challenge.challengeId,
        signature,
        cluster: networks.serverCluster,
      });
      setSession(session.token);
      await refreshUser();
      router.push("/dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-semibold">{t("auth.login.title")}</h2>
      </div>

      <AuthMethodTabs value={method} onValueChange={setMethod} />

      {method === "totp" ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t("auth.login.email")}</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alice@example.com"
              autoComplete="email"
            />
          </div>
          {email && (
            <div className="space-y-2">
              <Label>{t("auth.login.code")}</Label>
              <div className="flex justify-center">
                <TotpCodeInput
                  value={code}
                  onChange={setCode}
                  onComplete={() => handleTotpLogin()}
                  disabled={isLoading}
                />
              </div>
            </div>
          )}
          <Button
            className="w-full"
            onClick={handleTotpLogin}
            disabled={isLoading || !email || code.length !== 6}
          >
            {isLoading ? t("common.loading") : t("auth.login.submit")}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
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
            onClick={handleWeb3Login}
            disabled={isLoading || !connected || !publicKey}
          >
            {isLoading ? t("common.loading") : t("auth.login.submit")}
          </Button>
        </div>
      )}

      <p className="text-center text-sm text-muted-foreground">
        {t("auth.login.noAccount")}{" "}
        <a href="/auth/register" className="text-primary hover:underline">
          {t("auth.login.registerLink")}
        </a>
      </p>
    </div>
  );
}
