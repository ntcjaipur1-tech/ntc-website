# Auth Testing Playbook (NTC)
1. mongosh → use test_database → db.users.find({role:"admin"}) — hash starts with $2b$, unique index on users.email.
2. curl -c cookies.txt -X POST $API/api/auth/login -H "Content-Type: application/json" -d '{"email":"admin@ntcjaipur.com","password":"NTC@Admin2026"}'
3. curl -b cookies.txt $API/api/auth/me → admin user
4. Admin routes (/api/admin/*) must return 401 without auth.
