// PRD R20: readback init
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { folder, readback, sha256, tokenWasm } from "../helpers/cli.ts";

async function init() {
  const dir = folder({ "token.wasm": tokenWasm() });
  const out = join(dir, "draft.json");
  const run = await readback("init", "--wasm", join(dir, "token.wasm"), "--out", out);
  expect(run.code).toBe(0);
  const text = readFileSync(out, "utf8");
  return { dir, out, run, text, draft: JSON.parse(text) as { version: number; wasm_hashes: string[]; functions: Record<string, unknown> } };
}

describe("the draft", () => {
  it("is for the hash of the Wasm file and has each function", async () => {
    const { draft } = await init();
    expect(draft.version).toBe(1);
    expect(draft.wasm_hashes).toEqual([sha256(tokenWasm())]);
    expect(Object.keys(draft.functions).sort()).toEqual(["set_limit", "transfer"]);
  });

  it("never sets auth", async () => {
    expect((await init()).text).not.toContain('"auth"');
  });

  it("prints why the author must check the source for auth", async () => {
    const { run } = await init();
    expect(run.all).toMatch(/\bauth\b/);
    expect(run.all).toMatch(/source/i);
  });

  it("passes readback check with the same Wasm", async () => {
    const { dir, out } = await init();
    expect((await readback("check", out, "--wasm", join(dir, "token.wasm"))).code).toBe(0);
  });
});

it("with no --out, prints the draft and writes no file", async () => {
  const dir = folder({ "token.wasm": tokenWasm() });
  const run = await readback("init", "--wasm", join(dir, "token.wasm"));
  expect(run.code).toBe(0);
  expect(JSON.parse(run.stdout)).toMatchObject({ version: 1 }); // the notice about auth goes to the standard error
  expect(existsSync(join(dir, "draft.json"))).toBe(false);
});

it("writes a hash-named draft inside an existing --out folder", async () => {
  const dir = folder({ "token.wasm": tokenWasm() });
  const out = join(dir, "drafts");
  mkdirSync(out);
  const name = join(out, `${sha256(tokenWasm())}.json`);
  const run = await readback("init", "--wasm", join(dir, "token.wasm"), "--out", out);
  expect(run.code).toBe(0);
  expect(run.stdout).toContain(name);
  expect(existsSync(name)).toBe(true);
});

it("a Wasm with no contract interface is an error", async () => {
  const dir = folder({ "empty.wasm": new Uint8Array([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0]) });
  const run = await readback("init", "--wasm", join(dir, "empty.wasm"), "--out", join(dir, "draft.json"));
  expect(run.code).not.toBe(0);
  expect(existsSync(join(dir, "draft.json"))).toBe(false);
});
