# World Leaderboard Security Specification

## 1. Data Invariants
- `/users/{userId}` holds private account data (including `email`) and is strictly owner-only (`get`, `create`, `update`, `delete` only when `request.auth.uid == userId` and `email_verified == true`). `list` is always denied.
- `/users/{userId}/reward_claims/{weekKey}` is owner-only, immutable (`update` and `delete` denied), requires parent `/users/{userId}` and actual `/leaderboards_weekly/{weekKey}/entries/{userId}` participation, and caps `rank` to `1..10`.
- Public leaderboard collections (`leaderboards_all`, `leaderboards_daily/{dayKey}/entries`, `leaderboards_weekly/{weekKey}/entries`) contain zero PII (no `email`, `phone`, or `address`).
- Every write to a leaderboard entry requires a verified signed-in user matching the document ID (`userId == request.auth.uid`), valid nickname regex (`^[a-zA-Z0-9 _\-.]{2,20}$`), allowlisted avatar enum, strict server timestamp `request.time`, and monotonic non-decreasing score with single-write spike protection (`<= 500000`).
- Every `allow list` query on leaderboards requires `request.query.limit <= 100` and `resource.data.score >= 0` to prevent unbounded collection scraping.

## 2. The "Dirty Dozen" Attack Payloads (Must All Return PERMISSION_DENIED)
1. **Identity Spoofing (All-Time)**: User A writes `/leaderboards_all/userB` with `{"uid": "userB", "nickname": "Hacker", "avatarId": "crown", "score": 99999, "highestLevel": 100, "bossesDefeated": 10, "updatedAt": "server"}`.
2. **PII Leak Read**: User A reads `/users/userB` to steal `email`.
3. **PII Enumeration**: Signed-in user runs `list` on `/users`.
4. **Shadow Ghost Field**: User A creates `/leaderboards_all/userA` with extra field `{"isAdmin": true}` or `{"email": "x@y.com"}`.
5. **Negative / Invalid Score**: User A writes `{"score": -500}` or `{"score": "999999"}`.
6. **Score Spike Cheating**: User A updates `/leaderboards_all/userA` from `score: 1000` to `score: 9000000` in one write.
7. **Score Rollback**: User A updates `/leaderboards_all/userA` from `score: 5000` to `score: 100`.
8. **XSS / Junk Nickname**: User A writes `{"nickname": "<script>alert(1)</script>"}` or a 1,500-char nickname.
9. **Timestamp Spoofing**: User A writes client-generated `updatedAt` far in the future instead of `serverTimestamp()`.
10. **Duplicate Weekly Reward Claim**: User A updates or deletes `/users/userA/reward_claims/2026-W51` to re-claim diamonds.
11. **Fabricated Reward Claim**: User A creates `/users/userA/reward_claims/2020-W01` with `rank: 1` without having an entry in `/leaderboards_weekly/2020-W01/entries/userA`.
12. **Unbounded Leaderboard Scraping**: Client requests `limit(5000)` on `/leaderboards_all` (or omits `limit`).
