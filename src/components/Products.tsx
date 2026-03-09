import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Plus, Search, Trash2, Image as ImageIcon, Upload, Package, Edit2, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Product } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('الكل');
  const { t } = useLanguage();

  // Form State
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    size: '',
    price: 0,
    cost: 0,
    notes: '',
    image: ''
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && productToDelete) {
        deleteProduct(productToDelete);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [productToDelete]);

  const fetchProducts = async () => {
    const res = await fetch('/api/products');
    setProducts(await res.json());
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingProduct ? `/api/products/${editingProduct.code}` : '/api/products';
    const method = editingProduct ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...formData,
        price: parseFloat(formData.price.toString()),
        cost: parseFloat(formData.cost.toString())
      }),
    });

    if (res.ok) {
      setShowAddModal(false);
      setEditingProduct(null);
      setFormData({ code: '', name: '', size: '', price: 0, cost: 0, notes: '', image: '' });
      fetchProducts();
      alert(t('productSavedSuccess'));
    } else {
      const data = await res.json();
      alert(data.message || t('productError'));
    }
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      code: product.code,
      name: product.name,
      size: product.size || '',
      price: product.price,
      cost: product.cost,
      notes: product.notes || '',
      image: product.image || ''
    });
    setShowAddModal(true);
  };

  const deleteProduct = async (code: string) => {
    const res = await fetch(`/api/products/${code}`, { method: 'DELETE' });
    if (res.ok) {
      setProductToDelete(null);
      alert(t('productDeleteSuccess'));
      fetchProducts();
    } else {
      alert(t('deleteError'));
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, image: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleExcelImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[];
        
        // Skip header row
        data.slice(1).forEach(async (row) => {
          if (row[0]) {
            await fetch('/api/products', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                code: row[0].toString(),
                name: row[1]?.toString() || '',
                size: row[2]?.toString() || '',
                price: parseFloat(row[3]) || 0,
                cost: parseFloat(row[4]) || 0,
                notes: row[5]?.toString() || '',
                image: ''
              }),
            });
          }
        });
        fetchProducts();
      };
      reader.readAsBinaryString(file);
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.code.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
          <div className="relative w-full md:w-80">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder={t('searchProductPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-12 pl-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-primary/20 outline-none"
            />
          </div>
        </div>
        
        <div className="flex gap-3 w-full md:w-auto">
          <label className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-slate-100 text-slate-600 px-6 py-3 rounded-2xl font-bold cursor-pointer hover:bg-slate-200 transition-all">
            <Upload size={20} />
            {t('importExcel')}
            <input type="file" accept=".xlsx, .xls" className="hidden" import-excel-input="true" onChange={handleExcelImport} />
          </label>
          <button 
            id="add-product-btn"
            onClick={() => setShowAddModal(true)}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-primary text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all"
          >
            <Plus size={20} />
            {t('addProduct')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredProducts.map((product) => (
          <motion.div 
            layout
            key={product.code}
            className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-xl transition-all group"
          >
            <div className="h-48 bg-slate-100 relative overflow-hidden">
              {product.image ? (
                <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300">
                  <Package size={64} />
                </div>
              )}
              {product.size && (
                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-primary shadow-sm">
                  {product.size}
                </div>
              )}
            </div>
            <div className="p-6">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-bold text-slate-900 text-lg">{product.name}</h4>
                <span className="text-xs font-bold text-slate-400">#{product.code}</span>
              </div>
              <div className="flex justify-between items-center mb-6">
                <p className="text-2xl font-bold text-primary">{product.price} <span className="text-sm">{t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</span></p>
                <p className="text-xs text-slate-400">{t('cost')}: {product.cost} {t('amount').includes('Amount') ? 'EGP' : 'ج.م'}</p>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => openEdit(product)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-primary hover:text-white transition-all"
                >
                  <Edit2 size={18} />
                  {t('edit')}
                </button>
                <button 
                  onClick={() => setProductToDelete(product.code)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-red-50 text-red-500 rounded-xl font-bold hover:bg-red-100 transition-all"
                  title={t('delete')}
                >
                  <Trash2 size={18} />
                  {t('delete')}
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Add Product Modal */}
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
                {editingProduct ? t('editProduct') : t('addNewProduct')}
              </h3>
              <button onClick={() => { setShowAddModal(false); setEditingProduct(null); }} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                <X size={24} className="text-slate-400" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-8 overflow-y-auto flex-1">
              <form id="product-form" onSubmit={handleSaveProduct} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">{t('productCodeUnique')}</label>
                  <input 
                    type="text" 
                    required
                    disabled={!!editingProduct}
                    value={formData.code}
                    onChange={(e) => setFormData({...formData, code: e.target.value})}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">{t('productName')}</label>
                  <input 
                    type="text" 
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">{t('size')}</label>
                  <input 
                    type="text" 
                    value={formData.size}
                    onChange={(e) => setFormData({...formData, size: e.target.value})}
                    placeholder={t('sizePlaceholder')}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">{t('sellPrice')}</label>
                    <input 
                      type="number" 
                      required
                      value={formData.price}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setFormData({...formData, price: isNaN(val) ? 0 : val});
                      }}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">{t('cost')}</label>
                    <input 
                      type="number" 
                      required
                      value={formData.cost}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setFormData({...formData, cost: isNaN(val) ? 0 : val});
                      }}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">{t('productImage')}</label>
                <div className="flex items-center gap-4">
                  <label className="flex-1 flex items-center justify-center gap-2 border-2 border-dashed border-slate-200 rounded-2xl p-6 cursor-pointer hover:border-primary transition-all">
                    <ImageIcon className="text-slate-400" />
                    <span className="text-slate-500">{t('chooseImage')}</span>
                    <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                  </label>
                  {formData.image && (
                    <img src={formData.image} className="w-20 h-20 object-cover rounded-2xl border border-slate-200" />
                  )}
                </div>
              </div>
            </form>
          </div>

            {/* Footer */}
            <div className="p-6 sm:p-8 border-t border-slate-100 bg-slate-50 flex flex-wrap-reverse sm:flex-nowrap justify-end items-center gap-3 shrink-0">
              <button 
                type="button" 
                onClick={() => setFormData({ code: '', name: '', size: '', price: 0, cost: 0, image: '' })} 
                className="w-full sm:w-auto px-6 py-3 text-slate-500 font-bold hover:bg-slate-200 bg-slate-100 rounded-xl transition-all"
              >
                {t('clearFields')}
              </button>
              <button 
                type="button" 
                onClick={() => { setShowAddModal(false); setEditingProduct(null); }} 
                className="w-full sm:w-auto px-6 py-3 text-slate-600 font-bold hover:bg-slate-200 bg-slate-100 rounded-xl transition-all"
              >
                {t('cancel')}
              </button>
              <button 
                type="submit" 
                form="product-form"
                className="w-full sm:w-auto px-8 py-3 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all"
              >
                {editingProduct ? t('saveChanges') : t('saveProduct')}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {productToDelete && (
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
            <p className="text-slate-500 mb-8">{t('deleteProductConfirmation')}</p>
            <div className="flex gap-3">
              <button 
                onClick={() => setProductToDelete(null)}
                className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all"
              >
                {t('cancel')}
              </button>
              <button 
                onClick={() => deleteProduct(productToDelete)}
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
