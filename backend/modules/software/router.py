from __future__ import annotations

from fastapi import APIRouter
from modules.software.repository import SoftwareRepository
from modules.software.schemas import SoftwareOverviewResponse

router = APIRouter(prefix="/api/software", tags=["Software & Boot"])


@router.get("/overview", response_model=SoftwareOverviewResponse)
async def get_software_overview() -> dict:
    return await SoftwareRepository.get_overview()
