from __future__ import annotations

import json
import logging
from database import execute, fetch_one

logger = logging.getLogger(__name__)


HARDWARE_COMPONENTS = [
    {
        "id": "cpu",
        "category": "cpu",
        "name_ar": "المعالج والمقابس",
        "name_en": "CPU & Sockets",
        "device_scope": "both",
        "image_path": "/images/cpu-socket.svg",
        "summary_ar": "وحدة المعالجة المركزية (Intel, AMD, Apple Silicon) مع المقابس المكتبية (LGA/AM) وحزم اللابتوب الملحومة (BGA).",
        "specs": {
            "vendors": ["Intel", "AMD", "Apple Silicon"],
            "desktop_sockets": ["LGA1700", "LGA1851", "LGA1200", "LGA1151", "AM4", "AM5"],
            "mobile_packaging": ["BGA (Soldered)", "FP7/FP8", "FCBGA1744", "FCBGA1964"],
            "key_metrics": ["socket", "tdp_watts", "max_boost_power_watts", "integrated_gpu", "memory_controller_type", "pcie_lanes_version"],
        },
        "key_interfaces": ["Socket Pins / LGA Pads", "IMC Memory Channels", "PCIe Lanes (x16 + x4)", "Integrated Graphics Engine"],
    },
    {
        "id": "motherboard",
        "category": "motherboard",
        "name_ar": "اللوحة الأم والشرائح",
        "name_en": "Motherboard & Chipsets",
        "device_scope": "both",
        "image_path": "/images/motherboard-chipset.svg",
        "summary_ar": "اللوحة الرئيسية التي تربط جميع المكونات وتحدد الشريحة (Chipset) ومقاس الهيكل والمنافذ المدعومة.",
        "specs": {
            "form_factors": ["ATX", "Micro-ATX", "Mini-ITX", "E-ATX", "Laptop Proprietary Logic Board"],
            "chipsets": {
                "Intel LGA1700": ["H610", "B660", "B760", "H670", "H770", "Z690", "Z790"],
                "Intel LGA1851": ["H810", "B860", "Z890"],
                "AMD AM4": ["A320", "A520", "B450", "B550", "X470", "X570"],
                "AMD AM5": ["A620", "B650", "B650E", "B850", "X670", "X670E", "X870", "X870E"],
            },
        },
        "key_interfaces": ["DIMM / SODIMM Slots", "M.2 NVMe Slots", "SATA III Ports", "PCIe x16 Slot", "VRM Phases", "ATX 24-pin & EPS 8-pin"],
    },
    {
        "id": "ram",
        "category": "ram",
        "name_ar": "الذاكرة العشوائية (RAM)",
        "name_en": "Memory (DDR3–DDR5)",
        "device_scope": "both",
        "image_path": "/images/ram-ddr.svg",
        "summary_ar": "أجيال الذاكرة المكتبية (DIMM) والمحمولة (SODIMM/LPDDR) مع فروقات الجهد الكهربائي وقواعد عدم الخلط.",
        "specs": {
            "generations": ["DDR3", "DDR3L", "DDR4", "DDR5", "LPDDR4X", "LPDDR5", "LPDDR5X"],
            "form_factors": ["DIMM (Desktop 288/240-pin)", "SODIMM (Laptop 260/262-pin)", "Soldered On-Board"],
            "voltages_v": {"DDR3": 1.5, "DDR3L": 1.35, "DDR4": 1.2, "DDR5": 1.1},
            "rules": ["ممنوع خلط أجيال DDR مختلفة", "ذاكرة LPDDR ملحومة وغير قابلة للترقية", "تعمل الذاكرة بسرعة أبطأ قطعة عند عدم التطابق"],
        },
        "key_interfaces": ["240-pin DDR3", "288-pin DDR4/DDR5", "260-pin DDR4 SODIMM", "262-pin DDR5 SODIMM"],
    },
    {
        "id": "storage",
        "category": "storage",
        "name_ar": "وحدات التخزين",
        "name_en": "Storage (HDD / SATA / NVMe)",
        "device_scope": "both",
        "image_path": "/images/storage-nvme.svg",
        "summary_ar": "أقراص HDD وSATA SSD وM.2 NVMe بأطوالها القياسية ومفاتيحها (B+M Key مقابل M Key) وبروتوكولات النقل.",
        "specs": {
            "types": ["3.5-inch SATA HDD", "2.5-inch SATA HDD/SSD", "M.2 SATA (B+M Key)", "M.2 NVMe PCIe Gen3/Gen4/Gen5 (M Key)"],
            "m2_lengths_mm": ["2230", "2242", "2280"],
            "interfaces": ["SATA III (6 Gbps)", "PCIe 3.0 x4", "PCIe 4.0 x4", "PCIe 5.0 x4"],
        },
        "key_interfaces": ["SATA Data + Power", "M.2 Key M (NVMe)", "M.2 Key B+M (SATA)", "S.M.A.R.T Health Telemetry"],
    },
    {
        "id": "gpu",
        "category": "gpu",
        "name_ar": "كرت الشاشة (GPU)",
        "name_en": "Graphics Processing Unit",
        "device_scope": "both",
        "image_path": "/images/gpu-graphics.svg",
        "summary_ar": "الرسوميات المدمجة والمنفصلة مع موصلات الطاقة وقيود الطول والسُمك والقدرة الدنيا لمزود الطاقة.",
        "specs": {
            "types": ["Integrated (Intel UHD/Iris Xe/Arc, AMD Radeon)", "Discrete Desktop (PCIe x16)", "Discrete Laptop (MXM / Soldered dGPU)"],
            "power_connectors": ["PCIe Slot Only (<=75W)", "6-pin (75W)", "8-pin (150W)", "12VHPWR / 12V-2x6 (up to 600W)"],
            "physical_constraints": ["length_mm", "slot_width (2 / 2.5 / 3-slot)", "minimum_psu_watts"],
        },
        "key_interfaces": ["PCIe x16 Edge Connector", "HDMI 2.1", "DisplayPort 2.1", "6+2-pin / 12V-2x6 Power"],
    },
    {
        "id": "psu",
        "category": "psu",
        "name_ar": "مزود الطاقة والشواحن",
        "name_en": "PSU & Laptop Chargers",
        "device_scope": "both",
        "image_path": "/images/psu-charger.svg",
        "summary_ar": "مزودات الطاقة المكتبية بتصنيفات الكفاءة، ومحولات شحن اللابتوب مع معرّف السن الذكي (Smart-Pin ID) وUSB-C PD.",
        "specs": {
            "form_factors": ["ATX", "SFX", "SFX-L", "TFX", "External AC Brick (Laptop)"],
            "efficiency_ratings": ["80 PLUS White", "Bronze", "Silver", "Gold", "Platinum", "Titanium"],
            "laptop_charger_specs": ["19V / 19.5V / 20V", "USB-C PD (5V–28V)", "Smart-Pin ID (Dell/HP)"],
        },
        "key_interfaces": ["24-pin ATX", "4+4-pin EPS CPU", "6+2-pin PCIe", "SATA Power", "DC Barrel / USB-C PD"],
    },
    {
        "id": "cooling",
        "category": "cooling",
        "name_ar": "نظام التبريد",
        "name_en": "Cooling Systems",
        "device_scope": "both",
        "image_path": "/images/cooling-system.svg",
        "summary_ar": "مشتتات الهواء والسائل المكتبية، ومراوح اللابتوب وأنابيب النحاس وغرفة البخار ومواد التوصيل الحراري.",
        "specs": {
            "desktop": ["Air Tower Cooler", "Low-Profile Air", "AIO Liquid (120/240/360mm)"],
            "laptop": ["Single/Dual Blower Fan", "Copper Heatpipes", "Vapor Chamber", "Thermal Paste / PTM7950 / Liquid Metal"],
        },
        "key_interfaces": ["4-pin PWM Fan Header", "AIO Pump Header", "Copper Coldplate", "Exhaust Fin Stack"],
    },
    {
        "id": "display_keyboard",
        "category": "display",
        "name_ar": "الشاشة وكابلها ولوحة المفاتيح",
        "name_en": "Display (eDP) & Keyboard",
        "device_scope": "laptop",
        "image_path": "/images/display-edp.svg",
        "summary_ar": "شاشات اللابتوب (eDP 30-pin و40-pin) وفيوز الإضاءة الخلفية وكابلات لوحة المفاتيح (ZIF Ribbon).",
        "specs": {
            "display_connectors": ["eDP 30-pin (FHD 60Hz)", "eDP 40-pin (QHD/4K/High Refresh/Touch)", "Backlight Fuse on Motherboard"],
            "keyboard": ["Internal Ribbon Cable (ZIF)", "Backlight Ribbon", "Top-case Riveted vs Replaceable"],
        },
        "key_interfaces": ["eDP 30-pin", "eDP 40-pin", "Backlight Power Rail", "ZIF Ribbon Connector"],
    },
    {
        "id": "battery",
        "category": "battery",
        "name_ar": "البطارية ونظام الإدارة (BMS)",
        "name_en": "Laptop Battery & BMS",
        "device_scope": "laptop",
        "image_path": "/images/battery-safety.svg",
        "summary_ar": "بطاريات الليثيوم (Li-Ion / Li-Polymer)، عدد الخلايا وسعة Wh، ودائرة الحماية وإجراءات السلامة ضد الانتفاخ.",
        "specs": {
            "chemistry": ["Li-Ion", "Li-Polymer"],
            "cell_counts": ["3-cell", "4-cell", "6-cell"],
            "monitoring": ["Wh rating", "Wear Level %", "Cycle Count", "BMS Controller"],
        },
        "key_interfaces": ["Multi-pin BMS Header", "SMBus Telemetry", "Charge/Discharge MOSFETs"],
    },
]

COMPATIBILITY_RULES = [
    ("CMP-01", "CPU socket must strictly match Motherboard socket and BIOS generation support.", "يجب أن يتطابق مقبس المعالج تماماً مع مقبس اللوحة الأم وإصدار BIOS الداعم للجيل.", "critical"),
    ("CMP-02", "RAM generation (DDR3/DDR4/DDR5) and form factor (DIMM vs SODIMM) must match motherboard/laptop slots.", "يجب أن يتطابق جيل الذاكرة (DDR3/4/5) وشكلها الفيزيائي (DIMM/SODIMM) مع منافذ اللوحة.", "critical"),
    ("CMP-03", "M.2 slot protocol (NVMe PCIe vs SATA) and physical length (2230/2242/2280) must match SSD.", "يجب أن يتوافق بروتوكول منفذ M.2 (NVMe أو SATA) وطوله الفيزيائي (2230/2242/2280) مع القرص.", "critical"),
    ("CMP-04", "PSU continuous wattage >= (CPU PL2 + GPU Peak + 100W headroom) and must include required PCIe/EPS connectors.", "يجب أن تكفي قدرة مزود الطاقة المستمرة = (ذروة المعالج + ذروة الكرت + 100W هامش أمان) مع توفر الموصلات المطلوبة.", "critical"),
    ("CMP-05", "Desktop Case max_gpu_length_mm >= GPU length_mm and max_cooler_height_mm >= Cooler height_mm.", "يجب أن يستوعب هيكل الجهاز طول كرت الشاشة وارتفاع مشتت الحرارة.", "high"),
    ("CMP-06", "Motherboard form factor (ATX/mATX/ITX) must fit Case mounting standoffs.", "يجب أن يتوافق مقاس اللوحة الأم (ATX / mATX / ITX) مع قواعد تثبيت الهيكل.", "critical"),
    ("CMP-07", "Laptop replacement charger voltage must match exact OEM voltage; wattage must be >= OEM wattage; smart-pin ID required for Dell/HP.", "يجب أن يطابق جهد الشاحن البديل جهد المصنع تماماً مع قدرة واط مساوية أو أعلى، ودعم Smart-Pin لأجهزة Dell/HP.", "critical"),
    ("CMP-08", "Laptop replacement panel eDP pin count (30 vs 40 pin), resolution, and mounting brackets must match original panel.", "يجب أن يتطابق عدد دبابيس كابل الشاشة (eDP 30 أو 40 pin) والدقة ومقاس التثبيت مع الشاشة الأصلية.", "high"),
]

SAMPLE_PARTS = [
    # CPUs
    ("cpu-i5-13600k", "cpu", "Intel Core i5-13600K", "Intel", "desktop", {"socket": "LGA1700", "pl2_watts": 181, "ram_support": ["DDR4", "DDR5"]}),
    ("cpu-r5-7600x", "cpu", "AMD Ryzen 5 7600X", "AMD", "desktop", {"socket": "AM5", "pl2_watts": 142, "ram_support": ["DDR5"]}),
    ("cpu-r7-5800x", "cpu", "AMD Ryzen 7 5800X", "AMD", "desktop", {"socket": "AM4", "pl2_watts": 142, "ram_support": ["DDR4"]}),
    ("cpu-u7-265k", "cpu", "Intel Core Ultra 7 265K", "Intel", "desktop", {"socket": "LGA1851", "pl2_watts": 250, "ram_support": ["DDR5"]}),
    # Motherboards
    ("mb-b760-d4", "motherboard", "B760M Pro DDR4 (Micro-ATX)", "MSI", "desktop", {"socket": "LGA1700", "ram_gen": "DDR4", "ram_form": "DIMM", "m2_protocol": "NVMe", "m2_max_length": 2280, "form_factor": "Micro-ATX"}),
    ("mb-z790-d5", "motherboard", "Z790 Gaming DDR5 (ATX)", "ASUS", "desktop", {"socket": "LGA1700", "ram_gen": "DDR5", "ram_form": "DIMM", "m2_protocol": "NVMe", "m2_max_length": 2280, "form_factor": "ATX"}),
    ("mb-b650-d5", "motherboard", "B650 Tomahawk DDR5 (ATX)", "MSI", "desktop", {"socket": "AM5", "ram_gen": "DDR5", "ram_form": "DIMM", "m2_protocol": "NVMe", "m2_max_length": 2280, "form_factor": "ATX"}),
    ("mb-b550-d4", "motherboard", "B550M Aorus DDR4 (Micro-ATX)", "Gigabyte", "desktop", {"socket": "AM4", "ram_gen": "DDR4", "ram_form": "DIMM", "m2_protocol": "NVMe", "m2_max_length": 2280, "form_factor": "Micro-ATX"}),
    ("mb-z890-d5", "motherboard", "Z890 Prime DDR5 (ATX)", "ASUS", "desktop", {"socket": "LGA1851", "ram_gen": "DDR5", "ram_form": "DIMM", "m2_protocol": "NVMe", "m2_max_length": 2280, "form_factor": "ATX"}),
    # RAM
    ("ram-d4-dimm", "ram", "16GB DDR4-3200 Desktop (DIMM)", "Kingston", "desktop", {"ram_gen": "DDR4", "ram_form": "DIMM", "voltage": 1.2}),
    ("ram-d5-dimm", "ram", "32GB DDR5-5600 Desktop (DIMM)", "Corsair", "desktop", {"ram_gen": "DDR5", "ram_form": "DIMM", "voltage": 1.1}),
    ("ram-d4-sodimm", "ram", "16GB DDR4-3200 Laptop (SODIMM)", "Crucial", "laptop", {"ram_gen": "DDR4", "ram_form": "SODIMM", "voltage": 1.2}),
    # Storage
    ("ssd-nvme-2280", "storage", "1TB M.2 NVMe PCIe 4.0 (2280)", "Samsung", "both", {"protocol": "NVMe", "length_mm": 2280, "interface": "PCIe 4.0 x4"}),
    ("ssd-nvme-2230", "storage", "512GB M.2 NVMe PCIe 4.0 (2230)", "WD", "laptop", {"protocol": "NVMe", "length_mm": 2230, "interface": "PCIe 4.0 x4"}),
    ("ssd-m2-sata", "storage", "512GB M.2 SATA B+M Key (2280)", "Kingston", "both", {"protocol": "SATA", "length_mm": 2280, "interface": "SATA III"}),
    # GPUs
    ("gpu-rtx-4060", "gpu", "RTX 4060 8GB (240mm)", "NVIDIA", "desktop", {"peak_watts": 115, "length_mm": 240, "connector": "8-pin"}),
    ("gpu-rtx-4070ti", "gpu", "RTX 4070 Ti 12GB (310mm)", "NVIDIA", "desktop", {"peak_watts": 285, "length_mm": 310, "connector": "12VHPWR"}),
    ("gpu-rx-7600", "gpu", "Radeon RX 7600 8GB (250mm)", "AMD", "desktop", {"peak_watts": 165, "length_mm": 250, "connector": "8-pin"}),
    ("gpu-igpu", "gpu", "Integrated Graphics (iGPU Only)", "Integrated", "both", {"peak_watts": 0, "length_mm": 0, "connector": "none"}),
    # PSUs
    ("psu-450w", "psu", "450W 80+ Bronze ATX", "Generic", "desktop", {"watts": 450, "connectors": ["8-pin"]}),
    ("psu-650w", "psu", "650W 80+ Gold ATX", "Seasonic", "desktop", {"watts": 650, "connectors": ["8-pin", "6+2-pin"]}),
    ("psu-850w", "psu", "850W 80+ Gold ATX 3.0", "Corsair", "desktop", {"watts": 850, "connectors": ["8-pin", "6+2-pin", "12VHPWR"]}),
    # Cases
    ("case-itx", "pc_case", "Compact Mini-ITX Case", "CoolerMaster", "desktop", {"supported_mb": ["Mini-ITX"], "max_gpu_length_mm": 260}),
    ("case-matx", "pc_case", "Micro-ATX Tower Case", "NZXT", "desktop", {"supported_mb": ["Micro-ATX", "Mini-ITX"], "max_gpu_length_mm": 300}),
    ("case-atx", "pc_case", "Full Mid-Tower ATX Case", "Fractal", "desktop", {"supported_mb": ["ATX", "Micro-ATX", "Mini-ITX"], "max_gpu_length_mm": 360}),
]

OPERATING_SYSTEMS = [
    (
        "windows",
        "Windows",
        ["Windows 10 (22H2)", "Windows 11 (23H2 / 24H2)"],
        ["64-bit CPU (8th Gen Intel / Ryzen 2000+)", "TPM 2.0", "Secure Boot capable", "4 GB+ RAM", "64 GB+ Storage", "UEFI firmware"],
        ["WinRE (Windows Recovery Environment)", "Startup Repair", "DISM /Online /Cleanup-Image /RestoreHealth", "sfc /scannow", "bcdboot /fixboot", "System Restore"],
        ["Windows Update", "OEM SupportAssist / Vantage / MyASUS", "Intel / AMD / NVIDIA official packages"],
    ),
    (
        "linux",
        "Linux",
        ["Ubuntu LTS (22.04 / 24.04)", "Fedora Workstation", "Debian Stable", "Linux Mint"],
        ["x86_64 or ARM64 CPU", "2–4 GB+ RAM", "25 GB+ Storage", "UEFI or Legacy BIOS"],
        ["GRUB Rescue", "Live USB chroot", "fsck", "journalctl -p 3 -xb", "dmesg --level=err,warn"],
        ["Linux Kernel built-in modules", "Proprietary NVIDIA driver", "fwupd (LVFS firmware updates)"],
    ),
    (
        "macos",
        "macOS",
        ["Ventura (13)", "Sonoma (14)", "Sequoia (15)"],
        ["Apple Silicon (M1–M4) or supported Intel Mac", "8 GB+ Unified Memory", "45 GB+ free storage"],
        ["macOS Recovery (Cmd+R / Power hold)", "Disk Utility First Aid", "Apple Diagnostics (D key)", "DFU Mode Restore (Apple Configurator)"],
        ["Signed System Volume / Apple Software Update"],
    ),
]

BIOS_SETTINGS = [
    ("bios-secure-boot", "Secure Boot", "Verifies signed bootloaders; required for Win11, sometimes toggled for Linux dual-boot", "يتحقق من توقيع مُحمّل الإقلاع؛ مطلوب لويندوز 11 وقد يُعطّل مؤقتاً لتثبيت Linux المزدوج.", "high"),
    ("bios-tpm", "TPM 2.0 / fTPM / PTT", "Hardware root of trust for BitLocker & Windows 11", "جذر الثقة العتادي المطلوب لتشفير BitLocker وتثبيت Windows 11.", "high"),
    ("bios-sata", "SATA Operation (AHCI vs RAID/RST)", "Mismatch causes INACCESSIBLE_BOOT_DEVICE BSOD after BIOS reset", "تغيير الوضع بين AHCI وRAID بعد إعادة ضبط BIOS يسبب الشاشة الزرقاء INACCESSIBLE_BOOT_DEVICE.", "critical"),
    ("bios-xmp", "XMP / EXPO", "RAM overclock profile; unstable XMP causes random crashes/BSOD", "ملف كسر سرعة الذاكرة؛ عدم استقراره يسبب تجمّد أو شاشة زرقاء عشوائية.", "medium"),
    ("bios-virt", "Virtualization (VT-x / AMD-V)", "Required for VMs, WSL2, Docker", "ضروري لتشغيل الآلات الافتراضية وWSL2 وDocker.", "normal"),
    ("bios-fastboot", "Fast Boot", "Skips full POST hardware init; disable when troubleshooting boot/USB", "يتجاوز الفحص الكامل أثناء الإقلاع؛ يُنصح بتعطيله عند استكشاف أعطال USB/الإقلاع.", "normal"),
]

BOOT_KEYS = [
    ("bk-hp", "HP", "F10 / Esc", "F9"),
    ("bk-dell", "Dell", "F2", "F12"),
    ("bk-lenovo", "Lenovo", "F1 / F2 / Novo Button", "F12"),
    ("bk-asus", "ASUS", "F2 / Del", "Esc / F8"),
    ("bk-acer", "Acer", "F2", "F12"),
    ("bk-msi", "MSI", "Del", "F11"),
]

DIAGNOSTIC_TOOLS = [
    ("dt-smart", "Storage Health (S.M.A.R.T)", "صحة الأقراص (S.M.A.R.T)", ["smartctl (smartmontools)", "CrystalDiskInfo", "NVMe-cli"], ["Reallocated_Sector_Ct (05)", "Current_Pending_Sector (C5)", "Uncorrectable_Sector_Ct (C6)", "Media_Wearout_Indicator", "Temperature_Celsius", "Percentage_Used (NVMe)"]),
    ("dt-mem", "Memory Testing", "اختبار الذاكرة (RAM)", ["MemTest86+", "Windows Memory Diagnostic (mdsched)", "memtester (Linux)"], ["Address walking test", "Bit fade / Hammer errors", "Dual-channel slot isolation"]),
    ("dt-stress", "Stress & Thermal Testing", "اختبار الإجهاد والحرارة", ["OCCT", "Prime95", "FurMark", "stress-ng", "HWiNFO64", "lm-sensors"], ["CPU Package Temp", "GPU Hotspot", "Fan RPM", "Power Draw (W)", "Thermal Throttling Flag"]),
    ("dt-logs", "System & Event Logs", "سجلات الأحداث والنظام", ["Windows Event Viewer", "Reliability Monitor", "journalctl / dmesg", "Apple Console / log show"], ["Event ID 41 (Kernel-Power)", "WHEA-Logger Hardware Errors", "Minidump (.dmp) crash stacks"]),
]

BEEP_CODES = [
    ("bc-dell-1", "Dell", "2 Amber / 1 White", "CPU failure", "عطل في المعالج (CPU)", "critical"),
    ("bc-dell-2", "Dell", "2 Amber / 3 White", "No memory / RAM detected", "لا توجد ذاكرة (RAM) مكتشفة", "high"),
    ("bc-dell-3", "Dell", "2 Amber / 4 White", "Memory / RAM failure", "عطل في شريحة الذاكرة (RAM)", "high"),
    ("bc-dell-4", "Dell", "2 Amber / 7 White", "LCD failure", "عطل في شاشة اللابتوب (LCD/eDP)", "high"),
    ("bc-dell-5", "Dell", "3 Amber / 6 White", "BIOS corruption / recovery triggered", "تلف في BIOS أو تفعيل وضع الاستعادة", "critical"),
    ("bc-hp-1", "HP", "3 Long / 2 Short", "Memory error (re-seat or replace RAM)", "خطأ ذاكرة — أعد تركيب الرام أو استبدلها", "high"),
    ("bc-hp-2", "HP", "CapsLock 3 Blinks", "Memory module error", "عطل في وحدة الذاكرة (RAM)", "high"),
    ("bc-hp-3", "HP", "CapsLock 5 Blinks", "General system board / BIOS failure", "عطل عام في اللوحة الأم أو BIOS", "critical"),
    ("bc-hp-4", "HP", "CapsLock 2 Blinks", "BIOS corruption", "تلف في ملف BIOS", "critical"),
    ("bc-ami-1", "AMI", "1 Short", "DRAM refresh failure", "خطأ في تحديث الذاكرة (DRAM Refresh)", "high"),
    ("bc-ami-2", "AMI", "3 Short", "Base 64K RAM failure", "عطل في قطاع الذاكرة الأساسي (64K RAM)", "high"),
    ("bc-ami-3", "AMI", "5 Short", "Processor failure", "عطل في المعالج (CPU)", "critical"),
    ("bc-ami-4", "AMI", "1 Long / 2 Short", "Display / GPU adapter error", "عطل في كرت الشاشة أو مخرج العرض", "high"),
    ("bc-len-1", "Lenovo", "3 Short / 1 Pause", "RAM not detected or faulty", "الذاكرة غير مكتشفة أو تالفة", "high"),
    ("bc-len-2", "Lenovo", "4 Short Beeps", "System board / security chip error", "عطل في اللوحة الأم أو شريحة الأمان", "critical"),
]

SENSOR_PERMISSIONS = [
    # Standard (no admin)
    ("sp-w-s1", "Windows", "standard", "OS version, build, uptime, hostname (Win32_OperatingSystem)", "إصدار النظام، البناء، زمن التشغيل، واسم الجهاز"),
    ("sp-w-s2", "Windows", "standard", "CPU model, core count, current load (Win32_Processor)", "طراز المعالج، عدد الأنوية، ونسبة الحمل"),
    ("sp-w-s3", "Windows", "standard", "Total/Free physical RAM (GlobalMemoryStatusEx)", "إجمالي الذاكرة المتاحة والمستخدمة"),
    ("sp-w-s4", "Windows", "standard", "Battery charge %, AC status (Win32_Battery)", "نسبة شحن البطارية وحالة توصيل الشاحن"),
    ("sp-w-s5", "Windows", "standard", "Logical disk free/total space (Win32_LogicalDisk)", "المساحة الحرة والإجمالية للأقراص المنطقية"),
    ("sp-w-s6", "Windows", "standard", "Network adapters & IP config", "محولات الشبكة وإعدادات IP"),
    ("sp-w-s7", "Windows", "standard", "Installed applications & Application Event Logs", "البرامج المثبتة وسجلات أحداث التطبيقات"),
    ("sp-l-s1", "Linux", "standard", "/proc/cpuinfo, /proc/meminfo, /proc/uptime, uname -a", "بيانات المعالج والذاكرة والنواة وزمن التشغيل"),
    ("sp-l-s2", "Linux", "standard", "Battery status via /sys/class/power_supply/BAT*", "حالة البطارية ومصدر الطاقة"),
    ("sp-l-s3", "Linux", "standard", "CPU/NVMe temps via thermal_zone* and hwmon", "درجات حرارة المعالج وNVMe من hwmon"),
    ("sp-l-s4", "Linux", "standard", "df -h, lsblk, lspci, lsusb, journalctl --user", "الأقراص والأجهزة الطرفية وسجلات المستخدم"),
    ("sp-m-s1", "macOS", "standard", "sysctl hw.memsize, machdep.cpu, sw_vers", "مواصفات المعالج والذاكرة وإصدار macOS"),
    ("sp-m-s2", "macOS", "standard", "pmset -g batt (battery health & cycle count)", "صحة البطارية وعدد الدورات"),
    ("sp-m-s3", "macOS", "standard", "diskutil list / df -h / system_profiler", "قائمة الأقراص وتقرير العتاد الأساسي"),
    # Admin / Root
    ("sp-w-a1", "Windows", "admin", "Direct NVMe/SATA S.M.A.R.T raw attributes (smartctl / DeviceIoControl)", "قراءة S.M.A.R.T الخام للأقراص عبر DeviceIoControl"),
    ("sp-w-a2", "Windows", "admin", "Low-level CPU/GPU temps, voltages, fan RPM (Ring-0 driver)", "حرارة وجهد وسرعة المراوح المنخفضة عبر تعريف Ring-0"),
    ("sp-w-a3", "Windows", "admin", "Kernel crash dumps (C:\\Windows\\Minidump\\*.dmp)", "تحليل ملفات انهيار النواة Minidump"),
    ("sp-w-a4", "Windows", "admin", "BitLocker status, sfc /scannow, DISM, chkdsk, drivers", "حالة BitLocker وأوامر الإصلاح وتثبيت التعريفات"),
    ("sp-l-a1", "Linux", "admin", "smartctl -a /dev/nvme0n1 (raw S.M.A.R.T)", "قراءة بيانات S.M.A.R.T الخام للأقراص"),
    ("sp-l-a2", "Linux", "admin", "dmidecode (motherboard, BIOS, RAM serials/speeds)", "استخراج بيانات اللوحة الأم وBIOS وأرقام الرامات"),
    ("sp-l-a3", "Linux", "admin", "Full kernel dmesg / system journalctl / fsck / fwupdmgr", "سجلات النواة الكاملة وفحص الملفات وتحديث Firmware"),
    ("sp-m-a1", "macOS", "admin", "powermetrics (per-core power & exact thermal sensors)", "استهلاك الطاقة لكل نواة وحساسات الحرارة الدقيقة"),
    ("sp-m-a2", "macOS", "admin", "NVMe SMART raw logs & system-wide crash diagnostics", "سجلات NVMe الخام وتشخيص انهيارات النظام"),
]

COMMON_FAULTS = [
    ("FLT-01", "عدم التشغيل نهائياً (No Power / No LEDs)", "power", "critical", ["شاحن تالف أو كابل طاقة مفصول", "تلف مزود الطاقة PSU", "قصر كهربائي في اللوحة الأم (19V/5V/3.3V rail)", "زر تشغيل أو فلاتة تالفة", "شحنة كهربائية عالقة"], ["فحص جهد الشاحن بالملتيميتر", "فصل البطارية وعمل Power Drain (ضغط زر التشغيل 30 ثانية)", "اختبار PSU عبر PSU Tester", "فحص لمبة الشحن على المنفذ"], ["لا يعمل", "طافي", "كهرباء", "no power", "شاحن", "باور", "تشغيل"]),
    ("FLT-02", "شاشة سوداء مع دوران المراوح (No POST / Black Screen)", "display", "high", ["تأكسد أو عدم ثبات الرامات", "عطل BIOS/UEFI تالف", "تلف كرت الشاشة أو كابل eDP/HDMI", "مشكلة في المعالج أو CMOS"], ["إعادة تركيب الرام وتجربة قطعة واحدة في كل منفذ", "توصيل شاشة خارجية لعزل عطل شاشة اللابتوب", "قراءة رموز Beep/LED", "إعادة ضبط CMOS / استعادة BIOS"], ["سوداء", "مراوح", "شاشة", "black screen", "no post", "عرض", "بيوس"]),
    ("FLT-03", "الشاشة الزرقاء (BSOD)", "software", "high", ["تعريفات غير متوافقة أو تالفة (GPU/Storage)", "قطاعات تالفة في القرص أو أخطاء RAM", "تغيير وضع SATA من RAID إلى AHCI", "تلف ملفات النظام"], ["تحليل ملفات Minidump (WinDbg / BlueScreenView)", "فحص RAM بـ MemTest86+", "فحص القرص بـ S.M.A.R.T", "تشغيل sfc /scannow وDISM"], ["زرقاء", "bsod", "انهيار", "تعريف", "crash", "سيتا", "ahci"]),
    ("FLT-04", "السخونة المفرطة وضجيج المراوح (Overheating)", "thermal", "high", ["جفاف المعجون الحراري", "انسداد فتحات التهوية والزعانف بالغبار", "توقف أو ضعف المروحة", "فقدان غاز أنبوب التبريد (Heatpipe)"], ["مراقبة حرارة CPU/GPU وRPM تحت الضغط", "تنظيف المشتت والمروحة", "استبدال المعجون الحراري أو PTM7950"], ["سخونة", "حرارة", "مروحة", "ضجيج", "overheat", "صوت", "تختنق"]),
    ("FLT-05", "الأقراص التالفة وبطء النظام الشديد (Bad Disk)", "storage", "high", ["تلف قطاعات في HDD أو بلوغ SSD حد العمر الافتراضي", "ارتفاع حرارة NVMe", "اتصال SATA/M.2 غير محكم"], ["قراءة S.M.A.R.T (05, C5, C6, Percentage Used)", "نسخ احتياطي فوري للبيانات قبل الفحص الثقيل", "استبدال القرص التالف"], ["بطيء", "بطء", "قرص", "هارد", "ssd", "nvme", "100%", "تلف"]),
    ("FLT-06", "أعطال الذاكرة (RAM Failures / Freezes)", "memory", "medium", ["خلل في شريحة ذاكرة", "إعداد XMP/EXPO غير مستقر", "تلوث أرجل التلامس"], ["اختبار شريحة واحدة في كل مرة بـ MemTest86+", "تعطيل XMP مؤقتاً للتأكد", "تنظيف ملامسات الرام بالكحول الإيزوبروبيلي"], ["رام", "ram", "تجميد", "تهنيق", "freeze", "ذاكرة", "xmp"]),
    ("FLT-07", "أعطال الشاحن والبطارية (Not Charging)", "power", "medium", ["تلف سلك الشاحن أو دائرة Smart-Pin ID", "تدهور خلايا البطارية", "عطل شريحة الشحن (Charging IC) أو منفذ DC-Jack"], ["فحص نسبة تآكل البطارية (Wear Level)", "تجربة شاحن أصلي مطابق بالجهد والواط", "فحص منفذ Type-C / DC-Jack"], ["بطارية", "شحن", "شاحن", "يفصل", "battery", "smart-pin"]),
    ("FLT-08", "إعادة التشغيل المتكررة (Boot Loops)", "software", "critical", ["تلف ملفات الإقلاع EFI/BCD", "عدم استقرار مزود الطاقة تحت الحمل", "تحديث نظام أو BIOS غير مكتمل", "حرارة حرجة لحظية"], ["الدخول لوضع الأمان أو WinRE", "فحص السجلات الحرجة Event ID 41 (Kernel-Power)", "إصلاح الإقلاع عبر bcdboot أو استعادة النظام"], ["إعادة تشغيل", "ريستارت", "boot loop", "kernel", "اقلاع", "متكررة"]),
]

SAFETY_WARNINGS = [
    ("SAF-01", "تفريغ الكهرباء الساكنة (ESD)", "تلف صامت أو فوري للمعالجات وشرائح اللوحة الأم والذاكرة.", "ارتداء سوار التأريض ESD، العمل على حصيرة مضادة للكهرباء الساكنة، وفصل الطاقة والبطارية تماماً قبل لمس أي مكون داخلي.", "high"),
    ("SAF-02", "مكثفات مزود الطاقة (PSU Capacitors)", "صدمة كهربائية خطيرة حتى بعد فصل سلك الكهرباء لأن المكثفات تحتفظ بشحنة عالية (300V–400V).", "يُمنع فتح غطاء مزود الطاقة المكتبي لغير المختصين المعتمدين؛ يُستبدل مزود الطاقة كوحدة كاملة في الصيانة القياسية.", "critical"),
    ("SAF-03", "البطاريات المنتفخة أو المثقوبة (Li-Ion)", "انفلات حراري (Thermal Runaway)، حريق كيميائي، وانبعاث غازات سامة.", "يُمنع ثني البطارية أو ثقبها أو استخدام أدوات معدنية حادة؛ تُفصل فوراً وتُوضع في حاوية مقاومة للحريق مع تهوية جيدة.", "critical"),
]


async def seed_database() -> None:
    existing = await fetch_one("SELECT COUNT(*) AS cnt FROM hardware_components;")
    if existing and existing["cnt"] > 0:
        logger.info("Database already seeded (%s hardware categories)", existing["cnt"])
        return

    logger.info("Seeding YEMEN SIYANA PRJ11-2 database...")
    for item in HARDWARE_COMPONENTS:
        await execute(
            """
            INSERT OR REPLACE INTO hardware_components
            (id, category, name_ar, name_en, device_scope, image_path, summary_ar, specs_json, key_interfaces_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
            """,
            (
                item["id"],
                item["category"],
                item["name_ar"],
                item["name_en"],
                item["device_scope"],
                item["image_path"],
                item["summary_ar"],
                json.dumps(item["specs"], ensure_ascii=False),
                json.dumps(item["key_interfaces"], ensure_ascii=False),
            ),
        )

    for row in COMPATIBILITY_RULES:
        await execute(
            "INSERT OR REPLACE INTO compatibility_rules (id, rule_en, rule_ar, severity) VALUES (?, ?, ?, ?);",
            row,
        )

    for pid, ptype, name, vendor, scope, attrs in SAMPLE_PARTS:
        await execute(
            "INSERT OR REPLACE INTO sample_parts (id, part_type, name, vendor, device_scope, attributes_json) VALUES (?, ?, ?, ?, ?, ?);",
            (pid, ptype, name, vendor, scope, json.dumps(attrs, ensure_ascii=False)),
        )

    for oid, family, versions, reqs, recovery, drivers in OPERATING_SYSTEMS:
        await execute(
            """
            INSERT OR REPLACE INTO operating_systems
            (id, family, versions_json, requirements_json, recovery_tools_json, driver_sources_json)
            VALUES (?, ?, ?, ?, ?, ?);
            """,
            (
                oid,
                family,
                json.dumps(versions, ensure_ascii=False),
                json.dumps(reqs, ensure_ascii=False),
                json.dumps(recovery, ensure_ascii=False),
                json.dumps(drivers, ensure_ascii=False),
            ),
        )

    for row in BIOS_SETTINGS:
        await execute(
            "INSERT OR REPLACE INTO bios_settings (id, setting_name, purpose_en, purpose_ar, severity) VALUES (?, ?, ?, ?, ?);",
            row,
        )

    for row in BOOT_KEYS:
        await execute(
            "INSERT OR REPLACE INTO boot_keys (id, vendor, bios_key, boot_menu_key) VALUES (?, ?, ?, ?);",
            row,
        )

    for tid, cat_en, cat_ar, tools, attrs in DIAGNOSTIC_TOOLS:
        await execute(
            "INSERT OR REPLACE INTO diagnostic_tools (id, category_en, category_ar, tools_json, key_attributes_json) VALUES (?, ?, ?, ?, ?);",
            (tid, cat_en, cat_ar, json.dumps(tools, ensure_ascii=False), json.dumps(attrs, ensure_ascii=False)),
        )

    for row in BEEP_CODES:
        await execute(
            "INSERT OR REPLACE INTO beep_codes (id, vendor, pattern, meaning_en, meaning_ar, severity) VALUES (?, ?, ?, ?, ?, ?);",
            row,
        )

    for row in SENSOR_PERMISSIONS:
        await execute(
            "INSERT OR REPLACE INTO sensor_permissions (id, os_family, privilege_level, capability_en, capability_ar) VALUES (?, ?, ?, ?, ?);",
            row,
        )

    for fid, symptom, cat, sev, causes, steps, keywords in COMMON_FAULTS:
        await execute(
            """
            INSERT OR REPLACE INTO common_faults
            (id, symptom_ar, category, severity, probable_causes_json, diagnostic_steps_json, keywords_json)
            VALUES (?, ?, ?, ?, ?, ?, ?);
            """,
            (
                fid,
                symptom,
                cat,
                sev,
                json.dumps(causes, ensure_ascii=False),
                json.dumps(steps, ensure_ascii=False),
                json.dumps(keywords, ensure_ascii=False),
            ),
        )

    for row in SAFETY_WARNINGS:
        await execute(
            "INSERT OR REPLACE INTO safety_warnings (id, hazard_ar, risk_ar, mitigation_ar, severity) VALUES (?, ?, ?, ?, ?);",
            row,
        )
    logger.info("Seeding completed successfully.")
