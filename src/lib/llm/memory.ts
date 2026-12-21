/*
 * How much room the numbers of a model take (docs/curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md §7). One sum for LLM21 and LLM23, so both say the same:
 * weights of few bits are stored in groups, and every group has a factor of its own.
 */
/** 1 GB is taken as 10⁹ bytes. */
export const GB = 1e9;
export interface Packing { bits: number; /** Weights in a group, and the bits of its factor; left out where a number needs no factor (FP16). */ group?: number; factorBits?: number }
/** Bits a weight really takes, its share of the factor too. */
export const bitsEach = (p: Packing) => p.bits + (p.group && p.factorBits ? p.factorBits / p.group : 0);
export const bytesOf = (count: number, p: Packing) => count * bitsEach(p) / 8;
export const FP16: Packing = { bits: 16 };
/** 4 bits, with a 16-bit factor for every 32 weights. */
export const FOUR_BITS: Packing = { bits: 4, group: 32, factorBits: 16 };
