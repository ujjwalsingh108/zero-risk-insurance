# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## RBAC/ABAC Integration (JWT + Permission Guards)

This app includes a production-oriented authorization layer for a backend with JWT auth, role permissions, and user overrides.

### API Base and Auth Header

- Base URL: `https://api.insurewise.sbs/api/v1` from `.env`
- Supported env keys: `VITE_API_BASE_URL` (preferred) and `REACT_APP_API_URL` (fallback)
- Auth header: `Authorization: Bearer <accessToken>`

### Implemented Modules

- `src/api/client.ts`: Typed request core, shared `ApiError`, and automatic token refresh flow.
- `src/api/auth.ts`: Auth APIs (`login`, `register`, `refresh`, `logout`, `fetchMe`).
- `src/api/permissions.ts`: Permission catalog/role/user/effective endpoints.
- `src/auth/AuthContext.tsx`: Centralized auth store with:
  - `accessToken`
  - `refreshToken`
  - `user`
  - `isAuthenticated`
  - helpers: `can`, `canManage`, `hasAny`
- `src/auth/permissions.ts`: Permission normalization and lookup maps:
  - exact key map: `RESOURCE:ACTION`
  - manage wildcard map: `RESOURCE:MANAGE`
- `src/auth/ProtectedRoute.tsx`: Route-level guards.
- `src/auth/ProtectedAction.tsx`: UI action guards (hide/disable with tooltip).

### Refresh-on-401 Behavior

1. Any authenticated request that returns `401` triggers one refresh attempt (`POST /auth/refresh`).
2. If refresh succeeds, the original request is retried once with the new access token.
3. If refresh fails, local auth session is cleared and caller receives an auth error.

### Effective Permission Strategy (Strict RBAC)

At login/app bootstrap, the UI requests `GET /permissions/me/effective`.


- Effective permissions are treated as the single frontend source of truth.
- No hardcoded role-default fallback is used in the UI.
- If the endpoint is unavailable or returns `403`/`404`, the client keeps an empty permission lookup and route/action guards remain blocked.

If ADMIN access is blocked in a fresh environment, recover via backend bootstrap:

1. Set `RBAC_BOOTSTRAP_KEY` in backend env.
2. Login as ADMIN.
3. Call `POST /permissions/bootstrap` with `x-rbac-bootstrap-key`.

### Route and Action Guarding

- Routes are guarded with `ProtectedRoute`:
  - `/users` requires `USERS:READ`
  - `/policies` and `/policies/:id` require `POLICIES:READ`
  - `/crm` requires `CLIENTS:READ`
  - `/rbac` requires `PERMISSIONS:READ`
- Unauthorized routes redirect to `/forbidden` (dedicated 403 page).
- Buttons and destructive operations in Users/Policies/Admin Permissions are guarded with `ProtectedAction`.

### Admin Permissions Page

`/rbac` now provides a full permissions console:

- Permission catalog list (`GET /permissions`)
- Role permissions with role filter (`GET /permissions/roles?role=...`)
- Role grant/revoke (`POST /permissions/roles/grant`, `DELETE /permissions/roles/revoke`)
- User override list (`GET /permissions/users/:userId`)
- User override grant/revoke (`POST /permissions/users/grant`, `DELETE /permissions/users/revoke`)
- Effective permissions viewer (`GET /permissions/users/:userId/effective`)

### Important Note

Frontend guards improve UX and reduce invalid actions, but they do not replace backend authorization checks.
