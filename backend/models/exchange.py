"""ExchangeRequest with a small state machine. The status is private (encapsulation)."""


class RequestStateError(Exception):
    pass


class ExchangeRequest:
    PENDING, ACCEPTED, REJECTED, CANCELLED = "pending", "accepted", "rejected", "cancelled"

    def __init__(self, request_id, sender_id, receiver_id, skill_offered, skill_wanted,
                 status="pending", date_sent=None, sender_name="", receiver_name=""):
        self.request_id = request_id
        self.sender_id = sender_id
        self.receiver_id = receiver_id
        self.skill_offered = skill_offered
        self.skill_wanted = skill_wanted
        self.date_sent = date_sent
        self.sender_name = sender_name
        self.receiver_name = receiver_name
        self.__status = status

    @property
    def status(self) -> str:
        return self.__status

    def _require_pending(self):
        if self.__status != self.PENDING:
            raise RequestStateError(f"This request is already {self.__status}.")

    def accept(self, by_id):
        self._require_pending()
        if by_id != self.receiver_id:
            raise RequestStateError("Only the receiver can accept a request.")
        self.__status = self.ACCEPTED

    def reject(self, by_id):
        self._require_pending()
        if by_id != self.receiver_id:
            raise RequestStateError("Only the receiver can reject a request.")
        self.__status = self.REJECTED

    def cancel(self, by_id):
        self._require_pending()
        if by_id != self.sender_id:
            raise RequestStateError("Only the sender can cancel a request.")
        self.__status = self.CANCELLED

    def to_dict(self) -> dict:
        return {"id": self.request_id, "sender_id": self.sender_id, "receiver_id": self.receiver_id,
                "sender_name": self.sender_name, "receiver_name": self.receiver_name,
                "skill_offered": self.skill_offered, "skill_wanted": self.skill_wanted,
                "status": self.status, "date_sent": self.date_sent}
