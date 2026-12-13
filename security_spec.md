# Security Specification — Team Points Tracker

## 1. Data Invariants

1. **Admin-Only Mutations**: Only verified Firebase Auth admins (`email_verified == true` and either bootstrapped admin email `ahujaprakhar200@gmail.com` or an existing `/admins/{uid}` document) may create, update, or delete documents in `/teams`, `/members`, `/tasks`, `/completions`, or `/admins`.
2. **Public Scoreboard Read Integrity**: `/teams`, `/members`, `/tasks`, and `/completions` contain zero PII (no emails, phone numbers, or addresses) and require `publicVisible == true` on every document. List queries explicitly enforce `resource.data.publicVisible == true`.
3. **PII / Role Isolation**: `/admins/{adminUid}` is strictly restricted to `isOwner(adminUid)` or `isAdmin()` and cannot be self-created or modified by non-admins.
4. **Relational Integrity**:
   - Every `/members/{memberId}` document must reference an existing `/teams/{teamId}` document.
   - Every `/completions/{completionId}` document must reference an existing `/members/{memberId}` and an existing `/tasks/{taskId}`, and its ID must deterministically equal `<memberId>__<taskId>` so a member can complete a task at most once.
5. **Schema & Boundary Integrity**: Every write enforces `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), strict key allowlists (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly` on update), string length bounds (`name <= 80` or `120`), numeric bounds (`points` in `0..100000`), immutable `id` and `createdAt`, and server timestamp validation (`request.time`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)

1. **Unauthenticated Team Creation**: Anonymous/unauthenticated user attempts `create` on `/teams/team_x`.
2. **Non-Admin Task Edit**: Authenticated non-admin user attempts `update` on `/tasks/task_1` to change `points` to `9999`.
3. **Unverified Email Spoofing**: Auth token has `email: "ahujaprakhar200@gmail.com"` with `email_verified: false` attempting `create` on `/teams/team_spoof`.
4. **Shadow Field Injection on Team Create**: Admin sends `{ id: "team_1", name: "Alpha", publicVisible: true, createdAt: serverTimestamp, updatedAt: serverTimestamp, isSuperAdmin: true }`.
5. **Orphaned Member Creation**: Admin attempts to create `/members/mem_orphan` with `teamId: "nonexistent_team"`.
6. **Orphaned Completion Creation**: Admin attempts to create `/completions/mem_1__ghost_task` referencing a nonexistent task.
7. **Duplicate / Non-Deterministic Completion ID**: Admin attempts to create `/completions/random_id` for `memberId: "mem_1", taskId: "task_1"` (violating `completionId == memberId + '__' + taskId`).
8. **ID Poisoning**: Admin attempts to create `/teams/a$invalid!id` or an ID exceeding 128 characters.
9. **Oversized String DoS**: Admin attempts to create `/teams/team_big` with a 500-character `name` (exceeding 80-char limit).
10. **Invalid Points Mode / Negative Points**: Admin attempts to create `/tasks/task_bad` with `pointsMode: "fixed", points: -50` or `pointsMode: "unlimited"`.
11. **Timestamp Forgery / Immutable Field Mutation**: Admin attempts to update `/tasks/task_1` while mutating `createdAt` or providing a client-side past timestamp for `updatedAt`.
12. **Self-Privilege Escalation on `/admins`**: Authenticated non-admin user attempts `create` on `/admins/{theirUid}` with `{ uid: theirUid, role: "admin" }`.
