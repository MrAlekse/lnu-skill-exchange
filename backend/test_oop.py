"""Run with:  python test_oop.py   (checks the OOP rules, sign up, login and matching)."""
import os, tempfile
from models import Person, Student, Admin, Credentials, TeachingSkill, LearningGoal, ExchangeRequest, RequestStateError
from app import create_app

s = Student(1, "Ana", "ana@x.ph", Credentials.hash_password("secret1"))
assert isinstance(s, Person) and isinstance(Admin(2, "A", "a@x", "adm", "x$y"), Person)      # inheritance
assert s.check_password("secret1") and not s.check_password("nope")                        # encapsulation
assert "secret1" not in str(vars(s))
assert Student.show_info is not Admin.show_info                                             # polymorphism
assert TeachingSkill(1, "Python", "Programming").badge() == "Teach"
assert LearningGoal(1, "Python", "Programming").badge() == "Learn"
r = ExchangeRequest(1, 1, 2, "Python", "Guitar")
try: r.accept(1)
except RequestStateError: pass
else: raise SystemExit("sender must not accept")
r.accept(2); assert r.status == "accepted"

os.environ["LNU_SEED_SAMPLES"] = "1"
db_path = os.path.join(tempfile.mkdtemp(), "t.db")
c = create_app(db_path).test_client()
me = dict(name="Kai Tan", username="kai", email="kai@lnu.edu.ph", password="secret1", confirm_password="secret1",
          course="BSIT", year="2nd Year", accept_terms=True)
assert c.post("/api/auth/login", json={"username": "kaito", "password": "kaito123"}).status_code == 401   # no demo account
assert c.post("/api/auth/register", json={**me, "confirm_password": "other"}).status_code == 400          # must match
assert c.post("/api/auth/register", json={**me, "accept_terms": False}).status_code == 400                # terms required
tok = c.post("/api/auth/register", json=me).get_json()["token"]
assert c.post("/api/auth/register", json={**me, "email": "x@y.ph"}).status_code == 409                    # username taken
assert c.post("/api/auth/login", json={"username": "KAI", "password": "secret1"}).status_code == 200
h = {"Authorization": f"Bearer {tok}"}
for name, cat, lvl, mode in [("Graphic Design", "Design", "Advanced", "teach"), ("Python", "Programming", "Intermediate", "teach"),
        ("Excel", "Business", "Intermediate", "teach"), ("Web Dev", "Programming", "Beginner", "learn"),
        ("Data Analysis", "Programming", "Beginner", "learn"), ("Canva", "Design", "Beginner", "learn"),
        ("Cooking", "Life Skills", "Beginner", "learn")]:
    assert c.post("/api/skills", headers=h, json=dict(name=name, category=cat, level=lvl, mode=mode)).status_code == 201
d = c.get("/api/dashboard", headers=h).get_json()
print([(m["name"], m["compatibility"]) for m in d["recommended"]], d["user"]["profile_progress"])
names = [m["name"] for m in d["recommended"]]
assert names[:3] == ["Jayden Reyes", "Mika Santos", "Renz Dela Cruz"] and "Ella Mendoza" not in names    # Ella removed
assert all(s["name"] != "Ella Mendoza" for s in c.get("/api/matches", headers=h).get_json())

# cancel a request (and the list still loads afterwards)
rid = c.post("/api/requests", headers=h, json={"receiver_id": 1}).get_json()["id"]
assert c.get("/api/students/1", headers=h).get_json()["pending_request_id"] == rid
assert c.post(f"/api/requests/{rid}/cancel", headers=h).get_json()["status"] == "cancelled"
assert c.get("/api/requests", headers=h).get_json()["sent"][0]["status"] == "cancelled"
assert c.post("/api/requests", headers=h, json={"receiver_id": 1}).status_code == 201                     # can ask again

# start a brand-new conversation and read it back
assert c.get("/api/messages/2", headers=h).get_json()["messages"] == []
assert c.post("/api/messages", headers=h, json={"receiver_id": 2, "body": "Hi Mika!"}).status_code == 201
t = c.get("/api/messages", headers=h).get_json()
assert t[0]["partner"]["name"] == "Mika Santos" and "email" not in t[0]["partner"]

# view another student's profile
v = c.get("/api/students/2", headers=h).get_json()
assert v["name"] == "Mika Santos" and not v["is_me"] and "email" not in v
assert c.get("/api/students/9999", headers=h).status_code == 404

# settings: account details and password
assert c.put("/api/me/account", headers=h, json={"name": "Kai T.", "email": "kai2@lnu.edu.ph"}).get_json()["name"] == "Kai T."
assert c.put("/api/me/password", headers=h, json={"current_password": "wrong", "new_password": "newpass1", "confirm_password": "newpass1"}).status_code == 403
assert c.put("/api/me/password", headers=h, json={"current_password": "secret1", "new_password": "newpass1", "confirm_password": "newpass1"}).status_code == 200
assert c.post("/api/auth/login", json={"username": "kai", "password": "newpass1"}).status_code == 200

# profile photo: PNG / JPEG only
import io
png = b"\x89PNG\r\n\x1a\n" + b"0" * 64
up = lambda data, name: c.post("/api/me/avatar", headers=h, data={"photo": (io.BytesIO(data), name)}, content_type="multipart/form-data")
assert up(b"GIF89a....", "x.gif").status_code == 400
assert up(b"not really a png", "fake.png").status_code == 400
assert up(b"0" * (3 * 1024 * 1024), "big.png").status_code in (400, 413)
r = up(png, "me.png"); assert r.status_code == 200 and r.get_json()["avatar"].startswith("/api/uploads/")
assert c.get(r.get_json()["avatar"]).status_code == 200
assert up(b"\xff\xd8\xff\xe0" + b"0" * 64, "me.jpeg").status_code == 200

# sessions survive a server restart (refreshing the page keeps you logged in)
c2 = create_app(db_path).test_client()
assert c2.get("/api/me", headers=h).status_code == 200

# single creator-only admin access control & user editing
from services.database import DEFAULT_CREATOR_USERNAME, DEFAULT_CREATOR_PASSWORD, DEFAULT_CREATOR_KEY
assert c2.get("/api/admin/overview", headers=h).status_code == 403                                           # student cannot access admin
assert c2.post("/api/auth/admin/login", json={"username": DEFAULT_CREATOR_USERNAME, "password": DEFAULT_CREATOR_PASSWORD, "creator_key": "wrong"}).status_code == 401
admin_res = c2.post("/api/auth/admin/login", json={
    "username": DEFAULT_CREATOR_USERNAME,
    "password": DEFAULT_CREATOR_PASSWORD,
    "creator_key": DEFAULT_CREATOR_KEY,
})
assert admin_res.status_code == 200 and admin_res.get_json()["role"] == "admin"
ah = {"Authorization": f"Bearer {admin_res.get_json()['token']}"}
ov = c2.get("/api/admin/overview", headers=ah).get_json()
assert ov["admin"]["is_creator"] is True and len(ov["users"]) >= 6

# admin edits student data (name, course, year, bio, password) & manages skills
kai_id = next(u["id"] for u in ov["users"] if u["username"] == "kai")
edited = c2.put(f"/api/admin/users/{kai_id}", headers=ah, json={
    "name": "Kai Edited", "username": "kai_edited", "email": "kai_edited@lnu.edu.ph",
    "course": "BSCS", "year": "3rd Year", "bio": "Updated by creator admin", "online": True,
    "new_password": "adminreset99"
}).get_json()
assert edited["name"] == "Kai Edited" and edited["course"] == "BSCS" and edited["username"] == "kai_edited"
assert c2.post("/api/auth/login", json={"username": "kai_edited", "password": "adminreset99"}).status_code == 200
added_sk = c2.post(f"/api/admin/users/{kai_id}/skills", headers=ah, json={
    "name": "UI/UX", "category": "Design", "level": "Advanced", "mode": "teach"
})
assert added_sk.status_code == 201 and any(s["name"] == "UI/UX" for s in added_sk.get_json()["teach"])

# strictly one admin allowed
from services import Database
db_check = Database(db_path)
try:
    db_check.add_admin("Fake", "fake@lnu.edu.ph", "fakeadmin", "password123")
except ValueError:
    pass
else:
    raise SystemExit("must never allow a second admin account")

# admin deletes a student
assert c2.delete(f"/api/admin/users/{kai_id}", headers=ah).status_code == 200
assert c2.get(f"/api/students/{kai_id}", headers=h).status_code in (401, 404)
print("all checks passed")
