import test from "node:test";
import assert from "node:assert/strict";
import { trimConversation } from "../src/trim.ts";

test("reports a false fit when system messages exceed the ceiling", () => {
  const messages = [
    { role: "system", content: "rule ".repeat(40) },
    { role: "user", content: "latest question" },
  ];
  const result = trimConversation(messages, 10);
  assert.equal(result.fits, false);
  assert.equal(result.messages.length, 1);
  assert.equal(result.messages[0].role, "system");
});
