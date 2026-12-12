import React, { useRef, useState } from 'react';
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconCheckCircle,
  IconFileText,
  IconSparkles,
  IconUpload,
} from './Icons';
import { SAMPLE_INVOICES, formatRials, toPersianDigits } from '../data/samples';

const PROCESSING_STAGES = [
  'در حال اجرای OCR فارسی...',
  'تطبیق با چارت حساب‌ها (RAG)...',
  'کنترل قواعد سامانه مؤدیان...',
];

export default function StepUpload({
  samples,
  onSelectSample,
  onUploadFile,
  isProcessing,
  processingStage,
  processingLabel,
  processingStatusText,
  activeInvoiceId,
  apiNotice,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);
  const sampleList = samples?.length ? samples : SAMPLE_INVOICES;

  const handleFiles = (files) => {
    const file = files?.[0];
    if (!file) return;
    const allowedExt = ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'xlsx', 'xls', 'csv'];
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!allowedExt.includes(ext)) {
      setUploadError('فرمت فایل پشتیبانی نمی‌شود. لطفاً فایل PDF، تصویر (PNG/JPG) یا اکسل (XLSX/CSV) انتخاب کنید.');
      return;
    }
    setUploadError('');
    onUploadFile(file);
  };

  return (
    <section className="space-y-6">
      {/* Intro Hero Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#2563EB] text-xs font-bold border border-blue-100 mb-3">
              <IconSparkles className="w-4 h-4" />
              گام ۱ از ۳ — ورودی هوشمند اسناد مالی و سامانه مؤدیان
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E2A5E]">
              بارگذاری فاکتور خرید یا انتخاب نمونه آماده برای پردازش
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed max-w-3xl">
              تصویر فاکتور، فایل PDF صورتحساب یا خروجی اکسل کارپوشه مؤدیان را بارگذاری کنید تا «صمد» با OCR فارسی،
              تطبیق چارت حساب‌ها (RAG) و کنترل قوانین ارزش افزوده، پیش‌نویس سند حسابداری را آماده کند.
            </p>
          </div>
          <div className="shrink-0 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-600 space-y-1">
            <div className="font-bold text-[#1E2A5E]">فرمت‌های قابل پذیرش:</div>
            <div>PDF • PNG / JPG • Excel (XLSX / CSV)</div>
          </div>
        </div>
      </div>

      {/* Processing Indicator Banner (1.5s animated pipeline) */}
      {isProcessing && (
        <div className="bg-white rounded-2xl border-2 border-[#2563EB] shadow-lg shadow-blue-900/10 p-6 transition-all">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center animate-pulse">
                <IconSparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-[#1E2A5E]">
                  در حال تحلیل هوشمند: {processingLabel}
                </div>
                <div className="text-xs text-[#2563EB] font-medium mt-0.5">
                  {processingStatusText || 'در حال اجرای OCR فارسی → تطبیق با چارت حساب‌ها (RAG) → کنترل قواعد سامانه مؤدیان...'}
                </div>
              </div>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-50 text-[#2563EB] border border-blue-200 self-start sm:self-auto">
              مرحله {toPersianDigits(processingStage + 1)} از ۳
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {PROCESSING_STAGES.map((label, idx) => {
              const isDone = idx < processingStage;
              const isCurrent = idx === processingStage;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-semibold transition-all ${
                    isDone
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : isCurrent
                      ? 'bg-blue-50 border-blue-300 text-[#1E2A5E] animate-shimmer'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  {isDone ? (
                    <IconCheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <span
                      className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                        isCurrent
                          ? 'border-[#2563EB] border-t-transparent animate-spin'
                          : 'border-slate-300'
                      }`}
                    />
                  )}
                  <span>{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main 2-column layout: Drag & Drop + Sample Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Drag and Drop Upload Box */}
        <div className="lg:col-span-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
            onClick={() => !isProcessing && fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !isProcessing) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`h-full min-h-[290px] rounded-2xl border-2 border-dashed p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all bg-white ${
              isDragging
                ? 'border-[#2563EB] bg-blue-50/70 scale-[1.01]'
                : 'border-slate-300 hover:border-[#2563EB] hover:bg-slate-50/70'
            } ${isProcessing ? 'opacity-60 pointer-events-none' : ''}`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4 border border-blue-100">
              <IconUpload className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-[#1E2A5E]">
              فایل فاکتور یا اکسل مؤدیان را اینجا رها کنید
            </h3>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed max-w-xs">
              پشتیبانی کامل از صورتحساب‌های اسکن‌شده (PDF / تصویر) و فایل‌های خروجی اکسل کارپوشه مؤدیان
            </p>
            <span className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-sm transition-colors">
              انتخاب فایل از سیستم
            </span>
            {uploadError && (
              <p className="mt-3 text-xs text-rose-600 font-medium">{uploadError}</p>
            )}
          </div>
        </div>

        {/* Pre-loaded Iranian Sample Invoices */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-[#1E2A5E] flex items-center gap-2">
              <IconFileText className="w-5 h-5 text-[#2563EB]" />
              یا با یک کلیک از نمونه‌های واقعی ایرانی تست کنید:
            </h3>
            <span className="text-xs text-slate-500">
              {apiNotice || 'بدون نیاز به بارگذاری فایل'}
            </span>
          </div>

          <div className="space-y-4">
            {sampleList.map((sample, index) => {
              const isSelected = activeInvoiceId === sample.id;
              const isAmber = sample.badgeTone === 'amber';
              return (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => onSelectSample(sample)}
                  className={`w-full text-right bg-white rounded-2xl border p-5 transition-all shadow-sm hover:shadow-md group ${
                    isSelected
                      ? 'border-[#2563EB] ring-2 ring-blue-100'
                      : 'border-slate-200 hover:border-blue-300'
                  } ${isProcessing ? 'opacity-60 cursor-wait' : ''}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[#1E2A5E] text-white text-xs font-bold">
                          نمونه {toPersianDigits(index + 1)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                            isAmber
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-blue-50 text-[#2563EB] border-blue-200'
                          }`}
                        >
                          <IconAlertTriangle className="w-3.5 h-3.5" />
                          {sample.badge}
                        </span>
                      </div>
                      <h4 className="text-base font-extrabold text-[#1E2A5E] group-hover:text-[#2563EB] transition-colors">
                        {sample.shortTitle}
                      </h4>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 group-hover:bg-[#2563EB] text-slate-700 group-hover:text-white text-xs font-bold transition-colors">
                      اجرای پردازش هوشمند
                      <IconArrowLeft className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
                    {sample.subtitle}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block">فروشنده</span>
                      <span className="font-semibold text-slate-700 truncate block">
                        {sample.invoiceMeta.seller.name.replace(' (سهامی خاص)', '').replace(' (مسئولیت محدود)', '')}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">شناسه ملی</span>
                      <span className="font-semibold text-slate-700 tabular-nums">
                        {sample.invoiceMeta.seller.nationalId}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">تاریخ فاکتور</span>
                      <span className="font-semibold text-slate-700 tabular-nums">
                        {sample.invoiceMeta.date}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">جمع کل (ریال)</span>
                      <span className="font-bold text-[#1E2A5E] tabular-nums">
                        {formatRials(sample.totals.grandTotal)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
