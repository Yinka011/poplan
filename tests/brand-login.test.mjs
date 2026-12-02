import assert from "node:assert/strict";
import test from "node:test";
import { getBrandDestination } from "../src/lib/brand-login.ts";

function clientWithResults(brandResult, membershipResult) {
  const calls = [];
  return {
    calls,
    from(table) {
      const call = { table };
      calls.push(call);
      return {
        select(column) {
          call.select = column;
          return {
            eq(field, value) {
              call.field = field;
              call.value = value;
              return {
                async limit(limit) {
                  call.limit = limit;
                  return table === "brands" ? brandResult : membershipResult;
                },
              };
            },
          };
        },
      };
    },
  };
}

const empty = { data: [], error: null };
const brand = { data: [{ id: 1 }], error: null };
const member = { data: [{ brand_email: "brand@example.com" }], error: null };

test("brand access requires a brand record or team membership", async () => {
  for (const [brands, memberships, expected] of [
    [empty, empty, null],
    [brand, empty, "/brand"],
    [empty, member, "/brand"],
    [brand, member, "/brand"],
  ]) {
    const client = clientWithResults(brands, memberships);
    assert.equal(await getBrandDestination(client, "user@example.com"), expected);
    assert.deepEqual(client.calls, [
      { table: "brands", select: "id", field: "email", value: "user@example.com", limit: 1 },
      { table: "brand_members", select: "brand_email", field: "member_email", value: "user@example.com", limit: 1 },
    ]);
  }
});

test("brand access lookup failures are surfaced", async () => {
  const failure = new Error("Database unavailable");
  await assert.rejects(getBrandDestination(clientWithResults({ data: null, error: failure }, empty), "user@example.com"), failure);
  await assert.rejects(getBrandDestination(clientWithResults(brand, { data: null, error: failure }), "user@example.com"), failure);
});
