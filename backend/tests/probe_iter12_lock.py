# Probe: which login_attempts identifiers get created for random XFF (per-IP vs per-email)
import secrets, requests
from test_iter12_verify_lockout_docs import API, ORIGIN, db, rand_ip

email = f"test.lockprobe.{secrets.token_hex(4)}@example.com"
requests.post(f"{API}/customer/register", json={"name": "TEST probe", "email": email, "password": "Secret#123", "origin": ORIGIN})
for _ in range(3):
    print(requests.post(f"{API}/customer/login", json={"email": email, "password": "bad"}, headers={"X-Forwarded-For": rand_ip()}).status_code)
for a in db.login_attempts.find({"identifier": {"$regex": email.replace('.', '[.]')}}, {"_id": 0}):
    print(a)
# simulate a different real IP for per-email: pre-set per-email counter to 9 directly, then 1 fail from fresh IP key
db.login_attempts.delete_many({"identifier": {"$regex": email.replace('.', '[.]')}})
db.login_attempts.insert_one({"identifier": f"cust:email:{email}", "count": 9})
print("after 9 preset:", [requests.post(f"{API}/customer/login", json={"email": email, "password": "bad"}).status_code for _ in range(2)])
print("correct pw while email-locked:", requests.post(f"{API}/customer/login", json={"email": email, "password": "Secret#123"}).status_code)
for a in db.login_attempts.find({"identifier": {"$regex": email.replace('.', '[.]')}}, {"_id": 0}):
    print(a)
c = db.customers.find_one({"email": email})
db.customer_sessions.delete_many({"user_id": c["user_id"]}); db.email_verify_tokens.delete_many({"user_id": c["user_id"]})
db.customers.delete_one({"user_id": c["user_id"]}); db.login_attempts.delete_many({"identifier": {"$regex": email.replace('.', '[.]')}})
print("cleaned")
