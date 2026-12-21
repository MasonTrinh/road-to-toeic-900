# How to run the app on your machine

Use this on a new machine or a new git worktree.

1. Node.js 22+ and npm. At the repo root: `npm ci` (every worktree needs its own).
2. `npm test` checks the code. It needs no credentials, network or private content.
3. Copy `.env.example` to `.env.local` at the repo root. Fill the six `NEXT_PUBLIC_FIREBASE_*` values from the Firebase
   web app config, `NEXT_PUBLIC_API_URL=http://localhost:8080`, and the server variables. Every variable:
   [infrastructure](../infrastructure.md#environment-variables).
4. In Firebase Authentication enable Anonymous and Google sign-in, and check the authorized domains.
5. `npm run dev` (web on 3000, API on 8080). `npm run dev:web` or `npm run dev:api` starts one.

Without the API the UI opens with empty lists and local progress only. To edit lesson content, restore the private
`content/` directory from a backup ([publishing](publishing.md)); git holds only the app and tooling.

`npm run build` compiles the web app; `npm start -w web` serves that build. The component catalogue is at `/kit`
(not in production). Browser extension: [extension/README.md](../../extension/README.md).
