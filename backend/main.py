from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import settings
from database import fetch_one, run_migrations
from modules.diagnostics.router import router as diagnostics_router
from modules.hardware.router import router as hardware_router
from modules.llm.router import router as llm_router
from modules.software.router import router as software_router
from seed import seed_database
from seed_models import seed_models
from seed_extra_models import seed_extra_models

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await run_migrations()
    await seed_database()
    await seed_models()
    await seed_extra_models()
    logger.info("%s v%s ready.", settings.app_name, settings.app_version)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ASAAS backend standard error shape: {"message": ...}
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"message": str(exc.detail)})


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"message": "بيانات الطلب غير صالحة. تحقق من الحقول وأعد المحاولة."})


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s", request.url.path)
    return JSONResponse(status_code=500, content={"message": "حدث خطأ داخلي في الخادم."})


@app.get("/api/health")
async def health() -> dict:
    hw = await fetch_one("SELECT COUNT(*) AS cnt FROM hardware_components;")
    rules = await fetch_one("SELECT COUNT(*) AS cnt FROM compatibility_rules;")
    faults = await fetch_one("SELECT COUNT(*) AS cnt FROM common_faults;")
    beeps = await fetch_one("SELECT COUNT(*) AS cnt FROM beep_codes;")
    models = await fetch_one("SELECT COUNT(*) AS cnt FROM device_models;")
    return {
        "status": "ok",
        "project": "YEMEN SIYANA (PRJ11-2)",
        "counts": {
            "hardware_components": hw["cnt"] if hw else 0,
            "compatibility_rules": rules["cnt"] if rules else 0,
            "faults": faults["cnt"] if faults else 0,
            "beep_codes": beeps["cnt"] if beeps else 0,
            "device_models": models["cnt"] if models else 0,
        },
    }


app.include_router(hardware_router)
app.include_router(software_router)
app.include_router(diagnostics_router)
app.include_router(llm_router)
