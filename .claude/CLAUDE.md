# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A full-stack **Invoice Tracker** web app: staff upload invoice photos/PDFs, Claude
reads them into structured fields, and a manager/supervisor tracks payment status.
Replaces a manual Google Sheet + an older one-way n8n OCR flow (the legacy export
[n_8_n_telegram_invoice_ocr_workflow.json](n_8_n_telegram_invoice_ocr_workflow.json)
is kept for reference only and is not used by the app).

Full setup instructions are in [SETUP.md](SETUP.md). The original design/build plan
is at `~/.claude/plans/i-want-you-to-rippling-blum.md`.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**, **Tailwind v4** (CSS `@theme` tokens).
- **Supabase**: Postgres (`@supabase/supabase-js`), Auth + SSR (`@supabase/ssr`), Storage (private `invoices` bucket).
- **Anthropic SDK** (`@anthropic-ai/sdk`) for extraction — model in `src/lib/constants.ts` (`EXTRACTION_MODEL`, default `claude-opus-4-8`), using structured outputs (`output_config.format`).
- **Framelink Figma MCP** (`.mcp.json`) — build-time only, to import the design system into the theme.

> **Next.js 16 specifics that bit us** (heed the scaffold's AGENTS.md): `cookies()`/`headers()`/`params`/`searchParams` are **async** (await them). Mutations use Server Actions; refresh with `revalidatePath`/`refresh` from `next/cache`. The request hook is **`src/proxy.ts`** (the old `middleware.ts` convention is deprecated → renamed to `proxy`). Cache Components is **off** (default model), so no `use cache`/Suspense-everywhere is required.

## Commands

```bash
npm run dev      # local dev at http://localhost:3000 (needs .env.local — see SETUP.md)
npm run build    # production build (runs tsc)
npm start        # serve the production build
npx eslint .     # lint
npx tsc --noEmit # typecheck only
```

The app needs `.env.local` (Supabase URL/anon key, `ANTHROPIC_API_KEY`) to run.
The DB schema in [supabase/schema.sql](supabase/schema.sql) must be applied in the
Supabase SQL editor first.

## Architecture / where things live

- `src/proxy.ts` → refreshes the Supabase session and redirects unauthenticated users to `/login` (logic in `src/lib/supabase/middleware.ts`).
- `src/lib/supabase/{server,client}.ts` → SSR server client (async cookies) and browser client.
- `src/lib/auth.ts` → `getAuthedUser` / `requireUser` / `assertManager` (role checks).
- `src/lib/extraction.ts` → sends image/PDF to Claude, returns `ExtractedInvoice` (JSON-schema structured output). Anthropic client is lazy-initialized (don't construct at module top level — it breaks the build without a key).
- `src/lib/invoices.ts` → read queries + `getSignedFileUrl` (short-lived Storage signed URLs). `getInvoices` takes `archived` (active vs archived) plus date-range / status / search filters. `src/lib/vendors.ts` → `getVendors`.
- `src/app/(app)/invoices/actions.ts` → **all mutations** as Server Actions: `extractAction`, `createInvoiceAction`, `updateInvoiceAction`, `updatePaymentAction` (manager), `archiveInvoiceAction`/`restoreInvoiceAction` (manager, soft delete via `invoices.archived_at`), `deleteInvoiceAction` (manager, permanent), `createVendorAction`/`deleteVendorAction` (manager).
- `src/app/(app)/invoices/{page,[id],upload,new}` → list, detail, upload+review, manual add. `src/app/(app)/{vendors,reports,archive}` → **manager-only** pages (each guards with `profile.role` + `redirect`). The `(app)` layout enforces auth + renders the nav (manager-only links shown by role).
- `src/components/` → forms (`create-invoice-form`, `edit-invoice-form`, `upload-invoice`, `payment-panel`, `add-vendor-form`), `file-viewer`, `confirm-dialog` (modal submitting a server action), `date-range-filter` (calendar), `print-button` (PDF via `window.print`), `nav`, and `ui/` primitives (incl. `vendor-select`, `payment-method-select`, `status-badge`).

## Roles & security model

Two roles in `profiles.role`: `staff` and `manager`. RLS lets any authed user read
all invoices and create/update invoice data; **delete is manager-only at the DB
level**. Manager-only payment edits + delete are *additionally* enforced in the
server actions (`assertManager`) — keep both layers when changing this. Files are
in a private bucket and only ever served via signed URLs.

`vendors` is a manager-managed table (RLS: all read, manager write); staff must
pick a vendor from it (strict). "Delete" is a **soft archive** (`invoices.archived_at`
set; list queries exclude archived); permanent delete + restore live on the
manager-only Archive page. Reports/analytics and PDF export are manager-only too.

## Conventions

- Use the existing `ui/` primitives and theme tokens (CSS variables in `src/app/globals.css`) — these are the swap point for the Figma design system; don't hardcode colors. The design system (palette, type, spacing, components) is documented in [design.md](design.md), sourced from the Chitrarupa Figma file.
- New mutations go through Server Actions in the `actions.ts` file with an auth check as the first line.
- Money is `numeric` in INR; format with `formatCurrency` / dates with `formatDate` from `src/lib/utils.ts`.
