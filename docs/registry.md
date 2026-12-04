# ILC Registry

The Registry provides UI and REST API to publish, update, and retrieve micro frontends, templates, and routes configuration.

The Registry is available at the `4001` port by default (use http://127.0.0.1:4001 for a locally launched ILC).

## Authentication and authorization

Currently, Registry supports authentication only. All authenticated entities will receive a full set of permissions.

The following authentication providers are supported:

-   **OpenID Connect**. Turned **off** by default.
-   **Locally configured login/password**. Default credentials: `root` / `pwd`.
-   **Locally configured Bearer token** for API machine-to-machine access. Default credentials: `Bearer cm9vdF9hcGlfdG9rZW4=:dG9rZW5fc2VjcmV0` or `Bearer root_api_token:token_secret` after base64 decoding.

You can change default credentials via Registry UI, in the `Auth entities` page, or via API.

### Session lifetime

A user logged in to the Registry UI stays logged in for 7 days after their last request. To change it, set the `AUTH_SESSION_MAX_AGE` environment variable of the Registry to a number of seconds. With `AUTH_SESSION_MAX_AGE=0` the session ends when the browser is closed, or a day after login.

The role of a user is read at login, so a changed role or a removed auth entity takes effect when the session ends.

### OpenID Configuration

To configure OpenID:

1. Open Registry UI.
1. Go to the Settings page.
1. Find keys that start with `auth.openid.*`.

Sample configuration (values are JSON-encoded):

| key                            | value                                    |
| ------------------------------ | ---------------------------------------- |
| **`baseUrl`**                  | `"https://ilc-registry.example.com/"`    |
| **`auth.openid.enabled`**      | `true`                                   |
| **`auth.openid.discoveryUrl`** | `"https://adfs.example.com/adfs/"`       |
| **`auth.openid.clientId`**     | `"ba34c345-e543-6554-b0be-3e1097ddd32d"` |
| **`auth.openid.clientSecret`** | `"XXXXXX"`                               |

!!! warning ""
OpenID Connect returnURL should be specified at provider in the following format: `{baseUrl}/auth/openid/return`

## User Interface

![UI demo](./assets/registry_ui.gif)

## API

Currently there is no documentation for API endpoints. As an alternative, you can use Network tab in your browser's developer tools
to see how UI communicates with API. You can also explore code starting from the `/registry/server/app.ts` file.

## Updating JS/CSS URLs during micro frontends deployment

It is a common practice to store JS/CSS files of the micro frontend apps at CDN using unique URLs. For example,
`https://site.com/layoutfragments-ui/app.80de7d4e36eae32662d2.js`.

By following this this approach, you need to update
links to the JS/CSS bundles in the Registry after each deployment.

To do this, there are the following options (at least):

-   Manually via UI (_not recommended_)
-   Using Registry API (see [API](#api) section above)
-   **Using App Assets discovery mechanism**

When registering micro frontend in the ILC Registry, it is possible to set a file for the "Assets discovery url" that will be periodically fetched
by the Registry. The idea is that this file will contain actual references to JS/CSS bundles and be updated on CDN **right after** every deployment.

!!! example "`https://site.com/layoutfragments-ui/assets-discovery.json`"
`json
    {
      "spaBundle": "https://site.com/layoutfragments-ui/app.80de7d4e36eae32662d2.js",
      "cssBundle": "./app.81340a47f3122508fd76.css", // It is possible to use relative links that will be resolved against the manifest URL
      "dependencies": {
        "react": "https://unpkg.com/react@16.13.1/umd/react.production.min.js"
      }
    }
    `

## Batch Atomic Config Update

Atomic config updates can be performed using the `PUT /api/v1/config` endpoint. Resource data will be replaced completely (except few keys, such as `adminNotes` or `l10nManifest`). If the `namespace` key is specified in app or route, all resources that are not listed in the config payload with same namespace value will be automatically removed. Below is an example of a JSON request body:

```json
{
    "apps": [
        {
            "name": "Application name",
            "assetsDiscoveryUrl": "Url to fetch assets location",
            "ssr": {
                "src": "SSR url",
                "timeout": 3000
            },
            "props": {
                "key": "value"
            },
            "ssrProps": {
                "key": "value"
            },
            "configSelector": ["sharedPropertiesKey"],
            "kind": "primary",
            "discoveryMetadata": {},
            "namespace": "Application namespace, used to as a part of unique identifier (application name and namespace). All apps, that are not listed in the config payload under this namespace will be automatically removed."
        }
    ],
    "routes": [
        {
            "route": "/route/*",
            "slots": {
                "body": {
                    "appName": "Application name",
                    "props": {
                        "key": "value"
                    }
                }
            },
            "namespace": "Route namespace, used to as a part of unique identifier (route value, domainId and namespace). All routes, that are not listed in the config payload under this namespace will be automatically removed."
        }
    ],
    "sharedLibs": [
        {
            "name": "Library name",
            "assetsDiscoveryUrl": "Url to fetch assets location"
        }
    ]
}
```

There might be cases where you want to test your configuration before deploying services or simply perform a dry run of the config update action. To do this, call the `POST /api/v1/config/validate` endpoint with the same request body as the config update. This API returns a response in the following format:

```json
{
    "valid": false,
    "details": "Error details"
}
```

Note, that this API is available only if using PostgreSQL database.

## Application properties

ILC provides a multi-level properties system. Properties can be defined at application, domain, and shared levels.

### Property levels

| Level             | Scope                   | Configuration Location        |
| ----------------- | ----------------------- | ----------------------------- |
| Application props | Specific application    | Apps → Props                  |
| Domain props      | Apps on specific domain | Router Domains → Domain Props |
| Shared props      | Multiple apps           | Shared Props                  |

### Property types

**`props`** - Properties that will be passed to application.

**`ssrProps`** - Properties that will be added to main props at SSR request, allow to override certain values. Never sent to the browser.

### Merging behavior

Properties are merged using deep merge with the following priority:

1. Application props (highest priority)
2. Domain props
3. Shared props (lowest priority)

**Example:**

```javascript
// Shared props
{ "apiUrl": "https://api.shared.com", "timeout": 3000 }

// Domain props
{ "apiUrl": "https://api.domain.com" }

// App props
{ "timeout": 5000 }

// Merged result
{ "apiUrl": "https://api.domain.com", "timeout": 5000 }
```

### Shared properties

Applications reference shared properties via the `configSelector` field.

**Example application configuration:**

```json
{
    "name": "myApp",
    "configSelector": ["commonConfig"],
    "props": {
        "appSpecific": true
    }
}
```

### Domain properties

See [Multi-domains documentation](multi-domains.md#domain-specific-properties) for information about configuring domain-specific properties.

## Settings reference

ILC behavior can be tuned via the Settings page in Registry UI (`/settings`) or through the `PUT /api/v1/settings/:key` API.

### `fragmentProxyHeaders`

| Key                    | Type       | Default | Scope |
| ---------------------- | ---------- | ------- | ----- |
| `fragmentProxyHeaders` | `string[]` | `null`  | `ilc` |

A list of HTTP header names that ILC will forward from the incoming end-user request to **fragment SSR requests**. When ILC renders a micro-frontend server-side, the listed headers are copied from the browser request into the outgoing HTTP call to the fragment's SSR endpoint.

Headers are matched case-insensitively. Headers present in the list but absent from the incoming request are silently skipped.

**`null` (default)** — no extra headers are forwarded beyond the built-in set (see below).

**Built-in headers always forwarded to fragments** (regardless of `fragmentProxyHeaders`):

-   `authorization`, `accept-language`, `referer`, `user-agent`, `cookie`
-   `x-request-uri`, `x-request-host`, `x-request-intl`
-   Any header whose name starts with `x-forwarded-`

### `templateProxyHeaders`

| Key                    | Type       | Default | Scope |
| ---------------------- | ---------- | ------- | ----- |
| `templateProxyHeaders` | `string[]` | `null`  | `ilc` |

A list of HTTP header names that ILC will forward from the incoming end-user request to **template `<include>` fetches**. When the registry renders a template containing `<include src="…" />` tags, the listed headers are copied from the ILC→Registry request into the outgoing HTTP calls to each include source.

Headers are matched case-insensitively. Headers present in the list but absent from the incoming request are silently skipped.

**`null` (default)** — no extra headers are forwarded to include sources.

**Example — forward tracing and routing headers to both targets:**

```json
["x-forwarded-for", "x-real-ip", "x-request-id"]
```

**Caching note:** template rendering results (including fetched `<include>` content) are cached by ILC keyed on the template name, domain, and the forwarded header values. Forwarded headers are therefore expected to be **static per deployment context** (e.g. set by a reverse proxy, not by individual users). Using headers with many unique values (e.g. per-user auth tokens) will create a large number of cache entries and trigger LRU eviction — a warning is logged when this occurs.
