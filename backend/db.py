"""SQLite persistence and password hashing helpers for KisanCare AI."""

from __future__ import annotations

import os
import sqlite3
from pathlib import Path
from typing import Any

from werkzeug.security import check_password_hash, generate_password_hash

DEFAULT_DB_PATH = Path(__file__).resolve().parent / "kisancare.db"


def get_db_path() -> str:
    return os.getenv("DB_PATH", str(DEFAULT_DB_PATH))


def get_connection(db_path: str | None = None) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path or get_db_path())
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: str | None = None) -> None:
    target = db_path or get_db_path()
    if target != ":memory:":
        Path(target).parent.mkdir(parents=True, exist_ok=True)
    with get_connection(target) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                name TEXT,
                role TEXT DEFAULT 'farmer',
                location TEXT,
                latitude REAL,
                longitude REAL,
                primary_crop TEXT,
                land_size TEXT,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def _serialize_user(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": str(row["id"]),
        "email": row["email"],
        "name": row["name"],
        "role": row["role"],
        "location": row["location"],
        "latitude": row["latitude"],
        "longitude": row["longitude"],
        "primaryCrop": row["primary_crop"],
        "landSize": row["land_size"],
        "createdAt": row["created_at"],
    }


def create_user(data: dict[str, Any], created_at: str, db_path: str | None = None) -> dict[str, Any] | None:
    email = str(data["email"]).strip().lower()
    password_hash = generate_password_hash(str(data["password"]))

    with get_connection(db_path) as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if existing:
            return None

        cursor = conn.execute(
            """
            INSERT INTO users (
                email, password_hash, name, role, location,
                latitude, longitude, primary_crop, land_size, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                email,
                password_hash,
                data.get("name"),
                data.get("role", "farmer"),
                data.get("location"),
                data.get("latitude"),
                data.get("longitude"),
                data.get("primaryCrop"),
                data.get("landSize"),
                created_at,
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (cursor.lastrowid,)).fetchone()
        return _serialize_user(row)


def authenticate_user(email: str, password: str, db_path: str | None = None) -> dict[str, Any] | None:
    normalized = str(email).strip().lower()
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (normalized,)).fetchone()
        if not row or not check_password_hash(row["password_hash"], str(password)):
            return None
        return _serialize_user(row)
