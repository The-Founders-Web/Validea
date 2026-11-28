# Validea

Validea is a collaborative idea board for capturing, exploring, and improving ideas. Members can create an account, browse and search the board, open and edit their own ideas, and vote on ideas with upvotes or downvotes.

## Features

- Account signup and sign-in with bearer-token authentication.
- A searchable board of ideas, plus a filter for your own posts.
- Create, view, edit, and delete ideas. The API only lets the author edit or delete their own ideas.
- Per-user upvotes and downvotes. A member can switch their vote or click the same vote again to remove it.
- Responsive React interface with inline loading and error feedback.

## Tech stack

- **Frontend:** React, Vite
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Authentication:** JWT bearer tokens; passwords are stored as scrypt hashes

## Project layout

```text
backend/
  authenticate.js        Signup, login, JWT creation, and auth middleware
  controllers/            User and idea API handlers
  models/                 Mongoose user and idea schemas
  routes/                 Auth and idea API routes
  tests/                  Backend tests
  utils/                  Password and vote helpers
frontend/
  src/App.jsx             React application and API integration
  src/App.css             Application styling
```

## Run locally

### 1. Configure and start the backend

Copy the backend environment template and replace the JWT placeholder with a private random secret:

```sh
cp backend/.env.example backend/.env
```

Set `MONGO_URI` to your MongoDB connection string and keep `JWT_SECRET` private. The example uses a local MongoDB instance.

The backend uses the `validea` database and listens on port `3000`.

```sh
cd backend
npm install
node index.js
```

### 2. Start the frontend

In another terminal:

```sh
cd frontend
npm install
npm run dev
```

The checked-in `frontend/.env` points to `http://localhost:3000/api`. For hosting, set `VITE_API_URL` to your backend's public URL (including `/api`) in the hosting provider's build environment. Vite embeds this value at build time; `VITE_` variables are public and must not contain secrets.

```dotenv
VITE_API_URL=http://localhost:3000/api
```

## API overview

All API routes are prefixed with `/api`. Authenticated requests use:

```http
Authorization: Bearer <token>
```

| Method | Route | Authentication | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/signup` | No | Create an account with name, email, password, age, location, and gender |
| `POST` | `/auth/login` | No | Sign in and receive a JWT |
| `GET` | `/auth/user` | Yes | Get the current member's profile |
| `POST` | `/ideas/create` | Yes | Create an idea as the authenticated member |
| `GET` | `/ideas/all` | Yes | List ideas and the current member's vote on each |
| `GET` | `/ideas/:id` | Yes | Get one idea and the current member's vote |
| `PUT` | `/ideas/:id` | Yes, owner only | Update an idea |
| `DELETE` | `/ideas/:id` | Yes, owner only | Delete an idea |
| `POST` | `/ideas/:id/vote` | Yes | Upvote or downvote an idea |
| `GET` | `/health` | No | Check backend health |

To vote, send `{"vote":"up"}` or `{"vote":"down"}` to `/ideas/:id/vote`. Repeating the same vote removes it; sending the opposite vote switches it.

## Checks

Run the backend tests:

```sh
cd backend
npm test
```

Run frontend lint and production build:

```sh
cd frontend
npm run lint
npm run build
```

See [frontend/README.md](./frontend/README.md) for frontend-specific setup notes.
