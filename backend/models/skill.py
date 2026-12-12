"""Skill hierarchy.

Inheritance   : TeachingSkill and LearningGoal extend Skill.
Polymorphism  : badge() and describe() are overridden, so the UI can treat both the same way.
Encapsulation : the level is private and can only change through update_level().
"""


class Skill:
    LEVELS = ("Beginner", "Intermediate", "Advanced")
    LONG_NAMES = {"Python": "Programming (Python)", "Excel": "Microsoft Excel"}
    role = "skill"

    def __init__(self, skill_id: int, name: str, category: str,
                 level: str = "Beginner", entry_id: int | None = None):
        self.skill_id = skill_id
        self.name = name
        self.category = category
        self.entry_id = entry_id
        self.__level = "Beginner"
        self.update_level(level)

    @property
    def level(self) -> str:
        return self.__level

    @property
    def level_rank(self) -> int:
        return self.LEVELS.index(self.__level)

    def update_level(self, level: str):
        if level not in self.LEVELS:
            raise ValueError(f"Level must be one of {', '.join(self.LEVELS)}")
        self.__level = level

    @property
    def display_name(self) -> str:
        return self.LONG_NAMES.get(self.name, self.name)

    def badge(self) -> str:
        return "Skill"

    def describe(self) -> str:
        return f"{self.name} ({self.level})"

    def to_dict(self) -> dict:
        return {"entry_id": self.entry_id, "skill_id": self.skill_id, "name": self.name,
                "display_name": self.display_name, "category": self.category,
                "level": self.level, "role": self.role, "badge": self.badge()}


class TeachingSkill(Skill):
    role = "teach"

    def badge(self) -> str:
        return "Teach"

    def describe(self) -> str:
        return f"Can teach {self.name} at {self.level} level"


class LearningGoal(Skill):
    role = "learn"

    def badge(self) -> str:
        return "Learn"

    def describe(self) -> str:
        return f"Wants to learn {self.name}, preferring a {self.level} teacher or better"
