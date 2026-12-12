import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore/lite';
import { db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeAvatarId } from './avatars';
import { DEFAULT_LANGUAGE, findLanguageByCode } from './languages';
import { buildZeroDefaultProfile } from './profileDefaults';
import { BLUEPRINT_LIMITS, clampStr, sanitizeId } from './validation';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  level: string;
  targetExam: string;
  nativeLanguageCode: string;
  nativeLanguageName: string;
  country?: string;
  stateRegion?: string;
  avatarId?: string;
  streakDays: number;
  bestStreakDays: number;
  wordsLearned: number;
  completedLessons: number;
  dailyGoalMinutes: number;
  currentStudyMinutes: number;
  speechPlaybackRate: number;
  useManglishTransliteration: boolean;
  dailyStudyReminder: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface TranslationRecord {
  id: string;
  uid: string;
  sourceGerman: string;
  phonetic: string;
  english: string;
  englishGrammarNote: string;
  nativeLanguageCode: string;
  nativeLanguageName: string;
  nativeTranslation: string;
  nativeTransliteration: string;
  nativeCulturalNote: string;
  exampleGerman: string;
  exampleEnglish: string;
  exampleNative: string;
  isFavorite: boolean;
  createdAtMs: number;
}

export type CefrVocabLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface VocabularyWord {
  id: string;
  uid: string;
  german: string;
  article?: string;
  plural?: string;
  ipa?: string;
  english: string;
  nativeLanguageCode: string;
  nativeMeaning: string;
  exampleGerman: string;
  exampleEnglish: string;
  exampleNative: string;
  category: string;
  level: CefrVocabLevel;
  isVerb?: boolean;
  isFavorite: boolean;
  isLearned: boolean;
  needsPractice: boolean;
  updatedAtMs: number;
}

export interface ExamAttemptRecord {
  id: string;
  uid: string;
  examTitle: string;
  score: number;
  maxScore: number;
  passed: boolean;
  completedAtMs: number;
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export function buildDefaultProfile(uid: string, name: string, email: string): UserProfile {
  return buildZeroDefaultProfile(uid, name, email);
}

function mapDocToProfile(data: Record<string, unknown>, uid: string): UserProfile {
  const lang = findLanguageByCode(String(data.nativeLanguageCode || 'en'));
  return {
    uid,
    name: String(data.name || 'Learner'),
    email: String(data.email || ''),
    level: String(data.level || 'A1.2 · Beginner'),
    targetExam: String(data.targetExam || 'Goethe-Zertifikat A1'),
    nativeLanguageCode: lang.code,
    nativeLanguageName: String(data.nativeLanguageName || lang.name),
    country: typeof data.country === 'string' ? data.country : '',
    stateRegion: typeof data.stateRegion === 'string' ? data.stateRegion : '',
    avatarId: sanitizeAvatarId(typeof data.avatarId === 'string' ? data.avatarId : undefined),
    streakDays: typeof data.streakDays === 'number' ? data.streakDays : 0,
    bestStreakDays: typeof data.bestStreakDays === 'number' ? data.bestStreakDays : 0,
    wordsLearned: typeof data.wordsLearned === 'number' ? data.wordsLearned : 0,
    completedLessons: typeof data.completedLessons === 'number' ? data.completedLessons : 0,
    dailyGoalMinutes: typeof data.dailyGoalMinutes === 'number' ? data.dailyGoalMinutes : 20,
    currentStudyMinutes: typeof data.currentStudyMinutes === 'number' ? data.currentStudyMinutes : 0,
    speechPlaybackRate: typeof data.speechPlaybackRate === 'number' ? data.speechPlaybackRate : 1.0,
    useManglishTransliteration: Boolean(data.useManglishTransliteration),
    dailyStudyReminder: data.dailyStudyReminder !== undefined ? Boolean(data.dailyStudyReminder) : true,
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

export interface InitialUserProfileOverrides {
  name?: string;
  level?: string;
  targetExam?: string;
}

const inFlightEnsureProfile = new Map<string, Promise<UserProfile>>();

export async function ensureUserProfile(
  user: User,
  initialOverrides?: InitialUserProfileOverrides,
): Promise<UserProfile> {
  const existingTask = inFlightEnsureProfile.get(user.uid);
  if (existingTask) {
    return existingTask;
  }

  const task = (async () => {
    const path = `users/${user.uid}`;
    const ref = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        return mapDocToProfile(snap.data(), user.uid);
      }

      const rawName =
        initialOverrides?.name?.trim() ||
        user.displayName?.trim() ||
        user.email?.split('@')[0] ||
        user.phoneNumber ||
        'Deutsch Learner';
      const rawEmail =
        user.email ||
        (user.phoneNumber
          ? `${user.phoneNumber.replace(/[^0-9]/g, '')}@phone.deutschmate.app`
          : 'learner@deutschmate.app');
      const base = buildDefaultProfile(
        user.uid,
        clampStr(rawName, BLUEPRINT_LIMITS.maxNameLen) || 'Learner',
        clampStr(rawEmail, BLUEPRINT_LIMITS.maxEmailLen),
      );
      if (initialOverrides?.level?.trim()) {
        base.level = clampStr(initialOverrides.level, BLUEPRINT_LIMITS.maxLevelLen) || base.level;
      }
      if (initialOverrides?.targetExam?.trim()) {
        base.targetExam =
          clampStr(initialOverrides.targetExam, BLUEPRINT_LIMITS.maxExamLen) || base.targetExam;
      }

      await setDoc(ref, {
        uid: base.uid,
        name: base.name,
        email: base.email,
        level: base.level,
        targetExam: base.targetExam,
        nativeLanguageCode: base.nativeLanguageCode,
        nativeLanguageName: base.nativeLanguageName,
        country: base.country,
        stateRegion: base.stateRegion,
        avatarId: sanitizeAvatarId(base.avatarId),
        streakDays: base.streakDays,
        bestStreakDays: base.bestStreakDays,
        wordsLearned: base.wordsLearned,
        completedLessons: base.completedLessons,
        dailyGoalMinutes: base.dailyGoalMinutes,
        currentStudyMinutes: base.currentStudyMinutes,
        speechPlaybackRate: base.speechPlaybackRate,
        useManglishTransliteration: base.useManglishTransliteration,
        dailyStudyReminder: base.dailyStudyReminder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return base;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      inFlightEnsureProfile.delete(user.uid);
    }
  })();

  inFlightEnsureProfile.set(user.uid, task);
  return task;
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? mapDocToProfile(snap.data(), uid) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export type MutableProfileUpdates = Partial<{
  name: string;
  level: string;
  targetExam: string;
  nativeLanguageCode: string;
  nativeLanguageName: string;
  country: string;
  stateRegion: string;
  avatarId: string;
  streakDays: number;
  bestStreakDays: number;
  wordsLearned: number;
  completedLessons: number;
  dailyGoalMinutes: number;
  currentStudyMinutes: number;
  speechPlaybackRate: number;
  useManglishTransliteration: boolean;
  dailyStudyReminder: boolean;
}>;

export async function updateUserProfileFields(
  uid: string,
  updates: MutableProfileUpdates,
): Promise<void> {
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.name !== undefined) payload.name = clampStr(updates.name, BLUEPRINT_LIMITS.maxNameLen) || 'Learner';
  if (updates.level !== undefined) payload.level = clampStr(updates.level, BLUEPRINT_LIMITS.maxLevelLen) || 'A1.1 · Beginner';
  if (updates.targetExam !== undefined) payload.targetExam = clampStr(updates.targetExam, BLUEPRINT_LIMITS.maxExamLen) || 'Goethe-Zertifikat A1';
  if (updates.nativeLanguageCode !== undefined) {
    const lang = findLanguageByCode(updates.nativeLanguageCode);
    payload.nativeLanguageCode = lang.code;
    payload.nativeLanguageName = clampStr(updates.nativeLanguageName || lang.name, BLUEPRINT_LIMITS.maxLangNameLen) || lang.name;
  } else if (updates.nativeLanguageName !== undefined) {
    payload.nativeLanguageName = clampStr(updates.nativeLanguageName, BLUEPRINT_LIMITS.maxLangNameLen) || 'English';
  }
  if (updates.country !== undefined) payload.country = clampStr(updates.country, BLUEPRINT_LIMITS.maxLocationLen);
  if (updates.stateRegion !== undefined) payload.stateRegion = clampStr(updates.stateRegion, BLUEPRINT_LIMITS.maxLocationLen);
  if (updates.avatarId !== undefined) payload.avatarId = sanitizeAvatarId(updates.avatarId);
  if (updates.streakDays !== undefined) payload.streakDays = Math.max(0, Math.round(updates.streakDays));
  if (updates.bestStreakDays !== undefined) payload.bestStreakDays = Math.max(0, Math.round(updates.bestStreakDays));
  if (updates.wordsLearned !== undefined) payload.wordsLearned = Math.max(0, Math.round(updates.wordsLearned));
  if (updates.completedLessons !== undefined) payload.completedLessons = Math.max(0, Math.round(updates.completedLessons));
  if (updates.dailyGoalMinutes !== undefined) payload.dailyGoalMinutes = Math.min(180, Math.max(5, Math.round(updates.dailyGoalMinutes)));
  if (updates.currentStudyMinutes !== undefined) payload.currentStudyMinutes = Math.min(1000, Math.max(0, Math.round(updates.currentStudyMinutes)));
  if (updates.speechPlaybackRate !== undefined) payload.speechPlaybackRate = Math.min(2.0, Math.max(0.5, Number(updates.speechPlaybackRate)));
  if (updates.useManglishTransliteration !== undefined) payload.useManglishTransliteration = Boolean(updates.useManglishTransliteration);
  if (updates.dailyStudyReminder !== undefined) payload.dailyStudyReminder = Boolean(updates.dailyStudyReminder);

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchTranslations(uid: string): Promise<TranslationRecord[]> {
  const path = `users/${uid}/translations`;
  try {
    const q = query(collection(db, 'users', uid, 'translations'), where('uid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          uid: String(data.uid || uid),
          sourceGerman: String(data.sourceGerman || ''),
          phonetic: String(data.phonetic || ''),
          english: String(data.english || ''),
          englishGrammarNote: String(data.englishGrammarNote || ''),
          nativeLanguageCode: String(data.nativeLanguageCode || 'en'),
          nativeLanguageName: String(data.nativeLanguageName || 'English'),
          nativeTranslation: String(data.nativeTranslation || ''),
          nativeTransliteration: String(data.nativeTransliteration || ''),
          nativeCulturalNote: String(data.nativeCulturalNote || ''),
          exampleGerman: String(data.exampleGerman || ''),
          exampleEnglish: String(data.exampleEnglish || ''),
          exampleNative: String(data.exampleNative || ''),
          isFavorite: Boolean(data.isFavorite),
          createdAtMs: toMs(data.createdAt),
        } satisfies TranslationRecord;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveTranslationEntry(
  uid: string,
  entry: Omit<TranslationRecord, 'id' | 'uid' | 'createdAtMs'>,
  explicitId?: string,
): Promise<string> {
  const id = sanitizeId(explicitId || `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `users/${uid}/translations/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'translations', id), {
      id,
      uid,
      sourceGerman: clampStr(entry.sourceGerman, BLUEPRINT_LIMITS.maxGermanSourceLen) || '-',
      phonetic: clampStr(entry.phonetic, 240),
      english: clampStr(entry.english, BLUEPRINT_LIMITS.maxTranslationTextLen) || '-',
      englishGrammarNote: clampStr(entry.englishGrammarNote, 800),
      nativeLanguageCode: clampStr(entry.nativeLanguageCode, 16) || 'en',
      nativeLanguageName: clampStr(entry.nativeLanguageName, 64) || 'English',
      nativeTranslation: clampStr(entry.nativeTranslation, BLUEPRINT_LIMITS.maxTranslationTextLen),
      nativeTransliteration: clampStr(entry.nativeTransliteration, 800),
      nativeCulturalNote: clampStr(entry.nativeCulturalNote, 800),
      exampleGerman: clampStr(entry.exampleGerman, BLUEPRINT_LIMITS.maxExampleLen),
      exampleEnglish: clampStr(entry.exampleEnglish, BLUEPRINT_LIMITS.maxExampleLen),
      exampleNative: clampStr(entry.exampleNative, BLUEPRINT_LIMITS.maxExampleLen),
      isFavorite: Boolean(entry.isFavorite),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function addVocabularyWordsBatch(
  uid: string,
  words: Array<Omit<VocabularyWord, 'id' | 'uid' | 'updatedAtMs'> & { id?: string }>,
): Promise<string[]> {
  const createdIds: string[] = [];
  const baseTs = Date.now();
  const batchSlice = words.slice(0, 40);
  try {
    await Promise.all(
      batchSlice.map((word, idx) => {
        const id = sanitizeId(
          word.id || `bulk_${baseTs}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        );
        createdIds.push(id);
        return setDoc(doc(db, 'users', uid, 'vocabulary', id), {
          id,
          uid,
          german: clampStr(word.german, BLUEPRINT_LIMITS.maxVocabGermanLen) || '-',
          article: clampStr(word.article || '', 16),
          plural: clampStr(word.plural || '', 120),
          ipa: clampStr(word.ipa || '', 160),
          english: clampStr(word.english, BLUEPRINT_LIMITS.maxVocabEnglishLen) || '-',
          nativeLanguageCode: clampStr(word.nativeLanguageCode || 'en', 16),
          nativeMeaning: clampStr(word.nativeMeaning || word.english, 300),
          exampleGerman: clampStr(word.exampleGerman || '', 400),
          exampleEnglish: clampStr(word.exampleEnglish || '', 400),
          exampleNative: clampStr(word.exampleNative || '', 400),
          category: clampStr(word.category || 'Imported', 64),
          level: clampStr(word.level || 'A1', 16),
          isVerb: Boolean(word.isVerb),
          isFavorite: Boolean(word.isFavorite),
          isLearned: Boolean(word.isLearned),
          needsPractice: word.needsPractice !== undefined ? Boolean(word.needsPractice) : true,
          updatedAt: serverTimestamp(),
        });
      }),
    );
    return createdIds;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}/vocabulary`);
  }
}

export async function toggleTranslationFavorite(
  uid: string,
  translationId: string,
  isFavorite: boolean,
): Promise<void> {
  const safeId = sanitizeId(translationId);
  const path = `users/${uid}/translations/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'translations', safeId), {
      isFavorite: Boolean(isFavorite),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteTranslationEntry(uid: string, translationId: string): Promise<void> {
  const safeId = sanitizeId(translationId);
  const path = `users/${uid}/translations/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'translations', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchVocabulary(uid: string): Promise<VocabularyWord[]> {
  const path = `users/${uid}/vocabulary`;
  try {
    const q = query(collection(db, 'users', uid, 'vocabulary'), where('uid', '==', uid), limit(250));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          uid: String(data.uid || uid),
          german: String(data.german || ''),
          article: typeof data.article === 'string' ? data.article : '',
          plural: typeof data.plural === 'string' ? data.plural : '',
          ipa: typeof data.ipa === 'string' ? data.ipa : '',
          english: String(data.english || ''),
          nativeLanguageCode: String(data.nativeLanguageCode || 'en'),
          nativeMeaning: String(data.nativeMeaning || ''),
          exampleGerman: String(data.exampleGerman || ''),
          exampleEnglish: String(data.exampleEnglish || ''),
          exampleNative: String(data.exampleNative || ''),
          category: String(data.category || 'General'),
          level: (String(data.level || 'A1') as VocabularyWord['level']),
          isVerb: Boolean(data.isVerb),
          isFavorite: Boolean(data.isFavorite),
          isLearned: Boolean(data.isLearned),
          needsPractice: Boolean(data.needsPractice),
          updatedAtMs: toMs(data.updatedAt),
        } satisfies VocabularyWord;
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function seedVocabularyIfEmpty(
  uid: string,
  seedWords: Array<Omit<VocabularyWord, 'uid' | 'updatedAtMs'>>,
): Promise<void> {
  const path = `users/${uid}/vocabulary`;
  try {
    const q = query(collection(db, 'users', uid, 'vocabulary'), where('uid', '==', uid), limit(1));
    const existingSnap = await getDocs(q);
    if (!existingSnap.empty) return;

    await Promise.all(
      seedWords.map((word) => {
        const cleanId = sanitizeId(word.id);
        return setDoc(doc(db, 'users', uid, 'vocabulary', cleanId), {
          id: cleanId,
          uid,
          german: clampStr(word.german, BLUEPRINT_LIMITS.maxVocabGermanLen),
          article: clampStr(word.article || '', 16),
          plural: clampStr(word.plural || '', 120),
          ipa: clampStr(word.ipa || '', 160),
          english: clampStr(word.english, BLUEPRINT_LIMITS.maxVocabEnglishLen),
          nativeLanguageCode: clampStr(word.nativeLanguageCode || 'en', 16),
          nativeMeaning: clampStr(word.nativeMeaning || word.english, 300),
          exampleGerman: clampStr(word.exampleGerman || '', 400),
          exampleEnglish: clampStr(word.exampleEnglish || '', 400),
          exampleNative: clampStr(word.exampleNative || '', 400),
          category: clampStr(word.category || 'Everyday', 64),
          level: clampStr(word.level || 'A1', 16),
          isVerb: Boolean(word.isVerb),
          isFavorite: Boolean(word.isFavorite),
          isLearned: Boolean(word.isLearned),
          needsPractice: Boolean(word.needsPractice),
          updatedAt: serverTimestamp(),
        });
      }),
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function addVocabularyWord(
  uid: string,
  word: Omit<VocabularyWord, 'id' | 'uid' | 'updatedAtMs'>,
  explicitId?: string,
): Promise<string> {
  const id = sanitizeId(explicitId || `word_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `users/${uid}/vocabulary/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'vocabulary', id), {
      id,
      uid,
      german: clampStr(word.german, BLUEPRINT_LIMITS.maxVocabGermanLen) || '-',
      article: clampStr(word.article || '', 16),
      plural: clampStr(word.plural || '', 120),
      ipa: clampStr(word.ipa || '', 160),
      english: clampStr(word.english, BLUEPRINT_LIMITS.maxVocabEnglishLen) || '-',
      nativeLanguageCode: clampStr(word.nativeLanguageCode || 'en', 16),
      nativeMeaning: clampStr(word.nativeMeaning || word.english, 300),
      exampleGerman: clampStr(word.exampleGerman || '', 400),
      exampleEnglish: clampStr(word.exampleEnglish || '', 400),
      exampleNative: clampStr(word.exampleNative || '', 400),
      category: clampStr(word.category || 'Custom', 64),
      level: clampStr(word.level || 'A1', 16),
      isVerb: Boolean(word.isVerb),
      isFavorite: Boolean(word.isFavorite),
      isLearned: Boolean(word.isLearned),
      needsPractice: Boolean(word.needsPractice),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateVocabularyWordStatus(
  uid: string,
  wordId: string,
  updates: Partial<
    Pick<
      VocabularyWord,
      | 'isFavorite'
      | 'isLearned'
      | 'needsPractice'
      | 'nativeLanguageCode'
      | 'nativeMeaning'
      | 'exampleNative'
    >
  >,
  fallbackWord?: VocabularyWord,
): Promise<void> {
  const cleanWordId = sanitizeId(wordId);
  const path = `users/${uid}/vocabulary/${cleanWordId}`;
  const docRef = doc(db, 'users', uid, 'vocabulary', cleanWordId);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.isFavorite !== undefined) payload.isFavorite = Boolean(updates.isFavorite);
  if (updates.isLearned !== undefined) payload.isLearned = Boolean(updates.isLearned);
  if (updates.needsPractice !== undefined) payload.needsPractice = Boolean(updates.needsPractice);
  if (updates.nativeLanguageCode !== undefined) payload.nativeLanguageCode = clampStr(updates.nativeLanguageCode, 16);
  if (updates.nativeMeaning !== undefined) payload.nativeMeaning = clampStr(updates.nativeMeaning, 300);
  if (updates.exampleNative !== undefined) payload.exampleNative = clampStr(updates.exampleNative, 400);

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      if (!fallbackWord) {
        return;
      }
      await setDoc(docRef, {
        id: cleanWordId,
        uid,
        german: clampStr(fallbackWord.german, BLUEPRINT_LIMITS.maxVocabGermanLen) || '-',
        article: clampStr(fallbackWord.article || '', 16),
        plural: clampStr(fallbackWord.plural || '', 120),
        ipa: clampStr(fallbackWord.ipa || '', 160),
        english: clampStr(fallbackWord.english, BLUEPRINT_LIMITS.maxVocabEnglishLen) || '-',
        nativeLanguageCode: clampStr(
          updates.nativeLanguageCode ?? fallbackWord.nativeLanguageCode ?? 'en',
          16,
        ),
        nativeMeaning: clampStr(
          updates.nativeMeaning ?? fallbackWord.nativeMeaning ?? fallbackWord.english,
          300,
        ),
        exampleGerman: clampStr(fallbackWord.exampleGerman || '', 400),
        exampleEnglish: clampStr(fallbackWord.exampleEnglish || '', 400),
        exampleNative: clampStr(
          updates.exampleNative ?? fallbackWord.exampleNative ?? '',
          400,
        ),
        category: clampStr(fallbackWord.category || 'General', 64),
        level: clampStr(fallbackWord.level || 'A1', 16),
        isVerb: Boolean(fallbackWord.isVerb),
        isFavorite: updates.isFavorite !== undefined ? Boolean(updates.isFavorite) : Boolean(fallbackWord.isFavorite),
        isLearned: updates.isLearned !== undefined ? Boolean(updates.isLearned) : Boolean(fallbackWord.isLearned),
        needsPractice: updates.needsPractice !== undefined ? Boolean(updates.needsPractice) : Boolean(fallbackWord.needsPractice),
        updatedAt: serverTimestamp(),
      });
      return;
    }
    await updateDoc(docRef, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteVocabularyWord(uid: string, wordId: string): Promise<void> {
  const safeId = sanitizeId(wordId);
  const path = `users/${uid}/vocabulary/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'vocabulary', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchExamAttempts(uid: string): Promise<ExamAttemptRecord[]> {
  const path = `users/${uid}/exam_attempts`;
  try {
    const q = query(collection(db, 'users', uid, 'exam_attempts'), where('uid', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          uid: String(data.uid || uid),
          examTitle: String(data.examTitle || ''),
          score: Number(data.score || 0),
          maxScore: Number(data.maxScore || 25),
          passed: Boolean(data.passed),
          completedAtMs: toMs(data.completedAt),
        } satisfies ExamAttemptRecord;
      })
      .sort((a, b) => b.completedAtMs - a.completedAtMs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveExamAttempt(
  uid: string,
  attempt: Omit<ExamAttemptRecord, 'id' | 'uid' | 'completedAtMs'>,
  explicitId?: string,
): Promise<string> {
  const id = sanitizeId(explicitId || `exam_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `users/${uid}/exam_attempts/${id}`;
  const safeMaxScore = Math.max(1, Math.round(attempt.maxScore));
  const safeScore = Math.min(safeMaxScore, Math.max(0, Math.round(attempt.score)));
  try {
    await setDoc(doc(db, 'users', uid, 'exam_attempts', id), {
      id,
      uid,
      examTitle: clampStr(attempt.examTitle, 120) || 'Goethe Practice Exam',
      score: safeScore,
      maxScore: safeMaxScore,
      passed: Boolean(attempt.passed),
      completedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
