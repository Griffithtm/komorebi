# BF-02 local browser verification — 15/12/2026

Backend ASP.NET Core Development localhost:5182; frontend Vite localhost:5173; configured PostgreSQL host verified localhost before startup. Real HTTP/API/database, no intercepted responses or production fixtures. One local Learner created through registration UI. Credentials not recorded.

## Observed PASS

- Register -> login -> onboarding -> persist INTRO through account API.
- Progress: initial XP 0, streak 0, both Kana tables 0/71.
- Dashboard: INTRO, both Kana scopes, empty assignments.
- Complete 5-question READ Hiragana quiz, all correct: result 5/5, 50 XP.
- Navigate to progress and reload: 50 XP, streak 1, goal 5/5 persisted.
- Kana detail な shows mastery 1/5 after answering correctly; mobile dialog opens.
- Review empty (no item due today after first successful practice).
- Change account level to N4, save, dashboard reflects N4; no data shown as empty.
- Grammar N5 empty; N4/DUE filter empty without crash.
- Vocabulary quiz reports insufficient real data; no fabricated questions.
- Logout then progress: login required, no progress exposed.

## Fixed

StudyProgressPage Summary and LearnerDashboardPage referenced undefined context/account/level variables. Browser revealed ReferenceError despite passing build/unit checks. Bind useDashboardContext and derive account/current-level scopes in both consumers; reloaded and exercised both pages successfully.

## Environment

Sandbox backend could register but failed cookie login because Windows DPAPI key decryption was unavailable. Restarted same backend outside sandbox with approval; login succeeded. No key deletion or security/config code change.

## Limits

No populated topic/assignment/grammar/vocabulary data available for positive flows. No database schema/seed/clock modification. No two-user isolation test, due-date advancement, 403/503 injection, full device matrix or audio playback verification. T004 remains partial, not signed off. Writing/statistics/badges remain outside completed scope.

Checks after fix: 82/82 frontend tests, lint, architecture, build, git diff --check pass. Build retains >500 kB bundle warning.
