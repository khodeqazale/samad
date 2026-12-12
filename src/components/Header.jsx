import React from 'react';
import {
  IconCheckCircle,
  IconFileText,
  IconShieldCheck,
  IconSparkles,
  IconUpload,
} from './Icons';
import { toPersianDigits } from '../data/samples';

const STEPS = [
  {
    id: 1,
    shortLabel: 'گام ۱',
    title: 'بارگذاری فاکتور یا فایل مؤدیان',
    icon: IconUpload,
  },
  {
    id: 2,
    shortLabel: 'گام ۲',
    title: 'بازبینی کنار هم و تأیید استثنایی',
    icon: IconFileText,
  },
  {
    id: 3,
    shortLabel: 'گام ۳',
    title: 'گزارش سامانه مؤدیان و خروجی نهایی',
    icon: IconShieldCheck,
  },
];

export default function Header({
  activeStep,
  onSelectStep,
  activeInvoice,
  unresolvedCount,
  isFinalized,
  backendOnline,
}) {
  return (
    <header className="sticky top-0 z-30 shadow-sm">
      {/* Subtle Top Event Banner */}
      <div className="bg-[#141D42] text-slate-200 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#2563EB]/25 text-blue-200 border border-blue-400/30 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              نسخه نمایشی تعاملی (Interactive Prototype) — ویژه رویداد هم‌ساز ایجنتیک
            </span>
          </div>
          <div className="flex items-center gap-3 text-slate-300/90">
            <span className="hidden md:inline">موتور تطبیق: RAG حسابداری + قواعد ماده ۲۲ مؤدیان</span>
            <span className="hidden md:inline text-slate-500">|</span>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                backendOnline === true
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                  : backendOnline === false
                  ? 'bg-amber-500/15 text-amber-200 border-amber-400/30'
                  : 'bg-white/10 text-blue-200 border-white/15'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  backendOnline === true
                    ? 'bg-emerald-400'
                    : backendOnline === false
                    ? 'bg-amber-400'
                    : 'bg-blue-300 animate-pulse'
                }`}
              />
              {backendOnline === true
                ? 'متصل به سرور FastAPI'
                : backendOnline === false
                ? 'حالت آفلاین (داده نمونه محلی)'
                : 'در حال بررسی سرور...'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Navigation & Stepper */}
      <div className="bg-[#1E2A5E] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Brand Identity */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#2563EB] to-blue-400 flex items-center justify-center shadow-lg shadow-blue-950/40 ring-1 ring-white/20">
                  <IconSparkles className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                    صمد | دستیار هوشمند حسابداری و سامانه مؤدیان
                  </h1>
                  <p className="text-xs text-blue-200/90 mt-0.5">
                    تبدیل هوشمند صورتحساب به سند حسابداری تراز با کنترل ریسک مالیاتی
                  </p>
                </div>
              </div>

              {activeInvoice && (
                <div className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 text-xs text-blue-100">
                  <span>{activeInvoice.invoiceMeta.invoiceNumber}</span>
                </div>
              )}
            </div>

            {/* 3-Step Tabs */}
            <nav aria-label="مراحل کار با دستیار صمد" className="grid grid-cols-3 gap-2">
              {STEPS.map((step) => {
                const Icon = step.icon;
                const isActive = activeStep === step.id;
                const isCompleted =
                  (step.id === 1 && activeStep > 1) ||
                  (step.id === 2 && activeStep > 2 && unresolvedCount === 0) ||
                  (step.id === 3 && isFinalized);

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => onSelectStep(step.id)}
                    className={`group relative flex items-center gap-2.5 px-3 py-2 rounded-xl text-right transition-all border ${
                      isActive
                        ? 'bg-[#2563EB] border-blue-400 text-white shadow-md shadow-blue-950/30'
                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-blue-100'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : isCompleted
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-white/10 text-blue-200'
                      }`}
                    >
                      {isCompleted && !isActive ? (
                        <IconCheckCircle className="w-4 h-4" />
                      ) : (
                        <Icon className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold opacity-85">{step.shortLabel}</span>
                        {step.id === 2 && unresolvedCount > 0 && (
                          <span className="inline-flex items-center px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-400 text-slate-900">
                            {toPersianDigits(unresolvedCount)} هشدار
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-semibold truncate">{step.title}</div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
