from __future__ import annotations

from pydantic import BaseModel, Field


class DiagnosticToolResponse(BaseModel):
    id: str
    category_en: str
    category_ar: str
    tools: list[str]
    key_attributes: list[str]


class BeepCodeResponse(BaseModel):
    id: str
    vendor: str
    pattern: str
    meaning_en: str
    meaning_ar: str
    severity: str


class SensorPermissionResponse(BaseModel):
    id: str
    os_family: str
    privilege_level: str
    capability_en: str
    capability_ar: str


class FaultResponse(BaseModel):
    id: str
    symptom_ar: str
    category: str
    severity: str
    probable_causes: list[str]
    diagnostic_steps: list[str]


class SafetyWarningResponse(BaseModel):
    id: str
    hazard_ar: str
    risk_ar: str
    mitigation_ar: str
    severity: str


class SymptomMatchRequest(BaseModel):
    query: str = Field(min_length=2, max_length=500)


class SymptomMatchResponse(BaseModel):
    query: str
    matches: list[FaultResponse]
    safety_note: str


class DiagnosticsOverviewResponse(BaseModel):
    tools: list[DiagnosticToolResponse]
    beep_codes: list[BeepCodeResponse]
    sensor_permissions: list[SensorPermissionResponse]
    faults: list[FaultResponse]
    safety_warnings: list[SafetyWarningResponse]
