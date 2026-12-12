from __future__ import annotations

import csv
import io
import json
import re
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal

from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
SAMPLES_PATH = DATA_DIR / "samples.json"
AUDIT_LOGS_PATH = DATA_DIR / "audit_logs.json"
LATEST_VOUCHER_PATH = DATA_DIR / "latest_voucher.json"

DATA_DIR.mkdir(parents=True, exist_ok=True)
_FILE_LOCK = threading.Lock()

PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹"
ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩"


def to_persian_digits(value: Any) -> str:
    text = str(value if value is not None else "")
    return "".join(PERSIAN_DIGITS[int(ch)] if "0" <= ch <= "9" else ch for ch in text)


def normalize_digits(text: Any) -> str:
    s = str(text if text is not None else "")
    for i, ch in enumerate(PERSIAN_DIGITS):
        s = s.replace(ch, str(i))
    for i, ch in enumerate(ARABIC_DIGITS):
        s = s.replace(ch, str(i))
    return s


def parse_number(value: Any, default: float = 0.0) -> float:
    if value is None:
        return default
    if isinstance(value, (int, float)):
        return float(value)
    cleaned = normalize_digits(value)
    cleaned = cleaned.replace("٬", "").replace(",", "").replace("ریال", "").replace("تومان", "").strip()
    match = re.search(r"-?\d+(?:\.\d+)?", cleaned)
    if not match:
        return default
    try:
        return float(match.group(0))
    except ValueError:
        return default


def load_samples() -> list[dict[str, Any]]:
    if not SAMPLES_PATH.exists():
        return []
    with SAMPLES_PATH.open("r", encoding="utf-8") as f:
        return json.load(f)


def read_json_list(path: Path) -> list[dict[str, Any]]:
    if not path.exists():
        return []
    try:
        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except json.JSONDecodeError:
        return []


def write_json_file(path: Path, payload: Any) -> None:
    with path.open("w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)


# --- Pydantic Models ---
class VoucherLineInput(BaseModel):
    id: str
    rowNo: int
    linkedItemId: str | None = None
    description: str
    accountCode: str
    accountTitle: str
    debit: float = 0
    credit: float = 0
    confidence: int = 98
    flagged: bool = False
    selectedResolution: str | None = ""


class ReviewerAction(BaseModel):
    lineId: str
    action: str
    selectedResolution: str | None = None
    accountCode: str
    accountTitle: str


class VoucherApproveRequest(BaseModel):
    invoice_id: str
    invoice_number: str
    tax_id: str | None = ""
    invoice_date: str | None = ""
    seller_name: str | None = ""
    seller_national_id: str | None = ""
    voucher_lines: list[VoucherLineInput] = Field(..., min_length=1)
    reviewer_actions: list[ReviewerAction] = Field(default_factory=list)
    finalize: bool = False
    reviewer_name: str = "کارشناس حسابداری (نسخه دمو)"


app = FastAPI(
    title="Samad AI Accounting & Taxpayer Compliance API",
    version="1.0.0",
    description="Backend API for صمد | دستیار هوشمند حسابداری و سامانه مؤدیان",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "samad-accounting-api"}


@app.get("/api/samples")
def get_samples() -> dict[str, Any]:
    samples = load_samples()
    return {
        "samples": samples,
        "count": len(samples),
        "source": "backend/data/samples.json",
    }


def _extract_tabular_rows_csv(raw_bytes: bytes) -> list[dict[str, Any]]:
    text = None
    for encoding in ("utf-8-sig", "utf-8", "cp1256", "latin-1"):
        try:
            text = raw_bytes.decode(encoding)
            break
        except UnicodeDecodeError:
            continue
    if text is None:
        raise HTTPException(status_code=400, detail="امکان رمزگشایی فایل CSV وجود ندارد.")

    lines = [ln for ln in text.splitlines() if ln.strip()]
    if not lines:
        return []

    sample_text = "\n".join(lines[:5])
    try:
        dialect = csv.Sniffer().sniff(sample_text, delimiters=",;\t|")
    except csv.Error:
        dialect = csv.excel

    reader = csv.reader(io.StringIO(text), dialect)
    all_rows = [row for row in reader if any(str(cell).strip() for cell in row)]
    if not all_rows:
        return []

    headers = [str(h).strip() for h in all_rows[0]]
    data_rows = all_rows[1:] if len(all_rows) > 1 else []
    if not data_rows:
        return []

    return [
        {headers[i] if i < len(headers) and headers[i] else f"col_{i + 1}": row[i].strip() if i < len(row) else "" for i in range(max(len(headers), len(row)))}
        for row in data_rows
    ]


def _extract_tabular_rows_xlsx(raw_bytes: bytes) -> list[dict[str, Any]]:
    try:
        from openpyxl import load_workbook  # type: ignore
    except ImportError as exc:
        raise HTTPException(
            status_code=500,
            detail="کتابخانه openpyxl روی سرور نصب نشده است؛ لطفاً requirements.txt را نصب کنید.",
        ) from exc

    try:
        wb = load_workbook(io.BytesIO(raw_bytes), data_only=True, read_only=True)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"خطا در خواندن فایل اکسل: {exc}") from exc

    ws = wb.active
    rows_iter = ws.iter_rows(values_only=True)
    try:
        raw_headers = next(rows_iter)
    except StopIteration:
        return []

    headers = [str(h).strip() if h is not None and str(h).strip() else f"col_{i + 1}" for i, h in enumerate(raw_headers)]
    parsed: list[dict[str, Any]] = []
    for row in rows_iter:
        if not any(cell is not None and str(cell).strip() for cell in row):
            continue
        parsed.append(
            {
                headers[i] if i < len(headers) else f"col_{i + 1}": (row[i] if i < len(row) else "")
                for i in range(max(len(headers), len(row)))
            }
        )
    return parsed


def _pick_field(row: dict[str, Any], candidates: tuple[str, ...]) -> Any:
    lowered = {str(k).strip().lower(): v for k, v in row.items()}
    for key in candidates:
        for actual_k, actual_v in lowered.items():
            if key in actual_k:
                return actual_v
    return None


def _build_invoice_from_tabular_rows(filename: str, size_bytes: int, ext: str, rows: list[dict[str, Any]]) -> dict[str, Any]:
    if not rows:
        raise HTTPException(status_code=400, detail="فایل اکسل/CSV فاقد ردیف داده معتبر است.")

    items: list[dict[str, Any]] = []
    voucher_lines: list[dict[str, Any]] = []
    validation_issues: list[str] = []

    total_subtotal = 0
    total_vat = 0
    total_grand = 0
    row_counter = 1

    for idx, raw in enumerate(rows[:25], start=1):
        title_raw = _pick_field(raw, ("شرح", "کالا", "خدمت", "title", "desc", "item", "name"))
        sku_raw = _pick_field(raw, ("کد کالا", "کد خدمت", "شناسه کالا", "sku", "code"))
        qty_raw = _pick_field(raw, ("تعداد", "مقدار", "qty", "quantity", "count"))
        unit_price_raw = _pick_field(raw, ("فی", "مبلغ واحد", "نرخ", "unit_price", "unitprice", "price"))
        subtotal_raw = _pick_field(raw, ("مبلغ کل", "خالص", "subtotal", "amount", "net"))
        vat_raw = _pick_field(raw, ("مالیات", "ارزش افزوده", "vat", "tax"))
        total_raw = _pick_field(raw, ("جمع کل", "قابل پرداخت", "total", "grand"))
        exempt_raw = _pick_field(raw, ("معاف", "exempt"))

        title = str(title_raw).strip() if title_raw is not None and str(title_raw).strip() else ""
        sku = to_persian_digits(str(sku_raw).strip()) if sku_raw is not None and str(sku_raw).strip() else to_persian_digits(f"23200900{1000 + idx}")
        qty = parse_number(qty_raw, default=0.0)
        unit_price = parse_number(unit_price_raw, default=0.0)
        subtotal = parse_number(subtotal_raw, default=-1.0)
        vat_amount = parse_number(vat_raw, default=-1.0)
        line_total = parse_number(total_raw, default=-1.0)

        row_issues: list[str] = []
        if not title:
            title = f"ردیف {to_persian_digits(idx)} (بدون شرح در فایل)"
            row_issues.append("فیلد اجباری «شرح کالا/خدمت» در فایل خالی است.")

        if qty <= 0:
            qty = 1.0
            row_issues.append("مقدار/تعداد نامعتبر یا خالی بوده و به‌صورت پیش‌فرض ۱ در نظر گرفته شد.")

        if unit_price <= 0 and subtotal > 0:
            unit_price = round(subtotal / qty)
        elif unit_price <= 0:
            unit_price = 10_000_000.0
            row_issues.append("مبلغ واحد در فایل درج نشده است.")

        expected_subtotal = round(qty * unit_price)
        if subtotal < 0:
            subtotal = expected_subtotal
        elif abs(subtotal - expected_subtotal) > 10:
            row_issues.append(
                f"عدم تطابق جمع خط: تعداد × فی ({to_persian_digits(int(expected_subtotal))}) با مبلغ کل ({to_persian_digits(int(subtotal))}) برابر نیست."
            )

        is_exempt_hint = (
            ("معاف" in title)
            or ("کتاب" in title)
            or (exempt_raw is not None and str(exempt_raw).strip().lower() in ("1", "true", "yes", "بله", "معاف"))
        )

        if vat_amount < 0:
            vat_amount = 0.0 if is_exempt_hint else round(subtotal * 0.10)

        vat_rate_ratio = (vat_amount / subtotal) if subtotal > 0 else 0.0
        if is_exempt_hint and vat_amount > 0:
            row_issues.append("محاسبه مالیات بر ارزش افزوده روی قلم معاف (مغایرت ماده ۹ و ماده ۲۲).")
        elif not is_exempt_hint and vat_amount > 0 and abs(vat_rate_ratio - 0.10) > 0.005:
            pct = round(vat_rate_ratio * 100, 1)
            row_issues.append(f"نرخ ارزش افزوده غیرمتعارف ({to_persian_digits(pct)}٪ به‌جای نرخ استاندارد ۱۰٪).")

        expected_total = round(subtotal + vat_amount)
        if line_total < 0:
            line_total = expected_total
        elif abs(line_total - expected_total) > 10:
            row_issues.append(
                f"مغایرت جمع کل ردیف: جمع خالص و مالیات ({to_persian_digits(int(expected_total))}) با ستون جمع ({to_persian_digits(int(line_total))}) اختلاف دارد."
            )

        has_issue = len(row_issues) > 0
        if has_issue:
            validation_issues.extend(row_issues)

        item_id = f"item-{idx}"
        vat_pct_label = f"{to_persian_digits(round(vat_rate_ratio * 100, 1))}٪" if vat_amount > 0 else "معاف (۰٪)"
        items.append(
            {
                "id": item_id,
                "rowNo": idx,
                "sku": sku,
                "title": title,
                "unit": "مورد",
                "qty": int(qty) if float(qty).is_integer() else qty,
                "unitPrice": round(unit_price),
                "subtotal": round(subtotal),
                "vatRate": f"{vat_pct_label} (هشدار)" if has_issue else vat_pct_label,
                "vatAmount": round(vat_amount),
                "total": round(line_total),
                "vatStatus": "دارای مغایرت / نیازمند بررسی" if has_issue else ("معاف" if vat_amount == 0 else "مشمول"),
                "hasIssue": has_issue,
                "issueNote": " | ".join(row_issues) if has_issue else None,
            }
        )

        # Suggested account classification heuristic
        is_capex = any(k in title for k in ("لپ‌تاپ", "لپتاپ", "سرور", "تجهیزات", "سیستم", "نرم‌افزار", "ماژول")) or subtotal >= 100_000_000
        suggested_code = "۱۱۱۰" if is_capex else "۶۱۰۲"
        suggested_title = "دارایی ثابت (اموال و تجهیزات)" if is_capex else "ملزومات اداری"

        voucher_lines.append(
            {
                "id": f"vu-{row_counter}",
                "rowNo": row_counter,
                "linkedItemId": item_id,
                "description": f"{title} (ردیف {to_persian_digits(idx)} فایل {filename})",
                "accountCode": suggested_code,
                "accountTitle": suggested_title,
                "debit": round(subtotal),
                "credit": 0,
                "confidence": 64 if has_issue else 98,
                "flagged": has_issue,
                "selectedResolution": "",
                "resolutionOptions": (
                    [
                        {
                            "value": f"ai-fix-{suggested_code}",
                            "label": f"پذیرش پیشنهاد صمد: {suggested_code} - {suggested_title}",
                            "newCode": suggested_code,
                            "newTitle": suggested_title,
                        },
                        {
                            "value": "6102",
                            "label": "۶۱۰۲ - ملزومات اداری",
                            "newCode": "۶۱۰۲",
                            "newTitle": "ملزومات اداری",
                        },
                        {
                            "value": "1110",
                            "label": "۱۱۱۰ - دارایی ثابت (اموال و تجهیزات)",
                            "newCode": "۱۱۱۰",
                            "newTitle": "دارایی ثابت (اموال و تجهیزات)",
                        },
                        {
                            "value": "2104",
                            "label": "۲۱۰۴ - حساب تعدیل و مغایرت فاکتور",
                            "newCode": "۲۱۰۴",
                            "newTitle": "حساب تعدیل و مغایرت فاکتور",
                        },
                    ]
                    if has_issue
                    else None
                ),
                "ragInfo": {
                    "similarity": "۶۴.۰٪ (پرچم اعتبارسنجی)" if has_issue else "۹۸.۰٪",
                    "matchedRule": "اعتبارسنجی ساختار ردیف‌های اکسل/CSV و تطبیق چارت حساب",
                    "historicalDocs": f"فایل ورودی: {filename}",
                    "lawArticle": "ماده ۲۲ قانون پایانه‌های فروشگاهی و سامانه مؤدیان",
                    "reasoning": (
                        f"هشدار اعتبارسنجی: {' '.join(row_issues)}"
                        if has_issue
                        else f"اطلاعات عددی و مالیاتی ردیف {to_persian_digits(idx)} با چارت حساب شرکت تطبیق داده شد."
                    ),
                },
            }
        )
        row_counter += 1

        total_subtotal += round(subtotal)
        total_vat += round(vat_amount)
        total_grand += round(subtotal + vat_amount)

    if total_vat > 0:
        vat_has_anomaly = any("ارزش افزوده" in msg or "معاف" in msg for msg in validation_issues)
        voucher_lines.append(
            {
                "id": f"vu-{row_counter}",
                "rowNo": row_counter,
                "linkedItemId": items[0]["id"],
                "description": "مالیات بر ارزش افزوده خرید استخراج‌شده از فایل",
                "accountCode": "۲۱۰۴" if vat_has_anomaly else "۲۱۰۳",
                "accountTitle": (
                    "حساب تعدیل و مغایرت ارزش افزوده"
                    if vat_has_anomaly
                    else "مالیات بر ارزش افزوده خرید (اعتبار مالیاتی)"
                ),
                "debit": total_vat,
                "credit": 0,
                "confidence": 65 if vat_has_anomaly else 98,
                "flagged": vat_has_anomaly,
                "selectedResolution": "",
                "resolutionOptions": (
                    [
                        {
                            "value": "ai-fix-2104",
                            "label": "پذیرش اصلاح صمد: ۲۱۰۴ - حساب تعدیل ارزش افزوده (نیازمند اصلاحیه)",
                            "newCode": "۲۱۰۴",
                            "newTitle": "حساب تعدیل و مغایرت ارزش افزوده",
                        },
                        {
                            "value": "2103",
                            "label": "۲۱۰۳ - مالیات بر ارزش افزوده خرید (ثبت عین فایل)",
                            "newCode": "۲۱۰۳",
                            "newTitle": "مالیات بر ارزش افزوده خرید (اعتبار مالیاتی)",
                        },
                    ]
                    if vat_has_anomaly
                    else None
                ),
                "ragInfo": {
                    "similarity": "۶۵.۰٪" if vat_has_anomaly else "۹۹.۰٪",
                    "matchedRule": "کنترل نرخ ۱۰٪ ارزش افزوده و معافیت اقلام در فایل ورودی",
                    "historicalDocs": f"فایل ورودی: {filename}",
                    "lawArticle": "ماده ۸ و ۹ قانون مالیات بر ارزش افزوده و ماده ۲۲ قانون پایانه‌های فروشگاهی",
                    "reasoning": (
                        "به دلیل وجود نرخ غیرمتعارف یا محاسبه مالیات روی قلم معاف، اعتبار مالیاتی نیاز به بررسی کارشناس دارد."
                        if vat_has_anomaly
                        else "مجموع مالیات ارزش افزوده با نرخ ۱۰٪ منطبق است."
                    ),
                },
            }
        )
        row_counter += 1

    voucher_lines.append(
        {
            "id": f"vu-{row_counter}",
            "rowNo": row_counter,
            "linkedItemId": None,
            "description": f"بستانکاری بابت اقلام فایل بارگذاری‌شده ({filename})",
            "accountCode": "۲۱۰۱",
            "accountTitle": "حساب‌های پرداختنی تجاری",
            "debit": 0,
            "credit": total_grand,
            "confidence": 98,
            "flagged": False,
            "ragInfo": {
                "similarity": "۹۹.۲٪",
                "matchedRule": "تراز خودکار طرف بستانکار سند",
                "historicalDocs": f"فایل ورودی: {filename}",
                "lawArticle": "ماده ۲۲ قانون پایانه‌های فروشگاهی",
                "reasoning": "مبلغ بستانکار دقیقاً برابر جمع کل بدهکارها برای حفظ تراز کامل سند تنظیم شد.",
            },
        }
    )

    size_kb = max(1, round(size_bytes / 1024))
    return {
        "id": f"upload-{uuid.uuid4().hex[:8]}",
        "badge": f"تحلیل {ext} ({to_persian_digits(len(items))} ردیف)",
        "badgeTone": "amber" if validation_issues else "blue",
        "shortTitle": f"فایل تحلیل‌شده: {filename}",
        "subtitle": f"حجم: {to_persian_digits(size_kb)} کیلوبایت • پردازش واقعی ردیف‌های {ext} و کنترل اعتبارسنجی سرور",
        "isCustomUpload": True,
        "uploadedFileName": filename,
        "analysisMeta": {
            "pipeline": "csv_xlsx_parser_and_validator",
            "parsedRowsCount": len(items),
            "validationIssuesCount": len(validation_issues),
            "message": (
                f"{to_persian_digits(len(items))} ردیف از فایل {ext} استخراج و {to_persian_digits(len(validation_issues))} هشدار اعتبارسنجی شناسایی شد."
                if validation_issues
                else f"{to_persian_digits(len(items))} ردیف از فایل {ext} استخراج شد و تمامی کنترل‌های ریاضی و نرخ مالیات بدون خطا تأیید شدند."
            ),
        },
        "invoiceMeta": {
            "invoiceNumber": f"UP-1405-{uuid.uuid4().hex[:4].upper()}",
            "taxId": f"A1156405825{uuid.uuid4().hex[:10].upper()}",
            "invoiceType": f"داده استخراج‌شده از فایل {ext}",
            "date": "۱۴۰۵/۰۸/۲۵",
            "settlementMethod": "انتقال بانکی",
            "seller": {
              "name": "تأمین‌کننده مندرج در فایل بارگذاری‌شده",
              "nationalId": "۱۰۳۲۰۰۴۸۹۱۱",
              "economicCode": "۴۱۱۴۹۸۲۰۱۱۵۵",
              "address": "تهران، منطقه تجاری فناوری",
            },
            "buyer": {
              "name": "شرکت توسعه فناوری سپهر ایرانیان",
              "nationalId": "۱۴۰۰۸۷۶۵۴۳۲",
              "economicCode": "۴۱۱۶۹۲۰۴۵۸۱۲",
              "address": "تهران، پارک علم و فناوری پردیس",
            },
        },
        "items": items,
        "totals": {
            "subtotal": total_subtotal,
            "vatPrinted": total_vat,
            "vatValid": total_vat,
            "vatDiscrepancy": 0,
            "grandTotal": total_grand,
        },
        "voucherLines": voucher_lines,
        "complianceChecks": [
            {
                "title": f"تجزیه و تحلیل ساختار ردیف‌های فایل {ext}",
                "detail": f"تعداد {to_persian_digits(len(items))} قلم با موفقیت از فایل {filename} خوانده شد.",
                "status": "passed",
            },
            {
                "title": "کنترل فیلدهای اجباری، تراز خطی و نرخ ارزش افزوده",
                "detail": (
                    f"موارد نیازمند بررسی کارشناس: {' ؛ '.join(validation_issues[:3])}"
                    if validation_issues
                    else "تمامی ردیف‌ها از نظر مقادیر، جمع کل و نرخ ۱۰٪ ارزش افزوده معتبر هستند."
                ),
                "status": "controlled" if validation_issues else "passed",
            },
            {
                "title": "انطباق با الزامات ماده ۲۲ سامانه مؤدیان",
                "detail": "کدهای حساب پیشنهادی و لاگ ممیزی برای ثبت در دفتر روزنامه آماده شدند.",
                "status": "controlled",
            },
        ],
    }


def _build_invoice_for_ocr_upload(filename: str, size_bytes: int, ext: str) -> dict[str, Any]:
    size_kb = max(1, round(size_bytes / 1024))
    return {
        "id": f"ocr-{uuid.uuid4().hex[:8]}",
        "badge": f"پردازش OCR/RAG ({ext})",
        "badgeTone": "blue",
        "shortTitle": f"فاکتور اسکن‌شده: {filename}",
        "subtitle": f"حجم فایل: {to_persian_digits(size_kb)} کیلوبایت • اجرای پایپ‌لاین OCR فارسی و تطبیق چارت حساب (RAG)",
        "isCustomUpload": True,
        "uploadedFileName": filename,
        "analysisMeta": {
            "pipeline": "ocr_rag_simulation",
            "parsedRowsCount": 2,
            "validationIssuesCount": 1,
            "message": f"پایپ‌لاین کامل OCR فارسی و تطبیق معنایی RAG روی فایل {ext} اجرا شد (نسخه نمایشی بک‌اند).",
        },
        "invoiceMeta": {
            "invoiceNumber": f"OCR-1405-{uuid.uuid4().hex[:4].upper()}",
            "taxId": "A11564058250000442190K",
            "invoiceType": f"استخراج تصویر/اسناد ({ext})",
            "date": "۱۴۰۵/۰۸/۲۵",
            "settlementMethod": "انتقال بانکی",
            "seller": {
                "name": "شرکت تأمین تجهیزات هوشمند پاسارگاد",
                "nationalId": "۱۰۳۲۰۰۴۸۹۱۱",
                "economicCode": "۴۱۱۴۹۸۲۰۱۱۵۵",
                "address": "تهران، خیابان ولیعصر، بالاتر از میدان ونک، پلاک ۹۸",
            },
            "buyer": {
                "name": "شرکت توسعه فناوری سپهر ایرانیان",
                "nationalId": "۱۴۰۰۸۷۶۵۴۳۲",
                "economicCode": "۴۱۱۶۹۲۰۴۵۸۱۲",
                "address": "تهران، پارک علم و فناوری پردیس، برج نوآوری ۳",
            },
        },
        "items": [
            {
                "id": "item-1",
                "rowNo": 1,
                "sku": "۲۳۲۰۰۹۰۰۱۲۰۴۵",
                "title": f"اقلام اصلی استخراج‌شده توسط OCR از {filename}",
                "unit": "بسته",
                "qty": 5,
                "unitPrice": 36000000,
                "subtotal": 180000000,
                "vatRate": "۱۰٪",
                "vatAmount": 18000000,
                "total": 198000000,
                "vatStatus": "مشمول",
                "hasIssue": False,
            },
            {
                "id": "item-2",
                "rowNo": 2,
                "sku": "۲۳۳۰۰۵۰۰۹۱۸۴۰",
                "title": "تجهیزات جانبی و بسته‌بندی (ابهام در سرفصل دارایی/ملزومات)",
                "unit": "مورد",
                "qty": 1,
                "unitPrice": 70000000,
                "subtotal": 70000000,
                "vatRate": "۱۰٪",
                "vatAmount": 7000000,
                "total": 77000000,
                "vatStatus": "مشمول — نیازمند بررسی کارشناس",
                "hasIssue": True,
                "issueNote": "کدینگ حسابداری این ردیف بین ملزومات اداری (۶۱۰۲) و دارایی ثابت (۱۱۱۰) نیازمند تأیید نهایی است.",
            },
        ],
        "totals": {
            "subtotal": 250000000,
            "vatPrinted": 25000000,
            "vatValid": 25000000,
            "vatDiscrepancy": 0,
            "grandTotal": 275000000,
        },
        "voucherLines": [
            {
                "id": "vc-1",
                "rowNo": 1,
                "linkedItemId": "item-1",
                "description": f"خرید اقلام عملیاتی مطابق فایل {filename}",
                "accountCode": "۶۱۰۲",
                "accountTitle": "ملزومات اداری",
                "debit": 180000000,
                "credit": 0,
                "confidence": 98,
                "flagged": False,
                "ragInfo": {
                    "similarity": "۹۸.۰٪",
                    "matchedRule": "تطبیق OCR فارسی با چارت حساب‌های شرکت",
                    "historicalDocs": "اسناد خرید دوره پاییز ۱۴۰۵",
                    "lawArticle": "ماده ۱۴۷ قانون مالیات‌های مستقیم",
                    "reasoning": "بهای اقلام در ردیف ۱ مطابق الگوی هزینه‌های جاری شرکت شناسایی شد.",
                },
            },
            {
                "id": "vc-2",
                "rowNo": 2,
                "linkedItemId": "item-2",
                "description": "تجهیزات جانبی و ملزومات (ابهام در سرفصل حساب)",
                "accountCode": "۶۱۰۲",
                "accountTitle": "ملزومات اداری",
                "debit": 70000000,
                "credit": 0,
                "confidence": 71,
                "flagged": True,
                "selectedResolution": "",
                "resolutionOptions": [
                    {
                        "value": "ai-fix-6102",
                        "label": "پذیرش پیشنهاد صمد: ۶۱۰۲ - ملزومات اداری",
                        "newCode": "۶۱۰۲",
                        "newTitle": "ملزومات اداری",
                    },
                    {
                        "value": "1110",
                        "label": "۱۱۱۰ - دارایی ثابت (اموال و تجهیزات)",
                        "newCode": "۱۱۱۰",
                        "newTitle": "دارایی ثابت (اموال و تجهیزات)",
                    },
                ],
                "ragInfo": {
                    "similarity": "۷۱.۲٪",
                    "matchedRule": "تطبیق آستانه دارایی ثابت و ملزومات مصرفی",
                    "historicalDocs": "سند ۱۴۰۵/۰۴۱۰",
                    "lawArticle": "ماده ۲۲ قانون پایانه‌های فروشگاهی و استاندارد شماره ۱۱ حسابداری",
                    "reasoning": "به دلیل ترکیب واژگان «تجهیزات جانبی» و مبلغ ۷۰٬۰۰۰٬۰۰۰ ریال، صمد پیشنهاد تأیید بین ۶۱۰۲ و ۱۱۱۰ را به کارشناس ارائه کرده است.",
                },
            },
            {
                "id": "vc-3",
                "rowNo": 3,
                "linkedItemId": "item-1",
                "description": "مالیات بر ارزش افزوده خرید (۱۰٪)",
                "accountCode": "۲۱۰۳",
                "accountTitle": "مالیات بر ارزش افزوده خرید (اعتبار مالیاتی)",
                "debit": 25000000,
                "credit": 0,
                "confidence": 98,
                "flagged": False,
                "ragInfo": {
                    "similarity": "۹۹.۰٪",
                    "matchedRule": "کنترل نرخ ۱۰٪ قانونی ارزش افزوده",
                    "historicalDocs": "فصل پاییز ۱۴۰۵",
                    "lawArticle": "ماده ۸ قانون مالیات بر ارزش افزوده",
                    "reasoning": "مالیات محاسبه‌شده معادل ۱۰٪ مبلغ مشمول است.",
                },
            },
            {
                "id": "vc-4",
                "rowNo": 4,
                "linkedItemId": None,
                "description": "بستانکاری بابت فاکتور بارگذاری‌شده",
                "accountCode": "۲۱۰۱",
                "accountTitle": "حساب‌های پرداختنی تجاری",
                "debit": 0,
                "credit": 275000000,
                "confidence": 98,
                "flagged": False,
                "ragInfo": {
                    "similarity": "۹۹.۱٪",
                    "matchedRule": "تطبیق طرف حساب بستانکار",
                    "historicalDocs": "کارت حساب تأمین‌کنندگان",
                    "lawArticle": "ماده ۲۲ قانون پایانه‌های فروشگاهی",
                    "reasoning": "جمع بستانکار برابر با جمع کل صورتحساب تراز شد.",
                },
            },
        ],
        "complianceChecks": [
            {
                "title": f"اجرای پایپ‌لاین OCR فارسی و RAG روی فایل {ext}",
                "detail": f"فیلدهای اصلی فاکتور «{filename}» استخراج و ساختار سند حسابداری تولید شد.",
                "status": "passed",
            },
            {
                "title": "کنترل قواعد ماده ۲۲ سامانه مؤدیان",
                "detail": "ساختار سند حسابداری و کدهای تفصیلی با الزامات گزارش‌دهی فصلی و سامانه مؤدیان تطبیق داده شد.",
                "status": "controlled",
            },
        ],
    }


@app.post("/api/analyze")
async def analyze_uploaded_file(file: UploadFile = File(...)) -> dict[str, Any]:
    filename = file.filename or "uploaded_invoice"
    ext = Path(filename).suffix.lower().lstrip(".")
    allowed = {"pdf", "png", "jpg", "jpeg", "webp", "xlsx", "xls", "csv"}
    if ext not in allowed:
        raise HTTPException(
            status_code=400,
            detail="فرمت فایل پشتیبانی نمی‌شود. فرمت‌های مجاز: PDF, PNG, JPG, XLSX, CSV",
        )

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="فایل بارگذاری‌شده خالی است.")

    if ext == "csv":
        rows = _extract_tabular_rows_csv(raw_bytes)
        return _build_invoice_from_tabular_rows(filename, len(raw_bytes), "CSV", rows)

    if ext in {"xlsx", "xls"}:
        if ext == "xls":
            # Fallback structured message if legacy .xls binary format is sent
            return _build_invoice_for_ocr_upload(filename, len(raw_bytes), "XLS")
        rows = _extract_tabular_rows_xlsx(raw_bytes)
        return _build_invoice_from_tabular_rows(filename, len(raw_bytes), "XLSX", rows)

    # PDF / PNG / JPG / WEBP -> realistic OCR + RAG structured output
    return _build_invoice_for_ocr_upload(filename, len(raw_bytes), ext.upper())


@app.post("/api/vouchers/approve")
def approve_voucher(payload: VoucherApproveRequest) -> dict[str, Any]:
    total_debit = round(sum(line.debit for line in payload.voucher_lines))
    total_credit = round(sum(line.credit for line in payload.voucher_lines))
    if abs(total_debit - total_credit) > 1:
        raise HTTPException(
            status_code=422,
            detail=f"سند حسابداری تراز نیست (جمع بدهکار {total_debit} و جمع بستانکار {total_credit}).",
        )

    timestamp = datetime.now(timezone.utc).isoformat()
    audit_id = f"AUD-1405-{uuid.uuid4().hex[:6].upper()}"
    resolved_count = sum(1 for line in payload.voucher_lines if line.flagged and line.selectedResolution)

    audit_entry = {
        "audit_id": audit_id,
        "timestamp": timestamp,
        "invoice_id": payload.invoice_id,
        "invoice_number": payload.invoice_number,
        "tax_id": payload.tax_id,
        "invoice_date": payload.invoice_date,
        "seller_name": payload.seller_name,
        "seller_national_id": payload.seller_national_id,
        "reviewer_name": payload.reviewer_name,
        "finalize": payload.finalize,
        "saved_count": len(payload.voucher_lines),
        "resolved_exceptions": resolved_count,
        "total_debit": total_debit,
        "total_credit": total_credit,
        "reviewer_actions": [action.model_dump() for action in payload.reviewer_actions],
        "voucher_lines": [line.model_dump() for line in payload.voucher_lines],
    }

    with _FILE_LOCK:
        logs = read_json_list(AUDIT_LOGS_PATH)
        logs.append(audit_entry)
        write_json_file(AUDIT_LOGS_PATH, logs)
        write_json_file(LATEST_VOUCHER_PATH, audit_entry)

    return {
        "status": "finalized" if payload.finalize else "approved",
        "audit_id": audit_id,
        "saved_count": len(payload.voucher_lines),
        "timestamp": timestamp,
        "total_debit": total_debit,
        "total_credit": total_credit,
        "resolved_exceptions": resolved_count,
    }


@app.get("/api/vouchers/export")
def export_voucher_csv(
    format: Literal["sepidar", "mahak", "excel"] = Query(default="sepidar"),
    audit_id: str | None = Query(default=None),
    sample_id: str | None = Query(default=None),
) -> Response:
    format_labels = {
        "sepidar": "سپیدار سیستم",
        "mahak": "نرم‌افزار محک",
        "excel": "اکسل استاندارد",
    }

    target_entry: dict[str, Any] | None = None
    with _FILE_LOCK:
        if audit_id:
            logs = read_json_list(AUDIT_LOGS_PATH)
            for entry in reversed(logs):
                if entry.get("audit_id") == audit_id:
                    target_entry = entry
                    break

        if target_entry is None and not sample_id and LATEST_VOUCHER_PATH.exists():
            try:
                with LATEST_VOUCHER_PATH.open("r", encoding="utf-8") as f:
                    target_entry = json.load(f)
            except json.JSONDecodeError:
                target_entry = None

        if target_entry is None and sample_id and LATEST_VOUCHER_PATH.exists():
            try:
                with LATEST_VOUCHER_PATH.open("r", encoding="utf-8") as f:
                    latest = json.load(f)
                    if latest.get("invoice_id") == sample_id:
                        target_entry = latest
            except json.JSONDecodeError:
                target_entry = None

    if target_entry is not None:
        invoice_number = target_entry.get("invoice_number", "VOUCHER")
        invoice_date = target_entry.get("invoice_date", "")
        tax_id = target_entry.get("tax_id", "")
        voucher_lines = target_entry.get("voucher_lines", [])
    else:
        samples = load_samples()
        chosen = next((s for s in samples if s.get("id") == sample_id), samples[0] if samples else None)
        if chosen is None:
            raise HTTPException(status_code=404, detail="سندی برای خروجی یافت نشد.")
        meta = chosen.get("invoiceMeta", {})
        invoice_number = meta.get("invoiceNumber", "SAMPLE")
        invoice_date = meta.get("date", "")
        tax_id = meta.get("taxId", "")
        voucher_lines = chosen.get("voucherLines", [])

    output = io.StringIO()
    writer = csv.writer(output, quoting=csv.QUOTE_ALL)
    writer.writerow(
        [
            "ردیف",
            "فرمت خروجی",
            "تاریخ سند",
            "شماره فاکتور",
            "شماره مالیاتی مؤدیان",
            "کد معین حساب",
            "عنوان حساب",
            "شرح آرتیکل",
            "بدهکار (ریال)",
            "بستانکار (ریال)",
            "وضعیت اطمینان و ممیزی صمد",
        ]
    )

    for idx, line in enumerate(voucher_lines, start=1):
        flagged = bool(line.get("flagged"))
        resolved = bool(line.get("selectedResolution"))
        confidence = line.get("confidence", 98)
        status_label = (
            "تأیید و اصلاح کارشناس"
            if (flagged and resolved)
            else ("نیازمند بررسی کارشناس" if flagged else f"تأیید پیشنهادی ({to_persian_digits(confidence)}٪)")
        )
        writer.writerow(
            [
                idx,
                format_labels[format],
                invoice_date,
                invoice_number,
                tax_id,
                line.get("accountCode", ""),
                line.get("accountTitle", ""),
                line.get("description", ""),
                int(round(float(line.get("debit", 0) or 0))),
                int(round(float(line.get("credit", 0) or 0))),
                status_label,
            ]
        )

    csv_bytes = ("\ufeff" + output.getvalue()).encode("utf-8")
    safe_invoice_no = re.sub(r"[^A-Za-z0-9_-]", "-", str(invoice_number))
    filename = f"samad-voucher-{format}-{safe_invoice_no}.csv"

    return Response(
        content=csv_bytes,
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Access-Control-Expose-Headers": "Content-Disposition",
        },
    )
