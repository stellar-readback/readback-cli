// PRD R21, S8: incorrect use and network errors give exit code 2
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { callXdr, folder, GOOD, NO_SERVER, readback, ROOT } from "../helpers/cli.ts";

const CONTRACT = "CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA";

describe("incorrect use: exit code 2 and a message", () => {
  it.each<[string, string[]]>([
    ["no command", []],
    ["unknown command", ["explain"]],
    ["unknown option", ["check", ".", "--fast"]],
    ["unknown network", ["show", callXdr(), "--network", "mars"]],
    ["check with no path", ["check"]],
    ["check with a path that does not exist", ["check", "/nothing/here.json", "--offline"]],
    ["init with no source", ["init"]],
    ["init with two sources", ["init", "--contract", CONTRACT, "--wasm", "x.wasm"]],
    ["init with a bad contract ID", ["init", "--contract", "CABC"]],
    ["init with a file that does not exist", ["init", "--wasm", "/nothing/here.wasm"]],
    ["show with no transaction", ["show"]],
    ["show with bad XDR", ["show", "not-xdr"]],
    ["show with a locale file that does not exist", ["show", callXdr(), "--locale", "/nothing/xx.json"]],
    ["an option with no value", ["show", callXdr(), "--rpc-url"]],
  ])("%s", async (_name, args) => {
    const run = await readback(...args);
    expect(run.code).toBe(2);
    expect(run.all.trim()).not.toBe("");
    expect(run.all).not.toMatch(/^\s+at .+:\d+:\d+/m); // no stack trace
  });

  it("init with a file that is not Wasm", async () => {
    const dir = folder({ "x.wasm": "hello" });
    expect((await readback("init", "--wasm", join(dir, "x.wasm"))).code).toBe(2);
  });
});

describe("a network error: exit code 2", () => {
  it.each<[string, string[]]>([
    ["init", ["init", "--contract", CONTRACT]],
    ["show", ["show", callXdr()]],
  ])("%s", async (_name, args) => {
    const run = await readback(...args, "--rpc-url", NO_SERVER);
    expect(run.code).toBe(2);
    expect(run.stderr.trim()).not.toBe("");
  });
});

it("help gives exit code 0 and names the three commands", async () => {
  const run = await readback("--help");
  expect(run.code).toBe(0);
  for (const command of ["init", "check", "show"]) expect(run.stdout).toContain(command);
  expect(run.stdout).not.toMatch(/\bsafe\b|\btrusted\b|verified contract/i);
});

it("version gives exit code 0 and prints the package and standard versions", async () => {
  const run = await readback("--version");
  expect(run.code).toBe(0);
  expect(run.stdout).toContain("readback 0.1.0");
  expect(run.stdout).toContain("draft standard commit: 19e64bc5f3f48b5ee204181e1745c24640f58653");
});

it("action.yml runs check", () => {
  const action = readFileSync(join(ROOT, "action.yml"), "utf8");
  expect(action).toMatch(/^runs:/m);
  const script = action.slice(action.search(/^\s+run:/m));
  expect(script).toMatch(/\bcheck\b/);
  expect(script).not.toContain("${{"); // an input in the script text would let a value run as a command
});

it("the good example of these tests is good", async () => {
  const dir = folder({ "a.json": GOOD });
  expect((await readback("check", dir, "--offline")).code).toBe(0);
});
