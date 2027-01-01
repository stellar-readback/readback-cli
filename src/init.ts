import { existsSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { FieldDescriptor, FunctionDescriptor } from "stellar-readback";
import { specFromWasm, wasmHash } from "stellar-readback";
import { createRpcResolver } from "stellar-readback/rpc";
import type * as xdr from "@stellar/stellar-sdk/xdr";
import { readBytes } from "./files.ts";
import { chooseNetwork, type NetworkOptions, verifyNetwork } from "./network.ts";
import { pathName } from "./paths.ts";
import { clean, note, out, UsageError } from "./text.ts";

const words = (name: string): string => {
  const text = name.replace(/_+/g, " ").trim();
  return text === "" ? name : text.charAt(0).toUpperCase() + text.slice(1);
};

/** True when the first inputs are an address and the last input is a token quantity, as in SEP-41. */
function isTokenFunction(fn: xdr.ScSpecFunctionV0, functionNames: Set<string>): boolean {
  return functionNames.has("decimals") && functionNames.has("symbol")
    && ["transfer", "transfer_from", "approve", "burn", "burn_from"].includes(fn.name.toJson());
}

/** A draft for a person to edit. It never sets `auth`. */
export function draftDescriptor(hash: string, spec: xdr.ScSpecEntry[]): { text: string; guessed: string[] } {
  const all = spec.flatMap((entry) => (entry.type === "scSpecEntryFunctionV0" ? [entry.functionV0] : []));
  const names = new Set(all.map((fn) => fn.name.toJson()));
  const guessed: string[] = [];
  const functions: [string, FunctionDescriptor][] = [];
  for (const fn of all) {
    const name = fn.name.toJson();
    if (name.startsWith("__")) continue; // a person cannot call the constructor or __check_auth
    const token = isTokenFunction(fn, names);
    const fields = fn.inputs.map((input): FieldDescriptor => {
      const path = [input.name.toJson()];
      const field: FieldDescriptor = { path, label: words(input.name.toJson()) };
      if (token && input.name.toJson() === "amount" && input.type.type === "scSpecTypeI128") {
        guessed.push(name);
        return { ...field, format: "amount", token: { self: true } };
      }
      return field;
    });
    functions.push([name, { intent: words(name), fields }]);
  }
  const document = { version: 1, wasm_hashes: [hash], functions: Object.fromEntries(functions) };
  return { text: `${JSON.stringify(document, null, 2)}\n`, guessed };
}

export async function init(options: NetworkOptions & { contract?: string; wasm?: string; out?: string }): Promise<number> {
  if ((options.contract === undefined) === (options.wasm === undefined)) {
    throw new UsageError("Give one source: --contract <id> or --wasm <file>.");
  }
  let hash: string;
  let spec: xdr.ScSpecEntry[] | null;
  if (options.wasm !== undefined) {
    const wasm = readBytes(options.wasm, "the value of --wasm");
    if (![0x00, 0x61, 0x73, 0x6d].every((b, i) => wasm[i] === b)) throw new UsageError(`This is not a Wasm file: ${pathName(options.wasm, "the value of --wasm")}`);
    hash = wasmHash(wasm);
    spec = specFromWasm(wasm);
  } else {
    const id = options.contract ?? "";
    if (!/^C[A-Z2-7]{55}$/.test(id)) throw new UsageError("A contract ID starts with C and has 56 characters.");
    const network = chooseNetwork(options);
    await verifyNetwork(network, options);
    const info = await createRpcResolver(network).contract(id);
    if (info.kind === "stellar_asset") {
      throw new UsageError("This is a Stellar asset contract. Readback explains its token functions with no label file.");
    }
    if (info.kind === "unresolved") throw new UsageError("The network has no contract code for this ID. Check the ID and the network.");
    hash = info.wasmHash;
    spec = info.spec;
  }
  if (!spec) {
    note("This contract does not publish a readable interface, so a label file cannot describe it.");
    return 1;
  }
  const { text, guessed } = draftDescriptor(hash, spec);
  if (options.out === undefined) {
    out(text.trimEnd());
  } else {
    const output = existsSync(options.out) && statSync(options.out).isDirectory()
      ? join(options.out, `${hash}.json`)
      : options.out;
    const outputName = pathName(output, "the value of --out");
    if (existsSync(output)) throw new UsageError(`This file already exists: ${outputName}. Give a different name.`);
    try {
      writeFileSync(output, text, { flag: "wx" });
    } catch {
      throw new UsageError(`Cannot write the file: ${outputName}`);
    }
    out(clean(`Wrote a draft to ${outputName}`));
  }
  note(
    "",
    "This is a draft. Edit each intent and label, and remove functions that people do not call.",
    'The draft does not set "auth". With "auth" you state that the function asks for the approval of one',
    "address, with require_auth(), and for nothing else. The interface does not show this.",
    'Read the contract source before you add "auth". A wrong "auth" can put wrong labels on a permission.',
  );
  if (guessed.length > 0) {
    note(`Check these amounts: ${clean(guessed.join(", "))}. The draft assumes that this contract is the token.`);
  }
  return 0;
}
