# صمد | دستیار هوشمند حسابداری و سامانه مؤدیان

نسخه نمایشی تعاملی (Interactive Prototype) — ویژه رویداد هم‌ساز ایجنتیک

## ساختار پوشه‌ها

```text
samad-accounting-assistant/
├── backend/
│   ├── __init__.py
│   ├── main.py                # FastAPI + Uvicorn backend (/api/samples, /api/analyze, /api/vouchers/approve, /api/vouchers/export)
│   └── data/
│       ├── samples.json       # داده‌های نمونه ۱ و ۲ فاکتورهای ایرانی
│       └── audit_logs.json    # لاگ ممیزی Human-in-the-loop
├── src/                       # سورس ماژولار React + Tailwind (برای Vite)
├── preview.html               # نسخه آماده اجرا در مرورگر (متصل به بک‌اند با Fallback محلی)
├── start-preview.ps1          # سرور محلی PowerShell برای اجرای preview.html
└── requirements.txt           # وابستگی‌های پایتون بک‌اند
```

## اجرای بک‌اند (FastAPI + Uvicorn)

از ریشه پروژه (`samad-accounting-assistant`) دستورهای زیر را اجرا کنید:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

آدرس مستندات Swagger بک‌اند:
`http://127.0.0.1:8000/docs`

## اجرای فرانت‌اند (`preview.html`)

در یک ترمینال دیگر از ریشه پروژه اجرا کنید:

```powershell
powershell -ExecutionPolicy Bypass -File .\start-preview.ps1 -Port 8765
```

سپس در مرورگر باز کنید:
`http://127.0.0.1:8765/preview.html`

> در صورت فعال نبودن سرور بک‌اند (`8000`)، فرانت‌اند به‌صورت خودکار روی داده‌های نمونه محلی (Fallback) کار می‌کند.

## اجرای نسخه Vite + React (اختیاری در صورت نصب بودن Node.js)

```bash
npm install
npm run dev
```
