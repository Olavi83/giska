import assert from "node:assert/strict";
import test from "node:test";

import { getInitialVenue } from "../src/selection.js";

const venues = [
  { id: "tprek:40759", name: "First" },
  { id: "tprek:40259", name: "Second" },
];

test("uses a requested venue from URL parameters", () => {
  assert.equal(
    getInitialVenue(venues, "?gym=tprek:40259", "gym"),
    venues[1],
  );
});

test("falls back to the first venue for missing or invalid parameters", () => {
  assert.equal(getInitialVenue(venues, "", "gym"), venues[0]);
  assert.equal(
    getInitialVenue(venues, "?gym=tprek:99999", "gym"),
    venues[0],
  );
});
