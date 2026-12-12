# LNU Skill Exchange

Student skill-exchange web app. **Python (Flask + SQLite) backend built with OOP**, **React + Tailwind CSS frontend**.
Leyte Normal University. Based on the *Campus Student Skill Exchange System* proposal (classes, matching formula, tables).

## Run it

Backend (terminal 1):

    cd backend
    pip install -r requirements.txt
    python test_oop.py        # optional: checks the OOP rules and the API
    python app.py             # http://127.0.0.1:5000  (creates skillbridge.db and demo data)

Frontend (terminal 2):

    cd frontend
    npm install
    npm run dev               # http://localhost:5173

There is no demo login. Open the page, choose **Sign up** (full name, username, LNU email, password and
password confirmation), tick the box to accept the Terms and Conditions, and you are signed in. A few sample classmates are added on first start so
Explore and Find a Match have people in them; they cannot be logged into. To start with an empty database
set `LNU_SEED_SAMPLES=0` before the first run. Delete `backend/lnu_skill_exchange.db` to reset everything
(the old `skillbridge.db` from the first version is no longer used and can be deleted).

Animations use GSAP + ScrollTrigger (`frontend/src/motion.jsx`) and respect the reduced-motion setting.
The login background is a canvas network (`components/NetworkBackground.jsx`) that reacts to the cursor and clicks.

## What changed in v2.0

* **LNU SIMS-inspired UI (Light & Dark Mode).** Clean full-width top header, left sidebar with blue (light) / warm amber (dark) circular icon badges, midnight mountain greeting banner, 4 KPI stat cards, Profile Update Status checklist cards, and charcoal obsidian dark mode.
* **Interactive LNU Building Login Page.** Split royal-blue / form card centered over the LNU main building architectural line-art background (`/img/lnu-building-bg.png`) with pointer-tracked 3D parallax, glowing cursor blueprint spotlight reveal, and interactive canvas nodes & click ripples.
* **Single Creator-Only Admin Account.** Strictly one (1) Administrator account is enforced in SQLite and accessible exclusively by the System Creator using Username + Password + Creator Access Key:
  * Default Username: `creator_admin` (or env `LNU_ADMIN_USERNAME`)
  * Default Password: `LNUCreator@2026!` (or env `LNU_ADMIN_PASSWORD`)
  * Default Creator Access Key: `LNU-CREATOR-ONLY-2026` (or env `LNU_CREATOR_KEY`)
  * Log in via **Login as Creator Admin** on the login page to edit any user's profile data, skills, photos, or passwords, moderate requests, and immediately rotate your password and Creator Access Key under **Creator Security**.
* **Updated Terms and Conditions.** Explicitly discloses the single Creator-only Administrator account and its authority to view, edit, or manage user data.

## Previous updates

* **Cancel request works.** The backend shared one SQLite connection between threads, so when the page sent
  a few requests at once (cancel + refresh) one crashed and the list came back empty. The database now uses a lock.
  You can cancel from Requests, Find a Partner, the dashboard and a student's profile, with an "Are you sure?" box.
* **Messaging works.** You can now start a new chat (New chat button, or Message on any profile, match or request),
  messages refresh every few seconds, and a refresh keeps the open chat.
* **Settings works.** Light / dark / automatic theme, bigger text, change name and email, change password, log out.
* **Ella Mendoza removed** from the sample students, and deleted from older databases on start.
* **Refresh keeps your page.** The current page is in the address bar (for example `#/messages?with=3`), so a
  refresh, Back and Forward all stay where you were. Logins are stored in the database, so restarting the Python
  server no longer logs everyone out.
* **Sign up** needs the Terms and Conditions box ticked (checked on the server too), and shows live
  "Passwords match / do not match" feedback for the confirm-password field.
* **Profile photo**: add, change or remove. Only PNG and JPEG up to 2 MB (checked by file content on the server).
  Photos are saved in `backend/uploads/`.
* **View profile**: tap any name or photo to see that student's profile, match score, skills, and Request / Message buttons.
  "View my profile" in the account menu shows how others see you.
* **Dark mode**: moon/sun button in the top bar or Settings > Appearance. Remembered on this browser.
* **Phone friendly**: bottom tab bar, slide-in menu, one-column layouts, full-screen chat, large tap targets.
* **Friendlier wording** for non-technical users: plain labels, step-by-step "My Skills" form, helpful empty states,
  confirmations before anything is removed, clearer status names (Waiting for reply, Accepted, Declined, Cancelled).

## Where the four OOP concepts are

| Concept | File | What to point at |
|---|---|---|
| Constructor | `models/*.py` | Every class builds itself in `__init__`; `Student` calls `super().__init__()` |
| Encapsulation | `models/person.py`, `skill.py`, `exchange.py` | Private `__credentials`, `__level`, `__status`; changed only through methods |
| Inheritance | `models/person.py`, `skill.py`, `notification.py` | `Student`/`Admin` extend `Person`; `TeachingSkill`/`LearningGoal` extend `Skill` |
| Polymorphism | `show_info()`, `badge()`, `Notification.text()` | Same call, different result per subclass |
| Abstraction | `services/database.py`, `services/matcher.py` | SQL and the 40/40/20 formula are hidden behind simple methods |

## Folder map

    backend/
      app.py               Flask routes (thin)
      seed.py              demo students, requests, messages
      models/              Person, Student, Admin, Skill, ExchangeRequest, Notification
      services/            Database (SQLite), SkillMatcher
      uploads/             profile photos (created on first upload)
      test_oop.py
    frontend/
      src/App.jsx          shell, navigation, toasts, confirm boxes
      src/router.js        keeps the current page in the address bar (#/page?...)
      src/theme.js         light / dark / automatic theme and bigger text
      src/pages/           Dashboard, Explore, OfferSkill, FindMatch, Requests, Messages, Profile, StudentProfile,
                           Settings, Login (log in + sign up), Terms
      src/components/      Sidebar, TopBar, shared UI
      public/img/hero.jpg     dashboard banner image

## If login says "Can't reach the Python server"

1. Keep the backend terminal open and running `python app.py`. It must print `Running on http://127.0.0.1:5000`.
2. Open http://127.0.0.1:5000/api/health in your browser. You should see `{"ok": true}`.
3. If port 5000 is busy, run the backend with another port (`flask --app app run --port 5001`) and change the
   proxy target in `frontend/vite.config.js` to `http://127.0.0.1:5001`, then restart `npm run dev`.
