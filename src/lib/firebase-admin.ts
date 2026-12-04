import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getDatabase } from "firebase-admin/database";

const ADMIN_APP_NAME = "kohinoor-server";

function normalizePrivateKey(value: string | undefined): string | undefined {
  if (!value) return undefined;

  let privateKey = value.trim();
  if (
    (privateKey.startsWith('"') && privateKey.endsWith('"')) ||
    (privateKey.startsWith("'") && privateKey.endsWith("'"))
  ) {
    privateKey = privateKey.slice(1, -1);
  }

  privateKey = privateKey
    .replace(/\\+r\\+n/g, "\n")
    .replace(/\\+n/g, "\n")
    .replace(/\r\n/g, "\n");

  return privateKey;
}

function getAdminConfig() {
  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    process.env.FIREBASE_PROJECT_ID;
  const databaseURL =
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
    process.env.FIREBASE_DATABASE_URL;
  const clientEmail =
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL ||
    process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = normalizePrivateKey(
    process.env.FIREBASE_ADMIN_PRIVATE_KEY ||
    process.env.FIREBASE_PRIVATE_KEY
  );

  if (!projectId || !databaseURL || !clientEmail || !privateKey) return null;

  return { projectId, databaseURL, clientEmail, privateKey };
}

function getAdminApp() {
  const config = getAdminConfig();
  if (!config) return null;

  return getApps().find((existingApp) => existingApp.name === ADMIN_APP_NAME) ||
    initializeApp({
      credential: cert({
        projectId: config.projectId,
        clientEmail: config.clientEmail,
        privateKey: config.privateKey,
      }),
      databaseURL: config.databaseURL,
    }, ADMIN_APP_NAME);
}

export function isFirebaseAdminConfigured(): boolean {
  return getAdminConfig() !== null;
}

export async function readFromFirebaseAdminDb<T>(dbPath: string): Promise<T | null> {
  const app = getAdminApp();
  if (!app) return null;

  const cleanPath = dbPath.replace(/^\/+|\/+$/g, "");
  const snapshot = await getDatabase(app).ref(cleanPath).get();
  return snapshot.exists() ? snapshot.val() as T : null;
}

export async function writeToFirebaseAdminDb<T>(dbPath: string, data: T): Promise<boolean> {
  try {
    const app = getAdminApp();
    if (!app) {
      console.error(
        "[FIREBASE ADMIN CONFIG MISSING]: Set FIREBASE_ADMIN_CLIENT_EMAIL and FIREBASE_ADMIN_PRIVATE_KEY."
      );
      return false;
    }

    const cleanPath = dbPath.replace(/^\/+|\/+$/g, "");
    await getDatabase(app).ref(cleanPath).set(data);
    return true;
  } catch (error) {
    console.error("[FIREBASE ADMIN DATABASE WRITE ERROR]:", error);
    return false;
  }
}
