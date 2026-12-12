import React, { useState } from 'react';
import {
  IconAlertTriangle,
  IconCheckCircle,
  IconClock,
  IconDownload,
  IconShieldCheck,
  IconSparkles,
} from './Icons';
import {
  exportVoucherCsvViaApi,
  formatRials,
  generateVoucherCsv,
  toPersianDigits,
} from '../data/samples';

export default function StepCompliance({
  invoice,
  voucherLines,
  onBackToReview,
  onStartNew,
  isFinalized,
  isApproving,
  auditResult,
  onFinalizeAudit,
}) {
  const [exportFormat, setExportFormat] = useState('sepidar');
  const [isExporting, setIsExporting] = useState(false);
  const [downloadFeedback, setDownloadFeedback] = useState('');

  const unresolvedCount = voucherLines.filter((l) => l.flagged && !l.selectedResolution).length;
  const totalDebit = voucherLines.reduce((acc, row) => acc + Number(row.debit || 0), 0);

  const triggerBlobDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsv = async () => {
    const formatNames = {
      sepidar: 'سپیدار سیستم',
      mahak: 'نرم‌افزار محک',
      excel: 'اکسل استاندارد',
    };
    setIsExporting(true);
    try {
      const { blob, filename } = await exportVoucherCsvViaApi({
        format: exportFormat,
        auditId: auditResult?.audit_id || '',
        sampleId: invoice.id,
      });
      triggerBlobDownload(blob, filename);
      setDownloadFeedback(
        `فایل خروجی با فرمت «${formatNames[exportFormat]}» از سرور FastAPI تولید و دانلود شد.`
      );
    } catch {
      const csvContent = generateVoucherCsv(invoice, voucherLines, exportFormat);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      triggerBlobDownload(
        blob,
        `samad-voucher-${exportFormat}-${invoice.invoiceMeta.invoiceNumber}.csv`
      );
      setDownloadFeedback(
        `فایل خروجی با فرمت «${formatNames[exportFormat]}» به‌صورت محلی (Fallback) تولید و دانلود شد.`
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0 border border-blue-100">
            <IconClock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">کارایی پردازش سند</div>
            <div className="text-sm sm:text-base font-extrabold text-[#1E2A5E] mt-0.5">
              زمان صرف‌شده با صمد: ۳ دقیقه (به‌جای ۱۵ دقیقه دستی)
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
            <IconSparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">بهره‌وری تیم مالی</div>
            <div className="text-sm sm:text-base font-extrabold text-emerald-700 mt-0.5">
              صرفه‌جویی زمانی: ۷۵٪
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
              unresolvedCount === 0
                ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                : 'bg-amber-50 text-amber-600 border-amber-200'
            }`}
          >
            <IconShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">انطباق قانونی و مالیاتی</div>
            <div
              className={`text-sm sm:text-base font-extrabold mt-0.5 ${
                unresolvedCount === 0 ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              وضعیت ریسک ماده ۲۲: کنترل‌شده
            </div>
            {unresolvedCount > 0 && (
              <div className="text-[11px] text-amber-700 mt-0.5">
                ({toPersianDigits(unresolvedCount)} مورد استثنایی با پیش‌فرض ایمن صمد ثبت می‌شود)
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Compliance & Export Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Compliance Checks Card */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-[#1E2A5E] text-white px-5 py-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold">
                گزارش هشدار سامانه مؤدیان و ممیزی ماده ۲۲
              </h3>
              <p className="text-xs text-blue-200 mt-0.5">
                فاکتور {invoice.invoiceMeta.invoiceNumber} — {invoice.invoiceMeta.seller.name}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-xs font-bold">
              آماده ثبت نهایی
            </span>
          </div>

          <div className="p-5 space-y-3">
            {invoice.complianceChecks.map((check, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60"
              >
                {check.status === 'passed' ? (
                  <IconCheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <IconShieldCheck className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-[#1E2A5E]">
                      {check.title}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        check.status === 'passed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-blue-50 text-[#2563EB] border border-blue-200'
                      }`}
                    >
                      {check.status === 'passed' ? 'تأیید سیستمی' : 'کنترل و مستندسازی شد'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{check.detail}</p>
                </div>
              </div>
            ))}

            {unresolvedCount > 0 && (
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-amber-300 bg-amber-50 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <IconAlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    هنوز {toPersianDigits(unresolvedCount)} ردیف در گام ۲ انتخاب دستی نشده است (در خروجی با کد احتیاطی صمد درج می‌شود).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onBackToReview}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100 transition-colors"
                >
                  بازگشت به گام ۲
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Export & Final Approval Card */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <h3 className="text-base font-extrabold text-[#1E2A5E]">
              خروجی نرم‌افزار حسابداری و ثبت نهایی
            </h3>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">تعداد آرتیکل‌های سند:</span>
                <span className="font-bold text-[#1E2A5E] tabular-nums">
                  {toPersianDigits(voucherLines.length)} سطر تراز
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">جمع کل سند (بدهکار = بستانکار):</span>
                <span className="font-extrabold text-[#1E2A5E] tabular-nums">
                  {formatRials(totalDebit)} ریال
                </span>
              </div>
            </div>

            {/* Export Format Selector */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">انتخاب فرمت سازگار برای ایمپورت:</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'sepidar', label: 'سپیدار سیستم' },
                  { id: 'mahak', label: 'نرم‌افزار محک' },
                  { id: 'excel', label: 'اکسل CSV' },
                ].map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setExportFormat(fmt.id)}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all ${
                      exportFormat === fmt.id
                        ? 'bg-blue-50 border-[#2563EB] text-[#2563EB] ring-1 ring-[#2563EB]'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownloadCsv}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white border-2 border-[#2563EB] text-[#2563EB] hover:bg-blue-50 text-xs sm:text-sm font-extrabold transition-colors disabled:opacity-60"
            >
              <IconDownload className="w-5 h-5" />
              {isExporting
                ? 'در حال تولید فایل CSV از سرور...'
                : 'دانلود خروجی اکسل / فرمت ایمپورت سپیدار و محک'}
            </button>

            {downloadFeedback && (
              <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5 font-semibold flex items-center gap-2">
                <IconCheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{downloadFeedback}</span>
              </div>
            )}

            <hr className="border-slate-200" />

            {!isFinalized ? (
              <button
                type="button"
                disabled={isApproving}
                onClick={onFinalizeAudit}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-[#1E2A5E] hover:bg-[#141D42] text-white text-xs sm:text-sm font-extrabold shadow-md transition-all disabled:opacity-60"
              >
                <IconShieldCheck className="w-5 h-5" />
                {isApproving ? 'در حال ثبت در لاگ ممیزی...' : 'تأیید نهایی و ثبت لاگ حسابرسی'}
              </button>
            ) : (
              <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-sm">
                  <IconCheckCircle className="w-5 h-5 text-emerald-600" />
                  سند نهایی تأیید و لاگ حسابرسی با موفقیت ثبت شد!
                </div>
                <p className="text-xs text-emerald-900 leading-relaxed">
                  پیش‌نویس سند حسابداری همراه با مستندات RAG و تاریخچه بررسی ماده ۲۲ قانون پایانه‌های فروشگاهی در بایگانی دیجیتال «صمد» مهر زمانی شد.
                </p>
                <div className="bg-white/90 rounded-xl px-3 py-2 border border-emerald-200 text-[11px] font-mono text-emerald-900 space-y-1">
                  <div className="flex items-center justify-between">
                    <span>کد رهگیری ممیزی:</span>
                    <span className="font-bold">{auditResult?.audit_id || 'SMD-1405-88412-OK'}</span>
                  </div>
                  {auditResult?.saved_count && (
                    <div className="flex items-center justify-between text-emerald-700">
                      <span>تعداد سطرهای ثبت‌شده:</span>
                      <span className="font-bold">{toPersianDigits(auditResult.saved_count)} آرتیکل</span>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onStartNew}
                  className="w-full mt-2 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
                >
                  پردازش فاکتور جدید
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
