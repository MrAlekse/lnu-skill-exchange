class RequestStateError(Exception):
    pass


class ExchangeRequest:
    PENDING, ACCEPTED, REJECTED, CANCELLED, COMPLETED = "pending", "accepted", "rejected", "cancelled", "completed"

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
        if self.__status == self.PENDING:
            if by_id != self.sender_id:
                raise RequestStateError("Only the sender can cancel a pending request.")
            self.__status = self.CANCELLED
            return
        if self.__status == self.ACCEPTED:
            if by_id not in (self.sender_id, self.receiver_id):
                raise RequestStateError("Only participants can cancel this exchange.")
            self.__status = self.CANCELLED
            return
        raise RequestStateError(f"This request is already {self.__status}.")

    def complete(self, by_id):
        if self.__status != self.ACCEPTED:
            raise RequestStateError("Only an accepted exchange can be marked completed.")
        if by_id not in (self.sender_id, self.receiver_id):
            raise RequestStateError("Only participants can complete this exchange.")
        self.__status = self.COMPLETED

    def to_dict(self) -> dict:
        return {"id": self.request_id, "sender_id": self.sender_id, "receiver_id": self.receiver_id,
                "sender_name": self.sender_name, "receiver_name": self.receiver_name,
                "skill_offered": self.skill_offered, "skill_wanted": self.skill_wanted,
                "status": self.status, "date_sent": self.date_sent}
