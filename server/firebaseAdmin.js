import { initializeApp, cert, getApps, getApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import dotenv from 'dotenv';

dotenv.config();

let adminApp;

function initFirebaseAdmin() {
  if (getApps().length > 0) {
    return getApp();
  }

  const projectId = process.env.VITE_FIREBASE_PROJECT_ID || 'math-teacher-85289';

  if (process.env.GOOGLE_SERVICE_ACCOUNT_KEY) {
    try {
      const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY.trim();
      // If it's a raw JSON string, parse it directly; otherwise strip whitespace/newlines from base64 string
      const decodedKey = raw.startsWith('{')
        ? raw
        : Buffer.from(raw.replace(/\s+/g, ''), 'base64').toString('utf8');

      let serviceAccount;
      try {
        serviceAccount = JSON.parse(decodedKey);
      } catch (jsonErr) {
        console.warn('⚠️ Failed to parse GOOGLE_SERVICE_ACCOUNT_KEY as JSON. Please ensure it is valid JSON or Base64-encoded JSON:', jsonErr.message);
        serviceAccount = null;
      }

      if (serviceAccount && (!serviceAccount.client_email || !serviceAccount.private_key)) {
        console.warn('⚠️ GOOGLE_SERVICE_ACCOUNT_KEY JSON is missing required fields (client_email or private_key). Falling back to project ID credentials.');
        serviceAccount = null;
      }

      if (serviceAccount) {
        if (typeof serviceAccount.private_key === 'string') {
          serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
        }
        adminApp = initializeApp({
          credential: cert(serviceAccount),
          projectId: serviceAccount.project_id || projectId,
        });
        console.log('✅ Firebase Admin SDK initialized using service account credential.');
        return adminApp;
      }
    } catch (err) {
      console.warn('⚠️ Failed to initialize Firebase Admin with GOOGLE_SERVICE_ACCOUNT_KEY, falling back to default credentials:', err.message);
    }
  }

  adminApp = initializeApp({
    projectId,
  });
  console.log('ℹ️ Firebase Admin SDK initialized with project ID:', projectId);
  return adminApp;
}

const app = initFirebaseAdmin();
export const db = getFirestore(app);
export const auth = getAuth(app);
export default app;
