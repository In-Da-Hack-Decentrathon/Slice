/**
 * Format lamports as SOL with 2 decimal places.
 * @example formatSol(5000000000) → "5.00 SOL"
 */
export function formatSol(lamports: number): string {
  return `${(lamports / 1e9).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} SOL`;
}

/**
 * Format a token amount with optional decimals.
 * @example formatToken(1000000) → "1,000,000"
 */
export function formatToken(amount: number, decimals = 0): string {
  return (amount / 10 ** decimals).toLocaleString();
}
