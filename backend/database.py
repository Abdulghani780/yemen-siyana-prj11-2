from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

import aiosqlite

from config import settings

logger = logging.getLogger(__name__)

_MIGRATIONS_DIR = Path(__file__).resolve().parent / "migrations"


def _ensure_parent_dir(db_path: str) -> None:
    Path(db_path).parent.mkdir(parents=True, exist_ok=True)


async def get_connection() -> aiosqlite.Connection:
    _ensure_parent_dir(settings.db_path)
    conn = await aiosqlite.connect(settings.db_path)
    conn.row_factory = aiosqlite.Row
    await conn.execute("PRAGMA foreign_keys = ON;")
    await conn.execute("PRAGMA journal_mode = WAL;")
    await conn.execute("PRAGMA busy_timeout = 5000;")
    return conn


async def execute(query: str, params: tuple[Any, ...] = ()) -> int:
    conn = await get_connection()
    try:
        cursor = await conn.execute(query, params)
        await conn.commit()
        return cursor.lastrowid or 0
    finally:
        await conn.close()


async def fetch_one(query: str, params: tuple[Any, ...] = ()) -> dict[str, Any] | None:
    conn = await get_connection()
    try:
        cursor = await conn.execute(query, params)
        row = await cursor.fetchone()
        return dict(row) if row is not None else None
    finally:
        await conn.close()


async def fetch_all(query: str, params: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
    conn = await get_connection()
    try:
        cursor = await conn.execute(query, params)
        rows = await cursor.fetchall()
        return [dict(r) for r in rows]
    finally:
        await conn.close()


async def run_migrations() -> None:
    conn = await get_connection()
    try:
        await conn.execute(
            """
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version TEXT PRIMARY KEY,
                applied_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
            """
        )
        await conn.commit()

        cursor = await conn.execute("SELECT version FROM schema_migrations;")
        applied = {row["version"] for row in await cursor.fetchall()}

        for sql_file in sorted(_MIGRATIONS_DIR.glob("*.sql")):
            version = sql_file.name
            if version in applied:
                continue
            logger.info("Applying migration %s", version)
            script = sql_file.read_text(encoding="utf-8")
            await conn.executescript(script)
            await conn.execute(
                "INSERT INTO schema_migrations (version) VALUES (?);",
                (version,),
            )
            await conn.commit()
    finally:
        await conn.close()
