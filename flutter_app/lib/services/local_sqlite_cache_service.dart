import 'package:flutter/foundation.dart';
import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';
import '../models/translation_entry.dart';
import '../models/vocab_word.dart';

/// Pure SQLite row mappers exposed for unit testing without native SQLite binaries.
Map<String, dynamic> vocabWordToSqlRow(String uid, VocabWord word) {
  return {
    'uid': uid,
    'id': word.id,
    'german': word.german,
    'article': word.article,
    'plural': word.plural,
    'ipa': word.ipa,
    'english': word.english,
    'native_language_code': word.nativeLanguageCode,
    'native_meaning': word.nativeMeaning,
    'example_german': word.exampleGerman,
    'example_english': word.exampleEnglish,
    'example_native': word.exampleNative,
    'category': word.category,
    'level': word.level,
    'is_verb': word.isVerb ? 1 : 0,
    'is_favorite': word.isFavorite ? 1 : 0,
    'is_learned': word.isLearned ? 1 : 0,
    'needs_practice': word.needsPractice ? 1 : 0,
    'updated_at_ms': word.updatedAtMs,
  };
}

VocabWord vocabWordFromSqlRow(Map<String, dynamic> row) {
  return VocabWord(
    id: (row['id'] as String?) ?? '',
    uid: (row['uid'] as String?) ?? '',
    german: (row['german'] as String?) ?? '',
    article: (row['article'] as String?) ?? '',
    plural: (row['plural'] as String?) ?? '',
    ipa: (row['ipa'] as String?) ?? '',
    english: (row['english'] as String?) ?? '',
    nativeLanguageCode: (row['native_language_code'] as String?) ?? 'en',
    nativeMeaning: (row['native_meaning'] as String?) ?? '',
    exampleGerman: (row['example_german'] as String?) ?? '',
    exampleEnglish: (row['example_english'] as String?) ?? '',
    exampleNative: (row['example_native'] as String?) ?? '',
    category: (row['category'] as String?) ?? 'Vocabulary',
    level: (row['level'] as String?) ?? 'A1',
    isVerb: ((row['is_verb'] as num?) ?? 0) == 1,
    isFavorite: ((row['is_favorite'] as num?) ?? 0) == 1,
    isLearned: ((row['is_learned'] as num?) ?? 0) == 1,
    needsPractice: ((row['needs_practice'] as num?) ?? 0) == 1,
    updatedAtMs: ((row['updated_at_ms'] as num?) ?? 0).toInt(),
  );
}

Map<String, dynamic> translationToSqlRow(String uid, TranslationEntry entry) {
  return {
    'uid': uid,
    'id': entry.id,
    'detected_direction': entry.detectedDirection,
    'source_german': entry.sourceGerman,
    'german_translation': entry.germanTranslation,
    'phonetic': entry.phonetic,
    'english': entry.english,
    'english_grammar_note': entry.englishGrammarNote,
    'native_language_code': entry.nativeLanguageCode,
    'native_language_name': entry.nativeLanguageName,
    'native_translation': entry.nativeTranslation,
    'native_transliteration': entry.nativeTransliteration,
    'native_cultural_note': entry.nativeCulturalNote,
    'example_german': entry.exampleGerman,
    'example_english': entry.exampleEnglish,
    'example_native': entry.exampleNative,
    'is_favorite': entry.isFavorite ? 1 : 0,
    'created_at_ms': entry.createdAtMs,
  };
}

TranslationEntry translationFromSqlRow(Map<String, dynamic> row) {
  return TranslationEntry(
    id: (row['id'] as String?) ?? '',
    detectedDirection: (row['detected_direction'] as String?) ?? 'de-to-en',
    sourceGerman: (row['source_german'] as String?) ?? '',
    germanTranslation: (row['german_translation'] as String?) ?? '',
    phonetic: (row['phonetic'] as String?) ?? '',
    english: (row['english'] as String?) ?? '',
    englishGrammarNote: (row['english_grammar_note'] as String?) ?? '',
    nativeLanguageCode: (row['native_language_code'] as String?) ?? 'en',
    nativeLanguageName: (row['native_language_name'] as String?) ?? 'English',
    nativeTranslation: (row['native_translation'] as String?) ?? '',
    nativeTransliteration: (row['native_transliteration'] as String?) ?? '',
    nativeCulturalNote: (row['native_cultural_note'] as String?) ?? '',
    exampleGerman: (row['example_german'] as String?) ?? '',
    exampleEnglish: (row['example_english'] as String?) ?? '',
    exampleNative: (row['example_native'] as String?) ?? '',
    isFavorite: ((row['is_favorite'] as num?) ?? 0) == 1,
    createdAtMs: ((row['created_at_ms'] as num?) ?? 0).toInt(),
  );
}

/// Offline-first SQLite cache for DeutschMate vocabulary & translation history.
/// Gracefully becomes a no-op if the underlying SQLite plugin is unavailable
/// (e.g. headless widget tests or unsupported desktop environments).
class LocalSqliteCacheService {
  static const String _dbName = 'deutschmate_cache.db';
  static const int _dbVersion = 1;

  Database? _db;
  bool _unavailable = false;

  Future<Database?> _getDb() async {
    if (_unavailable || kIsWeb) return null;
    if (_db != null && _db!.isOpen) return _db;
    try {
      final dbDir = await getDatabasesPath();
      final dbPath = p.join(dbDir, _dbName);
      _db = await openDatabase(
        dbPath,
        version: _dbVersion,
        onCreate: (db, version) async {
          await db.execute('''
            CREATE TABLE cached_vocab (
              uid TEXT NOT NULL,
              id TEXT NOT NULL,
              german TEXT NOT NULL,
              article TEXT NOT NULL,
              plural TEXT NOT NULL,
              ipa TEXT NOT NULL,
              english TEXT NOT NULL,
              native_language_code TEXT NOT NULL,
              native_meaning TEXT NOT NULL,
              example_german TEXT NOT NULL,
              example_english TEXT NOT NULL,
              example_native TEXT NOT NULL,
              category TEXT NOT NULL,
              level TEXT NOT NULL,
              is_verb INTEGER NOT NULL DEFAULT 0,
              is_favorite INTEGER NOT NULL DEFAULT 0,
              is_learned INTEGER NOT NULL DEFAULT 0,
              needs_practice INTEGER NOT NULL DEFAULT 0,
              updated_at_ms INTEGER NOT NULL DEFAULT 0,
              PRIMARY KEY (uid, id)
            )
          ''');
          await db.execute(
            'CREATE INDEX idx_cached_vocab_uid_updated ON cached_vocab (uid, updated_at_ms DESC)',
          );

          await db.execute('''
            CREATE TABLE cached_translations (
              uid TEXT NOT NULL,
              id TEXT NOT NULL,
              detected_direction TEXT NOT NULL,
              source_german TEXT NOT NULL,
              german_translation TEXT NOT NULL,
              phonetic TEXT NOT NULL,
              english TEXT NOT NULL,
              english_grammar_note TEXT NOT NULL,
              native_language_code TEXT NOT NULL,
              native_language_name TEXT NOT NULL,
              native_translation TEXT NOT NULL,
              native_transliteration TEXT NOT NULL,
              native_cultural_note TEXT NOT NULL,
              example_german TEXT NOT NULL,
              example_english TEXT NOT NULL,
              example_native TEXT NOT NULL,
              is_favorite INTEGER NOT NULL DEFAULT 0,
              created_at_ms INTEGER NOT NULL DEFAULT 0,
              PRIMARY KEY (uid, id)
            )
          ''');
          await db.execute(
            'CREATE INDEX idx_cached_tr_uid_created ON cached_translations (uid, created_at_ms DESC)',
          );
        },
      );
      return _db;
    } catch (err) {
      _unavailable = true;
      debugPrint('SQLite cache disabled in this runtime: $err');
      return null;
    }
  }

  Future<List<VocabWord>> loadVocabulary(String uid) async {
    final db = await _getDb();
    if (db == null) return const [];
    try {
      final rows = await db.query(
        'cached_vocab',
        where: 'uid = ?',
        whereArgs: [uid],
        orderBy: 'updated_at_ms DESC',
        limit: 400,
      );
      return rows.map(vocabWordFromSqlRow).toList();
    } catch (err) {
      debugPrint('SQLite loadVocabulary error: $err');
      return const [];
    }
  }

  Future<void> saveVocabularyList(String uid, List<VocabWord> words) async {
    final db = await _getDb();
    if (db == null) return;
    try {
      await db.transaction((txn) async {
        await txn.delete('cached_vocab', where: 'uid = ?', whereArgs: [uid]);
        final batch = txn.batch();
        for (final w in words.take(400)) {
          batch.insert(
            'cached_vocab',
            vocabWordToSqlRow(uid, w),
            conflictAlgorithm: ConflictAlgorithm.replace,
          );
        }
        await batch.commit(noResult: true);
      });
    } catch (err) {
      debugPrint('SQLite saveVocabularyList error: $err');
    }
  }

  Future<void> upsertVocabWord(String uid, VocabWord word) async {
    final db = await _getDb();
    if (db == null) return;
    try {
      await db.insert(
        'cached_vocab',
        vocabWordToSqlRow(uid, word),
        conflictAlgorithm: ConflictAlgorithm.replace,
      );
    } catch (err) {
      debugPrint('SQLite upsertVocabWord error: $err');
    }
  }

  Future<void> deleteVocabWord(String uid, String wordId) async {
    final db = await _getDb();
    if (db == null) return;
    try {
      await db.delete(
        'cached_vocab',
        where: 'uid = ? AND id = ?',
        whereArgs: [uid, wordId],
      );
    } catch (err) {
      debugPrint('SQLite deleteVocabWord error: $err');
    }
  }

  Future<List<TranslationEntry>> loadTranslations(
    String uid, {
    int limit = 50,
  }) async {
    final db = await _getDb();
    if (db == null) return const [];
    try {
      final rows = await db.query(
        'cached_translations',
        where: 'uid = ?',
        whereArgs: [uid],
        orderBy: 'created_at_ms DESC',
        limit: limit,
      );
      return rows.map(translationFromSqlRow).toList();
    } catch (err) {
      debugPrint('SQLite loadTranslations error: $err');
      return const [];
    }
  }

  Future<void> upsertTranslation(String uid, TranslationEntry entry) async {
    final db = await _getDb();
    if (db == null) return;
    try {
      await db.insert(
        'cached_translations',
        translationToSqlRow(uid, entry),
        conflictAlgorithm: ConflictAlgorithm.replace,
      );
    } catch (err) {
      debugPrint('SQLite upsertTranslation error: $err');
    }
  }

  Future<void> saveTranslationsList(
    String uid,
    List<TranslationEntry> entries,
  ) async {
    final db = await _getDb();
    if (db == null) return;
    try {
      await db.transaction((txn) async {
        await txn.delete(
          'cached_translations',
          where: 'uid = ?',
          whereArgs: [uid],
        );
        final batch = txn.batch();
        for (final entry in entries.take(60)) {
          batch.insert(
            'cached_translations',
            translationToSqlRow(uid, entry),
            conflictAlgorithm: ConflictAlgorithm.replace,
          );
        }
        await batch.commit(noResult: true);
      });
    } catch (err) {
      debugPrint('SQLite saveTranslationsList error: $err');
    }
  }

  Future<void> updateTranslationFavorite(
    String uid,
    String id,
    bool isFavorite,
  ) async {
    final db = await _getDb();
    if (db == null) return;
    try {
      await db.update(
        'cached_translations',
        {'is_favorite': isFavorite ? 1 : 0},
        where: 'uid = ? AND id = ?',
        whereArgs: [uid, id],
      );
    } catch (err) {
      debugPrint('SQLite updateTranslationFavorite error: $err');
    }
  }

  Future<void> deleteTranslation(String uid, String id) async {
    final db = await _getDb();
    if (db == null) return;
    try {
      await db.delete(
        'cached_translations',
        where: 'uid = ? AND id = ?',
        whereArgs: [uid, id],
      );
    } catch (err) {
      debugPrint('SQLite deleteTranslation error: $err');
    }
  }

  Future<void> clearUserCache(String uid) async {
    final db = await _getDb();
    if (db == null) return;
    try {
      await db.transaction((txn) async {
        await txn.delete('cached_vocab', where: 'uid = ?', whereArgs: [uid]);
        await txn.delete(
          'cached_translations',
          where: 'uid = ?',
          whereArgs: [uid],
        );
      });
    } catch (err) {
      debugPrint('SQLite clearUserCache error: $err');
    }
  }
}
