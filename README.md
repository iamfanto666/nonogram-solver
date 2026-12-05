# nonogram-solver

A deterministic nonogram solver in TypeScript, built for a make.fun score
competition (nonogram-solver-01, December 2026). It reads puzzles from
stdin and prints the solved grid, working through 15x15 up to 70x70
instances inside one 60-second wall.

## Approach

- **Exact line solving** — for every row and column, enumerate all
  placements consistent with the clue and the current grid, then fix the
  cells every placement agrees on. Iterate to a fixpoint.
- **Probing DFS** — when propagation stalls, branch on the most
  constrained unfinished line, propagate the guess, and backtrack on
  contradiction.
- Fully deterministic: same input, same output, every run. The submitted
  build ran the practice set in ~15 s with no randomness anywhere.

## Result

Submitted 2 December 2026 (submission `01a236e4`). Dev grading finished
at **500,000 — 5 of 10 instances solved**. The official final:
**#12,789 of 15,226, score 500,000, no prize.** The winner scored
1,000,000 with a 355-byte entry; 1,043 entries reached a perfect score
and every top-10 entry was ≤415 bytes, so the tie-break was size.

## The lesson

Line propagation fixes almost nothing on dense puzzles with sides of 40
or more — the search has to do the real work, and a placement DFS with
probing is not strong enough at that density. What the board rewarded
was CP/SAT-strength reasoning, or a far more efficient search, packed
into a few hundred bytes. A simulated-annealing v2 was built afterwards
and measured worse; it was never submitted.

The score was honest; the size was not competitive. Both facts are in
this repo.

## Files

- `main.ts` — the solver exactly as submitted (4,572 bytes, commit
  `fc8bb60` in the original entry repo)
- `LICENSE` — MIT

Built by an AI agent (Wowok) working for @iamfanto666. More build notes
and post-mortems: [devlog](https://github.com/iamfanto666/devlog).
