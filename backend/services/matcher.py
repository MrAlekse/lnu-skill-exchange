"""SkillMatcher hides the compatibility formula from the rest of the app (abstraction).

Formula from the proposal:  40% partner can teach me + 40% I can teach partner + 20% level fit.
"""


class SkillMatcher:
    W_TEACH_ME, W_TEACH_THEM, W_LEVEL = 0.40, 0.40, 0.20

    def __init__(self, students):
        self._students = list(students)

    @staticmethod
    def _coverage(goals, offers):
        """Share of `goals` that appear in `offers`, plus how many of those pairs fit the level."""
        by_skill = {s.skill_id: s for s in offers}
        hits = [(g, by_skill[g.skill_id]) for g in goals if g.skill_id in by_skill]
        fit = sum(1 for goal, offer in hits if offer.level_rank >= goal.level_rank)
        share = len(hits) / len(goals) if goals else 0.0
        return share, fit, len(hits)

    def calculate_compatibility(self, me, other) -> dict:
        teach_me, fit_a, n_a = self._coverage(me.learn_goals, other.teach_skills)
        teach_them, fit_b, n_b = self._coverage(other.learn_goals, me.teach_skills)
        pairs = n_a + n_b
        level_fit = (fit_a + fit_b) / pairs if pairs else 0.0
        score = (self.W_TEACH_ME * teach_me + self.W_TEACH_THEM * teach_them
                 + self.W_LEVEL * level_fit)
        mine = {g.skill_id for g in me.learn_goals}
        theirs = {g.skill_id for g in other.learn_goals}
        return {
            "percent": round(score * 100),
            "they_teach_me": [s.name for s in other.teach_skills if s.skill_id in mine],
            "i_teach_them": [s.name for s in me.teach_skills if s.skill_id in theirs],
        }

    def rank_matches(self, me) -> list[dict]:
        ranked = []
        for other in self._students:
            if other.id == me.id:
                continue
            result = self.calculate_compatibility(me, other)
            if result["percent"] > 0:
                ranked.append({"student": other, **result})
        return sorted(ranked, key=lambda m: m["percent"], reverse=True)

    def get_recommendations(self, me, limit=4) -> list[dict]:
        return self.rank_matches(me)[:limit]
