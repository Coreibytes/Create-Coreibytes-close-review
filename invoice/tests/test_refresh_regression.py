"""Regression cases for worker refresh, business dates and threaded receipt access."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from dataclasses import replace

import pytest

from arfollowup.engine import StaleApproval
from arfollowup.mail import ReceiptGateway


@pytest.mark.parametrize("action", ["edit", "reject"])
def test_refresh_cannot_overwrite_a_concurrent_review(world, monkeypatch, action):
    world.eng.run(world.rid)
    item = f"{world.rid}:INV-2043"
    api = world.engine("review-api")
    draft = world.store.q("SELECT * FROM drafts WHERE item_id=? AND version=1", item)[0]
    edited = draft["body"] + "\nPlease call our office."
    world.ledger.invoices["INV-2043"] = replace(world.ledger.invoices["INV-2043"], amount_cents=150_000)
    invalidate = world.eng._invalidate

    def race(it, *args, **kwargs):
        # Commit the human action after the worker reads v1, before it writes.
        if it["id"] == item and it["version"] == 1:
            if action == "edit":
                result = api.edit_draft(item, "pat", "ar_clerk", draft["subject"], edited, version=1)
                assert result["version"] == 2
            else:
                api.decide_approval(item, "morgan", "ar_manager", "reject", version=1)
        return invalidate(it, *args, **kwargs)

    monkeypatch.setattr(world.eng, "_invalidate", race)
    world.eng.run(world.rid)
    assert not world.gw.deliveries
    current = world.store.item(item)
    if action == "reject":
        assert current["state"] == "REJECTED" and current["version"] == 1
        return
    assert current["state"] == "AWAITING_APPROVAL" and current["version"] == 3
    versions = dict(world.store.q("SELECT version, body FROM drafts WHERE item_id=?", item))
    assert versions[2] == edited and "$1,500.00" in versions[3]
    with pytest.raises(StaleApproval):
        api.decide_approval(item, "morgan", "ar_manager", "approve", version=2)
    api.decide_approval(item, "morgan", "ar_manager", "approve", version=3)
    world.eng.run(world.rid)
    assert [d["body"] for d in world.gw.deliveries] == [versions[3]]


def test_future_run_cannot_advance_the_contact_cooldown(world):
    # The future draft changes stage, so its attempt key alone cannot prevent a second contact.
    for day in ("2026-12-17", "2026-12-21"):
        run = world.eng.start_run(as_of=day)
        item = f"{run}:INV-2043"
        world.eng.run(run)
        world.eng.decide_approval(item, "morgan", "ar_manager", "approve", version=1)
        world.eng.run(run)
    assert len(world.gw.deliveries) == 1
    assert not world.store.q("SELECT 1 FROM outbox WHERE item_id=?", item)
    world.clock.advance(4 * 86400)
    world.engine("new-worker").run(run)
    assert len(world.gw.deliveries) == 2
    first, second = world.gw.deliveries
    assert second["accepted_at"] - first["accepted_at"] == 4 * 86400


def test_durable_gateway_serializes_request_threads(tmp_path):
    path = str(tmp_path / "receipts.db")
    with closing(ReceiptGateway(path)) as gateway:
        def handoff(_):
            receipt_id = gateway.send("same-attempt", "a@example.test", "Reminder", "Sample")
            assert gateway.find("same-attempt") == receipt_id
            assert gateway.receipt("same-attempt")["id"] == receipt_id
            return receipt_id

        with ThreadPoolExecutor(max_workers=4) as pool:
            ids = set(pool.map(handoff, range(16)))
        assert len(ids) == 1
    with closing(ReceiptGateway(path)) as reopened:
        assert reopened.find("same-attempt") in ids
        assert reopened.db.execute("SELECT COUNT(*) FROM receipts").fetchone()[0] == 1
