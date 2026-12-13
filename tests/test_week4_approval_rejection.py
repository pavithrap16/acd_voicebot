"""Week 4 approval rejection safety checks."""

from unittest.mock import AsyncMock

from fastapi.testclient import TestClient

from app.gateways.workflow import workflow_gateway


def test_rejected_action_never_calls_dispatcher(client: TestClient, monkeypatch) -> None:
    pending = client.post(
        "/api/v1/tools/execute",
        json={
            "tool_name": "modify_file",
            "parameters": {"path": "notes.txt"},
            "risk_level": "C",
        },
    )
    assert pending.status_code == 200
    action_id = pending.json()["result"]["action_id"]

    dispatcher = AsyncMock(return_value={"output": "dispatched", "exit_code": 0})
    monkeypatch.setattr(workflow_gateway, "dispatch_tool", dispatcher)

    response = client.post(
        "/api/v1/approvals",
        json={"action_id": action_id, "approved": False, "reason": "Denied"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "rejected_by_user"
    assert dispatcher.call_count == 0
    assert dispatcher.await_count == 0
