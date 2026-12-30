from __future__ import annotations

from modules.diagnostics.repository import DiagnosticsRepository
from modules.diagnostics.schemas import FaultResponse, SymptomMatchResponse


class DiagnosticsService:
    def __init__(self, repo: DiagnosticsRepository | None = None) -> None:
        self.repo = repo or DiagnosticsRepository()

    async def match_symptom(self, query: str) -> SymptomMatchResponse:
        q = query.strip().lower()
        all_faults = await self.repo.list_faults()
        scored: list[tuple[int, dict]] = []
        tokens = [t for t in q.replace("،", " ").split() if len(t) >= 2]

        for f in all_faults:
            score = 0
            haystack = " ".join([
                f["symptom_ar"],
                f["category"],
                " ".join(f["probable_causes"]),
                " ".join(f["diagnostic_steps"]),
                " ".join(f.get("keywords", [])),
            ]).lower()
            if q in haystack:
                score += 10
            for kw in f.get("keywords", []):
                if kw.lower() in q:
                    score += 6
            for tok in tokens:
                if tok in haystack:
                    score += 2
            if score > 0:
                scored.append((score, f))

        scored.sort(key=lambda x: x[0], reverse=True)
        matches = [
            FaultResponse(
                id=f["id"],
                symptom_ar=f["symptom_ar"],
                category=f["category"],
                severity=f["severity"],
                probable_causes=f["probable_causes"],
                diagnostic_steps=f["diagnostic_steps"],
            )
            for _, f in scored[:4]
        ]

        return SymptomMatchResponse(
            query=query,
            matches=matches,
            safety_note="تحذير سلامة: افصل الكهرباء والبطارية واستخدم سوار ESD قبل فحص أي مكون داخلي، وتجنب فتح مزود الطاقة أو ثقب البطارية المنتفخة.",
        )
