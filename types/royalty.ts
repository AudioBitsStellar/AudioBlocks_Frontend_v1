export const TOTAL_BASIS_POINTS = 10_000;

export interface RoyaltySplitEntry {
  recipient: string;
  basisPoints: number;
}

export interface RoyaltyValidationResult {
  valid: boolean;
  errors: string[];
  totalBasisPoints: number;
}
