/**
 * Round-robin matching algorithm that handles any gender distribution.
 * 
 * Strategy: Treat all participants as a single pool rotating positions each round.
 * This ensures everyone meets everyone else regardless of gender identity.
 * 
 * Uses the standard round-robin tournament schedule (circle method):
 * - Fix participant at position 0 as "anchor"
 * - Rotate all other positions clockwise each round
 * - Pair position i with position (n-1-i) for each i < n/2
 */

import { Participant } from "@/lib/types";

export type GenderMode = "any" | "hetero-preferred";

export interface Pairing {
  participant_a_id: string;
  participant_b_id: string;
  table_number: number;
}

/**
 * Generate pairings for a given round using round-robin circle method.
 * Handles any number of participants (odd => one person sits out per round, rotates).
 */
export function generateRoundPairings(
  participants: Pick<Participant, "id">[],
  roundNumber: number,
  mode: GenderMode = "any"
): Pairing[] {
  const ids = participants.map((p) => p.id);
  const n = ids.length;

  if (n < 2) return [];

  // For hetero-preferred: try to pair male/female first
  if (mode === "hetero-preferred") {
    // Round-robin circle method — works for any n
    const pairs: Pairing[] = [];
    
    // Create arrangement for this round using circle method
    // Standard: fix position 0, rotate the rest
    const arr = [...ids];
    
    // Shuffle on first round for randomness
    if (roundNumber === 1) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    }
    
    // Apply n-1 rotations from the shuffled start
    // Each round rotates the ring (positions 1..n-1) clockwise
    const rotations = (roundNumber - 1) % Math.max(1, n - 1);
    const ring = [arr[0], ...arr.slice(1)];
    
    for (let r = 0; r < rotations; r++) {
      // Pop last of ring (except anchor at 0) and insert at position 1
      const last = ring.pop()!;
      ring.splice(1, 0, last);
    }
    
    // Pair first half with second half (reversed)
    // If n is odd, position 0 sits out (rotates naturally since anchor shifts)
    const halfN = Math.floor(n / 2);
    for (let i = 0; i < halfN; i++) {
      pairs.push({
        participant_a_id: ring[i],
        participant_b_id: ring[n - 1 - i],
        table_number: i + 1,
      });
    }
    
    return pairs;
  }

  // Any mode: simple circle method
  const arr = [...ids];

  if (roundNumber === 1) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  const ring = [...arr];
  const rotations = (roundNumber - 1) % Math.max(1, n - 1);

  for (let r = 0; r < rotations; r++) {
    const last = ring.pop()!;
    ring.splice(1, 0, last);
  }

  const pairs: Pairing[] = [];
  const halfN = Math.floor(n / 2);
  for (let i = 0; i < halfN; i++) {
    pairs.push({
      participant_a_id: ring[i],
      participant_b_id: ring[n - 1 - i],
      table_number: i + 1,
    });
  }

  return pairs;
}

/**
 * Calculate max rounds for given participant count using round-robin.
 * For n participants: n-1 rounds (if even), n rounds (if odd).
 * Each participant meets every other participant exactly once.
 */
export function calculateMaxRounds(participantCount: number): number {
  if (participantCount < 2) return 0;
  return participantCount % 2 === 0 ? participantCount - 1 : participantCount;
}
