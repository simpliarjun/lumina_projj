"""
Pytest configuration for Luminia Sovereign OS test suite.
Ensures temporary database initialization and clean teardown.
"""

import os
import tempfile
import pytest

# Ensure a dedicated test database is configured for the session
if "LUMINIA_DB_PATH" not in os.environ:
    _test_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    _test_db_path = _test_db.name
    _test_db.close()
    os.environ["LUMINIA_DB_PATH"] = _test_db_path

from backend.db import init_db


@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    init_db()
    yield
