// CLI-13: readback show prints explanations of classic operations (payment, createAccount, changeTrust, setOptions, accountMerge)
import { xdr } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { en } from "stellar-readback";
import { ALICE, BOB, CAROL, envelope, type Json, sha256, USDC_ISSUER } from "../../../../readback-core/tests/helpers/build.ts";
import { folder, NO_SERVER, readback } from "../../helpers/cli.ts";
import { MESSAGES } from "../../../src/messages.ts";

const USDC_ASSET: Json = { credit_alphanum4: { asset_code: "USDC", issuer: USDC_ISSUER } };
const MAX_I64 = "9223372036854775807";

describe("classic operations (CLI-13)", () => {
  it("a payment shows the accounts, the asset with its issuer, and the amount", async () => {
    const op: Json = {
      source_account: null,
      body: { payment: { destination: BOB, asset: USDC_ASSET, amount: "250000000" } },
    };
    const run = await readback("show", envelope([op], ALICE), "--rpc-url", NO_SERVER);
    expect(run.code).toBe(0);
    expect(run.stdout).toContain(`25 USDC:${USDC_ISSUER}`);
    expect(run.stdout).toContain(ALICE);
    expect(run.stdout).toContain(BOB);
    expect(run.stdout).not.toMatch(/Readback does not explain it/i);
  });

  it("a new account shows its address and its first balance", async () => {
    const op: Json = {
      source_account: null,
      body: { create_account: { destination: BOB, starting_balance: "15000000" } },
    };
    const run = await readback("show", envelope([op], ALICE), "--rpc-url", NO_SERVER);
    expect(run.code).toBe(0);
    expect(run.stdout).toContain("1.5 XLM");
    expect(run.stdout).toContain(BOB);
    expect(run.stdout).toContain(ALICE);
    expect(run.stdout).not.toMatch(/Readback does not explain it/i);
  });

  it("a trustline shows the asset with its issuer, removal, and liquidity pool share with poolId", async () => {
    const add: Json = { source_account: null, body: { change_trust: { line: USDC_ASSET, limit: "500000000" } } };
    const addRun = await readback("show", envelope([add], ALICE), "--rpc-url", NO_SERVER);
    expect(addRun.code).toBe(0);
    expect(addRun.stdout).toContain(`USDC:${USDC_ISSUER}`);
    expect(addRun.stdout).toContain("50");
    expect(addRun.stdout).not.toMatch(/Readback does not explain it/i);

    const remove: Json = { source_account: null, body: { change_trust: { line: USDC_ASSET, limit: "0" } } };
    const removeRun = await readback("show", envelope([remove], ALICE), "--rpc-url", NO_SERVER);
    expect(removeRun.code).toBe(0);
    expect(removeRun.stdout).toMatch(/remove/i);

    const params: Json = { liquidity_pool_constant_product: { asset_a: "native", asset_b: USDC_ASSET, fee: 30 } };
    const poolId = sha256(xdr.LiquidityPoolParameters.fromJson(params).toXdr());
    const poolOp: Json = { source_account: null, body: { change_trust: { line: { pool_share: params }, limit: MAX_I64 } } };
    const poolRun = await readback("show", envelope([poolOp], ALICE), "--rpc-url", NO_SERVER);
    expect(poolRun.code).toBe(0);
    expect(poolRun.stdout).toContain(poolId);
    expect(poolRun.stdout).toContain("XLM");
    expect(poolRun.stdout).toContain(`USDC:${USDC_ISSUER}`);
  });

  it("settings show each change and signer removal", async () => {
    const signerKey = xdr.SignerKey.signerKeyTypeEd25519(new Uint8Array(32).fill(3)).toJson() as Json;
    const op: Json = {
      source_account: null,
      body: {
        set_options: {
          inflation_dest: null,
          clear_flags: null,
          set_flags: 1,
          master_weight: 0,
          low_threshold: 1,
          med_threshold: 2,
          high_threshold: 3,
          home_domain: "example.com",
          signer: { key: signerKey, weight: 0 },
        },
      },
    };
    const run = await readback("show", envelope([op], ALICE), "--rpc-url", NO_SERVER);
    expect(run.code).toBe(0);
    expect(run.stdout).toContain("example.com");
    expect(run.stdout).toContain(CAROL);
    expect(run.stdout).toMatch(/auth_required|authorization required/i);
    expect(run.stdout).toMatch(/caution/i);
    expect(run.stdout).not.toMatch(/Readback does not explain it/i);
  });

  it("flags are explained in plain words, with the technical name after them", async () => {
    const op: Json = {
      source_account: null,
      body: {
        set_options: {
          inflation_dest: null,
          clear_flags: 4,
          set_flags: 10,
          master_weight: null,
          low_threshold: null,
          med_threshold: null,
          high_threshold: null,
          home_domain: null,
          signer: null,
        },
      },
    };
    const run = await readback("show", envelope([op], ALICE), "--rpc-url", NO_SERVER);
    expect(run.code).toBe(0);
    expect(run.stdout).toContain("Authorization revocable (auth_revocable)");
    expect(run.stdout).toContain("Clawback enabled (auth_clawback_enabled)");
    expect(run.stdout).toContain("Authorization immutable (auth_immutable)");
    expect(run.stdout).not.toMatch(/Readback does not explain it/i);
  });

  it("a merge shows the account that closes, the account that receives, and a caution", async () => {
    const op: Json = { source_account: null, body: { account_merge: BOB } };
    const run = await readback("show", envelope([op], ALICE), "--rpc-url", NO_SERVER);
    expect(run.code).toBe(0);
    expect(run.stdout).toContain(ALICE);
    expect(run.stdout).toContain(BOB);
    expect(run.stdout).toMatch(/close/i);
    expect(run.stdout).toMatch(/caution/i);
    expect(run.stdout).not.toMatch(/Readback does not explain it/i);
  });

  it("an unknown value gives the reason in each language, and the raw contents", async () => {
    const op: Json = { source_account: null, body: { change_trust: { line: USDC_ASSET, limit: "-1" } } };
    const packs = folder(Object.fromEntries(["en", "es", "fr"].map((locale) => [`${locale}.json`, JSON.stringify({ ...en, locale })])));
    for (const locale of ["en", "es", "fr"] as const) {
      const run = await readback("show", envelope([op], ALICE), "--rpc-url", NO_SERVER, "--locale", `${packs}/${locale}.json`);
      expect(run.code).toBe(0);
      expect(run.stdout).toContain(MESSAGES[locale].unknownValue);
      expect(run.stdout).not.toContain(MESSAGES[locale].notAContractCall);
      expect(run.stdout).toContain(USDC_ISSUER);
    }
  });

  it("the raw contents are still in the output", async () => {
    const op: Json = {
      source_account: null,
      body: { payment: { destination: BOB, asset: "native", amount: "250000000" } },
    };
    const run = await readback("show", envelope([op], ALICE), "--rpc-url", NO_SERVER);
    expect(run.code).toBe(0);
    expect(run.stdout).toContain("250000000");
    expect(run.stdout).toContain(BOB);
  });
});
