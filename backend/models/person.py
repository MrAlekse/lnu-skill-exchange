"""Person hierarchy.

OOP concepts shown here
-----------------------
* Constructor     : every class builds itself in __init__ and Student/Admin call super().__init__().
* Encapsulation   : passwords live in a private Credentials object (self.__credentials);
                    outside code can only call check_password().
* Inheritance     : Student and Admin inherit id / name / email from Person.
* Polymorphism    : show_info() and to_dict() are declared on Person and overridden differently
                    in Student and Admin.
"""
from abc import ABC, abstractmethod
import hashlib
import hmac
import os


class Credentials:
    """Encapsulates a salted PBKDF2 hash. The plain password is never stored."""

    def __init__(self, stored_hash: str):
        self.__stored = stored_hash                      # private attribute

    @staticmethod
    def hash_password(password: str, salt: str | None = None) -> str:
        salt = salt or os.urandom(16).hex()
        digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 120_000)
        return f"{salt}${digest.hex()}"

    def verify(self, password: str) -> bool:
        salt = self.__stored.split("$")[0]
        return hmac.compare_digest(self.hash_password(password, salt), self.__stored)

    def export(self) -> str:
        return self.__stored


class Person(ABC):
    """Abstract parent: the data every user of the system shares."""

    def __init__(self, person_id: int | None, name: str, email: str):
        self._id = person_id
        self._name = name
        self._email = email

    @property
    def id(self):
        return self._id

    @property
    def name(self):
        return self._name

    @property
    def email(self):
        return self._email

    @abstractmethod
    def show_info(self) -> str:
        """Each subclass describes itself differently (polymorphism)."""

    @abstractmethod
    def to_dict(self) -> dict:
        """Public, JSON-safe view of the object (never includes the password)."""


class Student(Person):
    def __init__(self, person_id, name, email, password_hash, course="", year="",
                 bio="", avatar="", online=False, teach_skills=None, learn_goals=None, username=""):
        super().__init__(person_id, name, email)             # constructor chaining
        self.username = username
        self.__credentials = Credentials(password_hash)      # private
        self.course = course
        self.year = year
        self.bio = bio
        self.avatar = avatar
        self.online = bool(online)
        self.teach_skills = list(teach_skills or [])         # list[TeachingSkill]
        self.learn_goals = list(learn_goals or [])           # list[LearningGoal]

    # ---- encapsulated password handling -------------------------------------------------
    def check_password(self, password: str) -> bool:
        return self.__credentials.verify(password)

    def password_hash(self) -> str:
        return self.__credentials.export()

    # ---- behaviour -----------------------------------------------------------------------
    @property
    def program(self) -> str:
        """Short label such as 'BSIT' shown under the name."""
        return self.course

    def profile_checklist(self) -> dict:
        return {
            "Basic info": bool(self._name and self._email),
            "Course and year": bool(self.course and self.year),
            "Bio": bool(self.bio.strip()),
            "Profile photo": bool(self.avatar),
            "A skill you teach": bool(self.teach_skills),
            "A skill you want to learn": bool(self.learn_goals),
        }

    def profile_progress(self) -> int:
        checks = self.profile_checklist()
        return round(100 * sum(checks.values()) / len(checks))

    def update_profile(self, **fields):
        # The photo is changed only through the upload route, which checks that it is a real PNG or JPEG.
        for key in ("course", "year", "bio"):
            if key in fields and fields[key] is not None:
                setattr(self, key, str(fields[key]).strip())

    def show_info(self) -> str:
        teach = ", ".join(s.name for s in self.teach_skills) or "nothing yet"
        return f"Student {self._name} ({self.course} {self.year}) teaches: {teach}"

    def to_dict(self) -> dict:
        return {
            "id": self._id, "name": self._name, "email": self._email, "username": self.username,
            "course": self.course, "year": self.year, "bio": self.bio,
            "avatar": f"/api/uploads/{self.avatar}" if self.avatar else "", "online": self.online,
            "teach": [s.to_dict() for s in self.teach_skills],
            "learn": [s.to_dict() for s in self.learn_goals],
            "profile_progress": self.profile_progress(),
        }


class Admin(Person):
    """Sole System Creator administrator account.
    Encapsulates both the salted password hash and the creator-only access key hash."""

    def __init__(self, person_id, name, email, username, password_hash, creator_key_hash=""):
        super().__init__(person_id, name, email)
        self.username = username
        self.__credentials = Credentials(password_hash)
        self.__creator_key = Credentials(creator_key_hash) if creator_key_hash else None

    def check_password(self, password: str) -> bool:
        return self.__credentials.verify(password)

    def check_creator_key(self, key: str) -> bool:
        if not self.__creator_key:
            return True
        return self.__creator_key.verify(key)

    def view_reports(self, database) -> dict:
        return database.get_stats()

    def show_info(self) -> str:
        return f"Creator Administrator {self.username} <{self._email}>"

    def to_dict(self) -> dict:
        return {
            "id": self._id,
            "name": self._name,
            "email": self._email,
            "username": self.username,
            "role": "admin",
            "is_creator": True,
        }
