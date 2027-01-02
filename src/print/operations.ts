import type { AccountFlag, ExplainedOperation, Line, TrustLimit } from "stellar-readback";
import type { ShowMessages } from "../messages.ts";
import { formatSigner } from "./conditions.ts";
import { formatOffer, formatPathPayment } from "./exchange.ts";
import { accountText, assetText, type OperationText } from "./parts.ts";

/** The plain words of each flag, with the technical name after it, as the web page has them. */
function flagText(flags: AccountFlag[], msg: ShowMessages): string {
  return flags.map(flag => `${msg.flags[flag]} (${flag})`).join(", ");
}

function limitText(limit: TrustLimit, msg: ShowMessages): string {
  switch (limit.kind) {
    case "remove":
      return msg.limitRemove;
    case "maximum":
      return msg.limitMaximum;
    case "units":
      return limit.formatted;
  }
}

/**
 * Formats an explained classic operation using localized labels. Returns null for a type that a newer core explains and
 * this version does not know. The caller then prints the raw contents.
 */
export function formatOperation(op: ExplainedOperation, msg: ShowMessages): OperationText | null {
  switch (op.kind) {
    case "payment": {
      const amount = `${op.amount.formatted} ${assetText(op.amount.asset)}`;
      const to = accountText(op.to);
      return {
        sentence: msg.paymentSentence(amount, to),
        lines: [
          { label: msg.payer, value: accountText(op.from) },
          { label: msg.recipient, value: to },
          { label: msg.amount, value: amount },
        ],
      };
    }
    case "pathPaymentStrictSend":
    case "pathPaymentStrictReceive":
      return formatPathPayment(op, msg);
    case "manageSellOffer":
    case "manageBuyOffer":
    case "createPassiveSellOffer":
      return formatOffer(op, msg);
    case "createAccount": {
      const balance = `${op.startingBalance.formatted} XLM`;
      return {
        sentence: msg.createAccountSentence(op.newAccount, balance),
        lines: [
          { label: msg.payer, value: accountText(op.from) },
          { label: msg.newAccount, value: op.newAccount },
          { label: msg.startingBalance, value: balance },
        ],
      };
    }
    case "changeTrust": {
      const account = accountText(op.account);
      const limit = limitText(op.limit, msg);
      if (op.line.kind === "asset") {
        const asset = assetText(op.line.asset);
        return {
          sentence: op.limit.kind === "remove"
            ? msg.changeTrustRemoveSentence(account, asset)
            : msg.changeTrustAddSentence(account, asset),
          lines: [
            { label: msg.account, value: account },
            { label: msg.assetLine, value: asset },
            { label: msg.limit, value: limit },
          ],
        };
      }
      const pair = `${assetText(op.line.assets[0])} / ${assetText(op.line.assets[1])}`;
      return {
        sentence: op.limit.kind === "remove"
          ? msg.changeTrustRemoveSentence(account, pair)
          : msg.changeTrustPoolSentence(account, pair),
        lines: [
          { label: msg.account, value: account },
          { label: msg.poolAssets, value: pair },
          { label: msg.poolFee, value: `${op.line.feeBasisPoints} bps` },
          { label: msg.poolId, value: op.line.poolId },
          { label: msg.limit, value: limit },
        ],
      };
    }
    case "setOptions": {
      const account = accountText(op.account);
      const lines: Line[] = [{ label: msg.account, value: account }];
      for (const change of op.changes) {
        switch (change.setting) {
          case "inflationDest":
            lines.push({ label: msg.inflationDest, value: change.account });
            break;
          case "clearFlags":
            lines.push({ label: msg.clearFlags, value: flagText(change.flags, msg) });
            break;
          case "setFlags":
            lines.push({ label: msg.setFlags, value: flagText(change.flags, msg) });
            break;
          case "masterWeight":
            lines.push({ label: msg.masterWeight, value: String(change.weight) });
            break;
          case "lowThreshold":
            lines.push({ label: msg.lowThreshold, value: String(change.weight) });
            break;
          case "medThreshold":
            lines.push({ label: msg.medThreshold, value: String(change.weight) });
            break;
          case "highThreshold":
            lines.push({ label: msg.highThreshold, value: String(change.weight) });
            break;
          case "homeDomain":
            lines.push({ label: msg.homeDomain, value: change.domain === "" ? msg.homeDomainClear : change.domain });
            break;
          case "signer": {
            const key = formatSigner(change.key);
            lines.push({
              label: change.weight === 0 ? msg.signerRemove : msg.signerAdd,
              value: change.weight === 0 ? key : msg.signerWeight(key, change.weight),
            });
            break;
          }
        }
      }
      return {
        sentence: msg.setOptionsSentence(account),
        lines,
        caution: msg.setOptionsCaution,
      };
    }
    case "accountMerge": {
      const closes = accountText(op.closes);
      const receives = accountText(op.receives);
      return {
        sentence: msg.accountMergeSentence(closes, receives),
        lines: [
          { label: msg.closesAccount, value: closes },
          { label: msg.receivesAccount, value: receives },
        ],
        caution: msg.accountMergeCaution,
      };
    }
    default:
      return null;
  }
}
