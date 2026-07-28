import test from "node:test";
import assert from "node:assert/strict";
import { estimateTextTokens, estimateMessageTokens } from "../src/tokens.ts";
import { parseConversation, trimConversation } from "../src/trim.ts";

const conversation = [
  { role: "system", content: "Be concise." },
  { role: "user", content: "old question with several words" },
  { role: "assistant", content: "old answer" },
  { role: "user", content: "new question" },
];

test("estimates words and symbols deterministically", () => {
  assert.equal(estimateTextTokens(""), 0);
  assert.ok(estimateTextTokens("hello world") >= 2);
  assert.ok(estimateTextTokens("hello, world!") > estimateTextTokens("hello world"));
});

test("adds message overhead", () => {
  const message = { role: "user", content: "hello" };
  assert.ok(estimateMessageTokens(message) > estimateTextTokens("hello"));
});

test("parses arrays and message envelopes", () => {
  assert.equal(parseConversation(conversation).length, 4);
  assert.equal(parseConversation({ messages: conversation }).length, 4);
});

test("rejects malformed conversations", () => {
  assert.throws(() => parseConversation({}), /array/);
  assert.throws(() => parseConversation([{ content: "x" }]), /role/);
  assert.throws(() => parseConversation([{ role: "user" }]), /content/);
});

test("drops oldest dialogue until the ceiling fits", () => {
  const result = trimConversation(conversation, 20);
  assert.equal(result.fits, true);
  assert.ok(result.messages.length < conversation.length);
  assert.equal(result.messages[0].role, "system");
  assert.equal(result.messages[result.messages.length - 1]?.content, "new question");
});

test("pins system messages even when over budget", () => {
  const result = trimConversation([{ role: "system", content: "x".repeat(80) }, { role: "user", content: "hello" }], 5);
  assert.equal(result.fits, false);
  assert.equal(result.messages.length, 1);
  assert.equal(result.removed, 1);
});

test("keeps every message when already under ceiling", () => {
  const result = trimConversation(conversation, 10_000);
  assert.equal(result.removed, 0);
  assert.equal(result.messages.length, conversation.length);
});

test("requires a positive integer ceiling", () => {
  assert.throws(() => trimConversation(conversation, 0), /positive integer/);
});
