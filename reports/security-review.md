# FastAPI Backend Security Review

## Summary
This review covers the current FastAPI backend implementation in `backend/app/`. The code is generally well structured and uses safer ORM-based patterns, but there are a few security concerns that should be corrected before production deployment.

## Findings

### 1. Password hashing
- Passwords are hashed using `bcrypt.hashpw(..., bcrypt.gensalt())` in `backend/app/auth.py`.
- `bcrypt` is the right algorithm for password storage.
- The current code relies on `bcrypt.gensalt()` default cost rather than explicitly setting a work factor.
- Recommendation: make the cost explicit, e.g. `bcrypt.gensalt(rounds=12)` or higher depending on your server capacity.

### 2. JWT validation
- JWT signing/verification uses `python-jose` with `jwt.encode(..., SECRET_KEY, algorithm=ALGORITHM)` and `jwt.decode(..., SECRET_KEY, algorithms=[ALGORITHM])`.
- The algorithm is pinned to `HS256` in `backend/app/auth.py`.
- Expiration is added via `exp` in `create_access_token`, and validation is delegated to jose.
- This is correct behavior, though using `HS256` means the secret key must be strong and protected.

### 3. SQL injection risk
- The app uses SQLAlchemy ORM for all database interactions in `backend/app/crud.py` and the auth/user code.
- No raw query strings are used for user-supplied input, so SQL injection risk is low.
- One raw text query appears in `backend/app/database.py`: `text("SELECT 1")`, but it is a fixed connection test and not influenced by user input.

### 4. Sensitive env vars and logging
- `JWT_SECRET` is read from environment via `os.getenv("JWT_SECRET", "change-me-in-production")`.
  - Risk: this provides a hard-coded fallback secret if `JWT_SECRET` is missing. That fallback is insecure and should not be used in production.
- `DATABASE_URL` is read from environment via `os.getenv("DATABASE_URL")`.
- There is no evidence of the secret contents being logged directly to stdout.
- However, `backend/app/database.py` prints connection status and exception details to stdout on failure,
  which could expose internal error context.
- Recommendation: fail safe when required secrets are missing rather than falling back silently, and avoid logging detailed exception messages in production.

### 5. Authenticated endpoint ownership checks
- Authenticated user resolution is centralized in `auth.get_current_user()`.
- Routes in `backend/app/routers/inventories.py` and `backend/app/routers/items.py` use the current user and helper functions that filter by `owner_id`.
- `get_inventory`, `get_categories`, `get_category`, `get_items`, and `get_item` all include ownership filtering by user ID.
- Item creation also verifies the category belongs to the current user before allowing the insert.
- Overall, resource ownership verification appears correctly enforced for authenticated endpoints.

### 6. CORS configuration
- CORS is configured in `backend/app/main.py` with `allow_origins=["*"]`, `allow_credentials=True`, `allow_methods=["*"]`, and `allow_headers=["*"]`.
- This is overly permissive for production and should be restricted to trusted origins.
- Recommendation: replace `allow_origins=["*"]` with a whitelist of allowed frontend origins for production deployments.

### 7. Unhandled exceptions and information exposure
- There is no custom global exception handler in the backend codebase.
- Most request-level failure paths raise FastAPI-compatible `HTTPException` values, which are safe.
- The database engine startup code prints exceptions from PostgreSQL connection attempts, which may expose internal details when startup fails.
- Recommendation: tighten logging of startup errors and do not echo exception messages to stdout in production.

## Risk Summary
- ✅ Password hashing: acceptable, but make bcrypt cost explicit.
- ✅ JWT validation: algorithm pinned and token expiration used.
- ✅ SQL injection: no application-level raw SQL from user input.
- ⚠️ Env handling: insecure default `JWT_SECRET` fallback and noisy database startup logging.
- ✅ Ownership checks: enforced on authenticated resource endpoints.
- ⚠️ CORS: too permissive for production.
- ⚠️ Exception handling: startup logging may leak internal details.

## Recommended Remediation
1. Remove the hard-coded JWT secret fallback and require `JWT_SECRET` in production.
2. Explicitly set bcrypt cost with `bcrypt.gensalt(rounds=12)` or similar.
3. Restrict CORS `allow_origins` to known frontend domains in production.
4. Reduce or secure startup logging in `backend/app/database.py`.
5. Consider adding a FastAPI exception handler for consistent error responses.

## Files Reviewed
- `backend/app/auth.py`
- `backend/app/main.py`
- `backend/app/crud.py`
- `backend/app/database.py`
