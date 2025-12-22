import type { Participant } from '../types';

/**
 * Checks if a valid assignment configuration exists for the remaining people.
 * Uses recursive backtracking to verify if a perfect matching is possible
 * where no one picks themselves.
 */
function canMatch(givers: string[], receivers: string[]): boolean {
    if (givers.length === 0) return true;

    // Optimize: Sort by most constrained? No need for N=5.

    // Pick the first giver to try and match
    const currentGiver = givers[0];
    const remainingGivers = givers.slice(1);

    // Try all valid receivers for this giver
    for (let i = 0; i < receivers.length; i++) {
        const candidate = receivers[i];

        // Basic Rule: Cannot pick self
        if (candidate === currentGiver) continue;

        // If valid, recursively check if the REST can be matched
        const remainingReceivers = [...receivers.slice(0, i), ...receivers.slice(i + 1)];
        if (canMatch(remainingGivers, remainingReceivers)) {
            return true; // Found a working path
        }
    }

    // If we tried all candidates for currentGiver and none worked for the group
    return false;
}

/**
 * Filters the list of candidates to ensure that picking one doesn't cause a deadlock later.
 * 
 * @param currentGiverId - The ID of the person currently spinning
 * @param allParticipants - List of all family members
 * @param existingAssignments - List of who has already been assigned {giver_id, receiver_id}
 * @returns List of safe candidates to pick from
 */
export function getValidCandidates(
    currentGiverId: string,
    allParticipants: Participant[],
    existingAssignments: { giver_id: string, receiver_id: string }[]
): Participant[] {

    // 1. Identify who is unavailable (already received a gift)
    const takenReceiverIds = new Set(existingAssignments.map(a => a.receiver_id));

    // 2. Identify who still needs to give a gift (excluding current giver)
    const assignedGiverIds = new Set(existingAssignments.map(a => a.giver_id));
    const pendingGiverIds = allParticipants
        .map(p => p.id)
        .filter(id => !assignedGiverIds.has(id) && id !== currentGiverId);

    // 3. Initial Candidate List: All participants who haven't received yet AND aren't me
    const potentialCandidates = allParticipants.filter(p => {
        if (p.id === currentGiverId) return false; // Can't pick self
        if (takenReceiverIds.has(p.id)) return false; // Already taken
        return true;
    });

    // 4. Deadlock Prevention Check

    // Who needs a gift globally? (Everyone who hasn't received one yet)
    // NOTE: This includes 'currentGiverId' because although they are giving now,
    // they still need to *receive* a gift from someone else later (if they haven't already).
    const allNeedsGiftIds = allParticipants
        .filter(p => !takenReceiverIds.has(p.id))
        .map(p => p.id);

    const validCandidates = potentialCandidates.filter(candidate => {
        // Simulation:
        // We pick 'candidate'.
        // The remaining pool of VALID receivers for the OTHER givers is:
        // All who need a gift MINUS the one we just picked.

        const remainingReceiversIds = allNeedsGiftIds.filter(id => id !== candidate.id);

        return canMatch(pendingGiverIds, remainingReceiversIds);
    });

    return validCandidates;
}
