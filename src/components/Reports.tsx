import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { Printer } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Finance, Order } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

export default function Reports() {
  const [finances, setFinances] = useState<Finance[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const { t } = useLanguage();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [finRes, ordRes] = await Promise.all([
      fetch('/api/finances'),
      fetch('/api/orders')
    ]);
    setFinances(await finRes.json());
    setOrders(await ordRes.json());
  };

  // Prepare data for Revenue vs Expenses Bar Chart
  const dailyData = finances.reduce((acc: any, curr) => {
    const date = curr.date;
    if (!acc[date]) acc[date] = { date, revenue: 0, expenses: 0 };
    if (curr.type.includes('إيراد')) acc[date].revenue += curr.amount;
    else acc[date].expenses += curr.amount;
    return acc;
  }, {});

  const barChartData = Object.values(dailyData).sort((a: any, b: any) => a.date.localeCompare(b.date)).slice(-7);

  // Prepare data for Order Status Pie Chart
  const statusCounts = orders.reduce((acc: any, curr) => {
    acc[curr.status] = (acc[curr.status] || 0) + 1;
    return acc;
  }, {});

  const pieChartData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

  const COLORS = ['#2685BF', '#10b981', '#f59e0b', '#ef4444'];

  const handlePrintReport = async () => {
    const sales = finances.filter(f => f.type === 'إيراد مبيعات').reduce((a, b) => a + b.amount, 0);
    const costs = finances.filter(f => f.type === 'تكلفة منتج').reduce((a, b) => a + b.amount, 0);
    const expenses = finances.filter(f => f.type === 'مصروف').reduce((a, b) => a + b.amount, 0);
    const profit = finances.filter(f => f.type.includes('إيراد')).reduce((a, b) => a + b.amount, 0) - 
                   finances.filter(f => f.type.includes('مصروف') || f.type.includes('تكلفة')).reduce((a, b) => a + b.amount, 0);

    // Create a temporary container for the report
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.top = '-9999px';
    container.style.left = '0';
    container.style.width = '210mm'; // A4 width
    container.style.minHeight = '297mm'; // A4 height
    container.style.backgroundColor = '#ffffff';
    document.body.appendChild(container);

    const htmlContent = `
      <div style="font-family: 'Tajawal', sans-serif; padding: 40px; color: #0f172a; direction: ${document.documentElement.dir}; background: white;">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700;900&display=swap');
          .header { text-align: center; margin-bottom: 40px; border-bottom: 2px solid #f1f5f9; padding-bottom: 20px; }
          .logo { color: #5a23c4; font-size: 32px; font-weight: 900; margin: 0; }
          .title { color: #64748b; font-size: 18px; margin-top: 5px; }
          .date { color: #94a3b8; font-size: 14px; margin-top: 10px; }
          
          .grid { display: flex; flex-wrap: wrap; gap: 20px; margin-bottom: 40px; }
          .card { flex: 1 1 45%; background: #f8fafc; padding: 24px; border-radius: 16px; text-align: center; border: 1px solid #e2e8f0; }
          .card-title { color: #64748b; font-size: 16px; margin-bottom: 10px; }
          .card-value { font-size: 28px; font-weight: bold; color: #0f172a; }
          .card.profit { background: #eff6ff; border-color: #bfdbfe; }
          .card.profit .card-title { color: #2563eb; }
          .card.profit .card-value { color: #2563eb; }
          
          .section-title { font-size: 20px; font-weight: bold; margin-bottom: 20px; color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
          
          table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          th, td { padding: 12px 16px; text-align: ${document.documentElement.dir === 'rtl' ? 'right' : 'left'}; border-bottom: 1px solid #e2e8f0; }
          th { background: #f8fafc; color: #475569; font-weight: bold; }
          
          .footer { text-align: center; margin-top: 50px; color: #94a3b8; font-size: 14px; }
        </style>

        <div class="header">
          <h1 class="logo">Canvasia.eg</h1>
          <p class="title">${t('reportsOverview')}</p>
          <p class="date">${t('reportDate')}: ${new Date().toLocaleDateString(document.documentElement.lang === 'ar' ? 'ar-EG' : 'en-US')}</p>
        </div>

        <div class="section-title">${t('financialPerformanceSummary')}</div>
        <div class="grid">
          <div class="card">
            <div class="card-title">${t('totalSales')}</div>
            <div class="card-value">${sales} ${t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</div>
          </div>
          <div class="card">
            <div class="card-title">${t('totalCosts')}</div>
            <div class="card-value">${costs} ${t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</div>
          </div>
          <div class="card">
            <div class="card-title">${t('totalExpenses')}</div>
            <div class="card-value">${expenses} ${t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</div>
          </div>
          <div class="card profit">
            <div class="card-title">${t('netProfit')}</div>
            <div class="card-value">${profit} ${t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</div>
          </div>
        </div>

        <div class="section-title">${t('orderStatusDistribution')}</div>
        <table>
          <thead>
            <tr>
              <th>${t('status')}</th>
              <th>${t('quantity')}</th>
            </tr>
          </thead>
          <tbody>
            ${pieChartData.map(item => `
              <tr>
                <td>${t(item.name) || item.name}</td>
                <td style="font-weight: bold;">${item.value}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer">
          ${t('generatedBy')}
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
      pdf.save(`report_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('PDF generation failed', error);
      alert(t('error'));
    } finally {
      document.body.removeChild(container);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">{t('reportsAndStats')}</h2>
          <p className="text-slate-500 mt-1">{t('reportsOverview')}</p>
        </div>
        <button 
          onClick={handlePrintReport}
          className="flex items-center gap-2 px-6 py-3 bg-primary text-white font-bold rounded-2xl shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all active:scale-95"
        >
          <Printer size={20} />
          {t('printReport')}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Revenue vs Expenses Chart */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="text-xl font-bold text-slate-800 mb-8">{t('revenueVsExpenses')}</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  cursor={{ fill: '#f8fafc' }}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                <Bar name={t('revenue')} dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar name={t('expenses')} dataKey="expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Order Status Distribution */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="text-xl font-bold text-slate-800 mb-8">{t('orderStatusDistribution')}</h3>
          <div className="h-80 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Legend verticalAlign="middle" align="right" layout="vertical" iconType="circle" formatter={(value) => t(value) || value} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Summary Table */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
        <h3 className="text-xl font-bold text-slate-800 mb-6">{t('financialPerformanceSummary')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="text-center p-6 bg-slate-50 rounded-2xl">
            <p className="text-slate-500 text-sm mb-1">{t('totalSales')}</p>
            <p className="text-2xl font-bold text-slate-900">
              {finances.filter(f => f.type === 'إيراد مبيعات').reduce((a, b) => a + b.amount, 0)} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}
            </p>
          </div>
          <div className="text-center p-6 bg-slate-50 rounded-2xl">
            <p className="text-slate-500 text-sm mb-1">{t('totalCosts')}</p>
            <p className="text-2xl font-bold text-slate-900">
              {finances.filter(f => f.type === 'تكلفة منتج').reduce((a, b) => a + b.amount, 0)} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}
            </p>
          </div>
          <div className="text-center p-6 bg-slate-50 rounded-2xl">
            <p className="text-slate-500 text-sm mb-1">{t('totalExpenses')}</p>
            <p className="text-2xl font-bold text-slate-900">
              {finances.filter(f => f.type === 'مصروف').reduce((a, b) => a + b.amount, 0)} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}
            </p>
          </div>
          <div className="text-center p-6 bg-primary/10 rounded-2xl">
            <p className="text-primary text-sm mb-1">{t('netProfit')}</p>
            <p className="text-2xl font-bold text-primary">
              {finances.filter(f => f.type.includes('إيراد')).reduce((a, b) => a + b.amount, 0) - 
               finances.filter(f => f.type.includes('مصروف') || f.type.includes('تكلفة')).reduce((a, b) => a + b.amount, 0)} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
