from datetime import datetime, timezone


def time_ago(iso: str) -> str:
    then = datetime.fromisoformat(iso)
    secs = int((datetime.now(timezone.utc) - then).total_seconds())
    if secs < 60:
        return "just now"
    for size, unit in ((86400, "day"), (3600, "hour"), (60, "minute")):
        if secs >= size:
            n = secs // size
            return f"{n} {unit}{'s' if n != 1 else ''} ago"


class Notification:
    kind = "generic"
    icon = "bell"

    def __init__(self, notif_id, student_id, actor_name, skill="", is_read=False, created_at=None):
        self.notif_id = notif_id
        self.student_id = student_id
        self.actor_name = actor_name
        self.skill = skill
        self.is_read = bool(is_read)
        self.created_at = created_at or datetime.now(timezone.utc).isoformat()

    def text(self) -> str:
        return f"New activity from {self.actor_name}"

    def mark_read(self):
        self.is_read = True

    @staticmethod
    def create(kind, **kw) -> "Notification":
        registry = {c.kind: c for c in Notification.__subclasses__()}
        return registry.get(kind, Notification)(**kw)

    def to_dict(self) -> dict:
        return {"id": self.notif_id, "kind": self.kind, "icon": self.icon, "text": self.text(),
                "is_read": self.is_read, "time_ago": time_ago(self.created_at)}


class RequestReceived(Notification):
    kind, icon = "request_received", "exchange"

    def text(self):
        return f"You received a skill exchange request from {self.actor_name}"


class MessageSent(Notification):
    kind, icon = "message_sent", "message"

    def text(self):
        return f"You sent a message to {self.actor_name}"


class RequestApproved(Notification):
    kind, icon = "request_approved", "check"

    def text(self):
        return f"Your request to learn {self.skill} from {self.actor_name} was approved!"


class RequestRejected(Notification):
    kind, icon = "request_rejected", "x"

    def text(self):
        return f"{self.actor_name} declined your request to learn {self.skill}"


class ExchangeCompleted(Notification):
    kind, icon = "exchange_completed", "check"

    def text(self):
        return f"{self.actor_name} marked your {self.skill or 'skill'} exchange as completed. Leave a rating!"


class ExchangeCancelled(Notification):
    kind, icon = "exchange_cancelled", "x"

    def text(self):
        return f"{self.actor_name} cancelled your {self.skill or 'skill'} exchange. You can still leave a rating and comment."


class SessionScheduled(Notification):
    kind, icon = "session_scheduled", "calendar"

    def text(self):
        return f"{self.actor_name} scheduled a tutoring meetup session ({self.skill})"


class SessionCheckIn(Notification):
    kind, icon = "session_checkin", "map"

    def text(self):
        return f"{self.actor_name} shared their meetup check-in location ({self.skill})"


class ReviewReceived(Notification):
    kind, icon = "review_received", "star"

    def text(self):
        return f"{self.actor_name} left you a rating and comment ({self.skill})"
