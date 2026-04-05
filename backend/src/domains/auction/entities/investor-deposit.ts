export interface InvestorDeposit {
  assetId: string;
  investor: string;
  amount: number;
  isClaimed: boolean;
  isRefunded: boolean;
}
