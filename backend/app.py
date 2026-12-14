import re
import secrets
import os
from functools import wraps

from flask import Flask, Response, jsonify, request, g, send_from_directory
from werkzeug.exceptions import HTTPException

from models import Notification, RequestStateError, Skill
from services import Database, SkillMatcher
from services.database import CATEGORIES
from seed import STUDENTS as SAMPLE_STUDENTS, seed


MAX_PHOTO_BYTES = 2 * 1024 * 1024
PHOTO_TYPES = {b"\x89PNG\r\n\x1a\n": "png", b"\xff\xd8\xff": "jpg"}


def photo_kind(data: bytes):

    return next((ext for sig, ext in PHOTO_TYPES.items() if data.startswith(sig)), None)


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIST = os.path.abspath(os.path.join(BASE_DIR, "..", "frontend", "dist"))


def create_app(db_path=None, upload_dir=None) -> Flask:
    app = Flask(__name__, static_folder=None)
    app.config["MAX_CONTENT_LENGTH"] = MAX_PHOTO_BYTES + 64 * 1024
    db_path = db_path or os.environ.get("DATABASE_URL") or os.environ.get("LNU_DB_PATH") or os.path.join(BASE_DIR, "lnu_skill_exchange.db")
    is_remote_db = isinstance(db_path, str) and db_path.startswith(("postgres://", "postgresql://"))
    default_uploads = os.path.join(BASE_DIR, "uploads") if is_remote_db else os.path.join(os.path.dirname(os.path.abspath(db_path)), "uploads")
    upload_dir = upload_dir or os.environ.get("LNU_UPLOAD_DIR") or default_uploads
    os.makedirs(upload_dir, exist_ok=True)
    db = Database(db_path)
    seed_samples = os.environ.get("LNU_SEED_SAMPLES", "0") == "1"
    if db.is_empty() and seed_samples:
        seed(db)
    db.ensure_creator_admin()
    db.remove_sample_student("ella", "ella@lnu.edu.ph")
    if not seed_samples:
        for _name, uname, *_rest in SAMPLE_STUDENTS:
            db.remove_sample_student(uname, f"{uname}@lnu.edu.ph")

    def bearer():
        return request.headers.get("Authorization", "").removeprefix("Bearer ").strip()

    def new_session(student):
        token = secrets.token_hex(24)
        db.add_session(token, student.id)
        return jsonify({"token": token, "user": student.to_dict()})

    def fail(message, code=400):
        return jsonify({"error": message}), code

    def login_required(view):
        @wraps(view)
        def wrapper(*args, **kwargs):
            student = db.session_student(bearer())
            if not student:
                return fail("Please log in first.", 401)
            g.me = student
            return view(*args, **kwargs)
        return wrapper

    def admin_required(view):
        @wraps(view)
        def wrapper(*args, **kwargs):
            admin = db.session_admin(bearer())
            if not admin:
                return fail("Creator Admin authentication required. Only the system creator can access this area.", 403)
            g.admin = admin
            return view(*args, **kwargs)
        return wrapper

    def match_payload(me, match):
        s = match["student"]
        return {**s.to_dict(), "compatibility": match["percent"],
                "they_teach_me": match["they_teach_me"], "i_teach_them": match["i_teach_them"],
                "request_sent": db.pending_between(me.id, s.id),
                "pending_request_id": db.pending_request_id(me.id, s.id)}

    def public(student):

        d = student.to_dict()
        d.pop("email", None)
        return d


    @app.post("/api/auth/login")
    def login():
        data = request.get_json(silent=True) or {}
        student = db.get_student_by_login(data.get("username", ""))
        if not student or not student.check_password(data.get("password", "")):
            return fail("Username or password is incorrect.", 401)
        return new_session(student)

    @app.post("/api/auth/register")
    def register():
        d = request.get_json(silent=True) or {}
        name, username = (d.get("name") or "").strip(), (d.get("username") or "").strip().lower()
        email, password = (d.get("email") or "").strip().lower(), d.get("password") or ""
        if not name or not email or "@" not in email:
            return fail("Enter your full name and a valid email.")
        if not re.fullmatch(r"[a-z0-9_.]{3,20}", username):
            return fail("Username needs 3 to 20 letters, numbers, dots or underscores.")
        if len(password) < 6:
            return fail("Password needs at least 6 characters.")
        if password != d.get("confirm_password"):
            return fail("The two passwords do not match.")
        if d.get("accept_terms") is not True:
            return fail("Please read and accept the Terms and Conditions to create an account.")
        if db.username_taken(username) or db.get_admin(username):
            return fail("That username is taken. Try another one.", 409)
        if db.get_student_by_email(email) or db.get_admin(email):
            return fail("An account with this email already exists.", 409)
        student = db.add_student(name, username, email, password, d.get("course", ""), d.get("year", ""))
        return new_session(student), 201

    @app.post("/api/auth/logout")
    @login_required
    def logout():
        db.remove_session(bearer())
        return jsonify({"ok": True})


    @app.get("/api/me")
    @login_required
    def me():
        return jsonify(g.me.to_dict())

    @app.put("/api/me")
    @login_required
    def update_me():
        g.me.update_profile(**(request.get_json(silent=True) or {}))
        db.save_profile(g.me)
        return jsonify(db.get_student(g.me.id).to_dict())

    @app.post("/api/me/avatar")
    @login_required
    def upload_avatar():
        file = request.files.get("photo")
        if not file or not file.filename:
            return fail("Choose a photo first.")
        data = file.read(MAX_PHOTO_BYTES + 1)
        if len(data) > MAX_PHOTO_BYTES:
            return fail("That photo is too big. Please pick one under 2 MB.")
        ext = photo_kind(data)
        if not ext or not file.filename.lower().endswith((".png", ".jpg", ".jpeg")):
            return fail("Only PNG and JPEG photos are allowed.")
        name = f"{g.me.id}_{secrets.token_hex(8)}.{ext}"
        mime = "image/png" if ext == "png" else "image/jpeg"
        db.save_media(name, mime, data)
        old = g.me.avatar
        db.set_avatar(g.me.id, name)
        if old:
            db.delete_media(old)
            if os.path.basename(old) == old:
                try: os.remove(os.path.join(upload_dir, old))
                except OSError: pass
        return jsonify(db.get_student(g.me.id).to_dict())

    @app.delete("/api/me/avatar")
    @login_required
    def remove_avatar():
        if g.me.avatar:
            db.delete_media(g.me.avatar)
        db.set_avatar(g.me.id, "")
        return jsonify(db.get_student(g.me.id).to_dict())

    @app.get("/api/uploads/<path:name>")
    def uploaded(name):
        stored = db.get_media(name)
        if stored:
            mime, data = stored
            return Response(data, mimetype=mime, headers={"Cache-Control": "public, max-age=86400"})
        return send_from_directory(upload_dir, name, max_age=86400)


    @app.put("/api/me/account")
    @login_required
    def update_account():
        d = request.get_json(silent=True) or {}
        name, email = (d.get("name") or "").strip(), (d.get("email") or "").strip().lower()
        if not name or "@" not in email:
            return fail("Enter your full name and a valid email.")
        other = db.get_student_by_email(email)
        if other and other.id != g.me.id:
            return fail("Another account already uses this email.", 409)
        db.save_account(g.me.id, name, email)
        return jsonify(db.get_student(g.me.id).to_dict())

    @app.put("/api/me/password")
    @login_required
    def change_password():
        d = request.get_json(silent=True) or {}
        if not g.me.check_password(d.get("current_password") or ""):
            return fail("Your current password is not correct.", 403)
        new = d.get("new_password") or ""
        if len(new) < 6:
            return fail("Your new password needs at least 6 characters.")
        if new != d.get("confirm_password"):
            return fail("The two new passwords do not match.")
        db.save_password(g.me.id, new)
        return jsonify({"ok": True})


    @app.get("/api/students/<int:sid>")
    @login_required
    def view_student(sid):
        other = db.get_student(sid)
        if not other:
            return fail("We couldn't find that student.", 404)
        rating = db.rating_summary(sid)
        reviews = db.list_reviews_for_student(sid)
        if other.id == g.me.id:
            return jsonify({**g.me.to_dict(), "is_me": True,
                            "rating_avg": rating["avg"], "rating_count": rating["count"], "reviews": reviews})
        match = next((m for m in SkillMatcher(db.list_students()).rank_matches(g.me) if m["student"].id == sid), None)
        return jsonify({**public(other), "is_me": False,
                        "compatibility": match["percent"] if match else 0,
                        "they_teach_me": match["they_teach_me"] if match else [],
                        "i_teach_them": match["i_teach_them"] if match else [],
                        "pending_request_id": db.pending_request_id(g.me.id, sid),
                        "incoming_request_id": db.pending_request_id(sid, g.me.id),
                        "last_status": db.latest_status_between(g.me.id, sid),
                        "rating_avg": rating["avg"], "rating_count": rating["count"], "reviews": reviews})


    @app.get("/api/dashboard")
    @login_required
    def dashboard():
        me_ = g.me
        matcher = SkillMatcher(db.list_students())
        upcoming = [s for s in db.list_tutor_sessions(me_.id) if s["request_status"] == "accepted"]
        return jsonify({
            "user": me_.to_dict(),
            "rating": db.rating_summary(me_.id),
            "upcoming_sessions": upcoming,
            "checklist": me_.profile_checklist(),
            "recommended": [match_payload(me_, m) for m in matcher.get_recommendations(me_, 4)],
            "activities": [n.to_dict() for n in db.list_notifications(me_.id, 3)],
            "categories": db.category_counts(),
            "badges": {"requests": db.pending_received_count(me_.id),
                       "messages": db.unread_messages(me_.id),
                       "notifications": db.unread_notifications(me_.id)},
        })

    @app.get("/api/matches")
    @login_required
    def matches():
        matcher = SkillMatcher(db.list_students())
        return jsonify([match_payload(g.me, m) for m in matcher.rank_matches(g.me)])

    @app.post("/api/notifications/read")
    @login_required
    def read_notifications():
        db.mark_notifications_read(g.me.id)
        return jsonify({"ok": True})


    @app.get("/api/skills")
    @login_required
    def explore():
        return jsonify(db.list_offerings(request.args.get("q", ""), request.args.get("category", "")))

    @app.post("/api/skills")
    @login_required
    def add_skill():
        d = request.get_json(silent=True) or {}
        name, category = (d.get("name") or "").strip(), d.get("category")
        if not name or category not in CATEGORIES:
            return fail("Enter a skill name and choose a category.")
        if d.get("mode") not in ("teach", "learn"):
            return fail("Choose whether you teach or want to learn this skill.")
        try:
            Skill(0, name, category, d.get("level", "Beginner"))
        except ValueError as err:
            return fail(str(err))
        db.add_skill_entry(g.me.id, name, category, d.get("level", "Beginner"), d["mode"])
        return jsonify(db.get_student(g.me.id).to_dict()), 201

    @app.delete("/api/skills/<mode>/<int:entry_id>")
    @login_required
    def delete_skill(mode, entry_id):
        if mode not in ("teach", "learn"):
            return fail("Unknown skill type.")
        db.remove_skill_entry(g.me.id, mode, entry_id)
        return jsonify(db.get_student(g.me.id).to_dict())


    def enrich_request(req, me_id):
        partner_id = req.receiver_id if req.sender_id == me_id else req.sender_id
        return {
            **req.to_dict(),
            "session": db.get_tutor_session(req.request_id),
            "my_review": db.get_review_for_request(req.request_id, me_id),
            "partner_review": db.get_review_for_request(req.request_id, partner_id),
        }

    def parse_coord(val, low, high):
        if val is None or val == "":
            return None
        try:
            num = float(val)
        except (TypeError, ValueError):
            raise ValueError("Invalid coordinates.")
        if not (low <= num <= high):
            raise ValueError("Coordinates out of range.")
        return num

    @app.get("/api/requests")
    @login_required
    def list_requests():
        reqs = db.list_requests(g.me.id)
        return jsonify({
            "received": [enrich_request(r, g.me.id) for r in reqs if r.receiver_id == g.me.id],
            "sent": [enrich_request(r, g.me.id) for r in reqs if r.sender_id == g.me.id],
            "sessions": db.list_tutor_sessions(g.me.id),
        })

    @app.post("/api/requests")
    @login_required
    def send_request():
        d = request.get_json(silent=True) or {}
        other = db.get_student(d.get("receiver_id"))
        if not other or other.id == g.me.id:
            return fail("Choose another student to send a request to.")
        if db.pending_between(g.me.id, other.id):
            return fail(f"You already have a pending request with {other.name}.", 409)
        wanted = d.get("skill_wanted") or (other.teach_skills[0].name if other.teach_skills else "")
        offered = d.get("skill_offered") or (g.me.teach_skills[0].name if g.me.teach_skills else "")
        req = db.save_request(g.me.id, other.id, offered, wanted)
        db.add_notification(other.id, "request_received", g.me.name, wanted)
        return jsonify(enrich_request(req, g.me.id)), 201

    @app.post("/api/requests/<int:rid>/<action>")
    @login_required
    def answer_request(rid, action):
        req = db.get_request(rid)
        if not req or g.me.id not in (req.sender_id, req.receiver_id):
            return fail("Request not found.", 404)
        if action not in ("accept", "reject", "cancel", "complete"):
            return fail("Unknown action.")
        prev_status = req.status
        try:
            getattr(req, action)(g.me.id)
        except RequestStateError as err:
            return fail(str(err), 409)
        db.update_request_status(req)
        if action in ("accept", "reject"):
            kind = "request_approved" if action == "accept" else "request_rejected"
            db.add_notification(req.sender_id, kind, g.me.name, req.skill_wanted)
        elif action == "complete":
            other_id = req.receiver_id if g.me.id == req.sender_id else req.sender_id
            db.add_notification(other_id, "exchange_completed", g.me.name, req.skill_wanted or req.skill_offered)
        elif action == "cancel" and prev_status == "accepted":
            other_id = req.receiver_id if g.me.id == req.sender_id else req.sender_id
            db.add_notification(other_id, "exchange_cancelled", g.me.name, req.skill_wanted or req.skill_offered)
        return jsonify(enrich_request(req, g.me.id))

    @app.post("/api/requests/<int:rid>/review")
    @login_required
    def submit_review(rid):
        req = db.get_request(rid)
        if not req or g.me.id not in (req.sender_id, req.receiver_id):
            return fail("Request not found.", 404)
        if req.status not in ("completed", "cancelled"):
            return fail("You can only rate and comment after the skill exchange is completed or cancelled.", 409)
        d = request.get_json(silent=True) or {}
        try:
            rating = int(d.get("rating", 0))
        except (TypeError, ValueError):
            rating = 0
        if not (1 <= rating <= 5):
            return fail("Please choose a rating between 1 and 5 stars.")
        comment = (d.get("comment") or "").strip()
        if len(comment) > 500:
            return fail("Keep your comment under 500 characters.")
        partner_id = req.receiver_id if g.me.id == req.sender_id else req.sender_id
        db.save_review(rid, g.me.id, partner_id, rating, comment)
        db.add_notification(partner_id, "review_received", g.me.name, f"{rating}/5 stars")
        return jsonify(enrich_request(req, g.me.id)), 201

    @app.post("/api/requests/<int:rid>/session")
    @login_required
    def schedule_session(rid):
        req = db.get_request(rid)
        if not req or g.me.id not in (req.sender_id, req.receiver_id):
            return fail("Request not found.", 404)
        if req.status != "accepted":
            return fail("You can only schedule a meetup for an accepted exchange.", 409)
        d = request.get_json(silent=True) or {}
        session_date = (d.get("session_date") or "").strip()
        session_time = (d.get("session_time") or "").strip()
        location_name = (d.get("location_name") or "").strip()
        location_notes = (d.get("location_notes") or "").strip()
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", session_date):
            return fail("Please pick a valid meetup date.")
        if not re.fullmatch(r"\d{2}:\d{2}", session_time):
            return fail("Please pick a valid meetup time.")
        if not location_name or len(location_name) > 150:
            return fail("Please enter a meetup location (up to 150 characters).")
        if len(location_notes) > 300:
            return fail("Location notes must be under 300 characters.")
        try:
            duration = int(d.get("duration_mins", 60))
            if not (15 <= duration <= 360):
                raise ValueError()
        except (TypeError, ValueError):
            return fail("Session duration must be between 15 and 360 minutes.")
        try:
            lat = parse_coord(d.get("lat"), -90.0, 90.0)
            lng = parse_coord(d.get("lng"), -180.0, 180.0)
        except ValueError as err:
            return fail(str(err))
        db.save_tutor_session(rid, g.me.id, session_date, session_time, duration,
                              location_name, location_notes, lat, lng)
        other_id = req.receiver_id if g.me.id == req.sender_id else req.sender_id
        db.add_notification(other_id, "session_scheduled", g.me.name,
                            f"{session_date} {session_time} @ {location_name}")
        return jsonify(enrich_request(req, g.me.id)), 201

    @app.post("/api/requests/<int:rid>/session/checkin")
    @login_required
    def checkin_session(rid):
        req = db.get_request(rid)
        if not req or g.me.id not in (req.sender_id, req.receiver_id):
            return fail("Request not found.", 404)
        session = db.get_tutor_session(rid)
        if not session:
            return fail("No tutoring session has been scheduled for this exchange yet.", 404)
        d = request.get_json(silent=True) or {}
        try:
            lat = parse_coord(d.get("lat"), -90.0, 90.0)
            lng = parse_coord(d.get("lng"), -180.0, 180.0)
        except ValueError as err:
            return fail(str(err))
        db.checkin_tutor_session(rid, g.me.id == req.sender_id, lat, lng)
        other_id = req.receiver_id if g.me.id == req.sender_id else req.sender_id
        db.add_notification(other_id, "session_checkin", g.me.name, session["location_name"])
        return jsonify(enrich_request(req, g.me.id))


    @app.get("/api/messages")
    @login_required
    def threads():
        out = []
        for t in db.list_threads(g.me.id):
            partner = db.get_student(t["partner_id"])
            if partner:
                out.append({**t, "partner": public(partner)})
        return jsonify(out)

    @app.get("/api/messages/<int:partner_id>")
    @login_required
    def thread(partner_id):
        partner = db.get_student(partner_id)
        if not partner or partner.id == g.me.id:
            return fail("We couldn't find that student.", 404)
        return jsonify({"partner": public(partner), "messages": db.get_thread(g.me.id, partner_id)})

    @app.post("/api/messages")
    @login_required
    def send_message():
        d = request.get_json(silent=True) or {}
        other, body = db.get_student(d.get("receiver_id")), (d.get("body") or "").strip()
        if not other or other.id == g.me.id:
            return fail("Choose who you want to message.")
        if not body:
            return fail("Write a message before sending.")
        if len(body) > 2000:
            return fail("That message is too long. Keep it under 2000 characters.")
        db.add_message(g.me.id, other.id, body)
        db.add_notification(g.me.id, "message_sent", other.name, is_read=1)
        return jsonify({"partner": public(other), "messages": db.get_thread(g.me.id, other.id)}), 201

    @app.get("/api/search")
    @login_required
    def search():
        q = request.args.get("q", "").strip().lower()
        people = [public(s) for s in db.list_students()
                  if q and s.id != g.me.id and q in s.name.lower()][:5]
        return jsonify({"people": people, "skills": db.list_offerings(q)[:8] if q else []})


    @app.post("/api/auth/admin/login")
    def admin_login():
        data = request.get_json(silent=True) or {}
        username = (data.get("username") or "").strip()
        password = data.get("password") or ""
        creator_key = (data.get("creator_key") or "").strip()
        sole = db.get_sole_admin()
        admin = db.get_admin(username)
        if not sole or not admin or admin.id != sole.id:
            return fail("Invalid Creator Admin credentials.", 401)
        if not admin.check_password(password) or not admin.check_creator_key(creator_key):
            return fail("Invalid Creator Admin credentials or Creator Access Key.", 401)
        token = secrets.token_hex(24)
        db.add_admin_session(token, admin.id)
        return jsonify({"token": token, "role": "admin", "user": admin.to_dict()})

    @app.post("/api/auth/admin/logout")
    @admin_required
    def admin_logout():
        db.remove_admin_session(bearer())
        return jsonify({"ok": True})

    @app.get("/api/admin/me")
    @admin_required
    def admin_me():
        return jsonify(g.admin.to_dict())

    @app.get("/api/admin/overview")
    @admin_required
    def admin_overview():
        students = db.list_students()
        reqs = db.list_all_requests()
        return jsonify({
            "admin": g.admin.to_dict(),
            "stats": g.admin.view_reports(db),
            "users": [s.to_dict() for s in students],
            "requests": [r.to_dict() for r in reqs],
            "categories": CATEGORIES,
        })

    @app.get("/api/admin/users")
    @admin_required
    def admin_users():
        return jsonify([s.to_dict() for s in db.list_students()])

    @app.put("/api/admin/users/<int:sid>")
    @admin_required
    def admin_update_user(sid):
        target = db.get_student(sid)
        if not target:
            return fail("Student not found.", 404)
        d = request.get_json(silent=True) or {}
        name = (d.get("name") if d.get("name") is not None else target.name).strip()
        username = (d.get("username") if d.get("username") is not None else target.username).strip().lower()
        email = (d.get("email") if d.get("email") is not None else target.email).strip().lower()
        course = (d.get("course") if d.get("course") is not None else target.course).strip()
        year = (d.get("year") if d.get("year") is not None else target.year).strip()
        bio = (d.get("bio") if d.get("bio") is not None else target.bio).strip()
        online = bool(d.get("online")) if "online" in d else target.online

        if not name or "@" not in email:
            return fail("Enter a valid full name and email address.")
        if not re.fullmatch(r"[a-z0-9_.]{3,20}", username):
            return fail("Username needs 3 to 20 letters, numbers, dots or underscores.")
        other_u = db.get_student_by_login(username)
        if (other_u and other_u.id != sid) or db.get_admin(username):
            return fail("That username is already in use.", 409)
        other_e = db.get_student_by_email(email)
        if (other_e and other_e.id != sid) or db.get_admin(email):
            return fail("That email is already in use.", 409)

        new_pw = d.get("new_password") or ""
        if new_pw:
            if len(new_pw) < 6:
                return fail("New password needs at least 6 characters.")
            db.save_password(sid, new_pw)

        if d.get("remove_avatar") and target.avatar:
            old = target.avatar
            db.set_avatar(sid, "")
            if os.path.basename(old) == old:
                try: os.remove(os.path.join(upload_dir, old))
                except OSError: pass

        updated = db.admin_update_student(sid, name, username, email, course, year, bio, online)
        return jsonify(updated.to_dict())

    @app.post("/api/admin/users/<int:sid>/skills")
    @admin_required
    def admin_add_user_skill(sid):
        if not db.get_student(sid):
            return fail("Student not found.", 404)
        d = request.get_json(silent=True) or {}
        name, category = (d.get("name") or "").strip(), d.get("category")
        if not name or category not in CATEGORIES:
            return fail("Enter a skill name and choose a valid category.")
        if d.get("mode") not in ("teach", "learn"):
            return fail("Choose teach or learn.")
        try:
            Skill(0, name, category, d.get("level", "Beginner"))
        except ValueError as err:
            return fail(str(err))
        db.add_skill_entry(sid, name, category, d.get("level", "Beginner"), d["mode"])
        return jsonify(db.get_student(sid).to_dict()), 201

    @app.delete("/api/admin/users/<int:sid>/skills/<mode>/<int:entry_id>")
    @admin_required
    def admin_remove_user_skill(sid, mode, entry_id):
        if not db.get_student(sid):
            return fail("Student not found.", 404)
        if mode not in ("teach", "learn"):
            return fail("Unknown skill type.")
        db.remove_skill_entry(sid, mode, entry_id)
        return jsonify(db.get_student(sid).to_dict())

    @app.delete("/api/admin/users/<int:sid>")
    @admin_required
    def admin_delete_user(sid):
        if not db.get_student(sid):
            return fail("Student not found.", 404)
        old = db.admin_delete_student(sid)
        if old and os.path.basename(old) == old:
            try: os.remove(os.path.join(upload_dir, old))
            except OSError: pass
        return jsonify({"ok": True})

    @app.put("/api/admin/requests/<int:rid>")
    @admin_required
    def admin_update_request(rid):
        d = request.get_json(silent=True) or {}
        status = (d.get("status") or "").strip().lower()
        if status not in ("pending", "accepted", "rejected", "cancelled", "completed"):
            return fail("Invalid status.")
        req = db.get_request(rid)
        if not req:
            return fail("Request not found.", 404)
        updated = db.admin_set_request_status(rid, status)
        return jsonify(updated.to_dict())

    @app.put("/api/admin/account")
    @admin_required
    def admin_update_account():
        d = request.get_json(silent=True) or {}
        name = (d.get("name") or "").strip()
        email = (d.get("email") or "").strip().lower()
        username = (d.get("username") or "").strip().lower()
        if not name or "@" not in email:
            return fail("Enter a valid name and email.")
        if not re.fullmatch(r"[a-z0-9_.]{3,24}", username):
            return fail("Username needs 3 to 24 letters, numbers, dots or underscores.")
        if db.username_taken(username) or db.get_student_by_email(email):
            return fail("Username or email conflicts with an existing student account.", 409)
        updated = db.update_admin_account(g.admin.id, name, email, username)
        return jsonify(updated.to_dict())

    @app.put("/api/admin/security")
    @admin_required
    def admin_update_security():
        d = request.get_json(silent=True) or {}
        if not g.admin.check_password(d.get("current_password") or ""):
            return fail("Current Creator Admin password is incorrect.", 403)
        new_pw = d.get("new_password") or ""
        new_key = (d.get("new_creator_key") or "").strip()
        if not new_pw and not new_key:
            return fail("Enter a new password or a new Creator Access Key to update.")
        if new_pw:
            if len(new_pw) < 8:
                return fail("Admin password needs at least 8 characters.")
            if new_pw != d.get("confirm_password"):
                return fail("The two new passwords do not match.")
            db.update_admin_password(g.admin.id, new_pw)
        if new_key:
            if len(new_key) < 6:
                return fail("Creator Access Key needs at least 6 characters.")
            db.update_admin_creator_key(g.admin.id, new_key)
        return jsonify({"ok": True})

    @app.get("/api/admin/report")
    def report():
        admin = db.session_admin(bearer())
        if not admin:
            admin = db.get_admin(request.args.get("username", ""))
            if not admin or not admin.check_password(request.args.get("password", "")):
                return fail("Admin login required.", 401)
        return jsonify({"info": admin.show_info(), "report": admin.view_reports(db)})

    @app.get("/api/health")
    def health():
        return jsonify({"ok": True})

    @app.get("/", defaults={"path": ""})
    @app.get("/<path:path>")
    def serve_frontend(path):
        if path == "api" or path.startswith("api/"):
            return fail("Not found.", 404)
        if not os.path.isdir(FRONTEND_DIST):
            return fail("Frontend build not found. Run 'npm run build' in frontend/.", 404)
        if path:
            candidate = os.path.abspath(os.path.join(FRONTEND_DIST, path))
            if os.path.commonpath([FRONTEND_DIST, candidate]) == FRONTEND_DIST and os.path.isfile(candidate):
                return send_from_directory(FRONTEND_DIST, path)
        return send_from_directory(FRONTEND_DIST, "index.html")

    @app.errorhandler(413)
    def too_big(_err):
        return fail("That photo is too big. Please pick one under 2 MB.", 413)

    @app.errorhandler(Exception)
    def on_error(err):
        if isinstance(err, HTTPException):
            return fail(err.description, err.code)
        app.logger.exception(err)
        return fail("The server hit an error. Check the Python terminal for details.", 500)

    return app


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    host = "0.0.0.0" if os.environ.get("PORT") else "127.0.0.1"
    create_app().run(host=host, port=port, debug=not os.environ.get("PORT"))
