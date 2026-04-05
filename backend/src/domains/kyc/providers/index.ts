import { KycProvider } from "../../../shared/types";
import type { IKycProvider } from "./provider";
import { MockKycProvider } from "./mock.provider";
import { ComingSoonProvider } from "./coming-soon.provider";

const providers = new Map<KycProvider, IKycProvider>([
  [KycProvider.Mock, new MockKycProvider()],
  [KycProvider.Sumsub, new ComingSoonProvider(KycProvider.Sumsub, "Sumsub")],
  [KycProvider.BinanceKyc, new ComingSoonProvider(KycProvider.BinanceKyc, "Binance KYC")],
  [KycProvider.Civic, new ComingSoonProvider(KycProvider.Civic, "Civic")],
]);

export function getKycProvider(provider: KycProvider): IKycProvider {
  const p = providers.get(provider);
  if (!p) throw new Error(`Unknown KYC provider: ${provider}`);
  return p;
}

export function listKycProviders(): Array<{ provider: KycProvider; name: string; enabled: boolean }> {
  return [...providers.values()].map((p) => ({
    provider: p.provider,
    name: p.name,
    enabled: p.enabled,
  }));
}
