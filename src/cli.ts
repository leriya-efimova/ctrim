import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { parseConversation, trimConversation } from "./trim.ts";

const USAGE = "usage: ctrim <chat.json> --max-tokens <n> [--stats]";

export function main(argv: string[]): number {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      options: {
        "max-tokens": { type: "string", default: "3000" },
        stats: { type: "boolean", default: false },
      },
      allowPositionals: true,
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(USAGE);
    return 2;
  }

  const file = parsed.positionals[0];
  if (!file) {
    console.error(USAGE);
    return 2;
  }

  const maxTokens = Number.parseInt(String(parsed.values["max-tokens"]), 10);
  if (!Number.isInteger(maxTokens) || maxTokens <= 0) {
    console.error("--max-tokens must be a positive integer");
    return 2;
  }

  let input: unknown;
  try {
    input = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }

  try {
    const conversation = parseConversation(input);
    const result = trimConversation(conversation, maxTokens);
    process.stdout.write(`${JSON.stringify(result.messages, null, 2)}\n`);
    if (parsed.values.stats) {
      console.error(`kept ${result.messages.length}; removed ${result.removed}; estimated ${result.tokens}/${maxTokens}`);
    }
    if (!result.fits) {
      console.error(`estimated token count ${result.tokens} exceeds ceiling ${maxTokens}`);
      return 3;
    }
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
