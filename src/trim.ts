import type { Conversation, Message } from "./tokens.ts";
import { estimateConversationTokens, estimateMessageTokens } from "./tokens.ts";

export interface TrimResult {
  messages: Conversation;
  removed: number;
  tokens: number;
  fits: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeMessage(value: unknown, index: number): Message {
  if (!isRecord(value)) {
    throw new Error(`message ${index} must be an object`);
  }
  if (typeof value.role !== "string" || value.role.length === 0) {
    throw new Error(`message ${index} needs a non-empty role`);
  }
  if (!("content" in value)) {
    throw new Error(`message ${index} needs content`);
  }
  return value as Message;
}

export function parseConversation(value: unknown): Conversation {
  if (Array.isArray(value)) {
    return value.map((item, index) => normalizeMessage(item, index));
  }
  if (isRecord(value) && Array.isArray(value.messages)) {
    return value.messages.map((item, index) => normalizeMessage(item, index));
  }
  throw new Error("conversation must be an array or an object with a messages array");
}

export function trimConversation(conversation: Conversation, maxTokens: number): TrimResult {
  if (!Number.isInteger(maxTokens) || maxTokens <= 0) {
    throw new Error("maxTokens must be a positive integer");
  }

  const systemMessages = conversation.filter((message) => message.role === "system");
  const dialogue = conversation.filter((message) => message.role !== "system");
  const systemTokens = estimateConversationTokens(systemMessages);
  const budget = Math.max(0, maxTokens - systemTokens);
  const keep = new Set<number>();
  let used = 0;

  for (let index = dialogue.length - 1; index >= 0; index -= 1) {
    const message = dialogue[index];
    const cost = estimateMessageTokens(message);
    if (used + cost > budget) break;
    keep.add(index);
    used += cost;
  }

  const retainedDialogue = dialogue.filter((_, index) => keep.has(index));
  const retained = conversation.filter((message) => {
    if (message.role === "system") return true;
    return retainedDialogue.includes(message);
  });

  const tokens = estimateConversationTokens(retained);
  return {
    messages: retained,
    removed: conversation.length - retained.length,
    tokens,
    fits: tokens <= maxTokens,
  };
}
