# DeutschMate Security Specification

## 1. Data Invariants
1. Every document under `/users/{uid}` and its subcollections (`translations`, `vocabulary`, `exam_attempts`, `fun_zone`) belongs exclusively to the verified Firebase UID matching `{uid}`.
2. User PII (`email`, `name`, `country`, `stateRegion`) is readable and writable only by the authenticated verified owner (`request.auth.uid == uid && (request.auth.token.email_verified == true || phone/apple)`).
3. Subcollection documents (`translations`, `vocabulary`, `exam_attempts`, `fun_zone`) require the parent `/users/{uid}` document to exist (Master Gate), require `data.uid == uid`, and enforce valid IDs (`^[a-zA-Z0-9_\-]+$`, max 128 chars) plus bounded arrays/strings.
4. Timestamps (`createdAt`, `updatedAt`, `completedAt`) must equal `request.time` on creation/mutation where applicable, and `uid` / `createdAt` are immutable once written.
5. No raw audio recordings are persisted in Firestore or Firebase Storage.
6. Shared `friends_zone_messages` documents store strictly anonymous fields (`anonymousHandle` matching `^GermanLearner_[0-9]{3,4}$`, `avatarId`, `cefrLevel`, `channelId`, moderated `messageText <= 500` chars) and zero PII (`email`, `phone`, real `name`); `reportCount` can only increment by `+1` once per verified UID and messages cannot be edited after posting.
7. User profile `role` is restricted to `'student'` or `'tutor'`; when `role == 'tutor'`, `tutorCefrLevel` MUST be `'B2'`, `'C1'`, or `'C2'` (`A1`, `A2`, `B1` are rejected by rules) and optional `tutorCredentialNote` is capped at 200 characters.

## 2. Adversarial "Dirty Dozen+" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/uid_1`
2. Cross-user read of `/users/uid_2` while signed in as `uid_1`
3. Unverified email user write to `/users/uid_1` (`email_verified == false`)
4. Shadow field injection on `/users/uid_1` (`{ ..., isAdmin: true }`)
5. UID spoofing in `/users/uid_1/translations/t1` (`{ uid: "uid_2", ... }`)
6. Oversized string DoS (`sourceGerman` > 600 chars or `id` > 128 chars)
7. Invalid document ID (`users/uid_1/translations/bad$id`)
8. Mutating immutable `createdAt` or `uid` on `/users/uid_1` update
9. Client-forged `updatedAt` timestamp not equal to `request.time`
10. Orphaned subcollection write when `/users/{uid}` parent profile does not exist
11. Cross-user `list` query on `/users/uid_2/translations`
12. Root catch-all read/write on `/other_collection/doc1`
13. Spoofing `authorUid` or `anonymousHandle` format / editing someone else's `messageText` in `/friends_zone_messages/{messageId}`
14. Double-reporting the same message or setting `reportCount != existing + 1` in `/friends_zone_messages/{messageId}`
15. Writing `role: 'tutor'` with `tutorCefrLevel: 'B1'` or missing `tutorCefrLevel` on `/users/{uid}`
