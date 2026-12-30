from __future__ import annotations

import csv
import io
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import JSONResponse, StreamingResponse
from modules.hardware.repository import HardwareRepository
from modules.hardware.schemas import (
    BrandSummaryResponse,
    CompatibilityCheckRequest,
    CompatibilityCheckResponse,
    CompatibilityRuleResponse,
    DeviceModelResponse,
    HardwareComponentResponse,
    SamplePartResponse,
)
from modules.hardware.service import HardwareService

router = APIRouter(prefix="/api/hardware", tags=["Hardware"])
_service = HardwareService()


@router.get("/components", response_model=list[HardwareComponentResponse])
async def list_components(
    scope: str | None = Query(default=None, description="desktop | laptop | None"),
    q: str | None = Query(default=None, description="Search keyword"),
) -> list[dict]:
    return await HardwareRepository.list_components(scope=scope, q=q)


@router.get("/components/{component_id}", response_model=HardwareComponentResponse)
async def get_component(component_id: str) -> dict:
    item = await HardwareRepository.get_component(component_id)
    if not item:
        raise HTTPException(status_code=404, detail="المكون غير موجود في السجل.")
    return item


@router.get("/rules", response_model=list[CompatibilityRuleResponse])
async def list_compatibility_rules() -> list[dict]:
    return await HardwareRepository.list_rules()


@router.get("/parts", response_model=list[SamplePartResponse])
async def list_sample_parts(part_type: str | None = Query(default=None)) -> list[dict]:
    return await HardwareRepository.list_parts(part_type=part_type)


@router.post("/check-compatibility", response_model=CompatibilityCheckResponse)
async def check_compatibility(payload: CompatibilityCheckRequest) -> CompatibilityCheckResponse:
    return await _service.check_compatibility(payload)


@router.get("/brands", response_model=list[BrandSummaryResponse])
async def list_brands() -> list[dict]:
    return await HardwareRepository.list_brands()


@router.get("/models", response_model=list[DeviceModelResponse])
async def list_models(
    brand: str | None = Query(default=None),
    device_type: str | None = Query(default=None),
    segment: str | None = Query(default=None),
    upgradeable_ram: bool | None = Query(default=None),
    q: str | None = Query(default=None),
) -> list[dict]:
    return await HardwareRepository.list_models(
        brand=brand,
        device_type=device_type,
        segment=segment,
        upgradeable_ram=upgradeable_ram,
        q=q,
    )


@router.get("/export/json")
async def export_models_json() -> JSONResponse:
    models = await HardwareRepository.list_models()
    rules = await HardwareRepository.list_rules()
    return JSONResponse(
        content={"task_key": "PRJ11-2", "total_models": len(models), "models": models, "compatibility_rules": rules},
        headers={"Content-Disposition": 'attachment; filename="yemen_siyana_prj11_2_models.json"'},
    )


@router.get("/export/csv")
async def export_models_csv() -> StreamingResponse:
    models = await HardwareRepository.list_models()
    buf = io.StringIO()
    fields = [
        "id", "brand", "series", "model_name", "device_type", "segment", "release_year",
        "cpu_options", "ram_type", "ram_slots", "max_ram_gb", "upgradeable_ram",
        "storage_slots", "gpu_options", "display_panel", "battery_wh", "charger_spec",
        "ports_summary", "bios_key", "boot_key", "disassembly_difficulty", "service_notes",
    ]
    writer = csv.DictWriter(buf, fieldnames=fields, extrasaction="ignore")
    writer.writeheader()
    for m in models:
        writer.writerow(m)
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue().encode("utf-8-sig")]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="yemen_siyana_prj11_2_models.csv"'},
    )
