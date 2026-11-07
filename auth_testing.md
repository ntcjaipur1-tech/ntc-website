# Auth Testing Playbook (NTC)
1. mongosh → use test_database → db.users.find({role:"admin"}) — hash starts with $2b$, unique index on users.email.
2. curl -c cookies.txt -X POST $API/api/auth/login -H "Content-Type: application/json" -d '{"email":"admin@ntcjaipur.com","password":"NTC@Admin2026"}'
3. curl -b cookies.txt $API/api/auth/me → admin user
4. Admin routes (/api/admin/*) must return 401 without auth.

## Emergent Google Auth (customers + admin) — added Jun 2026
- Customers: collections `customers` (user_id, email, name, picture) + `customer_sessions` (session_token, user_id, expires_at tz-aware). Cookie `customer_session` (httpOnly, secure, samesite=none). Header fallback `X-Customer-Session: <token>`.
- Endpoints: POST /api/auth/google/session {session_id}; GET /api/customer/me; POST /api/customer/logout; GET /api/customer/inquiries (enquiries whose email matches).
- Admin via Google: emails in ADMIN_GOOGLE_EMAILS (ntcjaipur1@gmail.com) -> returns kind=admin + JWT access_token (same as password login). Password admin login still works.
- Test: insert customers + customer_sessions docs in DB_NAME (see backend/.env), then curl -H "X-Customer-Session: <token>" /api/customer/me, or set cookie customer_session for browser tests.
