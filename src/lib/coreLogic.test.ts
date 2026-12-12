import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_LANGUAGE,
  findLanguageByCode,
  searchLanguages,
  SUPPORTED_LANGUAGES,
} from './languages.ts';
import {
  BLUEPRINT_LIMITS,
  clampStr,
  sanitizeId,
  validateCustomWordInput,
  validateTranslationInput,
} from './validation.ts';
import {
  compareGermanPronunciation,
  levenshteinDistance,
  tokenizeGermanWords,
} from './pronunciationUtils.ts';
import { evaluateExamSubmission, type ExamQuestion } from './examUtils.ts';
import {
  CEFR_VOCAB_LEVELS,
  countVocabularyByLevel,
  detectArticleFromGerman,
  extractVocabCategories,
  filterVocabularyWords,
  mergeMissingSeedVocabulary,
} from './vocabUtils.ts';
import {
  COURSE_TRACK_META,
  computeCourseProgressPct,
  countCompletedDaysForLevel,
  toggleCompletedCourseDay,
} from './courseUtils.ts';
import { GERMAN_ALPHABET, getCourseCurriculum } from '../data/courseCurriculum.ts';
import { GRAMMAR_TOPICS, SEED_VOCABULARY } from '../data/seedData.ts';

test('vocabUtils: covers 80+ words across all A1-C2 levels, required A1 categories, and filters accurately', () => {
  const words = mergeMissingSeedVocabulary([], SEED_VOCABULARY, 'test_uid');
  const counts = countVocabularyByLevel(words);

  assert.ok(words.length >= 80, `Expected at least 80 starter words, got ${words.length}`);
  assert.ok(counts.A1 >= 45, `Expected at least 45 A1 words, got ${counts.A1}`);
  for (const level of CEFR_VOCAB_LEVELS) {
    assert.ok(counts[level] >= 7, `Expected at least 7 starter words for level ${level}`);
  }
  assert.equal(counts.All, words.length);

  const cats = extractVocabCategories(words);
  for (const requiredCat of ['Nouns (der/die/das)', 'Familie', 'Wetter', 'Zeit & Uhrzeit', 'Essen & Trinken', 'Reisen & Orte']) {
    assert.ok(cats.includes(requiredCat), `Missing A1 category: ${requiredCat}`);
  }

  const familyWords = filterVocabularyWords(words, 'A1', 'all', '', 'Familie');
  assert.ok(familyWords.length >= 6);
  assert.ok(familyWords.some((w) => w.german === 'die Mutter'));

  const c2Words = filterVocabularyWords(words, 'C2', 'all', '');
  assert.equal(c2Words.length, counts.C2);
  assert.ok(c2Words.some((w) => w.german === 'das Fingerspitzengefühl'));

  const favA1 = filterVocabularyWords(words, 'A1', 'favorites', 'kaffee');
  assert.equal(favA1.length, 1);
  assert.equal(favA1[0].german, 'der Kaffee');

  assert.equal(detectArticleFromGerman('der Zug'), 'der');
  assert.equal(detectArticleFromGerman('die Zeitmaschine'), 'die');
  assert.equal(detectArticleFromGerman('das Frühstück'), 'das');
  assert.equal(detectArticleFromGerman('hinterfragen', 'Verb'), 'Verb');
});

test('courseCurriculum: A1 is 45 days starting with Alphabet (A-Z, Ä, Ö, Ü, ß), A2 is 55 days, and grammar covers all 4 cases', () => {
  assert.equal(COURSE_TRACK_META.A1.totalDays, 45);
  assert.equal(COURSE_TRACK_META.A2.totalDays, 55);

  const a1Days = getCourseCurriculum('A1');
  const a2Days = getCourseCurriculum('A2');
  assert.equal(a1Days.length, 45);
  assert.equal(a2Days.length, 55);
  assert.equal(a1Days[0].day, 1);
  assert.equal(a1Days[0].includesAlphabetBoard, true);

  assert.equal(GERMAN_ALPHABET.length, 30);
  const specialChars = GERMAN_ALPHABET.filter((l) => l.isSpecial).map((l) => l.letter);
  assert.equal(specialChars.length, 4);

  let done = toggleCompletedCourseDay([], 'A1', 1);
  done = toggleCompletedCourseDay(done, 'A1', 1); // idempotent
  assert.equal(countCompletedDaysForLevel(done, 'A1'), 1);
  assert.equal(computeCourseProgressPct(done, 'A1'), 2);

  assert.ok(GRAMMAR_TOPICS.some((t) => t.id === 'nominativ'));
  assert.ok(GRAMMAR_TOPICS.some((t) => t.id === 'all_cases'));
  assert.ok(GRAMMAR_TOPICS.some((t) => t.id === 'familie_possessives'));
  assert.ok(GRAMMAR_TOPICS.some((t) => t.id === 'wetter_zeit'));
});

test('languages: English is default and world languages are searchable', () => {
  assert.equal(DEFAULT_LANGUAGE.code, 'en');
  assert.equal(DEFAULT_LANGUAGE.name, 'English');
  assert.ok(SUPPORTED_LANGUAGES.length >= 30);

  assert.equal(findLanguageByCode(undefined).code, 'en');
  assert.equal(findLanguageByCode('unknown-xyz').code, 'en');
  assert.equal(findLanguageByCode('ml').name, 'Malayalam');
  assert.equal(findLanguageByCode('TA').name, 'Tamil');
  assert.equal(findLanguageByCode('hi').name, 'Hindi');

  const southAsia = searchLanguages('India');
  assert.ok(southAsia.some((l) => l.code === 'ml'));
  assert.ok(southAsia.some((l) => l.code === 'ta'));
  assert.ok(southAsia.some((l) => l.code === 'hi'));

  const spanish = searchLanguages('Español');
  assert.equal(spanish.length, 1);
  assert.equal(spanish[0].code, 'es');
});

test('validation: respects firestore blueprint limits and sanitization', () => {
  assert.equal(
    validateTranslationInput('   '),
    'Please enter a German or English word or sentence to translate.',
  );
  assert.equal(validateTranslationInput('das Frühstück'), null);
  assert.ok(
    validateTranslationInput('a'.repeat(BLUEPRINT_LIMITS.maxGermanSourceLen + 1)) !== null,
  );

  assert.equal(validateCustomWordInput('', 'Breakfast'), 'German word is required.');
  assert.equal(validateCustomWordInput('das Brot', ''), 'English meaning is required.');
  assert.equal(validateCustomWordInput('das Brot', 'The bread'), null);

  assert.equal(sanitizeId('das Frühstück! 01'), 'das_Fr_hst_ck__01');
  assert.equal(clampStr('  Hallo Welt  ', 5), 'Hallo');
});

test('pronunciationUtils: aligns German words and never fakes score on silence', () => {
  assert.deepEqual(tokenizeGermanWords('Guten Morgen! Wie geht es Ihnen?'), [
    'guten',
    'morgen',
    'wie',
    'geht',
    'es',
    'ihnen',
  ]);

  assert.equal(levenshteinDistance('frühstück', 'frühstück'), 0);
  assert.ok(levenshteinDistance('frühstück', 'fruhstuck') > 0);

  const exact = compareGermanPronunciation('Guten Morgen!', 'guten morgen');
  assert.equal(exact.hasSpeech, true);
  assert.equal(exact.wordMatchScore, 100);
  assert.equal(exact.completenessScore, 100);
  assert.ok(exact.words.every((w) => w.status === 'matched'));

  const partial = compareGermanPronunciation(
    'Ich hätte gern einen Kaffee',
    'ich hatte einen tee',
  );
  assert.equal(partial.hasSpeech, true);
  assert.ok(partial.wordMatchScore > 0 && partial.wordMatchScore < 100);
  assert.ok(partial.words.some((w) => w.status === 'missing'));
  assert.ok(partial.words.some((w) => w.status === 'extra'));

  const silent = compareGermanPronunciation('Guten Tag', '');
  assert.equal(silent.hasSpeech, false);
  assert.equal(silent.wordMatchScore, 0);
  assert.equal(silent.completenessScore, 0);
  assert.ok(silent.words.every((w) => w.status === 'missing'));
});

test('examUtils & 3-Teile exams: scores Goethe A1 submissions and covers Teil 1-3 across Hoeren, Lesen, Schreiben', async () => {
  const { ZERO_MODULE_PROGRESS } = await import('./examUtils.ts');
  const { GOETHE_A1_EXAM_QUESTIONS, LESEN_EXAM_QUESTIONS, SCHREIBEN_EXAM_TASKS } = await import(
    '../data/seedData.ts'
  );

  assert.deepEqual(ZERO_MODULE_PROGRESS, {
    hoeren: 0,
    lesen: 0,
    schreiben: 0,
    sprechen: 0,
  });

  for (const part of ['Teil 1', 'Teil 2', 'Teil 3'] as const) {
    assert.ok(
      GOETHE_A1_EXAM_QUESTIONS.some((q) => q.part === part),
      `Missing Hören ${part}`,
    );
    assert.ok(
      LESEN_EXAM_QUESTIONS.some((q) => q.part === part),
      `Missing Lesen ${part}`,
    );
    assert.ok(
      SCHREIBEN_EXAM_TASKS.some((t) => t.part === part),
      `Missing Schreiben ${part}`,
    );
  }

  const sampleQuestions: ExamQuestion[] = [
    {
      id: 'q1',
      module: 'Hören · Teil 1',
      part: 'Teil 1',
      questionNumber: 1,
      points: 10,
      audioTrackTitle: 'Track 1',
      audioSubtitle: 'Bahnhof',
      audioTranscript: 'Gleis 4',
      prompt: 'Welches Gleis?',
      instruction: 'Choose one',
      englishMeaning: 'Which platform?',
      options: [
        { letter: 'A', title: 'Gleis 2', subtitle: 'Platform 2' },
        { letter: 'B', title: 'Gleis 4', subtitle: 'Platform 4' },
      ],
      correctOptionIndex: 1,
    },
    {
      id: 'q2',
      module: 'Hören · Teil 2',
      part: 'Teil 2',
      questionNumber: 2,
      points: 10,
      audioTrackTitle: 'Track 2',
      audioSubtitle: 'Bäckerei',
      audioTranscript: 'Zwei Brötchen',
      prompt: 'Was möchte der Mann?',
      instruction: 'Choose one',
      englishMeaning: 'What does the man want?',
      options: [
        { letter: 'A', title: 'Zwei Brötchen', subtitle: 'Two rolls' },
        { letter: 'B', title: 'Einen Kuchen', subtitle: 'A cake' },
      ],
      correctOptionIndex: 0,
    },
  ];

  const passResult = evaluateExamSubmission(sampleQuestions, { q1: 1, q2: 0 });
  assert.equal(passResult.score, 20);
  assert.equal(passResult.maxScore, 20);
  assert.equal(passResult.passed, true);
  assert.equal(passResult.mistakes.length, 0);

  const failResult = evaluateExamSubmission(sampleQuestions, { q1: 0 });
  assert.equal(failResult.score, 0);
  assert.equal(failResult.passed, false);
  assert.equal(failResult.answeredCount, 1);
  assert.equal(failResult.mistakes.length, 2);
  assert.equal(failResult.mistakes[1].userAnswer, 'No answer selected');
});

test('zero-progress defaults, B1+ multi-month timelines, alarm schedule, and Hannah topic gates', async () => {
  const { buildZeroDefaultProfile } = await import('./profileDefaults.ts');
  const { getEffectiveCourseDays, isB1PlusLevel } = await import('./courseUtils.ts');
  const {
    MIN_DAILY_PRACTICE_MINUTES,
    normalizePracticeMinutes,
    shouldTriggerPracticeAlarm,
  } = await import('./alarmUtils.ts');

  const profile = buildZeroDefaultProfile('u1', 'Learner', 'test@example.com');
  assert.equal(profile.streakDays, 0);
  assert.equal(profile.bestStreakDays, 0);
  assert.equal(profile.wordsLearned, 0);
  assert.equal(profile.completedLessons, 0);
  assert.equal(profile.currentStudyMinutes, 0);
  assert.equal(SEED_VOCABULARY.filter((w) => w.isLearned).length, 0);

  assert.equal(isB1PlusLevel('A1'), false);
  assert.equal(isB1PlusLevel('B1'), true);
  assert.equal(isB1PlusLevel('C1'), true);
  assert.equal(getEffectiveCourseDays('B1', 2), 60);
  assert.equal(getEffectiveCourseDays('B1', 3), 90);
  assert.equal(getEffectiveCourseDays('B2', 4), 120);
  assert.equal(getCourseCurriculum('B1', 2).length, 60);
  assert.equal(getCourseCurriculum('B1', 3).length, 90);
  assert.equal(getCourseCurriculum('B1', 4).length, 120);

  assert.equal(MIN_DAILY_PRACTICE_MINUTES, 120);
  assert.equal(normalizePracticeMinutes(45), 120);
  assert.equal(normalizePracticeMinutes(150), 150);

  const sched = {
    enabled: true,
    dailyMinutes: 120,
    fixedTimeHHMM: '19:30',
    lastTriggeredDate: '',
  };
  const matchDate = new Date(2026, 4, 10, 19, 30, 0);
  assert.equal(shouldTriggerPracticeAlarm(sched, matchDate), true);
  assert.equal(
    shouldTriggerPracticeAlarm({ ...sched, lastTriggeredDate: '2026-05-10' }, matchDate),
    false,
  );
  assert.equal(
    shouldTriggerPracticeAlarm(sched, new Date(2026, 4, 10, 19, 31, 0)),
    false,
  );

  for (const topic of GRAMMAR_TOPICS) {
    assert.ok(
      topic.activities.length >= 2,
      `Topic ${topic.id} should have at least 2 activity questions`,
    );
  }
});

test('levelExamBank & Level Pole: A1-C2 official 3-Teile modules, picture-only Listening hints, mandatory sich vorstellen, and Teil scorecard breakdown', async () => {
  const { getLevelExamSuite } = await import('../data/levelExamBank.ts');
  const { computeOverallExamReadiness, ZERO_MODULE_PROGRESS } = await import('./examUtils.ts');
  const { CEFR_LEVELS, parseCefrLevel, formatProfileLevel } = await import('./courseUtils.ts');

  assert.equal(computeOverallExamReadiness(ZERO_MODULE_PROGRESS), 0);
  assert.equal(parseCefrLevel('A1.1 · Starter'), 'A1');
  assert.equal(parseCefrLevel('B2 · Upper Intermediate'), 'B2');
  assert.equal(parseCefrLevel('C2 · Mastery'), 'C2');
  assert.equal(formatProfileLevel('B1'), 'B1 · Intermediate');

  for (const lvl of CEFR_LEVELS) {
    const suite = getLevelExamSuite(lvl);
    assert.equal(suite.meta.level, lvl);

    // Every Hören question must provide a visual picture hint ID and span Teil 1..3
    for (const q of suite.hoeren) {
      assert.ok(q.pictureHintId, `Expected pictureHintId on ${lvl} Hören question ${q.id}`);
    }
    for (const part of ['Teil 1', 'Teil 2', 'Teil 3'] as const) {
      assert.ok(suite.hoeren.some((q) => q.part === part), `Missing ${lvl} Hören ${part}`);
      assert.ok(suite.lesen.some((q) => q.part === part), `Missing ${lvl} Lesen ${part}`);
      assert.ok(suite.schreiben.some((t) => t.part === part), `Missing ${lvl} Schreiben ${part}`);
      assert.ok(suite.sprechen.some((t) => t.part === part), `Missing ${lvl} Sprechen ${part}`);
    }

    // Speaking Teil 1 ALWAYS includes "sich vorstellen"
    const teil1Speak = suite.sprechen.find((s) => s.part === 'Teil 1');
    assert.ok(teil1Speak, `Missing ${lvl} Sprechen Teil 1`);
    assert.equal(teil1Speak.includesSelfIntro, true);
    assert.ok(
      /sich vorstellen|stellen Sie sich|Selbstvorstellung/i.test(
        `${teil1Speak.title} ${teil1Speak.germanPrompt}`,
      ),
      `Expected sich vorstellen prompt on ${lvl} Sprechen Teil 1`,
    );

    // Objective evaluation computes Teil breakdown and timeTakenSec accurately
    const answers: Record<string, number> = {};
    for (const q of suite.hoeren) {
      answers[q.id] = q.correctOptionIndex;
    }
    const evalRes = evaluateExamSubmission(suite.hoeren, answers, `${lvl} Hören`, 142);
    assert.equal(evalRes.percentage, 100);
    assert.equal(evalRes.timeTakenSec, 142);
    assert.equal(evalRes.teilBreakdown.length, 3);
    assert.ok(evalRes.teilBreakdown.every((tb) => tb.percentage === 100));
  }
});

test('proverbUtils: formats YYYY-MM-DD keys and rotates daily German proverbs deterministically across dates', async () => {
  const {
    CURATED_GERMAN_PROVERBS,
    formatProverbDateKey,
    getCuratedDailyProverb,
    isValidProverbDateKey,
  } = await import('./proverbUtils.ts');

  assert.equal(formatProverbDateKey(new Date(2026, 11, 6)), '2026-12-06');
  assert.equal(isValidProverbDateKey('2026-12-06'), true);
  assert.equal(isValidProverbDateKey('invalid-date'), false);

  const day1 = getCuratedDailyProverb('2026-12-06');
  const day1Repeat = getCuratedDailyProverb('2026-12-06');
  const day2 = getCuratedDailyProverb('2026-12-07');

  assert.equal(day1.dateKey, '2026-12-06');
  assert.deepEqual(day1, day1Repeat);
  assert.ok(day1.german.length > 0);
  assert.ok(day1.english.length > 0);
  assert.notEqual(day1.german, day2.german);
  assert.ok(CURATED_GERMAN_PROVERBS.length >= 10);
});

test('funZoneUtils & funZoneData: enforces zero defaults, awards real XP/badges, resets daily state on new date, and guards challenge claims', async () => {
  const {
    claimDailyChallengeReward,
    createZeroFunZoneProgress,
    DAILY_CHALLENGES,
    formatMmSs,
    getChallengeProgressValue,
    recordDailyActivityCompletion,
    recordMiniGameCompletion,
    recordMusicTrackCompletion,
    recordShortVideoCompletion,
  } = await import('./funZoneUtils.ts');
  const {
    ARTICLE_CHALLENGE_POOL,
    DAILY_ACTIVITIES_LIST,
    LISTENING_CHALLENGE_POOL,
    MEMORY_CARDS_POOL,
    MUSIC_ZONE_TRACKS,
    PICTURE_QUIZ_POOL,
    SENTENCE_BUILDER_POOL,
    SHORT_VIDEO_CLIPS,
    SPEED_CHALLENGE_POOL,
    WORD_MATCH_POOL,
    WORD_SCRAMBLE_POOL,
    selectForLevel,
  } = await import('../data/funZoneData.ts');

  assert.equal(formatMmSs(0), '00:00');
  assert.equal(formatMmSs(75), '01:15');

  const zero = createZeroFunZoneProgress('2026-12-06');
  assert.equal(zero.totalXp, 0);
  assert.equal(zero.gamesCompleted, 0);
  assert.equal(zero.totalSecondsPlayed, 0);
  assert.equal(zero.unlockedBadgeIds.length, 0);
  assert.equal(zero.claimedChallengeIds.length, 0);

  // Guard: cannot claim unearned challenge
  const prematureClaim = claimDailyChallengeReward(zero, 'challenge_play_game', '2026-12-06');
  assert.equal(prematureClaim.claimed, false);
  assert.equal(prematureClaim.xpEarned, 0);

  // Completing Der/Die/Das at 80%+ unlocks First Spark + Article Ace badges
  const gameRes = recordMiniGameCompletion(zero, {
    gameId: 'article_challenge',
    correctCount: 4,
    totalCount: 5,
    elapsedSeconds: 32,
    todayKey: '2026-12-06',
  });
  assert.equal(gameRes.scorePct, 80);
  assert.ok(gameRes.xpEarned > 50);
  assert.equal(gameRes.nextState.gamesCompleted, 1);
  assert.equal(gameRes.nextState.totalSecondsPlayed, 32);
  assert.ok(gameRes.nextState.unlockedBadgeIds.includes('badge_first_game'));
  assert.ok(gameRes.nextState.unlockedBadgeIds.includes('badge_article_ace'));
  assert.equal(getChallengeProgressValue(gameRes.nextState, 'challenge_play_game'), 1);

  // Now Warm-Up Round challenge can be claimed once
  const validClaim = claimDailyChallengeReward(
    gameRes.nextState,
    'challenge_play_game',
    '2026-12-06',
  );
  assert.equal(validClaim.claimed, true);
  assert.ok(validClaim.nextState.unlockedBadgeIds.includes('badge_daily_challenger'));
  const doubleClaim = claimDailyChallengeReward(
    validClaim.nextState,
    'challenge_play_game',
    '2026-12-06',
  );
  assert.equal(doubleClaim.claimed, false);

  // Music, video & daily activity tracking
  const musicRes = recordMusicTrackCompletion(validClaim.nextState, 'music_a1_morgen', 45, '2026-12-06');
  assert.ok(musicRes.nextState.unlockedBadgeIds.includes('badge_sharp_ear'));
  const videoRes = recordShortVideoCompletion(musicRes.nextState, 'vid_a1_cafe', 50, '2026-12-06');
  assert.ok(videoRes.nextState.unlockedBadgeIds.includes('badge_story_watcher'));
  const actRes = recordDailyActivityCompletion(videoRes.nextState, 'act_greeting_echo', 30, '2026-12-06');
  assert.equal(actRes.nextState.completedDailyActivityIds.length, 1);

  // Advancing to next date resets daily challenge counters while keeping totalXp/badges
  const nextDayRes = recordDailyActivityCompletion(actRes.nextState, 'act_article_check', 20, '2026-12-07');
  assert.equal(nextDayRes.nextState.dailyDateKey, '2026-12-07');
  assert.equal(nextDayRes.nextState.dailyGamesCompletedToday, 0);
  assert.equal(nextDayRes.nextState.completedDailyActivityIds.length, 1);
  assert.ok(nextDayRes.nextState.totalXp > actRes.nextState.totalXp);

  // All 8 games + media pools return non-empty level-selected items for A1 through C2
  assert.ok(DAILY_CHALLENGES.length >= 4);
  for (const lvl of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const) {
    assert.ok(selectForLevel(ARTICLE_CHALLENGE_POOL, lvl, 4).length >= 4);
    assert.ok(selectForLevel(WORD_MATCH_POOL, lvl, 4).length >= 4);
    assert.ok(selectForLevel(WORD_SCRAMBLE_POOL, lvl, 4).length >= 4);
    assert.ok(selectForLevel(PICTURE_QUIZ_POOL, lvl, 4).length >= 4);
    assert.ok(selectForLevel(SENTENCE_BUILDER_POOL, lvl, 4).length >= 4);
    assert.ok(selectForLevel(LISTENING_CHALLENGE_POOL, lvl, 4).length >= 4);
    assert.ok(selectForLevel(SPEED_CHALLENGE_POOL, lvl, 4).length >= 4);
    assert.ok(selectForLevel(MEMORY_CARDS_POOL, lvl, 4).length >= 4);
    assert.ok(selectForLevel(MUSIC_ZONE_TRACKS, lvl, 2).length >= 2);
    assert.ok(selectForLevel(SHORT_VIDEO_CLIPS, lvl, 2).length >= 2);
    assert.ok(selectForLevel(DAILY_ACTIVITIES_LIST, lvl, 4).length >= 4);
  }
});

test('pronunciationUtils waveform & buildWebSpeechAssessment: normalizes frequency bars and scores German Web Speech transcripts honestly', async () => {
  const {
    WAVEFORM_BAR_COUNT,
    buildWebSpeechAssessment,
    computeWaveformBarsFromBytes,
    createIdleWaveform,
    pushRollingWaveformSample,
  } = await import('./pronunciationUtils.ts');

  const idle = createIdleWaveform();
  assert.equal(idle.length, WAVEFORM_BAR_COUNT);
  assert.ok(idle.every((v) => v === 0.12));

  const bytes = new Uint8Array(64).fill(0);
  bytes[2] = 200;
  bytes[10] = 128;
  const bars = computeWaveformBarsFromBytes(bytes, 16);
  assert.equal(bars.length, 16);
  assert.ok(bars.every((v) => v >= 0.12 && v <= 1));
  assert.ok(bars.some((v) => v > 0.25));

  const rolled = pushRollingWaveformSample(idle, 0.85);
  assert.equal(rolled.length, WAVEFORM_BAR_COUNT);
  assert.equal(rolled[rolled.length - 1], 0.85);

  const emptyAssess = buildWebSpeechAssessment({
    referenceText: 'Guten Morgen',
    recognizedText: '   ',
    nativeLanguageName: 'Malayalam',
  });
  assert.equal(emptyAssess.recognized, false);
  assert.equal(emptyAssess.status, 'NoMatch');
  assert.equal(emptyAssess.wordMatchScore, 0);

  const matchedAssess = buildWebSpeechAssessment({
    referenceText: 'Ich möchte einen Kaffee, bitte.',
    recognizedText: 'ich möchte einen kaffee bitte',
    nativeLanguageName: 'Malayalam',
  });
  assert.equal(matchedAssess.recognized, true);
  assert.equal(matchedAssess.status, 'Matched');
  assert.equal(matchedAssess.wordMatchScore, 100);
  assert.equal(matchedAssess.assessmentEngine, 'web-speech-de-DE');
  assert.ok(matchedAssess.nativeFeedback.includes('Malayalam'));
});

test('wordOfTheDayUtils: rotates daily German words automatically by YYYY-MM-DD and supports manual refresh offset', async () => {
  const { DAILY_WORD_BANK, getWordOfTheDayForDate } = await import('./wordOfTheDayUtils.ts');

  assert.ok(DAILY_WORD_BANK.length >= 12);
  const w1 = getWordOfTheDayForDate('2026-12-06');
  const w1Again = getWordOfTheDayForDate('2026-12-06');
  const w2 = getWordOfTheDayForDate('2026-12-07');
  const wManual = getWordOfTheDayForDate('2026-12-06', 1);

  assert.equal(w1.dateKey, '2026-12-06');
  assert.deepEqual(w1, w1Again);
  assert.notEqual(w1.german, w2.german);
  assert.notEqual(w1.german, wManual.german);

  for (const item of DAILY_WORD_BANK) {
    assert.ok(['der', 'die', 'das'].includes(item.article));
    assert.ok(item.plural.length > 0);
    assert.ok(item.ipa.length > 0);
    assert.ok(item.exampleGerman.length > 0);
    assert.ok(item.exampleEnglish.length > 0);
  }
});

test('validation phone helpers: normalizes and validates E.164 mobile numbers', async () => {
  const { normalizeE164PhoneNumber, validatePhoneNumber } = await import('./validation.ts');

  assert.equal(normalizeE164PhoneNumber('+49 170 123 4567'), '+491701234567');
  assert.equal(validatePhoneNumber('+49 170 1234567'), null);
  assert.equal(validatePhoneNumber('+919876543210'), null);
  assert.ok(validatePhoneNumber('123') !== null);
  assert.ok(validatePhoneNumber('') !== null);
});

test('vocabUtils practice quiz: generates 4-option multiple-choice questions strictly from needsPractice words and computes retention summary', async () => {
  const { generatePracticeQuizQuestions, computeVocabQuizSummary } = await import('./vocabUtils.ts');
  const { SEED_VOCABULARY } = await import('../data/seedData.ts');

  const pool = SEED_VOCABULARY.slice(0, 8).map((w, idx) => ({
    ...w,
    uid: 'u1',
    updatedAtMs: 1000 + idx,
    needsPractice: idx < 3,
  }));

  // Returns empty array when no words have needsPractice: true
  const nonePool = pool.map((w) => ({ ...w, needsPractice: false }));
  assert.equal(generatePracticeQuizQuestions(nonePool).length, 0);

  // Generates up to 3 questions only from needsPractice words, with 4 distinct options each
  const questions = generatePracticeQuizQuestions(pool, {
    maxQuestions: 10,
    direction: 'mixed',
    seed: 42,
  });
  assert.equal(questions.length, 3);
  for (const q of questions) {
    assert.equal(q.word.needsPractice, true);
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.equal(q.options[q.correctIndex], q.correctAnswer);
  }

  // Fallback distractors still guarantee 4 distinct options even with 1 needsPractice word alone
  const singleQuiz = generatePracticeQuizQuestions([pool[0]], { seed: 7 });
  assert.equal(singleQuiz.length, 1);
  assert.equal(singleQuiz[0].options.length, 4);
  assert.equal(new Set(singleQuiz[0].options).size, 4);

  const summary = computeVocabQuizSummary([
    { wordId: pool[0].id, correct: true },
    { wordId: pool[1].id, correct: false },
    { wordId: pool[2].id, correct: true },
  ]);
  assert.equal(summary.total, 3);
  assert.equal(summary.correctCount, 2);
  assert.equal(summary.accuracyPct, 67);
  assert.deepEqual(summary.masteredWordIds, [pool[0].id, pool[2].id]);
  assert.deepEqual(summary.missedWordIds, [pool[1].id]);
});

test('formatAuthError & validateEmailAddress map Firebase auth error codes and validate emails cleanly', async () => {
  const { formatAuthError, validateEmailAddress } = await import('./validation.ts');
  const a1Days = getCourseCurriculum('A1');

  assert.equal(validateEmailAddress(''), 'Please enter your email address.');
  assert.ok(validateEmailAddress('not-an-email')?.includes('valid email'));
  assert.equal(validateEmailAddress('anjana@example.com'), null);
  assert.ok(a1Days[1].klaraPromptGerman.includes('Anjana'));
  assert.ok(!a1Days[1].klaraPromptGerman.includes('Maya'));

  const disabledMsg = formatAuthError(
    { code: 'auth/operation-not-allowed', message: 'Firebase: Error (auth/operation-not-allowed).' },
    'Fallback',
    'Email & Password Sign-In',
  );
  assert.ok(disabledMsg.includes('Email & Password Sign-In'));
  assert.ok(disabledMsg.includes('Firebase Console'));

  const wrongPwMsg = formatAuthError(
    new Error('Firebase: Error (auth/invalid-credential).'),
    'Fallback',
  );
  assert.ok(wrongPwMsg.includes('Incorrect email or password'));

  const captchaMsg = formatAuthError({ code: 'auth/captcha-check-failed' });
  assert.ok(captchaMsg.includes('reCAPTCHA'));

  const diffCredMsg = formatAuthError({ code: 'auth/account-exists-with-different-credential' });
  assert.ok(diffCredMsg.includes('different sign-in method'));

  const domainMsg = formatAuthError({ code: 'auth/unauthorized-domain' });
  assert.ok(domainMsg.includes('Authorized domains'));

  const quotaMsg = formatAuthError({ code: 'auth/quota-exceeded' });
  assert.ok(quotaMsg.includes('SMS verification quota'));
});

test('Day 1 curriculum includes both German Alphabet (A-Z, Ä, Ö, Ü, ß) and Numbers (0-20)', async () => {
  const { GERMAN_NUMBERS_DAY_ONE } = await import('../data/courseCurriculum.ts');

  const a1Days = getCourseCurriculum('A1');
  const day1 = a1Days[0];
  assert.equal(day1.day, 1);
  assert.equal(day1.includesAlphabetBoard, true);
  assert.equal(day1.includesNumbersBoard, true);
  assert.ok(day1.title.includes('Alphabet') && day1.title.includes('Numbers'));
  assert.ok(day1.vocabulary.some((v) => /zahl/i.test(v.german)));
  assert.ok(day1.vocabulary.some((v) => /null bis zwanzig/i.test(v.german) && /eins/i.test(v.sentenceGerman)));

  assert.equal(GERMAN_NUMBERS_DAY_ONE.length, 21);
  assert.equal(GERMAN_NUMBERS_DAY_ONE[0].numberLabel, '0');
  assert.equal(GERMAN_NUMBERS_DAY_ONE[0].german, 'null');
  assert.equal(GERMAN_NUMBERS_DAY_ONE[20].numberLabel, '20');
  assert.equal(GERMAN_NUMBERS_DAY_ONE[20].german, 'zwanzig');
});

test('sequential day lock enforces Day N completion + 24h wait and supports Preview Mode testing bypass', async () => {
  const {
    ONE_DAY_MS,
    completeCourseDayWithTimestamp,
    formatUnlockCountdown,
    getCourseDayAccessStatus,
    getHighestUnlockedCourseDay,
  } = await import('./courseUtils.ts');

  const t0 = 1_700_000_000_000;

  // Fresh user: Day 1 unlocked, Day 2 locked (prev_not_completed)
  const d1Fresh = getCourseDayAccessStatus({
    level: 'A1',
    day: 1,
    completedDayKeys: [],
    completedDayTimestamps: {},
    nowMs: t0,
  });
  assert.equal(d1Fresh.unlocked, true);

  const d2Fresh = getCourseDayAccessStatus({
    level: 'A1',
    day: 2,
    completedDayKeys: [],
    completedDayTimestamps: {},
    nowMs: t0,
  });
  assert.equal(d2Fresh.unlocked, false);
  assert.equal(d2Fresh.reason, 'prev_not_completed');
  assert.equal(d2Fresh.requiredPrevDay, 1);

  // Completing Day 1 at t0 keeps Day 2 locked until t0 + 24h
  const afterD1 = completeCourseDayWithTimestamp([], {}, 'A1', 1, t0);
  const d2SameDay = getCourseDayAccessStatus({
    level: 'A1',
    day: 2,
    completedDayKeys: afterD1.completedDayKeys,
    completedDayTimestamps: afterD1.completedDayTimestamps,
    nowMs: t0 + 2 * 60 * 60 * 1000, // +2h
  });
  assert.equal(d2SameDay.unlocked, false);
  assert.equal(d2SameDay.reason, 'waiting_next_day');
  assert.equal(d2SameDay.unlockCountdownLabel, formatUnlockCountdown(22 * 60 * 60 * 1000));
  assert.equal(
    getHighestUnlockedCourseDay({
      level: 'A1',
      totalDays: 45,
      completedDayKeys: afterD1.completedDayKeys,
      completedDayTimestamps: afterD1.completedDayTimestamps,
      nowMs: t0 + 2 * 60 * 60 * 1000,
    }),
    1,
  );

  // Preview Mode bypasses 24h wait and sequence lock immediately when turned on
  const d2Preview = getCourseDayAccessStatus({
    level: 'A1',
    day: 5,
    completedDayKeys: afterD1.completedDayKeys,
    completedDayTimestamps: afterD1.completedDayTimestamps,
    previewUnlockAllDays: true,
    nowMs: t0 + 1000,
  });
  assert.equal(d2Preview.unlocked, true);
  assert.equal(d2Preview.reason, 'preview_bypass');

  // After 24h has passed, Day 2 unlocks automatically while Day 3 remains locked
  const d2NextDay = getCourseDayAccessStatus({
    level: 'A1',
    day: 2,
    completedDayKeys: afterD1.completedDayKeys,
    completedDayTimestamps: afterD1.completedDayTimestamps,
    nowMs: t0 + ONE_DAY_MS,
  });
  assert.equal(d2NextDay.unlocked, true);
  assert.equal(
    getHighestUnlockedCourseDay({
      level: 'A1',
      totalDays: 45,
      completedDayKeys: afterD1.completedDayKeys,
      completedDayTimestamps: afterD1.completedDayTimestamps,
      nowMs: t0 + ONE_DAY_MS,
    }),
    2,
  );
});

test('createSingleSpeechController prevents overlapping/double playback and cancels stale in-flight requests', async () => {
  const { createSingleSpeechController } = await import('./audioRecorder.ts');

  let clock = 1000;
  let activeAudioCount = 0;
  let maxConcurrentAudio = 0;
  let abortedCount = 0;
  let browserCancelCount = 0;
  const startedClips: string[] = [];
  const pendingFetches: Array<{
    text: string;
    signal: AbortSignal;
    resolve: (v: { audioBase64?: string; mimeType?: string } | null) => void;
  }> = [];

  const controller = createSingleSpeechController({
    now: () => clock,
    fetchTts: (text, _rate, signal) =>
      new Promise((resolve) => {
        signal.addEventListener('abort', () => {
          abortedCount += 1;
          resolve(null);
        });
        pendingFetches.push({ text, signal, resolve });
      }),
    playAudioData: async (_mime, b64, _rate, onDone) => {
      startedClips.push(b64);
      activeAudioCount += 1;
      maxConcurrentAudio = Math.max(maxConcurrentAudio, activeAudioCount);
      let ended = false;
      const timer = setTimeout(() => {
        if (!ended) {
          ended = true;
          activeAudioCount = Math.max(0, activeAudioCount - 1);
          onDone();
        }
      }, 5);
      return () => {
        clearTimeout(timer);
        if (!ended) {
          ended = true;
          activeAudioCount = Math.max(0, activeAudioCount - 1);
        }
      };
    },
    speakBrowser: () => null,
    cancelBrowser: () => {
      browserCancelCount += 1;
    },
  });

  // Trigger clip A, then immediately double-click clip A within 100ms -> should deduplicate
  let doneCountA = 0;
  const pA1 = controller.play('Hallo', 1.0, () => {
    doneCountA += 1;
  });
  clock += 100;
  const pA2 = controller.play('Hallo', 1.0, () => {
    doneCountA += 1;
  });
  assert.equal(pendingFetches.length, 1);

  // User clicks clip B before clip A's fetch finishes -> clip A's fetch must abort
  clock += 500;
  const pB = controller.play('Zwanzig', 1.0);
  assert.equal(abortedCount, 1);
  assert.equal(pendingFetches.length, 2);

  // Even if clip A's fetch resolves late, its stale continuation must NOT play audio
  pendingFetches[0].resolve({ audioBase64: 'CLIP_A', mimeType: 'audio/wav' });
  pendingFetches[1].resolve({ audioBase64: 'CLIP_B', mimeType: 'audio/wav' });
  await Promise.all([pA1, pA2, pB]);

  assert.deepEqual(startedClips, ['CLIP_B']);
  assert.equal(maxConcurrentAudio, 1);
  assert.ok(browserCancelCount >= 2);
  assert.equal(doneCountA, 2); // Both callbacks fired cleanly when clip A was superseded

  controller.stop();
  assert.equal(activeAudioCount, 0);
});

test('playSequence runs steps sequentially, falls back cleanly on play error, and aborts mid-sequence on stop()', async () => {
  const {
    clearTtsCache,
    createSingleSpeechController,
    getCachedTtsEntry,
    setCachedTtsEntry,
  } = await import('./audioRecorder.ts');

  clearTtsCache();
  setCachedTtsEntry('Apfel', 0.7, { audioBase64: 'CACHE_A', mimeType: 'audio/wav' });
  assert.equal(getCachedTtsEntry('Apfel', 0.7)?.audioBase64, 'CACHE_A');
  assert.equal(getCachedTtsEntry('Apfel', 1.15), null);

  const sequenceLog: string[] = [];
  const controller = createSingleSpeechController({
    fetchTts: async (text) => ({ audioBase64: `AUDIO_${text}`, mimeType: 'audio/wav' }),
    playAudioData: async (_mime, b64, _rate, onDone) => {
      if (b64 === 'AUDIO_FAIL_ONCE') {
        throw new Error('Autoplay blocked');
      }
      sequenceLog.push(`audio:${b64}`);
      const timer = setTimeout(() => onDone(), 5);
      return () => clearTimeout(timer);
    },
    speakBrowser: (text, _rate, onDone) => {
      sequenceLog.push(`browser:${text}`);
      const timer = setTimeout(() => onDone(), 5);
      return () => clearTimeout(timer);
    },
    cancelBrowser: () => {},
  });

  let finished = false;
  await controller.playSequence(
    [
      { text: 'FAIL_ONCE', rate: 0.7, pauseAfterMs: 2 },
      { text: 'Der Apfel', rate: 1.0 },
    ],
    () => {
      finished = true;
    },
  );
  assert.equal(finished, true);
  assert.deepEqual(sequenceLog, ['browser:FAIL_ONCE', 'audio:AUDIO_Der Apfel']);

  // Mid-sequence stop prevents remaining steps from firing
  const abortedLog: string[] = [];
  const abortController = createSingleSpeechController({
    fetchTts: async (text) => ({ audioBase64: text, mimeType: 'audio/wav' }),
    playAudioData: async (_mime, b64, _rate, onDone) => {
      abortedLog.push(b64);
      const timer = setTimeout(() => onDone(), 25);
      return () => clearTimeout(timer);
    },
    speakBrowser: () => null,
    cancelBrowser: () => {},
  });
  const seqPromise = abortController.playSequence([
    { text: 'Step1', pauseAfterMs: 10 },
    { text: 'Step2' },
  ]);
  await new Promise((r) => setTimeout(r, 8));
  abortController.stop();
  await seqPromise;
  assert.deepEqual(abortedLog, ['Step1']);
});

test('parseBulkVocabularyLines parses numbered, bulleted, markdown bold, parenthetical, and bare ChatGPT lists', async () => {
  const { parseBulkVocabularyLines } = await import('./vocabUtils.ts');

  const input = [
    '# Sample list from ChatGPT',
    '1. **die Wohnung** - apartment',
    '- das Fenster: window',
    '• der Bahnhof (train station)',
    'verstehen',
    '2) die Wohnung - duplicate should be skipped',
  ].join('\n');

  const parsed = parseBulkVocabularyLines(input, 'A2');
  assert.equal(parsed.length, 4);

  assert.equal(parsed[0].german, 'die Wohnung');
  assert.equal(parsed[0].article, 'die');
  assert.equal(parsed[0].english, 'apartment');
  assert.equal(parsed[0].needsLookup, false);
  assert.equal(parsed[0].level, 'A2');

  assert.equal(parsed[1].german, 'das Fenster');
  assert.equal(parsed[1].article, 'das');
  assert.equal(parsed[1].english, 'window');

  assert.equal(parsed[2].german, 'der Bahnhof');
  assert.equal(parsed[2].article, 'der');
  assert.equal(parsed[2].english, 'train station');

  assert.equal(parsed[3].german, 'verstehen');
  assert.equal(parsed[3].article, 'Verb');
  assert.equal(parsed[3].isVerb, true);
  assert.equal(parsed[3].needsLookup, true);
});

test('avatars, 30-letter alphabet + compound numbers, and A2-C2 curriculum variety', async () => {
  const { CURATED_AVATARS, DEFAULT_AVATAR_ID, sanitizeAvatarId } = await import('./avatars.ts');
  const { GERMAN_TENS_AND_ORDINALS } = await import('../data/courseCurriculum.ts');

  assert.ok(CURATED_AVATARS.length >= 10);
  assert.equal(sanitizeAvatarId('dm_owl'), 'dm_owl');
  assert.equal(sanitizeAvatarId('not_real_avatar'), DEFAULT_AVATAR_ID);
  assert.equal(sanitizeAvatarId(undefined), DEFAULT_AVATAR_ID);

  assert.equal(GERMAN_ALPHABET.length, 30);
  assert.ok(GERMAN_TENS_AND_ORDINALS.tens.some((n) => n.german === 'dreißig'));
  assert.ok(GERMAN_TENS_AND_ORDINALS.compoundExamples.length >= 4);
  assert.ok(GERMAN_TENS_AND_ORDINALS.ordinals.length >= 4);

  const a2Days = getCourseCurriculum('A2');
  assert.ok(new Set(a2Days.map((d) => d.grammarRule)).size >= 10);
  const b1Days = getCourseCurriculum('B1', 2);
  assert.ok(new Set(b1Days.map((d) => d.grammarRule)).size >= 6);
  const b2Days = getCourseCurriculum('B2', 2);
  assert.ok(new Set(b2Days.map((d) => d.grammarRule)).size >= 4);
  const c1Days = getCourseCurriculum('C1', 2);
  assert.ok(new Set(c1Days.map((d) => d.grammarRule)).size >= 4);
  const c2Days = getCourseCurriculum('C2', 2);
  assert.ok(new Set(c2Days.map((d) => d.grammarRule)).size >= 4);
});

test('KlaraIncrementalStreamTracker & parseKlaraTaggedOutput extract sentences incrementally during streaming', async () => {
  const { KlaraIncrementalStreamTracker, parseKlaraTaggedOutput } = await import('./klaraStreamUtils.ts');

  const tracker = new KlaraIncrementalStreamTracker();
  const s1 = tracker.feed('DE: Hallo! Wie geht');
  assert.equal(s1.deText, 'Hallo! Wie geht');
  assert.deepEqual(s1.newSentences, ['Hallo!']);

  const s2 = tracker.feed(' es dir heute?\nIPA: /ˈhaloː/\nEN: Hello!');
  assert.equal(s2.deText, 'Hallo! Wie geht es dir heute?');
  assert.deepEqual(s2.newSentences, ['Wie geht es dir heute?']);

  const s3 = tracker.feed(
    ' How are you today?\nNATIVE: നമസ്കാരം!\nCOACH_TITLE: Sehr gut!\nCOACH_TIP: Great greeting.\nCOACH_NATIVE: നല്ല തുടക്കം.\nSUGGESTIONS: Mir geht es gut! || I am doing well! ;; Einen Kaffee, bitte. || A coffee, please.',
  );
  assert.deepEqual(s3.newSentences, []);
  assert.deepEqual(tracker.flushRemaining(), []);

  const parsed = parseKlaraTaggedOutput(tracker.getRawText(), { isEnglishNative: false });
  assert.equal(parsed.replyGerman, 'Hallo! Wie geht es dir heute?');
  assert.equal(parsed.replyIpa, '/ˈhaloː/');
  assert.equal(parsed.replyEnglish, 'Hello! How are you today?');
  assert.equal(parsed.replyNative, 'നമസ്കാരം!');
  assert.equal(parsed.coachingTitle, 'Sehr gut!');
  assert.equal(parsed.coachingTip, 'Great greeting.');
  assert.equal(parsed.suggestedReplies.length, 2);
  assert.equal(parsed.suggestedReplies[0].german, 'Mir geht es gut!');
});

test('createPipelinedSpeechQueue plays sentences sequentially without overlap and uses 800ms fast TTS timeout', async () => {
  const { FAST_TTS_TIMEOUT_MS, createPipelinedSpeechQueue } = await import('./audioRecorder.ts');

  assert.equal(FAST_TTS_TIMEOUT_MS, 800);

  const events: string[] = [];
  let finishedCalled = 0;
  let stopAllCount = 0;

  const pipeline = createPipelinedSpeechQueue({
    playSentence: async (sentence) => {
      events.push(`start:${sentence}`);
      await new Promise((r) => setTimeout(r, 12));
      events.push(`end:${sentence}`);
    },
    prefetchSentence: (sentence) => {
      events.push(`prefetch:${sentence}`);
    },
    stopAll: () => {
      stopAllCount += 1;
    },
    onAllFinished: () => {
      finishedCalled += 1;
    },
  });

  pipeline.pushSentence('Hallo!');
  pipeline.pushSentence('Wie geht es dir?');
  pipeline.finishStream();

  await new Promise((r) => setTimeout(r, 45));

  assert.equal(events[0], 'start:Hallo!');
  assert.ok(events.includes('prefetch:Wie geht es dir?'));
  assert.ok(events.indexOf('end:Hallo!') < events.indexOf('start:Wie geht es dir?'));
  assert.equal(finishedCalled, 1);
  assert.equal(stopAllCount, 0);

  // Calling stop() cancels pending queue immediately
  const abortEvents: string[] = [];
  const abortPipeline = createPipelinedSpeechQueue({
    playSentence: async (sentence) => {
      abortEvents.push(`play:${sentence}`);
      await new Promise((r) => setTimeout(r, 25));
    },
    stopAll: () => abortEvents.push('stopAll'),
  });
  abortPipeline.pushSentence('Erster Satz.');
  abortPipeline.pushSentence('Zweiter Satz.');
  abortPipeline.stop();
  await new Promise((r) => setTimeout(r, 35));
  assert.ok(abortEvents.includes('stopAll'));
  assert.ok(!abortEvents.includes('play:Zweiter Satz.'));
});









