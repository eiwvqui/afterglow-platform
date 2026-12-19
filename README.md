# Afterglow Platform

A Next.js foundation for Afterglow, a multi-tenant staff-management platform for online communities.

## Current state

This repository is a **starter foundation**, not a production-ready SaaS yet. It includes:
- Public landing page and pricing presentation.
- Responsive dashboard preview with sample data.
- Discord-only sign-in product direction (OAuth setup is not yet wired to the UI).
- Supabase browser/server client helpers.
- Initial multi-tenant database schema and baseline row-level security.
- Free/Premium plan limits as shared constants.
- Workspace subdomain architecture notes.

The dashboard intentionally shows sample data until authentication, workspace creation, and database-backed screens are implemented. Do not invite real customers or store sensitive staff records in this starter.

## Stack

- Next.js 15 / React 19 / TypeScript
- Supabase Auth + Postgres
- Cloudflare Pages/Workers-compatible deployment path (verify the current Next.js adapter requirements before production deployment)

## Run locally

1. Install Node.js 20.9+.
2. Copy `.env.example` to `.env.local`.
3. Create a Supabase project and fill in its URL and anon key.
4. Install dependencies: `npm install`.
5. Start development: `npm run dev`.
6. Visit `http://localhost:3000`.

## Supabase setup

1. In the Supabase SQL editor, run migrations in order:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_tenant_rls.sql`
2. Configure Discord as an OAuth provider in Supabase Auth.
3. Create a Discord application in the Discord Developer Portal.
4. Add the Discord client ID and secret to Supabase's provider settings.
5. Add the Supabase callback URL shown in Authentication → URL Configuration / Providers to the Discord application's OAuth2 redirect URLs.
6. Set the site URL and allowed redirect URLs for local and production environments.

**Important:** Discord OAuth must be configured through Supabase Auth. Never expose the Discord client secret or a Supabase service-role key in browser code. The sign-in button remains intentionally disabled until the OAuth callback route and onboarding flow are implemented.

## Product rules

### Free
- 1 workspace
- Up to 300 staff members
- Basic logbooks
- Staff directory
- Inactivity notices
- Departments
- Up to 2 Roblox integrations
- Up to 2 Discord integrations
- Department-scoped permissions

### Premium
- Unlimited workspaces
- Unlimited staff
- Custom branding
- Custom workspace subdomain, e.g. `sonder.afterglowhub.net/dashboard`
- Advanced permissions scoped to specific roles and actions
- Applications
- Activity tracking
- Unlimited Roblox and Discord integrations

The plan constants are not a substitute for server-side enforcement. Enforce every limit in trusted server actions/database functions and verify subscription status server-side before granting Premium features.

## Custom subdomains

For `workspace.afterglowhub.net`:
1. Configure wildcard DNS for `*.afterglowhub.net` to the production hosting target.
2. Configure wildcard/custom-domain support and TLS with the hosting provider.
3. Resolve the request hostname server-side against a verified `workspaces.slug` / domain mapping.
4. Confirm the workspace is Premium and its subdomain is enabled.
5. Reject unknown or unverified hostnames. Never choose a tenant from an arbitrary client-supplied header.
6. Route the tenant dashboard to `/dashboard` while keeping the root domain for marketing and account management.

Wildcard DNS alone does not complete custom-domain routing or certificate provisioning. Confirm your Cloudflare Pages/Workers deployment approach supports the wildcard hostname before enabling this feature.

## Security work required before launch

- Implement Discord OAuth callback, session refresh, logout, and account onboarding.
- Implement secure workspace creation with collision-safe 10-digit workspace IDs.
- Add database functions that enforce Free limits atomically (300 staff, 1 workspace, 2 integrations per provider).
- Add server-side Premium entitlement verification and billing webhooks.
- Replace the broad starter owner/member policies with role- and department-aware policies for every operation.
- Ensure staff directory and logbook access respects each user's department/role permissions.
- Store third-party OAuth tokens encrypted in a server-side secret store; do not store raw tokens in `integrations`.
- Add audit trails, rate limiting, validation, CSRF-safe OAuth state handling, backups, deletion/export flows, and privacy/terms pages.
- Test cross-tenant access and privilege escalation before launch.

## Suggested next milestones

1. Discord OAuth and account onboarding.
2. Workspace creation, switching, and invitations.
3. Staff directory and departments backed by Supabase.
4. Logbooks and inactivity notices.
5. Department permissions (Free).
6. Role/action permission builder (Premium).
7. Applications and activity tracking (Premium).
8. Roblox/Discord integrations and subdomain routing.
9. Billing, production security review, and deployment.
