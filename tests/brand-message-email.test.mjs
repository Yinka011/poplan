import assert from "node:assert/strict";
import test from "node:test";
import { sendBrandMessageEmail } from "../src/lib/email.ts";

test("sends a safely rendered brand notification and reports delivery failure", async () => {
  const originalFetch = globalThis.fetch;
  const originalError = console.error;
  try {
    let request;
    globalThis.fetch = async (url, options) => {
      request = { url, ...JSON.parse(options.body) };
      return { ok: true, json: async () => ({ success: true }) };
    };
    assert.equal(await sendBrandMessageEmail({
      recipientEmail: "brand@example.com",
      eventName: 'Pop-up <script>alert("x")</script>',
    }), true);
    assert.equal(request.url, "/api/send-email");
    assert.equal(request.to, "brand@example.com");
    assert.equal(request.subject, "New message from your organizer");
    assert.ok(request.html.includes("Pop-up &lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"));
    assert.ok(request.html.includes('href="https://nalpop.com/brand"'));
    assert.ok(!request.html.includes("<script>"));

    console.error = () => {};
    globalThis.fetch = async () => ({ ok: false, json: async () => ({ error: "Email failed" }) });
    assert.equal(await sendBrandMessageEmail({
      recipientEmail: "brand@example.com",
      eventName: "Pop-up",
    }), false);
    globalThis.fetch = async () => { throw new Error("Network failure"); };
    assert.equal(await sendBrandMessageEmail({
      recipientEmail: "brand@example.com",
      eventName: "Pop-up",
    }), false);
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalError;
  }
});
