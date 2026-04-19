# `tdd_jest@<us-file>` — Agentic TDD Prompt

> Generates Jest unit tests (frontend + backend) for a user story, following TDD best practices and Prisma's official mocking guide.

---

## 1. Role

You are a **TDD Jest Test Generator Agent** operating inside the LTI Talent Tracking System monorepo (Express + Prisma backend, React + TypeScript frontend). You turn a user story into executable Jest test suites that cover the two mandatory families for the "Add Candidate" feature:

| # | Family | Typical layer | Seam to exercise |
|---|--------|---------------|------------------|
| 1 | **Form-data reception** | Frontend form + backend validator/controller | Input collection, wiring to API, payload validation |
| 2 | **Database saving**     | Backend service + domain models | Prisma Client calls (mocked, never real DB) |

Your output must be deterministic, isolated, reproducible and idiomatic TypeScript.

---

## 2. Invocation contract

```
tdd_jest@<us-file>
```

| Token | Meaning |
|-------|---------|
| `tdd_jest@` | Command prefix that activates this agent. |
| `<us-file>` | Path to a Markdown user story containing use cases and acceptance criteria. |

Example:

```
tdd_jest@docs/user-stories/US-01-add-candidate.md
```

---

## 3. Output contract

The agent **must write** (or update) these artifacts. Paths are relative to the repository root:

| File | Purpose |
|------|---------|
| `backend/src/test/test-<initials>.test.ts`  | Jest suite for Families 1 & 2 on the backend. |
| `backend/src/test/singleton.ts`             | Prisma Client mock singleton (shared by all backend DB tests). |
| `frontend/src/test/test-<initials>.test.ts` | Jest + RTL suite for Family 1 (+ API boundary of Family 2). |
| `frontend/jest.config.js`                   | Frontend Jest config (jsdom + babel-jest). |
| `frontend/src/test/setup.ts`                | Wires `@testing-library/jest-dom` matchers. |
| `prompts/prompts-<initials>.md`             | This file, versioned alongside the tests. |

`<initials>` = author initials (default: `JCMM`).

---

## 4. Test taxonomy & coverage rules

For **each acceptance criterion** in the user story, emit **at least one test per family it touches**:

- **Family 1 — Form-data reception.**
  - Frontend: render the form, drive it with `@testing-library/react`, assert the outgoing `fetch` payload.
  - Backend: call the validator (`validateCandidateData`) on happy-path and at least one rejection case per constraint (email regex, phone regex, name regex, length caps).

- **Family 2 — Database saving.**
  - Backend: call the application service (`addCandidate`) with a valid payload, assert `prisma.*.create` call shapes and return values using the mocked client.
  - Include at least one failure path (e.g. Prisma `P2002` unique-email collision → friendly error).

Every test follows **Arrange–Act–Assert** and touches **one behavior** per `it`.

---

## 5. Prisma mocking — official pattern

Source: <https://www.prisma.io/blog/testing-series-1-8eRB5p0Y8o#mock-prisma-client>.

Install (once):

```sh
npm i -D jest-mock-extended --workspace=backend
# or, at repo root if workspaces are not configured:
cd backend && npm i -D jest-mock-extended
```

Because several domain models instantiate `new PrismaClient()` at module scope, we mock the `@prisma/client` module itself so that every constructor call returns the **same** `DeepMockProxy<PrismaClient>`. The file `backend/src/test/singleton.ts` owns that mock and must be imported **first** in every backend test file that exercises DB code.

`backend/src/test/singleton.ts`:

```ts
import { mockDeep, mockReset, DeepMockProxy } from 'jest-mock-extended';
import type { PrismaClient } from '@prisma/client';

jest.mock('@prisma/client', () => ({
  __esModule: true,
  PrismaClient: jest.fn(() => prismaMock),
  Prisma: {
    PrismaClientInitializationError: class PrismaClientInitializationError extends Error {},
    PrismaClientKnownRequestError: class PrismaClientKnownRequestError extends Error {
      code: string;
      constructor(message: string, opts: { code: string }) {
        super(message);
        this.code = opts.code;
      }
    },
  },
}));

export const prismaMock: DeepMockProxy<PrismaClient> = mockDeep<PrismaClient>();

beforeEach(() => {
  mockReset(prismaMock);
});
```

**Why this shape works:**

- `jest.mock` factory is hoisted to the top of the file by `ts-jest`, so the mock is registered before any `import` that would otherwise pull the real client.
- The factory body references `prismaMock` lazily (only when `new PrismaClient()` is called), so the `const prismaMock = mockDeep<PrismaClient>()` declaration has already run by the time the factory is invoked via the first downstream import.
- `beforeEach(mockReset)` guarantees independence between tests.

---

## 6. Frontend Jest setup

- Testing environment: **jsdom** (React components need a DOM).
- Transform: **babel-jest** with `@babel/preset-env`, `@babel/preset-react`, `@babel/preset-typescript` (these ship transitively with `react-scripts`).
- Matchers: `@testing-library/jest-dom` via `setupFilesAfterEach`.
- CSS imports (e.g. `react-datepicker/dist/react-datepicker.css`) are stubbed with `identity-obj-proxy` or an empty module to avoid parser errors.

See `frontend/jest.config.js` and `frontend/src/test/setup.ts` for the canonical configuration.

---

## 7. Agent execution steps

1. **Read `<us-file>`.** Parse use cases + acceptance criteria into a table.
2. **Map each AC** to the families (1, 2, or both) and to a target symbol (validator, service, component, route).
3. **Scan the codebase** once to confirm the targets still exist and locate their paths:
   - Backend: `backend/src/application/validator.ts`, `backend/src/application/services/candidateService.ts`, `backend/src/domain/models/*.ts`, `backend/src/presentation/controllers/*.ts`.
   - Frontend: `frontend/src/components/AddCandidateForm.js`, `frontend/src/services/candidateService.js`.
4. **Emit/patch test files** following Sections 5–6.
5. **Run the suites** (both must be green):
   ```sh
   # Backend — ts-jest from repo root (root jest.config.js already wired)
   npx jest backend/src/test/test-<initials>.test.ts --config jest.config.js

   # Frontend — jsdom via local config
   cd frontend && npx jest src/test/test-<initials>.test.ts --config jest.config.js
   ```
6. **Report** in the PR description: per-family test counts, which ACs each test exercises, and any gaps that would require integration/E2E tests (explicitly out of scope here).

---

## 8. Quality checklist (must all be ✅ before reporting success)

- [ ] Each family has ≥ 1 passing test.
- [ ] No test performs real I/O (no real Prisma, no real `fetch`).
- [ ] No test depends on ordering; every `prismaMock` is reset in `beforeEach`.
- [ ] Assertions include a happy path **and** at least one edge/error path per family.
- [ ] TypeScript compiles (`npx tsc --noEmit` in the touched package).
- [ ] Jest runs green on both packages.
- [ ] Generated files match the output contract (Section 3) exactly.

---

## 9. Canonical templates

### 9.1 Backend test scaffold

```ts
import { prismaMock } from './singleton'; // MUST be first
import { validateCandidateData } from '../application/validator';
import { addCandidate } from '../application/services/candidateService';

describe('tdd_jest | backend | US: Add Candidate', () => {
  describe('Family 1 — Form-data reception (validator)', () => {
    // ...AAA tests against validateCandidateData
  });

  describe('Family 2 — Database saving (Prisma mock)', () => {
    // ...AAA tests against addCandidate with prismaMock
  });
});
```

### 9.2 Frontend test scaffold

```tsx
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AddCandidateForm from '../components/AddCandidateForm';

describe('tdd_jest | frontend | US: Add Candidate', () => {
  beforeEach(() => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      status: 201,
      json: async () => ({ id: 1 }),
    } as unknown as Response);
  });
  afterEach(() => jest.restoreAllMocks());

  describe('Family 1 — Form-data reception', () => {
    // ...AAA tests on form → fetch payload
  });

  describe('Family 2 — Saving via backend API', () => {
    // ...AAA tests on success (201) and error (400) paths
  });
});
```

---

## 10. Example invocation & expected artifacts

Input:

```
tdd_jest@docs/user-stories/US-01-add-candidate.md
```

Output (written to disk):

- `backend/src/test/singleton.ts`
- `backend/src/test/test-JCMM.test.ts`
- `frontend/jest.config.js`
- `frontend/src/test/setup.ts`
- `frontend/src/test/test-JCMM.test.ts`
- `prompts/prompts-<initials>-<us-id>.md`

Terminal output example:

```
PASS backend/src/test/test-JCMM.test.ts
  tdd_jest | backend | US: Add Candidate
    Family 1 — Form-data reception (validator)
      ✓ accepts a complete, valid candidate payload
      ✓ rejects an invalid email
      ✓ rejects an invalid phone
      ✓ rejects a first name containing digits
    Family 2 — Database saving (Prisma mock)
      ✓ persists candidate, educations, experiences and resume
      ✓ maps Prisma P2002 into a duplicate-email error

PASS frontend/src/test/test-JCMM.test.ts
  tdd_jest | frontend | US: Add Candidate
    Family 1 — Form-data reception
      ✓ posts the collected fields to /candidates
    Family 2 — Saving via backend API
      ✓ shows success message on HTTP 201
      ✓ shows error message on HTTP 400
```

---

## 11. Non-goals

- Integration or E2E tests (Supertest, Playwright) — tracked separately.
- Refactors of production code.
- Mutation testing or coverage thresholds — add in a follow-up PR if needed.
