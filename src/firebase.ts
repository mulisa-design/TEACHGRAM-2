import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  type Auth,
  type User,
  type UserCredential,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const hasCustomEnvConfig = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY &&
    import.meta.env.VITE_FIREBASE_PROJECT_ID &&
    import.meta.env.VITE_FIREBASE_APP_ID
);

const activeFirebaseConfig = hasCustomEnvConfig
  ? {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain:
        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
        `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebaseapp.com`,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket:
        import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
        `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebasestorage.app`,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    }
  : firebaseConfig;

export const app = getApps().length
  ? getApp()
  : initializeApp(activeFirebaseConfig);

const activeDatabaseId = hasCustomEnvConfig
  ? import.meta.env.VITE_FIREBASE_DATABASE_ID || ''
  : firebaseConfig.firestoreDatabaseId;

function createFirestoreInstance() {
  try {
    return activeDatabaseId
      ? initializeFirestore(
          app,
          { experimentalAutoDetectLongPolling: true },
          activeDatabaseId
        )
      : initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  } catch {
    return activeDatabaseId
      ? getFirestore(app, activeDatabaseId)
      : getFirestore(app);
  }
}

export const db = createFirestoreInstance();

export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function handleGoogleSignIn(
  authInstance: Auth,
  setBannerError: (message: string | null) => void
): Promise<UserCredential | null> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    return await signInWithPopup(authInstance, provider);
  } catch (err) {
    const errObj = (err || {}) as { code?: string; message?: string };
    const code = errObj.code || '';

    // 1. Niba ari popup yafunzwe cyangwa yakuweho, ntukavuge ko domain itazwi
    if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
      setBannerError(
        'Popup yahagaritswe na browser. Tugiye gukoresha redirect...'
      );
      await signInWithRedirect(authInstance, provider);
      return null;
    }

    // 2. Niba Firebase koko ivuze ko domain itazwi, reba niba authDomain ari yo
    if (code === 'auth/unauthorized-domain') {
      const host =
        typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      setBannerError(
        `Domain "${host}" yanze kuri authDomain (${authInstance.app.options.authDomain}).`
      );
      return null;
    }

    if (code === 'auth/popup-closed-by-user') {
      return null;
    }

    setBannerError(errObj.message || 'Kwinjira na Google byanze.');
    return null;
  }
}

export async function signInWithGoogleSmart(): Promise<User | null> {
  try {
    // Stay synchronous on click so browsers don't block the popup
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/cancelled-popup-request'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function finishGoogleRedirectSignIn(): Promise<User | null> {
  const result = await getRedirectResult(auth);
  return result?.user ?? null;
}

export function getReadableAuthError(
  err: unknown,
  hostname = typeof window !== 'undefined' ? window.location.hostname : 'this domain'
): string {
  const errObj = (err || {}) as { code?: string; message?: string };
  switch (errObj.code) {
    case 'auth/popup-blocked':
      return 'Popup yahagaritswe na browser. Tugiye gukoresha redirect...';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    case 'auth/unauthorized-domain':
      return `Domain "${hostname}" yanze kuri authDomain (${auth.app.options.authDomain}).`;
    case 'auth/operation-not-allowed':
      return 'This sign-in method is disabled in Firebase Console. Enable it under Authentication → Sign-in method.';
    default:
      return errObj.message || 'Kwinjira na Google byanze.';
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();
