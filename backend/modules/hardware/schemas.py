from __future__ import annotations

from typing import Any
from pydantic import BaseModel, Field


class HardwareComponentResponse(BaseModel):
    id: str
    category: str
    name_ar: str
    name_en: str
    device_scope: str
    image_path: str
    summary_ar: str
    specs: dict[str, Any]
    key_interfaces: list[str]


class CompatibilityRuleResponse(BaseModel):
    id: str
    rule_en: str
    rule_ar: str
    severity: str


class SamplePartResponse(BaseModel):
    id: str
    part_type: str
    name: str
    vendor: str
    device_scope: str
    attributes: dict[str, Any]


class CompatibilityCheckRequest(BaseModel):
    cpu_id: str | None = None
    motherboard_id: str | None = None
    ram_id: str | None = None
    storage_id: str | None = None
    gpu_id: str | None = None
    psu_id: str | None = None
    case_id: str | None = None
    laptop_oem_voltage: float | None = Field(default=None, ge=0)
    laptop_charger_voltage: float | None = Field(default=None, ge=0)
    laptop_oem_watts: int | None = Field(default=None, ge=0)
    laptop_charger_watts: int | None = Field(default=None, ge=0)
    laptop_panel_pins: int | None = None
    replacement_panel_pins: int | None = None


class CompatibilityFinding(BaseModel):
    rule_id: str
    status: str  # pass | fail | warn
    severity: str
    message_ar: str


class CompatibilityCheckResponse(BaseModel):
    compatible: bool
    recommended_psu_watts: int | None = None
    findings: list[CompatibilityFinding]


class DeviceModelResponse(BaseModel):
    id: str
    brand: str
    series: str
    model_name: str
    device_type: str
    segment: str
    release_year: int
    cpu_options: str
    ram_type: str
    ram_slots: str
    max_ram_gb: int
    upgradeable_ram: bool
    storage_slots: str
    gpu_options: str
    display_panel: str
    battery_wh: str
    charger_spec: str
    ports_summary: str
    bios_key: str
    boot_key: str
    disassembly_difficulty: str
    common_issues: list[str]
    service_notes: str
    official_catalog_url: str = ""
    support_drivers_url: str = ""


class BrandSummaryResponse(BaseModel):
    brand: str
    count: int

