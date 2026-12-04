# SignBridge AI Security Specification

## 1. Data Invariants
1. **Strict User Isolation**: Every document in `/users/{userId}`, `/users/{userId}/favourites/{favouriteId}`, `/users/{userId}/signLabels/{labelId}`, and `/users/{userId}/motionSamples/{sampleId}` can only be read or written by the authenticated user whose `request.auth.uid == userId`.
2. **No Video, Audio, or Conversation Persistence**: Firestore stores zero video frames, zero audio clips, and zero conversation transcripts. Only favourite phrases and normalized hand-landmark vectors/sequences are persisted.
3. **No PII Storage**: User documents store only `userId` and `createdAt` (server timestamp). No email, phone, or personal identity fields exist.
4. **Parent Existence & Identity Integrity**: Subcollection creates require the parent `/users/{userId}` document to exist, `data.userId == request.auth.uid`, and `data.id == docId`.
5. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation; `createdAt` and `userId` are immutable on update; `motionSamples` are create/delete only (`update` denied).
6. **Volumetric Bounds**: Strings (`text <= 200`, static `label <= 40`, motion phrase `label <= 120` and `>= 1`), IDs (`<= 128`, regex `^[a-zA-Z0-9_\-]+$`), `slotIndex` (`0..200`), static `samples` (`<= 100` elements per sign, vector length 63 or 126), and v2 motion `sequence` (`version == 2`, `frameCount == 30`, exact length `4650`) are strictly bounded.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated read/write**: `request.auth == null` reading `/users/u1/favourites/fav1` -> `PERMISSION_DENIED`.
2. **Cross-user read**: `uid: u2` reading `/users/u1/favourites/fav1` -> `PERMISSION_DENIED`.
3. **Cross-user list scraping**: `uid: u2` listing `/users/u1/motionSamples` -> `PERMISSION_DENIED`.
4. **User collection listing**: `uid: u1` listing `/users` -> `PERMISSION_DENIED`.
5. **Identity spoofing on create**: `uid: u1` writing `/users/u1/motionSamples/ms1` with `{ userId: "u2", ... }` -> `PERMISSION_DENIED`.
6. **Shadow/ghost field injection**: Writing `{ id: "fav1", userId: "u1", text: "Help", language: "en", createdAt: serverTimestamp, isAdmin: true }` -> `PERMISSION_DENIED`.
7. **ID poisoning**: Writing to `/users/u1/favourites/invalid$id/../hack` -> `PERMISSION_DENIED`.
8. **Oversized label/phrase payload**: `text` > 200 chars or motion phrase `label` > 120 chars -> `PERMISSION_DENIED`.
9. **Client-forged timestamp**: `createdAt` set to a past `Timestamp` instead of `request.time` -> `PERMISSION_DENIED`.
10. **Immutable tampering on update**: Updating `createdAt` or `slotIndex` on `/users/u1/signLabels/slot-0` or updating `/users/u1/motionSamples/ms1` -> `PERMISSION_DENIED`.
11. **Unbounded array / sequence poisoning**: Static `samples` > 100 items or malformed v2 motion `sequence` length (`!= 4650`) -> `PERMISSION_DENIED`.
12. **Top-level unmapped collection write**: Writing to `/conversations/msg1` or `/videos/v1` -> `PERMISSION_DENIED` (default-deny catch-all).
