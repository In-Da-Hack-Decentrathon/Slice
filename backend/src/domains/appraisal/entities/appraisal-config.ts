export interface AppraisalConfig {
  authority: string;
  minStakeLamports: number;
  outlierThresholdBps: number;
  slashRateBps: number;
  revealWindowSeconds: number;
}
