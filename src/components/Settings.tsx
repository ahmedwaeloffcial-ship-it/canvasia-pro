import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Save, Download, User as UserIcon, Shield, LogOut, Package } from 'lucide-react';
import { User } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface SettingsProps {
  user: User;
}

export default function Settings({ user }: SettingsProps) {
  const [settings, setSettings] = useState<any>({});
  const [toast, setToast] = useState('');
  const { t } = useLanguage();

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => setSettings(data));
  }, []);

  const exportProducts = async () => {
    try {
      const res = await fetch('/api/products/export');
      const products = await res.json();
      const blob = new Blob([JSON.stringify(products, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `products_export_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      setToast(t('productsExportSuccess'));
    } catch (err) {
      setToast(t('productsExportError'));
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black text-slate-900">{t('systemSettings')}</h2>
          <p className="text-slate-500 mt-1">{t('settingsSubtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* User Info Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 text-primary rounded-xl">
              <UserIcon size={20} />
            </div>
            <h3 className="text-xl font-black text-slate-800">{t('accountInfo')}</h3>
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p className="text-xs font-bold text-slate-400 uppercase mb-1">{t('username')}</p>
              <p className="font-black text-slate-800">{user.username}</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p className="text-xs font-bold text-slate-400 uppercase mb-1">{t('accountType')}</p>
              <div className="flex items-center gap-2">
                <Shield size={14} className={user.role === 'admin' ? 'text-green-500' : 'text-blue-500'} />
                <p className="font-black text-slate-800">{user.role === 'admin' ? t('admin') : t('salesRep')}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Data Management Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6 md:col-span-2"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 text-primary rounded-xl">
              <Download size={20} />
            </div>
            <h3 className="text-xl font-black text-slate-800">{t('dataManagement')}</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button 
              onClick={exportProducts}
              className="flex items-center justify-center gap-3 p-6 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-3xl transition-all group"
            >
              <div className="p-3 bg-white rounded-2xl shadow-sm group-hover:scale-110 transition-transform">
                <Package className="text-primary" size={24} />
              </div>
              <div className="text-right">
                <p className="font-black text-slate-800">{t('exportProducts')}</p>
                <p className="text-xs text-slate-400">{t('exportProductsDesc')}</p>
              </div>
            </button>

            <button 
              className="flex items-center justify-center gap-3 p-6 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-3xl transition-all group opacity-50 cursor-not-allowed"
              disabled
            >
              <div className="p-3 bg-white rounded-2xl shadow-sm group-hover:scale-110 transition-transform">
                <Download className="text-primary" size={24} />
              </div>
              <div className="text-right">
                <p className="font-black text-slate-800">{t('exportDatabase')}</p>
                <p className="text-xs text-slate-400">{t('comingSoonBackup')}</p>
              </div>
            </button>
          </div>
        </motion.div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-8 py-4 rounded-2xl shadow-2xl z-[100] font-bold"
        >
          {toast}
        </motion.div>
      )}
    </div>
  );
}
