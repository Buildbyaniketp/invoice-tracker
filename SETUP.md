# Invoice Tracker — Setup

A web app to upload invoice photos/PDFs, auto-read them with Claude, and track
payment status. Built with Next.js 16, Supabase (database + auth + file storage),
and the Anthropic API.

There are 4 things to set up: **Supabase**, **environment variables**, the
**Figma design system (optional, via MCP)**, and **running/deploying**.

---

## 1. Supabase (database, auth, file storage)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste the entire contents of
   [`supabase/schema.sql`](supabase/schema.sql), and **Run**. This creates the
   `invoices` and `profiles` tables, enums, row-level security, the auto-profile
   trigger, and the private `invoices` storage bucket.
3. Get your API keys from **Project Settings → API**:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` `public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Create users and set roles

This app has two roles: **staff** (upload/edit invoice data) and **manager /
supervisor** (also sets payment status, paid date, and can delete).

- Create users in **Authentication → Users → Add user** (tick "Auto Confirm" so
  they can sign in immediately). A `profiles` row is created automatically for
  each new user, defaulting to `staff`.
- To make someone a supervisor, run this in the SQL editor:
  ```sql
  update public.profiles set role = 'manager'
  where id = (select id from auth.users where email = 'supervisor@example.com');
  ```

---

## 2. Environment variables

Copy `.env.example` to `.env.local` and fill in real values:

```bash
cp .env.example .env.local
```

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
ANTHROPIC_API_KEY=sk-ant-...          # from console.anthropic.com
FIGMA_API_KEY=figd_...                # optional, for the design-system import
```

`.env.local` is gitignored — never commit it.

---

## 3. Figma design system (optional, via MCP)

The UI currently uses neutral placeholder design tokens (see
`src/app/globals.css`). To make it match your Figma design system, connect the
**Framelink Figma MCP** so Claude Code can read your colors, typography, and
components.

1. Create a **read-only Figma personal access token**
   (Figma → Settings → Security → Personal access tokens) and put it in
   `.env.local` as `FIGMA_API_KEY`.
2. The MCP server is already configured in [`.mcp.json`](.mcp.json). Restart
   Claude Code in this folder and approve the `figma` MCP server when prompted.
3. Share the **link to your design-system Figma file** and ask Claude Code to
   pull the tokens into `src/app/globals.css` and restyle the components.

Until then the app runs fine with the placeholder theme.

---

## 4. Run locally

```bash
npm install      # already done if you're reading this
npm run dev      # http://localhost:3000
```

Sign in with a user you created in step 1. You'll land on the invoices list.

### Production build / deploy

```bash
npm run build && npm start
```

Recommended hosting: **Vercel** (push the repo, import it, set the same
environment variables in the Vercel project settings). Supabase stays as your
database/auth/storage backend.

---

## How it works (quick tour)

- **Upload** (`/invoices/upload`): pick or photograph an invoice → it's stored in
  Supabase Storage and sent to Claude (`claude-opus-4-8`) which returns the
  fields → you review/correct them → save.
- **Add manually** (`/invoices/new`): create an entry without a file.
- **Invoices list** (`/invoices`): search, filter by status, see totals.
- **Invoice detail** (`/invoices/[id]`): the original file is shown next to the
  payment panel. Supervisors set status / amount paid / paid date here and can
  delete; staff can edit the invoice data fields.

### Switching the extraction model

`src/lib/constants.ts` → `EXTRACTION_MODEL`. Default `claude-opus-4-8` (best on
handwriting). Change to `claude-sonnet-4-6` for lower cost at volume.

### Importing your existing spreadsheet (optional)

Your historical rows can be bulk-inserted into `public.invoices` via the
Supabase SQL editor or Table editor import. Map the sheet columns to the table
columns of the same name.
