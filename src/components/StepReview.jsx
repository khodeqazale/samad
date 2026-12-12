import React, { useState } from 'react';
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconBookOpen,
  IconCheckCircle,
  IconFileText,
  IconShieldCheck,
} from './Icons';
import { formatRials, formatTomans, toPersianDigits } from '../data/samples';

export default function StepReview({
  invoice,
  voucherLines,
  onSelectResolution,
  onOpenRagModal,
  onProceedToCompliance,
  onApproveVoucher,
  isApproving,
  auditResult,
  onBackToUpload,
}) {
  const [hoveredItemId, setHoveredItemId] = useState(null);
  const [selectedItemId, setSelectedItemId] = useState(
    invoice.items.find((i) => i.hasIssue)?.id || null
  );

  const activeHighlightId = hoveredItemId || selectedItemId;

  const totalDebit = voucherLines.reduce((acc, row) => acc + Number(row.debit || 0), 0);
  const totalCredit = voucherLines.reduce((acc, row) => acc + Number(row.credit || 0), 0);
  const isBalanced = totalDebit === totalCredit;
  const unresolvedFlags = voucherLines.filter((l) => l.flagged && !l.selectedResolution);

  return (
    <section className="space-y-5">
      {/* Top Action / Context Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#2563EB] text-xs font-bold border border-blue-100">
            گام ۲ از ۳ — بازبینی کنار هم و تأیید استثنایی
          </span>
          <h2 className="text-base sm:text-lg font-extrabold text-[#1E2A5E]">
            {invoice.shortTitle}
          </h2>
          {unresolvedFlags.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
              <IconAlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              {toPersianDigits(unresolvedFlags.length)} ردیف نیازمند تصمیم کارشناس
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
              <IconCheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              تمامی آرتیکل‌ها تأیید و کنترل شدند
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToUpload}
            className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-600 transition-colors"
          >
            تغییر فاکتور
          </button>
          <button
            type="button"
            disabled={isApproving}
            onClick={() => onApproveVoucher({ goToStep3: false })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-600 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors disabled:opacity-60"
          >
            <IconCheckCircle className="w-4 h-4 text-emerald-600" />
            {isApproving ? 'در حال ثبت...' : 'تأیید سند و ثبت لاگ ممیزی'}
          </button>
          <button
            type="button"
            disabled={isApproving}
            onClick={onProceedToCompliance}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
          >
            گزارش سامانه مؤدیان و خروجی نهایی
            <IconArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Analysis Pipeline & Saved Audit ID Feedback Banners */}
      {invoice.analysisMeta?.message && (
        <div className="bg-blue-50/80 border border-blue-200 rounded-xl px-4 py-2.5 text-xs text-[#1E2A5E] flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold">{invoice.analysisMeta.message}</span>
          <span className="text-[11px] font-mono text-[#2563EB]">
            pipeline: {invoice.analysisMeta.pipeline}
          </span>
        </div>
      )}

      {auditResult && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold">
            <IconCheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              تأیید کارشناس در لاگ ممیزی ذخیره شد ({toPersianDigits(auditResult.saved_count)} آرتیکل)
              {auditResult.offlineFallback ? ' — حالت آفلاین محلی' : ' — ثبت‌شده در سرور FastAPI'}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px]">
            <span className="bg-white px-2.5 py-1 rounded-lg border border-emerald-200 font-bold text-emerald-800">
              کد لاگ ممیزی: {auditResult.audit_id}
            </span>
          </div>
        </div>
      )}

      {/* Side-by-Side Split Workspace (Right Column = Formal Invoice, Left Column = Proposed Journal Entry) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* RIGHT COLUMN (First in RTL Grid): Iranian Formal Invoice Card */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-[#1E2A5E] text-white px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <IconFileText className="w-5 h-5 text-blue-300" />
              <div>
                <h3 className="text-sm font-extrabold">تصویر و فیلدهای استخراج‌شده فاکتور</h3>
                <p className="text-[11px] text-blue-200">
                  صورتحساب رسمی فروش کالا و خدمات ({invoice.invoiceMeta.invoiceType})
                </p>
              </div>
            </div>
            <span className="text-[11px] px-2.5 py-1 rounded-lg bg-white/10 font-mono tabular-nums">
              {invoice.invoiceMeta.invoiceNumber}
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            {/* Formal Invoice Header Box */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                <div>
                  <span className="text-slate-400">تاریخ صدور: </span>
                  <span className="font-bold text-[#1E2A5E] tabular-nums">
                    {invoice.invoiceMeta.date}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400">شناسه مالیاتی:</span>
                  <span className="font-mono text-[11px] font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {invoice.invoiceMeta.taxId}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white rounded-lg p-2.5 border border-slate-200/80 space-y-1">
                  <div className="text-[11px] font-bold text-[#2563EB]">مشخصات فروشنده</div>
                  <div className="font-bold text-slate-800">{invoice.invoiceMeta.seller.name}</div>
                  <div className="text-slate-600 tabular-nums">
                    شناسه ملی: <span className="font-semibold">{invoice.invoiceMeta.seller.nationalId}</span>
                  </div>
                  <div className="text-slate-500 text-[11px] tabular-nums">
                    کد اقتصادی: {invoice.invoiceMeta.seller.economicCode}
                  </div>
                </div>

                <div className="bg-white rounded-lg p-2.5 border border-slate-200/80 space-y-1">
                  <div className="text-[11px] font-bold text-slate-500">مشخصات خریدار</div>
                  <div className="font-bold text-slate-800">{invoice.invoiceMeta.buyer.name}</div>
                  <div className="text-slate-600 tabular-nums">
                    شناسه ملی: <span className="font-semibold">{invoice.invoiceMeta.buyer.nationalId}</span>
                  </div>
                  <div className="text-slate-500 text-[11px] tabular-nums">
                    کد اقتصادی: {invoice.invoiceMeta.buyer.economicCode}
                  </div>
                </div>
              </div>
            </div>

            {/* Itemized Rows */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#1E2A5E]">اقلام صورتحساب (برای تطبیق کلیک کنید)</span>
                <span className="text-[11px] text-slate-400">مبالغ به ریال</span>
              </div>
              <div className="space-y-2">
                {invoice.items.map((item) => {
                  const isHighlighted = activeHighlightId === item.id;
                  return (
                    <div
                      key={item.id}
                      onMouseEnter={() => setHoveredItemId(item.id)}
                      onMouseLeave={() => setHoveredItemId(null)}
                      onClick={() => setSelectedItemId(item.id)}
                      className={`rounded-xl border p-3 transition-all cursor-pointer ${
                        item.hasIssue
                          ? isHighlighted
                            ? 'bg-rose-50/90 border-rose-400 ring-2 ring-rose-200 shadow-sm'
                            : 'bg-amber-50/70 border-amber-300 hover:border-rose-400'
                          : isHighlighted
                          ? 'bg-blue-50/70 border-blue-400 ring-2 ring-blue-100'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <span
                            className={`w-5 h-5 rounded-md text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                              item.hasIssue
                                ? 'bg-rose-600 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {toPersianDigits(item.rowNo)}
                          </span>
                          <div>
                            <div className="text-xs font-bold text-slate-800 leading-snug">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                              کد کالا/خدمت: {item.sku} • {toPersianDigits(item.qty)} {item.unit} ×{' '}
                              {formatRials(item.unitPrice)} ریال
                            </div>
                          </div>
                        </div>
                        <div className="text-left shrink-0">
                          <div className="text-xs font-extrabold text-[#1E2A5E] tabular-nums">
                            {formatRials(item.total)}
                          </div>
                          <div
                            className={`text-[10px] font-bold mt-0.5 ${
                              item.hasIssue ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            مالیات: {formatRials(item.vatAmount)} ({item.vatRate})
                          </div>
                        </div>
                      </div>

                      {item.hasIssue && (
                        <div className="mt-2.5 pt-2 border-t border-rose-200/80 flex items-start gap-1.5 text-[11px] text-rose-800 font-medium">
                          <IconAlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                          <span>{item.issueNote}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Invoice Summary Footer */}
            <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>جمع بهای کالا و خدمات (قبل از مالیات):</span>
                <span className="font-bold tabular-nums">{formatRials(invoice.totals.subtotal)} ریال</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>مالیات بر ارزش افزوده درج‌شده در فاکتور:</span>
                <span
                  className={`font-bold tabular-nums ${
                    invoice.totals.vatDiscrepancy > 0 ? 'text-rose-600' : 'text-slate-700'
                  }`}
                >
                  {formatRials(invoice.totals.vatPrinted)} ریال
                </span>
              </div>
              {invoice.totals.vatDiscrepancy > 0 && (
                <div className="flex justify-between text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200">
                  <span className="font-semibold">اعتبار مالیاتی صحیح و قابل کسر (تأیید صمد):</span>
                  <span className="font-extrabold tabular-nums">
                    {formatRials(invoice.totals.vatValid)} ریال
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <span className="font-extrabold text-[#1E2A5E]">جمع کل قابل پرداخت فاکتور:</span>
                <div className="text-left">
                  <div className="text-sm font-black text-[#1E2A5E] tabular-nums">
                    {formatRials(invoice.totals.grandTotal)} ریال
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    معادل {formatTomans(invoice.totals.grandTotal)} تومان
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* LEFT COLUMN (Second in RTL Grid): Proposed Accounting Voucher Table */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#1E2A5E]">
                پیش‌نویس سند حسابداری پیشنهادی (تایید استثنایی)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                ردیف‌های سبز به‌صورت خودکار با اطمینان بالا تأیید شده‌اند؛ تنها ردیف‌های هشدار را بررسی کنید.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              <IconShieldCheck className="w-4 h-4" />
              تطبیق خودکار RAG فعال
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-100/80 text-slate-600 text-[11px] sm:text-xs font-bold border-b border-slate-200">
                  <th className="py-3 px-3 w-12 text-center">ردیف</th>
                  <th className="py-3 px-3">شرح آرتیکل</th>
                  <th className="py-3 px-3">کد و عنوان حساب پیشنهادی (RAG)</th>
                  <th className="py-3 px-3">بدهکار / بستانکار (ریال)</th>
                  <th className="py-3 px-3">وضعیت اطمینان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {voucherLines.map((line) => {
                  const isLinkedHighlighted =
                    line.linkedItemId && activeHighlightId === line.linkedItemId;
                  const isResolved = line.flagged && Boolean(line.selectedResolution);

                  return (
                    <React.Fragment key={line.id}>
                      <tr
                        onMouseEnter={() =>
                          line.linkedItemId && setHoveredItemId(line.linkedItemId)
                        }
                        onMouseLeave={() => setHoveredItemId(null)}
                        onClick={() =>
                          line.linkedItemId && setSelectedItemId(line.linkedItemId)
                        }
                        className={`transition-colors ${
                          line.flagged && !isResolved
                            ? 'bg-amber-50/50 hover:bg-amber-50'
                            : isLinkedHighlighted
                            ? 'bg-blue-50/70'
                            : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-3.5 px-3 text-center font-bold text-slate-700 tabular-nums align-top">
                          {toPersianDigits(line.rowNo)}
                        </td>

                        <td className="py-3.5 px-3 align-top">
                          <div className="font-semibold text-slate-800 leading-relaxed">
                            {line.description}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenRagModal(line);
                            }}
                            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#2563EB] hover:text-[#1D4ED8] hover:underline"
                          >
                            <IconBookOpen className="w-3.5 h-3.5" />
                            مشاهده لاگ ممیزی و منبع RAG
                          </button>
                        </td>

                        <td className="py-3.5 px-3 align-top">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-[#1E2A5E] font-bold border border-slate-200">
                            <span className="tabular-nums">{line.accountCode}</span>
                            <span>-</span>
                            <span>{line.accountTitle}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 align-top whitespace-nowrap">
                          {line.debit > 0 ? (
                            <div className="space-y-0.5">
                              <span className="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-[#2563EB]">
                                بدهکار
                              </span>
                              <div className="font-extrabold text-slate-800 tabular-nums">
                                {formatRials(line.debit)}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-0.5">
                              <span className="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                بستانکار
                              </span>
                              <div className="font-extrabold text-slate-800 tabular-nums">
                                {formatRials(line.credit)}
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-3 align-top">
                          {!line.flagged ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold whitespace-nowrap">
                              <IconCheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              تأیید پیشنهادی (اطمینان {toPersianDigits(line.confidence)}٪)
                            </span>
                          ) : isResolved ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold whitespace-nowrap">
                              <IconCheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              اصلاح و تأیید کارشناس
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold whitespace-nowrap">
                              <IconAlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                              بررسی کارشناس ({toPersianDigits(line.confidence)}٪)
                            </span>
                          )}
                        </td>
                      </tr>

                      {/* Flagged Row Exception Resolution Card */}
                      {line.flagged && (
                        <tr className={isResolved ? 'bg-emerald-50/40' : 'bg-amber-50/80'}>
                          <td colSpan={5} className="px-4 py-3.5 border-t border-amber-200/70">
                            <div
                              className={`rounded-xl border p-3.5 space-y-3 ${
                                isResolved
                                  ? 'bg-white border-emerald-300'
                                  : 'bg-white border-rose-300 shadow-sm'
                              }`}
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="flex items-start gap-2">
                                  <IconAlertTriangle
                                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                                      isResolved ? 'text-emerald-600' : 'text-rose-600'
                                    }`}
                                  />
                                  <div>
                                    <div
                                      className={`text-xs font-extrabold ${
                                        isResolved ? 'text-emerald-800' : 'text-rose-800'
                                      }`}
                                    >
                                      {isResolved
                                        ? 'استثنا با نظر کارشناس برطرف و کد حساب نهایی تثبیت شد'
                                        : 'نیاز به بررسی کارشناس: مغایرت احتمالی ارزش افزوده یا ابهام در سرفصل حساب'}
                                    </div>
                                    <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                                      {line.ragInfo.reasoning}
                                    </p>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => onOpenRagModal(line)}
                                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#1E2A5E] text-[11px] font-bold transition-colors"
                                >
                                  <IconBookOpen className="w-3.5 h-3.5" />
                                  مشاهده لاگ ممیزی و منبع RAG
                                </button>
                              </div>

                              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
                                <label
                                  htmlFor={`resolve-${line.id}`}
                                  className="text-[11px] font-bold text-[#1E2A5E] shrink-0"
                                >
                                  انتخاب سرفصل یا پذیرش اصلاح صمد:
                                </label>
                                <select
                                  id={`resolve-${line.id}`}
                                  value={line.selectedResolution || ''}
                                  onChange={(e) => onSelectResolution(line.id, e.target.value)}
                                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-100"
                                >
                                  <option value="">
                                    -- برای تأیید، اصلاح پیشنهادی صمد یا کد حساب جایگزین را انتخاب کنید --
                                  </option>
                                  {line.resolutionOptions.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Voucher Balance Footer */}
          <div className="bg-[#F8FAFC] border-t border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-5 text-xs">
              <div>
                <span className="text-slate-500">جمع بدهکار: </span>
                <span className="font-extrabold text-[#1E2A5E] tabular-nums">
                  {formatRials(totalDebit)} ریال
                </span>
              </div>
              <div>
                <span className="text-slate-500">جمع بستانکار: </span>
                <span className="font-extrabold text-[#1E2A5E] tabular-nums">
                  {formatRials(totalCredit)} ریال
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold ${
                  isBalanced
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                <IconCheckCircle className="w-3.5 h-3.5" />
                {isBalanced ? 'تراز سند: متوازن' : 'سند نامتوازن'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isApproving || !isBalanced}
                onClick={() => onApproveVoucher({ goToStep3: false })}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-emerald-600 bg-white hover:bg-emerald-50 text-emerald-700 text-xs font-bold transition-colors disabled:opacity-60"
              >
                <IconCheckCircle className="w-4 h-4" />
                {isApproving ? 'در حال ثبت...' : 'تأیید و ثبت لاگ ممیزی'}
              </button>
              <button
                type="button"
                disabled={isApproving || !isBalanced}
                onClick={() => onApproveVoucher({ goToStep3: true })}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E2A5E] hover:bg-[#141D42] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
              >
                تأیید پیش‌نویس و کنترل سامانه مؤدیان
                <IconArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
