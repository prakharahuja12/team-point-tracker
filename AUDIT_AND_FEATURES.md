# Pookie Tracker — Live Audit, Issues & Feature Roadmap

- **Audited URL:** `https://team-point-tracker.vercel.app/`
- **Date:** December 13, 2026
- **Scope:** Live deployment inspection (HTTP headers, asset sizes, routing, caching, deployed bundle verification) combined with a full end-to-end real-user & admin workflow audit of the application.
- **Note on Methodology:** Interactive Chrome browser control is not available in this environment, so live production behavior was verified via HTTP/network inspection of `https://team-point-tracker.vercel.app/` and its served assets, paired with a complete code-level walkthrough of every user panel and admin panel flow.

---

## Executive Summary

**Pookie Tracker** has a strong foundation: a clean glassmorphism UI with light/dark mode, real-time Firestore synchronization, cumulative task counting, and instant leaderboards with PDF export. However, inspecting the live Vercel deployment and walking through real student and mentor journeys surfaced **6 high-priority issues**, **9 medium-priority bugs/UX friction points**, **5 minor polish & accessibility gaps**, and **12 high-impact feature ideas** that would take it from a good tracker to a standout cohort platform.

### Live Deployment Snapshot (`https://team-point-tracker.vercel.app/`)

| Check | Live Result | Status |
| --- | --- | --- |
| Root URL (`GET /`) | `HTTP 200`, Vercel Edge, HTTPS + HSTS | Pass |
| Favicon (`/favicon.svg`) | `HTTP 200` | Pass |
| Main JS Bundle (`/assets/index-Zg3spZ9V.js`) | **1,396 KB raw (424 KB Brotli)** — single chunk | Needs Optimization |
| Main CSS Bundle (`/assets/index-C4LaZhsH.css`) | 61 KB raw | Pass |
| Asset Cache-Control (`/assets/*`) | `public, max-age=0, must-revalidate` | Needs Fix |
| Deep-Link / SPA Routing (`GET /tasks`) | **HTTP 404** (no rewrite config) | Needs Fix |
| `robots.txt` | **HTTP 404** | Minor |
| Security Headers | Only `Strict-Transport-Security` present | Needs Hardening |
| Deployment Sync vs. Latest Workspace | **Out of date** (missing editable count input & optimistic updates) | Action Required |

---

## Part 1: Problems & Bugs Found

### Critical / High Priority

#### 1. Vercel Deployment Is Behind Latest Codebase
- **Observed on Live URL:** The deployed JS bundle (`index-Zg3spZ9V.js`) does not yet contain the editable numeric count input between the `−` and `+` buttons, optimistic instant point recalculation, or the `hasExistingDoc` optimization (it still issues an extra `getDoc` read before writes).
- **Impact:** Users on `https://team-point-tracker.vercel.app/` still see a non-editable count display and experience extra Firestore reads + slight UI delay when updating points.
- **Fix:** Push the latest local commits to GitHub so Vercel builds and publishes the updated bundle.

#### 2. Oversized Initial JavaScript Bundle (1.39 MB Uncompressed / 424 KB Brotli)
- **Observed on Live URL:** All application code, Firebase SDK, React, and **PDF generation libraries (`jspdf`, `jspdf-autotable`, `html2canvas`, `canvg`, `dompurify`)** are bundled eagerly into a single JS file loaded on initial visit.
- **Impact:** Slow startup and parse time on mid-range/budget mobile phones and slower 4G connections—even for students who only want to check their rank and never click "Export PDF".
- **Fix:**
  - Dynamically `import('../pdfExport')` inside the Export PDF button click handler so PDF libraries download only when requested.
  - Configure Vite `build.rollupOptions.output.manualChunks` to split Firebase SDK from app UI code.
  - Remove unused packages from `package.json` `dependencies` (`@google/genai`, `motion`, `express`, `dotenv`, `eslint`, `@firebase/eslint-plugin-security-rules` should be removed or moved to `devDependencies`).

#### 3. No Duplicate Submission Guard or Duplicate Validation for Members & Tasks
- **Where:** `TeamsMembersView.tsx` (Add Member / Edit Member), `TasksView.tsx` (Add Task / Edit Task), and `App.tsx` mutation handlers.
- **Problem:** While adding/editing a team checks for duplicate team names, adding or editing a **member** or **task** allows exact duplicates. Additionally, submit buttons (`Add Team`, `Add Member`, `Add Task`, `Load Sample Data`, `Delete`) have no in-flight loading/disabled state, so double-clicking creates duplicate Firestore records.
- **Fix:** Add case-insensitive duplicate checks (e.g., warn/block duplicate member names within the same team and duplicate task names) and disable action buttons while a write is in progress.

#### 4. Firestore Batch Limit Crash Risk on Large Deletes & Silent 1,000-Completion Cap
- **Where:** `src/firebase.ts` (`deleteTeamInDb`, `deleteMemberInDb`, `deleteTaskInDb`, `subscribeToTrackerData`).
- **Problem:**
  1. `resetAllInDb` safely chunks deletes at 400 per batch, but `deleteTeamInDb`, `deleteMemberInDb`, and `deleteTaskInDb` commit everything in a single `writeBatch(db)`. Firestore rejects batches over 500 operations.
  2. Live queries are hard-capped at `limit(200)` teams, `limit(500)` members, `limit(200)` tasks, and `limit(1000)` completions. A cohort with 50 members and 25 tasks reaches 1,250 completions—causing 250 completions to silently drop from leaderboards without any warning.
- **Fix:** Reuse a shared 400-doc chunked batch helper for all cascade deletes, and either raise/paginate completions or display a visible warning banner if a collection approaches its query cap.

#### 5. Hardcoded Personal Admin Email & Firebase Project ID Exposed Publicly
- **Where:** `src/firebase.ts` (`BOOTSTRAPPED_ADMIN_EMAIL`) and `src/components/AdminAuthModal.tsx`.
- **Problem:** The personal admin email (`ahujaprakhar200@gmail.com`) and Firebase project ID (`reliable-victor-0lhpf`) are embedded in public client code and surfaced in modal messages visible to anyone who clicks **Admin Panel**.
- **Impact:** Exposes personal contact/login email publicly and encourages spam or brute-force attempts against the single admin email account.
- **Fix:** Mask or omit the raw email/project ID in public-facing error strings, and move toward the `admins` collection with multi-admin support (already supported by `firestore.rules`).

#### 6. No "Forgot Access Code" Recovery Flow
- **Where:** `src/components/AdminAuthModal.tsx`.
- **Problem:** If an admin forgets their Access Code, there is no "Forgot Access Code?" button to trigger Firebase's `sendPasswordResetEmail`. They are stuck unless they manually link via Google or reset it in the Firebase Console.
- **Fix:** Add a "Forgot Access Code? Send reset email" action in the login modal.

---

### Medium Priority (UX Friction, Bugs & Production Config)

#### 7. Hover-to-Switch Navigation Can Trigger Accidental Tab Switches & Lose Form Drafts
- **Where:** `src/App.tsx` (`handleHoverNavigateTab`, `85ms` delay).
- **Problem:** Moving the pointer across the top nav bar (for example, heading toward the top-right **Admin Panel** or **Log Out** button) for more than `85ms` switches the active tab immediately. Because each tab unmounts when switched, any half-typed form in **Teams & Members** or **Tasks** is lost instantly without warning!
- **Fix:**
  - Increase hover intent delay slightly (e.g., `180–220ms`) or pause hover-switching whenever an `<input>`/`<select>` is focused or has unsaved text.
  - Optionally add a small toggle to turn hover-navigation on/off for users who prefer click-only navigation.

#### 8. Frontend Input Limits Don't Match Firestore Security Rules
- **Where:** `TeamsMembersView.tsx`, `TasksView.tsx`, `MarkCompletionView.tsx` vs. `firestore.rules`.
- **Problem:** Firestore rules enforce strict limits (`task.points <= 100000`, `awardedPoints <= 1000000`, `team.name <= 80`, `task.name <= 120`, `mentorNote <= 240`), but frontend inputs omit `maxLength` and `max` validation. Exceeding `100000` points on a task or `1000000` cumulative variable points causes Firestore to reject the write and display a confusing *"Permission denied. Please make sure you are signed in..."* message instead of a validation error.
- **Fix:** Add matching `maxLength`, `max`, and user-friendly inline validation messages on all forms, and distinguish validation/rule rejections from auth issues where possible.

#### 9. Variable Task "Sub" Button Conflates Point Corrections with Completion Count
- **Where:** `src/components/MarkCompletionView.tsx` (`handleVariableSubtract`).
- **Problem:** For varying-point tasks, clicking **Sub** always decrements `count` by 1 (`Math.max(1, currentCount - 1)`), even if the mentor is only adjusting an earlier award (e.g., awarded `50` pts once, realizes it should be `40`, subtracts `10`). Conversely, if a member has `count = 2` (`40 pts`) and the mentor subtracts `5` pts twice, the count drops inaccurately.
- **Fix:** Offer a clear **"Edit total points"** or **"Adjust points (+/-)"** control separate from completion count, or keep a small log of individual point entries per variable task.

#### 10. Missing Search & Team Filters on Leaderboards and Roster
- **Where:** `MemberLeaderboardView.tsx`, `TeamLeaderboardView.tsx`, `TeamsMembersView.tsx`.
- **Problem:** Once a group grows beyond 15–20 students, finding a specific student on the **Member Leaderboard** or **Teams & Members** tab requires scrolling through the entire list. Only `Mark Completion` and `Tasks` currently offer search.
- **Fix:** Add a compact search bar + team filter dropdown to `MemberLeaderboardView` and `TeamsMembersView`.

#### 11. Misleading Empty-State Copy for Read-Only User Panel Visitors
- **Where:** `src/labels.ts`, `TeamsMembersView.tsx`, `TasksView.tsx`.
- **Problem:** When the database is empty, regular (non-admin) users see `"No teams added yet. Create your first team above."` and `"No tasks added yet. Add your first task above."`—even though there is no creation form above for non-admin users.
- **Fix:** Show role-aware empty states (e.g., *"No teams yet. Check back once your mentor sets up the roster."* for non-admins, matching what `MemberLeaderboardView` already does).

#### 12. Podium Spotlight Drops Tied Rank-1/2/3 Members Beyond 3 Cards
- **Where:** `src/components/MemberLeaderboardView.tsx` (line 21: `rows.filter((r) => r.rank <= 3 && r.totalPoints > 0).slice(0, 3)`).
- **Problem:** If 4 members tie for `#1` (very common early in a program!), `.slice(0, 3)` arbitrarily hides the 4th tied leader alphabetically from the Top 3 Podium Spotlight.
- **Fix:** Either show all tied rank-1/2/3 members (or display a `"+N more tied"` indicator) so no tied leader feels excluded.

#### 13. No URL Routing / Deep Linking + 404 on Subpaths + Suboptimal Cache Headers on Vercel
- **Observed on Live URL:**
  - `GET /tasks` returns `404 Not Found`.
  - Tabs live purely in React state, so browser **Back/Forward** doesn't work, refreshing always jumps back to `Member Leaderboard`, and mentors can't share a direct link to `/team-leaderboard` or `/tasks`.
  - Hashed Vite assets (`/assets/*.js`, `/assets/*.css`) return `cache-control: public, max-age=0, must-revalidate` instead of long-lived immutable caching.
  - Missing security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`).
- **Fix:** Add a `vercel.json` with SPA rewrites, immutable cache headers for `/assets/*`, and security headers; sync `activeTab` with URL hash or path (`?tab=tasks` or `/tasks`).

#### 14. PDF Export Branding Mismatch, Label Confusion & Non-Latin Font Limitations
- **Where:** `src/pdfExport.ts`.
- **Problem:**
  - PDF still renders the old dark-navy + neon-lime (`#0B1426` / `#C6F432`) theme instead of Pookie Tracker's blue/emerald light glass palette and lacks the Pookie logo.
  - Column `"Tasks Done"` displays cumulative task *counts* (which can exceed the total number of tasks), without explaining it's total counted completions.
  - Built-in `helvetica` font cannot render Hindi/Devanagari or emojis in member/team names (they output garbled characters).
- **Fix:** Restyle the PDF header to match Pookie Tracker branding, rename column to `"Tasks Counted"`, and embed a Unicode-capable font (or sanitize unsupported glyphs).

#### 15. Meta Tags & Font Loading Out of Sync with App State
- **Where:** `index.html`, `src/App.tsx`.
- **Problem:** `index.html` `<meta name="description">` and `og:description` still advertise *"optional Hindi labels"*, and Google Fonts still downloads `Noto Sans Devanagari` on every visit, even though `showHindi` is hardcoded to `false` in `App.tsx` with no UI toggle. Also, `og:image` is missing so link previews on WhatsApp/Discord/Slack show no preview card image.
- **Fix:** Either re-enable the Hindi toggle (all translations already exist in `src/labels.ts`) or remove the unused font request and update the meta description. Add an `og:image` banner for rich social link previews.

---

### Low Priority (Accessibility & Polish)

#### 16. ARIA Tablist & Modal Focus Trap Gaps
- **Where:** `src/App.tsx`, `src/components/ConfirmModal.tsx`, `src/components/AdminAuthModal.tsx`.
- **Problem:**
  - Navigation buttons in the header and bottom bar have `role="tab"` without a parent `role="tablist"` or arrow-key navigation.
  - Modals close on `Escape` and backdrop click, but don't trap `Tab` focus inside the modal or prevent background page scrolling while open.
- **Fix:** Add `role="tablist"` (or switch to `aria-current="page"` for nav links) and add focus-trapping + body scroll lock to both modals.

#### 17. Mobile GPU / Scroll Performance with Fixed Background + Heavy Glass Blur
- **Where:** `src/index.css`, `src/App.tsx`.
- **Problem:** Combining `background-attachment: fixed`, 3 large animated `blur-3xl` floating orbs, and `backdrop-filter: blur(20px)` on every card can cause frame drops and battery drain on lower-end Android phones and iOS Safari.
- **Fix:** Avoid `background-attachment: fixed` on small/touch viewports (use a `fixed inset-0 -z-20` background layer instead) and reduce blur radius on mobile screens.

#### 18. No Confirmation Feedback (Toast) for Most Admin Edits
- **Where:** `src/App.tsx`.
- **Problem:** `statusNotice` is used for login/logout/reset/sample-load, but adding/editing/deleting teams, members, tasks, or updating points shows no brief confirmation toast (nor a quick "Undo" button if an admin accidentally clicks Reset on a member's task!).
- **Fix:** Show lightweight non-blocking toasts for mutations, especially a 5-second **"Undo"** toast when resetting a task count to 0.

#### 19. No Visual Indicator for Pending / Offline Cloud Sync
- **Where:** `src/App.tsx`.
- **Problem:** If a mentor loses Wi-Fi briefly while entering scores, there's no subtle "Offline — changes will sync when reconnected" or "Saving..." cue, so they might close the tab before a write completes.
- **Fix:** Listen to `navigator.onLine` / pending write state and show a discreet banner only when offline or when a save is pending.

#### 20. Missing `robots.txt` & Web App Manifest (`manifest.json`)
- **Observed on Live URL:** `/robots.txt` returns `404`, and there is no `manifest.webmanifest` for mobile home-screen installation.
- **Fix:** Add `public/robots.txt` and `public/manifest.webmanifest` with Pookie Tracker icons and theme colors.

---

## Part 2: Recommended New Features

### Quick Wins (High Value, Low Effort)

1. **Undo Toast for Accidental Resets & Score Edits**
   - When an admin clicks the Reset icon on a task or accidentally enters `0`, show a 5-second toast: *"Reset Poster Making for Ananya (−60 pts) · [Undo]"*.
2. **Search & Team Filter on Member Leaderboard & Roster**
   - Let students immediately find their own rank or filter the leaderboard to see rankings within their own team.
3. **Shareable Deep Links & URL Tab Sync**
   - Sync the active tab (and optional team filter) with the URL so mentors can share a direct link to the **Team Leaderboard** or **Tasks** list in WhatsApp/Telegram groups.
4. **Restore Optional English / Hindi (`EN / हिं`) Toggle**
   - Every Hindi translation is already written in `src/labels.ts`! Adding a compact language button next to Dark Mode unlocks bilingual accessibility immediately.
5. **CSV / Excel Export & Bulk Member Import**
   - Let admins paste a newline-separated list of student names (or upload a CSV) to create an entire team roster in seconds, and export a full Member × Task spreadsheet matrix (`.csv`) alongside PDF.

### Core Mentor & Cohort Features (High Impact)

6. **Points Activity Log / History Feed**
   - Record each point award/adjustment in a `pointEvents` collection (timestamp, member, task, delta points, optional note, awarded by).
   - Gives total transparency—students can see *why* their score jumped, and mentors can audit or revert mistakes.
7. **Member Profile Drawer (Task-by-Task Breakdown)**
   - Clicking any member row on the **Member Leaderboard** or **Roster** opens a clean glass drawer showing:
     - Their rank, team, mentor, and total points.
     - Every task they completed, how many times (`3×`), and points earned per task.
     - Remaining uncompleted tasks so students know what to work on next.
8. **"Mark by Task" Bulk Award Mode**
   - In **Mark Completion**, add a toggle between **By Member** (current view) and **By Task**:
     - Pick a task (e.g., *"Weekly Reflection Note — +10 pts"*), see all members in a compact list, and tap `+1` down the list—or click **"Award Entire Team (+1)"** for team activities!
9. **Team Fairness Mode (Total Points vs. Average Points per Member)**
   - When Team A has 7 members and Team B has 5 members, total points favor the larger team. Add a toggle on **Team Leaderboard** to rank by **Total Points** or **Avg Points / Member** (with both numbers displayed).
10. **Multi-Mentor / Co-Admin Management UI**
    - The Firestore schema (`admins` collection) and security rules already support multiple admins! Add an **Admins** settings modal where the main admin can add/remove co-mentors by UID/email so mentors don't share one single password.

### Engagement, Retention & Polish

11. **Rounds / Weeks / Seasons Archive**
    - Instead of relying on destructive **"Reset All Data"** between weeks or cohorts, let admins click **"End Round & Archive"** to snapshot final standings (winners, scores, date) into a Past Rounds gallery and reset scores to 0 while keeping teams, members, and tasks intact.
12. **Milestones, Badges & Subtle Celebrations**
    - Auto-unlock fun badges aligned with the **Pookie Tracker** vibe (e.g., *First Points*, *Century Club (100+ pts)*, *All-Rounder (every task done)*, *Top Contributor*), plus optional lightweight celebration confetti when exporting final winners or taking `#1`.
13. **Progressive Web App (PWA) Support**
    - Add a Web App Manifest, app icons, and offline read caching so students and mentors can install **Pookie Tracker** directly to their phone home screen.

---

## Suggested Priority Roadmap

| Phase | Focus | Key Deliverables |
| --- | --- | --- |
| **Phase 1 (Immediate)** | Deployment & Performance | Push latest editable counter build to Vercel; lazy-load `jsPDF`; add `vercel.json` (SPA rewrites, immutable asset caching, security headers); fix empty-state copy & duplicate guards. |
| **Phase 2 (Next Sprint)** | Mentor Productivity | Add **Mark by Task** bulk mode, **Member Breakdown Drawer**, **Leaderboard Search/Team Filter**, **Undo Toast**, and **Forgot Access Code** reset flow. |
| **Phase 3 (Growth)** | Transparency & Scale | Add **Points Activity Log**, **Team Avg/Member toggle**, **CSV Bulk Import/Export**, **Multi-Admin UI**, and **Rounds/Seasons Archive**. |
| **Phase 4 (Delight)** | Engagement & Mobile | Add **PWA Installability**, **Badges/Milestones**, updated branded PDF template, and optional **EN/Hindi toggle**. |
