# يمن صيانة — منصة بيانات ومحاكاة عتاد اللابتوبات والكمبيوترات (`PRJ11-2`)

تطبيق متكامل مبني وفق مهارات **ASAAS AI Skills** (`backend`, `frontend`, `asaas-ui`, `ai`) لتنفيذ مهمة **`PRJ11-2`** ضمن مشروع **YEMEN SIYANA**، ودعم مرحلتي المحاكاة (`PHASE 07`) والتشخيص (`PHASE 09`) والوكيل المحلي (`Remote Agent`).

## هيكل المشروع
```text
yemen-siyana-app/
├── backend/                     # FastAPI + SQLite (aiosqlite) + migrations
│   ├── main.py                  # Lifespan, CORS, unified {"message": ...} errors
│   ├── config.py                # pydantic-settings
│   ├── database.py              # Async SQLite wrapper + WAL + migrations
│   ├── seed.py                  # بذر بيانات PRJ11-2 المهيكلة
│   ├── migrations/001_initial.sql
│   └── modules/
│       ├── hardware/            # سجل العتاد + محرك التوافق CMP-01..CMP-08
│       ├── software/            # أنظمة التشغيل، BIOS/UEFI، مفاتيح وتسلسل الإقلاع
│       ├── diagnostics/         # أدوات الفحص، Beep/POST، حساسات الوكيل المحلي، الأعطال والسلامة
│       └── llm/                 # بوابة المساعد الذكي الموحّدة (OpenRouter أو السجل المحلي)
└── frontend/                    # React + TypeScript + Vite + asaas-ui (RTL / Dark & Light)
    ├── public/images/           # 10 مخططات فنية SVG (Hero + 9 فئات عتاد)
    └── src/
        ├── asaas-ui/            # الحزمة الرسمية لأساس (خط ثمانية، Liquid Glass، الروبوت المساعد)
        ├── components/Layout.tsx
        ├── lib/api.ts
        ├── pages/               # Home, Hardware, Compatibility, Software, Diagnostics
        └── styles/app.css
```

## تشغيل المشروع محلياً

### 1. الخلفية (`FastAPI` على المنفذ `8012`)
```powershell
cd backend
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8012 --reload
```

### 2. الواجهة (`Vite + React` على المنفذ `5173`)
```powershell
cd frontend
npm install
npm run dev
```

*(يتم تمرير طلبات `/api` تلقائياً إلى `http://127.0.0.1:8012` عبر `vite.config.ts`.)*

## ملاحظة حول الصور
تم توليد **10 مخططات فنية هندسية بصيغة `SVG`** متناسقة مع الهوية البصرية (فحم داكن `#141111` مع لمسات ذهبية `#d8b36f` وتيل `#2b8c7d`) لأن حصة توليد الصور الفوتوغرافية (`generate_image`) كانت مستنفدة مؤقتاً (`HTTP 429 RESOURCE_EXHAUSTED`). يمكن استبدالها لاحقاً بصور استوديو `PNG/WebP` داخل `frontend/public/images/` فور تجديد الحصة.
