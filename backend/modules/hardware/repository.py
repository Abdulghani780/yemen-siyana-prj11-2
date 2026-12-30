from __future__ import annotations

import json
from typing import Any
from database import fetch_all, fetch_one
from modules.hardware.catalog_links import get_brand_links


class HardwareRepository:
    @staticmethod
    async def list_components(scope: str | None = None, q: str | None = None) -> list[dict[str, Any]]:
        clauses: list[str] = []
        params: list[Any] = []
        if scope and scope in ("desktop", "laptop"):
            clauses.append("(device_scope = ? OR device_scope = 'both')")
            params.append(scope)
        if q:
            clauses.append("(name_ar LIKE ? OR name_en LIKE ? OR summary_ar LIKE ?)")
            like = f"%{q.strip()}%"
            params.extend([like, like, like])
        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        rows = await fetch_all(f"SELECT * FROM hardware_components {where} ORDER BY rowid;", tuple(params))
        return [
            {
                "id": r["id"],
                "category": r["category"],
                "name_ar": r["name_ar"],
                "name_en": r["name_en"],
                "device_scope": r["device_scope"],
                "image_path": r["image_path"],
                "summary_ar": r["summary_ar"],
                "specs": json.loads(r["specs_json"]),
                "key_interfaces": json.loads(r["key_interfaces_json"]),
            }
            for r in rows
        ]

    @staticmethod
    async def get_component(component_id: str) -> dict[str, Any] | None:
        r = await fetch_one("SELECT * FROM hardware_components WHERE id = ?;", (component_id,))
        if not r:
            return None
        return {
            "id": r["id"],
            "category": r["category"],
            "name_ar": r["name_ar"],
            "name_en": r["name_en"],
            "device_scope": r["device_scope"],
            "image_path": r["image_path"],
            "summary_ar": r["summary_ar"],
            "specs": json.loads(r["specs_json"]),
            "key_interfaces": json.loads(r["key_interfaces_json"]),
        }

    @staticmethod
    async def list_rules() -> list[dict[str, Any]]:
        return await fetch_all("SELECT id, rule_en, rule_ar, severity FROM compatibility_rules ORDER BY id;")

    @staticmethod
    async def list_parts(part_type: str | None = None) -> list[dict[str, Any]]:
        if part_type:
            rows = await fetch_all("SELECT * FROM sample_parts WHERE part_type = ? ORDER BY name;", (part_type,))
        else:
            rows = await fetch_all("SELECT * FROM sample_parts ORDER BY part_type, name;")
        return [
            {
                "id": r["id"],
                "part_type": r["part_type"],
                "name": r["name"],
                "vendor": r["vendor"],
                "device_scope": r["device_scope"],
                "attributes": json.loads(r["attributes_json"]),
            }
            for r in rows
        ]

    @staticmethod
    async def get_parts_by_ids(ids: list[str]) -> dict[str, dict[str, Any]]:
        clean = [i for i in ids if i]
        if not clean:
            return {}
        placeholders = ",".join("?" for _ in clean)
        rows = await fetch_all(f"SELECT * FROM sample_parts WHERE id IN ({placeholders});", tuple(clean))
        return {
            r["id"]: {
                "id": r["id"],
                "part_type": r["part_type"],
                "name": r["name"],
                "vendor": r["vendor"],
                "device_scope": r["device_scope"],
                "attributes": json.loads(r["attributes_json"]),
            }
            for r in rows
        }

    @staticmethod
    def _format_model(r: dict[str, Any]) -> dict[str, Any]:
        links = get_brand_links(r["brand"])
        return {
            "id": r["id"],
            "brand": r["brand"],
            "series": r["series"],
            "model_name": r["model_name"],
            "device_type": r["device_type"],
            "segment": r["segment"],
            "release_year": r["release_year"],
            "cpu_options": r["cpu_options"],
            "ram_type": r["ram_type"],
            "ram_slots": r["ram_slots"],
            "max_ram_gb": r["max_ram_gb"],
            "upgradeable_ram": bool(r["upgradeable_ram"]),
            "storage_slots": r["storage_slots"],
            "gpu_options": r["gpu_options"],
            "display_panel": r["display_panel"],
            "battery_wh": r["battery_wh"],
            "charger_spec": r["charger_spec"],
            "ports_summary": r["ports_summary"],
            "bios_key": r["bios_key"],
            "boot_key": r["boot_key"],
            "disassembly_difficulty": r["disassembly_difficulty"],
            "common_issues": json.loads(r["common_issues_json"]),
            "service_notes": r["service_notes"],
            "official_catalog_url": links["catalog"],
            "support_drivers_url": links["support"],
        }

    @staticmethod
    async def list_models(
        brand: str | None = None,
        device_type: str | None = None,
        segment: str | None = None,
        upgradeable_ram: bool | None = None,
        q: str | None = None,
    ) -> list[dict[str, Any]]:
        clauses: list[str] = []
        params: list[Any] = []
        if brand and brand != "all":
            clauses.append("brand = ?")
            params.append(brand)
        if device_type and device_type != "all":
            clauses.append("device_type = ?")
            params.append(device_type)
        if segment and segment != "all":
            clauses.append("segment = ?")
            params.append(segment)
        if upgradeable_ram is not None:
            clauses.append("upgradeable_ram = ?")
            params.append(1 if upgradeable_ram else 0)
        if q and q.strip():
            like = f"%{q.strip()}%"
            clauses.append(
                "(model_name LIKE ? OR brand LIKE ? OR series LIKE ? OR cpu_options LIKE ? OR gpu_options LIKE ? OR service_notes LIKE ?)"
            )
            params.extend([like, like, like, like, like, like])
        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        rows = await fetch_all(f"SELECT * FROM device_models {where} ORDER BY brand, series, model_name;", tuple(params))
        return [HardwareRepository._format_model(r) for r in rows]

    @staticmethod
    async def list_brands() -> list[dict[str, Any]]:
        return await fetch_all("SELECT brand, COUNT(*) AS count FROM device_models GROUP BY brand ORDER BY count DESC, brand ASC;")
