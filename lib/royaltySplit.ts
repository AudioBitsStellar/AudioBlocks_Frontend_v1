import {
  TOTAL_BASIS_POINTS,
  type RoyaltySplitEntry,
  type RoyaltyValidationResult,
} from '@/types/royalty';

const STELLAR_ADDRESS_PATTERN = /^G[A-Z2-7]{55}$/;

/**
 * Contract-level invariants for a royalty split configuration (#417).
 * Every recipient must be a unique Stellar public key, every share must be a
 * positive integer in basis points, and the total must equal 10,000 (100%).
 */
export function validateRoyaltySplit(entries: RoyaltySplitEntry[]): RoyaltyValidationResult {
  const errors: string[] = [];
  const seen = new Set<string>();
  let totalBasisPoints = 0;

  if (!Array.isArray(entries) || entries.length === 0) {
    return {
      valid: false,
      errors: ['Add at least one recipient to the royalty split.'],
      totalBasisPoints: 0,
    };
  }

  for (const entry of entries) {
    const recipient = entry.recipient.trim();
    if (!STELLAR_ADDRESS_PATTERN.test(recipient)) {
      errors.push(`Invalid Stellar recipient address: ${recipient || '(empty)'}`);
    } else if (seen.has(recipient)) {
      errors.push(`Duplicate recipient address: ${recipient}`);
    } else {
      seen.add(recipient);
    }

    if (!Number.isInteger(entry.basisPoints) || entry.basisPoints <= 0) {
      errors.push(`Basis points for ${recipient || 'recipient'} must be a positive integer.`);
    } else {
      totalBasisPoints += entry.basisPoints;
    }
  }

  if (totalBasisPoints !== TOTAL_BASIS_POINTS) {
    errors.push(
      `Total basis points must equal ${TOTAL_BASIS_POINTS} (currently ${totalBasisPoints}).`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    totalBasisPoints,
  };
}
