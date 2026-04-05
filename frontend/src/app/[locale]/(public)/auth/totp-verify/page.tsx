"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { AuthLayout } from "@/components/layout/auth-layout";
import { TotpCodeInput } from "@/domains/identity/components/totp-code-input";
import { useAuth } from "@/lib/auth/auth-context";
import { authRepository } from "@/domains/identity/repositories/auth.repository";
import { userRepository } from "@/domains/identity/repositories/user.repository";
import { kycRepository } from "@/domains/identity/repositories/kyc.repository";
import { toast } from "sonner";
import { computeNameHash } from "@/lib/crypto/hash";

export default function TotpVerifyPage() {
  const t = useTranslations();
  const router = useRouter();
  const { setSession, refreshUser } = useAuth();
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const storedEmail = sessionStorage.getItem("totp-email");
    if (!storedEmail) {
      router.push("/auth/register");
      return;
    }
    setEmail(storedEmail);
  }, [router]);

  async function handleVerify(verifyCode: string) {
    if (!email) return;
    setIsLoading(true);
    try {
      const session = await authRepository.verifyTotp(email, verifyCode);
      setSession(session.token);
      sessionStorage.removeItem("totp-uri");
      sessionStorage.removeItem("totp-email");
      const account = await authRepository.getMe();

      // Register on-chain user with nameHash derived from email
      const nameHash = await computeNameHash(email);
      try {
        await userRepository.register(account.walletAddress, nameHash);
      } catch {
        // May already be registered — ignore conflict
      }

      // Auto-pass mock KYC for devnet
      try {
        await kycRepository.submitMockKyc(account.walletAddress);
      } catch {
        // KYC may already exist — ignore
      }

      await refreshUser();
      router.push("/dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification failed");
      setCode("");
    } finally {
      setIsLoading(false);
    }
  }

  if (!email) return null;

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-xl font-semibold">{t("auth.totp.verifyTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("auth.totp.enterCode")}
          </p>
        </div>
        <div className="flex justify-center">
          <TotpCodeInput
            value={code}
            onChange={setCode}
            onComplete={handleVerify}
            disabled={isLoading}
          />
        </div>
      </div>
    </AuthLayout>
  );
}
