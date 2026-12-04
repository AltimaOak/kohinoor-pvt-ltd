import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getDatabase } from "firebase-admin/database";

function getRealtimeDatabaseReference() {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  const databaseURL = process.env.FIREBASE_DATABASE_URL?.trim();
  const credentials = [projectId, clientEmail, privateKey, databaseURL];

  if (credentials.every((value) => !value)) return null;

  if (credentials.some((value) => !value)) {
    throw new Error(
      "Firebase configuration is incomplete. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, and FIREBASE_DATABASE_URL."
    );
  }

  const app =
    getApps().find((existingApp) => existingApp.name === "kohinoor") ??
    initializeApp(
      {
        credential: cert({
          projectId: projectId!,
          clientEmail: clientEmail!,
          privateKey: privateKey!,
        }),
        databaseURL,
      },
      "kohinoor"
    );

  return getDatabase(app).ref("kohinoor");
}

export async function readCloudDatabase<T>(): Promise<T | null> {
  const reference = getRealtimeDatabaseReference();
  if (!reference) return null;

  const snapshot = await reference.get();
  return snapshot.exists() ? (snapshot.val() as T) : null;
}

export async function writeCloudDatabase<T>(data: T): Promise<boolean> {
  const reference = getRealtimeDatabaseReference();
  if (!reference) return false;

  await reference.set(data);
  return true;
}
