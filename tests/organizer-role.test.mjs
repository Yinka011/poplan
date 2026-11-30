import assert from "node:assert/strict";
import test from "node:test";
import { organizerDestination } from "../src/lib/organizer-role.ts";

test("routes each organizer profile mode to the appropriate dashboard", () => {
  assert.equal(organizerDestination("organizer"), "/organizer/events");
  assert.equal(organizerDestination("planner"), "/organizer/events");
  assert.equal(organizerDestination("brand_organizer"), "/brand-organizer");
});

test("rejects accounts without a recognized organizer profile mode", () => {
  for (const mode of [null, undefined, "", "brand", "admin", "ORGANIZER"]) {
    assert.equal(organizerDestination(mode), null);
  }
});
