from __future__ import annotations

from pydantic import BaseModel


class OperatingSystemResponse(BaseModel):
    id: str
    family: str
    versions: list[str]
    requirements: list[str]
    recovery_tools: list[str]
    driver_sources: list[str]


class BiosSettingResponse(BaseModel):
    id: str
    setting_name: str
    purpose_en: str
    purpose_ar: str
    severity: str


class BootKeyResponse(BaseModel):
    id: str
    vendor: str
    bios_key: str
    boot_menu_key: str


class SoftwareOverviewResponse(BaseModel):
    operating_systems: list[OperatingSystemResponse]
    bios_settings: list[BiosSettingResponse]
    boot_keys: list[BootKeyResponse]
    boot_sequence: list[str]
