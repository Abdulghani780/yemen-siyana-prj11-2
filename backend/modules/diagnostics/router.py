from __future__ import annotations

from fastapi import APIRouter, Query
from modules.diagnostics.repository import DiagnosticsRepository
from modules.diagnostics.schemas import (
    BeepCodeResponse,
    DiagnosticsOverviewResponse,
    FaultResponse,
    SensorPermissionResponse,
    SymptomMatchRequest,
    SymptomMatchResponse,
)
from modules.diagnostics.service import DiagnosticsService

router = APIRouter(prefix="/api/diagnostics", tags=["Diagnostics & Faults"])
_service = DiagnosticsService()


@router.get("/overview", response_model=DiagnosticsOverviewResponse)
async def get_diagnostics_overview() -> dict:
    return {
        "tools": await DiagnosticsRepository.list_tools(),
        "beep_codes": await DiagnosticsRepository.list_beep_codes(),
        "sensor_permissions": await DiagnosticsRepository.list_sensor_permissions(),
        "faults": [
            {k: v for k, v in f.items() if k != "keywords"}
            for f in await DiagnosticsRepository.list_faults()
        ],
        "safety_warnings": await DiagnosticsRepository.list_safety_warnings(),
    }


@router.get("/beep-codes", response_model=list[BeepCodeResponse])
async def list_beep_codes(vendor: str | None = Query(default=None)) -> list[dict]:
    return await DiagnosticsRepository.list_beep_codes(vendor=vendor)


@router.get("/sensors", response_model=list[SensorPermissionResponse])
async def list_sensors(
    os_family: str | None = Query(default=None),
    privilege: str | None = Query(default=None),
) -> list[dict]:
    return await DiagnosticsRepository.list_sensor_permissions(os_family=os_family, privilege=privilege)


@router.get("/faults", response_model=list[FaultResponse])
async def list_faults() -> list[dict]:
    return [{k: v for k, v in f.items() if k != "keywords"} for f in await DiagnosticsRepository.list_faults()]


@router.post("/diagnose", response_model=SymptomMatchResponse)
async def diagnose_symptom(payload: SymptomMatchRequest) -> SymptomMatchResponse:
    return await _service.match_symptom(payload.query)
