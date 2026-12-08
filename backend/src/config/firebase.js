import admin from 'firebase-admin';
import { env } from './env.js';

let firebaseApp;

export const getFirebaseAdmin = () => {
  if (!firebaseApp) {
    if (admin.apps.length > 0) {
      firebaseApp = admin.app();
    } else {
      firebaseApp = admin.initializeApp({
        credential: admin.credential.cert({
          projectId: env.firebaseProjectId,
          clientEmail: env.firebaseClientEmail,
          privateKey: env.firebasePrivateKey,
        }),
      });
    }
  }
  return firebaseApp;
};

export const verifyIdToken = async (idToken) => {
  const app = getFirebaseAdmin();
  return app.auth().verifyIdToken(idToken);
};
