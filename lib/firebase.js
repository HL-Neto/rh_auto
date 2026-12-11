import fs from "node:fs";

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

/**
 * Lê a conta de serviço do Firebase.
 * - FIREBASE_SERVICE_ACCOUNT: o JSON inteiro, ou o JSON em base64 (Vercel).
 * - FIREBASE_CREDENTIALS_PATH: caminho do arquivo JSON (desenvolvimento local).
 */
function contaDeServico() {
  const bruto = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();

  if (bruto) {
    const json = bruto.startsWith("{")
      ? bruto
      : Buffer.from(bruto, "base64").toString("utf8");

    return JSON.parse(json);
  }

  const caminho = process.env.FIREBASE_CREDENTIALS_PATH;

  if (caminho && fs.existsSync(caminho)) {
    return JSON.parse(fs.readFileSync(caminho, "utf8"));
  }

  throw new Error(
    "Credencial do Firebase não configurada. Defina FIREBASE_SERVICE_ACCOUNT."
  );
}

/** Firestore inicializado uma única vez por instância. */
export function db() {
  if (!getApps().length) {
    initializeApp({ credential: cert(contaDeServico()) });
  }

  return getFirestore();
}
