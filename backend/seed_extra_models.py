from __future__ import annotations

import json
import logging
from database import execute, fetch_one

logger = logging.getLogger(__name__)

EXTRA_MODELS = [
    # ─────────────────────────── RAZER ───────────────────────────
    ("razer-blade-14", "Razer", "Blade", "Razer Blade 14 (2024)", "laptop", "gaming", 2024,
     "AMD Ryzen 9 8945HS", "DDR5-5600 SODIMM", "2x SODIMM", 64, 1,
     "1x M.2 NVMe PCIe 4.0 (2280)", "RTX 4060 / 4070", "14.0\" QHD+ 240Hz eDP 40-pin",
     "68.1 Wh", "230W Razer Proprietary", "2x USB4, 2x USB-A, HDMI 2.1, 3.5mm", "Del / F1", "F12", "medium",
     ["انتفاخ البطارية الشهير بسبب حرارة الهيكل الألمنيوم", "تلف محول الشحن الخاص"],
     "افحص انتفاخ البطارية دورياً؛ أزل المسامير Torx T5 دون شد مفرط عند التركيب."),
    ("razer-blade-16", "Razer", "Blade", "Razer Blade 16 (2024)", "laptop", "creator", 2024,
     "Intel Core i9-14900HX", "DDR5-5600 SODIMM", "2x SODIMM", 64, 1,
     "2x M.2 NVMe PCIe 4.0 (2280)", "RTX 4070 / 4080 / 4090", "16.0\" Dual-Mode Mini-LED / 240Hz OLED",
     "95.2 Wh", "280W / 330W Razer Proprietary", "TB4, USB-C, 3x USB-A, HDMI 2.1, SD", "Del / F1", "F12", "medium",
     ["ارتفاع حرارة منطقة VRM فوق لوحة المفاتيح", "أسعار قطع الغيار المرتفعة"],
     "نظّف زعانف غرفة البخار Vapor Chamber كل 6–12 شهراً."),

    # ─────────────────────────── LG ───────────────────────────
    ("lg-gram-16-17", "LG", "gram", "LG gram 16 / 17 (2024)", "laptop", "ultrabook", 2024,
     "Intel Core Ultra 5 125H / Ultra 7 155H", "LPDDR5X-7467", "Soldered (ملحومة)", 32, 0,
     "2x M.2 NVMe PCIe 4.0 (2280)", "Intel Arc / RTX 3050", "16\"/17\" WQXGA IPS eDP 40-pin",
     "77 Wh / 80 Wh / 90 Wh", "65W / 100W USB-C PD", "2x TB4, 2x USB-A, HDMI 2.1, microSD", "F2", "F10", "medium",
     ["مرونة الهيكل المغنيسيوم عند الضغط", "الرام ملحومة غير قابلة للترقية"],
     "يتميز بوجود منفذَي NVMe رغم الوزن الخفيف جداً (<1.35kg)."),

    # ─────────────────────────── GIGABYTE ───────────────────────────
    ("gigabyte-aero-16", "Gigabyte", "AERO", "Gigabyte AERO 16 OLED", "laptop", "creator", 2023,
     "Intel Core i7-13700H / i9-13900H", "DDR5-4800 SODIMM", "2x SODIMM", 64, 1,
     "2x M.2 NVMe PCIe 4.0 (2280)", "RTX 4060 / 4070", "16.0\" 4K+ OLED HDR",
     "88 Wh", "240W Barrel (20V)", "2x TB4, USB-C, USB-A, HDMI 2.1, microSD", "F2 / Del", "F12", "medium",
     ["تحديث برنامج GCC يسبب استهلاك بطارية", "حرارة مخرجات الشاشة الخلفية"],
     "جهاز قوي للمصممين بمعايرة ألوان X-Rite/Pantone."),
    ("gigabyte-g5-kf", "Gigabyte", "G-Series", "Gigabyte G5 / Aorus 15", "laptop", "gaming", 2023,
     "Intel Core i5-12500H / i7-13700H", "DDR4/DDR5 SODIMM", "2x SODIMM", 64, 1,
     "2x M.2 NVMe PCIe 4.0 (2280)", "RTX 4050 / 4060 / 4070", "15.6\" FHD 144Hz / QHD 165Hz",
     "54 Wh / 99 Wh", "150W / 240W Barrel", "USB-C, 2x USB-A, HDMI, MiniDP, RJ45", "F2", "F7 / F12", "easy",
     ["ضجيج مراوح مرتفع في G5 (هيكل Clevo)", "ضعف عمر البطارية"],
     "سهل الفك والترقية بشكل كامل من الغطاء السفلي."),

    # ─────────────────────────── TOSHIBA / DYNABOOK ───────────────────────────
    ("dynabook-tecra-a50", "Toshiba / Dynabook", "Tecra", "Dynabook Tecra A40 / A50", "laptop", "business", 2023,
     "Intel Core i5-1335U / i7-1355U", "DDR4-3200 SODIMM", "2x SODIMM", 32, 1,
     "1x M.2 NVMe PCIe 4.0 (2280)", "Intel Iris Xe", "14\"/15.6\" FHD Anti-glare eDP 30-pin",
     "53 Wh (4-cell)", "65W USB-C PD أو Barrel", "2x TB4, 2x USB-A, HDMI, RJ45, microSD", "F2", "F12", "easy",
     ["انقطاع بعض التعريفات القديمة بعد الترقية لـ Win11", "ضعف البطارية بعد 3 سنوات"],
     "أجهزة موثوقة جداً في القطاع التعليمي والمؤسسي وسهلة الصيانة."),

    # ─────────────────────────── FUJITSU ───────────────────────────
    ("fujitsu-lifebook-u7413", "Fujitsu", "Lifebook", "Fujitsu Lifebook U7413 / E5513", "laptop", "business", 2023,
     "Intel Core i5-1335U / i7-1355U", "DDR4-3200 SODIMM", "2x SODIMM", 64, 1,
     "1x M.2 NVMe PCIe 4.0 (2280)", "Intel Iris Xe", "14\"/15.6\" FHD IPS eDP 30-pin",
     "65 Wh (4-cell)", "65W USB-C PD", "2x TB4, 2x USB-A, HDMI, RJ45, VGA/SD", "F2", "F12", "easy",
     ["توفر قطع الغيار المحدود محلياً", "صعوبة إيجاد لوحة مفاتيح عربية أصلية"],
     "صناعة يابانية متينة بمزايا صيانة سهلة ومنفذ RJ45 كامل الحجم."),

    # ─────────────────────────── SONY / VAIO ───────────────────────────
    ("vaio-sx14", "VAIO / Sony", "SX Series", "VAIO SX14", "laptop", "ultrabook", 2023,
     "Intel Core i7-1360P", "LPDDR5-4800", "Soldered (ملحومة)", 32, 0,
     "1x M.2 NVMe PCIe 4.0 (2280)", "Intel Iris Xe", "14.0\" FHD / 4K UHD",
     "53 Wh", "65W USB-C PD", "2x TB4, 2x USB-A, HDMI, RJ45", "F2 / Assist", "F11", "medium",
     ["الرام ملحومة غير قابلة للترقية", "كابل البطارية حساس جداً"],
     "في أجهزة Sony VAIO القديمة استخدم زر Assist للدخول إلى BIOS والاستعادة."),

    # ─────────────────────────── XIAOMI / REDMI ───────────────────────────
    ("xiaomi-redmibook-pro-16", "Xiaomi", "RedmiBook", "Xiaomi RedmiBook Pro 14 / 16 (2024)", "laptop", "ultrabook", 2024,
     "Intel Core Ultra 5 125H / Ultra 7 155H", "LPDDR5X-7467", "Soldered (ملحومة)", 32, 0,
     "2x M.2 NVMe PCIe 4.0 (2242 + 2280)", "Intel Arc Graphics", "14\"/16\" 2.8K/3.1K 120/165Hz",
     "80 Wh / 99 Wh", "100W / 140W USB-C PD", "TB4, USB-C, 2x USB-A, HDMI 2.1", "F2", "F12", "medium",
     ["واجهات BIOS صينية/إنجليزية تتطلب حذر", "تعريفات الصوت والكاميرا تحتاج حزمة Xiaomi الرسمية"],
     "احرص على تنزيل التعريفات الرسمية قبل إعادة تثبيت Windows نظيف."),

    # ─────────────────────────── HONOR ───────────────────────────
    ("honor-magicbook-x16", "Honor", "MagicBook", "Honor MagicBook X16 Pro", "laptop", "consumer", 2024,
     "Intel Core i5-13420H / Ryzen 7 7840HS", "LPDDR4X / LPDDR5", "Soldered (ملحومة)", 16, 0,
     "2x M.2 NVMe PCIe 4.0 (2242 + 2280)", "Intel Iris Xe / Radeon 780M", "16.0\" FHD+ IPS",
     "60 Wh", "65W USB-C PD", "USB-C, 2x USB-A, HDMI, 3.5mm", "F2", "F12", "easy",
     ["الرام ملحومة غير قابلة للترقية", "تعطل Honor PC Manager بعد تحديث Windows"],
     "يحتوي على منفذ تخزين إضافي M.2 2242 للترقية السريعة."),

    # ─────────────────────────── PANASONIC ───────────────────────────
    ("panasonic-toughbook-55", "Panasonic", "Toughbook", "Panasonic Toughbook 55 (Semi-Rugged)", "laptop", "business", 2023,
     "Intel Core i5-1345U / i7-1370P", "DDR4-3200 SODIMM", "2x SODIMM", 64, 1,
     "1–2x Quick-Release NVMe SSD Caddy", "Intel Iris Xe / RTX A500", "14.0\" FHD 1000-nit Touch",
     "68 Wh (يدعم بطاريتين Hot-Swap)", "90W / 120W Barrel (15.6V/16V)", "TB4, USB-A, HDMI, RJ45, Modular xPAK", "F2", "F12", "easy",
     ["تلف أغطية المنافذ المطاطية المقاومة للغبار/الماء", "سعر البطارية الأصلية مرتفع"],
     "مصمم للصيانة الميدانية والعمل الشاق في المصانع والصحراء؛ الأقراص والبطاريات قابلة للتبديل السريع."),

    # ─────────────────────────── FRAMEWORK & SYSTEM76 ───────────────────────────
    ("framework-13-16", "Framework", "Modular", "Framework Laptop 13 / 16 (Modular)", "laptop", "business", 2024,
     "AMD Ryzen 7 7840U / 7840HS / Intel Ultra", "DDR5-5600 SODIMM", "2x SODIMM", 64, 1,
     "1–2x M.2 NVMe PCIe 4.0 (2280)", "Radeon 780M / RX 7700S Module", "13.5\"/16\" QHD+ 120/165Hz",
     "55 Wh / 85 Wh", "60W / 180W USB-C PD 3.1", "بطاقات منافذ Expansion Cards قابلة للتبديل", "F2", "F12", "easy",
     ["ثبات بعض كروت USB4 الخارجية", "متوفر بالطلب المباشر وليس محلياً"],
     "المعيار العالمي لقابلية الإصلاح (Repairability 10/10) — جميع القطع موثقة برمز QR."),
    ("system76-oryx-pro", "System76", "Linux Native", "System76 Lemur Pro / Oryx Pro", "laptop", "creator", 2024,
     "Intel Core Ultra / i9-14900HX", "DDR5 SODIMM", "2x SODIMM", 96, 1,
     "2x M.2 NVMe PCIe 4.0 (2280)", "Intel Arc / RTX 4060 / 4070", "14\"/16\" FHD+/QHD+ Matte",
     "73 Wh / 80 Wh", "65W USB-C / 240W Barrel", "TB4, USB-A, HDMI, MiniDP, RJ45, SD", "Esc / F2", "Esc", "easy",
     ["متوافق 100% مع Pop!_OS وLinux", "دعم Coreboot مفتوح المصدر"],
     "يستخدم Open Firmware (Coreboot) ما يجعله مثالياً للباحثين ومطوري Linux."),

    # ─────────────────────────── MINI PCs & OEM WORKSTATIONS / SERVERS ───────────────────────────
    ("intel-nuc-13-pro", "Intel / ASUS NUC", "Mini PC", "Intel NUC 13 Pro / Beelink SER8", "desktop", "business", 2024,
     "Intel Core i7-1360P / Ryzen 7 8845HS", "DDR4/DDR5 SODIMM", "2x SODIMM", 64, 1,
     "1–2x M.2 NVMe + 2.5\" SATA", "Iris Xe / Radeon 780M", "Dual HDMI 2.1 + Dual TB4/USB4",
     "بدون بطارية", "90W / 120W محول خارجي (19V)", "USB4, USB 3.2, 2.5GbE RJ45, HDMI", "F2 / Del", "F10 / F7", "easy",
     ["انخفاض سرعة المروحة بسبب تجمع الغبار الناعم", "حرارة SSD داخل الهيكل الضيق"],
     "خيار ممتاز كخادم منزلي (Homelab) أو محطة وكيل ذكي محلي (Edge AI)."),
    ("hp-z4-g5-ws", "HP", "Z-Workstation", "HP Z4 G5 Tower Workstation", "workstation", "server", 2024,
     "Intel Xeon W3 / W5 / W7 (LGA4677)", "DDR5 ECC RDIMM", "8x DIMM", 512, 1,
     "4x M.2 NVMe + 4x SATA/SAS Bays", "Dual RTX 4000–6000 Ada", "خارجي DisplayPort 1.4",
     "بدون بطارية", "525W / 775W / 1125W 80+ Platinum", "10GbE اختياري, USB-C 20Gbps, PCIe Gen5", "F10", "F9", "easy",
     ["تتطلب ذاكرة ECC RDIMM فقط (لا تقبل UDIMM العادية)", "ثمن PSU الأصلي مرتفع"],
     "أيقونة محطات العمل للهندسة والذكاء الاصطناعي المحلي (On-Premise)."),
    ("dell-poweredge-t150", "Dell", "PowerEdge", "Dell PowerEdge T150 Entry Server", "desktop", "server", 2023,
     "Intel Xeon E-2300 Series (LGA1200)", "DDR4 ECC UDIMM", "4x DIMM", 128, 1,
     "4x 3.5\" SATA/SAS + RAID PERC", "Matrox G200 (مدمجة للإدارة)", "VGA + iDRAC9",
     "بدون بطارية", "300W / 400W Bronze Server PSU", "2x 1GbE, iDRAC, USB 3.2, Serial", "F2", "F11", "easy",
     ["رفض الذاكرة غير ECC", "تحذيرات مراوح عند تركيب كروت PCIe غير معتمدة من Dell"],
     "مناسب للشركات الصغيرة والمتوسطة لتشغيل أنظمة ERP وقواعد البيانات المحلية."),
]


async def seed_extra_models() -> None:
    existing = await fetch_one("SELECT COUNT(*) AS cnt FROM device_models;")
    if existing and existing["cnt"] >= 58:
        logger.info("Extra brand models already seeded (%s total)", existing["cnt"])
        return

    logger.info("Seeding %s extra global brand models...", len(EXTRA_MODELS))
    for m in EXTRA_MODELS:
        await execute(
            """
            INSERT OR REPLACE INTO device_models (
                id, brand, series, model_name, device_type, segment, release_year,
                cpu_options, ram_type, ram_slots, max_ram_gb, upgradeable_ram,
                storage_slots, gpu_options, display_panel, battery_wh, charger_spec,
                ports_summary, bios_key, boot_key, disassembly_difficulty,
                common_issues_json, service_notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            """,
            (
                m[0], m[1], m[2], m[3], m[4], m[5], m[6],
                m[7], m[8], m[9], m[10], m[11],
                m[12], m[13], m[14], m[15], m[16],
                m[17], m[18], m[19], m[20],
                json.dumps(m[21], ensure_ascii=False), m[22],
            ),
        )
    logger.info("Seeded extra brand models successfully.")
