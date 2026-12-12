import type { VocabularyWord, TranslationRecord } from './firestoreService';

const DB_NAME = 'deutschmate_offline_db';
const DB_VERSION = 1;
const VOCAB_STORE = 'vocabulary_store';
const TRANSLATION_STORE = 'translation_store';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(VOCAB_STORE)) {
        db.createObjectStore(VOCAB_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(TRANSLATION_STORE)) {
        db.createObjectStore(TRANSLATION_STORE, { keyPath: 'id' });
      }
    };
  });
}

export async function saveVocabToIndexedDb(uid: string, words: VocabularyWord[]): Promise<void> {
  try {
    const db = await openDatabase();
    const tx = db.transaction(VOCAB_STORE, 'readwrite');
    const store = tx.objectStore(VOCAB_STORE);
    for (const word of words) {
      store.put({ ...word, uid });
    }
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB vocab save error:', err);
  }
}

export async function loadVocabFromIndexedDb(uid: string): Promise<VocabularyWord[]> {
  try {
    const db = await openDatabase();
    const tx = db.transaction(VOCAB_STORE, 'readonly');
    const store = tx.objectStore(VOCAB_STORE);
    const request = store.getAll();
    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        const results = (request.result as VocabularyWord[]) || [];
        resolve(results.filter((w) => w.uid === uid || !w.uid));
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn('IndexedDB vocab load error:', err);
    return [];
  }
}

export async function saveTranslationsToIndexedDb(uid: string, records: TranslationRecord[]): Promise<void> {
  try {
    const db = await openDatabase();
    const tx = db.transaction(TRANSLATION_STORE, 'readwrite');
    const store = tx.objectStore(TRANSLATION_STORE);
    for (const rec of records) {
      store.put({ ...rec, uid });
    }
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB translations save error:', err);
  }
}

export async function loadTranslationsFromIndexedDb(uid: string): Promise<TranslationRecord[]> {
  try {
    const db = await openDatabase();
    const tx = db.transaction(TRANSLATION_STORE, 'readonly');
    const store = tx.objectStore(TRANSLATION_STORE);
    const request = store.getAll();
    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        const results = (request.result as TranslationRecord[]) || [];
        resolve(results.filter((r) => r.uid === uid || !r.uid));
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn('IndexedDB translations load error:', err);
    return [];
  }
}
