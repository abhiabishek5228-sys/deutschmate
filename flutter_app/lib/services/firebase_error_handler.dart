import 'dart:convert';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';

enum OperationType {
  create('create'),
  update('update'),
  delete('delete'),
  list('list'),
  get('get'),
  write('write');

  final String wireName;
  const OperationType(this.wireName);
}

class FirestoreErrorInfo {
  final String error;
  final OperationType operationType;
  final String? path;
  final Map<String, dynamic> authInfo;

  const FirestoreErrorInfo({
    required this.error,
    required this.operationType,
    required this.path,
    required this.authInfo,
  });

  Map<String, dynamic> toJson() => {
        'error': error,
        'operationType': operationType.wireName,
        'path': path,
        'authInfo': authInfo,
      };
}

bool isOfflineFirestoreError(Object err) {
  final text = err.toString().toLowerCase();
  return text.contains('client is offline') ||
      text.contains('could not reach cloud firestore backend') ||
      text.contains('unavailable') ||
      text.contains('network-request-failed') ||
      text.contains('failed to fetch') ||
      text.contains('networkerror') ||
      text.contains('unknownhostexception');
}

String clampFirestoreStr(String value, int maxLen) {
  final trimmed = value.trim();
  if (trimmed.length <= maxLen) return trimmed;
  return trimmed.substring(0, maxLen);
}

String sanitizeFirestoreId(String raw) {
  final cleaned = raw.replaceAll(RegExp(r'[^a-zA-Z0-9_\-]'), '_');
  if (cleaned.isEmpty) {
    return 'id_${DateTime.now().millisecondsSinceEpoch}';
  }
  return cleaned.length > 120 ? cleaned.substring(0, 120) : cleaned;
}

Never handleFirestoreError(
  Object error,
  OperationType operationType,
  String? path, {
  User? currentUser,
}) {
  final user = currentUser;
  final info = FirestoreErrorInfo(
    error: error.toString(),
    operationType: operationType,
    path: path,
    authInfo: {
      'userId': user?.uid,
      'email': user?.email,
      'emailVerified': user?.emailVerified,
      'isAnonymous': user?.isAnonymous,
      'tenantId': user?.tenantId,
      'providerInfo': user?.providerData
              .map((p) => {
                    'providerId': p.providerId,
                    'displayName': p.displayName,
                    'email': p.email,
                  })
              .toList() ??
          [],
    },
  );
  final serialized = jsonEncode(info.toJson());
  if (isOfflineFirestoreError(error)) {
    debugPrint('Firestore Offline Fallback: $serialized');
  } else {
    debugPrint('Firestore Error: $serialized');
  }
  throw Exception(serialized);
}
