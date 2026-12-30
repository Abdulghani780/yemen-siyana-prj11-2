from __future__ import annotations

import logging
import httpx

from config import settings
from modules.diagnostics.service import DiagnosticsService
from modules.hardware.repository import HardwareRepository
from modules.llm.schemas import AssistantChatResponse

logger = logging.getLogger(__name__)


class AssistantService:
    """Single shared provider boundary following the ASAAS AI skill.
    When an API key is configured, routes through OpenAI-compatible HTTP client.
    Otherwise answers deterministically from the local verified PRJ11-2 registry.
    """

    def __init__(self) -> None:
        self.diag_service = DiagnosticsService()

    async def answer(self, message: str) -> AssistantChatResponse:
        diag = await self.diag_service.match_symptom(message)
        components = await HardwareRepository.list_components(q=message)

        refs: list[str] = [m.id for m in diag.matches] + [c["id"].upper() for c in components[:2]]

        if settings.llm_api_key:
            try:
                context_lines = [
                    f"- {m.id} ({m.symptom_ar}): الأسباب: {', '.join(m.probable_causes[:3])}. الخطوات: {', '.join(m.diagnostic_steps[:3])}."
                    for m in diag.matches[:3]
                ]
                sys_prompt = (
                    "أنت مساعد يمن صيانة الهندسي (PRJ11-2). أجب باختصار ودقة بالعربية استناداً فقط إلى سجل العتاد والأعطال المرفق. "
                    "أضف تحذير السلامة عند الحديث عن الكهرباء أو البطاريات أو PSU."
                )
                async with httpx.AsyncClient(timeout=settings.llm_timeout_seconds) as client:
                    resp = await client.post(
                        f"{settings.llm_base_url.rstrip('/')}/chat/completions",
                        headers={"Authorization": f"Bearer {settings.llm_api_key}"},
                        json={
                            "model": settings.llm_model,
                            "max_tokens": 450,
                            "messages": [
                                {"role": "system", "content": f"{sys_prompt}\n\nالسجل:\n" + "\n".join(context_lines)},
                                {"role": "user", "content": message},
                            ],
                        },
                    )
                    resp.raise_for_status()
                    text = resp.json()["choices"][0]["message"]["content"]
                    return AssistantChatResponse(reply=text, mode="llm", references=refs)
            except Exception as exc:
                logger.warning("LLM provider call failed, falling back to local registry: %s", exc)

        # Deterministic local PRJ11-2 registry response
        if diag.matches:
            top = diag.matches[0]
            causes = "، ".join(top.probable_causes[:3])
            steps = "\n".join(f"• {s}" for s in top.diagnostic_steps[:3])
            reply = (
                f"أقرب عطل مطابق في سجل يمن صيانة: **{top.id} — {top.symptom_ar}**\n\n"
                f"**الأسباب المحتملة:** {causes}.\n\n"
                f"**خطوات الفحص الأولى:**\n{steps}\n\n"
                f"⚠️ {diag.safety_note}"
            )
            return AssistantChatResponse(reply=reply, mode="local_registry", references=refs)

        if components:
            c = components[0]
            ifaces = "، ".join(c["key_interfaces"][:4])
            reply = (
                f"من سجل العتاد: **{c['name_ar']} ({c['name_en']})**\n"
                f"{c['summary_ar']}\n\n"
                f"**أهم الواجهات:** {ifaces}."
            )
            return AssistantChatResponse(reply=reply, mode="local_registry", references=refs)

        return AssistantChatResponse(
            reply=(
                "أستطيع مساعدتك في فحص الأعطال الشائعة (مثل: شاشة سوداء، سخونة، شاشة زرقاء، عدم التشغيل، بطارية لا تشحن) "
                "أو البحث في سجل العتاد (المعالج، اللوحة الأم، RAM، NVMe، كرت الشاشة، مزود الطاقة، شاشة eDP). "
                "اكتب عرض العطل أو اسم القطعة وسأرشدك مباشرة من سجل PRJ11-2."
            ),
            mode="local_registry",
            references=[],
        )
