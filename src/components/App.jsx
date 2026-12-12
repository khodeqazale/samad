import React, { useEffect, useRef, useState } from 'react';
import Header from './components/Header';
import StepUpload from './components/StepUpload';
import StepReview from './components/StepReview';
import StepCompliance from './components/StepCompliance';
import RagAuditModal from './components/RagAuditModal';
import {
  SAMPLE_INVOICES,
  analyzeFileViaApi,
  approveVoucherViaApi,
  buildCustomInvoiceFromFile,
  fetchSamplesFromApi,
} from './data/samples';

export default function App() {
  const [activeStep, setActiveStep] = useState(1);
  const [samples, setSamples] = useState(SAMPLE_INVOICES);
  const [backendOnline, setBackendOnline] = useState(null);
  const [apiNotice, setApiNotice] = useState('');

  const [activeInvoice, setActiveInvoice] = useState(SAMPLE_INVOICES[0]);
  const [voucherLines, setVoucherLines] = useState(SAMPLE_INVOICES[0].voucherLines);
  const [reviewerActions, setReviewerActions] = useState([]);

  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState(0);
  const [processingLabel, setProcessingLabel] = useState('');
  const [processingStatusText, setProcessingStatusText] = useState('');

  const [modalLine, setModalLine] = useState(null);
  const [isApproving, setIsApproving] = useState(false);
  const [auditResult, setAuditResult] = useState(null);
  const [isFinalized, setIsFinalized] = useState(false);

  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    let cancelled = false;
    fetchSamplesFromApi()
      .then((remoteSamples) => {
        if (cancelled) return;
        setSamples(remoteSamples);
        setBackendOnline(true);
        setApiNotice('دریافت‌شده از سرور FastAPI');
      })
      .catch(() => {
        if (cancelled) return;
        setBackendOnline(false);
        setApiNotice('حالت آفلاین (داده نمونه محلی)');
      });
    return () => {
      cancelled = true;
      clearTimers();
    };
  }, []);

  const runProcessingPipeline = (label, statusText, asyncDataLoader) => {
    clearTimers();
    setIsFinalized(false);
    setAuditResult(null);
    setReviewerActions([]);
    setProcessingLabel(label);
    setProcessingStatusText(statusText);
    setIsProcessing(true);
    setProcessingStage(0);

    const minAnimationPromise = new Promise((resolve) => {
      timersRef.current.push(setTimeout(() => setProcessingStage(1), 500));
      timersRef.current.push(setTimeout(() => setProcessingStage(2), 1000));
      timersRef.current.push(setTimeout(resolve, 1500));
    });

    Promise.all([minAnimationPromise, asyncDataLoader()])
      .then(([, resolvedInvoice]) => {
        setActiveInvoice(resolvedInvoice);
        setVoucherLines(resolvedInvoice.voucherLines.map((l) => ({ ...l })));
        setIsProcessing(false);
        setActiveStep(2);
      })
      .catch(() => {
        setIsProcessing(false);
      });
  };

  const handleSelectSample = (sample) => {
    runProcessingPipeline(
      sample.shortTitle,
      'در حال دریافت داده از /api/samples و اجرای تطبیق RAG...',
      async () => {
        try {
          const remoteSamples = await fetchSamplesFromApi();
          setSamples(remoteSamples);
          setBackendOnline(true);
          setApiNotice('دریافت‌شده از سرور FastAPI');
          const matched = remoteSamples.find((s) => s.id === sample.id) || remoteSamples[0];
          return matched;
        } catch {
          setBackendOnline(false);
          setApiNotice('حالت آفلاین (داده نمونه محلی)');
          return sample;
        }
      }
    );
  };

  const handleUploadFile = (file) => {
    runProcessingPipeline(
      `فایل: ${file.name}`,
      'در حال ارسال به /api/analyze برای تحلیل OCR/CSV و کنترل مالیاتی...',
      async () => {
        try {
          const analyzed = await analyzeFileViaApi(file);
          setBackendOnline(true);
          setApiNotice('متصل به موتور تحلیل FastAPI');
          return analyzed;
        } catch {
          setBackendOnline(false);
          setApiNotice('حالت آفلاین (پردازش نمونه محلی)');
          return buildCustomInvoiceFromFile(file);
        }
      }
    );
  };

  const handleSelectResolution = (lineId, selectedValue) => {
    setIsFinalized(false);
    setAuditResult(null);
    setVoucherLines((prev) =>
      prev.map((line) => {
        if (line.id !== lineId) return line;
        if (!selectedValue) {
          const original = activeInvoice.voucherLines.find((o) => o.id === lineId);
          return original ? { ...original } : { ...line, selectedResolution: '' };
        }
        const chosen = line.resolutionOptions?.find((opt) => opt.value === selectedValue);
        if (!chosen) return line;
        setReviewerActions((actionsPrev) => [
          ...actionsPrev.filter((a) => a.lineId !== lineId),
          {
            lineId,
            action: 'resolve_exception',
            selectedResolution: selectedValue,
            accountCode: chosen.newCode,
            accountTitle: chosen.newTitle,
          },
        ]);
        return {
          ...line,
          selectedResolution: selectedValue,
          accountCode: chosen.newCode,
          accountTitle: chosen.newTitle,
        };
      })
    );
  };

  const handleApproveVoucher = async ({ goToStep3 = false, finalize = false } = {}) => {
    setIsApproving(true);
    const payload = {
      invoice_id: activeInvoice.id,
      invoice_number: activeInvoice.invoiceMeta.invoiceNumber,
      tax_id: activeInvoice.invoiceMeta.taxId,
      invoice_date: activeInvoice.invoiceMeta.date,
      seller_name: activeInvoice.invoiceMeta.seller.name,
      seller_national_id: activeInvoice.invoiceMeta.seller.nationalId,
      voucher_lines: voucherLines.map((l) => ({
        id: l.id,
        rowNo: l.rowNo,
        linkedItemId: l.linkedItemId ?? null,
        description: l.description,
        accountCode: l.accountCode,
        accountTitle: l.accountTitle,
        debit: Number(l.debit || 0),
        credit: Number(l.credit || 0),
        confidence: Number(l.confidence || 98),
        flagged: Boolean(l.flagged),
        selectedResolution: l.selectedResolution || '',
      })),
      reviewer_actions: reviewerActions,
      finalize,
    };

    try {
      const result = await approveVoucherViaApi(payload);
      setBackendOnline(true);
      setAuditResult({ ...result, offlineFallback: false });
      if (finalize) {
        setIsFinalized(true);
      }
    } catch {
      setBackendOnline(false);
      setAuditResult({
        status: finalize ? 'finalized' : 'approved',
        audit_id: `AUD-1405-LOCAL-${String(Date.now()).slice(-4)}`,
        saved_count: voucherLines.length,
        timestamp: new Date().toISOString(),
        offlineFallback: true,
      });
      if (finalize) {
        setIsFinalized(true);
      }
    } finally {
      setIsApproving(false);
      if (goToStep3) {
        setActiveStep(3);
      }
    }
  };

  const unresolvedCount = voucherLines.filter((l) => l.flagged && !l.selectedResolution).length;

  return (
    <div dir="rtl" lang="fa" className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-800">
      <Header
        activeStep={activeStep}
        onSelectStep={(step) => !isProcessing && setActiveStep(step)}
        activeInvoice={activeInvoice}
        unresolvedCount={unresolvedCount}
        isFinalized={isFinalized}
        backendOnline={backendOnline}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeStep === 1 && (
          <StepUpload
            samples={samples}
            onSelectSample={handleSelectSample}
            onUploadFile={handleUploadFile}
            isProcessing={isProcessing}
            processingStage={processingStage}
            processingLabel={processingLabel}
            processingStatusText={processingStatusText}
            activeInvoiceId={activeInvoice?.id}
            apiNotice={apiNotice}
          />
        )}

        {activeStep === 2 && (
          <StepReview
            invoice={activeInvoice}
            voucherLines={voucherLines}
            onSelectResolution={handleSelectResolution}
            onOpenRagModal={(line) => setModalLine(line)}
            onProceedToCompliance={() => handleApproveVoucher({ goToStep3: true, finalize: false })}
            onApproveVoucher={handleApproveVoucher}
            isApproving={isApproving}
            auditResult={auditResult}
            onBackToUpload={() => setActiveStep(1)}
          />
        )}

        {activeStep === 3 && (
          <StepCompliance
            invoice={activeInvoice}
            voucherLines={voucherLines}
            onBackToReview={() => setActiveStep(2)}
            onStartNew={() => {
              setIsFinalized(false);
              setAuditResult(null);
              setActiveStep(1);
            }}
            isFinalized={isFinalized}
            isApproving={isApproving}
            auditResult={auditResult}
            onFinalizeAudit={() => handleApproveVoucher({ goToStep3: false, finalize: true })}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white/80 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>صمد — دستیار هوشمند حسابداری و انطباق با سامانه مؤدیان</span>
          <span>طراحی‌شده برای ارائه در رویداد هم‌ساز ایجنتیک</span>
        </div>
      </footer>

      <RagAuditModal
        line={modalLine}
        invoice={activeInvoice}
        onClose={() => setModalLine(null)}
      />
    </div>
  );
}
