from __future__ import annotations

import json
from typing import Any
from database import fetch_all


BOOT_SEQUENCE = [
    "إشارة Power Good من مزود الطاقة / دائرة PMIC",
    "إعادة تعيين المعالج وتهيئة البرمجية الثابتة (UEFI / BIOS)",
    "اختبار التشغيل الذاتي (POST: CPU, RAM, GPU, Keyboard)",
    "تسليم التحكم إلى مُحمّل الإقلاع (EFI / Windows Boot Manager / GRUB)",
    "تحميل نواة نظام التشغيل وتهيئة التعريفات",
    "تشغيل جلسة المستخدم",
]


class SoftwareRepository:
    @staticmethod
    async def get_overview() -> dict[str, Any]:
        os_rows = await fetch_all("SELECT * FROM operating_systems ORDER BY rowid;")
        bios_rows = await fetch_all("SELECT * FROM bios_settings ORDER BY rowid;")
        key_rows = await fetch_all("SELECT * FROM boot_keys ORDER BY vendor;")
        return {
            "operating_systems": [
                {
                    "id": r["id"],
                    "family": r["family"],
                    "versions": json.loads(r["versions_json"]),
                    "requirements": json.loads(r["requirements_json"]),
                    "recovery_tools": json.loads(r["recovery_tools_json"]),
                    "driver_sources": json.loads(r["driver_sources_json"]),
                }
                for r in os_rows
            ],
            "bios_settings": bios_rows,
            "boot_keys": key_rows,
            "boot_sequence": BOOT_SEQUENCE,
        }
