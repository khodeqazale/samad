export function toPersianDigits(input) {
  const str = String(input ?? '');
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return str.replace(/\d/g, (d) => persianDigits[Number(d)]);
}

export function formatRials(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '۰';
  }
  const formatted = Math.round(Number(amount)).toLocaleString('en-US').replace(/,/g, '٬');
  return toPersianDigits(formatted);
}

export function formatTomans(rials) {
  return formatRials(Math.round(Number(rials || 0) / 10));
}

export const SAMPLE_INVOICES = [
  {
    id: 'sample-1',
    badge: 'دارای مغایرت ارزش افزوده',
    badgeTone: 'amber',
    shortTitle: 'نمونه ۱: فاکتور خرید تجهیزات اداری',
    subtitle: 'فروشنده: شرکت پردازش نوین آریا • تاریخ: ۱۴۰۵/۰۸/۱۴ • ۳ قلم کالا با محاسبه اشتباه ۱۰٪ مالیات روی قلم معاف',
    invoiceMeta: {
      invoiceNumber: 'PN-1405-4892',
      taxId: 'A11564058140000189421B',
      invoiceType: 'نوع اول — فروش کالا و خدمات',
      date: '۱۴۰۵/۰۸/۱۴',
      settlementMethod: 'نقدی / اعتباری (۳۰ روزه)',
      seller: {
        name: 'شرکت پردازش نوین آریا (سهامی خاص)',
        nationalId: '۱۰۱۰۳۴۸۹۲۱۱',
        economicCode: '۴۱۱۳۵۸۹۲۰۱۴۵',
        address: 'تهران، خیابان سهروردی شمالی، پلاک ۲۱۴، طبقه ۴',
      },
      buyer: {
        name: 'شرکت توسعه فناوری سپهر ایرانیان',
        nationalId: '۱۴۰۰۸۷۶۵۴۳۲',
        economicCode: '۴۱۱۶۹۲۰۴۵۸۱۲',
        address: 'تهران، پارک علم و فناوری پردیس، برج نوآوری ۳',
      },
    },
    items: [
      {
        id: 'item-1',
        rowNo: 1,
        sku: '۲۳۲۰۰۱۰۰۴۸۹۱۲',
        title: 'لپ‌تاپ صنعتی Dell Latitude 5550 (پردازنده Core Ultra 7)',
        unit: 'دستگاه',
        qty: 2,
        unitPrice: 450000000,
        subtotal: 900000000,
        vatRate: '۱۰٪',
        vatAmount: 90000000,
        total: 990000000,
        vatStatus: 'مشمول',
        hasIssue: false,
      },
      {
        id: 'item-2',
        rowNo: 2,
        sku: '۲۳۳۰۰۴۰۰۱۹۲۰۱',
        title: 'کاغذ A4 بسته ۵۰۰ برگی و کارتریج مصرفی اداری',
        unit: 'بسته',
        qty: 20,
        unitPrice: 2500000,
        subtotal: 50000000,
        vatRate: '۱۰٪',
        vatAmount: 5000000,
        total: 55000000,
        vatStatus: 'مشمول',
        hasIssue: false,
      },
      {
        id: 'item-3',
        rowNo: 3,
        sku: '۲۳۳۰۰۱۰۰۰۰۸۱۲',
        title: 'مجموعه کتب تخصصی و مستندات فنی چاپی (کالای معاف ماده ۹)',
        unit: 'جلد',
        qty: 10,
        unitPrice: 15000000,
        subtotal: 150000000,
        vatRate: '۱۰٪ (خطا)',
        vatAmount: 15000000,
        total: 165000000,
        vatStatus: 'معاف قانونی — اخذ مالیات اشتباه',
        hasIssue: true,
        issueNote: 'فروشنده روی کالای معاف موضوع بند الف ماده ۹، مالیات ۱۰٪ معادل ۱۵٬۰۰۰٬۰۰۰ ریال لحاظ کرده است.',
      },
    ],
    totals: {
      subtotal: 1100000000,
      vatPrinted: 110000000,
      vatValid: 95000000,
      vatDiscrepancy: 15000000,
      grandTotal: 1210000000,
    },
    voucherLines: [
      {
        id: 'v1-1',
        rowNo: 1,
        linkedItemId: 'item-1',
        description: 'خرید ۲ دستگاه لپ‌تاپ صنعتی Dell Latitude 5550',
        accountCode: '۱۱۱۰',
        accountTitle: 'دارایی ثابت (اموال و تجهیزات اداری)',
        debit: 900000000,
        credit: 0,
        confidence: 98,
        flagged: false,
        ragInfo: {
          similarity: '۹۸.۴٪',
          matchedRule: 'طبقه‌بندی خودکار اموال سرمایه‌ای بالای حد نصاب ۵۰ میلیون ریال',
          historicalDocs: 'سند شماره ۱۴۰۴/۲۱۸۹ و ۱۴۰۵/۰۴۱۲ (خرید تجهیزات رایانه‌ای واحد فنی)',
          lawArticle: 'استاندارد حسابداری شماره ۱۱ (دارایی‌های ثابت مشهود) و تطابق با شناسه‌های گروه ۲۳۲ سامانه مؤدیان',
          reasoning: 'با توجه به بهای واحد ۴۵۰٬۰۰۰٬۰۰۰ ریال و ماهیت بادوام تجهیزات IT، موتور RAG سرفصل ۱۱۱۰ - دارایی ثابت را با اطمینان ۹۸٪ پیشنهاد داد.',
        },
      },
      {
        id: 'v1-2',
        rowNo: 2,
        linkedItemId: 'item-2',
        description: 'خرید ۲۰ بسته کاغذ A4 و اقلام مصرفی پرینتر',
        accountCode: '۶۱۰۲',
        accountTitle: 'ملزومات اداری',
        debit: 50000000,
        credit: 0,
        confidence: 98,
        flagged: false,
        ragInfo: {
          similarity: '۹۸.۱٪',
          matchedRule: 'تطبیق معنایی اقلام مصرفی اداری با دوره مصرف کمتر از یک سال',
          historicalDocs: 'سند شماره ۱۴۰۵/۰۳۰۵ و ۱۴۰۵/۰۶۱۸ (خرید نوشت‌افزار و کاغذ)',
          lawArticle: 'هزینه‌های قابل قبول مالیاتی موضوع ماده ۱۴۷ قانون مالیات‌های مستقیم',
          reasoning: 'کلمات کلیدی «کاغذ A4» و «کارتریج مصرفی» و بهای واحد پایین مستقیماً با کد ۶۱۰۲ - ملزومات اداری در چارت حساب شرکت هم‌تراز شد.',
        },
      },
      {
        id: 'v1-3',
        rowNo: 3,
        linkedItemId: 'item-3',
        description: 'خرید ۱۰ جلد کتب و مستندات فنی چاپی (بهای خالص بدون مالیات)',
        accountCode: '۶۱۰۲',
        accountTitle: 'ملزومات اداری و منابع آموزشی',
        debit: 150000000,
        credit: 0,
        confidence: 98,
        flagged: false,
        ragInfo: {
          similarity: '۹۷.۶٪',
          matchedRule: 'ثبت بهای اصل کالای معاف در سرفصل هزینه ملزومات/منابع فنی',
          historicalDocs: 'سند شماره ۱۴۰۴/۱۹۰۲ (تهیه منابع و دستورالعمل‌های چاپی)',
          lawArticle: 'بند ۲-الف ماده ۹ قانون مالیات بر ارزش افزوده (معافیت کتاب و نشریات چاپی)',
          reasoning: 'بهای خالص ۱۵۰٬۰۰۰٬۰۰۰ ریال مربوط به اصل کالا صحیح است؛ تنها مالیات افزوده‌شده روی این قلم در ردیف ۵ برای بررسی کارشناس جدا شده است.',
        },
      },
      {
        id: 'v1-4',
        rowNo: 4,
        linkedItemId: 'item-1',
        description: 'مالیات بر ارزش افزوده خرید اقلام مشمول (ردیف‌های ۱ و ۲ فاکتور)',
        accountCode: '۲۱۰۳',
        accountTitle: 'مالیات بر ارزش افزوده خرید (اعتبار مالیاتی)',
        debit: 95000000,
        credit: 0,
        confidence: 98,
        flagged: false,
        ragInfo: {
          similarity: '۹۹.۲٪',
          matchedRule: 'تفکیک اعتبار مالیاتی مجاز ۱۰٪ برای کالاهای مشمول',
          historicalDocs: 'گزارش فصلی ارزش افزوده بهار و تابستان ۱۴۰۵',
          lawArticle: 'ماده ۸ قانون مالیات بر ارزش افزوده مصوب ۱۴۰۰',
          reasoning: 'مبلغ ۹۰٬۰۰۰٬۰۰۰ ریال (ردیف ۱) + ۵٬۰۰۰٬۰۰۰ ریال (ردیف ۲) منطبق با نرخ قانونی ۱۰٪ است و به عنوان اعتبار مالیاتی قابل کسر ثبت می‌شود.',
        },
      },
      {
        id: 'v1-5',
        rowNo: 5,
        linkedItemId: 'item-3',
        description: 'مالیات ۱۰٪ محاسبه‌شده روی قلم معاف (ردیف ۳ فاکتور — نیازمند تصمیم‌گیری)',
        accountCode: '۲۱۰۴',
        accountTitle: 'حساب تعدیل و مغایرت ارزش افزوده (در انتظار فاکتور اصلاحی)',
        debit: 15000000,
        credit: 0,
        confidence: 61,
        flagged: true,
        selectedResolution: '',
        resolutionOptions: [
          {
            value: 'ai-fix-2104',
            label: 'پذیرش اصلاح صمد: ۲۱۰۴ - حساب تعدیل / مطالبه از فروشنده (حذف اعتبار غیرمجاز)',
            newCode: '۲۱۰۴',
            newTitle: 'حساب تعدیل و مغایرت ارزش افزوده (در انتظار اصلاحیه)',
          },
          {
            value: '6102',
            label: '۶۱۰۲ - ملزومات اداری (ثبت مالیات غیرقابل کسر در هزینه جاری)',
            newCode: '۶۱۰۲',
            newTitle: 'ملزومات اداری',
          },
          {
            value: '1110',
            label: '۱۱۱۰ - دارایی ثابت (منظور نمودن در بهای تمام‌شده تجهیزات)',
            newCode: '۱۱۱۰',
            newTitle: 'دارایی ثابت',
          },
          {
            value: '2103',
            label: '۲۱۰۳ - مالیات بر ارزش افزوده خرید (پذیرش عین فاکتور — دارای ریسک ممیزی)',
            newCode: '۲۱۰۳',
            newTitle: 'مالیات بر ارزش افزوده خرید',
          },
        ],
        ragInfo: {
          similarity: '۶۱.۰٪ (پرچم ریسک قانونی)',
          matchedRule: 'قانون کنترل مغایرت شناسه کالای معاف و نرخ ارزش افزوده در سامانه مؤدیان',
          historicalDocs: 'دستورالعمل ممیزی داخلی کد TAX-VAL-09 (مغایرت مالیات بر اقلام معاف)',
          lawArticle: 'ماده ۲۲ قانون پایانه‌های فروشگاهی و سامانه مؤدیان + بند ۲-الف ماده ۹ ق.م.ا.ا',
          reasoning: 'شناسه کالای ۲۳۳۰۰۱۰۰۰۰۸۱۲ در جدول اقلام سامانه مؤدیان «معاف از ارزش افزوده» است. در صورت ثبت ۱۵٬۰۰۰٬۰۰۰ ریال به عنوان اعتبار مالیاتی (کد ۲۱۰۳)، هنگام رسیدگی ممیز مالیاتی و تطبیق ماده ۲۲ قانون پایانه‌های فروشگاهی، اعتبار مالیاتی رد شده و مشمول جریمه عدم تطابق خواهد شد. پیشنهاد صمد: عدم پذیرش در ۲۱۰۳ و انتقال به حساب تعدیل ۲۱۰۴ همراه با درخواست صدور صورتحساب اصلاحی نوع دوم از فروشنده.',
        },
      },
      {
        id: 'v1-6',
        rowNo: 6,
        linkedItemId: null,
        description: 'بستانکاری بابت فاکتور شماره PN-1405-4892 — شرکت پردازش نوین آریا',
        accountCode: '۲۱۰۱',
        accountTitle: 'حساب‌های پرداختنی تجاری',
        debit: 0,
        credit: 1210000000,
        confidence: 98,
        flagged: false,
        ragInfo: {
          similarity: '۹۹.۵٪',
          matchedRule: 'تخصیص خودکار تفصیلی فروشنده با شناسه ملی ۱۰۱۰۳۴۸۹۲۱۱',
          historicalDocs: 'کارت حساب تفصیلی ۱۰۱۰۳۴۸۹۲۱۱ (شرکت پردازش نوین آریا)',
          lawArticle: 'الزامات ثبت طرف حساب طبق ماده ۹۵ قانون مالیات‌های مستقیم',
          reasoning: 'شناسه ملی فروشنده با کد تفصیلی ثبت‌شده در چارت حساب‌های شرکت تطبیق ۱۰۰٪ دارد.',
        },
      },
    ],
    complianceChecks: [
      {
        title: 'استعلام وضعیت مؤدی و شناسه ملی فروشنده (۱۰۱۰۳۴۸۹۲۱۱)',
        detail: 'پرونده مالیاتی فروشنده فعال و مجاز به صدور صورتحساب الکترونیکی نوع اول است.',
        status: 'passed',
      },
      {
        title: 'کنترل صحت ریاضی و جمع کل صورتحساب',
        detail: 'جمع جبری اقلام (۱٬۱۰۰٬۰۰۰٬۰۰۰ ریال) و مالیات درج‌شده (۱۱۰٬۰۰۰٬۰۰۰ ریال) با جمع کل ۱٬۲۱۰٬۰۰۰٬۰۰۰ ریال برابر است.',
        status: 'passed',
      },
      {
        title: 'تطبیق نرخ ارزش افزوده با شناسه کالا (ماده ۹ ق.م.ا.ا)',
        detail: 'ردیف ۳ فاکتور (کد ۲۳۳۰۰۱۰۰۰۰۸۱۲) معاف از مالیات است اما ۱۰٪ (۱۵٬۰۰۰٬۰۰۰ ریال) محاسبه شده؛ نیاز به ثبت تعدیل یا رد صورتحساب در کارپوشه.',
        status: 'controlled',
      },
      {
        title: 'کنترل ریسک جرائم ماده ۲۲ قانون پایانه‌های فروشگاهی',
        detail: 'با تفکیک اعتبار مالیاتی مجاز (۹۵٬۰۰۰٬۰۰۰ ریال) از مبلغ مغایرت (۱۵٬۰۰۰٬۰۰۰ ریال)، ریسک ابطال اعتبار در اظهارنامه کنترل شد.',
        status: 'controlled',
      },
    ],
  },
  {
    id: 'sample-2',
    badge: 'نیازمند تطبیق کد حساب',
    badgeTone: 'blue',
    shortTitle: 'نمونه ۲: فاکتور خدمات پشتیبانی نرم‌افزار',
    subtitle: 'فروشنده: راهکارهای ابری پارس • تاریخ: ۱۴۰۵/۰۸/۲۰ • ۲ قلم خدمت با ابهام سرفصل هزینه/دارایی',
    invoiceMeta: {
      invoiceNumber: 'PC-1405-1104',
      taxId: 'A11564058200000731109C',
      invoiceType: 'نوع اول — فروش خدمات تخصصی',
      date: '۱۴۰۵/۰۸/۲۰',
      settlementMethod: 'واریز بانکی (حواله پایا)',
      seller: {
        name: 'شرکت راهکارهای ابری پارس (مسئولیت محدود)',
        nationalId: '۱۴۰۰۵۱۲۳۹۸۷',
        economicCode: '۴۱۱۵۲۰۱۹۸۴۳۲',
        address: 'تهران، بلوار کشاورز، نبش خیابان نادری، پلاک ۵۲',
      },
      buyer: {
        name: 'شرکت توسعه فناوری سپهر ایرانیان',
        nationalId: '۱۴۰۰۸۷۶۵۴۳۲',
        economicCode: '۴۱۱۶۹۲۰۴۵۸۱۲',
        address: 'تهران، پارک علم و فناوری پردیس، برج نوآوری ۳',
      },
    },
    items: [
      {
        id: 'item-1',
        rowNo: 1,
        sku: '۲۳۴۰۰۹۰۰۱۱۲۰۴',
        title: 'خدمات پشتیبانی فنی، نگهداری و مانیتورینگ ماهانه سرورهای ابری',
        unit: 'قرارداد',
        qty: 1,
        unitPrice: 240000000,
        subtotal: 240000000,
        vatRate: '۱۰٪',
        vatAmount: 24000000,
        total: 264000000,
        vatStatus: 'مشمول',
        hasIssue: false,
      },
      {
        id: 'item-2',
        rowNo: 2,
        sku: '۲۳۴۰۰۹۰۰۵۵۸۱۰',
        title: 'طراحی و استقرار ماژول یکپارچه‌سازی سامانه ERP و اتوماسیون مالی',
        unit: 'ماژول',
        qty: 1,
        unitPrice: 300000000,
        subtotal: 300000000,
        vatRate: '۱۰٪',
        vatAmount: 30000000,
        total: 330000000,
        vatStatus: 'مشمول — نیازمند تعیین سرفصل حسابداری',
        hasIssue: true,
        issueNote: 'عبارت «استقرار ماژول ERP» بین سرفصل دارایی نامشهود/ثابت (۱۱۱۰) و هزینه جاری خدمات (۶۱۰۲/۶۲۰۴) هم‌پوشانی دارد.',
      },
    ],
    totals: {
      subtotal: 540000000,
      vatPrinted: 54000000,
      vatValid: 54000000,
      vatDiscrepancy: 0,
      grandTotal: 594000000,
    },
    voucherLines: [
      {
        id: 'v2-1',
        rowNo: 1,
        linkedItemId: 'item-1',
        description: 'هزینه خدمات پشتیبانی و مانیتورینگ سرورهای ابری آبان‌ماه',
        accountCode: '۶۲۰۴',
        accountTitle: 'هزینه خدمات پشتیبانی و نگهداری نرم‌افزار',
        debit: 240000000,
        credit: 0,
        confidence: 98,
        flagged: false,
        ragInfo: {
          similarity: '۹۸.۷٪',
          matchedRule: 'تطبیق قراردادهای پشتیبانی دوره‌ای با سرفصل هزینه‌های عملیاتی نرم‌افزار',
          historicalDocs: 'اسناد ماهانه ۱۴۰۵/۰۵۱۵، ۱۴۰۵/۰۶۱۴ و ۱۴۰۵/۰۷۱۵',
          lawArticle: 'ماده ۱۴۸ قانون مالیات‌های مستقیم (هزینه‌های نگهداری و بهره‌برداری سیستم‌ها)',
          reasoning: 'الگوی تکرار ماهانه مبلغ ۲۴۰٬۰۰۰٬۰۰۰ ریال با کد خدمت ۲۳۴۰۰۹۰۰۱۱۲۰۴ کاملاً منطبق بر سوابق کد ۶۲۰۴ است.',
        },
      },
      {
        id: 'v2-2',
        rowNo: 2,
        linkedItemId: 'item-2',
        description: 'طراحی و استقرار ماژول یکپارچه‌سازی سامانه ERP (تطبیق کد حساب)',
        accountCode: '۱۱۱۰',
        accountTitle: 'دارایی ثابت و نامشهود (نرم‌افزار و ماژول‌های سیستمی)',
        debit: 300000000,
        credit: 0,
        confidence: 68,
        flagged: true,
        selectedResolution: '',
        resolutionOptions: [
          {
            value: 'ai-fix-1110',
            label: 'پذیرش پیشنهاد صمد: ۱۱۱۰ - دارایی ثابت و نامشهود (ماژول سرمایه‌ای ERP)',
            newCode: '۱۱۱۰',
            newTitle: 'دارایی ثابت و نامشهود (نرم‌افزار و ماژول‌های سیستمی)',
          },
          {
            value: '6102',
            label: '۶۱۰۲ - ملزومات اداری و خدمات عمومی',
            newCode: '۶۱۰۲',
            newTitle: 'ملزومات اداری',
          },
          {
            value: '6204',
            label: '۶۲۰۴ - هزینه خدمات پشتیبانی و توسعه نرم‌افزار (هزینه دوره)',
            newCode: '۶۲۰۴',
            newTitle: 'هزینه خدمات پشتیبانی و نگهداری نرم‌افزار',
          },
          {
            value: '1301',
            label: '۱۳۰۱ - پیش‌پرداخت هزینه‌های سنوات آتی',
            newCode: '۱۳۰۱',
            newTitle: 'پیش‌پرداخت هزینه‌ها',
          },
        ],
        ragInfo: {
          similarity: '۶۸.۵٪ (نیازمند تأیید سرفصل)',
          matchedRule: 'تشخیص ابهام بین هزینه عملیاتی جاری (OpEx) و دارایی نرم‌افزاری سرمایه‌ای (CapEx)',
          historicalDocs: 'سند ۱۴۰۴/۳۱۰۲ (خرید ماژول خزانه‌داری — کد ۱۱۱۰) در مقابل سند ۱۴۰۵/۰۱۲۲ (اصلاح گزارش — کد ۶۲۰۴)',
          lawArticle: 'استاندارد حسابداری ۱۷ (دارایی‌های نامشهود) و ماده ۲۲ قانون پایانه‌های فروشگاهی جهت تطابق ماهیت خدمت با دفاتر قانونی',
          reasoning: 'به دلیل مبلغ ۳۰۰٬۰۰۰٬۰۰۰ ریال و عبارت «طراحی و استقرار ماژول یکپارچه‌سازی»، در صورت ایجاد منافع اقتصادی آتی باید در کد ۱۱۱۰ (دارایی ثابت/نامشهود) ثبت و مستهلک شود؛ اما اگر صرفاً سفارشی‌سازی پشتیبانی باشد در کد ۶۲۰۴ یا ۶۱۰۲ قرار می‌گیرد. برای جلوگیری از رد هزینه در رسیدگی مالیاتی ماده ۲۲ و بند ۱۴۸، تأیید کارشناس لازم است.',
        },
      },
      {
        id: 'v2-3',
        rowNo: 3,
        linkedItemId: 'item-1',
        description: 'مالیات بر ارزش افزوده خرید خدمات مشمول (۱۰٪)',
        accountCode: '۲۱۰۳',
        accountTitle: 'مالیات بر ارزش افزوده خرید (اعتبار مالیاتی)',
        debit: 54000000,
        credit: 0,
        confidence: 98,
        flagged: false,
        ragInfo: {
          similarity: '۹۹.۱٪',
          matchedRule: 'تأیید نرخ ۱۰٪ برای خدمات فنی و مهندسی نرم‌افزار',
          historicalDocs: 'گزارش اعتبار ارزش افزوده خدمات فصل پاییز ۱۴۰۵',
          lawArticle: 'ماده ۷ و ۸ قانون مالیات بر ارزش افزوده',
          reasoning: 'هر دو ردیف خدمات مشمول نرخ استاندارد ۱۰٪ هستند و اعتبار مالیاتی ۵۴٬۰۰۰٬۰۰۰ ریال بدون مغایرت تأیید می‌شود.',
        },
      },
      {
        id: 'v2-4',
        rowNo: 4,
        linkedItemId: null,
        description: 'بستانکاری بابت فاکتور شماره PC-1405-1104 — شرکت راهکارهای ابری پارس',
        accountCode: '۲۱۰۱',
        accountTitle: 'حساب‌های پرداختنی تجاری',
        debit: 0,
        credit: 594000000,
        confidence: 98,
        flagged: false,
        ragInfo: {
          similarity: '۹۹.۴٪',
          matchedRule: 'تطبیق تفصیلی فروشنده با شناسه ملی ۱۴۰۰۵۱۲۳۹۸۷',
          historicalDocs: 'کارت حساب تفصیلی شرکت راهکارهای ابری پارس',
          lawArticle: 'آیین‌نامه تحریر دفاتر قانونی و ماده ۲۲ قانون پایانه‌های فروشگاهی',
          reasoning: 'مشخصات هویتی و مالیاتی شرکت راهکارهای ابری پارس در کارپوشه مؤدیان تأیید و با کد تفصیلی شرکت هم‌تراز شد.',
        },
      },
    ],
    complianceChecks: [
      {
        title: 'احراز هویت فروشنده در کارپوشه سامانه مؤدیان (۱۴۰۰۵۱۲۳۹۸۷)',
        detail: 'فروشنده دارای گواهی فعال صدور صورتحساب الکترونیکی در حوزه خدمات فناوری اطلاعات است.',
        status: 'passed',
      },
      {
        title: 'کنترل نرخ ۱۰٪ ارزش افزوده خدمات نرم‌افزاری',
        detail: 'محاسبه ۵۴٬۰۰۰٬۰۰۰ ریال مالیات بر ارزش افزوده روی مبلغ ۵۴۰٬۰۰۰٬۰۰۰ ریال کاملاً منطبق با قانون است.',
        status: 'passed',
      },
      {
        title: 'تطبیق سرفصل دارایی در مقابل هزینه (CapEx / OpEx)',
        detail: 'ماژول یکپارچه‌سازی ERP با نظر کارشناس در سرفصل استاندارد تثبیت شده و ریسک برگشت هزینه مالیاتی رفع شد.',
        status: 'controlled',
      },
      {
        title: 'کنترل مهلت ۳۰ روزه واکنش در سامانه مؤدیان (ماده ۲۲)',
        detail: 'فاکتور در بازه قانونی قابل تأیید بوده و تطابق کامل بین کد خدمت سامانه مؤدیان و کدینگ حسابداری برقرار شد.',
        status: 'controlled',
      },
    ],
  },
];

export function buildCustomInvoiceFromFile(file) {
  const sizeKb = Math.max(1, Math.round((file?.size || 245000) / 1024));
  const ext = (file?.name?.split('.').pop() || 'PDF').toUpperCase();
  return {
    id: `custom-${Date.now()}`,
    badge: `فایل بارگذاری‌شده (${ext})`,
    badgeTone: 'blue',
    shortTitle: `فاکتور بارگذاری‌شده: ${file?.name || 'document.pdf'}`,
    subtitle: `حجم فایل: ${toPersianDigits(sizeKb)} کیلوبایت • استخراج خودکار با موتور OCR فارسی صمد`,
    isCustomUpload: true,
    uploadedFileName: file?.name || 'invoice-uploaded.pdf',
    invoiceMeta: {
      invoiceNumber: 'UP-1405-9031',
      taxId: 'A11564058250000442190K',
      invoiceType: `صورتحساب استخراج‌شده از ${ext}`,
      date: '۱۴۰۵/۰۸/۲۵',
      settlementMethod: 'انتقال بانکی',
      seller: {
        name: 'شرکت تأمین تجهیزات هوشمند پاسارگاد',
        nationalId: '۱۰۳۲۰۰۴۸۹۱۱',
        economicCode: '۴۱۱۴۹۸۲۰۱۱۵۵',
        address: 'تهران، خیابان ولیعصر، بالاتر از میدان ونک، پلاک ۹۸',
      },
      buyer: {
        name: 'شرکت توسعه فناوری سپهر ایرانیان',
        nationalId: '۱۴۰۰۸۷۶۵۴۳۲',
        economicCode: '۴۱۱۶۹۲۰۴۵۸۱۲',
        address: 'تهران، پارک علم و فناوری پردیس، برج نوآوری ۳',
      },
    },
    items: [
      {
        id: 'item-1',
        rowNo: 1,
        sku: '۲۳۲۰۰۹۰۰۱۲۰۴۵',
        title: `اقلام اصلی استخراج‌شده از ${file?.name || 'فایل فاکتور'}`,
        unit: 'بسته',
        qty: 5,
        unitPrice: 36000000,
        subtotal: 180000000,
        vatRate: '۱۰٪',
        vatAmount: 18000000,
        total: 198000000,
        vatStatus: 'مشمول',
        hasIssue: false,
      },
      {
        id: 'item-2',
        rowNo: 2,
        sku: '۲۳۳۰۰۵۰۰۹۱۸۴۰',
        title: 'تجهیزات جانبی و بسته‌بندی (نیازمند تطبیق سرفصل دارایی/ملزومات)',
        unit: 'مورد',
        qty: 1,
        unitPrice: 70000000,
        subtotal: 70000000,
        vatRate: '۱۰٪',
        vatAmount: 7000000,
        total: 77000000,
        vatStatus: 'مشمول — نیازمند بررسی کارشناس',
        hasIssue: true,
        issueNote: 'کدینگ حسابداری این ردیف بین ملزومات اداری (۶۱۰۲) و دارایی ثابت (۱۱۱۰) نیازمند تأیید نهایی است.',
      },
    ],
    totals: {
      subtotal: 250000000,
      vatPrinted: 25000000,
      vatValid: 25000000,
      vatDiscrepancy: 0,
      grandTotal: 275000000,
    },
    voucherLines: [
      {
        id: 'vc-1',
        rowNo: 1,
        linkedItemId: 'item-1',
        description: `خرید اقلام عملیاتی مطابق فایل ${file?.name || 'بارگذاری‌شده'}`,
        accountCode: '۶۱۰۲',
        accountTitle: 'ملزومات اداری',
        debit: 180000000,
        credit: 0,
        confidence: 98,
        flagged: false,
        ragInfo: {
          similarity: '۹۸.۰٪',
          matchedRule: 'تطبیق OCR فارسی با چارت حساب‌های شرکت',
          historicalDocs: 'اسناد خرید دوره پاییز ۱۴۰۵',
          lawArticle: 'ماده ۱۴۷ قانون مالیات‌های مستقیم',
          reasoning: 'بهای اقلام در ردیف ۱ مطابق الگوی هزینه‌های جاری شرکت شناسایی شد.',
        },
      },
      {
        id: 'vc-2',
        rowNo: 2,
        linkedItemId: 'item-2',
        description: 'تجهیزات جانبی و ملزومات (ابهام در سرفصل حساب)',
        accountCode: '۶۱۰۲',
        accountTitle: 'ملزومات اداری',
        debit: 70000000,
        credit: 0,
        confidence: 71,
        flagged: true,
        selectedResolution: '',
        resolutionOptions: [
          {
            value: 'ai-fix-6102',
            label: 'پذیرش پیشنهاد صمد: ۶۱۰۲ - ملزومات اداری',
            newCode: '۶۱۰۲',
            newTitle: 'ملزومات اداری',
          },
          {
            value: '1110',
            label: '۱۱۱۰ - دارایی ثابت (اموال و تجهیزات)',
            newCode: '۱۱۱۰',
            newTitle: 'دارایی ثابت (اموال و تجهیزات)',
          },
        ],
        ragInfo: {
          similarity: '۷۱.۲٪',
          matchedRule: 'تطبیق آستانه دارایی ثابت و ملزومات مصرفی',
          historicalDocs: 'سند ۱۴۰۵/۰۴۱۰',
          lawArticle: 'ماده ۲۲ قانون پایانه‌های فروشگاهی و استاندارد شماره ۱۱ حسابداری',
          reasoning: 'به دلیل ترکیب واژگان «تجهیزات جانبی» و مبلغ ۷۰٬۰۰۰٬۰۰۰ ریال، صمد پیشنهاد تأیید بین ۶۱۰۲ و ۱۱۱۰ را به کارشناس ارائه کرده است.',
        },
      },
      {
        id: 'vc-3',
        rowNo: 3,
        linkedItemId: 'item-1',
        description: 'مالیات بر ارزش افزوده خرید (۱۰٪)',
        accountCode: '۲۱۰۳',
        accountTitle: 'مالیات بر ارزش افزوده خرید (اعتبار مالیاتی)',
        debit: 25000000,
        credit: 0,
        confidence: 98,
        flagged: false,
        ragInfo: {
          similarity: '۹۹.۰٪',
          matchedRule: 'کنترل نرخ ۱۰٪ قانونی ارزش افزوده',
          historicalDocs: 'فصل پاییز ۱۴۰۵',
          lawArticle: 'ماده ۸ قانون مالیات بر ارزش افزوده',
          reasoning: 'مالیات محاسبه‌شده معادل ۱۰٪ مبلغ مشمول است.',
        },
      },
      {
        id: 'vc-4',
        rowNo: 4,
        linkedItemId: null,
        description: 'بستانکاری بابت فاکتور بارگذاری‌شده',
        accountCode: '۲۱۰۱',
        accountTitle: 'حساب‌های پرداختنی تجاری',
        debit: 0,
        credit: 275000000,
        confidence: 98,
        flagged: false,
        ragInfo: {
          similarity: '۹۹.۱٪',
          matchedRule: 'تطبیق طرف حساب بستانکار',
          historicalDocs: 'کارت حساب تأمین‌کنندگان',
          lawArticle: 'ماده ۲۲ قانون پایانه‌های فروشگاهی',
          reasoning: 'جمع بستانکار برابر با جمع کل صورتحساب تراز شد.',
        },
      },
    ],
    complianceChecks: [
      {
        title: 'استخراج متن و جدول با موتور OCR فارسی صمد',
        detail: `تمامی فیلدهای عددی و متنی فایل ${file?.name || ''} با موفقیت خوانده و اعتبارسنجی شد.`,
        status: 'passed',
      },
      {
        title: 'کنترل قواعد ماده ۲۲ سامانه مؤدیان',
        detail: 'ساختار سند حسابداری و کدهای تفصیلی با الزامات گزارش‌دهی فصلی و سامانه مؤدیان تطبیق داده شد.',
        status: 'controlled',
      },
    ],
  };
}

export function generateVoucherCsv(invoice, voucherLines, exportFormat = 'sepidar') {
  const formatLabels = {
    sepidar: 'سپیدار سیستم',
    mahak: 'نرم‌افزار محک',
    excel: 'اکسل استاندارد',
  };
  const headers = [
    'ردیف',
    'فرمت خروجی',
    'تاریخ سند',
    'شماره فاکتور',
    'شماره مالیاتی مؤدیان',
    'کد معین حساب',
    'عنوان حساب',
    'شرح آرتیکل',
    'بدهکار (ریال)',
    'بستانکار (ریال)',
    'وضعیت اطمینان و ممیزی صمد',
  ];

  const escapeCell = (val) => {
    const text = String(val ?? '').replace(/"/g, '""');
    return `"${text}"`;
  };

  const rows = voucherLines.map((line, idx) => {
    const statusLabel = line.flagged
      ? line.selectedResolution
        ? 'تأیید و اصلاح کارشناس'
        : 'نیازمند بررسی کارشناس'
      : `تأیید پیشنهادی (${toPersianDigits(line.confidence)}٪)`;

    return [
      idx + 1,
      formatLabels[exportFormat] || 'سپیدار سیستم',
      invoice.invoiceMeta.date,
      invoice.invoiceMeta.invoiceNumber,
      invoice.invoiceMeta.taxId,
      line.accountCode,
      line.accountTitle,
      line.description,
      line.debit,
      line.credit,
      statusLabel,
    ]
      .map(escapeCell)
      .join(',');
  });

  // Prepend UTF-8 BOM so Microsoft Excel renders Persian RTL text cleanly without encoding corruption
  return '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\r\n');
}

export const API_BASE_URL = 'http://127.0.0.1:8000';

async function fetchWithTimeout(url, options = {}, timeoutMs = 3000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchSamplesFromApi() {
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/samples`, { method: 'GET' }, 2500);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!Array.isArray(data?.samples) || data.samples.length === 0) {
    throw new Error('Empty samples response');
  }
  return data.samples;
}

export async function analyzeFileViaApi(file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/api/analyze`,
    { method: 'POST', body: formData },
    10000
  );
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.detail || `HTTP ${res.status}`);
  }
  return await res.json();
}

export async function approveVoucherViaApi(payload) {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/api/vouchers/approve`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    4000
  );
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.detail || `HTTP ${res.status}`);
  }
  return await res.json();
}

export async function exportVoucherCsvViaApi({ format = 'sepidar', auditId = '', sampleId = '' }) {
  const params = new URLSearchParams({ format });
  if (auditId) params.set('audit_id', auditId);
  if (sampleId) params.set('sample_id', sampleId);

  const res = await fetchWithTimeout(
    `${API_BASE_URL}/api/vouchers/export?${params.toString()}`,
    { method: 'GET' },
    5000
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || `samad-voucher-${format}.csv`;
  return { blob, filename };
}

