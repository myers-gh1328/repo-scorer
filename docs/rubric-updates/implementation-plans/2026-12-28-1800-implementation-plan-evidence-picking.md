# Implementation Plan: Pick the Right Evidence Files, Then Stop Listing Omitted Names

## Decision

Status: implementation-eligible
Report type: implementation-plan
Inputs:
- Owner request in conversation, 2026-12-28, after before-and-after scoring of one repo.
- No freshness report: this makes no new external claims and does not edit rubric prose. The 2026-10-03 rubric-guidance plan did the same with the owner's approval.
- Owner approval in conversation, 2026-12-28, of this plan path and of proceeding without a freshness report.
Required follow-up:
- Rescore configured repos before relying on cross-version trends.

## Problem

1. **Wrong evidence files.** `relevanceScore` ranks files by words from the category's name, matched as substrings. "and" counts as a word, so it matches `handoff`, `standard` and `command-center`. "CI" and "PR" are ignored because words under three letters are dropped. On `aegir-infra`, the CI category received none of the repo's workflow files, and the onboarding category did not receive the README.
2. **Long prompts.** Each prompt names every evidence file that did not fit. For about 1,000 files that is about 59,000 characters, 29% of the prompt. Long prompts hold the shared model for over two minutes each and delay other apps.

Removing the names without fixing the picking made onboarding wrong (2 → 0): the names had been the only sign that the README existed.

## Settled Choices

| Item | Choice |
|---|---|
| Ignored words | `and`, `the`, `for`, `with`. |
| Short words | `ci` and `pr` count, but only as whole words, so `ci` does not match `decision`. |
| Longer words | Substring matching stays, so `skills` and similar keep working. |
| CI evidence | In a category whose name contains "CI", files directly in the root `.github/workflows/` always rank first. Nested ones get no boost, because GitHub does not run them. |
| Omitted files | State how many were omitted, in whole or in part. Do not list names, and tell the model not to guess them. |
| Rubric text | Unchanged: the full rubric is still sent. |
| Modes | Both. They share this code. |

The word matching also orders the evidence inventory lists, which keep 40 entries each, so some of those lists change too.

## Evidence

AI Readiness scores for `aegir-infra` at `20c1e9f`, using a throwaway copy that saved nothing. "Names removed" is that change alone. "Both" is this plan.

| Category (max) | Current | Names removed | Both |
|---|---|---|---|
| persistent_guidance (12) | 8 | 10 | 10 |
| scoped_rules (8) | 8 | 8 | 8 |
| skills (10) | 10 | 10 | 10 |
| specialized_agents (6) | 6 | 6 | 6 |
| tool_manifests_mcp (6) | 3 | 3 | 4 |
| validation_reproducibility (15) | 13 | 13 | 15 |
| ci_pr_automation (10) | 4 | 4 | 4 |
| security_sandboxing_hooks (12) | 11 | 11 | 12 |
| domain_context (8) | 7 | 8 | 8 |
| governance_observability (7) | 4 | 3 | 4 |
| versioning_provenance (3) | 2 | 3 | 2 |
| onboarding_discoverability (3) | 2 | 0 | 3 |
| Total | 78 | 79 | 86 |

The band stays Managed. Median request time was 85 seconds, against 123 seconds for the current prompt. All 12 requests succeeded.

Checked against the repo:

- CI stays at 4, now based on the real workflows: they are special-purpose, and none checks every pull request.
- Onboarding now cites the README, which does link `AGENTS.md` and `agents/`. It does not say where skills and rules live, so 2 is also defensible.
- Validation at 15 is probably too high. The model credited `infra/ansible/.github/workflows/validation.yml`, which GitHub never runs because it is not at the repo root. Files like this were already being picked before this change.
- Domain context at 8 is probably too high. The model gave full marks while listing a gap, which the prompt forbids.
- No category went down. Part of the increase may be a more generous model reading, not better evidence.

Offline, the picked files were compared for `aegir-infra`, `repo-scorer` and `rustbot` in both modes. Root workflows now reach the CI category in all three.

Limits: one repo and one model run for "Both". Maintainability was checked for file picking only, not scored. Files are still cut at 8,000 characters, and nested workflows are not labelled as inactive; this plan changes neither.

## Files

1. `src/lib/scorer.ts`: ignored words, whole-word short words and the root workflow boost.
2. `src/lib/promptBuilder.ts`: replace the omitted-file list and its introduction with the count sentence.
3. `src/lib/scorer.test.ts`: "and" does not pull in `handoff`; `ci` does not match `decision`; a root workflow is included for the CI category while a nested one gets no boost; the README is included for onboarding.
4. `src/lib/promptBuilder.test.ts`: the count sentence for none, one and several; no omitted path appears.
5. `rubric.md` and `rubric.schema.json`: 2.1 → 2.2. `rubrics/maintainability/`: 0.4-draft → 0.5-draft. Version numbers only. Update the two tests that pin 2.1.

## Category Contract Audit

No key, weight, band or cap changes. `types.ts`, `responseSchemas.ts`, `improvementPlanner.ts`, `scoreCaps.ts` and `consistencyChecks.ts` need no edits.

## SQLite Compatibility

Stale-by-version. New scores carry `rubricVersion` 2.2 or 0.5-draft. `resultVersion` does not change. Old rows (`scores.result_json`, `score_history.compact_json` and `full_json`) are not touched. No migration.

## Verification

1. `npx vitest run src/lib/scorer.test.ts src/lib/promptBuilder.test.ts src/lib/rubricSchema.test.ts`
2. `npm test -- --run`, `npm run check` and `npm run build`
3. After deployment, load the dashboard and one repo page.

## Rollback

Revert the PR and redeploy. No database changes are needed. Scores written under the new versions stay readable; rescore those repos.

## Rescoring

Recommended for every configured repo, since current scores used the wrong files for many categories. Not automatic. Trends across the version change are not like-for-like.
