import type { AccountFlag } from "stellar-readback";
import { type ExchangeMessages, exchangeMessages } from "./messages-exchange.ts";

export type Locale = "en" | "es" | "fr";

/** All fixed UI text of `readback show` in one language. */
export interface ShowMessages {
  from: (source: string) => string;
  feeFrom: (payer: string) => string;
  operation: (position: number, type: string, source: string | null) => string;
  contract: string;
  asset: string;
  function: string;
  rawCall: string;
  unverified: (tokenContract?: string) => string;
  tokenFailed: string;
  omitted: (count: number) => string;
  unshownMembers: (count: number) => string;
  unshownItems: (count: number) => string;
  differentPayer: (payer: string, source: string) => string;
  extreme: Record<"zero" | "no_practical_limit" | "in_the_past", (label: string) => string>;
  ledgerPast: string;
  ledgerApprox: (seconds: number) => string;
  ledgerFieldPast: (label: string) => string;
  ledgerFieldApprox: (label: string, seconds: number) => string;
  timeIsOver: string;
  labelsListed: (name: string, draft: boolean) => string;
  labelsSameCode: (draft: boolean) => string;
  creation: string;
  permissionFrom: (authorizer: string | null) => string;
  delegatesLabel: string;
  expires: (ledger: number) => string;
  addressNotSigned: string;
  failed: string;
  labelsAreStatements: string;
  notAContractCall: string;
  unknownValue: string;
  uploadContract: string;
  createContract: string;
  // Transaction conditions (CLI-12)
  feeMax: string;
  feePayer: string;
  feeInner: string;
  memoLabel: string;
  memoNone: string;
  memoText: string;
  memoId: string;
  memoHash: string;
  memoReturn: string;
  timeLabel: string;
  noTimeLimit: string;
  notBefore: string;
  notAfter: string;
  ledgerFirst: string;
  ledgerBefore: string;
  seqMinimum: string;
  seqMinimumAge: string;
  seqLedgerGap: string;
  extraSigner: string;
  /** Path payments and offers. */
  exchange: ExchangeMessages;
  // Classic operations (CLI-13)
  paymentSentence: (amount: string, recipient: string) => string;
  createAccountSentence: (newAccount: string, balance: string) => string;
  changeTrustAddSentence: (account: string, target: string) => string;
  changeTrustRemoveSentence: (account: string, target: string) => string;
  changeTrustPoolSentence: (account: string, pair: string) => string;
  setOptionsSentence: (account: string) => string;
  accountMergeSentence: (closes: string, receives: string) => string;
  payer: string;
  recipient: string;
  amount: string;
  newAccount: string;
  startingBalance: string;
  account: string;
  assetLine: string;
  poolAssets: string;
  poolFee: string;
  poolId: string;
  limit: string;
  limitRemove: string;
  limitMaximum: string;
  closesAccount: string;
  receivesAccount: string;
  inflationDest: string;
  clearFlags: string;
  setFlags: string;
  /** The plain words of each account flag, as the web page shows them. */
  flags: Record<AccountFlag, string>;
  masterWeight: string;
  lowThreshold: string;
  medThreshold: string;
  highThreshold: string;
  homeDomain: string;
  homeDomainClear: string;
  signerAdd: string;
  signerRemove: string;
  signerWeight: (key: string, weight: number) => string;
  setOptionsCaution: string;
  accountMergeCaution: string;
}

export type AllMessages = Record<Locale, ShowMessages>;

function approxUnit(seconds: number, units: { d: [string, string]; h: [string, string]; m: [string, string]; s: [string, string] }): string {
  const pick = (n: number, [one, many]: [string, string]): string => `${n} ${n === 1 ? one : many}`;
  if (seconds >= 86_400) return pick(Math.round(seconds / 86_400), units.d);
  if (seconds >= 3_600) return pick(Math.round(seconds / 3_600), units.h);
  if (seconds >= 60) return pick(Math.round(seconds / 60), units.m);
  return pick(seconds, units.s);
}

const EN_UNITS = { d: ["day", "days"], h: ["hour", "hours"], m: ["minute", "minutes"], s: ["second", "seconds"] } as {
  d: [string, string]; h: [string, string]; m: [string, string]; s: [string, string];
};
const ES_UNITS = { d: ["día", "días"], h: ["hora", "horas"], m: ["minuto", "minutos"], s: ["segundo", "segundos"] } as {
  d: [string, string]; h: [string, string]; m: [string, string]; s: [string, string];
};
const FR_UNITS = { d: ["jour", "jours"], h: ["heure", "heures"], m: ["minute", "minutes"], s: ["seconde", "secondes"] } as {
  d: [string, string]; h: [string, string]; m: [string, string]; s: [string, string];
};

const en: ShowMessages = {
  exchange: exchangeMessages("en"),
  from: (source) => `From ${source}`,
  feeFrom: (payer) => `Fee paid by ${payer}`,
  operation: (position, type, source) => `Operation ${position}: ${type}${source === null ? "" : ` from ${source}`}`,
  contract: "Contract",
  asset: "Asset",
  function: "Function",
  rawCall: "Raw call",
  unverified: (tokenContract) =>
    `  (unverified: the token contract gives this name and scale${tokenContract === undefined ? "" : `; token contract ${tokenContract}`})`,
  tokenFailed: "  (token scale could not be read from the network)",
  omitted: (count) => `+${count} more in the raw call`,
  unshownMembers: (count) =>
    `CAUTION: ${count} struct or tuple ${count === 1 ? "member has" : "members have"} no label. Read ${count === 1 ? "it" : "them"} in the raw call.`,
  unshownItems: (count) =>
    `CAUTION: ${count} list ${count === 1 ? "item has" : "items have"} no label. Read ${count === 1 ? "it" : "them"} in the raw call.`,
  differentPayer: (payer, source) =>
    `CAUTION: This call approves spending from ${payer}, not the transaction account ${source}.`,
  extreme: {
    zero: (label) => `${label}: this number is 0.`,
    no_practical_limit: (label) => `${label}: this is the largest possible number, so there is no practical limit.`,
    in_the_past: (label) => `${label}: this time is in the past, by the clock of this computer.`,
  },
  ledgerPast: "in the past",
  ledgerApprox: (seconds) => `about ${approxUnit(seconds, EN_UNITS)}`,
  ledgerFieldPast: (label) => `${label}: this ledger is in the past.`,
  ledgerFieldApprox: (label, seconds) => `${label}: about ${approxUnit(seconds, EN_UNITS)} from now.`,
  timeIsOver: "in the past, by the clock of this computer",
  labelsListed: (name, draft) => `Labels: ${name}.${draft ? " Draft: no person has reviewed them." : ""}`,
  labelsSameCode: (draft) =>
    `CAUTION: These labels were written for another contract with the same code.${draft ? " Draft: no person has reviewed them." : ""}`,
  creation: "Create a contract. Readback does not explain this.",
  permissionFrom: (authorizer) => `Permission from ${authorizer ?? "an account that this data does not name"}`,
  delegatesLabel: "Delegates",
  expires: (ledger) => `Expires at ledger ${ledger}`,
  addressNotSigned: "The signature does not cover the account address (old type of permission).",
  failed: "This transaction FAILED. It did not do what is shown here. The network charged only the fee.",
  labelsAreStatements: "Labels are statements by their authors. They do not show if a contract is honest.",
  notAContractCall: "This operation is not a contract call. Readback does not explain it.",
  unknownValue: "This operation has a value that this version of Readback does not know. Readback does not explain it.",
  uploadContract: "This operation uploads contract code. Readback does not explain it.",
  createContract: "This operation creates a contract. Readback does not explain it.",
  feeMax: "Max. fee",
  feePayer: "Fee paid by",
  feeInner: "Inner fee",
  memoLabel: "Memo",
  memoNone: "No memo",
  memoText: "Memo (text)",
  memoId: "Memo (ID)",
  memoHash: "Memo (hash)",
  memoReturn: "Memo (return hash)",
  timeLabel: "Time limit",
  noTimeLimit: "No time limit",
  notBefore: "Not before",
  notAfter: "Not after",
  ledgerFirst: "First ledger",
  ledgerBefore: "Before ledger",
  seqMinimum: "Min. sequence",
  seqMinimumAge: "Min. sequence age",
  seqLedgerGap: "Min. ledger gap",
  extraSigner: "Extra signer",
  paymentSentence: (amount, recipient) => `Send ${amount} to ${recipient}`,
  createAccountSentence: (newAccount, balance) => `Create account ${newAccount} with ${balance}`,
  changeTrustAddSentence: (account, target) => `Allow ${account} to hold ${target}`,
  changeTrustRemoveSentence: (account, target) => `Remove trustline for ${target} from ${account}`,
  changeTrustPoolSentence: (account, pair) => `Allow ${account} to hold pool shares for ${pair}`,
  setOptionsSentence: (account) => `Change account settings for ${account}`,
  accountMergeSentence: (closes, receives) => `Close account ${closes} and send all its XLM to ${receives}`,
  payer: "From",
  recipient: "Recipient",
  amount: "Amount",
  newAccount: "New account",
  startingBalance: "Starting balance",
  account: "Account",
  assetLine: "Asset",
  poolAssets: "Pool assets",
  poolFee: "Pool fee",
  poolId: "Pool ID",
  limit: "Limit",
  limitRemove: "0 (remove trustline)",
  limitMaximum: "Maximum (no limit)",
  closesAccount: "Account to close",
  receivesAccount: "Receives all XLM",
  inflationDest: "Inflation destination",
  clearFlags: "Clear flags",
  setFlags: "Set flags",
  flags: {
    auth_required: "Authorization required",
    auth_revocable: "Authorization revocable",
    auth_immutable: "Authorization immutable",
    auth_clawback_enabled: "Clawback enabled",
  },
  masterWeight: "Master key weight",
  lowThreshold: "Low threshold",
  medThreshold: "Medium threshold",
  highThreshold: "High threshold",
  homeDomain: "Home domain",
  homeDomainClear: "(clear)",
  signerAdd: "Set signer",
  signerRemove: "Remove signer",
  signerWeight: (key, weight) => `${key} (weight ${weight})`,
  setOptionsCaution: "CAUTION: Changing signers, weights or thresholds can give away control of this account.",
  accountMergeCaution: "CAUTION: Closing an account sends all its XLM away and cannot be undone.",
};

const es: ShowMessages = {
  exchange: exchangeMessages("es"),
  from: (source) => `Desde ${source}`,
  feeFrom: (payer) => `Comisión pagada por ${payer}`,
  operation: (position, type, source) => `Operación ${position}: ${type}${source === null ? "" : ` desde ${source}`}`,
  contract: "Contrato",
  asset: "Activo",
  function: "Función",
  rawCall: "Llamada original",
  unverified: (tokenContract) =>
    `  (sin comprobar: el contrato del token da este nombre y escala${tokenContract === undefined ? "" : `; contrato del token ${tokenContract}`})`,
  tokenFailed: "  (no se pudo leer la escala del token desde la red)",
  omitted: (count) => `+${count} más en la llamada original`,
  unshownMembers: (count) =>
    `ATENCIÓN: ${count} ${count === 1 ? "miembro de una estructura o tupla no tiene" : "miembros de estructuras o tuplas no tienen"} etiqueta. Léelo en la llamada original.`,
  unshownItems: (count) =>
    `ATENCIÓN: ${count} ${count === 1 ? "elemento de una lista no tiene" : "elementos de una lista no tienen"} etiqueta. Léelo en la llamada original.`,
  differentPayer: (payer, source) =>
    `ATENCIÓN: Esta llamada aprueba el gasto desde ${payer}, no desde la cuenta de la transacción ${source}.`,
  extreme: {
    zero: (label) => `${label}: este número es 0.`,
    no_practical_limit: (label) => `${label}: es el número más grande posible, así que no hay un límite práctico.`,
    in_the_past: (label) => `${label}: esta fecha ya pasó, según el reloj de este ordenador.`,
  },
  ledgerPast: "en el pasado",
  ledgerApprox: (seconds) => `aprox. ${approxUnit(seconds, ES_UNITS)}`,
  ledgerFieldPast: (label) => `${label}: este ledger ya pasó.`,
  ledgerFieldApprox: (label, seconds) => `${label}: en aprox. ${approxUnit(seconds, ES_UNITS)}.`,
  timeIsOver: "ya pasó, según el reloj de este ordenador",
  labelsListed: (name, draft) => `Etiquetas: ${name}.${draft ? " Borrador: ninguna persona las ha revisado." : ""}`,
  labelsSameCode: (draft) =>
    `ATENCIÓN: Estas etiquetas se escribieron para otro contrato con el mismo código.${draft ? " Borrador: ninguna persona las ha revisado." : ""}`,
  creation: "Crear un contrato. Readback no explica esto.",
  permissionFrom: (authorizer) => `Permiso de ${authorizer ?? "una cuenta que estos datos no nombran"}`,
  delegatesLabel: "Delegados",
  expires: (ledger) => `Vence en el ledger ${ledger}`,
  addressNotSigned: "La firma no cubre la dirección de la cuenta (tipo antiguo de permiso).",
  failed: "Esta transacción FALLÓ. No hizo lo que se muestra aquí. La red solo cobró la comisión.",
  labelsAreStatements: "Las etiquetas son declaraciones de sus autores. No demuestran si un contrato es honesto.",
  notAContractCall: "Esta operación no es una llamada a un contrato. Readback no la explica.",
  unknownValue: "Esta operación tiene un valor que esta versión de Readback no conoce. Readback no la explica.",
  uploadContract: "Esta operación sube código de un contrato. Readback no la explica.",
  createContract: "Esta operación crea un contrato. Readback no la explica.",
  feeMax: "Comisión máx.",
  feePayer: "Comisión pagada por",
  feeInner: "Comisión interna",
  memoLabel: "Memo",
  memoNone: "Sin memo",
  memoText: "Memo (texto)",
  memoId: "Memo (ID)",
  memoHash: "Memo (hash)",
  memoReturn: "Memo (hash de retorno)",
  timeLabel: "Límite de tiempo",
  noTimeLimit: "Sin límite de tiempo",
  notBefore: "No antes de",
  notAfter: "No después de",
  ledgerFirst: "Primer ledger",
  ledgerBefore: "Antes del ledger",
  seqMinimum: "Secuencia mín.",
  seqMinimumAge: "Edad mín. de secuencia",
  seqLedgerGap: "Diferencia mín. de ledgers",
  extraSigner: "Firmante adicional",
  paymentSentence: (amount, recipient) => `Enviar ${amount} a ${recipient}`,
  createAccountSentence: (newAccount, balance) => `Crear la cuenta ${newAccount} con ${balance}`,
  changeTrustAddSentence: (account, target) => `Permitir que ${account} tenga ${target}`,
  changeTrustRemoveSentence: (account, target) => `Quitar el activo ${target} de ${account}`,
  changeTrustPoolSentence: (account, pair) => `Permitir que ${account} tenga participaciones del fondo ${pair}`,
  setOptionsSentence: (account) => `Cambiar la configuración de la cuenta ${account}`,
  accountMergeSentence: (closes, receives) => `Cerrar la cuenta ${closes} y enviar todo su XLM a ${receives}`,
  payer: "Desde",
  recipient: "Destinatario",
  amount: "Cantidad",
  newAccount: "Cuenta nueva",
  startingBalance: "Saldo inicial",
  account: "Cuenta",
  assetLine: "Activo",
  poolAssets: "Activos del fondo",
  poolFee: "Comisión del fondo",
  poolId: "ID del fondo",
  limit: "Límite",
  limitRemove: "0 (quitar línea)",
  limitMaximum: "Máximo (sin límite)",
  closesAccount: "Cuenta que se cierra",
  receivesAccount: "Recibe todo el XLM",
  inflationDest: "Destino de inflación",
  clearFlags: "Quitar banderas",
  setFlags: "Activar banderas",
  flags: {
    auth_required: "Autorización requerida",
    auth_revocable: "Autorización revocable",
    auth_immutable: "Autorización inmutable",
    auth_clawback_enabled: "Recuperación activada",
  },
  masterWeight: "Peso de la clave principal",
  lowThreshold: "Umbral bajo",
  medThreshold: "Umbral medio",
  highThreshold: "Umbral alto",
  homeDomain: "Dominio principal",
  homeDomainClear: "(borrar)",
  signerAdd: "Fijar firmante",
  signerRemove: "Quitar firmante",
  signerWeight: (key, weight) => `${key} (peso ${weight})`,
  setOptionsCaution: "ATENCIÓN: Cambiar firmantes, pesos o umbrales puede entregar el control de esta cuenta.",
  accountMergeCaution: "ATENCIÓN: Cerrar una cuenta envía todo su XLM y no se puede deshacer.",
};

const fr: ShowMessages = {
  exchange: exchangeMessages("fr"),
  from: (source) => `Depuis ${source}`,
  feeFrom: (payer) => `Frais payés par ${payer}`,
  operation: (position, type, source) => `Opération ${position} : ${type}${source === null ? "" : ` depuis ${source}`}`,
  contract: "Contrat",
  asset: "Actif",
  function: "Fonction",
  rawCall: "Appel brut",
  unverified: (tokenContract) =>
    `  (non contrôlé : le contrat du jeton donne ce nom et cette échelle${tokenContract === undefined ? "" : ` ; contrat du jeton ${tokenContract}`})`,
  tokenFailed: "  (l’échelle du jeton n’a pas pu être lue depuis le réseau)",
  omitted: (count) => `+${count} de plus dans l’appel brut`,
  unshownMembers: (count) =>
    `ATTENTION : ${count} ${count === 1 ? "membre d’une structure ou d’un tuple n’a" : "membres de structures ou de tuples n’ont"} pas d’étiquette. Lisez-le dans l’appel brut.`,
  unshownItems: (count) =>
    `ATTENTION : ${count} ${count === 1 ? "élément de liste n’a" : "éléments de liste n’ont"} pas d’étiquette. Lisez-le dans l’appel brut.`,
  differentPayer: (payer, source) =>
    `ATTENTION : Cet appel approuve une dépense depuis ${payer}, pas depuis le compte de la transaction ${source}.`,
  extreme: {
    zero: (label) => `${label} : ce nombre est 0.`,
    no_practical_limit: (label) => `${label} : c’est le plus grand nombre possible, donc il n’y a pas de limite pratique.`,
    in_the_past: (label) => `${label} : cette date est passée, selon l’horloge de cet ordinateur.`,
  },
  ledgerPast: "dans le passé",
  ledgerApprox: (seconds) => `environ ${approxUnit(seconds, FR_UNITS)}`,
  ledgerFieldPast: (label) => `${label} : ce ledger est passé.`,
  ledgerFieldApprox: (label, seconds) => `${label} : dans environ ${approxUnit(seconds, FR_UNITS)}.`,
  timeIsOver: "date passée, selon l’horloge de cet ordinateur",
  labelsListed: (name, draft) => `Étiquettes : ${name}.${draft ? " Brouillon : personne ne les a relues." : ""}`,
  labelsSameCode: (draft) =>
    `ATTENTION : Ces étiquettes ont été écrites pour un autre contrat avec le même code.${draft ? " Brouillon : personne ne les a relues." : ""}`,
  creation: "Créer un contrat. Readback n’explique pas cela.",
  permissionFrom: (authorizer) => `Permission de ${authorizer ?? "un compte que ces données ne nomment pas"}`,
  delegatesLabel: "Délégués",
  expires: (ledger) => `Expire au ledger ${ledger}`,
  addressNotSigned: "La signature ne couvre pas l’adresse du compte (ancien type de permission).",
  failed: "Cette transaction a ÉCHOUÉ. Elle n’a pas fait ce qui est affiché ici. Le réseau a prélevé seulement les frais.",
  labelsAreStatements: "Les étiquettes sont des déclarations de leurs auteurs. Elles ne montrent pas si un contrat est honnête.",
  notAContractCall: "Cette opération n’est pas un appel de contrat. Readback ne l’explique pas.",
  unknownValue: "Cette opération contient une valeur que cette version de Readback ne connaît pas. Readback ne l’explique pas.",
  uploadContract: "Cette opération envoie du code de contrat. Readback ne l’explique pas.",
  createContract: "Cette opération crée un contrat. Readback ne l’explique pas.",
  feeMax: "Frais max.",
  feePayer: "Frais payés par",
  feeInner: "Frais internes",
  memoLabel: "Mémo",
  memoNone: "Aucun mémo",
  memoText: "Mémo (texte)",
  memoId: "Mémo (ID)",
  memoHash: "Mémo (hash)",
  memoReturn: "Mémo (hash de retour)",
  timeLabel: "Limite de temps",
  noTimeLimit: "Aucune limite de temps",
  notBefore: "Pas avant",
  notAfter: "Pas après",
  ledgerFirst: "Premier ledger",
  ledgerBefore: "Avant le ledger",
  seqMinimum: "Séquence min.",
  seqMinimumAge: "Âge min. de séquence",
  seqLedgerGap: "Écart min. de ledgers",
  extraSigner: "Signataire en plus",
  paymentSentence: (amount, recipient) => `Envoyer ${amount} à ${recipient}`,
  createAccountSentence: (newAccount, balance) => `Créer le compte ${newAccount} avec ${balance}`,
  changeTrustAddSentence: (account, target) => `Autoriser ${account} à détenir ${target}`,
  changeTrustRemoveSentence: (account, target) => `Retirer l’actif ${target} de ${account}`,
  changeTrustPoolSentence: (account, pair) => `Autoriser ${account} à détenir des parts du fonds ${pair}`,
  setOptionsSentence: (account) => `Changer les réglages du compte ${account}`,
  accountMergeSentence: (closes, receives) => `Fermer le compte ${closes} et envoyer tout son XLM à ${receives}`,
  payer: "Depuis",
  recipient: "Destinataire",
  amount: "Montant",
  newAccount: "Nouveau compte",
  startingBalance: "Solde initial",
  account: "Compte",
  assetLine: "Actif",
  poolAssets: "Actifs du fonds",
  poolFee: "Frais du fonds",
  poolId: "ID du fonds",
  limit: "Limite",
  limitRemove: "0 (retirer la ligne)",
  limitMaximum: "Maximum (sans limite)",
  closesAccount: "Compte à fermer",
  receivesAccount: "Reçoit tout le XLM",
  inflationDest: "Destination d’inflation",
  clearFlags: "Retirer les drapeaux",
  setFlags: "Activer les drapeaux",
  flags: {
    auth_required: "Autorisation requise",
    auth_revocable: "Autorisation révocable",
    auth_immutable: "Autorisation immuable",
    auth_clawback_enabled: "Récupération activée",
  },
  masterWeight: "Poids de la clé principale",
  lowThreshold: "Seuil bas",
  medThreshold: "Seuil moyen",
  highThreshold: "Seuil haut",
  homeDomain: "Domaine principal",
  homeDomainClear: "(effacer)",
  signerAdd: "Définir le signataire",
  signerRemove: "Retirer le signataire",
  signerWeight: (key, weight) => `${key} (poids ${weight})`,
  setOptionsCaution: "ATTENTION : Changer les signataires, poids ou seuils peut donner le contrôle de ce compte.",
  accountMergeCaution: "ATTENTION : Fermer un compte envoie tout son XLM et ne peut pas être annulé.",
};

export const MESSAGES: AllMessages = { en, es, fr };

/** Returns the fixed CLI messages for `locale`, falling back to English for other locales. */
export function messagesFor(locale: string): ShowMessages {
  const base = locale.toLowerCase().split("-")[0] ?? "en";
  return Object.hasOwn(MESSAGES, base) ? MESSAGES[base as Locale] : MESSAGES.en;
}
