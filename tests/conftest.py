"""Pytest Test Configuration, Repository Isolation, and Per-Test Timeout Guard."""

import asyncio
import faulthandler
import time
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.repositories.session_repo import session_repository
from app.core.security import rate_limiter
from app.gateways.workflow import workflow_gateway

TEST_TIMEOUT_SECONDS = 15.0


def _clear_repo_isolated():
    """Runs repository cleanup on a dedicated temporary loop without altering global event loop."""
    tmp_loop = asyncio.new_event_loop()
    try:
        tmp_loop.run_until_complete(session_repository.clear_all())
    finally:
        tmp_loop.close()


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_call(item):
    """Hard timeout guard so no test can ever hang indefinitely."""
    start = time.perf_counter()
    faulthandler.dump_traceback_later(int(TEST_TIMEOUT_SECONDS), exit=True)
    try:
        yield
    finally:
        faulthandler.cancel_dump_traceback_later()
    elapsed = time.perf_counter() - start
    if elapsed > TEST_TIMEOUT_SECONDS:
        pytest.fail(f"Test '{item.nodeid}' exceeded {TEST_TIMEOUT_SECONDS}s timeout ({elapsed:.2f}s)")


@pytest.fixture(autouse=True)
def clean_repository():
    """Ensure in-memory repository, rate limiter, and workflow gateway reset before each test."""
    rate_limiter.reset()
    workflow_gateway.reset()
    _clear_repo_isolated()
    yield
    _clear_repo_isolated()
    rate_limiter.reset()
    workflow_gateway.reset()


@pytest.fixture
def client():
    """FastAPI TestClient instance."""
    with TestClient(app) as test_client:
        yield test_client
