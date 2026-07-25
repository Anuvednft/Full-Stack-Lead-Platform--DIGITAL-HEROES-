# Task B — Inherit and Improve

> Full Stack Development Assignment · Digital Heroes Training Task
> Built for [digitalheroesco.com](https://digitalheroesco.com)

---

## a) Assessment: What I Would Fix, In What Order, and the Risk of Leaving It

### Issue 1 — Secrets Committed to the Repo
**Severity: CRITICAL**

DB credentials, API keys, and JWT secrets are hardcoded in source and committed to git history.

**Risk of leaving it**: Any repo access (contractors, ex-employees, public clone) = immediate DB access or impersonation. A public repo means instant data breach.

**Fix**: Rotate all secrets now. Move to env vars. Add `.env` to `.gitignore`. Use `git filter-repo` to purge history.

---

### Issue 2 — Direct Database Calls From the Frontend
**Severity: HIGH**

Frontend components import DB clients and query directly, exposing the schema and credentials in the browser bundle and bypassing all authorization.

**Risk**: Any user can extract the DB connection string from the bundle and read/write any data with no auth.

**Fix**: Move all data access to API routes. Frontend only ever calls `/api/*`.

---

### Issue 3 — Business Logic Inside Route Handlers
**Severity: HIGH**

Handlers contain hundreds of lines of domain logic: validation, calculations, state transitions. Testing is impossible without spinning up HTTP. Logic gets duplicated across routes.

**Risk**: Every feature increases complexity non-linearly. Bugs get copy-pasted. Coverage can never improve.

**Fix**: Extract logic into service modules. Route handlers become thin: parse → call service → return response.

---

### Issue 4 — No Tests
**Severity: MEDIUM**

Zero automated tests. Every deployment is a leap of faith. Regressions are discovered by customers.

**Risk**: Velocity slows as the team becomes afraid to change code. On-call burden rises.

**Fix**: Start with the highest-risk paths (auth, mutations). Target 60% on critical paths before aiming higher.

---

### Issue 5 — No Error Handling or Structured Logging
**Severity: MEDIUM**

No try/catch in handlers. Stack traces return to users. No structured log format — debugging production takes guesswork.

**Risk**: Users see raw error messages with internal paths. Production incidents take hours to diagnose.

**Fix**: Global error handler. Structured logger (Pino). Request IDs for tracing.

---

## b) Migration Plan — Never a Big-Bang Rewrite

### Week 1: Stop the Bleeding (Zero Downtime)

- **Rotate all secrets** → environment variables. Deploy in 30 minutes. No logic changes.
- Add `.env.example`, update `.gitignore`, purge secrets from git history.
- Enable a CI lint gate: block commits that introduce env vars in frontend files.
- Add global try/catch to prevent stack trace leakage.

> One engineer. One day. Zero downtime.

---

### Month 1: Architecture Stabilization

- **Remove direct DB calls from frontend**: for each page querying DB directly, create an API route. Swap imports. Ship one at a time.
- **Extract service layer**: Start with the highest-traffic domain (leads). Extract logic from handler into `src/services/lead.service.ts`. Write unit tests as you go.
- **Add structured logging** (Pino) with request ID, route, user ID, and duration on every request.
- **Set up CI/CD** with lint + test gates. Deployments blocked if tests fail.

> Target: 30% test coverage on critical paths. No frontend DB imports remain.

---

### Quarter 1: Production-Grade Stability

- Apply service pattern across all domains. Every route handler is 10–20 lines max.
- Achieve 70%+ coverage on service modules. Add integration tests for full user flows.
- Add observability: error tracking (Sentry), performance monitoring.
- Introduce DB migrations with a clear rollback process.
- Code review process: PR template, required reviewer, no self-merge.

---

## c) Concrete Refactor — Before and After

### The Bad Code

```typescript
// ❌ BEFORE: route.ts
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json();

  // No auth check
  const lead = await db.lead.findUnique({ where: { id: params.id } });

  if (body.status === 'WON') {
    // Business logic + hardcoded secret inside a route handler
    const user = await db.user.findUnique({ where: { id: lead.assignedToId } });
    await fetch('https://hooks.slack.com/services/HARDCODED_TOKEN', {
      method: 'POST',
      body: JSON.stringify({ text: `${user.name} just closed ${lead.name}!` }),
    });
    await db.commission.create({
      data: { userId: lead.assignedToId, amount: lead.value * 0.1, leadId: lead.id }
    });
  }

  const updated = await db.lead.update({
    where: { id: params.id },
    data: { status: body.status }   // no validation — body.status could be anything
  });

  return Response.json(updated);    // no error handling
}
```

**Problems**: No auth, hardcoded secrets, untestable business logic, no validation, no error handling.

---

### The Good Code

```typescript
// ✅ AFTER: src/app/api/leads/[id]/route.ts (thin handler)
import { auth } from '@/lib/auth';
import { updateLeadStatus } from '@/services/lead.service';
import { z } from 'zod';
import { NotFoundError, ForbiddenError } from '@/lib/errors';

const schema = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'WON', 'LOST']),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return Response.json({ errors: parsed.error.errors }, { status: 422 });

  try {
    const updated = await updateLeadStatus(id, parsed.data.status, session.user.id);
    return Response.json(updated);
  } catch (err) {
    if (err instanceof NotFoundError) return Response.json({ error: 'Not found' }, { status: 404 });
    if (err instanceof ForbiddenError) return Response.json({ error: 'Forbidden' }, { status: 403 });
    throw err;
  }
}
```

```typescript
// ✅ AFTER: src/services/lead.service.ts (testable business logic)
export async function updateLeadStatus(leadId: string, status: string, actorId: string) {
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) throw new NotFoundError('Lead not found');

  return prisma.$transaction(async (tx) => {
    const result = await tx.lead.update({ where: { id: leadId }, data: { status } });
    await tx.activity.create({
      data: { type: 'STATUS_CHANGED', leadId, actorId, meta: { from: lead.status, to: status } }
    });
    if (status === 'WON') {
      await tx.commission.create({
        data: { userId: lead.assignedToId!, amount: (lead.value ?? 0) * 0.1, leadId }
      });
      await notifySlack(`Deal closed: ${lead.name}`); // secret lives in env var
    }
    return result;
  });
}
```

**What improved:**
1. Auth enforced at handler level
2. Secrets removed from source (Slack URL in `process.env`)
3. Business logic is unit-testable — just call `updateLeadStatus()`
4. Zod validates input with a `422` response on failure
5. Named error classes produce clean HTTP responses
6. Single responsibility: route handles HTTP, service handles domain

---

## d) Engineering Standards Proposal

### The Standards

1. **No business logic in route handlers.** Handlers do: parse → authenticate → call service → return.
2. **All secrets via environment variables.** CI fails on secret scans (`gitleaks` in the pipeline).
3. **Zod validation on every API input.** Every route that accepts a body has a schema.
4. **Test coverage gate.** CI blocks merges if coverage drops below the current baseline.
5. **Structured logging on every request.** Log: `{ requestId, route, userId, statusCode, durationMs }`.
6. **PR template with checklist.** Does this need a migration? Does this add a test? Does this change an API contract?

---

### Getting a Resistant Team to Adopt This

The biggest mistake is issuing mandates. Engineers told "you must do X" become defensive.

**Week 1 — Show, don't tell.**
Refactor one module as a demo. Show: "Here's the same feature. Now I can test it in 2 lines. Here's a bug it caught before we deployed." Let the quality speak.

**Week 2 — Make the right path the easy path.**
Provide a `plop` generator: `npm run generate:service` scaffolds the boilerplate. Don't ask people to remember the structure — give them a template that forces the correct pattern.

**Week 3 — Celebrate the first win.**
When the first test catches a real regression before it ships, share it in Slack. Make it a team win.

**Ongoing — Codify in PR review.**
If a handler has business logic, the comment is: "Can we move this to a service? Happy to help." Not a blocker — a question. Tone matters enormously.

**Key principle**: Standards adopted through peer respect and visible wins outlast any mandate. Build the culture, not just the rules.
