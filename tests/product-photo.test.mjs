import assert from "node:assert/strict";
import test from "node:test";
import { hasProductPhoto } from "../src/lib/product-photo.ts";

test("requires a selected photo or a non-blank photo URL", () => {
  assert.equal(hasProductPhoto(null, ""), false);
  assert.equal(hasProductPhoto(null, "   "), false);
  assert.equal(hasProductPhoto(null, " https://example.com/photo.jpg "), true);
  assert.equal(hasProductPhoto(new File(["image"], "photo.jpg", { type: "image/jpeg" }), ""), true);
});
