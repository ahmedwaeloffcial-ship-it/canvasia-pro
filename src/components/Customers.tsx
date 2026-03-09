import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Plus, Search, Trash2, Edit2, User, Phone, MapPin, XCircle } from 'lucide-react';
import { Customer } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<number | null>(null);
  const { t } = useLanguage();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    notes: ''
  });

  useEffect(() => {
    fetchCustomers();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && customerToDelete) {
        deleteCustomer(customerToDelete);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [customerToDelete]);

  const fetchCustomers = async () => {
    const res = await fetch('/api/customers');
    setCustomers(await res.json());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingCustomer ? `/api/customers/${editingCustomer.id}` : '/api/customers';
    const method = editingCustomer ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });

    if (res.ok) {
      setShowModal(false);
      setEditingCustomer(null);
      setFormData({ name: '', phone: '', address: '', notes: '' });
      fetchCustomers();
      alert(t('customerSavedSuccess'));
    } else {
      const data = await res.json();
      alert(data.message || t('customerError'));
    }
  };

  const deleteCustomer = async (id: number) => {
    const res = await fetch(`/api/customers/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setCustomerToDelete(null);
      alert(t('customerDeleteSuccess'));
      fetchCustomers();
    } else {
      alert(t('deleteError'));
    }
  };

  const openEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
      notes: customer.notes
    });
    setShowModal(true);
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.phone.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-96">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder={t('searchCustomerPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pr-12 pl-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-primary/20 outline-none"
          />
        </div>
        <button 
          id="add-customer-btn"
          onClick={() => {
            setEditingCustomer(null);
            setFormData({ name: '', phone: '', address: '', notes: '' });
            setShowModal(true);
          }}
          className="w-full md:w-auto flex items-center justify-center gap-2 bg-primary text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all"
        >
          <Plus size={20} />
          {t('addCustomer')}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCustomers.map((customer, i) => (
          <motion.div 
            layout
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            key={customer.id}
            className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all group"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-primary/10 text-primary rounded-2xl flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                <User size={28} />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-lg">{customer.name}</h4>
                <p className="text-sm text-slate-500 flex items-center gap-1">
                  <Phone size={14} />
                  {customer.phone}
                </p>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex items-start gap-2 text-sm text-slate-600">
                <MapPin size={16} className="mt-0.5 text-slate-400 shrink-0" />
                <span>{customer.address || t('noAddress')}</span>
              </div>
              {customer.notes && (
                <p className="text-xs text-slate-400 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {customer.notes}
                </p>
              )}
            </div>

            <div className="flex gap-2">
              <button 
                onClick={() => openEdit(customer)}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-primary hover:text-white transition-all active:scale-95"
              >
                <Edit2 size={18} />
                {t('edit')}
              </button>
              <button 
                onClick={() => setCustomerToDelete(customer.id)}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-red-50 text-red-500 rounded-xl font-bold hover:bg-red-500 hover:text-white transition-all active:scale-95"
                title={t('delete')}
              >
                <Trash2 size={18} />
                {t('delete')}
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 bg-slate-900/50 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex justify-between items-center p-6 sm:p-8 border-b border-slate-100 bg-white z-10 shrink-0">
              <h3 className="text-xl sm:text-2xl font-bold text-slate-800">
                {editingCustomer ? t('editCustomer') : t('addCustomer')}
              </h3>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                <XCircle size={24} className="text-slate-400" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-8 overflow-y-auto flex-1">
              <form id="customer-form" onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                <label className="block text-sm font-bold text-slate-700 mb-2">{t('customerName')}</label>
                <input 
                  type="text" 
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder={t('customerNamePlaceholder')}
                />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">{t('phone')}</label>
                <input 
                  type="text" 
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder={t('phonePlaceholder')}
                />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">{t('address')}</label>
                <textarea 
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 h-24"
                  placeholder={t('addressPlaceholder')}
                ></textarea>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">{t('notes')}</label>
                <input 
                  type="text" 
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder={t('notesPlaceholder')}
                />
                  </div>
                </div>
              </form>
            </div>

            {/* Footer */}
            <div className="p-6 sm:p-8 border-t border-slate-100 bg-slate-50 flex flex-wrap-reverse sm:flex-nowrap justify-end items-center gap-3 shrink-0">
              <button 
                type="button" 
                onClick={() => setFormData({ name: '', phone: '', address: '', notes: '' })} 
                className="w-full sm:w-auto px-6 py-3 text-slate-500 font-bold hover:bg-slate-200 bg-slate-100 rounded-xl transition-all"
              >
                {t('clearFields')}
              </button>
              <button 
                type="button" 
                onClick={() => setShowModal(false)} 
                className="w-full sm:w-auto px-6 py-3 text-slate-600 font-bold hover:bg-slate-200 bg-slate-100 rounded-xl transition-all"
              >
                {t('cancel')}
              </button>
              <button 
                type="submit" 
                form="customer-form"
                className="w-full sm:w-auto px-8 py-3 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all"
              >
                {editingCustomer ? t('saveChanges') : t('saveCustomer')}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {customerToDelete && (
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
            <p className="text-slate-500 mb-8">{t('deleteCustomerConfirmation')}</p>
            <div className="flex gap-3">
              <button 
                onClick={() => setCustomerToDelete(null)}
                className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all"
              >
                {t('cancel')}
              </button>
              <button 
                onClick={() => deleteCustomer(customerToDelete)}
                className="flex-1 py-3 bg-red-500 text-white font-bold rounded-2xl shadow-lg shadow-red-200 hover:bg-red-600 transition-all"
              >
                {t('delete')}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
