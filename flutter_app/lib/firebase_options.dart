import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, TargetPlatform;

/// Mobile Firebase options aligned with `firebase-applet-config.json`.
///
/// For production Android builds, place your downloaded `google-services.json`
/// under `android/app/google-services.json` or pass `--dart-define=FIREBASE_ANDROID_APP_ID=...`.
class DefaultFirebaseOptions {
  static const String firestoreDatabaseId =
      'ai-studio-07c486be-b7c7-4d24-9302-f6ddfd91ae3a';

  static const String _androidAppId = String.fromEnvironment(
    'FIREBASE_ANDROID_APP_ID',
    defaultValue: '1:53315062574:android:fb3ef89957b55e5fff48bf',
  );

  static const String _iosAppId = String.fromEnvironment(
    'FIREBASE_IOS_APP_ID',
    defaultValue: '1:53315062574:ios:fb3ef89957b55e5fff48bf',
  );

  static FirebaseOptions get currentPlatform {
    switch (defaultTargetPlatform) {
      case TargetPlatform.iOS:
      case TargetPlatform.macOS:
        return ios;
      case TargetPlatform.android:
      default:
        return android;
    }
  }

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyCQOeHAkACV5jpIDPehZN4l-vRkboVdMR8',
    appId: _androidAppId,
    messagingSenderId: '53315062574',
    projectId: 'lucid-chess-k7jcg',
    storageBucket: 'lucid-chess-k7jcg.firebasestorage.app',
  );

  static const FirebaseOptions ios = FirebaseOptions(
    apiKey: 'AIzaSyCQOeHAkACV5jpIDPehZN4l-vRkboVdMR8',
    appId: _iosAppId,
    messagingSenderId: '53315062574',
    projectId: 'lucid-chess-k7jcg',
    authDomain: 'lucid-chess-k7jcg.firebaseapp.com',
    storageBucket: 'lucid-chess-k7jcg.firebasestorage.app',
    iosBundleId: 'com.deutschmate.app',
  );
}
