// Turning EMCON off at a core, for every test that has to send. Each start of a core is in EMCON, and its release has
// two steps (the core's docs/api.md, "emcon"): the question, then the y to exactly the facts it named. When a message
// or a mode moves in between, the core asks again, so the y goes to the new question.

type Reply = Record<string, unknown>;

/** `emcon` is one emcon request to the core, with these fields. Throws unless the core says EMCON is off. */
export async function releaseEmcon(emcon: (fields: Record<string, string>) => Promise<Reply>): Promise<void> {
  let r = await emcon({ on: 'N' });
  for (let n = 0; r.released === false && n < 10; n++) r = await emcon({ on: 'N', prepare_id: String(r.prepare_id), confirm: 'Y' });
  // In training `emcon` is the real station's; the one released is the practice station.
  if (r.ok !== true || (r.training === true ? r.practice_emcon : r.emcon) !== false) throw new Error(`EMCON is not off: ${JSON.stringify(r)}`);
}
