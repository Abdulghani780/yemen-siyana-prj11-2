from __future__ import annotations

from modules.hardware.repository import HardwareRepository
from modules.hardware.schemas import (
    CompatibilityCheckRequest,
    CompatibilityCheckResponse,
    CompatibilityFinding,
)


class HardwareService:
    def __init__(self, repo: HardwareRepository | None = None) -> None:
        self.repo = repo or HardwareRepository()

    async def check_compatibility(self, req: CompatibilityCheckRequest) -> CompatibilityCheckResponse:
        ids = [req.cpu_id, req.motherboard_id, req.ram_id, req.storage_id, req.gpu_id, req.psu_id, req.case_id]
        parts = await self.repo.get_parts_by_ids([i for i in ids if i])

        cpu = parts.get(req.cpu_id or "")
        mb = parts.get(req.motherboard_id or "")
        ram = parts.get(req.ram_id or "")
        storage = parts.get(req.storage_id or "")
        gpu = parts.get(req.gpu_id or "")
        psu = parts.get(req.psu_id or "")
        case = parts.get(req.case_id or "")

        findings: list[CompatibilityFinding] = []
        recommended_watts: int | None = None

        # CMP-01: CPU socket vs Motherboard socket
        if cpu and mb:
            c_sock = cpu["attributes"].get("socket")
            m_sock = mb["attributes"].get("socket")
            if c_sock == m_sock:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-01", status="pass", severity="critical",
                    message_ar=f"توافق تام: مقبس المعالج ({c_sock}) مطابق لمقبس اللوحة الأم.",
                ))
            else:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-01", status="fail", severity="critical",
                    message_ar=f"عدم توافق: المعالج يتطلب مقبس ({c_sock}) بينما اللوحة الأم بمقبس ({m_sock}).",
                ))

        # CMP-02: RAM generation & form factor
        if ram and mb:
            r_gen = ram["attributes"].get("ram_gen")
            r_form = ram["attributes"].get("ram_form")
            m_gen = mb["attributes"].get("ram_gen")
            m_form = mb["attributes"].get("ram_form")
            if r_gen == m_gen and r_form == m_form:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-02", status="pass", severity="critical",
                    message_ar=f"الذاكرة متوافقة ({r_gen} · {r_form}) مع منافذ اللوحة الأم.",
                ))
            else:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-02", status="fail", severity="critical",
                    message_ar=f"عدم توافق الذاكرة: المختارة ({r_gen} · {r_form}) بينما اللوحة تدعم ({m_gen} · {m_form}).",
                ))

        # CMP-03: M.2 protocol & length
        if storage and mb:
            s_proto = storage["attributes"].get("protocol")
            s_len = storage["attributes"].get("length_mm", 0)
            m_proto = mb["attributes"].get("m2_protocol")
            m_max = mb["attributes"].get("m2_max_length", 2280)
            if s_proto == m_proto and s_len <= m_max:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-03", status="pass", severity="critical",
                    message_ar=f"وحدة التخزين متوافقة: بروتوكول ({s_proto}) بطول ({s_len}mm).",
                ))
            else:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-03", status="fail", severity="critical",
                    message_ar=f"تعارض M.2: القرص ({s_proto} · {s_len}mm) لا يطابق منفذ اللوحة ({m_proto} · حتى {m_max}mm).",
                ))

        # CMP-04: PSU continuous wattage & connectors
        if cpu or gpu:
            cpu_w = cpu["attributes"].get("pl2_watts", 0) if cpu else 0
            gpu_w = gpu["attributes"].get("peak_watts", 0) if gpu else 0
            recommended_watts = cpu_w + gpu_w + 100
            if psu:
                psu_w = psu["attributes"].get("watts", 0)
                psu_conns = set(psu["attributes"].get("connectors", []))
                need_conn = gpu["attributes"].get("connector", "none") if gpu else "none"
                conn_ok = need_conn in ("none", "PCIe Slot Only") or need_conn in psu_conns
                if psu_w >= recommended_watts and conn_ok:
                    findings.append(CompatibilityFinding(
                        rule_id="CMP-04", status="pass", severity="critical",
                        message_ar=f"مزود الطاقة كافٍ ({psu_w}W ≥ المطلوب {recommended_watts}W) ويوفر الموصلات المطلوبة.",
                    ))
                else:
                    reasons: list[str] = []
                    if psu_w < recommended_watts:
                        reasons.append(f"القدرة غير كافية ({psu_w}W أقل من {recommended_watts}W)")
                    if not conn_ok:
                        reasons.append(f"موصل كرت الشاشة ({need_conn}) غير متوفر في مزود الطاقة")
                    findings.append(CompatibilityFinding(
                        rule_id="CMP-04", status="fail", severity="critical",
                        message_ar=" • ".join(reasons),
                    ))

        # CMP-05: GPU physical length inside Case
        if gpu and case:
            g_len = gpu["attributes"].get("length_mm", 0)
            c_max = case["attributes"].get("max_gpu_length_mm", 999)
            if g_len == 0 or g_len <= c_max:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-05", status="pass", severity="high",
                    message_ar=f"المقاس الفيزيائي مناسب: طول الكرت ({g_len}mm) ضمن سعة الهيكل ({c_max}mm).",
                ))
            else:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-05", status="fail", severity="high",
                    message_ar=f"كرت الشاشة أطول من الهيكل ({g_len}mm > الحد الأقصى {c_max}mm).",
                ))

        # CMP-06: Motherboard form factor vs Case
        if mb and case:
            m_ff = mb["attributes"].get("form_factor")
            c_sup = case["attributes"].get("supported_mb", [])
            if m_ff in c_sup:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-06", status="pass", severity="critical",
                    message_ar=f"مقاس اللوحة الأم ({m_ff}) مدعوم داخل الهيكل.",
                ))
            else:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-06", status="fail", severity="critical",
                    message_ar=f"الهيكل لا يدعم مقاس اللوحة الأم ({m_ff}). المدعوم: {', '.join(c_sup)}.",
                ))

        # CMP-07: Laptop Charger check
        if req.laptop_oem_voltage is not None and req.laptop_charger_voltage is not None:
            v_match = abs(req.laptop_oem_voltage - req.laptop_charger_voltage) <= 0.5
            w_ok = (req.laptop_oem_watts is None or req.laptop_charger_watts is None or req.laptop_charger_watts >= req.laptop_oem_watts)
            if v_match and w_ok:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-07", status="pass", severity="critical",
                    message_ar="الشاحن البديل مطابق لجهد المصنع ويوفر قدرة واط كافية (تأكد من Smart-Pin لأجهزة Dell/HP).",
                ))
            else:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-07", status="fail", severity="critical",
                    message_ar="خطر عدم توافق الشاحن: يجب أن يطابق الجهد الأصلي تماماً وتكون القدرة مساوية أو أعلى.",
                ))

        # CMP-08: Laptop Display eDP pin count check
        if req.laptop_panel_pins is not None and req.replacement_panel_pins is not None:
            if req.laptop_panel_pins == req.replacement_panel_pins:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-08", status="pass", severity="high",
                    message_ar=f"كابل شاشة اللابتوب متطابق ({req.laptop_panel_pins}-pin eDP).",
                ))
            else:
                findings.append(CompatibilityFinding(
                    rule_id="CMP-08", status="fail", severity="high",
                    message_ar=f"عدم توافق كابل الشاشة: الشاشة الأصلية ({req.laptop_panel_pins}-pin) والبديلة ({req.replacement_panel_pins}-pin).",
                ))

        compatible = all(f.status != "fail" for f in findings) if findings else True
        return CompatibilityCheckResponse(
            compatible=compatible,
            recommended_psu_watts=recommended_watts,
            findings=findings,
        )
