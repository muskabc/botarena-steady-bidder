// How this bidder thinks, in one paragraph. A moment with no legal bid --
// the order is bigger than the capacity left, or its ceiling never clears
// three points per unit of cost -- is always a pass. Early in a duel it
// also passes on thin orders, ones whose ceiling leaves at most a point of
// margin per unit, unless capacity is plentiful next to the orders still
// to come: those units are worth more saved for a richer order. Every
// other order gets a bid built from the cheapest legal price plus a share
// of the gap up to the ceiling. That share is driven mainly by capacity
// per remaining order rather than by raw capacity, so ten units left at
// order 3 (scarce, ask more) is treated nothing like ten units left at
// order 27 (stranded, bid keenly and use them). Large orders and thin
// margins push the share up, rich margins let it shade a little, seat 1
// asks slightly more because it wins ties while seat 2 undercuts, and the
// last orders drop toward the floor so capacity is not left unused. Only
// integer arithmetic on the line itself, so reruns are byte-identical.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

function chooseMove(
  orderNo: number,
  units: number,
  cap: number,
  left: number,
  seatNo: number,
): string {
  const floorBid = units * 3 + 1;
  if (units > left || floorBid > cap) {
    return "pass";
  }

  const roundsToGo = 31 - orderNo;
  const bestMargin = cap - units * 3;
  const marginPerUnitTenths = Math.floor((bestMargin * 10) / units);
  const capacityPerRoundTenths = Math.floor((left * 10) / roundsToGo);

  // Preserve scarce units: skip a thin order while richer ones may come,
  // unless there is at least one unit per remaining order to spare.
  const thinOrder = bestMargin <= units;
  if (thinOrder && orderNo < 25 && left < roundsToGo) {
    return "pass";
  }

  // Share, in percent, of the floor-to-ceiling gap added to the floor.
  let pct = 14;
  if (capacityPerRoundTenths <= 4) pct += 26;
  else if (capacityPerRoundTenths <= 7) pct += 16;
  else if (capacityPerRoundTenths <= 10) pct += 8;
  else if (capacityPerRoundTenths >= 18) pct -= 6;
  else if (capacityPerRoundTenths >= 14) pct -= 3;

  if (marginPerUnitTenths <= 15) pct += 10;
  else if (marginPerUnitTenths >= 40) pct += 6;
  pct += (units - 1) * 3;
  pct += seatNo === 1 ? 5 : -4;

  // Capacity that cannot all be spent before the duel ends is wasted
  // unless the bid is keen enough to actually win something with it.
  if (roundsToGo <= 4 && left >= units * 2) pct -= 12;
  if (orderNo === 30) pct = 2;
  if (pct < 2) pct = 2;
  if (pct > 72) pct = 72;

  const gap = cap - floorBid;
  const offered = floorBid + Math.floor((gap * pct) / 100);
  return String(Math.min(cap, Math.max(floorBid, offered)));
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
      answers.push(chooseMove(order, size, ceiling, capacity, seat));
    }
  }

  mkdirSync(outputDir, { recursive: true });
  const body = answers.length > 0 ? answers.join("\n") + "\n" : "";
  writeFileSync(join(outputDir, id + ".out"), body, "utf8");
}

main();
