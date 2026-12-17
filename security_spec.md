# TeachGram Security Specification (Phase 0)

## 1. Data Invariants
1. **Educator Profile Ownership & PII Isolation**: Public `/educators/{educatorId}` documents must never contain PII (`email`, `phone`, `address`). Private account fields live strictly in `/users/{userId}/private/info`, readable and writable only by `request.auth.uid == userId`.
2. **Lesson Integrity & Identity**: A lesson in `/lessons/{lessonId}` can only be created when `authorId == request.auth.uid`, `likesCount == 0`, `commentsCount == 0`, `createdAt == request.time`, `updatedAt == request.time`, and `request.auth.token.email_verified == true`.
3. **Immutable Attribution & Temporal Integrity**: On `/lessons/{lessonId}` updates, `authorId` and `createdAt` are strictly immutable. Likes and comments counter updates must be bound atomically to the existence/deletion of the caller's `/likes/{uid}` or `/comments/{commentId}` record (`existsAfter` / `getAfter`).
4. **Master Gate on Subcollections**: `/lessons/{lessonId}/likes/{userId}` and `/lessons/{lessonId}/comments/{commentId}` require the parent lesson to exist and have `visibility == 'published'`.
5. **Owner-Only Learner State**: `/users/{userId}/bookmarks/{lessonId}`, `/users/{userId}/following/{educatorId}`, `/users/{userId}/quizProgress/{lessonId}`, and `/users/{userId}/studyNotes/{lessonId}` are strictly scoped to `request.auth.uid == userId`.
6. **Strict ID & Payload Bounds**: Every document ID path variable matches `^[a-zA-Z0-9_\-]+$` (`size <= 128`), every string enforces `.size()`, and every array (`slides`, `quizOptions`) is size-bounded.
7. **Friend Request & Mutual Friendship Atomicity**: `/friendRequests/{requestId}` requires `fromUid == request.auth.uid`, `toUid != fromUid`, and `status == 'pending'` on create, and only `toUid` may transition `status` from `'pending'` to `'accepted'` or `'declined'`. Writing a peer's `/users/{userId}/friends/{friendId}` record requires an accepted `friendRequests` transition in the same batch (`getAfter`).
8. **Direct Message Participant Isolation & Master Gate**: `/conversations/{conversationId}` reads and writes are strictly restricted to `participantA` and `participantB`. Creating `/conversations/{conversationId}/messages/{messageId}` requires `senderId == request.auth.uid` and verifies `getAfter(/conversations/{conversationId})` contains the caller as `participantA` or `participantB`.
9. **Community Concept Drop Stories**: `/stories/{storyId}` requires `authorId == request.auth.uid`, `visibility == 'public'`, and `createdAt == request.time`.
10. **Verification Payment & Badge Privilege Separation**: `/verificationRequests/{userId}` stores payment phone PII and is readable only by `userId` or `isAdmin()`, requiring `amountFrw == 2500`, `payToTarget in ['0795500613', '1654972']`, and `status == 'pending'` on user submission. Only `isAdmin()` may transition status to `'approved'` or write `/verifiedUsers/{userId}`.

## 2. The "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. **Identity Spoofing on Lesson Create**: User `alice` tries to create `/lessons/l1` with `authorId: "bob"`.
2. **Shadow Field Injection**: User `alice` creates `/lessons/l1` with an extra field `isFeatured: true`.
3. **Likes Inflation on Create**: User `alice` creates `/lessons/l1` with `likesCount: 9999`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` tries to create `/lessons/l1`.
5. **Client Timestamp Forgery**: User `alice` creates `/lessons/l1` with `createdAt` set to a past timestamp instead of `request.time`.
6. **Unauthorized Lesson Edit**: User `bob` tries to update `title` on `alice`'s `/lessons/l1`.
7. **Orphaned Like Without Batch**: User `alice` increments `likesCount` on `/lessons/l1` without atomically creating `/lessons/l1/likes/alice`.
8. **Arbitrary Likes Jump**: User `alice` updates `likesCount` on `/lessons/l1` from `0` to `50` in a single write.
9. **ID Poisoning**: User `alice` attempts to write `/lessons/bad$id..with..chars` or a 200-char document ID.
10. **PII Leak Attempt**: User `bob` attempts `get` on `/users/alice/private/info`.
11. **Draft Lesson Scraping**: User `bob` attempts `list` on `/lessons` without filtering `visibility == 'published'`, exposing `alice`'s draft lesson.
12. **Comment Impersonation**: User `bob` creates `/lessons/l1/comments/c1` with `authorId: "alice"`.
13. **Admin Privilege Escalation**: Non-admin user `bob` tries to create `/admins/bob` or read `/admins` list.
14. **Unverified Admin Email Spoof**: Caller claims admin email with `email_verified: false` and tries to delete `/TEACHGRAM-DB/rec_1`.
15. **Self-Accepting Friend Request**: User `alice` sends `/friendRequests/alice_bob` and immediately sets `status: "accepted"` or tries to update it to `"accepted"` herself.
16. **Unauthorized Friend Injection**: User `mallory` tries to write `/users/alice/friends/mallory` without an accepted friend request in `friendRequests`.
17. **DM Eavesdropping**: User `mallory` attempts `get` or `list` on `/conversations/alice__bob/messages`.
18. **DM Sender Impersonation**: User `bob` creates `/conversations/alice__bob/messages/m1` with `senderId: "alice"`.
19. **Self-Verification Forgery**: Non-admin user `bob` tries to create `/verifiedUsers/bob` or submit `/verificationRequests/bob` with `status: "approved"` or `amountFrw: 100`.
20. **Payment PII Exposure**: User `bob` attempts `get` on `/verificationRequests/alice`.
