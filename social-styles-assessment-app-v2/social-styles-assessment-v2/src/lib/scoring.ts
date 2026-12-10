/**
 * Scoring for the Social Styles assessment (source: the provided .docx).
 *
 * - Every question is a pair of statements; each statement carries one letter (T, A, E or C).
 * - Choosing a statement scores +1 for its letter. 30 questions => T+A = 15 and C+E = 15 (15 pairs each).
 * - The worksheet plots T/A on the horizontal axis and C/E on the vertical axis. The four quadrants are:
 *     Analytical = A + C    Driving = T + C    Amiable = A + E    Expressive = T + E
 * - Pie distribution: each quadrant's value is the sum of its two letters, as a share of all four
 *   (the four values always add up to 60). Because 15 is odd, T≠A and C≠E always, so the largest
 *   slice is also the single dominant quadrant on the worksheet.
 *
 * The authoritative score is computed in the database (submit_assessment); this module mirrors it
 * for display and tests.
 */
export type Letter = 'T' | 'A' | 'E' | 'C';
export type Scores = Record<Letter, number>;
export type QuadrantKey = 'analytical' | 'driving' | 'amiable' | 'expressive';

export const LETTERS: Letter[] = ['T', 'A', 'E', 'C'];

export const QUADRANTS: { key: QuadrantKey; letters: [Letter, Letter] }[] = [
  { key: 'analytical', letters: ['A', 'C'] },
  { key: 'driving', letters: ['T', 'C'] },
  { key: 'amiable', letters: ['A', 'E'] },
  { key: 'expressive', letters: ['T', 'E'] },
];

export function scoreLetters(letters: Letter[]): Scores {
  const s: Scores = { T: 0, A: 0, E: 0, C: 0 };
  for (const l of letters) s[l] += 1;
  return s;
}

export function quadrantDistribution(s: Scores) {
  const rows = QUADRANTS.map((q) => ({
    key: q.key,
    letters: q.letters,
    value: s[q.letters[0]] + s[q.letters[1]],
  }));
  const total = rows.reduce((n, r) => n + r.value, 0);
  return rows.map((r) => ({ ...r, percent: total === 0 ? 0 : (r.value / total) * 100 }));
}

export function dominantQuadrant(s: Scores): QuadrantKey {
  const assertiveness: Letter = s.T > s.A ? 'T' : 'A';
  const responsiveness: Letter = s.C > s.E ? 'C' : 'E';
  const hit = QUADRANTS.find((q) => q.letters.includes(assertiveness) && q.letters.includes(responsiveness));
  return hit!.key;
}
