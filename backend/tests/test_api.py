"""Pytest suite for KisanCare AI Flask backend."""

from __future__ import annotations

import importlib
import sys
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("DB_PATH", str(tmp_path / "test_kisancare.db"))
    monkeypatch.setenv("SECRET_KEY", "test-secret-key-kisancare")
    monkeypatch.setenv("GROQ_API_KEY", "test-groq-key")

    import backend.db as db_mod
    import backend.app as app_mod

    importlib.reload(db_mod)
    importlib.reload(app_mod)
    app_mod.app.config["TESTING"] = True
    return app_mod.app.test_client()


def test_health_endpoint(client):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.get_json()["status"] == "ok"


def test_register_and_login_with_hashed_password(client):
    reg = client.post(
        "/auth/register",
        json={"email": "farmer@example.com", "password": "strong-password", "name": "Ramesh"},
    )
    assert reg.status_code == 200
    reg_data = reg.get_json()
    assert reg_data["success"] is True
    assert "token" in reg_data
    assert "password" not in reg_data["user"]

    # Duplicate email rejected
    dup = client.post(
        "/auth/register",
        json={"email": "farmer@example.com", "password": "other"},
    )
    assert dup.status_code == 400

    # Wrong password rejected
    bad_login = client.post(
        "/auth/login",
        json={"email": "farmer@example.com", "password": "wrong"},
    )
    assert bad_login.status_code == 401

    # Valid login succeeds
    ok_login = client.post(
        "/auth/login",
        json={"email": "farmer@example.com", "password": "strong-password"},
    )
    assert ok_login.status_code == 200
    assert ok_login.get_json()["user"]["name"] == "Ramesh"


def test_mandi_fallback_and_insights_validation(client):
    bad_insights = client.get("/mandi/insights")
    assert bad_insights.status_code == 400

    res = client.get("/mandi?commodity=wheat")
    assert res.status_code == 200
    data = res.get_json()
    assert "records" in data
    assert len(data["records"]) >= 1


def test_ml_analyze_requires_image(client):
    res = client.post("/ml/analyze")
    assert res.status_code == 400


def test_decision_support_escapes_html_and_closes_strong_tags(client):
    mock_resp = MagicMock()
    mock_resp.json.return_value = {
        "choices": [{"message": {"content": "**Risk Level:** <script>alert(1)</script>"}}]
    }
    with patch("backend.app.requests.post", return_value=mock_resp):
        res = client.post(
            "/decision-support",
            json={"crop": "Wheat", "season": "Rabi", "growthStage": "Vegetative"},
        )
    assert res.status_code == 200
    body = res.get_json()["analysis"]
    assert "<script>" not in body
    assert "&lt;script&gt;alert(1)&lt;/script&gt;" in body
    assert "<strong>Risk Level:</strong>" in body
