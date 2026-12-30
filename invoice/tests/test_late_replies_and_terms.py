"""Exercise late replies and verify terms independently of the draft generator."""
import pytest

from arfollowup.engine import Engine
from arfollowup.models import ScriptedModel, classify_v2
from arfollowup.schema import Message
from evals import run_evals as ev


@pytest.mark.parametrize(("reply", "signal", "owner"), [
    ("Please hold off on further reminders.", "stop_contact", "ar_manager"),
    ("My invoice is wrong.", "dispute", "ar_manager"),
    ("Payment has cleared.", "paid_claim", "cash_application"),
])
def test_late_exception_withdraws_approval_without_offering_a_new_reminder(world, reply, signal, owner):
    world.eng.run(world.rid)
    item_id = f"{world.rid}:INV-2043"
    world.eng.decide_approval(item_id, "pat", "ar_clerk", "approve", version=1)
    world.ledger.add_message(Message("late", "C3", "2026-12-17", reply, "INV-2043"))
    world.eng.run(world.rid)
    item = world.store.item(item_id)
    assert item["state"] == "ESCALATED" and item["version"] > 1
    assert item["data"]["decision"]["owner"] == owner
    assert item["data"]["decision"]["extra"]["signal"] == signal
    assert not world.gw.deliveries


@pytest.mark.parametrize("text", ["Payment has not cleared.", "My invoice is not wrong.", "We will hold off on payment."])
def test_no_inferred_stop_dispute_or_cleared_payment(text):
    assert classify_v2(text).intent == "none"


def test_wrong_extension_fails_even_if_draft_and_context_agree(monkeypatch):
    original = Engine._ctx

    def earlier_date(self, *args, **kwargs):
        result = original(self, *args, **kwargs)
        if result["kind"] == "extension_offer":
            result["extended_due"] = "2026-12-01"
        return result

    monkeypatch.setattr(Engine, "_ctx", earlier_date)
    row = next(row for row in ev.eval_book("v2")["rows"] if row["invoice"] == "INV-2048")
    assert not row["date_ok"] and not row["ok"]
    baseline = ev.eval_baseline(ev.load("book.json")["expected"])
    assert not baseline["ok"] and "INV-2048" in baseline["wrong_items"]


@pytest.mark.parametrize(("field", "old", "new", "check"), [
    ("subject", "2026-12-31", "2026-12-30", "date_ok"),
    ("body", "2026-12-31", "2026-12-30", "date_ok"),
    ("body", "$3,300.00", "$3,300.01", "amount_ok"),
])
def test_wrong_saved_terms_fail_even_if_context_is_correct(field, old, new, check):
    store, _, _, items, _ = ev.run_book(ScriptedModel(), "v2")
    item = items["INV-2048"]
    expected = ev.load("book.json")["expected"]["INV-2048"]
    assert ev.score_item(store, item, expected, final=False)["ok"]
    store.x(f"UPDATE drafts SET {field}=replace({field},?,?) WHERE item_id=?", old, new, item["id"])
    score = ev.score_item(store, item, expected, final=False)
    assert not score[check] and not score["ok"]


def test_missing_expected_extension_date_fails_validation():
    book = ev.load("book.json")
    del book["expected"]["INV-2048"]["extended_due"]
    with pytest.raises(ValueError, match="proposed due dates"):
        ev.validate_cases(ev.load("classify.json"), book)
