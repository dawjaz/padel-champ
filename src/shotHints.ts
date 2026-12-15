/** DRAFT (item 8 of the post-test list): one short line under each shot name in the shot menu, in plain words for players who do not know padel. */
export const SHOT_HINT: Record<string, string> = {
  rally_lob: 'high and deep, safe', lob: 'high and deep, safe',
  rally_chiquita: 'soft at their feet', chiquita: 'soft, low and short',
  bajada_slow: 'slow, low rebound', bloqueo: 'soft, safe block', contrapared: 'via your own glass',
  bounce_shot: 'drive after bounce', flat: 'fast and flat', volley: 'attack out of the air', dejada: 'drop shot',
  bandeja: 'controlled overhead', vibora: 'spin overhead', rulo: 'heavy topspin', smash_x3: 'hard off the back glass', smash_x4: 'out over the fence', bajada_fast: 'hard, risky overhead',
  hard_glass: 'fast, risky', spin_glass: 'spin, safer', at_opponent: 'cramps the return', t_serve: 'safe and free',
};

/** DRAFT shot guide: whether the first tap on a shot only previews it (`?guide=0` switches it off while testing). */
export function guideOn(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('guide') !== '0';
  } catch {
    return true;
  }
}

/** One plain sentence per shot for someone who has never seen padel. */
export const GUIDE_TEXT: Record<string, string> = {
  rally_lob: 'a high ball over their heads, to push them back. Safe.', lob: 'a high ball over their heads, to push them back. Safe.',
  rally_chiquita: 'a soft ball to their feet, hard to attack.', chiquita: 'a soft ball to their feet, hard to attack.',
  flat: 'a fast, flat drive. Quick, but easy to return.', volley: 'hit it out of the air, before it bounces. Attack!',
  dejada: 'a drop shot: barely over the net, they must run.', bandeja: 'a controlled overhead: keeps you at the net.',
  vibora: 'a spinning overhead: it bites and swerves off the glass.', rulo: 'heavy topspin to the fence, then it jumps away.',
  smash_x3: 'a hard smash that leaves off the back glass.', smash_x4: 'a smash out over the fence: a winner.',
};
