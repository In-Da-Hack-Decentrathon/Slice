"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CopyButton } from "@/components/ui/copy-button";
import { explorerRepository } from "@/domains/explorer/repositories/explorer.repository";
import type { ExplorerNode, NodeType } from "@/domains/explorer/entities/explorer";
import {
  Search,
  User,
  Package,
  Handshake,
  Vote,
  Vault,
  TrendingUp,
  Gavel,
  BarChart3,
  Shield,
  Star,
  FileCheck,
  Scale,
  Store,
  CheckCircle2,
  Coins,
  ChevronRight,
  ChevronDown,
  Link2,
  CircleDot,
  type LucideIcon,
} from "lucide-react";

// ── Node type config ──

const NODE_META: Record<string, { icon: LucideIcon; color: string; label: string }> = {
  user:              { icon: User,         color: "text-primary",            label: "User" },
  asset:             { icon: Package,      color: "text-solana",             label: "Asset" },
  agreement:         { icon: Handshake,    color: "text-success",            label: "Agreement" },
  vote:              { icon: Vote,         color: "text-warning",            label: "Vote" },
  vault:             { icon: Vault,        color: "text-primary",            label: "Vault" },
  campaign:          { icon: TrendingUp,   color: "text-success",            label: "Campaign" },
  buyout:            { icon: Gavel,        color: "text-warning",            label: "Buyout" },
  market:            { icon: Store,        color: "text-solana",             label: "Market" },
  notary_round:      { icon: Scale,        color: "text-warning",            label: "Notary Round" },
  legal_task:        { icon: FileCheck,    color: "text-success",            label: "Legal Task" },
  appraisal:         { icon: BarChart3,    color: "text-primary",            label: "Appraisal" },
  kyc:               { icon: Shield,       color: "text-success",            label: "KYC" },
  reputation:        { icon: Star,         color: "text-warning",            label: "Reputation" },
  verification:      { icon: CheckCircle2, color: "text-success",            label: "Verification" },
  settlement_batch:  { icon: Coins,        color: "text-primary",            label: "Settlement" },
  buyout_vote:       { icon: Vote,         color: "text-warning",            label: "Buyout Vote" },
  investor_deposit:  { icon: Coins,        color: "text-solana",             label: "Deposit" },
  appraisal_commit:  { icon: BarChart3,    color: "text-primary",            label: "Commitment" },
};

const FALLBACK_META = { icon: CircleDot, color: "text-muted-foreground", label: "Unknown" };

// ── Helpers ──

function sol(lamports: unknown): string {
  const n = Number(lamports);
  return isNaN(n) ? "0" : (n / 1e9).toFixed(4);
}

function trunc(s: unknown): string {
  if (!s || typeof s !== "string") return "—";
  return s.length > 16 ? `${s.slice(0, 6)}…${s.slice(-4)}` : s;
}

function isExplorerNode(v: unknown): v is ExplorerNode {
  return !!v && typeof v === "object" && "type" in v;
}

// ── Page ──

export default function ExplorerPage() {
  const t = useTranslations("explorer");
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(initialQ);
  const [depth, setDepth] = useState(3);
  const [rawResult, setRawResult] = useState<unknown>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const doSearch = useCallback(async (q: string, d: number) => {
    if (!q.trim()) return;
    setIsLoading(true);
    setError(null);
    setRawResult(undefined);
    try {
      const res = await explorerRepository.search(q.trim(), d);
      setRawResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("searchFailed"));
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (initialQ) void doSearch(initialQ, depth);
  }, [initialQ]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    void doSearch(query, depth);
  }

  // Parse result — handle both { data: ExplorerNode, searchType } and raw object
  const parsed = rawResult as Record<string, unknown> | undefined;
  const searchType = (parsed?.searchType as string) ?? "";
  const rootNode = parsed?.data;

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("placeholder")}
                className="pl-9 font-mono text-sm"
              />
            </div>
            <div className="flex gap-2">
              <Input
                type="number"
                min={1}
                max={100}
                value={depth}
                onChange={(e) => setDepth(Number(e.target.value))}
                className="w-20"
                title={t("depth")}
              />
              <Button type="submit" disabled={isLoading || !query.trim()}>
                {isLoading ? "..." : t("search")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="ml-6 h-20 rounded-xl" />
          <Skeleton className="ml-12 h-16 rounded-xl" />
        </div>
      )}

      {error && (
        <Card className="border-destructive/30">
          <CardContent className="pt-6 text-center text-sm text-destructive">{error}</CardContent>
        </Card>
      )}

      {rawResult !== undefined && !isLoading && rootNode === null && (
        <Card>
          <CardContent className="py-12 text-center">
            <Search className="mx-auto size-10 text-muted-foreground/30" />
            <p className="mt-3 text-sm text-muted-foreground">{t("notFound")}</p>
          </CardContent>
        </Card>
      )}

      {rawResult !== undefined && !isLoading && rootNode != null && (
        <div className="space-y-2">
          {searchType && (
            <Badge variant="outline">{t("foundAs")} {searchType}</Badge>
          )}
          {isExplorerNode(rootNode) ? (
            <NodeTree node={rootNode} level={0} />
          ) : (
            <RawJson data={rootNode} />
          )}
        </div>
      )}
    </div>
  );
}

// ── Tree Node ──

function NodeTree({ node, level }: { node: ExplorerNode; level: number }) {
  const [expanded, setExpanded] = useState(level < 2);
  const meta = NODE_META[node.type] ?? FALLBACK_META;
  const Icon = meta.icon;
  const data = (node.data ?? {}) as Record<string, unknown>;
  const id = node.id ?? "";
  const related = node.related ?? [];
  const isRef = !!data._ref;
  const isNotFound = !!data._notFound;
  const hasChildren = related.length > 0;

  return (
    <div className={level > 0 ? "ml-4 border-l border-border pl-3" : ""}>
      <button
        type="button"
        onClick={() => (hasChildren || !isRef) && setExpanded((v) => !v)}
        className="flex w-full items-start gap-2.5 rounded-lg border bg-card p-3 text-left transition-colors hover:bg-muted/50"
      >
        {/* Expand toggle */}
        <span className="mt-0.5 shrink-0">
          {hasChildren ? (
            expanded ? <ChevronDown className="size-4 text-muted-foreground" /> : <ChevronRight className="size-4 text-muted-foreground" />
          ) : (
            <span className="size-4 inline-block" />
          )}
        </span>

        <Icon className={`mt-0.5 size-4 shrink-0 ${meta.color}`} />

        <div className="min-w-0 flex-1">
          {/* Header: type badge + summary */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="text-xs">{meta.label}</Badge>
            {isRef && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Link2 className="size-3" /> ref
              </span>
            )}
            {isNotFound && (
              <Badge variant="destructive" className="text-xs">not found</Badge>
            )}
            <span className="text-sm font-medium">{getTitle(node)}</span>
          </div>

          {/* Data fields */}
          {!isRef && !isNotFound && expanded && (
            <div className="mt-2">
              <NodeFields type={node.type} data={data} />
            </div>
          )}
        </div>

        {/* ID */}
        {id && (
          <div className="mt-0.5 flex shrink-0 items-center gap-1">
            <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
              {trunc(id)}
            </span>
            <CopyButton text={id} />
          </div>
        )}
      </button>

      {/* Children */}
      {expanded && hasChildren && (
        <div className="mt-1 space-y-1">
          {related.map((child, i) => (
            <NodeTree key={`${child.type}-${child.id}-${i}`} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Node title (one-liner) ──

function getTitle(node: ExplorerNode): string {
  const d = (node.data ?? {}) as Record<string, unknown>;
  if (d._ref || d._notFound) return node.id ?? "";

  switch (node.type) {
    case "user":             return (d.name as string) || (d.wallet as string) || "";
    case "asset":            return (d.description as string) || (d.assetId as string) || "";
    case "agreement":        return `${d.agreementType ?? ""} · ${d.status ?? ""}`;
    case "vote":             return `${d.approve ? "✓" : "✗"} ${trunc(d.voter)}`;
    case "vault":            return `${d.totalSupply ?? 0} tokens · ${d.status ?? ""}`;
    case "campaign":         return `${d.status ?? ""} · ${sol(d.totalRaised)}/${sol(d.fundingTarget)} SOL`;
    case "buyout":           return `${d.status ?? ""} · ${d.offerPerToken ?? 0}/token`;
    case "market":           return d.paused ? "paused" : "active";
    case "notary_round":     return `${d.roundType === 0 ? "PreCheck" : "PostCheck"} · ${d.status ?? ""}`;
    case "legal_task":       return String(d.status ?? "");
    case "appraisal":        return `${d.status ?? ""} · ${d.medianPrice ? `${sol(d.medianPrice)} SOL` : "pending"}`;
    case "kyc":              return `Provider ${d.provider ?? "?"} · ${d.isValid ? "valid" : "invalid"}`;
    case "reputation":       return `Score ${d.ratingScore ?? 0} · ${d.successfulDeals ?? 0} deals`;
    case "verification":     return trunc(d.verifierWallet);
    case "buyout_vote":      return `${d.approve ? "✓" : "✗"} ${trunc(d.voter)}`;
    case "investor_deposit": return `${sol(d.amount)} SOL · ${trunc(d.investor)}`;
    case "appraisal_commit": return `${d.revealed ? "revealed" : "committed"} · ${trunc(d.appraiser)}`;
    case "settlement_batch": return `${d.tradesCount ?? 0} trades · ${d.status ?? ""}`;
    default:                 return node.id ?? "";
  }
}

// ── Typed field rendering ──

function NodeFields({ type, data }: { type: NodeType; data: Record<string, unknown> }) {
  switch (type) {
    case "user":
      return <Fields data={data} keys={["wallet", "name", "role", "createdAt"]} />;
    case "asset":
      return <Fields data={data} keys={["assetId", "status", "publicationStatus", "currentOwner", "verificationCount", "verificationThreshold", "minimumPrice", "totalSupply", "fundingTarget"]} lamports={["minimumPrice", "fundingTarget"]} photos={data.photos as string[] | undefined} characteristics={data.characteristics as Record<string, string> | undefined} />;
    case "agreement":
      return <Fields data={data} keys={["agreementId", "agreementType", "status", "partyA", "partyB", "expirationTime"]} payments={[["paymentA", data.paymentA], ["paymentB", data.paymentB]]} />;
    case "vote":
      return <Fields data={data} keys={["voter", "approve", "votedAt"]} />;
    case "vault":
      return <Fields data={data} keys={["fractionMint", "totalSupply", "tokenPriceLamports", "status"]} lamports={["tokenPriceLamports"]} />;
    case "campaign":
      return <Fields data={data} keys={["status", "endTime", "fundingTarget", "totalRaised", "paymentMint"]} lamports={["fundingTarget", "totalRaised"]} />;
    case "buyout":
      return <Fields data={data} keys={["buyoutId", "proposer", "offerPerToken", "voteDeadline", "quorumBps", "acceptWeighted", "rejectWeighted", "status"]} />;
    case "market":
      return <Fields data={data} keys={["fractionMint", "quoteMint", "settlementAuthority", "paused"]} />;
    case "notary_round":
      return <Fields data={data} keys={["roundType", "status", "requiredVotes", "quorumBps", "deadline", "totalWeight", "acceptWeight"]} />;
    case "legal_task":
      return <Fields data={data} keys={["status", "lawyer", "deadline", "spvDocumentHash"]} />;
    case "appraisal":
      return <Fields data={data} keys={["status", "requiredAppraisals", "commitDeadline", "revealDeadline", "medianPrice", "minFractionHolders"]} lamports={["medianPrice"]} />;
    case "kyc":
      return <Fields data={data} keys={["provider", "isValid", "expiresAt"]} />;
    case "reputation":
      return <Fields data={data} keys={["ratingScore", "successfulDeals", "failedDeals", "totalVotesCast", "stakeLamports"]} lamports={["stakeLamports"]} />;
    case "verification":
      return <Fields data={data} keys={["verifierWallet", "index", "createdAt"]} />;
    case "buyout_vote":
      return <Fields data={data} keys={["voter", "approve", "weight"]} />;
    case "investor_deposit":
      return <Fields data={data} keys={["investor", "amount", "isClaimed", "isRefunded"]} lamports={["amount"]} />;
    case "appraisal_commit":
      return <Fields data={data} keys={["appraiser", "revealed", "revealedPrice", "stakeLamports"]} lamports={["revealedPrice", "stakeLamports"]} />;
    default:
      return <RawJson data={data} />;
  }
}

// ── Generic field renderer ──

function Fields({
  data,
  keys,
  lamports = [],
  payments,
  photos,
  characteristics,
}: {
  data: Record<string, unknown>;
  keys: string[];
  lamports?: string[];
  payments?: [string, unknown][];
  photos?: string[];
  characteristics?: Record<string, string>;
}) {
  return (
    <div className="space-y-1.5">
      <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
        {keys.map((key) => {
          const val = data[key];
          if (val === undefined || val === null) return null;
          return (
            <div key={key} className="flex items-baseline gap-1.5 text-xs">
              <span className="shrink-0 text-muted-foreground">{key}</span>
              <span className="ml-auto font-mono text-right">
                {lamports.includes(key) ? `${sol(val)} SOL` : formatVal(val)}
              </span>
            </div>
          );
        })}
      </div>

      {payments?.map(([label, pay]) => {
        if (!pay || typeof pay !== "object") return null;
        const p = pay as { amount?: string; mint?: string | null };
        return (
          <div key={label} className="flex items-baseline gap-1.5 text-xs">
            <span className="shrink-0 text-muted-foreground">{label}</span>
            <span className="ml-auto font-mono">{p.amount ?? "0"} {p.mint ? trunc(p.mint) : "SOL"}</span>
          </div>
        );
      })}

      {photos && photos.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pt-1">
          {photos.slice(0, 4).map((url, i) => (
            <img key={i} src={url} alt="" className="size-12 shrink-0 rounded object-cover" />
          ))}
          {photos.length > 4 && (
            <span className="flex size-12 items-center justify-center rounded bg-muted text-xs text-muted-foreground">
              +{photos.length - 4}
            </span>
          )}
        </div>
      )}

      {characteristics && Object.keys(characteristics).length > 0 && (
        <div className="flex flex-wrap gap-1 pt-1">
          {Object.entries(characteristics).map(([k, v]) => (
            <span key={k} className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
              {k}: {v}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function formatVal(val: unknown): string {
  if (typeof val === "boolean") return val ? "✓" : "✗";
  if (typeof val === "number") return String(val);
  const s = String(val);
  return s.length > 24 ? `${s.slice(0, 10)}…${s.slice(-6)}` : s;
}

// ── Fallback raw JSON ──

function RawJson({ data }: { data: unknown }) {
  return (
    <Card>
      <CardContent className="pt-4">
        <pre className="max-h-96 overflow-auto text-xs font-mono">
          {JSON.stringify(data, null, 2)}
        </pre>
      </CardContent>
    </Card>
  );
}
