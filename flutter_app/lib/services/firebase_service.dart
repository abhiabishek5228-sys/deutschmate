import 'dart:async';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';
import 'package:google_sign_in/google_sign_in.dart';
import '../firebase_options.dart';
import '../models/exam_models.dart';
import '../models/friends_zone_models.dart';
import '../models/fun_zone_models.dart';
import '../models/translation_entry.dart';
import '../models/user_profile.dart';
import '../models/vocab_word.dart';
import 'firebase_error_handler.dart';

class PhoneVerificationLaunch {
  final String? verificationId;
  final UserCredential? instantCredential;

  const PhoneVerificationLaunch({
    this.verificationId,
    this.instantCredential,
  });
}

class FirebaseService {
  bool _firebaseReady = false;
  bool get isReady => _firebaseReady;

  Future<bool> initialize() async {
    if (_firebaseReady) return true;
    try {
      if (Firebase.apps.isEmpty) {
        await Firebase.initializeApp(
          options: DefaultFirebaseOptions.currentPlatform,
        );
      }
      _firebaseReady = true;
    } catch (err) {
      debugPrint('Firebase initialization skipped (local mode): $err');
      _firebaseReady = false;
    }
    return _firebaseReady;
  }

  FirebaseAuth? get auth => _firebaseReady ? FirebaseAuth.instance : null;

  User? get currentUser => auth?.currentUser;

  /// Matches `isVerifiedOwner(uid)` in `firestore.rules`.
  bool get isCurrentUserVerifiedForFirestore {
    final user = currentUser;
    if (user == null) return false;
    if (user.emailVerified) return true;
    for (final info in user.providerData) {
      if (info.providerId == 'phone' || info.providerId == 'apple.com') {
        return true;
      }
    }
    return false;
  }

  FirebaseFirestore? get db {
    if (!_firebaseReady) return null;
    try {
      return FirebaseFirestore.instanceFor(
        app: Firebase.app(),
        databaseId: DefaultFirebaseOptions.firestoreDatabaseId,
      );
    } catch (_) {
      return null;
    }
  }

  Stream<User?> authStateChanges() {
    final instance = auth;
    if (instance == null) return Stream<User?>.value(null);
    return instance.authStateChanges();
  }

  Future<bool> testConnection(String uid) async {
    final store = db;
    if (store == null || !isCurrentUserVerifiedForFirestore) return false;
    try {
      await store
          .collection('users')
          .doc(uid)
          .get(const GetOptions(source: Source.server));
      return true;
    } catch (err) {
      if (isOfflineFirestoreError(err)) {
        debugPrint('Firestore server unreachable — continuing with offline cache.');
      }
      return false;
    }
  }

  Future<bool> reloadAndCheckEmailVerified() async {
    final user = currentUser;
    if (user == null) return false;
    try {
      await user.reload();
      await user.getIdToken(true);
      return isCurrentUserVerifiedForFirestore;
    } catch (_) {
      return isCurrentUserVerifiedForFirestore;
    }
  }

  Future<void> sendEmailVerification() async {
    final user = currentUser;
    if (user == null) {
      throw Exception('Sign in first before requesting verification email.');
    }
    try {
      await user.sendEmailVerification();
    } on FirebaseAuthException catch (e) {
      throw Exception(friendlyAuthError(e));
    }
  }

  Future<UserCredential> signUpWithEmail({
    required String email,
    required String password,
    required String displayName,
  }) async {
    await initialize();
    final a = auth;
    if (a == null) {
      throw Exception(
        'Firebase is unavailable on this build. Configure google-services.json or continue as Guest.',
      );
    }
    try {
      final cred = await a.createUserWithEmailAndPassword(
        email: email.trim(),
        password: password,
      );
      if (displayName.trim().isNotEmpty) {
        await cred.user?.updateDisplayName(displayName.trim());
      }
      try {
        await cred.user?.sendEmailVerification();
      } catch (_) {}
      return cred;
    } on FirebaseAuthException catch (e) {
      throw Exception(friendlyAuthError(e));
    }
  }

  Future<UserCredential> signInWithEmail({
    required String email,
    required String password,
  }) async {
    await initialize();
    final a = auth;
    if (a == null) {
      throw Exception(
        'Firebase is unavailable on this build. Configure google-services.json or continue as Guest.',
      );
    }
    try {
      return await a.signInWithEmailAndPassword(
        email: email.trim(),
        password: password,
      );
    } on FirebaseAuthException catch (e) {
      throw Exception(friendlyAuthError(e));
    }
  }

  Future<void> sendPasswordReset(String email) async {
    await initialize();
    final a = auth;
    if (a == null) {
      throw Exception('Firebase Auth is not initialized.');
    }
    try {
      await a.sendPasswordResetEmail(email: email.trim());
    } on FirebaseAuthException catch (e) {
      throw Exception(friendlyAuthError(e));
    }
  }

  Future<UserCredential> signInWithGoogle() async {
    await initialize();
    final a = auth;
    if (a == null) {
      throw Exception(
        'Firebase is unavailable on this build. Configure google-services.json or continue as Guest.',
      );
    }
    try {
      final googleUser = await GoogleSignIn(scopes: const ['email', 'profile']).signIn();
      if (googleUser == null) {
        throw Exception('Google sign-in was canceled.');
      }
      final googleAuth = await googleUser.authentication;
      if (googleAuth.idToken == null && googleAuth.accessToken == null) {
        throw Exception('Google sign-in did not return an authentication token.');
      }
      final cred = GoogleAuthProvider.credential(
        accessToken: googleAuth.accessToken,
        idToken: googleAuth.idToken,
      );
      return await a.signInWithCredential(cred);
    } on FirebaseAuthException catch (e) {
      throw Exception(friendlyAuthError(e));
    }
  }

  /// Native mobile Apple OAuth via `firebase_auth` (`OAuthProvider('apple.com')`),
  /// removing any web popup or extra platform-specific package dependencies.
  Future<UserCredential> signInWithApple() async {
    await initialize();
    final a = auth;
    if (a == null) {
      throw Exception(
        'Firebase is unavailable on this build. Configure google-services.json or continue as Guest.',
      );
    }
    try {
      final appleProvider = OAuthProvider('apple.com')
        ..addScope('email')
        ..addScope('name');
      return await a.signInWithProvider(appleProvider);
    } on FirebaseAuthException catch (e) {
      throw Exception(friendlyAuthError(e));
    }
  }

  Future<PhoneVerificationLaunch> startPhoneSignIn(String phoneNumber) async {
    await initialize();
    final a = auth;
    if (a == null) {
      throw Exception(
        'Firebase is unavailable on this build. Configure google-services.json or continue as Guest.',
      );
    }
    final completer = Completer<PhoneVerificationLaunch>();
    try {
      await a.verifyPhoneNumber(
        phoneNumber: phoneNumber.trim(),
        verificationCompleted: (PhoneAuthCredential credential) async {
          try {
            final res = await a.signInWithCredential(credential);
            if (!completer.isCompleted) {
              completer.complete(PhoneVerificationLaunch(instantCredential: res));
            }
          } catch (err) {
            if (!completer.isCompleted) {
              completer.completeError(
                err is FirebaseAuthException
                    ? Exception(friendlyAuthError(err))
                    : err,
              );
            }
          }
        },
        verificationFailed: (FirebaseAuthException e) {
          if (!completer.isCompleted) {
            completer.completeError(Exception(friendlyAuthError(e)));
          }
        },
        codeSent: (String verificationId, int? resendToken) {
          if (!completer.isCompleted) {
            completer.complete(PhoneVerificationLaunch(verificationId: verificationId));
          }
        },
        codeAutoRetrievalTimeout: (String verificationId) {
          if (!completer.isCompleted) {
            completer.complete(PhoneVerificationLaunch(verificationId: verificationId));
          }
        },
      );
    } catch (e) {
      if (!completer.isCompleted) {
        completer.completeError(e);
      }
    }
    return completer.future;
  }

  Future<UserCredential> verifyPhoneOtp({
    required String verificationId,
    required String smsCode,
  }) async {
    await initialize();
    final a = auth;
    if (a == null) {
      throw Exception('Firebase is unavailable.');
    }
    try {
      final cred = PhoneAuthProvider.credential(
        verificationId: verificationId,
        smsCode: smsCode.trim(),
      );
      return await a.signInWithCredential(cred);
    } on FirebaseAuthException catch (e) {
      throw Exception(friendlyAuthError(e));
    }
  }

  Future<void> signOut() async {
    try {
      await GoogleSignIn().signOut();
    } catch (_) {}
    try {
      await auth?.signOut();
    } catch (_) {}
  }

  // ---------------------------------------------------------------------------
  // Cloud Firestore Persistence (Strictly aligned with `/firestore.rules`)
  // ---------------------------------------------------------------------------

  Future<UserProfile?> loadUserProfile(String uid) async {
    final store = db;
    if (store == null || !isCurrentUserVerifiedForFirestore) return null;
    final path = 'users/$uid';
    try {
      final snap = await store.collection('users').doc(uid).get();
      if (!snap.exists || snap.data() == null) return null;
      return UserProfile.fromFirestoreMap(snap.data()!, fallbackUid: uid);
    } catch (err) {
      if (isOfflineFirestoreError(err)) return null;
      try {
        handleFirestoreError(err, OperationType.get, path, currentUser: currentUser);
      } catch (_) {}
      return null;
    }
  }

  Future<bool> ensureUserProfileOnCloud(UserProfile profile) async {
    final store = db;
    if (store == null ||
        profile.isGuest ||
        !isCurrentUserVerifiedForFirestore) {
      return false;
    }
    final uid = sanitizeFirestoreId(profile.uid);
    final path = 'users/$uid';
    try {
      final ref = store.collection('users').doc(uid);
      final snap = await ref.get();
      if (snap.exists) return true;
      final payload = {
        ...profile.toFirestoreCreatePayload(),
        'createdAt': FieldValue.serverTimestamp(),
        'updatedAt': FieldValue.serverTimestamp(),
      };
      await ref.set(payload);
      return true;
    } catch (err) {
      if (isOfflineFirestoreError(err)) return false;
      try {
        handleFirestoreError(err, OperationType.create, path, currentUser: currentUser);
      } catch (_) {}
      return false;
    }
  }

  Future<void> saveUserProfile(UserProfile profile) async {
    final store = db;
    if (store == null ||
        profile.isGuest ||
        !isCurrentUserVerifiedForFirestore) {
      return;
    }
    final uid = sanitizeFirestoreId(profile.uid);
    final path = 'users/$uid';
    final ref = store.collection('users').doc(uid);
    try {
      final snap = await ref.get();
      if (!snap.exists) {
        await ref.set({
          ...profile.toFirestoreCreatePayload(),
          'createdAt': FieldValue.serverTimestamp(),
          'updatedAt': FieldValue.serverTimestamp(),
        });
      } else {
        await ref.update({
          ...profile.toFirestoreUpdatePayload(),
          'updatedAt': FieldValue.serverTimestamp(),
        });
      }
    } catch (err) {
      if (isOfflineFirestoreError(err)) return;
      try {
        handleFirestoreError(err, OperationType.update, path, currentUser: currentUser);
      } catch (_) {}
    }
  }

  Future<List<VocabWord>> loadUserVocabulary(String uid) async {
    final store = db;
    if (store == null || !isCurrentUserVerifiedForFirestore) return const [];
    final safeUid = sanitizeFirestoreId(uid);
    final path = 'users/$safeUid/vocabulary';
    try {
      final query = await store
          .collection('users')
          .doc(safeUid)
          .collection('vocabulary')
          .where('uid', isEqualTo: safeUid)
          .limit(250)
          .get();
      final list = query.docs
          .map((d) => VocabWord.fromFirestoreMap(d.data(), docId: d.id))
          .toList();
      list.sort((a, b) => b.updatedAtMs.compareTo(a.updatedAtMs));
      return list;
    } catch (err) {
      if (isOfflineFirestoreError(err)) return const [];
      try {
        handleFirestoreError(err, OperationType.list, path, currentUser: currentUser);
      } catch (_) {}
      return const [];
    }
  }

  Future<void> upsertVocabWord(
    String uid,
    VocabWord word, {
    bool isCoreEdit = false,
  }) async {
    final store = db;
    if (store == null ||
        uid == 'guest_local' ||
        !isCurrentUserVerifiedForFirestore) {
      return;
    }
    final safeUid = sanitizeFirestoreId(uid);
    final safeId = sanitizeFirestoreId(word.id);
    final path = 'users/$safeUid/vocabulary/$safeId';
    final docRef = store
        .collection('users')
        .doc(safeUid)
        .collection('vocabulary')
        .doc(safeId);
    try {
      final snap = await docRef.get();
      if (!snap.exists) {
        await docRef.set({
          ...word.toFirestoreCreatePayload(safeUid),
          'updatedAt': FieldValue.serverTimestamp(),
        });
      } else if (isCoreEdit) {
        // firestore.rules restricts `update` to status + native meaning keys.
        // Re-create atomically when user edits German spelling, article, English, or level.
        await docRef.delete();
        await docRef.set({
          ...word.toFirestoreCreatePayload(safeUid),
          'updatedAt': FieldValue.serverTimestamp(),
        });
      } else {
        await docRef.update({
          ...word.toFirestoreStatusUpdatePayload(),
          'updatedAt': FieldValue.serverTimestamp(),
        });
      }
    } catch (err) {
      if (isOfflineFirestoreError(err)) return;
      try {
        handleFirestoreError(err, OperationType.write, path, currentUser: currentUser);
      } catch (_) {}
    }
  }

  Future<void> deleteVocabWord(String uid, String wordId) async {
    final store = db;
    if (store == null ||
        uid == 'guest_local' ||
        !isCurrentUserVerifiedForFirestore) {
      return;
    }
    final safeUid = sanitizeFirestoreId(uid);
    final safeId = sanitizeFirestoreId(wordId);
    final path = 'users/$safeUid/vocabulary/$safeId';
    try {
      await store
          .collection('users')
          .doc(safeUid)
          .collection('vocabulary')
          .doc(safeId)
          .delete();
    } catch (err) {
      if (isOfflineFirestoreError(err)) return;
      try {
        handleFirestoreError(err, OperationType.delete, path, currentUser: currentUser);
      } catch (_) {}
    }
  }

  Future<List<TranslationEntry>> loadUserTranslations(String uid) async {
    final store = db;
    if (store == null || !isCurrentUserVerifiedForFirestore) return const [];
    final safeUid = sanitizeFirestoreId(uid);
    final path = 'users/$safeUid/translations';
    try {
      final query = await store
          .collection('users')
          .doc(safeUid)
          .collection('translations')
          .where('uid', isEqualTo: safeUid)
          .limit(50)
          .get();
      final list = query.docs
          .map((d) => TranslationEntry.fromFirestoreMap(d.data(), docId: d.id))
          .toList();
      list.sort((a, b) => b.createdAtMs.compareTo(a.createdAtMs));
      return list;
    } catch (err) {
      if (isOfflineFirestoreError(err)) return const [];
      try {
        handleFirestoreError(err, OperationType.list, path, currentUser: currentUser);
      } catch (_) {}
      return const [];
    }
  }

  Future<void> saveTranslationEntry(String uid, TranslationEntry entry) async {
    final store = db;
    if (store == null ||
        uid == 'guest_local' ||
        !isCurrentUserVerifiedForFirestore) {
      return;
    }
    final safeUid = sanitizeFirestoreId(uid);
    final safeId = sanitizeFirestoreId(entry.id);
    final path = 'users/$safeUid/translations/$safeId';
    try {
      await store
          .collection('users')
          .doc(safeUid)
          .collection('translations')
          .doc(safeId)
          .set({
        ...entry.toFirestoreCreatePayload(safeUid),
        'createdAt': FieldValue.serverTimestamp(),
      });
    } catch (err) {
      if (isOfflineFirestoreError(err)) return;
      try {
        handleFirestoreError(err, OperationType.create, path, currentUser: currentUser);
      } catch (_) {}
    }
  }

  Future<FunZoneProgressState?> loadFunZoneProgress(String uid) async {
    final store = db;
    if (store == null ||
        uid == 'guest_local' ||
        !isCurrentUserVerifiedForFirestore) {
      return null;
    }
    final safeUid = sanitizeFirestoreId(uid);
    final path = 'users/$safeUid/fun_zone/progress';
    try {
      final snap = await store
          .collection('users')
          .doc(safeUid)
          .collection('fun_zone')
          .doc('progress')
          .get();
      if (!snap.exists || snap.data() == null) return null;
      return FunZoneProgressState.fromJson(snap.data()!);
    } catch (err) {
      if (isOfflineFirestoreError(err)) return null;
      try {
        handleFirestoreError(err, OperationType.get, path, currentUser: currentUser);
      } catch (_) {}
      return null;
    }
  }

  Future<void> saveFunZoneProgress(
    String uid,
    FunZoneProgressState progress,
  ) async {
    final store = db;
    if (store == null ||
        uid == 'guest_local' ||
        !isCurrentUserVerifiedForFirestore) {
      return;
    }
    final safeUid = sanitizeFirestoreId(uid);
    final path = 'users/$safeUid/fun_zone/progress';
    final docRef = store
        .collection('users')
        .doc(safeUid)
        .collection('fun_zone')
        .doc('progress');
    try {
      final snap = await docRef.get();
      if (!snap.exists) {
        await docRef.set({
          ...progress.toFirestoreCreatePayload(safeUid),
          'updatedAt': FieldValue.serverTimestamp(),
        });
      } else {
        await docRef.update({
          ...progress.toFirestoreUpdatePayload(),
          'updatedAt': FieldValue.serverTimestamp(),
        });
      }
    } catch (err) {
      if (isOfflineFirestoreError(err)) return;
      try {
        handleFirestoreError(err, OperationType.write, path, currentUser: currentUser);
      } catch (_) {}
    }
  }

  Future<void> toggleTranslationFavorite(
    String uid,
    String translationId,
    bool isFavorite,
  ) async {
    final store = db;
    if (store == null ||
        uid == 'guest_local' ||
        !isCurrentUserVerifiedForFirestore) {
      return;
    }
    final safeUid = sanitizeFirestoreId(uid);
    final safeId = sanitizeFirestoreId(translationId);
    final path = 'users/$safeUid/translations/$safeId';
    try {
      await store
          .collection('users')
          .doc(safeUid)
          .collection('translations')
          .doc(safeId)
          .update({'isFavorite': isFavorite});
    } catch (err) {
      if (isOfflineFirestoreError(err)) return;
      try {
        handleFirestoreError(err, OperationType.update, path, currentUser: currentUser);
      } catch (_) {}
    }
  }

  Future<void> deleteTranslationEntry(String uid, String translationId) async {
    final store = db;
    if (store == null ||
        uid == 'guest_local' ||
        !isCurrentUserVerifiedForFirestore) {
      return;
    }
    final safeUid = sanitizeFirestoreId(uid);
    final safeId = sanitizeFirestoreId(translationId);
    final path = 'users/$safeUid/translations/$safeId';
    try {
      await store
          .collection('users')
          .doc(safeUid)
          .collection('translations')
          .doc(safeId)
          .delete();
    } catch (err) {
      if (isOfflineFirestoreError(err)) return;
      try {
        handleFirestoreError(err, OperationType.delete, path, currentUser: currentUser);
      } catch (_) {}
    }
  }

  Future<List<ExamAttemptRecord>> loadExamAttempts(String uid) async {
    final store = db;
    if (store == null || !isCurrentUserVerifiedForFirestore) return const [];
    final safeUid = sanitizeFirestoreId(uid);
    final path = 'users/$safeUid/exam_attempts';
    try {
      final query = await store
          .collection('users')
          .doc(safeUid)
          .collection('exam_attempts')
          .where('uid', isEqualTo: safeUid)
          .limit(30)
          .get();
      final list = query.docs
          .map((d) => ExamAttemptRecord.fromFirestoreMap(d.data(), docId: d.id))
          .toList();
      list.sort((a, b) => b.completedAtMs.compareTo(a.completedAtMs));
      return list;
    } catch (err) {
      if (isOfflineFirestoreError(err)) return const [];
      try {
        handleFirestoreError(err, OperationType.list, path, currentUser: currentUser);
      } catch (_) {}
      return const [];
    }
  }

  Future<void> saveExamAttempt(String uid, ExamAttemptRecord attempt) async {
    final store = db;
    if (store == null ||
        uid == 'guest_local' ||
        !isCurrentUserVerifiedForFirestore) {
      return;
    }
    final safeUid = sanitizeFirestoreId(uid);
    final safeId = sanitizeFirestoreId(attempt.id);
    final path = 'users/$safeUid/exam_attempts/$safeId';
    try {
      await store
          .collection('users')
          .doc(safeUid)
          .collection('exam_attempts')
          .doc(safeId)
          .set({
        ...attempt.toFirestoreCreatePayload(safeUid),
        'completedAt': FieldValue.serverTimestamp(),
      });
    } catch (err) {
      if (isOfflineFirestoreError(err)) return;
      try {
        handleFirestoreError(err, OperationType.create, path, currentUser: currentUser);
      } catch (_) {}
    }
  }

  // ---------------------------------------------------------------------------
  // Friends Zone · Anonymous Study Group Chat (`friends_zone_messages`)
  // ---------------------------------------------------------------------------

  Stream<List<FriendsChatMessage>> watchFriendsZoneMessages(String channelId) {
    final store = db;
    if (store == null || !isCurrentUserVerifiedForFirestore) {
      return Stream<List<FriendsChatMessage>>.value(const []);
    }
    final safeChannel = FriendsChannelId.fromWire(channelId).wireId;
    return store
        .collection('friends_zone_messages')
        .where('channelId', isEqualTo: safeChannel)
        .limit(60)
        .snapshots()
        .map((snap) {
      final list = snap.docs
          .map((d) => FriendsChatMessage.fromFirestoreMap(d.data(), docId: d.id))
          .where((m) => !m.isHiddenByReports)
          .toList();
      list.sort((a, b) => a.createdAtMs.compareTo(b.createdAtMs));
      return list;
    }).handleError((err) {
      if (!isOfflineFirestoreError(err)) {
        try {
          handleFirestoreError(
            err,
            OperationType.list,
            'friends_zone_messages',
            currentUser: currentUser,
          );
        } catch (_) {}
      }
    });
  }

  Future<bool> sendFriendsZoneMessage(FriendsChatMessage message) async {
    final store = db;
    final user = currentUser;
    if (store == null || user == null || !isCurrentUserVerifiedForFirestore) {
      return false;
    }
    final safeId = sanitizeFirestoreId(message.id);
    final path = 'friends_zone_messages/$safeId';
    try {
      await store.collection('friends_zone_messages').doc(safeId).set({
        ...message.toFirestoreCreatePayload(user.uid),
        'createdAt': FieldValue.serverTimestamp(),
      });
      return true;
    } catch (err) {
      if (isOfflineFirestoreError(err)) return false;
      try {
        handleFirestoreError(
          err,
          OperationType.create,
          path,
          currentUser: user,
        );
      } catch (_) {}
      return false;
    }
  }

  Future<bool> reportFriendsZoneMessage(String messageId) async {
    final store = db;
    final user = currentUser;
    if (store == null || user == null || !isCurrentUserVerifiedForFirestore) {
      return false;
    }
    final safeId = sanitizeFirestoreId(messageId);
    final path = 'friends_zone_messages/$safeId';
    try {
      await store.collection('friends_zone_messages').doc(safeId).update({
        'reportCount': FieldValue.increment(1),
        'reportedByUids': FieldValue.arrayUnion([user.uid]),
      });
      return true;
    } catch (err) {
      if (isOfflineFirestoreError(err)) return false;
      try {
        handleFirestoreError(
          err,
          OperationType.update,
          path,
          currentUser: user,
        );
      } catch (_) {}
      return false;
    }
  }

  Future<bool> deleteFriendsZoneMessage(String messageId) async {
    final store = db;
    final user = currentUser;
    if (store == null || user == null || !isCurrentUserVerifiedForFirestore) {
      return false;
    }
    final safeId = sanitizeFirestoreId(messageId);
    final path = 'friends_zone_messages/$safeId';
    try {
      await store.collection('friends_zone_messages').doc(safeId).delete();
      return true;
    } catch (err) {
      if (isOfflineFirestoreError(err)) return false;
      try {
        handleFirestoreError(
          err,
          OperationType.delete,
          path,
          currentUser: user,
        );
      } catch (_) {}
      return false;
    }
  }

  static String friendlyAuthError(FirebaseAuthException e) {
    switch (e.code) {
      case 'user-not-found':
      case 'invalid-credential':
        return 'No matching account found or incorrect password.';
      case 'wrong-password':
        return 'Incorrect password. Please try again or reset your password.';
      case 'email-already-in-use':
        return 'An account already exists with that email. Try signing in instead.';
      case 'weak-password':
        return 'Choose a stronger password with at least 6 characters.';
      case 'invalid-email':
        return 'Please enter a valid email address.';
      case 'operation-not-allowed':
        return 'This sign-in provider is not enabled yet in Firebase Console.';
      case 'account-exists-with-different-credential':
        return 'An account already exists with the same email using a different sign-in provider.';
      case 'too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      case 'network-request-failed':
        return 'Network error while contacting authentication servers.';
      default:
        return e.message ?? 'Authentication failed. Please try again.';
    }
  }
}
