import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, OAuthProvider } from 'firebase/auth';
import { getFirestore as getRealtimeFirestore } from 'firebase/firestore';
import { doc, getDoc, getFirestore } from 'firebase/firestore/lite';
import firebaseConfig from '../../firebase-applet-config.json';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const realtimeDb = getRealtimeFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const appleProvider = new OAuthProvider('apple.com');
appleProvider.addScope('email');
appleProvider.addScope('name');

export function isOfflineFirestoreError(err: unknown): boolean {
  const text = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    text.includes('client is offline') ||
    text.includes('could not reach cloud firestore backend') ||
    text.includes('unavailable') ||
    text.includes('network-request-failed') ||
    text.includes('failed to fetch') ||
    text.includes('networkerror') ||
    text.includes('load failed') ||
    text.includes('net::err_') ||
    text.includes('the operation could not be completed')
  );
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
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errMessage = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: errMessage,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) ?? [],
    },
    operationType,
    path,
  };
  if (isOfflineFirestoreError(error)) {
    console.warn('Firestore Offline Fallback:', JSON.stringify(errInfo));
  } else {
    console.error('Firestore Error:', JSON.stringify(errInfo));
  }
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(uid?: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  const current = auth.currentUser;
  const hasVerifiedOrExternalAuth = Boolean(
    current &&
      (current.emailVerified ||
        current.phoneNumber ||
        current.providerData.some((p) => p.providerId !== 'password')),
  );
  const targetUid = uid ?? (hasVerifiedOrExternalAuth ? current?.uid : undefined);
  if (!targetUid) {
    return;
  }
  try {
    await getDoc(doc(db, 'users', targetUid));
  } catch (error) {
    const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
    if (msg.includes('database') && msg.includes('does not exist')) {
      console.error('Please check your Firebase configuration.');
    } else if (isOfflineFirestoreError(error)) {
      console.warn('Firestore temporarily unreachable; using local fallback.');
    }
  }
}

void testConnection();
