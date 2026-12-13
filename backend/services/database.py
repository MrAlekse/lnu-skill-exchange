"""Database hides every SQL statement (abstraction). The rest of the app calls simple methods."""
import os
import sqlite3
import threading
from datetime import datetime, timezone

from models import (Student, Admin, Credentials, TeachingSkill, LearningGoal,
                    ExchangeRequest, Notification)

CATEGORIES = ["Programming", "Design", "Languages", "Business",
              "Multimedia", "Academic", "Life Skills", "Others"]

# Single Creator Admin defaults (can be overridden via environment variables or changed in Admin Settings)
DEFAULT_CREATOR_NAME = os.environ.get("LNU_ADMIN_NAME", "System Creator")
DEFAULT_CREATOR_EMAIL = os.environ.get("LNU_ADMIN_EMAIL", "creator@lnu.edu.ph")
DEFAULT_CREATOR_USERNAME = os.environ.get("LNU_ADMIN_USERNAME", "admin")
DEFAULT_CREATOR_PASSWORD = os.environ.get("LNU_ADMIN_PASSWORD", "admin123")
DEFAULT_CREATOR_KEY = os.environ.get("LNU_CREATOR_KEY", "adminlnu")

SCHEMA_SQLITE = """
CREATE TABLE IF NOT EXISTS students(
  student_id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, username TEXT UNIQUE NOT NULL, email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL, course TEXT DEFAULT '', year TEXT DEFAULT '', bio TEXT DEFAULT '',
  profile_picture TEXT DEFAULT '', online INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS admins(
  admin_id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT UNIQUE, username TEXT UNIQUE,
  password TEXT, creator_key TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS skills(
  skill_id INTEGER PRIMARY KEY AUTOINCREMENT, skill_name TEXT UNIQUE NOT NULL, category TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS student_skills(
  id INTEGER PRIMARY KEY AUTOINCREMENT, student_id INTEGER, skill_id INTEGER, level TEXT,
  UNIQUE(student_id, skill_id));
CREATE TABLE IF NOT EXISTS learning_goals(
  id INTEGER PRIMARY KEY AUTOINCREMENT, student_id INTEGER, skill_id INTEGER, preferred_level TEXT,
  UNIQUE(student_id, skill_id));
CREATE TABLE IF NOT EXISTS exchange_requests(
  request_id INTEGER PRIMARY KEY AUTOINCREMENT, sender_id INTEGER, receiver_id INTEGER,
  skill_offered TEXT, skill_wanted TEXT, status TEXT DEFAULT 'pending', date_sent TEXT);
CREATE TABLE IF NOT EXISTS notifications(
  notif_id INTEGER PRIMARY KEY AUTOINCREMENT, student_id INTEGER, kind TEXT, actor_name TEXT,
  skill TEXT DEFAULT '', is_read INTEGER DEFAULT 0, date_created TEXT);
CREATE TABLE IF NOT EXISTS messages(
  message_id INTEGER PRIMARY KEY AUTOINCREMENT, sender_id INTEGER, receiver_id INTEGER,
  body TEXT, is_read INTEGER DEFAULT 0, date_sent TEXT);
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY, student_id INTEGER NOT NULL, created TEXT);
CREATE TABLE IF NOT EXISTS admin_sessions(
  token TEXT PRIMARY KEY, admin_id INTEGER NOT NULL, created TEXT);
CREATE TABLE IF NOT EXISTS media(
  filename TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL, created TEXT);
"""

SCHEMA_PG = [
    """CREATE TABLE IF NOT EXISTS students(
      student_id SERIAL PRIMARY KEY, name TEXT NOT NULL, username TEXT UNIQUE NOT NULL, email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL, course TEXT DEFAULT '', year TEXT DEFAULT '', bio TEXT DEFAULT '',
      profile_picture TEXT DEFAULT '', online INTEGER DEFAULT 0)""",
    """CREATE TABLE IF NOT EXISTS admins(
      admin_id SERIAL PRIMARY KEY, name TEXT, email TEXT UNIQUE, username TEXT UNIQUE,
      password TEXT, creator_key TEXT DEFAULT '')""",
    """CREATE TABLE IF NOT EXISTS skills(
      skill_id SERIAL PRIMARY KEY, skill_name TEXT UNIQUE NOT NULL, category TEXT NOT NULL)""",
    """CREATE TABLE IF NOT EXISTS student_skills(
      id SERIAL PRIMARY KEY, student_id INTEGER, skill_id INTEGER, level TEXT,
      UNIQUE(student_id, skill_id))""",
    """CREATE TABLE IF NOT EXISTS learning_goals(
      id SERIAL PRIMARY KEY, student_id INTEGER, skill_id INTEGER, preferred_level TEXT,
      UNIQUE(student_id, skill_id))""",
    """CREATE TABLE IF NOT EXISTS exchange_requests(
      request_id SERIAL PRIMARY KEY, sender_id INTEGER, receiver_id INTEGER,
      skill_offered TEXT, skill_wanted TEXT, status TEXT DEFAULT 'pending', date_sent TEXT)""",
    """CREATE TABLE IF NOT EXISTS notifications(
      notif_id SERIAL PRIMARY KEY, student_id INTEGER, kind TEXT, actor_name TEXT,
      skill TEXT DEFAULT '', is_read INTEGER DEFAULT 0, date_created TEXT)""",
    """CREATE TABLE IF NOT EXISTS messages(
      message_id SERIAL PRIMARY KEY, sender_id INTEGER, receiver_id INTEGER,
      body TEXT, is_read INTEGER DEFAULT 0, date_sent TEXT)""",
    """CREATE TABLE IF NOT EXISTS sessions(
      token TEXT PRIMARY KEY, student_id INTEGER NOT NULL, created TEXT)""",
    """CREATE TABLE IF NOT EXISTS admin_sessions(
      token TEXT PRIMARY KEY, admin_id INTEGER NOT NULL, created TEXT)""",
    """CREATE TABLE IF NOT EXISTS media(
      filename TEXT PRIMARY KEY, mime TEXT NOT NULL, data BYTEA NOT NULL, created TEXT)""",
]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _is_pg_url(val: str) -> bool:
    return isinstance(val, str) and val.startswith(("postgres://", "postgresql://"))


class Database:
    def __init__(self, path="lnu_skill_exchange.db"):
        self._path = path
        self._is_pg = _is_pg_url(path)
        self._lock = threading.RLock()
        if self._is_pg:
            self._pg_connect()
            with self._lock:
                with self._conn.cursor() as cur:
                    for stmt in SCHEMA_PG:
                        cur.execute(stmt)
                self._conn.commit()
        else:
            self._conn = sqlite3.connect(path, check_same_thread=False)
            self._conn.row_factory = sqlite3.Row
            self._conn.executescript(SCHEMA_SQLITE)
            cols = [r["name"] for r in self._conn.execute("PRAGMA table_info(admins)").fetchall()]
            if "creator_key" not in cols:
                self._conn.execute("ALTER TABLE admins ADD COLUMN creator_key TEXT DEFAULT ''")
            self._conn.commit()

    def _pg_connect(self):
        import psycopg
        from psycopg.rows import dict_row
        dsn = self._path.replace("postgres://", "postgresql://", 1) if self._path.startswith("postgres://") else self._path
        self._conn = psycopg.connect(dsn, row_factory=dict_row, autocommit=False)

    def _pg_exec(self, sql, args, fetch="none"):
        sql_pg = sql.replace("?", "%s")
        for attempt in range(2):
            try:
                if getattr(self._conn, "closed", False):
                    self._pg_connect()
                with self._conn.cursor() as cur:
                    cur.execute(sql_pg, args)
                    if fetch == "all":
                        return cur.fetchall()
                    if fetch == "one":
                        return cur.fetchone()
                    res = cur.fetchone() if fetch == "returning" else None
                self._conn.commit()
                return res
            except Exception as exc:
                try:
                    if not getattr(self._conn, "closed", True):
                        self._conn.rollback()
                except Exception:
                    pass
                if attempt == 0 and ("closed" in str(exc).lower() or "connection" in str(exc).lower() or "ssl" in str(exc).lower()):
                    self._pg_connect()
                    continue
                raise

    # ---- tiny private helpers -----------------------------------------------------------
    def _all(self, sql, args=()):
        with self._lock:
            if self._is_pg:
                return self._pg_exec(sql, args, fetch="all")
            return self._conn.execute(sql, args).fetchall()

    def _one(self, sql, args=()):
        with self._lock:
            if self._is_pg:
                return self._pg_exec(sql, args, fetch="one")
            return self._conn.execute(sql, args).fetchone()

    def _run(self, sql, args=(), returning=None):
        with self._lock:
            if self._is_pg:
                if returning:
                    row = self._pg_exec(f"{sql} RETURNING {returning}", args, fetch="returning")
                    return row[returning] if row else None
                self._pg_exec(sql, args, fetch="none")
                return None
            cur = self._conn.execute(sql, args)
            self._conn.commit()
            return cur.lastrowid

    def is_empty(self) -> bool:
        return self._one("SELECT COUNT(*) c FROM students")["c"] == 0

    # ---- students -----------------------------------------------------------------------
    def _hydrate(self, row) -> Student:
        sid = row["student_id"]
        teach = [TeachingSkill(r["skill_id"], r["skill_name"], r["category"], r["level"], r["id"])
                 for r in self._all(
                     "SELECT ss.id, s.skill_id, s.skill_name, s.category, ss.level FROM student_skills ss "
                     "JOIN skills s ON s.skill_id = ss.skill_id WHERE ss.student_id=? ORDER BY ss.id", (sid,))]
        learn = [LearningGoal(r["skill_id"], r["skill_name"], r["category"], r["preferred_level"], r["id"])
                 for r in self._all(
                     "SELECT lg.id, s.skill_id, s.skill_name, s.category, lg.preferred_level FROM learning_goals lg "
                     "JOIN skills s ON s.skill_id = lg.skill_id WHERE lg.student_id=? ORDER BY lg.id", (sid,))]
        return Student(sid, row["name"], row["email"], row["password"], row["course"], row["year"],
                       row["bio"], row["profile_picture"], row["online"], teach, learn, row["username"])

    def add_student(self, name, username, email, password, course="", year="", bio="", avatar="", online=0) -> Student:
        sid = self._run(
            "INSERT INTO students(name,username,email,password,course,year,bio,profile_picture,online) VALUES(?,?,?,?,?,?,?,?,?)",
            (name, username.lower(), email.lower(), Credentials.hash_password(password), course, year, bio, avatar, online),
            returning="student_id")
        return self.get_student(sid)

    def get_student(self, sid):
        row = self._one("SELECT * FROM students WHERE student_id=?", (sid,))
        return self._hydrate(row) if row else None

    def get_student_by_login(self, who):
        """Find a student by username or by email."""
        row = self._one("SELECT * FROM students WHERE username=? OR email=?", (who.strip().lower(),) * 2)
        return self._hydrate(row) if row else None

    def username_taken(self, username) -> bool:
        return bool(self._one("SELECT 1 FROM students WHERE username=?", (username.lower(),)))

    def get_student_by_email(self, email):
        row = self._one("SELECT * FROM students WHERE email=?", (email.lower(),))
        return self._hydrate(row) if row else None

    def list_students(self):
        return [self._hydrate(r) for r in self._all("SELECT * FROM students ORDER BY student_id")]

    def save_profile(self, student: Student):
        self._run("UPDATE students SET course=?, year=?, bio=?, profile_picture=? WHERE student_id=?",
                  (student.course, student.year, student.bio, student.avatar, student.id))

    def set_avatar(self, student_id, filename):
        self._run("UPDATE students SET profile_picture=? WHERE student_id=?", (filename, student_id))

    # ---- persistent media storage (profile photos survive container restarts) -------------
    def save_media(self, filename, mime, data: bytes):
        self._run(
            "INSERT INTO media(filename, mime, data, created) VALUES(?,?,?,?) "
            "ON CONFLICT(filename) DO UPDATE SET mime=excluded.mime, data=excluded.data, created=excluded.created",
            (filename, mime, bytes(data), now_iso()))

    def get_media(self, filename):
        row = self._one("SELECT mime, data FROM media WHERE filename=?", (filename,))
        if not row:
            return None
        return row["mime"], bytes(row["data"])

    def delete_media(self, filename):
        if filename:
            self._run("DELETE FROM media WHERE filename=?", (filename,))

    def save_account(self, student_id, name, email):
        self._run("UPDATE students SET name=?, email=? WHERE student_id=?", (name, email.lower(), student_id))

    def save_password(self, student_id, password):
        self._run("UPDATE students SET password=? WHERE student_id=?",
                  (Credentials.hash_password(password), student_id))

    def remove_sample_student(self, username, email):
        """Deletes a sample classmate (and everything linked to them) from databases made by older versions."""
        row = self._one("SELECT student_id, name FROM students WHERE username=? AND email=?", (username, email))
        if not row:
            return None
        sid = row["student_id"]
        self._run("DELETE FROM notifications WHERE actor_name=?", (row["name"],))
        self._run("DELETE FROM student_skills WHERE student_id=?", (sid,))
        self._run("DELETE FROM learning_goals WHERE student_id=?", (sid,))
        self._run("DELETE FROM exchange_requests WHERE sender_id=? OR receiver_id=?", (sid, sid))
        self._run("DELETE FROM messages WHERE sender_id=? OR receiver_id=?", (sid, sid))
        self._run("DELETE FROM sessions WHERE student_id=?", (sid,))
        self._run("DELETE FROM students WHERE student_id=?", (sid,))
        return sid

    # ---- login sessions (kept in the database so a server restart does not log everyone out) ----
    def add_session(self, token, student_id):
        self._run("INSERT INTO sessions(token, student_id, created) VALUES(?,?,?)", (token, student_id, now_iso()))

    def session_student(self, token):
        row = self._one("SELECT student_id FROM students WHERE student_id=(SELECT student_id FROM sessions WHERE token=?)",
                        (token,)) if token else None
        return self.get_student(row["student_id"]) if row else None

    def remove_session(self, token):
        self._run("DELETE FROM sessions WHERE token=?", (token,))

    def add_admin(self, name, email, username, password, creator_key=""):
        if self._one("SELECT COUNT(*) c FROM admins")["c"] >= 1:
            raise ValueError("Only one Creator Admin account is permitted in this system.")
        key_hash = Credentials.hash_password(creator_key) if creator_key else ""
        self._run("INSERT INTO admins(name,email,username,password,creator_key) VALUES(?,?,?,?,?)",
                  (name, email.lower(), username.lower(), Credentials.hash_password(password), key_hash))

    def ensure_creator_admin(self):
        """Enforces strictly ONE creator-only admin account in the database."""
        rows = self._all("SELECT * FROM admins ORDER BY admin_id ASC")
        if not rows:
            self.add_admin(DEFAULT_CREATOR_NAME, DEFAULT_CREATOR_EMAIL, DEFAULT_CREATOR_USERNAME,
                           DEFAULT_CREATOR_PASSWORD, DEFAULT_CREATOR_KEY)
            return self.get_sole_admin()
        # Enforce strictly one admin row: remove any accidental extra rows
        if len(rows) > 1:
            keep_id = rows[0]["admin_id"]
            self._run("DELETE FROM admins WHERE admin_id != ?", (keep_id,))
        sole = rows[0]
        # Upgrade legacy seeded default admin rows to the current Creator Admin defaults
        if sole["username"] == "creator_admin" or (sole["username"] == "admin" and not (sole["creator_key"] or "")):
            self._run(
                "UPDATE admins SET name=?, email=?, username=?, password=?, creator_key=? WHERE admin_id=?",
                (DEFAULT_CREATOR_NAME, DEFAULT_CREATOR_EMAIL.lower(), DEFAULT_CREATOR_USERNAME.lower(),
                 Credentials.hash_password(DEFAULT_CREATOR_PASSWORD),
                 Credentials.hash_password(DEFAULT_CREATOR_KEY), sole["admin_id"]))
        elif not (sole["creator_key"] or ""):
            self._run("UPDATE admins SET creator_key=? WHERE admin_id=?",
                      (Credentials.hash_password(DEFAULT_CREATOR_KEY), sole["admin_id"]))
        return self.get_sole_admin()

    def _to_admin(self, r):
        return Admin(r["admin_id"], r["name"], r["email"], r["username"], r["password"], r["creator_key"] or "")

    def get_sole_admin(self):
        r = self._one("SELECT * FROM admins ORDER BY admin_id ASC LIMIT 1")
        return self._to_admin(r) if r else None

    def get_admin(self, username):
        who = (username or "").strip().lower()
        r = self._one("SELECT * FROM admins WHERE lower(username)=? OR lower(email)=?", (who, who))
        return self._to_admin(r) if r else None

    def add_admin_session(self, token, admin_id):
        self._run("INSERT INTO admin_sessions(token, admin_id, created) VALUES(?,?,?)", (token, admin_id, now_iso()))

    def session_admin(self, token):
        if not token:
            return None
        row = self._one(
            "SELECT a.* FROM admins a JOIN admin_sessions s ON s.admin_id=a.admin_id WHERE s.token=?",
            (token,))
        return self._to_admin(row) if row else None

    def remove_admin_session(self, token):
        self._run("DELETE FROM admin_sessions WHERE token=?", (token,))

    def update_admin_account(self, admin_id, name, email, username):
        self._run("UPDATE admins SET name=?, email=?, username=? WHERE admin_id=?",
                  (name.strip(), email.strip().lower(), username.strip().lower(), admin_id))
        return self.get_sole_admin()

    def update_admin_password(self, admin_id, password):
        self._run("UPDATE admins SET password=? WHERE admin_id=?",
                  (Credentials.hash_password(password), admin_id))

    def update_admin_creator_key(self, admin_id, creator_key):
        self._run("UPDATE admins SET creator_key=? WHERE admin_id=?",
                  (Credentials.hash_password(creator_key), admin_id))

    # ---- creator admin user management ----------------------------------------------------
    def admin_update_student(self, student_id, name, username, email, course, year, bio, online):
        self._run(
            "UPDATE students SET name=?, username=?, email=?, course=?, year=?, bio=?, online=? WHERE student_id=?",
            (name.strip(), username.strip().lower(), email.strip().lower(),
             course.strip(), year.strip(), bio.strip(), 1 if online else 0, student_id))
        return self.get_student(student_id)

    def admin_delete_student(self, student_id):
        row = self._one("SELECT student_id, name, profile_picture FROM students WHERE student_id=?", (student_id,))
        if not row:
            return None
        avatar = row["profile_picture"]
        self._run("DELETE FROM notifications WHERE student_id=? OR actor_name=?", (student_id, row["name"]))
        self._run("DELETE FROM student_skills WHERE student_id=?", (student_id,))
        self._run("DELETE FROM learning_goals WHERE student_id=?", (student_id,))
        self._run("DELETE FROM exchange_requests WHERE sender_id=? OR receiver_id=?", (student_id, student_id))
        self._run("DELETE FROM messages WHERE sender_id=? OR receiver_id=?", (student_id, student_id))
        self._run("DELETE FROM sessions WHERE student_id=?", (student_id,))
        self._run("DELETE FROM students WHERE student_id=?", (student_id,))
        if avatar:
            self.delete_media(avatar)
        return avatar

    def list_all_requests(self):
        rows = self._all(self._REQ_SQL + "ORDER BY r.date_sent DESC")
        return [self._to_request(r) for r in rows]

    def admin_set_request_status(self, rid, status):
        self._run("UPDATE exchange_requests SET status=? WHERE request_id=?", (status, rid))
        return self.get_request(rid)

    # ---- skills -------------------------------------------------------------------------
    def _skill_id(self, name, category):
        row = self._one("SELECT skill_id FROM skills WHERE lower(skill_name)=lower(?)", (name,))
        return row["skill_id"] if row else self._run(
            "INSERT INTO skills(skill_name, category) VALUES(?,?)", (name, category), returning="skill_id")

    def add_skill_entry(self, student_id, name, category, level, mode):
        skill_id = self._skill_id(name.strip(), category)
        table, col = (("student_skills", "level") if mode == "teach"
                      else ("learning_goals", "preferred_level"))
        self._run(
            f"INSERT INTO {table}(student_id, skill_id, {col}) VALUES(?,?,?) "
            f"ON CONFLICT(student_id, skill_id) DO UPDATE SET {col}=excluded.{col}",
            (student_id, skill_id, level))

    def remove_skill_entry(self, student_id, mode, entry_id):
        table = "student_skills" if mode == "teach" else "learning_goals"
        self._run(f"DELETE FROM {table} WHERE id=? AND student_id=?", (entry_id, student_id))

    def list_offerings(self, query="", category=""):
        sql = ("SELECT s.skill_name, s.category, ss.level, st.student_id, st.name, st.course, st.online, st.profile_picture avatar "
               "FROM student_skills ss JOIN skills s ON s.skill_id=ss.skill_id "
               "JOIN students st ON st.student_id=ss.student_id WHERE 1=1")
        args = []
        if query:
            sql += " AND (lower(s.skill_name) LIKE ? OR lower(st.name) LIKE ? OR lower(s.category) LIKE ?)"
            args += [f"%{query.lower()}%"] * 3
        if category:
            sql += " AND s.category=?"
            args.append(category)
        return [dict(r) for r in self._all(sql + " ORDER BY s.skill_name, st.name", args)]

    def category_counts(self):
        counts = {r["category"]: r["n"] for r in self._all(
            "SELECT s.category, COUNT(*) n FROM student_skills ss JOIN skills s ON s.skill_id=ss.skill_id GROUP BY s.category")}
        return [{"name": c, "count": counts.get(c, 0)} for c in CATEGORIES]

    # ---- exchange requests ----------------------------------------------------------------
    _REQ_SQL = ("SELECT r.*, a.name sender_name, b.name receiver_name FROM exchange_requests r "
                "JOIN students a ON a.student_id=r.sender_id JOIN students b ON b.student_id=r.receiver_id ")

    @staticmethod
    def _to_request(r) -> ExchangeRequest:
        return ExchangeRequest(r["request_id"], r["sender_id"], r["receiver_id"], r["skill_offered"],
                               r["skill_wanted"], r["status"], r["date_sent"], r["sender_name"], r["receiver_name"])

    def save_request(self, sender_id, receiver_id, offered, wanted, date_sent=None):
        rid = self._run("INSERT INTO exchange_requests(sender_id,receiver_id,skill_offered,skill_wanted,status,date_sent) "
                        "VALUES(?,?,?,?, 'pending', ?)", (sender_id, receiver_id, offered, wanted, date_sent or now_iso()),
                        returning="request_id")
        return self.get_request(rid)

    def get_request(self, rid):
        r = self._one(self._REQ_SQL + "WHERE r.request_id=?", (rid,))
        return self._to_request(r) if r else None

    def update_request_status(self, req: ExchangeRequest):
        self._run("UPDATE exchange_requests SET status=? WHERE request_id=?", (req.status, req.request_id))

    def list_requests(self, student_id):
        rows = self._all(self._REQ_SQL + "WHERE r.sender_id=? OR r.receiver_id=? ORDER BY r.date_sent DESC",
                         (student_id, student_id))
        return [self._to_request(r) for r in rows]

    def pending_between(self, sender_id, receiver_id) -> bool:
        return bool(self.pending_request_id(sender_id, receiver_id))

    def pending_request_id(self, sender_id, receiver_id):
        row = self._one("SELECT request_id FROM exchange_requests WHERE sender_id=? AND receiver_id=? AND status='pending'",
                        (sender_id, receiver_id))
        return row["request_id"] if row else None

    def latest_status_between(self, a, b):
        """Status of the newest request between two students in either direction, or None."""
        row = self._one("SELECT status FROM exchange_requests WHERE (sender_id=? AND receiver_id=?) OR "
                        "(sender_id=? AND receiver_id=?) ORDER BY date_sent DESC LIMIT 1", (a, b, b, a))
        return row["status"] if row else None

    def pending_received_count(self, student_id) -> int:
        return self._one("SELECT COUNT(*) c FROM exchange_requests WHERE receiver_id=? AND status='pending'",
                         (student_id,))["c"]

    # ---- notifications --------------------------------------------------------------------
    def add_notification(self, student_id, kind, actor_name, skill="", created_at=None, is_read=0):
        self._run("INSERT INTO notifications(student_id,kind,actor_name,skill,is_read,date_created) VALUES(?,?,?,?,?,?)",
                  (student_id, kind, actor_name, skill, is_read, created_at or now_iso()))

    def list_notifications(self, student_id, limit=3):
        rows = self._all("SELECT * FROM notifications WHERE student_id=? ORDER BY date_created DESC LIMIT ?",
                         (student_id, limit))
        return [Notification.create(r["kind"], notif_id=r["notif_id"], student_id=r["student_id"],
                                    actor_name=r["actor_name"], skill=r["skill"], is_read=r["is_read"],
                                    created_at=r["date_created"]) for r in rows]

    def unread_notifications(self, student_id) -> int:
        return self._one("SELECT COUNT(*) c FROM notifications WHERE student_id=? AND is_read=0 AND kind!='message_sent'",
                         (student_id,))["c"]

    def mark_notifications_read(self, student_id):
        self._run("UPDATE notifications SET is_read=1 WHERE student_id=?", (student_id,))

    # ---- messages -------------------------------------------------------------------------
    def add_message(self, sender_id, receiver_id, body, date_sent=None, is_read=0):
        self._run("INSERT INTO messages(sender_id,receiver_id,body,is_read,date_sent) VALUES(?,?,?,?,?)",
                  (sender_id, receiver_id, body, is_read, date_sent or now_iso()))

    def unread_messages(self, student_id) -> int:
        return self._one("SELECT COUNT(*) c FROM messages WHERE receiver_id=? AND is_read=0", (student_id,))["c"]

    def list_threads(self, student_id):
        rows = self._all(
            "SELECT m.*, CASE WHEN m.sender_id=? THEN m.receiver_id ELSE m.sender_id END partner_id "
            "FROM messages m WHERE m.sender_id=? OR m.receiver_id=? ORDER BY m.date_sent DESC",
            (student_id, student_id, student_id))
        threads = {}
        for r in rows:
            t = threads.setdefault(r["partner_id"], {"partner_id": r["partner_id"], "last": r["body"],
                                                     "date": r["date_sent"], "unread": 0})
            if r["receiver_id"] == student_id and not r["is_read"]:
                t["unread"] += 1
        return list(threads.values())

    def get_thread(self, student_id, partner_id):
        self._run("UPDATE messages SET is_read=1 WHERE receiver_id=? AND sender_id=?", (student_id, partner_id))
        rows = self._all("SELECT * FROM messages WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?) "
                         "ORDER BY date_sent", (student_id, partner_id, partner_id, student_id))
        return [{"id": r["message_id"], "mine": r["sender_id"] == student_id, "body": r["body"],
                 "date": r["date_sent"]} for r in rows]

    # ---- reports --------------------------------------------------------------------------
    def get_stats(self) -> dict:
        one = lambda sql: self._one(sql)["c"]
        popular = [dict(r) for r in self._all(
            "SELECT s.skill_name name, COUNT(*) wanted FROM learning_goals lg JOIN skills s ON s.skill_id=lg.skill_id "
            "GROUP BY s.skill_id, s.skill_name ORDER BY wanted DESC LIMIT 5")]
        return {"students": one("SELECT COUNT(*) c FROM students"), "skills": one("SELECT COUNT(*) c FROM skills"),
                "pending_requests": one("SELECT COUNT(*) c FROM exchange_requests WHERE status='pending'"),
                "accepted_requests": one("SELECT COUNT(*) c FROM exchange_requests WHERE status='accepted'"),
                "popular_skills": popular}
