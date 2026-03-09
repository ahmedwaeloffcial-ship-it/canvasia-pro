import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, TrendingUp, TrendingDown, DollarSign, Calendar, Edit2, Download, Printer, X, User } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Finance } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

export default function Finances() {
  const [finances, setFinances] = useState<Finance[]>([]);
  const [financeToDelete, setFinanceToDelete] = useState<number | null>(null);
  const [editingFinance, setEditingFinance] = useState<Finance | null>(null);
  const { t } = useLanguage();

  const [formData, setFormData] = useState({
    type: 'مصروف',
    amount: 0,
    description: '',
    name: '',
    reference_details: '',
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchFinances();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && financeToDelete) {
        deleteFinance(financeToDelete);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [financeToDelete]);

  const fetchFinances = async () => {
    const res = await fetch('/api/finances');
    setFinances(await res.json());
  };

  const getPaymentTypeLabel = (type: string) => {
    switch(type) {
      case 'مصروف': return t('expense');
      case 'إيراد خارجي': return t('externalRevenue');
      case 'فودافون كاش': return t('vodafoneCash');
      case 'أورنج كاش': return t('orangeCash');
      case 'إنستا باي': return t('instaPay');
      case 'الدفع عند الاستلام': return t('cashOnDelivery');
      default: return type;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingFinance ? `/api/finances/${editingFinance.id}` : '/api/finances';
    const method = editingFinance ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });

    if (res.ok) {
      setFormData({ 
        type: 'مصروف', 
        amount: 0, 
        description: '', 
        name: '',
        reference_details: '',
        date: new Date().toISOString().split('T')[0] 
      });
      setEditingFinance(null);
      fetchFinances();
      alert(editingFinance ? t('updateRecord') : t('addRecord'));
    }
  };

  const handleEdit = (finance: Finance) => {
    setEditingFinance(finance);
    setFormData({
      type: finance.type,
      amount: finance.amount,
      description: finance.description,
      name: finance.name || '',
      reference_details: finance.reference_details || '',
      date: finance.date
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const downloadPdf = async (finance: Finance) => {
    // Create a temporary container for the receipt
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.top = '-9999px';
    container.style.left = '0';
    container.style.width = '210mm'; // A4 width
    container.style.minHeight = '297mm'; // A4 height
    container.style.backgroundColor = '#ffffff';
    document.body.appendChild(container);

    const htmlContent = `
      <div style="font-family: 'Tajawal', sans-serif; padding: 40px; color: #1e293b; direction: rtl; background: white;">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&family=Alexandria:wght@700;900&display=swap');
        </style>
        
        <div style="border: 2px solid #e2e8f0; border-radius: 12px; padding: 40px; max-width: 800px; margin: 0 auto;">
          
          <!-- Header -->
          <div style="text-align: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 20px; margin-bottom: 40px;">
            <h1 style="font-family: 'Alexandria', sans-serif; font-size: 32px; color: #5a23c4; margin: 0; font-weight: 900; letter-spacing: -1px;">CANVASIA</h1>
            <p style="font-size: 14px; color: #64748b; margin-top: 5px;">إيصال مالي / Financial Receipt</p>
          </div>

          <!-- Content -->
          <div style="display: flex; flex-direction: column; gap: 20px;">
            
            <div style="display: flex; justify-content: space-between; padding: 15px; background: #f8fafc; border-radius: 8px;">
              <span style="color: #64748b; font-weight: 500;">رقم العملية</span>
              <span style="color: #1e293b; font-weight: 700;">#${finance.id}</span>
            </div>

            <div style="display: flex; justify-content: space-between; padding: 15px; border-bottom: 1px solid #f1f5f9;">
              <span style="color: #64748b; font-weight: 500;">التاريخ</span>
              <span style="color: #1e293b; font-weight: 700;">${finance.date}</span>
            </div>

            <div style="display: flex; justify-content: space-between; padding: 15px; border-bottom: 1px solid #f1f5f9;">
              <span style="color: #64748b; font-weight: 500;">النوع</span>
              <span style="color: #5a23c4; font-weight: 700;">${finance.type}</span>
            </div>

            <div style="display: flex; justify-content: space-between; padding: 15px; border-bottom: 1px solid #f1f5f9;">
              <span style="color: #64748b; font-weight: 500;">الاسم / الجهة</span>
              <span style="color: #1e293b; font-weight: 700;">${finance.name || '---'}</span>
            </div>

            ${finance.reference_details ? `
            <div style="display: flex; justify-content: space-between; padding: 15px; border-bottom: 1px solid #f1f5f9;">
              <span style="color: #64748b; font-weight: 500;">رقم الهاتف / الحساب</span>
              <span style="color: #1e293b; font-weight: 700;">${finance.reference_details}</span>
            </div>
            ` : ''}

            <div style="margin: 30px 0; text-align: center; background: #f8fafc; padding: 30px; border-radius: 12px;">
              <div style="color: #64748b; font-size: 14px; margin-bottom: 10px;">المبلغ الإجمالي</div>
              <div style="color: #5a23c4; font-size: 36px; font-weight: 900;">${finance.amount} <span style="font-size: 18px;">ج.م</span></div>
            </div>

            <div style="padding: 20px; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px;">
              <span style="font-weight: 700; color: #1e293b; display: block; margin-bottom: 5px;">البيان:</span>
              <span style="color: #64748b;">${finance.description}</span>
            </div>

          </div>

          <!-- Footer -->
          <div style="text-align: center; margin-top: 40px; color: #94a3b8; font-size: 12px;">
            <p>شكراً لتعاملكم معنا!</p>
            <p>Canvasia - Quality & Style</p>
          </div>

        </div>
      </div>
    `;

    container.innerHTML = htmlContent;

    try {
      await document.fonts.ready;
      
      const canvas = await html2canvas(container.firstElementChild as HTMLElement, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          Array.from(clonedDoc.getElementsByTagName('link')).forEach(link => link.remove());
          Array.from(clonedDoc.head.getElementsByTagName('style')).forEach(style => style.remove());
        }
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`receipt_${finance.id}.pdf`);
    } catch (error) {
      console.error('PDF generation failed', error);
      alert('حدث خطأ أثناء إنشاء ملف PDF');
    } finally {
      document.body.removeChild(container);
    }
  };

  const handlePrintAll = () => {
    const windowUrl = 'about:blank';
    const uniqueName = new Date().getTime();
    const windowFeatures = 'left=0,top=0,width=800,height=900,toolbar=0,scrollbars=0,status=0';
    const printWindow = window.open(windowUrl, uniqueName.toString(), windowFeatures);

    if (printWindow) {
      const rows = finances.map(record => `
        <tr>
          <td>${record.date}</td>
          <td>${record.type}</td>
          <td>${record.name || '---'}</td>
          <td>${record.description}</td>
          <td style="font-weight: bold; color: ${record.type.includes('إيراد') || ['فودافون كاش', 'أورنج كاش', 'إنستا باي', 'الدفع عند الاستلام'].includes(record.type) ? '#059669' : '#e11d48'};">
            ${record.amount} ج.م
          </td>
        </tr>
      `).join('');

      printWindow.document.write(`
        <html dir="rtl">
          <head>
            <title>سجل العمليات المالية</title>
            <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700&display=swap" rel="stylesheet">
            <style>
              body { font-family: 'Tajawal', sans-serif; padding: 40px; }
              .header { text-align: center; margin-bottom: 30px; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th, td { border: 1px solid #e2e8f0; padding: 12px; text-align: right; }
              th { background-color: #f8fafc; color: #475569; }
              .totals { margin-top: 30px; display: flex; justify-content: space-around; background: #f8fafc; padding: 20px; border-radius: 12px; }
              .total-box { text-align: center; }
              .total-label { color: #64748b; font-size: 14px; margin-bottom: 5px; }
              .total-value { font-size: 24px; font-weight: bold; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1 style="color: #2563eb; margin: 0;">Canvasia.eg</h1>
              <h2>سجل العمليات المالية</h2>
              <p>تاريخ الطباعة: ${new Date().toLocaleDateString('ar-EG')}</p>
            </div>
            
            <div class="totals">
              <div class="total-box">
                <div class="total-label">إجمالي الإيرادات</div>
                <div class="total-value" style="color: #059669;">${totalRevenue} ج.م</div>
              </div>
              <div class="total-box">
                <div class="total-label">إجمالي المصروفات</div>
                <div class="total-value" style="color: #e11d48;">${totalExpenses} ج.م</div>
              </div>
              <div class="total-box">
                <div class="total-label">الرصيد الحالي</div>
                <div class="total-value" style="color: ${totalRevenue - totalExpenses >= 0 ? '#2563eb' : '#e11d48'};">${totalRevenue - totalExpenses} ج.م</div>
              </div>
            </div>

            <table>
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>النوع</th>
                  <th>الأسم</th>
                  <th>البيان</th>
                  <th>المبلغ</th>
                </tr>
              </thead>
              <tbody>
                ${rows}
              </tbody>
            </table>
            
            <script>
              window.onload = () => {
                window.print();
                window.onafterprint = () => window.close();
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const deleteFinance = async (id: number) => {
    const res = await fetch(`/api/finances/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setFinanceToDelete(null);
      alert(t('delete'));
      fetchFinances();
    } else {
      alert('Error');
    }
  };

  const paymentTypes = [
    'مصروف',
    'إيراد خارجي',
    'فودافون كاش',
    'أورنج كاش',
    'إنستا باي',
    'الدفع عند الاستلام'
  ];

  const totalRevenue = finances
    .filter(f => f.type.includes('إيراد') || ['فودافون كاش', 'أورنج كاش', 'إنستا باي', 'الدفع عند الاستلام'].includes(f.type))
    .reduce((acc, curr) => acc + curr.amount, 0);

  const totalExpenses = finances
    .filter(f => f.type.includes('مصروف') || f.type.includes('تكلفة'))
    .reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="space-y-8">
      {/* Financial Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          whileHover={{ y: -5 }}
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm"
        >
          <div className="flex items-center gap-4 mb-2">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
              <TrendingUp size={24} />
            </div>
            <h3 className="text-slate-500 font-medium">{t('totalRevenue')}</h3>
          </div>
          <p className="text-3xl font-bold text-emerald-600">{totalRevenue} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</p>
        </motion.div>
        <motion.div 
          whileHover={{ y: -5 }}
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm"
        >
          <div className="flex items-center gap-4 mb-2">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl">
              <TrendingDown size={24} />
            </div>
            <h3 className="text-slate-500 font-medium">{t('totalExpenses')}</h3>
          </div>
          <p className="text-3xl font-bold text-rose-600">{totalExpenses} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</p>
        </motion.div>
        <motion.div 
          whileHover={{ y: -5 }}
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm"
        >
          <div className="flex items-center gap-4 mb-2">
            <div className="p-3 bg-primary/10 text-primary rounded-2xl">
              <DollarSign size={24} />
            </div>
            <h3 className="text-slate-500 font-medium">{t('currentBalance')}</h3>
          </div>
          <p className={`text-3xl font-bold ${totalRevenue - totalExpenses >= 0 ? 'text-primary' : 'text-rose-600'}`}>
            {totalRevenue - totalExpenses} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}
          </p>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Add/Edit Record Form */}
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm h-fit">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-slate-800">
              {editingFinance ? t('editFinance') : t('addFinance')}
            </h3>
            {editingFinance && (
              <button 
                onClick={() => {
                  setEditingFinance(null);
                  setFormData({
                    type: 'مصروف',
                    amount: 0,
                    description: '',
                    name: '',
                    reference_details: '',
                    date: new Date().toISOString().split('T')[0]
                  });
                }}
                className="text-slate-400 hover:text-rose-500"
              >
                <X size={20} />
              </button>
            )}
          </div>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('financeType')}</label>
              <select 
                value={formData.type}
                onChange={(e) => setFormData({...formData, type: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 font-medium"
              >
                {paymentTypes.map(type => <option key={type} value={type}>{getPaymentTypeLabel(type)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('amount')}</label>
              <input 
                type="number" 
                required
                min="1"
                value={formData.amount}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setFormData({...formData, amount: isNaN(val) ? 0 : val});
                }}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 font-bold"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                <User size={16} className="text-primary" />
                {t('name')}
              </label>
              <input 
                type="text" 
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20"
                placeholder={t('namePlaceholder')}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('description')}</label>
              <input 
                type="text" 
                required
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20"
                placeholder={t('descriptionPlaceholder')}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('referenceDetails')}</label>
              <input 
                type="text" 
                value={formData.reference_details}
                onChange={(e) => setFormData({...formData, reference_details: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20"
                placeholder={t('referenceDetailsPlaceholder')}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('date')}</label>
              <input 
                type="date" 
                required
                value={formData.date}
                onChange={(e) => setFormData({...formData, date: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <button type="submit" className="w-full py-4 bg-primary text-white font-bold rounded-2xl shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all flex items-center justify-center gap-2 active:scale-95">
              {editingFinance ? <Edit2 size={20} /> : <Plus size={20} />}
              {editingFinance ? t('updateRecord') : t('addRecord')}
            </button>
          </form>
        </div>

        {/* Records Table */}
        <div className="lg:col-span-2 bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-slate-800">{t('financeRecords')}</h3>
            <button 
              onClick={handlePrintAll}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-all active:scale-95 text-sm"
            >
              <Printer size={16} />
              {t('printAll')}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-6 py-4 font-bold">{t('financeType')}</th>
                  <th className="px-6 py-4 font-bold">{t('amount')}</th>
                  <th className="px-6 py-4 font-bold">{t('name')} / {t('description')}</th>
                  <th className="px-6 py-4 font-bold">{t('date')}</th>
                  <th className="px-6 py-4 font-bold">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {finances.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        record.type.includes('إيراد') || ['فودافون كاش', 'أورنج كاش', 'إنستا باي', 'الدفع عند الاستلام'].includes(record.type) 
                          ? 'bg-emerald-100 text-emerald-600' 
                          : 'bg-rose-100 text-rose-600'
                      }`}>
                        {getPaymentTypeLabel(record.type)}
                      </span>
                    </td>
                    <td className={`px-6 py-4 font-bold ${
                      record.type.includes('إيراد') || ['فودافون كاش', 'أورنج كاش', 'إنستا باي', 'الدفع عند الاستلام'].includes(record.type)
                        ? 'text-emerald-600' 
                        : 'text-rose-600'
                    }`}>
                      {record.amount} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-slate-900 text-sm font-bold">{record.name || '---'}</div>
                      <div className="text-slate-500 text-xs mt-1">{record.description}</div>
                      {record.reference_details && (
                        <div className="text-[10px] text-slate-400 mt-1">{record.reference_details}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-sm">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} />
                        {record.date}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={() => downloadPdf(record)}
                          className="p-2 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-lg transition-all"
                          title="تحميل PDF"
                        >
                          <Download size={18} />
                        </button>
                        <button 
                          onClick={() => handleEdit(record)}
                          className="p-2 text-slate-400 hover:text-amber-500 hover:bg-amber-50 rounded-lg transition-all"
                          title="تعديل"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => setFinanceToDelete(record.id)}
                          className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                          title="حذف"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {financeToDelete && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-8 text-center"
          >
            <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <Trash2 size={40} />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">{t('confirmDelete')}</h3>
            <p className="text-slate-500 mb-8">{t('deleteFinanceConfirmation')}</p>
            <div className="flex gap-3">
              <button 
                onClick={() => setFinanceToDelete(null)}
                className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all"
              >
                {t('cancel')}
              </button>
              <button 
                onClick={() => deleteFinance(financeToDelete)}
                className="flex-1 py-3 bg-red-500 text-white font-bold rounded-2xl shadow-lg shadow-red-200 hover:bg-red-600 transition-all"
              >
                {t('confirmDelete')}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
