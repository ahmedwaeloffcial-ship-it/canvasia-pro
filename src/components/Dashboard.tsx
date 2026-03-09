import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  TrendingUp, 
  TrendingDown, 
  ShoppingCart, 
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Package,
  Users
} from 'lucide-react';
import { DashboardStats, Order } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface DashboardProps {
  onShortcut: (tabId: string) => void;
}

export default function Dashboard({ onShortcut }: DashboardProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const { t } = useLanguage();

  useEffect(() => {
    fetchStats();
    fetchRecentOrders();
  }, []);

  const fetchStats = async () => {
    const res = await fetch('/api/stats');
    const data = await res.json();
    setStats(data);
  };

  const fetchRecentOrders = async () => {
    const res = await fetch('/api/orders');
    const data = await res.json();
    setRecentOrders(data.slice(0, 5));
  };

  const getStatusLabel = (status: string) => {
    const statusMap: Record<string, string> = {
      'قيد الانتظار': 'pending',
      'جاري التجهيز': 'processing',
      'تم الشحن': 'shipped',
      'تم التسليم': 'delivered',
      'ملغي': 'cancelled',
      'مرتجع': 'returned'
    };
    const key = statusMap[status];
    return key ? t(key) : status;
  };

  if (!stats) return (
    <div className="space-y-8 animate-pulse">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-32 bg-slate-100 rounded-3xl border border-slate-200"></div>
        ))}
      </div>
      <div className="h-64 bg-slate-100 rounded-[2.5rem] border border-slate-200"></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 h-96 bg-slate-100 rounded-3xl border border-slate-200"></div>
        <div className="space-y-6">
          <div className="h-40 bg-slate-100 rounded-3xl border border-slate-200"></div>
          <div className="h-40 bg-slate-100 rounded-3xl border border-slate-200"></div>
        </div>
      </div>
    </div>
  );

  const cards = [
    { 
      title: t('todaysOrders'), 
      value: stats.today.ordersCount, 
      icon: ShoppingCart, 
      color: 'text-primary', 
      bg: 'bg-primary/5',
      border: 'border-primary/10'
    },
    { 
      title: t('todaysRevenue'), 
      value: `${stats.today.revenue} ${t('amount').includes('Amount') ? 'EGP' : 'ج.م'}`, 
      icon: TrendingUp, 
      color: 'text-emerald-600', 
      bg: 'bg-emerald-50',
      border: 'border-emerald-200'
    },
    { 
      title: t('todaysExpenses'), 
      value: `${stats.today.expenses} ${t('amount').includes('Amount') ? 'EGP' : 'ج.م'}`, 
      icon: TrendingDown, 
      color: 'text-rose-600', 
      bg: 'bg-rose-50',
      border: 'border-rose-200'
    },
    { 
      title: t('netProfit'), 
      value: `${stats.today.revenue - stats.today.expenses} ${t('amount').includes('Amount') ? 'EGP' : 'ج.م'}`, 
      icon: DollarSign, 
      color: (stats.today.revenue - stats.today.expenses) >= 0 ? 'text-primary' : 'text-rose-600', 
      bg: 'bg-primary/5',
      border: 'border-primary/10'
    },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            whileHover={{ y: -5, scale: 1.02 }}
            transition={{ delay: i * 0.1 }}
            className={`p-6 rounded-3xl bg-white border ${card.border} shadow-sm hover:shadow-xl transition-all group cursor-default`}
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-2xl ${card.bg} ${card.color} group-hover:scale-110 transition-transform`}>
                <card.icon size={24} />
              </div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{t('today')}</span>
            </div>
            <h3 className="text-slate-500 text-sm font-medium mb-1">{card.title}</h3>
            <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Quick Shortcuts */}
      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
          <ArrowUpRight size={20} className="text-primary" />
          {t('quickActions')}
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { id: 'orders', label: t('addOrder'), icon: ShoppingCart, color: 'bg-primary' },
            { id: 'products', label: t('addProduct'), icon: Package, color: 'bg-emerald-500' },
            { id: 'customers', label: t('addCustomer'), icon: Users, color: 'bg-amber-500' },
            { id: 'finances', label: t('addFinance'), icon: DollarSign, color: 'bg-rose-500' },
          ].map((item) => (
            <motion.button
              key={item.label}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onShortcut(item.id)}
              className="flex flex-col items-center gap-3 p-6 rounded-3xl bg-slate-50 hover:bg-white border border-transparent hover:border-slate-100 hover:shadow-lg transition-all"
            >
              <div className={`p-4 ${item.color} text-white rounded-2xl shadow-lg`}>
                <item.icon size={24} />
              </div>
              <span className="font-bold text-slate-700 text-sm">{item.label}</span>
            </motion.button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-slate-800">{t('recentOrders')}</h3>
            <button className="text-primary text-sm font-bold hover:underline">{t('viewAll')}</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-6 py-4 font-bold">{t('orderNumber')}</th>
                  <th className="px-6 py-4 font-bold">{t('customerName')}</th>
                  <th className="px-6 py-4 font-bold">{t('status')}</th>
                  <th className="px-6 py-4 font-bold">{t('total')}</th>
                  <th className="px-6 py-4 font-bold">{t('date')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-900">#{order.id}</td>
                    <td className="px-6 py-4 text-slate-600">{order.customer_name}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        order.status === 'تم التسليم' ? 'bg-green-100 text-green-600' :
                        order.status === 'ملغي' ? 'bg-red-100 text-red-600' :
                        'bg-blue-100 text-blue-600'
                      }`}>
                        {getStatusLabel(order.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-900">{order.total} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</td>
                    <td className="px-6 py-4 text-slate-500 text-sm">{order.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Monthly Summary */}
        <div className="space-y-6">
          <div className="bg-primary rounded-3xl p-8 text-white shadow-xl shadow-primary/20 relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="text-primary-foreground/80 text-sm font-medium mb-2">{t('monthlySales')}</h3>
              <p className="text-4xl font-bold mb-6">{stats.month.revenue} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</p>
              <div className="flex items-center gap-2 text-sm bg-white/20 w-fit px-3 py-1 rounded-full">
                <ArrowUpRight size={16} />
                <span>+12% {t('vsLastMonth')}</span>
              </div>
            </div>
            <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          </div>

          <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm">
            <h3 className="text-slate-500 text-sm font-medium mb-2">{t('monthlyExpenses')}</h3>
            <p className="text-3xl font-bold text-red-500 mb-6">{stats.month.expenses} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</p>
            <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 w-fit px-3 py-1 rounded-full">
              <ArrowDownRight size={16} />
              <span>+5% {t('vsLastMonth')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
