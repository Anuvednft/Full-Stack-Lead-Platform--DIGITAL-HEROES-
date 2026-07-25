# ⚡ LeadPilot — Lead Management Platform

A modern, full-stack lead management application for small sales teams — built with **Next.js 14**, **Prisma**, **NextAuth v5**, and **PostgreSQL**.

> **Live URL**: `https://full-stack-lead-platform-digital-he.vercel.app`
> **Built for Digital Heroes Training Task** — [digitalheroesco.com](https://digitalheroesco.com)

---

## 🚀 Features

- **Public capture form** — Anyone can submit a lead enquiry
- **Authenticated dashboard** — Secure sign-in with JWT sessions
- **Two roles** — `ADMIN` and `MEMBER` with enforced server-side permissions
- **Lead lifecycle** — Status pipeline, user assignment, notes with timestamps, full activity trail
- **JSON REST API** — Paginated, filterable, documented below
- **Automated tests** — Auth rules + core lead flows

---

## 🏗️ Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) |
| Auth | NextAuth.js v5 (JWT, Credentials) |
| ORM | Prisma |
| Database | PostgreSQL (Supabase) |
| Styling | Tailwind CSS + custom CSS |
| Testing | Jest + ts-jest |
| Deployment | Vercel + Supabase |

---

## 🔐 Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@leadplatform.com` | `admin123` |
| Member | `member@leadplatform.com` | `member123` |

---

## 🛠️ Local Setup

```bash
# 1. Clone and install
git clone <your-repo-url>
cd lead-platform
npm install

# 2. Set environment variables
cp .env.example .env
# Fill in DATABASE_URL and NEXTAUTH_SECRET in .env

# 3. Push schema and seed
npm run db:push
npm run db:seed

# 4. Run dev server
npm run dev
```

---

## 📡 API Documentation

All API endpoints return JSON. Authenticated endpoints require a valid session cookie (set automatically via NextAuth).

### `POST /api/leads` — Public

Create a new lead from the public capture form.

**Request Body**
```json
{
  "name": "Alice Johnson",
  "email": "alice@acme.com",
  "phone": "+1-555-0101",
  "company": "Acme Corp"
}
```

**Response `201`**
```json
{ "id": "clxxx...", "status": "NEW", ... }
```

| Code | Reason |
|---|---|
| `422` | Validation failed |
| `500` | Internal error |

---

### `GET /api/leads` — Authenticated

List leads with pagination and filtering. Members only see their assigned leads.

**Query Parameters**: `page`, `limit`, `status`, `assignee`, `search`

**Response `200`**
```json
{
  "data": [ { "id": "...", "name": "...", "status": "NEW", "assignedTo": {...} } ],
  "meta": { "total": 42, "page": 1, "limit": 20, "totalPages": 3 }
}
```

---

### `GET /api/leads/:id` — Authenticated

Get a single lead. Members: own assigned leads only.

| Code | Reason |
|---|---|
| `401` | Not authenticated |
| `404` | Not found or access denied |

---

### `PATCH /api/leads/:id` — Authenticated

Update status or assignment. Only admins can reassign.

**Request Body**: `{ "status": "CONTACTED", "assignedToId": "user-id" }`

| Code | Reason |
|---|---|
| `403` | Member trying to reassign |
| `422` | Invalid status |

---

### `DELETE /api/leads/:id` — Admin Only

Delete a lead (cascades to notes and activity). Returns `204`.

---

### `GET /api/leads/:id/notes` — Authenticated

Get all notes, newest first.

```json
[{ "id": "...", "content": "...", "createdAt": "...", "author": { "name": "..." } }]
```

---

### `POST /api/leads/:id/notes` — Authenticated

Add a note. Automatically creates an activity entry.

**Request Body**: `{ "content": "Spoke with Alice." }`

**Response `201`** — Created note object.

---

### `GET /api/leads/:id/activity` — Authenticated

Get activity trail. Types: `CREATED`, `STATUS_CHANGED`, `ASSIGNED`, `NOTE_ADDED`

```json
[{ "type": "STATUS_CHANGED", "meta": { "from": "NEW", "to": "CONTACTED" }, "actor": {...} }]
```

---

### `GET /api/users` — Admin Only

List all team members with their roles.

---

## 🧪 Running Tests

```bash
npm test
```

- `auth.test.ts` — 401 for unauthenticated, 403 for wrong role, member lead scoping
- `leads.test.ts` — Public form create, validation, status update, note creation

---

## 🚀 Deployment to Vercel

1. Push to GitHub
2. Import repo on [vercel.com](https://vercel.com)
3. Set environment variables: `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`
4. Run `prisma db push && prisma db seed` against your Supabase DB

---

## 📋 Permissions Matrix

| Action | Admin | Member |
|---|---|---|
| View all leads | YES | Own assigned only |
| Update lead status | YES | Own assigned only |
| Assign leads | YES | NO |
| Delete leads | YES | NO |
| Add notes | YES | Own assigned only |
| List users | YES | NO |
