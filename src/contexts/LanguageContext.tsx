import React, { createContext, useContext, useState, useEffect } from 'react';

type Language = 'ar';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  dir: 'rtl';
}

const translations = {
  ar: {
    // Sidebar
    dashboard: 'لوحة التحكم',
    orders: 'الطلبات',
    products: 'المنتجات',
    customers: 'العملاء',
    finances: 'الأموال',
    reports: 'التقارير',
    settings: 'الإعدادات',
    logout: 'تسجيل الخروج',
    
    // Dashboard
    welcome: 'مرحباً بك،',
    todaysStats: 'إحصائيات اليوم',
    todaysOrders: 'طلبات اليوم',
    todaysRevenue: 'إيرادات اليوم',
    todaysExpenses: 'مصروفات اليوم',
    recentOrders: 'أحدث الطلبات',
    quickActions: 'إجراءات سريعة',
    addOrder: 'إضافة طلب جديد',
    addProduct: 'إضافة منتج جديد',
    addCustomer: 'إضافة عميل جديد',
    addFinance: 'تسجيل عملية مالية',
    viewReports: 'عرض التقارير',
    today: 'اليوم',
    viewAll: 'عرض الكل',
    monthlySales: 'مبيعات الشهر الحالي',
    monthlyExpenses: 'مصروفات الشهر',
    vsLastMonth: 'عن الشهر الماضي',

    // Common
    search: 'بحث...',
    save: 'حفظ',
    cancel: 'إلغاء',
    delete: 'حذف',
    edit: 'تعديل',
    view: 'عرض',
    print: 'طباعة',
    download: 'تحميل',
    deleteMessage: 'هل أنت متأكد من رغبتك في حذف هذا العنصر؟ لا يمكن التراجع عن هذا الإجراء.',
    successAdd: 'تم الإضافة بنجاح',
    successUpdate: 'تم التحديث بنجاح',
    successDelete: 'تم الحذف بنجاح',
    error: 'حدث خطأ ما',
    loading: 'جاري التحميل...',
    noData: 'لا توجد بيانات',
    actions: 'الإجراءات',
    date: 'التاريخ',
    name: 'الاسم',
    phone: 'رقم الهاتف',
    address: 'العنوان',
    notes: 'ملاحظات',
    status: 'الحالة',
    total: 'الإجمالي',
    quantity: 'الكمية',
    price: 'السعر',
    cost: 'التكلفة',
    type: 'النوع',
    description: 'البيان / الوصف',
    amount: 'المبلغ',

    // Orders
    orderNumber: 'رقم الطلب',
    customerName: 'اسم العميل',
    productsList: 'المنتجات',
    paymentMethod: 'طريقة الدفع',
    shippingCost: 'تكلفة الشحن',
    shippingOnCompany: 'الشحن على الشركة',
    orderStatus: 'حالة الطلب',
    pending: 'قيد الانتظار',
    processing: 'جاري التجهيز',
    shipped: 'تم الشحن',
    delivered: 'تم التسليم',
    cancelled: 'ملغي',
    returned: 'مرتجع',
    cashOnDelivery: 'الدفع عند الاستلام',
    vodafoneCash: 'فودافون كاش',
    instaPay: 'إنستا باي',
    orangeCash: 'أورنج كاش',
    bankTransfer: 'تحويل بنكي',
    creditCard: 'بطاقة ائتمان',
    noResults: 'لا توجد نتائج مطابقة',
    chooseCustomer: 'اختيار عميل حالي',
    addNewCustomer: '+ إضافة عميل جديد',
    selectCustomer: 'اختر العميل',
    editOrder: 'تعديل الطلب',
    customerNamePlaceholder: 'اسم العميل *',
    phonePlaceholder: 'رقم الهاتف *',
    addressPlaceholder: 'العنوان (اختياري)',
    searchProductPlaceholder: 'بحث عن منتج بالاسم أو الكود...',
    sizeOptional: 'المقاس (اختياري)',
    designDetails: 'التصميم المطلوب أو تفاصيل إضافية...',
    paymentDetailsOptional: 'تفاصيل الدفع (اختياري)',
    paymentDetailsPlaceholder: 'رقم العملية أو ملاحظات الدفع...',
    shippingOnCompanyNote: 'إذا تم التفعيل، لن تظهر تكلفة الشحن في إجمالي الفاتورة للعميل.',
    totalCustomerInvoice: 'إجمالي الفاتورة للعميل',
    clearFields: 'مسح الحقول',
    saveOrder: 'حفظ الطلب',
    saveChanges: 'حفظ التعديلات',
    confirmDelete: 'تأكيد الحذف',
    deleteOrderConfirmation: 'هل أنت متأكد من رغبتك في حذف هذا الطلب؟ لا يمكن التراجع عن هذا الإجراء.',

    // Validation & Errors
    enterCustomerNamePhone: 'يرجى إدخال اسم ورقم هاتف العميل الجديد',
    errorAddingCustomer: 'حدث خطأ أثناء إضافة العميل الجديد',
    selectCustomerProducts: 'يرجى اختيار العميل والمنتجات أولاً',
    pdfError: 'حدث خطأ أثناء إنشاء ملف PDF',

    // PDF
    orderInvoice: 'فاتورة طلب',
    orderInfo: 'بيانات الطلب',
    customerInfo: 'بيانات العميل',
    shipping: 'الشحن',
    finalTotal: 'الإجمالي النهائي',
    thankYou: 'شكراً لتعاملكم معنا!',
    brandSlogan: 'Canvasia - Quality & Style',

    // Settings
    userInfo: 'معلومات المستخدم',
    systemSettings: 'إعدادات النظام',
    settingsSubtitle: 'تخصيص المظهر، المستخدمين، وتصدير البيانات',
    accountInfo: 'بيانات الحساب',
    accountType: 'نوع الحساب',
    salesRep: 'مسؤول مبيعات',
    dataManagement: 'إدارة البيانات',
    exportProducts: 'تصدير المنتجات',
    exportProductsDesc: 'تحميل ملف JSON لجميع المنتجات',
    exportDatabase: 'تصدير قاعدة البيانات',
    comingSoonBackup: 'قريباً: نسخة احتياطية كاملة',
    productsExportSuccess: 'تم تصدير المنتجات بنجاح',
    productsExportError: 'خطأ في تصدير المنتجات',
    username: 'اسم المستخدم',
    email: 'البريد الإلكتروني',
    role: 'الصلاحية',
    admin: 'مدير النظام',
    user: 'مستخدم',
    changePassword: 'تغيير كلمة المرور',
    language: 'اللغة',
    arabic: 'العربية',
    english: 'English',
  }
};

export const LanguageContext = createContext<LanguageContextType>({
  language: 'ar',
  setLanguage: () => {},
  t: (key) => key,
  dir: 'rtl',
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('ar');

  useEffect(() => {
    // Always force Arabic
    setLanguage('ar');
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'ar';
    localStorage.setItem('canvasia_lang', 'ar');
  }, []);

  const handleSetLanguage = (lang: Language) => {
    // No-op or just set to 'ar'
    setLanguage('ar');
  };

  const t = (key: string) => {
    // @ts-ignore
    return translations['ar'][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ 
      language: 'ar', 
      setLanguage: handleSetLanguage, 
      t,
      dir: 'rtl'
    }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
