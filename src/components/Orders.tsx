import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Search, Trash2, Printer, CheckCircle, Clock, XCircle, Edit2, Download, FileText, X, Phone, MapPin, Calendar, Package } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Customer, Product, Order } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [orderToDelete, setOrderToDelete] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState('');
  const receiptRef = useRef<HTMLDivElement>(null);
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState('customer'); // 'customer', 'products', 'payment'

  // New Customer State
  const [isAddingNewCustomer, setIsAddingNewCustomer] = useState(false);
  const [newCustomerData, setNewCustomerData] = useState({
    name: '',
    phone: '',
    address: '',
    notes: ''
  });

  // Form State
  const [formData, setFormData] = useState({
    customer_id: '',
    products: [{ code: '', quantity: 1, design: '', size: '', price: 0 }],
    status: 'قيد التجهيز',
    payment_method: 'الدفع عند الاستلام',
    payment_details: '',
    notes: '',
    shipping_cost: 0,
    shipping_on_company: false
  });

  const [productSearch, setProductSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && orderToDelete) {
        deleteOrder(orderToDelete);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [orderToDelete]);

  const fetchData = async () => {
    const [ordersRes, custRes, prodRes] = await Promise.all([
      fetch('/api/orders'),
      fetch('/api/customers'),
      fetch('/api/products')
    ]);
    setOrders(await ordersRes.json());
    setCustomers(await custRes.json());
    setProducts(await prodRes.json());
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    
    let finalCustomerId = formData.customer_id;

    if (isAddingNewCustomer) {
      if (!newCustomerData.name || !newCustomerData.phone) {
        alert(t('enterCustomerNamePhone'));
        return;
      }
      const custRes = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCustomerData)
      });

      if (!custRes.ok) {
        alert(t('errorAddingCustomer'));
        return;
      }
      const custData = await custRes.json();
      finalCustomerId = custData.id.toString();
    }

    if (!finalCustomerId || formData.products.length === 0 || formData.products.some(p => !p.code)) {
      alert(t('selectCustomerProducts'));
      return;
    }

    let total = formData.shipping_on_company ? 0 : (formData.shipping_cost || 0);
    let cost = 0;
    const orderProducts = [];

    for (const item of formData.products) {
      const product = products.find(p => p.code === item.code);
      if (product) {
        total += item.price * item.quantity;
        cost += (product.cost || 0) * item.quantity;
        orderProducts.push({
          code: product.code,
          name: product.name,
          price: item.price,
          quantity: item.quantity,
          design: item.design || '',
          size: item.size || ''
        });
      }
    }

    const date = editingOrder ? editingOrder.date : new Date().toISOString().split('T')[0];

    const url = editingOrder ? `/api/orders/${editingOrder.id}` : '/api/orders';
    const method = editingOrder ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        ...formData, 
        customer_id: parseInt(finalCustomerId), 
        products: orderProducts,
        total, 
        cost, 
        date 
      }),
    });

    if (res.ok) {
      setShowAddModal(false);
      setEditingOrder(null);
      setIsAddingNewCustomer(false);
      setNewCustomerData({ name: '', phone: '', address: '', notes: '' });
      setFormData({ customer_id: '', products: [{ code: '', quantity: 1, design: '', size: '', price: 0 }], status: 'قيد التجهيز', payment_method: 'الدفع عند الاستلام', payment_details: '', notes: '', shipping_cost: 0, shipping_on_company: false });
      fetchData();
      setToastMessage(t('successAdd'));
      setTimeout(() => setToastMessage(''), 3000);
    } else {
      const data = await res.json();
      alert(data.message || t('error'));
    }
  };

  const openEdit = (order: Order) => {
    setEditingOrder(order);
    setIsAddingNewCustomer(false);
    
    let parsedProducts = [{ code: '', quantity: 1, design: '', size: '', price: 0 }];
    try {
      if (order.products) {
        parsedProducts = JSON.parse(order.products).map((p: any) => ({
          code: p.code,
          quantity: p.quantity,
          design: p.design || '',
          size: p.size || '',
          price: p.price || 0
        }));
      }
    } catch (e) {
      console.error("Error parsing products", e);
    }

    setFormData({
      customer_id: order.customer_id.toString(),
      products: parsedProducts,
      status: order.status,
      payment_method: order.payment_method,
      payment_details: order.payment_details || '',
      notes: order.notes || '',
      shipping_cost: order.shipping_cost || 0,
      shipping_on_company: !!order.shipping_on_company
    });
    setShowAddModal(true);
  };

  const updateStatus = async (id: number, status: string) => {
    await fetch(`/api/orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    fetchData();
  };

  const deleteOrder = async (id: number) => {
    const res = await fetch(`/api/orders/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setOrderToDelete(null);
      fetchData();
      setToastMessage(t('successDelete'));
      setTimeout(() => setToastMessage(''), 3000);
    } else {
      alert(t('error'));
    }
  };

  const printOrder = async (order: Order) => {
    let parsedProducts: any[] = [];
    try {
      if (order.products) {
        parsedProducts = JSON.parse(order.products);
      }
    } catch (e) {
      console.error("Error parsing products for print", e);
    }

    // Create a temporary container for the invoice
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.top = '-9999px';
    container.style.left = '0';
    container.style.width = '210mm'; // A4 width
    container.style.minHeight = '297mm'; // A4 height
    container.style.backgroundColor = '#ffffff';
    document.body.appendChild(container);

    const isRtl = document.documentElement.dir === 'rtl';

    const htmlContent = `
      <div style="font-family: 'Tajawal', sans-serif; padding: 40px; color: #1e293b; direction: ${isRtl ? 'rtl' : 'ltr'}; background: white;">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&family=Alexandria:wght@700;900&display=swap');
          .invoice-container {
            max-width: 100%;
            margin: 0 auto;
            border: 1px solid #e2e8f0;
            padding: 40px;
            border-radius: 12px;
          }
          .header {
            text-align: center;
            margin-bottom: 40px;
            border-bottom: 2px solid #f1f5f9;
            padding-bottom: 20px;
          }
          .brand {
            font-family: 'Alexandria', sans-serif;
            font-size: 32px;
            font-weight: 900;
            color: #5a23c4;
            margin-bottom: 5px;
            letter-spacing: -1px;
          }
          .subtitle {
            color: #64748b;
            font-size: 14px;
          }
          .info-grid {
            display: flex;
            gap: 30px;
            margin-bottom: 40px;
          }
          .box {
            flex: 1;
            background: #f8fafc;
            padding: 20px;
            border-radius: 12px;
          }
          .box-title {
            color: #5a23c4;
            font-weight: 800;
            margin-bottom: 15px;
            font-size: 16px;
          }
          .row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
            font-size: 14px;
          }
          .label {
            color: #64748b;
            font-weight: 500;
          }
          .value {
            font-weight: 700;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
          }
          th {
            background: #5a23c4;
            color: white;
            padding: 12px;
            text-align: ${isRtl ? 'right' : 'left'};
            font-weight: 800;
            font-size: 14px;
          }
          th:first-child { ${isRtl ? 'border-top-right-radius: 8px;' : 'border-top-left-radius: 8px;'} }
          th:last-child { ${isRtl ? 'border-top-left-radius: 8px;' : 'border-top-right-radius: 8px;'} }
          td {
            padding: 12px;
            border-bottom: 1px solid #e2e8f0;
            font-size: 14px;
            font-weight: 600;
            text-align: ${isRtl ? 'right' : 'left'};
          }
          .total-section {
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 10px;
            margin-top: 20px;
            border-top: 2px solid #f1f5f9;
            padding-top: 20px;
          }
          .total-row {
            display: flex;
            gap: 40px;
            font-size: 16px;
          }
          .final-total {
            font-size: 24px;
            color: #5a23c4;
            font-weight: 900;
          }
          .footer {
            margin-top: 60px;
            text-align: center;
            color: #94a3b8;
            font-size: 12px;
          }
        </style>
        
        <div class="invoice-container">
          <div class="header">
            <div class="brand">CANVASIA</div>
            <div class="subtitle">${t('orderInvoice')}</div>
          </div>

          <div class="info-grid">
            <div class="box">
              <div class="box-title">${t('orderInfo')}</div>
              <div class="row">
                <span class="label">${t('orderNumber')}:</span>
                <span class="value">#${order.id}</span>
              </div>
              <div class="row">
                <span class="label">${t('date')}:</span>
                <span class="value">${new Date(order.date).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US')}</span>
              </div>
              <div class="row">
                <span class="label">${t('paymentMethod')}:</span>
                <span class="value">${order.payment_method}</span>
              </div>
            </div>
            <div class="box">
              <div class="box-title">${t('customerInfo')}</div>
              <div class="row">
                <span class="label">${t('name')}:</span>
                <span class="value">${order.customer_name}</span>
              </div>
              <div class="row">
                <span class="label">${t('phone')}:</span>
                <span class="value">${order.customer_phone}</span>
              </div>
              <div class="row">
                <span class="label">${t('address')}:</span>
                <span class="value">${order.customer_address || '-'}</span>
              </div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>${t('productCode')}</th>
                <th>${t('productName')}</th>
                <th>${t('price')}</th>
                <th>${t('quantity')}</th>
                <th>${t('total')}</th>
              </tr>
            </thead>
            <tbody>
              ${parsedProducts.map(p => `
                <tr>
                  <td>${p.code}</td>
                  <td>${p.name || '-'}</td>
                  <td>${p.price} ${t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</td>
                  <td>${p.quantity}</td>
                  <td>${p.price * p.quantity} ${t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="total-section">
            ${(!order.shipping_on_company && order.shipping_cost && order.shipping_cost > 0) ? `
              <div class="total-row">
                <span class="label">${t('shippingCost')}:</span>
                <span class="value">${order.shipping_cost} ${t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</span>
              </div>
            ` : ''}
            <div class="total-row final-total">
              <span>${t('finalTotal')}:</span>
              <span>${order.total} ${t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</span>
            </div>
          </div>

          <div class="footer">
            <p>${t('thankYou')}</p>
            <p>${t('brandSlogan')}</p>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = htmlContent;

    try {
      // Wait for fonts to load slightly
      await document.fonts.ready;
      
      const canvas = await html2canvas(container.firstElementChild as HTMLElement, {
        scale: 2, // Higher quality
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          // Remove all external stylesheets and styles from head to prevent html2canvas 
          // from parsing Tailwind's modern CSS (oklch, color-mix) which causes errors.
          // Our styles are self-contained in the div.
          Array.from(clonedDoc.getElementsByTagName('link')).forEach(link => link.remove());
          Array.from(clonedDoc.head.getElementsByTagName('style')).forEach(style => style.remove());
        }
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`invoice_${order.id}.pdf`);
    } catch (error) {
      console.error('PDF generation failed', error);
      alert(t('pdfError'));
    } finally {
      document.body.removeChild(container);
    }
  };

  const filteredOrders = orders.filter(o => {
    const matchesIdOrCustomer = o.id.toString().includes(searchTerm) || 
      o.customer_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (matchesIdOrCustomer) return true;

    try {
      if (o.products) {
        const parsedProducts = JSON.parse(o.products);
        return parsedProducts.some((p: any) => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
      }
    } catch (e) {}
    
    return false;
  });

  const paymentMethods = [
    { name: t('cashOnDelivery'), icon: '💵' },
    { name: t('vodafoneCash'), icon: '🔴' },
    { name: t('instaPay'), icon: '⚡' }
  ];

  const getPaymentIcon = (methodName: string) => {
    const method = paymentMethods.find(m => m.name === methodName);
    return method ? method.icon : '💳';
  };

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] bg-slate-800 text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-4">
          <CheckCircle size={18} className="text-green-400" />
          <span className="font-bold text-sm">{toastMessage}</span>
        </div>
      )}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-96">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder={t('search')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pr-12 pl-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-primary/20 outline-none"
          />
        </div>
        <button 
          id="add-order-btn"
          onClick={() => setShowAddModal(true)}
          className="w-full md:w-auto flex items-center justify-center gap-2 bg-primary text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all active:scale-95"
        >
          <Plus size={20} />
          {t('addOrder')}
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-slate-50 text-slate-600 text-sm font-bold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-6 text-right">{t('orderNumber')}</th>
                <th className="px-6 py-6 text-right">{t('customerName')}</th>
                <th className="px-6 py-6 text-right">{t('address')}</th>
                <th className="px-6 py-6 text-right">{t('date')}</th>
                <th className="px-6 py-6 text-right">{t('productsList')}</th>
                <th className="px-6 py-6 text-right">{t('quantity')}</th>
                <th className="px-6 py-6 text-right">{t('status')}</th>
                <th className="px-6 py-6 text-right">{t('total')}</th>
                <th className="px-6 py-6 text-right">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map((order) => {
                let parsedProducts: any[] = [];
                try {
                  if (order.products) {
                    parsedProducts = JSON.parse(order.products);
                  }
                } catch (e) {
                  console.error("Error parsing products", e);
                }

                return (
                  <tr key={order.id} className="hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0">
                    <td className="px-6 py-6 font-black text-primary text-lg">#{order.id}</td>
                    <td className="px-6 py-6">
                      <div className="flex flex-col gap-1">
                        <span className="font-bold text-slate-900 text-lg">{order.customer_name}</span>
                        <span className="text-sm text-slate-500 font-mono">{order.customer_phone}</span>
                      </div>
                    </td>
                    <td className="px-6 py-6 text-slate-600 text-sm font-medium max-w-[200px] truncate" title={order.customer_address}>
                      {order.customer_address || '-'}
                    </td>
                    <td className="px-6 py-6 text-slate-600 font-medium text-base">
                      {new Date(order.date).toLocaleDateString('ar-EG')}
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex flex-col gap-2">
                        {parsedProducts.map((p, i) => (
                          <span key={i} className="text-base font-bold text-slate-800 bg-slate-100 px-3 py-1 rounded-lg w-fit">
                            {p.code}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex flex-col gap-2">
                        {parsedProducts.map((p, i) => (
                          <span key={i} className="text-base font-black text-primary px-2 py-1">
                            x{p.quantity}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <select 
                        value={order.status}
                        onChange={(e) => updateStatus(order.id, e.target.value)}
                        className={`text-sm font-bold px-4 py-2.5 rounded-xl border-2 outline-none transition-all cursor-pointer ${
                          order.status === 'تم التسليم' ? 'bg-green-50 border-green-200 text-green-700' :
                          order.status === 'ملغي' ? 'bg-red-50 border-red-200 text-red-700' :
                          order.status === 'مرتجع' ? 'bg-orange-50 border-orange-200 text-orange-700' :
                          'bg-blue-50 border-blue-200 text-blue-700'
                        }`}
                      >
                        <option value="قيد التجهيز">{t('processing')}</option>
                        <option value="تم التسليم">{t('delivered')}</option>
                        <option value="ملغي">{t('cancelled')}</option>
                        <option value="مرتجع">{t('returned')}</option>
                      </select>
                    </td>
                    <td className="px-6 py-6">
                      <span className="font-black text-primary text-lg">{order.total} <small className="text-xs text-slate-500">ج.م</small></span>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => openEdit(order)}
                          className="p-3 text-slate-400 hover:text-primary hover:bg-slate-100 rounded-xl transition-all"
                          title="تعديل"
                        >
                          <Edit2 size={20} />
                        </button>
                        <button 
                          onClick={() => printOrder(order)}
                          className="p-3 text-slate-400 hover:text-primary hover:bg-slate-100 rounded-xl transition-all"
                          title="طباعة الفاتورة"
                        >
                          <Printer size={20} />
                        </button>
                        <button 
                          onClick={() => setOrderToDelete(order.id)}
                          className="p-3 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                          title="حذف"
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Order Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 bg-slate-900/50 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex justify-between items-center p-6 sm:p-8 border-b border-slate-100 bg-white z-10 shrink-0">
              <h3 className="text-xl sm:text-2xl font-bold text-slate-800">
                {editingOrder ? t('editOrder') : t('addOrder')}
              </h3>
              <button onClick={() => { setShowAddModal(false); setEditingOrder(null); setIsAddingNewCustomer(false); setActiveTab('customer'); }} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                <XCircle size={24} className="text-slate-400" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-8 overflow-y-auto flex-1">
              <form id="order-form" onSubmit={handleSaveOrder} className="space-y-8">
                {/* Customer Section */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-bold text-slate-700">{t('customerName')}</label>
                    <button 
                      type="button" 
                      onClick={() => setIsAddingNewCustomer(!isAddingNewCustomer)}
                      className="text-sm text-primary font-bold hover:underline"
                    >
                      {isAddingNewCustomer ? t('chooseCustomer') : t('addNewCustomer')}
                    </button>
                  </div>
                  
                  {isAddingNewCustomer ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                      <div>
                        <input 
                          type="text" 
                          required
                          placeholder={t('customerNamePlaceholder')}
                          value={newCustomerData.name}
                          onChange={(e) => setNewCustomerData({...newCustomerData, name: e.target.value})}
                          className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                      <div>
                        <input 
                          type="text" 
                          required
                          placeholder={t('phonePlaceholder')}
                          value={newCustomerData.phone}
                          onChange={(e) => setNewCustomerData({...newCustomerData, phone: e.target.value})}
                          className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 font-bold text-base"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <input 
                          type="text" 
                          placeholder={t('addressPlaceholder')}
                          value={newCustomerData.address}
                          onChange={(e) => setNewCustomerData({...newCustomerData, address: e.target.value})}
                          className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                    </div>
                  ) : (
                    <select 
                      required
                      value={formData.customer_id}
                      onChange={(e) => setFormData({...formData, customer_id: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="">{t('selectCustomer')}</option>
                      {customers.map(c => <option key={c.id} value={c.id}>{c.name} - {c.phone}</option>)}
                    </select>
                  )}
                </div>

                {/* Products Section */}
                <div className="space-y-4">
                  <label className="block text-sm font-bold text-slate-700">{t('productsList')}</label>
                  
                  {/* Search Input with Dropdown */}
                  <div className="relative">
                    <div className="relative">
                      <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input 
                        type="text"
                        placeholder={t('searchProductPlaceholder')}
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        className="w-full pr-10 pl-4 py-3 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                      />
                    </div>
                    
                    {/* Dropdown for search results */}
                    {productSearch && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-96 overflow-y-auto">
                        {products
                          .filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()) || p.code.toLowerCase().includes(productSearch.toLowerCase()))
                          .map(product => (
                            <div 
                              key={product.code}
                              onClick={() => {
                                const newProducts = [...formData.products];
                                const existingIndex = newProducts.findIndex(p => p.code === product.code && (p.size || '') === '');
                                if (existingIndex >= 0) {
                                  newProducts[existingIndex].quantity += 1;
                                } else {
                                  if (newProducts.length === 1 && newProducts[0].code === '') {
                                    newProducts[0] = { code: product.code, quantity: 1, design: '', size: '', price: product.price };
                                  } else {
                                    newProducts.push({ code: product.code, quantity: 1, design: '', size: '', price: product.price });
                                  }
                                }
                                setFormData({...formData, products: newProducts});
                                setProductSearch(''); // Clear search after selection
                              }}
                              className="p-3 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-0 flex justify-between items-center transition-colors"
                            >
                              <div>
                                <p className="font-bold text-slate-800 text-sm">{product.name}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  <p className="text-xs text-slate-400 font-mono">{product.code}</p>
                                  {product.size && <span className="text-[10px] font-medium bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{product.size}</span>}
                                </div>
                              </div>
                              <p className="text-primary font-bold text-sm bg-primary/5 px-2 py-1 rounded-lg">{product.price} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</p>
                            </div>
                          ))}
                          {products.filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()) || p.code.toLowerCase().includes(productSearch.toLowerCase())).length === 0 && (
                            <div className="p-4 text-center text-slate-500 text-sm font-medium">{t('noResults')}</div>
                          )}
                      </div>
                    )}
                  </div>

                  {/* Selected Products (Grid of Small Cards) */}
                  {formData.products.filter(p => p.code !== '').length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                      {formData.products.filter(p => p.code !== '').map((item, index) => {
                        const product = products.find(p => p.code === item.code);
                        if (!product) return null;
                        return (
                          <div key={index} className="flex flex-col gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <p className="font-bold text-slate-800 text-sm mb-1 line-clamp-1" title={product.name}>{product.name}</p>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-mono text-slate-400">{product.code}</span>
                                </div>
                              </div>
                              <button 
                                type="button"
                                onClick={() => {
                                  const newProducts = formData.products.filter((_, i) => i !== index);
                                  if (newProducts.length === 0) newProducts.push({ code: '', quantity: 1, design: '', size: '', price: 0 });
                                  setFormData({...formData, products: newProducts});
                                }}
                                className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                              >
                                <X size={16} />
                              </button>
                            </div>
                            
                            <div className="flex items-center justify-between gap-3 bg-slate-50 p-2 rounded-xl border border-slate-100">
                              <span className="text-xs font-bold text-slate-600">السعر:</span>
                              <div className="relative w-24">
                                <input 
                                  type="number" 
                                  min="0"
                                  value={item.price}
                                  onChange={(e) => {
                                    const newProducts = [...formData.products];
                                    newProducts[index].price = parseFloat(e.target.value) || 0;
                                    setFormData({...formData, products: newProducts});
                                  }}
                                  className="w-full px-2 py-1 text-sm bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-primary/20 text-center font-bold text-primary"
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-3 bg-slate-50 p-2 rounded-xl border border-slate-100">
                              <span className="text-xs font-bold text-slate-600">{t('quantity')}:</span>
                              <div className="flex items-center bg-white border border-slate-200 rounded-lg shadow-sm">
                                <button 
                                  type="button"
                                  onClick={() => {
                                    const newProducts = [...formData.products];
                                    if (newProducts[index].quantity > 1) {
                                      newProducts[index].quantity -= 1;
                                      setFormData({...formData, products: newProducts});
                                    }
                                  }}
                                  className="px-3 py-1 text-slate-600 hover:bg-slate-100 rounded-r-lg font-bold"
                                >-</button>
                                <span className="px-3 font-bold text-sm border-x border-slate-100 py-1 min-w-[2.5rem] text-center">{item.quantity}</span>
                                <button 
                                  type="button"
                                  onClick={() => {
                                    const newProducts = [...formData.products];
                                    newProducts[index].quantity += 1;
                                    setFormData({...formData, products: newProducts});
                                  }}
                                  className="px-3 py-1 text-slate-600 hover:bg-slate-100 rounded-l-lg font-bold"
                                >+</button>
                              </div>
                            </div>

                            <div className="flex flex-col gap-2">
                              <input 
                                type="text" 
                                placeholder={t('sizeOptional')}
                                value={item.size || ''}
                                onChange={(e) => {
                                  const newProducts = [...formData.products];
                                  newProducts[index].size = e.target.value;
                                  setFormData({...formData, products: newProducts});
                                }}
                                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-colors"
                              />
                              <input 
                                type="text" 
                                placeholder={t('designDetails')}
                                value={item.design || ''}
                                onChange={(e) => {
                                  const newProducts = [...formData.products];
                                  newProducts[index].design = e.target.value;
                                  setFormData({...formData, products: newProducts});
                                }}
                                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-colors"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Status Section */}
                {editingOrder && (
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <label className="block text-sm font-bold text-slate-700">{t('orderStatus')}</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { name: 'قيد التجهيز', label: t('processing'), color: 'blue' },
                        { name: 'ملغي', label: t('cancelled'), color: 'red' },
                        { name: 'مرتجع', label: t('returned'), color: 'orange' },
                        { name: 'تم التسليم', label: t('delivered'), color: 'green' }
                      ].map((status) => (
                        <button
                          key={status.name}
                          type="button"
                          onClick={() => setFormData({...formData, status: status.name})}
                          className={`flex items-center justify-center p-3 rounded-xl border-2 transition-all font-black text-xs ${
                            formData.status === status.name 
                              ? status.color === 'blue' ? 'border-blue-500 bg-blue-50 text-blue-600' :
                                status.color === 'red' ? 'border-red-500 bg-red-50 text-red-600' :
                                status.color === 'orange' ? 'border-orange-500 bg-orange-50 text-orange-600' :
                                'border-green-500 bg-green-50 text-green-600'
                              : 'border-slate-100 bg-slate-50 text-slate-400 hover:border-slate-200'
                          }`}
                        >
                          {status.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Payment Section */}
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <label className="block text-sm font-bold text-slate-700">{t('paymentMethod')}</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {paymentMethods.map((method) => (
                      <button
                        key={method.name}
                        type="button"
                        onClick={() => setFormData({...formData, payment_method: method.name})}
                        className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all ${
                          formData.payment_method === method.name 
                            ? 'border-primary bg-primary/5 text-primary' 
                            : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                        }`}
                      >
                        <span className="text-xl">{method.icon}</span>
                        <span className="font-bold text-xs">{method.name}</span>
                      </button>
                    ))}
                  </div>
                  
                  {formData.payment_method !== 'الدفع عند الاستلام' && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-slate-50 p-4 rounded-2xl border border-slate-200"
                    >
                      <label className="block text-xs font-bold text-slate-500 mb-2">{t('paymentDetailsOptional')}</label>
                      <input 
                        type="text" 
                        placeholder={t('paymentDetailsPlaceholder')}
                        value={formData.payment_details}
                        onChange={(e) => setFormData({...formData, payment_details: e.target.value})}
                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                      />
                    </motion.div>
                  )}
                </div>

                {/* Shipping and Total Section */}
                <div className="pt-4 border-t border-slate-100 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">{t('shippingCost')}</label>
                      <div className="relative">
                        <input 
                          type="number" 
                          min="0"
                          value={formData.shipping_cost || ''}
                          onChange={(e) => setFormData({...formData, shipping_cost: parseFloat(e.target.value) || 0})}
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20"
                          placeholder="0"
                        />
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">{t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</span>
                      </div>
                    </div>

                    <div className="flex flex-col justify-center">
                      <label className="flex items-center gap-3 cursor-pointer group">
                        <div className="relative">
                          <input 
                            type="checkbox" 
                            className="sr-only peer"
                            checked={formData.shipping_on_company}
                            onChange={(e) => setFormData({...formData, shipping_on_company: e.target.checked})}
                          />
                          <div className="w-12 h-6 bg-slate-200 rounded-full peer peer-checked:bg-primary transition-colors"></div>
                          <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-6"></div>
                        </div>
                        <span className="text-sm font-bold text-slate-700 group-hover:text-primary transition-colors">{t('shippingOnCompany')}</span>
                      </label>
                      <p className="text-[10px] text-slate-400 mt-1 mr-15">{t('shippingOnCompanyNote')}</p>
                    </div>
                  </div>
                  
                  <div className="bg-primary/5 p-6 rounded-3xl border border-primary/10 flex flex-col justify-center items-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-12 -mt-12"></div>
                    <span className="text-sm font-bold text-primary/70 mb-1 relative z-10">{t('totalCustomerInvoice')}</span>
                    <span className="text-3xl font-black text-primary relative z-10">
                      {formData.products.reduce((sum, item) => {
                        return sum + ((item.price || 0) * item.quantity);
                      }, 0) + (formData.shipping_on_company ? 0 : (formData.shipping_cost || 0))} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}
                    </span>
                  </div>
                </div>

              </form>
            </div>

            {/* Footer */}
            <div className="p-6 sm:p-8 border-t border-slate-100 bg-slate-50 flex flex-wrap-reverse sm:flex-nowrap justify-end items-center gap-3 shrink-0">
              <button 
                type="button" 
                onClick={() => {
                  setFormData({
                    customer_id: '',
                    products: [{ code: '', quantity: 1, design: '', size: '' }],
                    status: 'قيد التجهيز',
                    payment_method: 'الدفع عند الاستلام',
                    payment_details: '',
                    notes: ''
                  });
                  setNewCustomerData({ name: '', phone: '', address: '', notes: '' });
                  setIsAddingNewCustomer(false);
                }} 
                className="w-full sm:w-auto px-6 py-3 text-slate-500 font-bold hover:bg-slate-200 bg-slate-100 rounded-xl transition-all"
              >
                {t('clearFields')}
              </button>
              <button 
                type="button" 
                onClick={() => { setShowAddModal(false); setEditingOrder(null); setIsAddingNewCustomer(false); setActiveTab('customer'); }} 
                className="w-full sm:w-auto px-6 py-3 text-slate-600 font-bold hover:bg-slate-200 bg-slate-100 rounded-xl transition-all"
              >
                {t('cancel')}
              </button>
              <button 
                type="submit" 
                form="order-form"
                className="w-full sm:w-auto px-8 py-3 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all"
              >
                {editingOrder ? t('saveChanges') : t('saveOrder')}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {orderToDelete && (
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
            <p className="text-slate-500 mb-8">{t('deleteOrderConfirmation')}</p>
            <div className="flex gap-3">
              <button 
                onClick={() => setOrderToDelete(null)}
                className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all"
              >
                {t('cancel')}
              </button>
              <button 
                onClick={() => deleteOrder(orderToDelete)}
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
