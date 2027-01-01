#!/usr/bin/env node
import { ReadbackError, SEP_COMMIT } from "stellar-readback";
import { createRequire } from "node:module";
import { readArguments } from "./arguments.ts";
import { check } from "./check.ts";
import { init } from "./init.ts";
import { readInput } from "./input.ts";
import { hasRecoveryWords, hasSecretKey } from "./secrets.ts";
import { show } from "./show.ts";
import { clean, note, out, UsageError } from "./text.ts";

const packageJson = createRequire(import.meta.url)("../package.json") as { version: string };

const HELP = `Readback shows what a Stellar contract call does, in clear text.

Commands
  readback init --contract <id> [--out file|folder]  Make a draft label file from a contract
  readback init --wasm <file> [--out file|folder]    Make a draft label file from a Wasm file
  readback check <files or folders>             Check label files
      --wasm <file>       Compare with the interface in this Wasm file
      --offline           Use no network. Check only the format of each file
      --annotations       Print GitHub Actions error annotations beside each file
      --json              Print a report for other tools
  readback show <transaction>                   Show what a transaction does
      <transaction> is base64 XDR. Use - or a pipe to read it from standard input
      --hash              <transaction> is the hash of a recent transaction. The RPC server gets it
      --descriptors <dir> Use the label files in this folder
      --reviews <dir>     Use the review files in this folder (defaults to sibling reviews/)
      --locale <file>     Use this phrase pack
      --json              Print the view for other tools

Options for all commands
  --version                  Print the CLI version and the draft standard commit
  --network public|testnet   The default is public
  --rpc-url <url>            Use a different RPC server

Exit codes
  0  correct
  1  a check failed
  2  incorrect use, or a network error`;

const NETWORK = { network: { type: "string" }, "rpc-url": { type: "string" } } as const;

/** Stops before a text with a secret goes to a command. The message never repeats the text. */
function refuseSecrets(args: readonly string[]): void {
  if (hasSecretKey(args)) {
    throw new UsageError("This looks like a secret key. The command stopped, and it sent nothing. "
      + "Never give a secret key to a tool. Clear it from the history of this terminal.");
  }
  if (hasRecoveryWords(args)) {
    throw new UsageError("This looks like recovery words. The command stopped, and it sent nothing. "
      + "Never give recovery words to a tool. Clear them from the history of this terminal.");
  }
}

async function run(args: string[]): Promise<number> {
  refuseSecrets(args);
  const [command, ...rest] = args;
  if (command === "--version" || command === "-v") {
    out(`readback ${packageJson.version}`);
    out(`draft standard commit: ${SEP_COMMIT}`);
    return 0;
  }
  if (command === "--help" || command === "-h" || command === "help" || rest.includes("--help")) {
    out(HELP);
    return 0;
  }
  switch (command) {
    case "init": {
      const { values } = readArguments({
        args: rest,
        options: { ...NETWORK, contract: { type: "string" }, wasm: { type: "string" }, out: { type: "string" } },
      });
      return init(values);
    }
    case "check": {
      const { values, positionals } = readArguments({
        args: rest, allowPositionals: true,
        options: { ...NETWORK, wasm: { type: "string" }, offline: { type: "boolean" }, json: { type: "boolean" }, annotations: { type: "boolean" } },
      });
      return check(positionals, values);
    }
    case "show": {
      const { values, positionals } = readArguments({
        args: rest, allowPositionals: true,
        options: {
          ...NETWORK, descriptors: { type: "string" }, reviews: { type: "string" }, locale: { type: "string" },
          json: { type: "boolean" }, hash: { type: "boolean" },
        },
      });
      const input = await readInput(positionals, process.stdin);
      refuseSecrets([input]);
      return show(input, values);
    }
    case undefined:
      throw new UsageError("Give a command: init, check or show. Use --help for more.");
    default:
      throw new UsageError("Unknown command. Use init, check or show. Use --help for more.");
  }
}

try {
  process.exitCode = await run(process.argv.slice(2));
} catch (error) {
  const known = error instanceof UsageError || error instanceof ReadbackError;
  note(clean(known ? error.message : `Unexpected error: ${error instanceof Error ? error.message : String(error)}`));
  process.exitCode = 2;
}
