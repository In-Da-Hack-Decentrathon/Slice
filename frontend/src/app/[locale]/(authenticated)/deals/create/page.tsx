"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import {
  AGREEMENT_TYPE_LABELS,
  type AgreementType,
  type Payment,
} from "@/domains/agreement/entities/agreement";
import {
  agreementRepository,
  type CreateDealInput,
} from "@/domains/agreement/repositories/agreement.repository";
import {
  ArrowLeftRight,
  Gift,
  ShoppingCart,
  Repeat,
  Send,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth/auth-context";
import { UserSearchDialog } from "@/domains/identity/components/user-search-dialog";
import type { User } from "@/domains/identity/entities/user";
import { Search } from "lucide-react";

const SELECTABLE_TYPES: AgreementType[] = [
  "direct_transfer",
  "barter",
  "temporary_exchange",
  "sale",
  "barter_with_surcharge",
  "gift",
];

const typeIcons: Partial<Record<AgreementType, typeof Send>> = {
  direct_transfer: Send,
  barter: ArrowLeftRight,
  temporary_exchange: Repeat,
  sale: ShoppingCart,
  barter_with_surcharge: DollarSign,
  gift: Gift,
};

const TOTAL_STEPS = 5;

const needsCounterpartyAsset: AgreementType[] = ["barter", "temporary_exchange", "barter_with_surcharge"];
const needsCounterpartyPayment: AgreementType[] = ["sale", "barter_with_surcharge"];

function buildCreateDealInput(
  dealType: AgreementType,
  partyA: string,
  assetA: string,
  assetB: string,
  partyB: string,
  solAmount: string,
  expiration: string,
): CreateDealInput {
  const noPay: Payment = { amount: "0", mint: null };
  const paymentA: Payment = noPay;
  let paymentB: Payment = noPay;
  if (needsCounterpartyPayment.includes(dealType) && solAmount.trim() !== "") {
    const sol = Number(solAmount);
    if (!Number.isFinite(sol) || sol < 0) {
      throw new Error("Invalid payment amount");
    }
    const lamports = BigInt(Math.floor(sol * 1e9)).toString();
    paymentB = { amount: lamports, mint: null };
  }
  return {
    agreementId: `deal_${Date.now()}`,
    agreementType: dealType,
    partyA,
    assetA: assetA.trim() || undefined,
    assetB: needsCounterpartyAsset.includes(dealType) ? (assetB.trim() || undefined) : undefined,
    partyB: partyB.trim() || undefined,
    paymentA,
    paymentB,
    expirationTime: new Date(expiration).toISOString(),
  };
}

export default function DealCreatePage() {
  const t = useTranslations();
  const router = useRouter();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const [dealType, setDealType] = useState<AgreementType | null>(null);
  const [assetA, setAssetA] = useState("");
  const [partyB, setPartyB] = useState("");
  const [userSearchOpen, setUserSearchOpen] = useState(false);
  const [assetB, setAssetB] = useState("");
  const [solAmount, setSolAmount] = useState("");
  const [expiration, setExpiration] = useState("");

  function canProceed(): boolean {
    if (step === 1) return dealType !== null;
    if (step === 2) return assetA.length > 0;
    if (step === 3) return true;
    if (step === 4) {
      if (!dealType) return false;
      if (needsCounterpartyAsset.includes(dealType) && !assetB) return false;
      if (needsCounterpartyPayment.includes(dealType) && !solAmount) return false;
      return true;
    }
    return expiration.length > 0;
  }

  async function handleSubmit() {
    if (!dealType || !user?.walletAddress) return;
    setIsLoading(true);
    try {
      const payload = buildCreateDealInput(
        dealType,
        user.walletAddress,
        assetA,
        assetB,
        partyB,
        solAmount,
        expiration,
      );
      const created = await agreementRepository.create(payload);
      toast.success(t("deal.create.submit"));
      router.push(`/deals/${created.agreementId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("deal.create.title")} />

      {/* Step indicator */}
      <div className="flex items-center gap-2">
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              i + 1 <= step ? "bg-primary" : "bg-muted",
            )}
          />
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        {t("deal.create.step", { current: step, total: TOTAL_STEPS })}
      </p>

      {/* Step 1: Deal Type — keyboard-accessible */}
      {step === 1 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label={t("deal.create.selectType")}>
          {SELECTABLE_TYPES.map((type) => {
            const { en, description } = AGREEMENT_TYPE_LABELS[type];
            const Icon = typeIcons[type] ?? Send;
            const selected = dealType === type;
            return (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setDealType(type)}
                className={cn(
                  "rounded-xl border bg-card p-4 text-left transition-all hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected && "ring-2 ring-primary border-primary",
                )}
              >
                <div className="flex items-center gap-3 pb-2">
                  <Icon className={cn("size-5", selected ? "text-primary" : "text-muted-foreground")} />
                  <span className="text-sm font-semibold">{en}</span>
                </div>
                <p className="text-xs text-muted-foreground">{description}</p>
              </button>
            );
          })}
        </div>
      )}

      {/* Step 2: Select Asset */}
      {step === 2 && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="space-y-2">
              <Label htmlFor="assetA">{t("deal.create.selectAsset")}</Label>
              <Input
                id="assetA"
                value={assetA}
                onChange={(e) => setAssetA(e.target.value)}
                placeholder="asset-001"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Counterparty */}
      {step === 3 && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="space-y-2">
              <Label htmlFor="partyB">{t("deal.create.counterparty")}</Label>
              <div className="flex gap-2">
                <Input
                  id="partyB"
                  value={partyB}
                  onChange={(e) => setPartyB(e.target.value)}
                  placeholder="9WzDXwBb..."
                  className="flex-1 font-mono text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setUserSearchOpen(true)}
                >
                  <Search className="mr-1 size-4" />
                  {t("userSearch.searchUser")}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                {t("deal.create.counterpartyDescription")}
              </p>
            </div>
            <UserSearchDialog
              open={userSearchOpen}
              onOpenChange={setUserSearchOpen}
              onSelect={(u: User) => setPartyB(u.wallet)}
              title={t("userSearch.searchUser")}
            />
          </CardContent>
        </Card>
      )}

      {/* Step 4: Counterparty Side (conditional) */}
      {step === 4 && dealType && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            {needsCounterpartyAsset.includes(dealType) && (
              <div className="space-y-2">
                <Label htmlFor="assetB">{t("deal.create.counterpartyAsset")}</Label>
                <Input
                  id="assetB"
                  value={assetB}
                  onChange={(e) => setAssetB(e.target.value)}
                  placeholder="asset-ext-001"
                />
              </div>
            )}
            {needsCounterpartyPayment.includes(dealType) && (
              <div className="space-y-2">
                <Label htmlFor="amount">{t("deal.create.amount")}</Label>
                <Input
                  id="amount"
                  type="number"
                  value={solAmount}
                  onChange={(e) => setSolAmount(e.target.value)}
                  placeholder="5.0"
                  step="0.01"
                  min="0"
                />
                <p className="text-xs text-muted-foreground" id="amount-hint">
                  {t("deal.create.amountHint")}
                </p>
              </div>
            )}
            {!needsCounterpartyAsset.includes(dealType) && !needsCounterpartyPayment.includes(dealType) && (
              <p className="text-sm text-muted-foreground">
                {t("deal.create.noPaymentRequired")}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 5: Expiration + Review */}
      {step === 5 && (
        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-4 pt-6">
              <div className="space-y-2">
                <Label htmlFor="expiration">{t("deal.create.expiration")}</Label>
                <Input
                  id="expiration"
                  type="datetime-local"
                  value={expiration}
                  onChange={(e) => setExpiration(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("deal.create.review")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("deal.create.type")}</span>
                <Badge variant="outline">{dealType && AGREEMENT_TYPE_LABELS[dealType].en}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("deal.create.asset")}</span>
                <span className="font-mono text-xs">{assetA}</span>
              </div>
              {partyB && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t("deal.create.counterparty")}</span>
                  <span className="font-mono text-xs">{partyB.slice(0, 8)}...</span>
                </div>
              )}
              {solAmount && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t("deal.create.payment")}</span>
                  <span>{Number(solAmount).toFixed(2)} SOL</span>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex items-center gap-2 rounded-md border border-warning/50 bg-warning/5 p-3 text-sm">
            <AlertTriangle className="size-4 shrink-0 text-warning" />
            <span>{t("deal.create.warning")}</span>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between pt-2">
        <Button
          variant="outline"
          onClick={() => setStep((s) => s - 1)}
          disabled={step === 1}
        >
          <ChevronLeft data-icon="inline-start" />
          {t("common.back")}
        </Button>

        {step < TOTAL_STEPS ? (
          <Button
            onClick={() => setStep((s) => s + 1)}
            disabled={!canProceed()}
          >
            {t("common.next")}
            <ChevronRight data-icon="inline-end" />
          </Button>
        ) : (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button disabled={!expiration || isLoading}>
                {isLoading ? t("common.loading") : t("deal.create.submit")}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("deal.create.submit")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("deal.create.warning")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                <AlertDialogAction onClick={handleSubmit}>
                  {t("common.confirm")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </div>
  );
}
