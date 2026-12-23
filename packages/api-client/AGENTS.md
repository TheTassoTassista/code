# @modrinth/api-client

Platform-agnostic API client for Modrinth's services. Works in Tauri (desktop app) and plain Node/browser environments (Storybook).

## Architecture

```
Request Flow:
  Module Method → client.request() → Feature Chain (middleware) → Platform executeRequest()
```

### Key Directories

- **`src/core/`** — base classes (`AbstractModrinthClient`, `AbstractModule`, `AbstractFeature`, etc.)
- **`src/platform/`** — platform implementations (generic, tauri, xhr-upload)
- **`src/features/`** — middleware plugins (auth, retry, circuit-breaker, etc.)
- **`src/modules/`** — API endpoint modules organized by service (`labrinth/`, `launcher-meta/`, `mclogs/`, `paste/`)
- **`src/types/`** — core type definitions (client config, request options, upload types, errors)

### Client Hierarchy

All platform clients extend `XHRUploadClient` → `AbstractModrinthClient`:

- **`GenericModrinthClient`** — uses `ofetch`
- **`TauriModrinthClient`** — uses `@tauri-apps/plugin-http`

### Module Access

Modules are lazy-loaded and accessed as a nested structure:

```ts
client.labrinth.projects_v2
client.labrinth.projects_v3
client.labrinth.versions_v3
client.labrinth.tags_v2
client.labrinth.users_v3
```

This structure is derived at runtime from the flat `MODULE_REGISTRY` in `modules/index.ts` via `buildModuleStructure()`, and the TypeScript types are inferred automatically via `InferredClientModules`.

## Critical: Always use `this.client.request()`

API modules **must** use `this.client.request()` (or `.upload`) for all HTTP calls — never `$fetch`, `fetch`, or any other HTTP library directly. The request method routes through the platform-specific implementation (Tauri HTTP plugin, `ofetch`) and the feature middleware chain (auth, retry, circuit breaker). Using `$fetch` directly bypasses the platform layer and will fail in Tauri (CORS/sandboxing).

For external APIs (non-Modrinth), pass the full base URL as the `api` field and set `skipAuth: true`:

```ts
this.client.request<MyType>('/endpoint', {
	api: 'https://external-api.com',
	version: 1,
	method: 'POST',
	body: { data },
	skipAuth: true,
})
```

## Usage

The client is provided to the component tree via DI (see `standards/frontend/DEPENDENCY_INJECTION.md`). Each app creates a platform-specific client and provides it at the root:

```ts
// apps/app-frontend/src/App.vue (Tauri)
const client = new TauriModrinthClient({ ... })
provideModrinthClient(client)
```

Components anywhere in the tree then inject it:

```ts
const { labrinth } = injectModrinthClient()

// Fetch data
const project = await labrinth.projects_v2.get(projectId)

// Use with TanStack Query
const { data } = useQuery({
	queryKey: ['project', projectId],
	queryFn: () => labrinth.projects_v2.get(projectId),
})
```

`provideModrinthClient` and `injectModrinthClient` are exported from `@modrinth/ui` (defined in `packages/ui/src/providers/api-client.ts`). The provider is typed as `AbstractModrinthClient`, so shared components in `packages/ui` work with any platform client.

## Types

Types must match 1:1 with how they are returned from the backend API they are fetching from. Do not reshape, rename, or omit fields — the types should be a direct representation of the API response.

Types are organized in namespaces that mirror the backend services:

```ts
import type { Labrinth } from '@modrinth/api-client'

const project: Labrinth.Projects.v3.Project = ...
```

Each API has a `types.ts` in its module directory (`modules/labrinth/types.ts`, etc.) using nested namespaces: `Namespace.Domain.Version.Type`.

## Features (Middleware)

Features wrap requests in a chain. Each feature can modify the request, retry, or short-circuit:

- **`AuthFeature`** — injects `Authorization: Bearer <token>`, supports async token providers
- **`RetryFeature`** — exponential/linear/constant backoff, retries on 408/429/5xx and network errors
- **`CircuitBreakerFeature`** — opens after N consecutive failures per endpoint, resets after timeout

## XHR Upload

File uploads use `XMLHttpRequest` for progress tracking (not available via `fetch`). The `upload()` method returns an `UploadHandle<T>`:

```ts
interface UploadHandle<T> {
	promise: Promise<T>
	onProgress(callback: (progress: UploadProgress) => void): UploadHandle<T> // chainable
	cancel(): void
}
```

Supports two modes:

- **Single file** — `{ file: File | Blob }` sends with `Content-Type: application/octet-stream`
- **FormData** — `{ formData: FormData }` for multipart uploads (browser/platform sets boundary)

Uploads go through the feature chain (auth, retry, etc.). Features detect uploads via `context.metadata.isUpload`.

## Adding a New API Module

See the `api-module` skill (`.agents/skills/api-module/SKILL.md`) for step-by-step instructions.
