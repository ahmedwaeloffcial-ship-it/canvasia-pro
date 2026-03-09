import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Users, 
  Wallet, 
  BarChart3, 
  Settings, 
  LogOut,
  Menu,
  X,
  Bell
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Dashboard from './components/Dashboard';
import Orders from './components/Orders';
import Products from './components/Products';
import Customers from './components/Customers';
import Finances from './components/Finances';
import Reports from './components/Reports';
import SettingsView from './components/Settings';
import Login from './components/Login';
import { User } from './types';
import { useLanguage } from './contexts/LanguageContext';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const { t, language, setLanguage, dir } = useLanguage();

  useEffect(() => {
    const savedUser = localStorage.getItem('canvasia_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (userData: User) => {
    setUser(userData);
    localStorage.setItem('canvasia_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('canvasia_user');
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  const menuItems = [
    { id: 'dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { id: 'orders', label: t('orders'), icon: ShoppingCart },
    { id: 'products', label: t('products'), icon: Package },
    { id: 'customers', label: t('customers'), icon: Users },
    { id: 'finances', label: t('finances'), icon: Wallet },
    { id: 'reports', label: t('reports'), icon: BarChart3 },
    { id: 'settings', label: t('settings'), icon: Settings },
  ];

  const handleShortcut = (tabId: string) => {
    setActiveTab(tabId);
    setTimeout(() => {
      const btnId = tabId === 'orders' ? 'add-order-btn' : 
                    tabId === 'products' ? 'add-product-btn' : 
                    tabId === 'customers' ? 'add-customer-btn' : null;
      if (btnId) {
        const btn = document.getElementById(btnId);
        if (btn) btn.click();
      }
    }, 150);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard onShortcut={handleShortcut} />;
      case 'orders': return <Orders />;
      case 'products': return <Products />;
      case 'customers': return <Customers />;
      case 'finances': return <Finances />;
      case 'reports': return <Reports />;
      case 'settings': return <SettingsView user={user} />;
      default: return <Dashboard onShortcut={handleShortcut} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 font-tajawal relative overflow-hidden" dir={dir}>
      {/* Background Motion Graphics */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            rotate: [0, 90, 0],
            x: [0, 100, 0],
            y: [0, 50, 0]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-20 -right-20 w-96 h-96 bg-primary/5 rounded-full blur-3xl"
        />
        <motion.div 
          animate={{ 
            scale: [1, 1.3, 1],
            rotate: [0, -90, 0],
            x: [0, -50, 0],
            y: [0, 100, 0]
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute -bottom-20 -left-20 w-[500px] h-[500px] bg-accent/5 rounded-full blur-3xl"
        />
      </div>

      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 80 }}
        className={`fixed inset-y-0 ${dir === 'rtl' ? 'right-0 border-l' : 'left-0 border-r'} z-50 bg-white border-slate-200 shadow-2xl flex flex-col transition-all duration-300`}
      >
        <div className="p-6 flex items-center justify-between">
          {isSidebarOpen && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center justify-center w-full"
            >
              <h1 className="text-3xl font-alexandria font-bold tracking-tight text-primary">
                CANVASIA
              </h1>
            </motion.div>
          )}
          <motion.button 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-primary/10 text-primary rounded-lg transition-colors"
          >
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </motion.button>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          {menuItems.map((item) => (
            <motion.button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`w-full flex items-center gap-4 p-3 rounded-xl transition-all ${
                activeTab === item.id 
                  ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <item.icon size={22} />
              {isSidebarOpen && <span className="font-medium">{item.label}</span>}
            </motion.button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-2">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-4 p-3 text-red-500 hover:bg-red-50 rounded-xl transition-all"
          >
            <LogOut size={22} />
            {isSidebarOpen && <span className="font-medium">{t('logout')}</span>}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main 
        className={`flex-1 transition-all duration-300 ${isSidebarOpen ? (dir === 'rtl' ? 'mr-[280px]' : 'ml-[280px]') : (dir === 'rtl' ? 'mr-[80px]' : 'ml-[80px]')}`}
      >
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 px-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-bold text-slate-800">
              {menuItems.find(i => i.id === activeTab)?.label}
            </h2>
          </div>
          <div className="flex items-center gap-6">
            <button className="p-2 text-slate-500 hover:bg-slate-100 rounded-full relative">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className={`flex items-center gap-3 ${dir === 'rtl' ? 'pr-6 border-r' : 'pl-6 border-l'} border-slate-200`}>
              <div className="text-left">
                <p className="text-sm font-bold text-slate-900">{user.username}</p>
                <p className="text-xs text-slate-500">{user.role === 'admin' ? t('admin') : t('user')}</p>
              </div>
              <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center font-bold">
                {user.username[0]}
              </div>
            </div>
          </div>
        </header>

        <div className="p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
