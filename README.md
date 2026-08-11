# ctrim

Conversation files often grow past the context window used by a model. This utility applies a simple ceiling: estimate the token cost of a conversation, then drop the oldest non-system turns until the estimate fits. It is intended for local preprocessing and reproducible experiments, not as a replacement for a model-specific tokenizer.

## Behavior

- Accepts a JSON array of messages or an object with a `messages` array.
- Estimates tokens from words, numbers, punctuation, and per-message overhead.
- Pins every `system` message and trims only the dialogue suffix.
- Keeps the newest dialogue turns that fit; older turns are removed in order.
- Prints the trimmed conversation as JSON on stdout.
- Writes diagnostics to stderr only when `--stats` is set or the ceiling cannot be met.

## Usage

```sh
node --experimental-strip-types src/cli.ts chat.json --max-tokens 3000
```

Add `--stats` to see retained and removed counts:

```sh
node --experimental-strip-types src/cli.ts chat.json --max-tokens 3000 --stats
```

## Edge cases

- Invalid JSON, malformed messages, and non-positive ceilings exit with status 2.
- If pinned system messages alone exceed the ceiling, dialogue is removed and the process exits with status 3.
- The estimator is deliberately approximate; token counts vary by model and serialization.

## Tests

```sh
npm test
```

The suite covers parsing, estimator monotonicity, suffix trimming, system pinning, and over-budget behaviour.
