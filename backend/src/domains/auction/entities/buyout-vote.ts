export interface BuyoutVote {
  assetId: string;
  buyoutId: string;
  voter: string;
  approve: boolean;
  weight: number;
}
