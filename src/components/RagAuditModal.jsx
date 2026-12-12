import React from 'react';
import { IconBookOpen, IconClose, IconShieldCheck, IconSparkles } from './Icons';
import { formatRials, toPersianDigits } from '../data/samples';

export default function RagAuditModal({ line, invoice, onClose }) {
  if (!line) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rag-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#1E2A5E] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center">
              <IconBookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 id="rag-modal-title" className="text-base font-extrabold">
                لاگ ممیزی هوشمند و منبع تطبیق (RAG)
              </h3>
              <p className="text-xs text-blue-200 mt-0.5">
                شفافیت تصمیم‌گیری ایجنت حسابداری صمد و استناد قانونی
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره"
            className="p-1.5 rounded-lg hover:bg-white/10 text-blue-100 transition-colors"
          >
            <IconClose className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs sm:text-sm">
          {/* Selected Voucher Row Summary */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-extrabold text-[#1E2A5E]">
                ردیف {toPersianDigits(line.rowNo)} سند: {line.accountCode} - {line.accountTitle}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] border border-blue-200 text-xs font-bold">
                شباهت معنایی RAG: {line.ragInfo.similarity}
              </span>
            </div>
            <p className="text-xs text-slate-600">{line.description}</p>
            <div className="text-xs font-bold text-slate-700 tabular-nums">
              مبلغ آرتیکل: {formatRials(line.debit > 0 ? line.debit : line.credit)} ریال (
              {line.debit > 0 ? 'بدهکار' : 'بستانکار'})
            </div>
          </div>

          {/* Why AI Suggested This */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#1E2A5E]">
              <IconSparkles className="w-4 h-4 text-[#2563EB]" />
              تحلیل و دلیل پیشنهاد کد حساب (Explainable AI)
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{line.ragInfo.reasoning}</p>
          </div>

          {/* Legal Citation: Article 22 */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-900">
              <IconShieldCheck className="w-4 h-4 text-emerald-700" />
              مستند قانونی و انطباق با ماده ۲۲ قانون پایانه‌های فروشگاهی
            </div>
            <p className="text-xs font-semibold text-emerald-950">{line.ragInfo.lawArticle}</p>
            <p className="text-xs text-emerald-900/90 leading-relaxed">
              مطابق ماده ۲۲ قانون پایانه‌های فروشگاهی و سامانه مؤدیان، مؤدیان مکلف‌اند صورتحساب‌های الکترونیکی
              و اعتبار مالیاتی خود را مطابق نرخ‌های قانونی و شناسه‌های کالا/خدمت ثبت و در کارپوشه تأیید یا رد کنند.
              ثبت مغایرت یا سرفصل نادرست بدون مستندسازی می‌تواند منجر به عدم پذیرش اعتبار ارزش افزوده و شمول جرایم مالیاتی شود.
            </p>
          </div>

          {/* Audit Trail Metadata */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-2.5 text-xs">
            <div className="font-extrabold text-[#1E2A5E]">جزئیات لاگ ممیزی و سوابق بازیابی‌شده</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                <div className="text-slate-400 mb-1">قاعده تطبیق فعال‌شده</div>
                <div className="font-semibold text-slate-700">{line.ragInfo.matchedRule}</div>
              </div>
              <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                <div className="text-slate-400 mb-1">اسناد مشابه بازیابی‌شده (Vector DB)</div>
                <div className="font-semibold text-slate-700">{line.ragInfo.historicalDocs}</div>
              </div>
            </div>
            <div className="text-[11px] text-slate-500 pt-1 flex flex-wrap justify-between gap-2 tabular-nums">
              <span>شماره فاکتور: {invoice.invoiceMeta.invoiceNumber}</span>
              <span>شناسه مالیاتی: {invoice.invoiceMeta.taxId}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#1E2A5E] hover:bg-[#141D42] text-white text-xs font-bold transition-colors"
          >
            متوجه شدم
          </button>
        </div>
      </div>
    </div>
  );
}
