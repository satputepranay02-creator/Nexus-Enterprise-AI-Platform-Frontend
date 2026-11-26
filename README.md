# Nexus Enterprise AI Workspace

A React, TypeScript and Vite frontend for the adjacent Nexus FastAPI application. It includes a working in-memory demo and a separate enterprise integration.

## Source layout

The layout follows section 6 of the frontend project plan.

- `src/app/` composes providers (`providers.tsx`), routes (`router.tsx`), `layouts/`, and the live and demo workspaces.
- `src/features/<name>/` holds each feature's `api/`, `components/`, `hooks/` and `pages/`. For example, the composer is `chat/components/ChatComposer.tsx` and the send request is `chat/api/chat.api.ts`. Features share code with each other only through their `index.ts`.
- `src/shared/` contains the HTTP client and errors, generated API types (`api/generated/`), auth (`AuthProvider`, `RequireAuth`, `permissions`), shared types and reusable UI.
- `src/styles/globals.css` holds the Tailwind CSS theme. Components are styled with Tailwind classes.

## Beginner guide

New to the code? Read this first.

**What you should know:** JavaScript, React basics (components, props, `useState`, `useEffect`), and a little TypeScript (types like `string[]` and `Record<string, number>`).

**Libraries used, in one line each:**

- **React Router** picks which page to show for each URL (`src/app/router.tsx`).
- **React Query** (`@tanstack/react-query`) fetches data from the backend and remembers it. See the comment in `src/app/providers.tsx` for the few functions the app uses.
- **Tailwind CSS** styles elements with class names like `flex gap-2`. Long class lists are kept in constants at the top of each file.
- **Zod** checks that data from the backend has the shape the app expects (the `z.object(...)` code in `api/` files).
- **Firebase Auth** handles real sign-in. Demo mode skips it.
- **lucide-react** provides the icons.

**How a page gets its data:**

1. A page calls `useWorkspace()` to get `api` (the signed-in user's Workspace).
2. It calls `useQuery` with a function like `api.documents()`.
3. In demo mode `api` is `src/app/demoWorkspace.ts` (fake data in memory). In live mode it is `src/app/liveWorkspace.ts`, which calls the backend through `src/shared/api/client.ts`.

Pages never call `fetch` directly, so the same page works in both modes.

**Suggested reading order:**

1. `src/main.tsx` -> `src/app/App.tsx` -> `src/app/providers.tsx` -> `src/app/router.tsx`
2. `src/shared/types/workspace.ts` (the data shapes and the Workspace interface)
3. A simple page: `src/features/conversations/pages/HistoryPage.tsx`
4. A page that changes data: `src/features/documents/pages/DocumentDetailsPage.tsx`
5. The chat: `src/features/chat/pages/ChatPage.tsx`, then `src/features/chat/ChatProvider.tsx`
6. Sign-in last: `src/shared/auth/AuthProvider.tsx` and `src/shared/auth/auth.ts`

Every file starts with a one-line comment saying what it does. To try things safely, run the app in demo mode (see below).

## Run locally

Use Node 24.12 or newer and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The workspace uses live mode by default. For the in-memory sample, set `VITE_WORKSPACE_MODE=demo` in `.env.local` and restart Vite.

## Live configuration

Copy `.env.example` to `.env.local`. Set `BACKEND_ORIGIN` to the deployed FastAPI HTTPS origin, for example `https://your-backend.example.com`. Use the origin without a path or trailing slash. For local FastAPI, the default is `http://127.0.0.1:8000`. Set `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN` and `VITE_IDENTITY_PROVIDER` for the same backend project. Restart Vite after editing the file.

With Vite running, open `/api/health` on the frontend origin. Both the development server and Vite preview forward it to FastAPI's public `/health` endpoint, which returns `{"status":"ok"}`. Sign in and send a chat message to verify the authenticated path. Requests to `/api/v1/*` retain their path, query, bearer token and idempotency headers through the proxy.

The backend production factory verifies **Firebase ID tokens** for its Google Cloud project and requires a tenant in the verified claims. Configure the corresponding Identity Platform project and an enterprise OIDC or SAML provider (or Google sign-in). Set the provider ID and optional login tenant. Register the frontend origin as an authorized domain and the provider handler as the callback. The SDK manages the redirect, and the SPA resumes through `/auth/callback`. The browser passes its ID token to same-origin FastAPI requests. Sign-out, expiry and HTTP 401 clear the session and query cache. The SDK uses memory persistence. A full page reload requires sign-in again.

For hosting where third-party storage is blocked, configure the public auth domain to the app host and proxy `/__/auth/` to the project's Firebase auth host. Keep the Identity Platform client secret and all service credentials on the server. [Identity Platform OIDC setup](https://cloud.google.com/identity-platform/docs/web/oidc) Â· [Firebase redirect hosting guidance](https://firebase.google.com/docs/auth/web/redirect-best-practices)

## Verified integration surface

The snapshot comes from `enterprise_ai.api.main.create_app().openapi()`. Production composition currently wires chat and conversation lookup. The other registered routes require their services to be configured.

| Capability | Live behavior |
| --- | --- |
| Capabilities | GET `/api/v1/me` (**proposed**) sets the user's name and which pages appear. While the route is missing, only search appears, and only when `VITE_ENABLE_SEARCH=true`. |
| Chat | POST `/api/v1/chat` with one idempotency key per turn. Uses the server-issued conversation ID, final answer and citations. Responses render as plain text. |
| History | GET `/api/v1/conversations/{id}` (exists). GET `/api/v1/conversations` and DELETE `/api/v1/conversations/{id}` are **proposed**. While the list route is missing, the sidebar shows chats visited during this sign-in. |
| Direct search | GET `/api/v1/search?query=…&limit=10`. Enable `VITE_ENABLE_SEARCH=true` only in a deployment with a search service. |
| Feedback | POST `/api/v1/feedback` accepts a conversation ID, numeric rating and optional comment. Enable `VITE_ENABLE_FEEDBACK=true` when configured. Message-level feedback is available in the demo. |
| Documents | **Proposed:** GET `/documents`, GET `/documents/{id}`, multipart POST `/documents`, DELETE `/documents/{id}`, GET `/ingestion/jobs/{jobId}`. The deployed POST `/documents` still takes JSON metadata with an object key, so live upload needs the backend change. |
| Approvals | **Proposed:** GET `/approvals` and GET `/approvals/{id}`. The decision call uses the existing POST `/approvals/{id}/decision` contract (boolean, operation, argument fingerprint). |

Proposed routes use the request and response shapes in `src/features/*/api/*.api.ts`. Confirm them with the backend team before enabling the matching capabilities.

The frontend blocks duplicate sends and never automatically retries a mutation. The backend records idempotent results after completion. A cancelled live request or ambiguous failure retains the draft and requires the user to review delivery before composing a fresh turn. Navigation and sanitized operation timings emit local `nexus:metric` events containing operation, HTTP status and duration. Integrate an approved monitoring collector to export them.

## Verify

```sh
npm run api:check
npm run typecheck
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

On Windows, an installed Edge can be used by setting `$env:PLAYWRIGHT_CHANNEL='msedge'`. Browser tests cover chat and citations, feedback, history, upload and ingestion, search, deletion, approval, sign-out, mobile navigation and axe checks. CI installs the lockfile, runs these checks and a production dependency audit, then saves the bundle.

With the matching Python backend installed, run the real FastAPI contract and access-control smoke test. It uses an in-process app with fixture identities, an in-memory repository, and a deterministic agent. No cloud services are contacted.

```powershell
$backend = '..\Nexus Enterprise AI Platform'
$env:PYTHONPATH = (Resolve-Path "$backend\src").Path
& "$backend\.venv\Scripts\python.exe" -B scripts/verify_backend.py
```

To update the API contract, export a trusted backend's OpenAPI document to `contracts/fastapi.openapi.json`, review changes, and run `npm run api:generate`. Run `node scripts/contract.mjs --check path/to/openapi.json` to compare operation contracts and schemas against another deployment's schema.

## Cloud Run release

The manual **Build Cloud Run candidate** GitHub Actions workflow reads environment-specific Firebase, Artifact Registry, service location, workload identity and OpenAPI settings. It verifies the frontend and publishes a tagged candidate. Configure the variables referenced in `.github/workflows/release.yaml` before invoking it.

Build once per environment using its public Firebase settings and live mode. The Dockerfile packages the resulting `dist/` in an unprivileged Nginx container. Set the container environment variable `BACKEND_ORIGIN` to the FastAPI HTTPS origin to proxy API requests from the frontend. The manual release workflow accepts the same setting as a GitHub environment variable. The upstream must accept the forwarded Firebase ID token. If your backend requires a separate Cloud Run IAM invoker token, use an authenticated ingress that supplies it. Existing load balancers can continue routing `/api/v1/*` directly to FastAPI. With frontend proxy routing, `/api/health` checks FastAPI and `/healthz` checks Nginx. Set the container environment variable `FIREBASE_AUTH_HOST` to the project's Firebase hosting domain, such as `your-project.firebaseapp.com`. The container serves on port 8080. Only application routes receive the SPA fallback. API errors remain API responses.

```sh
npm ci
npm run build
docker build -t "$IMAGE" .
docker push "$IMAGE"
gcloud run deploy "$SERVICE" --image "$IMAGE" --region "$REGION" --update-env-vars "FIREBASE_AUTH_HOST=$FIREBASE_AUTH_HOST,BACKEND_ORIGIN=$BACKEND_ORIGIN" --no-traffic --tag candidate
```

Use a versioned Artifact Registry image and existing ingress and access settings. Validate the candidate with the authorized staging hostname, identity provider, and API routing. Check `/healthz`, protected deep links, SSO, a completed chat, source display, and the organization's tenant-denial tests. Record the current revision and shift traffic to the verified revision. To roll back, restore the previous revision's traffic allocation and invalidate any CDN-cached entry document. Hashed assets support long-lived caching. A working cloud deployment requires the organization's project, registry, ingress, service identity, DNS and release approval.
