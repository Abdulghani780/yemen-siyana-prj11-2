from __future__ import annotations

import json
from typing import Any
from database import fetch_all


class DiagnosticsRepository:
    @staticmethod
    async def list_tools() -> list[dict[str, Any]]:
        rows = await fetch_all("SELECT * FROM diagnostic_tools ORDER BY rowid;")
        return [
            {
                "id": r["id"],
                "category_en": r["category_en"],
                "category_ar": r["category_ar"],
                "tools": json.loads(r["tools_json"]),
                "key_attributes": json.loads(r["key_attributes_json"]),
            }
            for r in rows
        ]

    @staticmethod
    async def list_beep_codes(vendor: str | None = None) -> list[dict[str, Any]]:
        if vendor:
            return await fetch_all("SELECT * FROM beep_codes WHERE vendor = ? ORDER BY id;", (vendor,))
        return await fetch_all("SELECT * FROM beep_codes ORDER BY vendor, id;")

    @staticmethod
    async def list_sensor_permissions(os_family: str | None = None, privilege: str | None = None) -> list[dict[str, Any]]:
        clauses: list[str] = []
        params: list[Any] = []
        if os_family:
            clauses.append("os_family = ?")
            params.append(os_family)
        if privilege:
            clauses.append("privilege_level = ?")
            params.append(privilege)
        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        return await fetch_all(f"SELECT * FROM sensor_permissions {where} ORDER BY os_family, privilege_level, id;", tuple(params))

    @staticmethod
    async def list_faults() -> list[dict[str, Any]]:
        rows = await fetch_all("SELECT * FROM common_faults ORDER BY id;")
        return [
            {
                "id": r["id"],
                "symptom_ar": r["symptom_ar"],
                "category": r["category"],
                "severity": r["severity"],
                "probable_causes": json.loads(r["probable_causes_json"]),
                "diagnostic_steps": json.loads(r["diagnostic_steps_json"]),
                "keywords": json.loads(r["keywords_json"]),
            }
            for r in rows
        ]

    @staticmethod
    async def list_safety_warnings() -> list[dict[str, Any]]:
        return await fetch_all("SELECT * FROM safety_warnings ORDER BY id;")
