# Validea

Validea is a React interface for the backend's account and idea APIs. It supports account creation and sign-in, profile loading, browsing and searching ideas, creating, viewing, editing, and deleting your own ideas, and per-user upvotes and downvotes.

## Run locally

Start the backend on port `3000`, then run the frontend:

```sh
npm install
npm run dev
```

The checked-in `frontend/.env` sets `VITE_API_URL=http://localhost:3000/api` for local development. The frontend reads the API base URL exclusively from this setting. For hosting, set `VITE_API_URL` to your backend's public URL, including `/api`, in your hosting provider's build environment. Vite embeds this value at build time; `VITE_` variables are public and must not contain secrets.
