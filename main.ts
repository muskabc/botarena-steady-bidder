// Strategy note: pass whenever no legal bid exists (the order needs more
// capacity than is left, or its ceiling does not clear the 3-points-per-unit
// cost). Otherwise start from the cheapest legal bid, one point above cost,
// and shade upward by a deterministic share of the remaining headroom to the
// ceiling. The share grows when capacity is scarce or the order is large
// (only win those at a worthwhile price), grows slightly from seat 1 (seat 1
// wins ties, so it can afford to ask a little more; seat 2 stays lower to
// undercut), and shrinks late in the duel when leftover capacity would
// otherwise go unused. Every input line is answered from that line alone,
// with integer arithmetic only, so repeated runs write identical bytes.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

function decide(
  order: number,
  size: number,
  ceiling: number,
  capacity: number,
  seat: number,
): string {
  const cheapest = 3 * size + 1;
  if (size > capacity || cheapest > ceiling) {
    return "pass";
  }

  const headroom = ceiling - cheapest;

  // Percentage of the headroom to add on top of the cheapest legal bid.
  let share = 18;
  if (capacity <= 10) share += 12;
  if (capacity <= 5) share += 14;
  share += 2 * size;
  if (seat === 1) share += 6;
  if (order >= 21) share -= 8;
  if (order >= 27) share -= 10;
  if (share < 4) share = 4;
  if (share > 68) share = 68;

  let bid = cheapest + Math.floor((headroom * share) / 100);
  if (bid < cheapest) bid = cheapest;
  if (bid > ceiling) bid = ceiling;
  return String(bid);
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

  const names = readdirSync(inputDir)
    .filter((name) => name.endsWith(".in"))
    .sort();
  if (names.length === 0) {
    return;
  }
  const inputName = names[0];
  const id = inputName.slice(0, -3);

  const text = readFileSync(join(inputDir, inputName), "utf8");
  const numbers = text
    .split(/\s+/)
    .filter((token) => token.length > 0)
    .map((token) => Number.parseInt(token, 10));

  const count = numbers.length > 0 && Number.isFinite(numbers[0]) ? numbers[0] : 0;
  const answers: string[] = [];
  for (let i = 0; i < count; i++) {
    const base = 1 + i * 5;
    const order = numbers[base];
    const size = numbers[base + 1];
    const ceiling = numbers[base + 2];
    const capacity = numbers[base + 3];
    const seat = numbers[base + 4];
    if (
      [order, size, ceiling, capacity, seat].some(
        (value) => value === undefined || !Number.isFinite(value),
      )
    ) {
      answers.push("pass");
    } else {
      answers.push(decide(order, size, ceiling, capacity, seat));
    }
  }

  mkdirSync(outputDir, { recursive: true });
  const body = answers.length > 0 ? answers.join("\n") + "\n" : "";
  writeFileSync(join(outputDir, id + ".out"), body, "utf8");
}

main();
