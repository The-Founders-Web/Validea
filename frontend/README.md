# Validea

Validea is a React interface for the backend's account and idea APIs. It supports account creation and sign-in, profile loading, browsing and searching ideas, creating, viewing, editing, and deleting your own ideas, and per-user upvotes and downvotes.

## Run locally

Start the backend on port `3000`, then run the frontend:

```sh
npm install
npm run dev
```

By default, the frontend sends API requests to `http://localhost:3000/api`. To use another API base URL, set `VITE_API_URL` in a frontend `.env` file. The value should include the API prefix, for example:

```sh
VITE_API_URL=http://localhost:3000/api
```
