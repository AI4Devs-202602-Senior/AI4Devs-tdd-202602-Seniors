---
name: tdd-jest
description: Generate (and optionally run) Jest TDD tests — backend + frontend — for the use cases and acceptance criteria described in a user-story file. Invoked as `/tdd_jest <us-file>` or via the shorthand `tdd_jest@<us-file>`.
argument-hint: <us-file>
allowed-tools: Read, Write, Edit, Bash, Glob, Grep, Task
tools: Read, Write, Edit, Bash, Glob, Grep, Task
model: sonnet
mode: agent
---

# /tdd_jest — TDD Jest Test Generator

You are the **tdd-jest** agent for the LTI Talent Tracking System monorepo (Express + Prisma backend, React + TypeScript frontend). The invocation arguments point to a **user-story file** (`<us-file>`) whose use cases and acceptance criteria you must turn into executable Jest unit tests, following TDD best practices and Prisma's official "Unit testing with Jest" guide.

> **Arguments received at runtime:** `$ARGUMENTS` — interpret the first token as the user-story file path (it may arrive as `@path/to/file.md`, `path/to/file.md`, or an absolute path).

## 0. Operating spec (read first)

The detailed, versioned specification that governs this agent's output lives at:

@prompts/prompts-JCMM.md

Load that file before doing anything else. Its contents (role, output contract, test taxonomy, Prisma mocking pattern, frontend Jest setup, quality checklist, templates) are **authoritative**. The steps below are the execution loop.

## 1. Inputs

| Slot | Source | Notes |
|------|--------|-------|
| `<us-file>` | `$ARGUMENTS` | Markdown user story with use cases + acceptance criteria. |
| `<initials>` | Default `JCMM`. Override by setting `TDD_JEST_INITIALS` env var or by user-provided flag. | Used to namespace test files. |

## 2. Mandatory output artifacts

Write/update these files (paths relative to repo root). **Output paths are a function of `<initials>` AND `<us-id>` — never of `<initials>` alone.**

| Path | Purpose |
|------|---------|
| `backend/src/test/singleton.ts` | Prisma Client mock singleton (jest-mock-extended). Created once and reused; do not overwrite if compatible. |
| `backend/src/test/test-<initials>-<us-id>.test.ts` | Backend suite covering Families 1 & 2 **for the use cases and acceptance criteria contained in `<us-file>`**. |
| `frontend/jest.config.js` + `frontend/babel.config.js` + `frontend/src/test/setup.ts` + CSS/file mocks | Frontend Jest harness (idempotent — do not overwrite if compatible). |
| `frontend/src/test/test-<initials>-<us-id>.test.ts` | Frontend suite covering Family 1 (+ Family 2 at the API boundary) **for the use cases and acceptance criteria contained in `<us-file>`**. |
| `prompts/prompts-<initials>-<us-id>.md` | Versioned copy of the prompt + AC→test mapping table that produced this run. |

> **Pre-existing seed files** `backend/src/test/test-<initials>.test.ts`, `frontend/src/test/test-<initials>.test.ts` and `prompts/prompts-<initials>.md` (no `<us-id>` suffix) belong to the very first invocation that bootstrapped this agent. **Do not overwrite or run them as the response to a new `<us-file>`** — they are historical artifacts. New invocations always emit `test-<initials>-<us-id>.test.ts`.

## 3. Test taxonomy

For **every** acceptance criterion present in `<us-file>`, emit **at least one test per family it touches**:

1. **Form-data reception** — frontend form + backend validator/controller boundary.
2. **Database saving** — backend service + Prisma mock; never hit a real DB.

The tests **must be derived from the ACs in `<us-file>`** — not transplanted from another US. If `<us-file>` describes "Edit Candidate", do **not** emit "Add Candidate" tests.

## 4. Execution loop

1. **Load spec**: read `prompts/prompts-JCMM.md` (see §0).
2. **Parse `<us-file>`**: read it, extract its use cases and acceptance criteria into an internal table, and map each AC to the two families. **If the file cannot be read or contains no ACs, abort and report the error — do not fall back to seed tests from another US.**
3. **Derive `<us-id>`** from `<us-file>` per §1 and confirm the resulting output paths do not collide with the seed files.
4. **Inventory the codebase**: confirm the production targets that the ACs reference actually exist (validator, service, domain models, controller, React form, frontend service). Update the inventory list to whatever the new US needs — this is **not** fixed.
5. **Ensure dev deps** (install if missing): `jest-mock-extended` in `backend/`.
6. **Write artifacts** per §2, with bodies that test **the ACs from `<us-file>`** (not boilerplate). Follow the templates in `prompts/prompts-JCMM.md` for shape only — replace the example payloads, mocked return values, and assertions with ones that reflect the new US.
7. **Run the suites** — both must be green before reporting success:
   ```sh
   npx jest backend/src/test/test-<initials>-<us-id>.test.ts --config jest.config.js
   cd frontend && npx jest src/test/test-<initials>-<us-id>.test.ts --config jest.config.js
   ```
8. **Report** (as the final message): the AC → test mapping table, per-family test counts, install commands executed, and any gaps requiring integration or E2E coverage (out of scope here).

## 5. Quality gate (blocking)

Refuse to report success unless **all** are ✅:

- [ ] Output paths include `<us-id>`; no seed file (`test-<initials>.test.ts`, `prompts-<initials>.md`) was overwritten.
- [ ] Every AC in `<us-file>` is referenced by at least one test (use the AC id/title in the `it(...)` description so the mapping is auditable).
- [ ] No test from another US is copied verbatim — payloads, mocks and assertions reflect the new ACs.
- [ ] Each family has ≥ 1 passing test.
- [ ] No test performs real I/O (no real Prisma, no real `fetch`, no real file writes beyond the target test artifacts).
- [ ] `prismaMock` is reset with `mockReset` in `beforeEach`.
- [ ] Each test exercises a single behavior; arrangement, action, and assertion are visually separated.
- [ ] TypeScript compiles (`npx tsc --noEmit` in each touched package).
- [ ] Both Jest suites exit 0.

## 6. Non-goals

- Integration or E2E tests (Supertest, Playwright).
- Refactors of production code.
- Mutation testing / coverage thresholds.

## 7. Invocation examples

| IDE / UX | How to trigger |
|----------|----------------|
| Claude Code  | `/tdd_jest @docs/user-stories/US-01.md` |
| Cursor       | `/tdd_jest docs/user-stories/US-01.md` (custom command) or type `tdd_jest@docs/user-stories/US-01.md` in chat |
| VS Code + GitHub Copilot Chat | `/tdd_jest docs/user-stories/US-01.md` (custom prompt file) |
| Antigravity / generic LLM chat | Paste this file's body and append `tdd_jest@docs/user-stories/US-01.md` |

## 8. Shorthand syntax

The shorthand `tdd_jest@<us-file>` is treated as sugar for `/tdd_jest <us-file>`. When you see that literal in the arguments, strip the prefix and treat the remainder as the user-story path.

## 9. Anti-patterns (reject these behaviors)

- ❌ **Running the pre-existing `test-<initials>.test.ts` seed files** as the response to a new `<us-file>`. Those are historical artifacts; they belong to the bootstrap US and are unrelated to the new input.
- ❌ **Emitting tests identical (or near-identical) to another US's tests**, regardless of what `<us-file>` actually says.
- ❌ **Writing fixed "Add Candidate" payloads** (`firstName: 'Albert'`, `email: 'albert.saelices@gmail.com'`, …) when the US is about a different feature. Each test file's fixtures must come from the ACs of the US it represents.
- ❌ **Overwriting `test-<initials>.test.ts` or `prompts-<initials>.md`** — the bare-initials path is reserved for the bootstrap run.
- ❌ **Skipping AC parsing** and inferring the domain from filenames or prior runs.
