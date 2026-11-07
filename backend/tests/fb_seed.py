# Seeds TEST inquiries directly in Mongo (no emails sent) for feedback/testimonial tests. Usage: python fb_seed.py seed|cleanup
import os, sys, json, uuid, secrets
from datetime import datetime, timezone
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv("/app/backend/.env")
db = MongoClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]
STORE = "/tmp/fb_test_ids.json"


def seed(n=5):
    out = []
    for i in range(n):
        now = datetime.now(timezone.utc).isoformat()
        doc = {"id": str(uuid.uuid4()), "ref": f"TEST-FB-{i}", "name": f"TEST - Seed {i}", "company": f"TEST Co {i}",
               "email": "ntcjaipur1@gmail.com", "phone": "9999999999", "product": f"TEST Motor {i}", "items": [],
               "status": "new", "notes": "", "feedback_token": secrets.token_urlsafe(24), "created_at": now, "updated_at": now}
        db.inquiries.insert_one(doc)
        out.append({"id": doc["id"], "token": doc["feedback_token"]})
    json.dump(out, open(STORE, "w"))
    print(out)


def cleanup():
    ids = json.load(open(STORE))
    for x in ids:
        print(db.inquiries.delete_one({"id": x["id"]}).deleted_count, db.feedback.delete_many({"token": x["token"]}).deleted_count)


if __name__ == "__main__":
    seed() if sys.argv[1] == "seed" else cleanup()
