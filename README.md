# Product Manager

A full-stack CRUD application for managing a product catalogue.

| Layer         | Technology                                                          |
| ------------- | ------------------------------------------------------------------- |
| Backend       | Ruby on Rails 8.1 (API-only mode), SQLite                            |
| Frontend      | React 19 + Vite, Bootstrap 5                                         |
| State         | React `useReducer` (no Redux needed)                                 |
| Error handling| Centralized in Rails (`ErrorHandler` concern), one JSON error format |
| API docs      | Swagger / OpenAPI 3 via **rswag**, served at `/api-docs`             |
| CI            | Jenkins declarative pipeline (`Jenkinsfile`)                         |
| Tests         | RSpec + FactoryBot (backend), Vitest (frontend)                      |

---

## Table of contents

1. [Project structure](#project-structure)
2. [Prerequisites](#prerequisites)
3. [Getting started](#getting-started)
4. [Features](#features)
5. [Backend (Rails API)](#backend-rails-api)
6. [Error handling (Rails is the error boundary)](#error-handling-rails-is-the-error-boundary)
7. [Frontend (React + Bootstrap)](#frontend-react--bootstrap)
8. [State management with `useReducer`](#state-management-with-usereducer)
9. [Swagger / OpenAPI](#swagger--openapi)
10. [Testing](#testing)
11. [Jenkins CI pipeline](#jenkins-ci-pipeline)
12. [What was done, step by step](#what-was-done-step-by-step)
13. [Troubleshooting](#troubleshooting)

---

## Project structure

```
product-manager/
├── Jenkinsfile                        # CI pipeline (backend + frontend in parallel)
├── README.md
├── .gitignore
├── backend/                           # Rails 8.1 API-only app
│   ├── app/
│   │   ├── controllers/
│   │   │   ├── application_controller.rb      # includes ErrorHandler
│   │   │   ├── concerns/error_handler.rb      # ← the error boundary
│   │   │   └── api/v1/products_controller.rb  # CRUD actions
│   │   └── models/product.rb                  # validations
│   ├── config/
│   │   ├── routes.rb                          # /api/v1/products + /api-docs
│   │   └── initializers/
│   │       ├── cors.rb                        # allows the React dev server
│   │       ├── rswag_api.rb                   # serves swagger.yaml
│   │       └── rswag_ui.rb                    # Swagger UI
│   ├── db/
│   │   ├── migrate/…_create_products.rb
│   │   ├── schema.rb
│   │   └── seeds.rb                           # 3 sample products
│   ├── spec/
│   │   ├── swagger_helper.rb                  # OpenAPI metadata + shared schemas
│   │   ├── requests/api/v1/products_spec.rb   # API tests that generate the docs
│   │   ├── models/product_spec.rb
│   │   └── factories/products.rb
│   └── swagger/v1/swagger.yaml                # generated OpenAPI 3 document
└── frontend/                          # Vite + React 19 app
    ├── .env.example                   # VITE_API_URL
    ├── vite.config.js                 # includes Vitest config
    └── src/
        ├── main.jsx                   # imports Bootstrap CSS
        ├── App.jsx                    # page layout, alerts
        ├── api/
        │   ├── products.js            # fetch wrapper + ApiError
        │   └── products.test.js
        ├── state/
        │   ├── productsReducer.js     # ← all state transitions
        │   ├── productsReducer.test.js
        │   └── useProducts.js         # hook binding reducer ↔ API
        └── components/
            ├── ProductForm.jsx        # create / edit form
            ├── ProductTable.jsx       # list with edit / delete
            └── Alert.jsx              # dismissible Bootstrap alert
```

---

## Prerequisites

| Tool    | Version used        | Notes                                                    |
| ------- | ------------------- | -------------------------------------------------------- |
| Ruby    | 4.0.x               | see `backend/.ruby-version`; Rails 8.1 needs Ruby ≥ 3.2  |
| Bundler | ships with Ruby     |                                                          |
| Node.js | 20+ (built on 24)   |                                                          |
| npm     | 10+                 |                                                          |
| SQLite  | 3.x                 | preinstalled on macOS                                    |

> **macOS note:** the system Ruby (`/usr/bin/ruby`, 2.6) is too old for Rails 8.
> This project was built with Homebrew Ruby. Put it first on your `PATH`:
>
> ```bash
> brew install ruby
> echo 'export PATH="/opt/homebrew/opt/ruby/bin:$PATH"' >> ~/.zshrc
> echo 'export PATH="$(gem environment gemdir)/bin:$PATH"' >> ~/.zshrc
> source ~/.zshrc
> ```

---

## Getting started

### 1. Backend

```bash
cd backend
bundle install
bin/rails db:prepare      # creates DB, runs migrations, seeds sample data
bin/rails server          # http://localhost:3000
```

- API: <http://localhost:3000/api/v1/products>
- Swagger UI: <http://localhost:3000/api-docs>
- Health check: <http://localhost:3000/up>

### 2. Frontend (in a second terminal)

```bash
cd frontend
npm install
cp .env.example .env      # optional; defaults to http://localhost:3000
npm run dev               # http://localhost:5173
```

Open <http://localhost:5173>. The navbar has an **API docs** button that opens Swagger UI.

### Authentication

Sign in with the seeded demo account **`demo@example.com` / `password123`**, or create an account from the sign-up link.

- **Devise** (`database_authenticatable`, `registerable`, `validatable`) on a `users` table, with **devise-jwt** for stateless tokens, since the API runs without sessions or cookies.
- Endpoints (`Api::V1::AuthController`):

  | Method | Path                   | Body / header                                        | Response              |
  |--------|------------------------|------------------------------------------------------|-----------------------|
  | POST   | `/api/v1/auth/signup`  | `{ user: { email, password, password_confirmation } }` | `201 { user, token }` |
  | POST   | `/api/v1/auth/login`   | `{ user: { email, password } }`                      | `200 { user, token }` |
  | GET    | `/api/v1/auth/me`      | `Authorization: Bearer <token>`                      | `200 { user }`        |
  | DELETE | `/api/v1/auth/logout`  | `Authorization: Bearer <token>`                      | `204`                 |

- Every `/api/v1/products` endpoint requires `Authorization: Bearer <token>`. Missing, expired (24h) or revoked tokens get `401 { error: { code: "unauthorized" } }`, using the same error envelope as everything else (`AuthFailureApp`).
- Logout revokes tokens with devise-jwt's **JTIMatcher** strategy: rotating `users.jti` invalidates every token issued to that user.
- The JWT secret defaults to `secret_key_base`. Set `DEVISE_JWT_SECRET_KEY` to override it.
- Frontend: `src/api/client.js` stores the token in `localStorage` and attaches it to every request. `useAuth` restores the session on load and signs you out on any 401.

### Configuration

| Variable       | Where    | Default                                         | Purpose                         |
| -------------- | -------- | ----------------------------------------------- | ------------------------------- |
| `VITE_API_URL` | frontend | `http://localhost:3000`                         | Base URL of the Rails API       |
| `CORS_ORIGINS` | backend  | `http://localhost:5173,http://127.0.0.1:5173`   | Comma-separated allowed origins |

---

## Features

- **Create** a product (name, description, price, quantity)
- **Read**: list all products, newest first
- **Update** a product: click *Edit*, the form switches to edit mode
- **Delete** a product, with a confirmation prompt
- Server-side validation errors shown **inline under each field** (Bootstrap `is-invalid`)
- Other errors (404, 500, server down) shown as a **dismissible page alert**, with a *Retry* button when the API is unreachable
- Success notifications after each create / update / delete
- Loading spinners, disabled buttons while a request is in flight
- Responsive Bootstrap layout (the description column hides on small screens)
- Out-of-stock products (quantity 0) get a red badge

---

## Backend (Rails API)

### Data model: `Product`

| Column        | Type             | Constraints                                         |
| ------------- | ---------------- | --------------------------------------------------- |
| `name`        | string           | required, ≤ 100 chars, unique (case-insensitive), DB unique index |
| `description` | text             | optional, ≤ 1000 chars                              |
| `price`       | decimal(10,2)    | required, ≥ 0, DB default 0                         |
| `quantity`    | integer          | required, integer ≥ 0, DB default 0                 |

Validations live in `app/models/product.rb`; the migration adds matching `NOT NULL`
constraints and a unique index so the database also guards integrity.

### Endpoints

All endpoints are namespaced and versioned under `/api/v1`.

| Method      | Path                     | Action    | Success | Possible errors |
| ----------- | ------------------------ | --------- | ------- | --------------- |
| `GET`       | `/api/v1/products`       | `index`   | 200     | —               |
| `GET`       | `/api/v1/products/:id`   | `show`    | 200     | 404             |
| `POST`      | `/api/v1/products`       | `create`  | 201     | 400, 422        |
| `PUT/PATCH` | `/api/v1/products/:id`   | `update`  | 200     | 400, 404, 422   |
| `DELETE`    | `/api/v1/products/:id`   | `destroy` | 204     | 404             |

Request body for create/update:

```json
{ "product": { "name": "Desk Lamp", "description": "LED", "price": 24.5, "quantity": 3 } }
```

Example:

```bash
curl -X POST http://localhost:3000/api/v1/products \
  -H 'Content-Type: application/json' \
  -d '{"product":{"name":"Desk Lamp","price":24.5,"quantity":3}}'
```

The controller is intentionally thin. It uses the **bang** methods (`create!`, `update!`,
`destroy!`, `find`), which *raise* on failure instead of returning `false`. That lets
every failure flow into one place, described next.

---

## Error handling (Rails is the error boundary)

Instead of a React `ErrorBoundary`, all error handling is centralized in
**`backend/app/controllers/concerns/error_handler.rb`**, included in `ApplicationController`
so every controller gets it automatically.

It uses `rescue_from` to map exceptions to HTTP statuses:

| Exception                                        | Status | `code`              |
| ------------------------------------------------ | ------ | ------------------- |
| `ActiveRecord::RecordNotFound`                   | 404    | `not_found`         |
| `ActiveRecord::RecordInvalid`                    | 422    | `validation_failed` |
| `ActiveRecord::RecordNotUnique` (DB race)        | 409    | `conflict`          |
| `ActionController::ParameterMissing`             | 400    | `bad_request`       |
| `ActionDispatch::Http::Parameters::ParseError`   | 400    | `bad_request`       |
| any other `StandardError`                        | 500    | `internal_error`    |

**Every** error uses the same JSON envelope:

```json
{
  "error": {
    "status": 422,
    "code": "validation_failed",
    "message": "Validation failed",
    "details": {
      "name":  ["Name can't be blank"],
      "price": ["Price must be greater than or equal to 0"]
    }
  }
}
```

- `details` is only present for validation errors, keyed by field name, so the UI can place each message under its input.
- 500 errors are logged with a backtrace; the real exception message is only returned in **development**. Production gets a generic `"Something went wrong"` so internals don't leak.
- `rescue_from StandardError` is declared **first** because Rails searches handlers bottom-up; declaring it last would swallow the specific handlers.

Because the contract is uniform, the React side needs no `ErrorBoundary` for API
failures. It just reads `error.code` and `error.details` (see below).

---

## Frontend (React + Bootstrap)

- Scaffolded with **Vite** (`npm create vite@latest -- --template react`).
- **Bootstrap 5** is installed from npm and imported once in `src/main.jsx`. Only Bootstrap's CSS classes are used, no jQuery or Bootstrap JS.
- `src/api/products.js` is a small `fetch` wrapper:
  - wraps payloads under `{ product: … }` as Rails strong params expect;
  - returns `null` for `204 No Content`;
  - converts the Rails error envelope into an **`ApiError`** (`status`, `code`, `message`, `details`);
  - converts network failures (server down, CORS) into `ApiError` with `code: "network_error"`.
- **Validation is intentionally left to Rails.** The form uses `noValidate` and simply renders whatever `fieldErrors` the API returns, so rules are defined once, on the server.
- `ProductForm` is given `key={editing?.id ?? 'new'}`, so selecting a different product remounts the form with fresh values. That's the React-recommended alternative to syncing props into state with `useEffect`.

---

## State management with `useReducer`

All UI state lives in **one reducer**: `src/state/productsReducer.js`.

```js
initialState = {
  products: [],      // the list
  loading: false,    // initial fetch
  saving: false,     // create/update/delete in flight
  editing: null,     // product in the form (null = "new")
  error: null,       // page-level alert { message, code }
  fieldErrors: {},   // inline validation errors from 422s
  notice: null,      // success message
}
```

| Action            | Effect                                                                |
| ----------------- | --------------------------------------------------------------------- |
| `FETCH_START`     | `loading = true`                                                      |
| `FETCH_SUCCESS`   | store list, `loading = false`                                         |
| `FETCH_FAILURE`   | set `error`                                                           |
| `SAVE_START`      | `saving = true`, clear errors/notice                                  |
| `SAVE_FAILURE`    | `validation_failed` → `fieldErrors`; anything else → `error`          |
| `CREATE_SUCCESS`  | prepend product, set notice                                           |
| `UPDATE_SUCCESS`  | replace product in place, exit edit mode                              |
| `DELETE_SUCCESS`  | remove product; if it was being edited, reset the form                |
| `EDIT_START`      | load product into the form                                            |
| `EDIT_CANCEL`     | back to "new" mode                                                    |
| `DISMISS_ERROR` / `DISMISS_NOTICE` | close alerts                                         |
| unknown           | **throws**, so typos in action names fail loudly                      |

`src/state/useProducts.js` is a custom hook that owns `useReducer`, fetches on mount,
and exposes `actions` (`createProduct`, `updateProduct`, `deleteProduct`, `startEdit`, …).
A shared `mutate()` helper dispatches `SAVE_START` → success/`SAVE_FAILURE` uniformly
and resolves `true`/`false` so the form knows whether to clear itself.

The reducer is a pure function, so it is unit-tested without rendering anything.

---

## Swagger / OpenAPI

Implemented with [**rswag**](https://github.com/rswag/rswag):

| Gem           | Role                                                                   |
| ------------- | ---------------------------------------------------------------------- |
| `rswag-specs` | DSL for writing request specs that **also** describe the API           |
| `rswag-api`   | serves the generated `swagger/v1/swagger.yaml`                         |
| `rswag-ui`    | serves Swagger UI at **`/api-docs`**                                   |

The API docs are **generated from tests**, so they can't drift from the real behaviour:
`spec/requests/api/v1/products_spec.rb` both asserts each endpoint's responses
(200/201/204/400/404/422) *and* produces the documentation.

Shared schemas (`Product`, `ProductInput`, `Error`) are defined once in
`spec/swagger_helper.rb` under `components.schemas` and referenced with `$ref`.

**Regenerate docs after changing the API:**

```bash
cd backend
bundle exec rake rswag:specs:swaggerize
```

Then view them at <http://localhost:3000/api-docs>, where you can also send live requests with *Try it out*.

The Jenkins pipeline regenerates the YAML and **fails the build if the committed file is stale**.

---

## Testing

### Backend (16 examples)

```bash
cd backend
RAILS_ENV=test bin/rails db:schema:load   # first time only
bundle exec rspec
```

- `spec/models/product_spec.rb`: validations (presence, uniqueness, numericality)
- `spec/requests/api/v1/products_spec.rb`: every endpoint, success and error paths, error envelope shape

### Frontend (11 tests)

```bash
cd frontend
npm test            # single run
npm run test:watch  # watch mode
```

- `productsReducer.test.js`: every state transition, including error routing
- `products.test.js`: request shape, 204 handling, error envelope → `ApiError`, network errors (with a mocked `fetch`)

### Static analysis

```bash
cd backend && bin/rubocop && bin/brakeman && bin/bundler-audit check --update
cd frontend && npm run lint
```

---

## Jenkins CI pipeline

The `Jenkinsfile` at the repo root is a **declarative pipeline**. Backend and frontend run
**in parallel**:

```
Checkout
   │
   ├── Backend ─────────────────────┐   ├── Frontend ──────────┐
   │   Install (bundle install)     │   │   Install (npm ci)    │
   │   Lint & Security              │   │   Lint (oxlint)       │
   │     rubocop / brakeman /       │   │   Test (vitest→JUnit) │
   │     bundler-audit              │   │   Build (vite build)  │
   │   Test (rspec→JUnit)           │   └───────────────────────┘
   │   Swagger (regenerate + drift  │
   │     check against git)         │
   └────────────────────────────────┘
   │
Archive  (frontend/dist/**, backend/swagger/**)
   │
post: publish JUnit reports, clean workspace
```

Pipeline options: 30-minute timeout, keeps last 20 builds, no concurrent builds.

### Running Jenkins and smee locally

Jenkins runs on your Mac at <http://localhost:8080>. GitHub can't reach `localhost`, so
**smee.io** relays its webhooks:

```
GitHub push / PR event
   → https://smee.io/<channel>                       (public relay)
   → smee-client on your Mac                         (launchd agent local.smee-jenkins)
   → http://localhost:8080/github-webhook/?src=smee  (Jenkins GitHub plugin)
   → multibranch job "product-manager-ci" builds main / PR-<n>
```

Both are background services, and both start automatically when you log in.

#### Start / stop / check Jenkins

```bash
brew services start jenkins-lts     # start now and at every login
brew services stop jenkins-lts      # stop
brew services restart jenkins-lts   # restart (e.g. after installing plugins)
brew services list | grep jenkins   # status: "started" = running

curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/login   # 200 = up
```

- UI: <http://localhost:8080>. It takes about 20 to 30 seconds after starting.
- Login: user `admin`, password in `~/.jenkins/secrets/admin-login.txt`.
- Data, jobs and build logs: `~/.jenkins` (`JENKINS_HOME`).

#### Start / stop / check the smee relay

The relay is a launchd agent defined in `~/Library/LaunchAgents/local.smee-jenkins.plist`.

```bash
# start (and auto-start at login)
launchctl load -w ~/Library/LaunchAgents/local.smee-jenkins.plist

# stop
launchctl unload ~/Library/LaunchAgents/local.smee-jenkins.plist

# restart (e.g. after editing the plist)
launchctl unload ~/Library/LaunchAgents/local.smee-jenkins.plist
launchctl load -w ~/Library/LaunchAgents/local.smee-jenkins.plist

# status: a PID in the first column = running
launchctl list | grep smee-jenkins

# live log: "Connected" and "POST http://localhost:8080/github-webhook/?src=smee - 200"
tail -f ~/Library/Logs/smee-jenkins.log
```

Open the channel URL (in `~/.jenkins/secrets/admin-login.txt`) in a browser to see every
event GitHub delivered. It's handy for checking whether GitHub sent a webhook at all.

Without the launchd agent, run the relay in a terminal instead:

```bash
npm install -g smee-client
smee --url https://smee.io/<channel> --target 'http://localhost:8080/github-webhook/?src=smee'
```

> Keep `?src=smee` in the target. smee-client strips a trailing `/`, Jenkins then answers
> `/github-webhook` with a 302 redirect, and the redirected request fails with **405**, so
> no build starts. The query string keeps the trailing slash.

#### Check that the whole chain works

1. Jenkins is up: `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/login` returns `200`.
2. The relay is connected: `tail ~/Library/Logs/smee-jenkins.log` shows `Connected`.
3. Push a commit to a branch with an open PR, or to `main`.
4. Within about 30 seconds the log shows `POST …/github-webhook/?src=smee - 200`, and a
   build appears under **product-manager-ci → Pull Requests → PR-&lt;n&gt;**, or under
   **Branches → main**.
5. If nothing arrives, click **Scan Repository Now** on `product-manager-ci`. Jenkins
   also rescans every hour, so a missed webhook is picked up within an hour.

#### Start everything (app + CI) after a reboot

```bash
brew services start jenkins-lts                                       # Jenkins (if not already started)
launchctl load -w ~/Library/LaunchAgents/local.smee-jenkins.plist     # smee relay (if not already loaded)
cd backend  && bin/rails server                                       # terminal 1: API  → :3000
cd frontend && npm run dev                                            # terminal 2: React → :5173
```

### Setting it up from scratch

1. Push this project to a Git repository (GitHub, GitLab, Bitbucket, …).
2. Make sure the Jenkins agent has **Ruby** (matching `backend/.ruby-version`), **Node.js 20+**, **sqlite3** and **git** on its `PATH`.
3. Required plugins: *Pipeline*, *Git*, *JUnit*, *Workspace Cleanup* (all part of the standard suggested plugins).
4. In Jenkins: **New Item → Pipeline** (or **Multibranch Pipeline**) → *Pipeline script from SCM* → point it at the repo, script path `Jenkinsfile`.
5. Run **Build Now**. Test results appear under *Test Result*, and the built frontend and Swagger file under *Artifacts*.

> Tip: to try Jenkins locally with Docker:
> `docker run -p 8080:8080 -v jenkins_home:/var/jenkins_home jenkins/jenkins:lts`
> (the agent still needs Ruby and Node installed, or use a custom agent image).

---

## What was done, step by step

1. **Toolchain**: The machine only had macOS system Ruby 2.6, so Ruby 4.0 was installed via Homebrew (keg-only, so the system Ruby is untouched) and Rails 8.1 via `gem install rails`.
2. **Rails API**: `rails new backend --api --database=sqlite3 --skip-test …` (RSpec is used instead of Minitest; Kamal, Docker and Solid* were skipped to keep it lean).
3. **Gems added**: `rack-cors`, `rswag-api`, `rswag-ui`, `rspec-rails`, `rswag-specs`, `factory_bot_rails`, `rspec_junit_formatter`, plus `ostruct` (Ruby 4 removed it from default gems, but `rswag-ui` still requires it).
4. **Model & migration**: `Product` with validations, plus DB-level `NOT NULL`, defaults and a unique index.
5. **Controller**: versioned `Api::V1::ProductsController` with the five CRUD actions and strong params.
6. **Error boundary**: `ErrorHandler` concern with `rescue_from` mapping to one JSON error envelope.
7. **CORS**: configured for the Vite dev server, overridable via `CORS_ORIGINS`.
8. **Swagger**: rswag installed; request specs written to cover every endpoint and status code; `swagger.yaml` generated; UI mounted at `/api-docs`.
9. **Seeds**: three idempotent sample products.
10. **React app**: Vite + React 19 + Bootstrap 5; API client, reducer, custom hook, and form/table/alert components.
11. **Tests**: 16 RSpec examples, 11 Vitest tests.
12. **Quality gates**: RuboCop (Rails Omakase style), Brakeman, bundler-audit, oxlint, all passing.
13. **Jenkinsfile**: parallel backend/frontend pipeline with JUnit reports, artifact archiving and a Swagger drift check.
14. **Verification**: every pipeline command was run locally, and a live smoke test against `rails server` confirmed CRUD, the 400/404/422 error envelopes, CORS headers, and that Swagger UI and the YAML are served (HTTP 200).

---

## Troubleshooting

| Symptom | Fix |
| ------- | --- |
| `rails: command not found` or Ruby 2.6 is used | Put Homebrew Ruby first on `PATH` (see [Prerequisites](#prerequisites)). |
| `cannot load such file -- ostruct` | Run `bundle install`; `ostruct` is in the Gemfile for Ruby 4 compatibility. |
| Many `warning: already initialized constant RDoc::…` lines | Harmless noise on stderr: Ruby's built-in `rdoc` and a newer `rdoc` gem (pulled in when installing Rails) both load. It doesn't affect the app or tests. |
| Frontend shows "Cannot reach the API server" | Start Rails (`bin/rails server`) and check `VITE_API_URL`. |
| CORS error in the browser console | Add your frontend origin to `CORS_ORIGINS` and restart Rails. |
| Tests see unexpected records | Reset the test DB: `RAILS_ENV=test bin/rails db:schema:load`. |
| Jenkins "swagger.yaml is stale" | Run `bundle exec rake rswag:specs:swaggerize` and commit the result. |
# product-manager
# product-manager
