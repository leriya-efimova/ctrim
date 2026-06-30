export interface Message {
  role: string;
  content: unknown;
  name?: string;
  [key: string]: unknown;
}

export type Conversation = Message[];

const WORD_PATTERN = /[\p{L}\p{N}_]+/gu;
const SYMBOL_PATTERN = /[^\s\p{L}\p{N}_]/gu;

export function textOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (content === null || content === undefined) return "";
  try {
    const encoded = JSON.stringify(content);
    return encoded === undefined ? String(content) : encoded;
  } catch {
    return String(content);
  }
}

export function estimateTextTokens(text: string): number {
  if (text.length === 0) return 0;
  const words = text.match(WORD_PATTERN) ?? [];
  const symbols = text.match(SYMBOL_PATTERN) ?? [];
  let total = symbols.length;
  for (const word of words) {
    const length = Array.from(word).length;
    total += Math.max(1, Math.ceil(length / 4));
  }
  return total;
}

export function estimateMessageTokens(message: Message): number {
  const role = estimateTextTokens(message.role);
  const body = estimateTextTokens(textOf(message.content));
  const name = message.name ? estimateTextTokens(message.name) : 0;
  return 4 + role + body + name;
}

export function estimateConversationTokens(messages: Conversation): number {
  return messages.reduce((sum, message) => sum + estimateMessageTokens(message), 0);
}
