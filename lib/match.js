// Gift-exchange matching rules, shared by the server and its tests.
// Rules: nobody draws themselves, each person gives once and receives once,
// and no pick may leave a later person with nobody valid to draw.

/** Can every remaining giver get a distinct receiver who isn't themselves? */
export function canMatch(givers, receivers) {
  if (givers.length === 0) return true;
  const [giver, ...rest] = givers;
  return receivers.some((r, i) =>
    r !== giver && canMatch(rest, [...receivers.slice(0, i), ...receivers.slice(i + 1)])
  );
}

/**
 * Receivers this giver may draw without dead-ending anyone after them.
 * @param {string} giverId
 * @param {string[]} ids - everyone in the exchange
 * @param {{giver_id: string, receiver_id: string}[]} picks - picks made so far
 */
export function validReceivers(giverId, ids, picks) {
  const taken = new Set(picks.map(a => a.receiver_id));
  const gave = new Set(picks.map(a => a.giver_id));
  const pendingGivers = ids.filter(id => !gave.has(id) && id !== giverId);
  const needGift = ids.filter(id => !taken.has(id));
  return needGift.filter(r =>
    r !== giverId && canMatch(pendingGivers, needGift.filter(id => id !== r))
  );
}
