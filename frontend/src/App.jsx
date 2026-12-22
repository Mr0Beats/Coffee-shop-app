import { useState, useEffect } from 'react';
import { 
  Coffee, ShoppingBag, Settings, User, Phone, 
  Clock, X, Trash2, CheckCircle, LogIn, LayoutDashboard, AlertCircle,
  Sun, Moon, PlusCircle, ListOrdered, LogOut, CreditCard, MapPin, Calendar
} from 'lucide-react';

function App() {

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [currentView, setCurrentView] = useState('menu'); 
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [orderType, setOrderType] = useState('З собою');
  const [paymentMethod, setPaymentMethod] = useState('Картка (Apple/Google Pay)');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [adminToken, setAdminToken] = useState('');
  const [userRole, setUserRole] = useState(''); 
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminTab, setAdminTab] = useState('orders'); 

  const [newProduct, setNewProduct] = useState({ name: '', description: '', price: '', imageUrl: '', category: 'Кава' });
  const [imageBase64, setImageBase64] = useState(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);

  const [myOrdersIds, setMyOrdersIds] = useState(() => JSON.parse(localStorage.getItem('myOrders') || '[]'));
  const [myOrdersData, setMyOrdersData] = useState([]);
  const [isMyOrdersOpen, setIsMyOrdersOpen] = useState(false);

  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) return true;
    return false;
  });

  useEffect(() => {
    if (isDarkMode) { document.documentElement.classList.add('dark'); localStorage.theme = 'dark'; } 
    else { document.documentElement.classList.remove('dark'); localStorage.theme = 'light'; }
  }, [isDarkMode]);

  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
  };

  const fetchProducts = () => {
    setIsLoading(true);
    fetch('/api/products')
      .then(res => res.json())
      .then(data => { setProducts(data); setIsLoading(false); })
      .catch(err => { console.error(err); setIsLoading(false); showToast('Помилка завантаження меню', 'error'); });
  };

  useEffect(() => {
    if (currentView === 'menu') fetchProducts();
  }, [currentView]);

  useEffect(() => {
    if (currentView === 'admin' && isAdminLoggedIn && adminTab === 'orders') {
      setIsLoading(true);
      fetch('/api/orders', { headers: { 'Authorization': `Bearer ${adminToken}` } })
        .then(res => { if (!res.ok) throw new Error(); return res.json(); })
        .then(data => { setOrders(data); setIsLoading(false); })
        .catch(() => { setIsAdminLoggedIn(false); setIsLoading(false); showToast('Сесія закінчилась', 'error'); });
    }
  }, [currentView, isAdminLoggedIn, adminTab, adminToken]);

  const fetchMyOrders = async () => {
    if (myOrdersIds.length === 0) { setMyOrdersData([]); return; }
    
    try {
      const promises = myOrdersIds.map(id => 
        fetch(`/api/orders/${id}`).then(res => {
          if (!res.ok) return { _errorId: id }; 
          return res.json();
        })
      );
      
      const results = await Promise.all(promises);
      const validOrders = results.filter(o => !o._errorId);
      const missingIds = results.filter(o => o._errorId).map(o => o._errorId);

      const activeClientOrders = validOrders.filter(o => o.status !== 'Виконано');
      setMyOrdersData(activeClientOrders.reverse());

      if (missingIds.length > 0) {
        setMyOrdersIds(prevIds => {
          const updatedIds = prevIds.filter(id => !missingIds.includes(id));
          localStorage.setItem('myOrders', JSON.stringify(updatedIds));
          return updatedIds;
        });
      }
    } catch (error) { 
    }
  };

  useEffect(() => {
    if (isMyOrdersOpen) fetchMyOrders();
  }, [isMyOrdersOpen]);

  const addToCart = (product) => {
    const existing = cart.find(item => item.productName === product.name);
    if (existing) {
      setCart(cart.map(item => item.productName === product.name ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { productName: product.name, price: product.price, quantity: 1 }]);
    }
    showToast(`"${product.name}" додано!`, 'success');
  };
  
  const removeFromCart = (name) => setCart(cart.filter(item => item.productName !== name));
  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const submitOrder = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName, phone, pickupTime, orderType, paymentMethod, items: cart })
      });
      if (response.ok) {
        const data = await response.json();
        const updatedOrders = [...myOrdersIds, data.order._id];
        setMyOrdersIds(updatedOrders);
        localStorage.setItem('myOrders', JSON.stringify(updatedOrders));

        showToast('Замовлення прийнято!', 'success');
        setCart([]); setIsCartOpen(false); setCustomerName(''); setPhone(''); setPickupTime(''); setOrderType('З собою');
        setIsMyOrdersOpen(true);
      } else { showToast('Помилка сервера', 'error'); }
    } catch (error) { showToast('Помилка з\'єднання', 'error'); } 
    finally { setIsSubmitting(false); }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: e.target.username.value, password: e.target.password.value })
      });
      const data = await res.json();
      if (res.ok) { 
        setAdminToken(data.token); 
        setUserRole(data.role); 
        setIsAdminLoggedIn(true); 
        setAdminTab('orders'); 
        showToast(`Вхід успішний. Роль: ${data.role}`, 'success');
      } else { showToast(data.message, 'error'); }
    } catch (error) { showToast('Помилка сервера', 'error'); }
  };

  const handleLogout = () => {
    setAdminToken('');
    setUserRole('');
    setIsAdminLoggedIn(false);
    setCurrentView('menu');
    showToast('Ви успішно вийшли з системи', 'success');
  };

  const changeOrderStatus = async (orderId, newStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        setOrders(orders.map(o => o._id === orderId ? { ...o, status: newStatus } : o));
        showToast('Статус оновлено!', 'success');
      }
    } catch (error) { showToast('Помилка оновлення', 'error'); }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast('Файл занадто великий. Максимум 5 МБ', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageBase64(reader.result);
        setNewProduct({ ...newProduct, imageUrl: '' });
        showToast('Фото успішно прикріплено', 'success');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    
    const finalImage = imageBase64 || newProduct.imageUrl;
    if (!finalImage) {
      showToast('Вкажіть URL або завантажте фото!', 'error');
      return;
    }

    setIsAddingProduct(true);
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
        body: JSON.stringify({ ...newProduct, imageUrl: finalImage })
      });
      if (res.ok) {
        showToast('Товар додано в меню!', 'success');
        setNewProduct({ name: '', description: '', price: '', imageUrl: '', category: 'Кава' });
        setImageBase64(null);
        fetchProducts(); 
      } else {
        const err = await res.json();
        showToast(`Помилка: ${err.message}`, 'error');
      }
    } catch (error) { 
      showToast('Помилка підключення', 'error'); 
    } finally {
      setIsAddingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Ви впевнені, що хочете видалити цей товар?')) return;
    try {
      const res = await fetch(`/api/products/${productId}`, { 
        method: 'DELETE', 
        headers: { 'Authorization': `Bearer ${adminToken}` } 
      });
      if (res.ok) { 
        showToast('Товар видалено', 'success'); 
        fetchProducts(); 
      } else { showToast('Помилка видалення', 'error'); }
    } catch (error) { showToast('Помилка підключення', 'error'); }
  };

  const visibleOrders = userRole === 'admin' ? orders : orders.filter(o => o.status !== 'Виконано');

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 dark:bg-stone-950 text-stone-800 dark:text-stone-200 transition-colors duration-300 relative">
      
      <div className="splash-screen fixed inset-0 z-[100] bg-amber-900 flex flex-col items-center justify-center pointer-events-none">
        <Coffee size={80} className="text-amber-400 mb-4 animate-bounce" />
        <h1 className="text-4xl font-extrabold text-white tracking-widest">BEATS COFFEE</h1>
        <p className="text-amber-200 mt-2 font-medium">Заряджаємо твою каву</p>
      </div>

      {toast.show && (
        <div className={`toast-enter fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl font-bold text-sm ${toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'}`}>
          {toast.type === 'error' ? <AlertCircle size={20} /> : <CheckCircle size={20} />}
          {toast.message}
        </div>
      )}

      <header className="bg-white/70 dark:bg-black/50 backdrop-blur-lg border-b border-stone-200/50 dark:border-white/10 sticky top-0 z-10 transition-colors duration-300 shadow-sm">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          
          <div className="flex items-center gap-2 cursor-pointer group" onClick={() => { setCurrentView('menu'); fetchProducts(); }}>
            <div className="bg-amber-700 p-2 rounded-xl text-white group-hover:bg-amber-600 transition shadow-sm"><Coffee size={24} /></div>
            <h1 className="text-xl font-bold tracking-tight text-stone-900 dark:text-white hidden sm:block">Beats Coffee</h1>
          </div>
          
          <div className="flex items-center gap-3">
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 text-stone-400 dark:text-stone-500 hover:text-amber-600 dark:hover:text-amber-400 rounded-full transition" title="Змінити тему">
              {isDarkMode ? <Sun size={24} /> : <Moon size={24} />}
            </button>

            {!isAdminLoggedIn ? (
              <button onClick={() => setCurrentView(currentView === 'menu' ? 'admin' : 'menu')} className="p-2 text-stone-400 dark:text-stone-500 hover:text-amber-700 dark:hover:text-amber-500 rounded-full transition" title="Панель адміністратора">
                <Settings size={24} />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                {currentView === 'menu' && (
                  <button onClick={() => setCurrentView('admin')} className="p-2 text-stone-400 hover:text-amber-700 transition" title="В панель керування">
                    <LayoutDashboard size={24} />
                  </button>
                )}
                <button onClick={handleLogout} className="flex items-center gap-2 p-2 px-4 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-full font-bold text-sm hover:bg-red-200 transition">
                  <LogOut size={16} /> Вийти
                </button>
              </div>
            )}

            {currentView === 'menu' && myOrdersIds.length > 0 && (
              <button onClick={() => setIsMyOrdersOpen(true)} className="hidden sm:flex bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 px-4 py-2.5 rounded-full font-semibold transition items-center gap-2">
                <Clock size={20} /> <span className="hidden lg:inline">Мої замовлення</span>
              </button>
            )}
            
            {currentView === 'menu' && (
              <button onClick={() => setIsCartOpen(true)} className="hidden sm:flex bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 text-white dark:text-stone-900 px-5 py-2.5 rounded-full font-semibold transition items-center gap-2 active:scale-95">
                <ShoppingBag size={20} /> Кошик
                {totalItems > 0 && <span className="bg-amber-500 text-white px-2 py-0.5 rounded-full text-sm font-bold ml-1">{totalItems}</span>}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 flex-grow mb-20 sm:mb-8">
        
        {currentView === 'menu' && (
          <div className="max-w-6xl mx-auto">
            <div className="mb-8">
              <h2 className="text-3xl font-extrabold text-stone-900 dark:text-white">Оберіть свій напій</h2>
              <p className="text-stone-500 dark:text-stone-400 mt-2 font-medium">Свіже обсмаження та ідеальний смак</p>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map(n => (
                  <div key={n} className="bg-white dark:bg-stone-900 rounded-2xl h-80 animate-pulse border border-stone-100 dark:border-stone-800">
                    <div className="h-48 bg-stone-200 dark:bg-stone-800 rounded-t-2xl"></div>
                    <div className="p-5 space-y-3"><div className="h-4 bg-stone-200 dark:bg-stone-800 rounded w-3/4"></div><div className="h-4 bg-stone-200 dark:bg-stone-800 rounded w-1/2"></div></div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <p className="text-center text-xl text-stone-500">Меню порожнє</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {products.map((product) => (
                  <div key={product._id} className="bg-white dark:bg-stone-900 rounded-2xl shadow-sm border border-stone-100 dark:border-stone-800 overflow-hidden flex flex-col hover:shadow-xl transition-all duration-300 group relative">
                    
                    {isAdminLoggedIn && userRole === 'admin' && (
                      <button onClick={() => handleDeleteProduct(product._id)} className="absolute top-3 left-3 z-10 bg-red-500/90 text-white p-2 rounded-full hover:bg-red-600 transition shadow-lg">
                        <Trash2 size={16} />
                      </button>
                    )}

                    <div className="h-56 overflow-hidden relative">
                      <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                      <div className="absolute top-3 right-3 bg-white/90 dark:bg-stone-900/90 backdrop-blur px-3 py-1 rounded-full text-sm font-bold text-stone-900 dark:text-white shadow-sm">
                        {product.price} ₴
                      </div>
                    </div>
                    <div className="p-5 flex flex-col flex-grow">
                      <h3 className="text-lg font-bold text-stone-900 dark:text-white mb-1">{product.name}</h3>
                      <p className="text-sm text-stone-500 dark:text-stone-400 font-medium mb-5 flex-grow line-clamp-2">{product.description}</p>
                      <button onClick={() => addToCart(product)} className="w-full bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-500 border border-amber-200 dark:border-amber-800/50 py-3 rounded-xl font-bold hover:bg-amber-700 hover:text-white dark:hover:bg-amber-700 dark:hover:text-white transition active:scale-95">
                        Додати
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {currentView === 'admin' && (
          <div className="max-w-4xl mx-auto">
            {!isAdminLoggedIn ? (
              <form onSubmit={handleAdminLogin} className="bg-white dark:bg-stone-900 p-8 rounded-3xl shadow-sm border border-stone-100 dark:border-stone-800 max-w-sm mx-auto mt-12">
                <div className="flex justify-center mb-6"><div className="bg-stone-100 dark:bg-stone-800 p-4 rounded-full"><User size={32} className="text-stone-600 dark:text-stone-300"/></div></div>
                <h3 className="text-xl font-bold mb-6 text-center text-stone-800 dark:text-white">Вхід для персоналу</h3>
                <input required name="username" type="text" placeholder="Логін" className="w-full mb-4 px-4 py-3 bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl outline-none focus:border-amber-500 dark:text-white transition" />
                <input required name="password" type="password" placeholder="Пароль" className="w-full mb-6 px-4 py-3 bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl outline-none focus:border-amber-500 dark:text-white transition" />
                <button type="submit" className="w-full bg-stone-900 dark:bg-white text-white dark:text-stone-900 py-3 rounded-xl font-bold hover:bg-stone-800 dark:hover:bg-stone-200 flex justify-center items-center gap-2 transition"><LogIn size={20}/> Увійти</button>
              </form>
            ) : (
              <div>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                  <div className="flex items-center gap-3">
                    <LayoutDashboard className="text-amber-700" size={32}/>
                    <div>
                      <h2 className="text-2xl font-extrabold text-stone-900 dark:text-white">Панель керування</h2>
                      <p className="text-sm font-bold text-amber-600 uppercase tracking-wider">Роль: {userRole === 'admin' ? 'Адміністратор' : 'Бариста'}</p>
                    </div>
                  </div>
                  
                  {userRole === 'admin' && (
                    <div className="flex w-full sm:w-auto bg-stone-200 dark:bg-stone-800 p-1 rounded-xl">
                      <button onClick={() => setAdminTab('orders')} className={`flex-1 whitespace-nowrap justify-center px-4 py-2 rounded-lg text-sm font-bold transition flex items-center gap-2 ${adminTab === 'orders' ? 'bg-white dark:bg-stone-600 text-stone-900 dark:text-white shadow-sm' : 'text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200'}`}>
                        <ListOrdered size={16}/> Замовлення
                      </button>
                      <button onClick={() => setAdminTab('add_product')} className={`flex-1 whitespace-nowrap justify-center px-4 py-2 rounded-lg text-sm font-bold transition flex items-center gap-2 ${adminTab === 'add_product' ? 'bg-white dark:bg-stone-600 text-stone-900 dark:text-white shadow-sm' : 'text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200'}`}>
                        <PlusCircle size={16}/> Додати товар
                      </button>
                    </div>
                  )}
                </div>

                {adminTab === 'orders' && (
                  <div className="space-y-4">
                    {isLoading ? <p>Завантаження...</p> : visibleOrders.length === 0 ? <p className="text-center text-stone-500">Замовлень немає.</p> : (
                      visibleOrders.map(order => (
                        <div key={order._id} className={`bg-white dark:bg-stone-900 p-6 rounded-2xl shadow-sm border ${order.status === 'Виконано' ? 'border-stone-200 dark:border-stone-800 opacity-60' : 'border-stone-100 dark:border-stone-800'} flex flex-col md:flex-row gap-6`}>
                          <div className="flex-grow">
                            <h4 className="font-bold text-xl text-stone-900 dark:text-white mb-2">{order.customerName}</h4>
                            <div className="flex flex-col gap-1 text-sm text-stone-500 dark:text-stone-400 font-medium mb-4">
                              <span className="flex items-center gap-2"><Phone size={16} className="text-amber-600"/> {order.phone}</span>
                              <span className="flex items-center gap-2">
                                <Calendar size={16} className="text-amber-600"/> 
                                {new Date(order.createdAt).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })} |  На {order.pickupTime}
                              </span>
                              <span className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold mt-1">
                                <MapPin size={16}/> {order.orderType} | <CreditCard size={16}/> {order.paymentMethod}
                              </span>
                            </div>
                            <div className="bg-stone-50 dark:bg-stone-950 p-3 rounded-xl">
                              {order.items.map((item, idx) => (
                                <div key={idx} className="flex justify-between text-sm font-medium text-stone-700 dark:text-stone-300 mb-1 last:mb-0">
                                  <span><span className="text-stone-400 dark:text-stone-600 mr-2">{item.quantity}x</span> {item.productName}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="flex flex-col justify-between items-end min-w-[140px] border-t md:border-t-0 md:border-l border-stone-100 dark:border-stone-800 pt-4 md:pt-0 md:pl-6">
                            <span className="font-extrabold text-2xl text-stone-900 dark:text-white">{order.totalPrice} ₴</span>
                            <select value={order.status} onChange={(e) => changeOrderStatus(order._id, e.target.value)} className={`mt-4 w-full px-3 py-2 rounded-lg font-bold text-sm outline-none cursor-pointer border-2 transition dark:bg-stone-950 dark:text-stone-200 ${
                                order.status === 'Виконано' ? 'bg-stone-200 text-stone-700 border-stone-300 dark:border-stone-700' :
                                order.status === 'Готово' ? 'bg-green-50 text-green-700 border-green-200 dark:border-green-800/50' : 
                                order.status === 'Готується' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:border-amber-800/50' : 
                                'bg-stone-100 text-stone-600 border-stone-200 dark:border-stone-700'
                              }`}>
                              <option value="Нове">Нове</option>
                              <option value="Готується">Готується</option>
                              <option value="Готово">Готово</option>
                              <option value="Виконано">Виконано</option>
                            </select>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {adminTab === 'add_product' && userRole === 'admin' && (
                  <form onSubmit={handleAddProduct} className="bg-white dark:bg-stone-900 p-8 rounded-3xl shadow-sm border border-stone-100 dark:border-stone-800 max-w-2xl mx-auto">
                    <h3 className="text-xl font-bold mb-6 text-stone-800 dark:text-white flex items-center gap-2"><PlusCircle className="text-amber-600"/> Нова позиція в меню</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="block text-sm font-bold text-stone-600 dark:text-stone-400 mb-1">Назва товару</label>
                        <input required type="text" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} className="w-full px-4 py-3 bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl outline-none focus:border-amber-500 dark:text-white transition" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-stone-600 dark:text-stone-400 mb-1">Ціна (₴)</label>
                        <input required type="number" min="0" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} className="w-full px-4 py-3 bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl outline-none focus:border-amber-500 dark:text-white transition" />
                      </div>
                    </div>
                    
                    <div className="mb-4 bg-stone-50 dark:bg-stone-950 p-4 rounded-xl border border-stone-200 dark:border-stone-800">
                      <label className="block text-sm font-bold text-stone-600 dark:text-stone-400 mb-2">Зображення товару</label>
                      <input type="text" disabled={!!imageBase64} value={newProduct.imageUrl} onChange={e => setNewProduct({...newProduct, imageUrl: e.target.value})} placeholder="Вставте посилання (URL)..." className="w-full px-4 py-2 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg text-sm outline-none focus:border-amber-500 transition mb-3 disabled:opacity-50" />
                      
                      <div className="flex items-center mb-3">
                        <div className="flex-grow border-t border-stone-200 dark:border-stone-700"></div>
                        <span className="px-3 text-xs text-stone-400 font-bold uppercase">АБО</span>
                        <div className="flex-grow border-t border-stone-200 dark:border-stone-700"></div>
                      </div>

                      <label className="block text-sm text-stone-500 dark:text-stone-400 mb-1">Завантажте з пристрою (до 5 МБ)</label>
                      <input type="file" accept="image/*" disabled={!!newProduct.imageUrl} onChange={handleImageUpload} className="w-full text-sm text-stone-500 dark:text-stone-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-amber-100 file:text-amber-700 hover:file:bg-amber-200 dark:file:bg-amber-900/30 dark:file:text-amber-500 transition cursor-pointer disabled:opacity-50" />
                      
                      {imageBase64 && (
                        <div className="mt-3 flex flex-col items-center">
                          <img src={imageBase64} alt="Preview" className="h-20 w-20 object-cover rounded-lg shadow-md border border-stone-200 dark:border-stone-700 mb-2" />
                          <button type="button" onClick={() => setImageBase64(null)} className="text-xs text-red-500 font-bold hover:underline">Видалити фото</button>
                        </div>
                      )}
                    </div>
                    
                    <div className="mb-6">
                      <label className="block text-sm font-bold text-stone-600 dark:text-stone-400 mb-1">Опис</label>
                      <textarea required value={newProduct.description} onChange={e => setNewProduct({...newProduct, description: e.target.value})} rows="3" className="w-full px-4 py-3 bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl resize-none outline-none focus:border-amber-500 transition"></textarea>
                    </div>
                    
                    <button disabled={isAddingProduct} type="submit" className="w-full bg-amber-700 text-white py-4 rounded-xl font-bold hover:bg-amber-600 transition disabled:bg-stone-500 shadow-lg shadow-amber-900/20">
                      {isAddingProduct ? 'Створення...' : 'Створити товар'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {currentView === 'menu' && (
        <div className="sm:hidden fixed bottom-6 right-6 z-40 flex flex-col gap-3">
          {myOrdersIds.length > 0 && (
            <button onClick={() => setIsMyOrdersOpen(true)} className="bg-stone-100 dark:bg-stone-800 px-4 py-4 rounded-full font-bold shadow-2xl flex justify-center items-center active:scale-95 transition-transform"><Clock size={24} /></button>
          )}
          <button onClick={() => setIsCartOpen(true)} className="bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-4 py-4 rounded-full font-bold shadow-2xl flex items-center gap-2 active:scale-95 transition-transform">
            <ShoppingBag size={24} /> {totalItems > 0 && <span className="bg-amber-500 text-white px-2 py-0.5 rounded-full text-sm">{totalItems}</span>}
          </button>
        </div>
      )}

      {isMyOrdersOpen && (
        <div className="fixed inset-0 bg-stone-900/60 dark:bg-black/80 backdrop-blur-sm flex justify-center items-end sm:items-center z-50 p-0 sm:p-4">
          <div className="bg-white dark:bg-stone-900 w-full sm:max-w-lg sm:rounded-3xl rounded-t-3xl shadow-2xl max-h-[90vh] flex flex-col animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-0 sm:fade-in-20 duration-300">
            <div className="px-6 py-5 border-b border-stone-100 dark:border-stone-800 flex justify-between items-center bg-white dark:bg-stone-900 sm:rounded-t-3xl rounded-t-3xl sticky top-0">
              <h2 className="text-xl font-bold flex items-center gap-2"><Clock size={24} className="text-amber-600"/> Відстеження</h2>
              <button onClick={() => setIsMyOrdersOpen(false)} className="text-stone-400 hover:text-stone-800 dark:hover:text-white bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 rounded-full p-2 transition"><X size={20} /></button>
            </div>
            <div className="p-6 overflow-y-auto">
              <button onClick={fetchMyOrders} className="w-full mb-4 py-2 text-sm font-bold text-amber-700 bg-amber-50 dark:bg-amber-900/30 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/50 transition">↻ Оновити статуси</button>
              <div className="space-y-4">
                {myOrdersData.length === 0 ? <p className="text-center text-stone-500 py-4">Активних замовлень немає.</p> : myOrdersData.map(order => (
                  <div key={order._id} className="bg-stone-50 dark:bg-stone-950 border border-stone-100 dark:border-stone-800 p-4 rounded-xl">
                    <div className="flex justify-between items-center mb-3">
                      <span className="font-bold">На {order.pickupTime}</span>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${order.status === 'Готово' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : order.status === 'Готується' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-400'}`}>{order.status.toUpperCase()}</span>
                    </div>
                    <div className="text-sm text-stone-500 mb-2">{order.items.map(i => `${i.quantity}x ${i.productName}`).join(', ')}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {isCartOpen && (
        <div className="fixed inset-0 bg-stone-900/60 dark:bg-black/80 backdrop-blur-sm flex justify-center items-end sm:items-center z-50 p-0 sm:p-4">
          <div className="bg-white dark:bg-stone-900 w-full sm:max-w-lg sm:rounded-3xl rounded-t-3xl shadow-2xl max-h-[90vh] flex flex-col animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-0 sm:fade-in-20 duration-300">
            <div className="px-6 py-5 border-b border-stone-100 dark:border-stone-800 flex justify-between items-center bg-white dark:bg-stone-900 sm:rounded-t-3xl rounded-t-3xl sticky top-0">
              <h2 className="text-xl font-bold flex items-center gap-2"><ShoppingBag size={24} className="text-amber-700"/> Кошик</h2>
              <button onClick={() => setIsCartOpen(false)} className="bg-stone-100 dark:bg-stone-800 rounded-full p-2 transition hover:text-stone-800 dark:hover:text-white"><X size={20} /></button>
            </div>
            <div className="p-6 overflow-y-auto">
              {cart.length === 0 ? (<div className="text-center py-12"><ShoppingBag size={48} className="text-stone-200 dark:text-stone-700 mx-auto mb-4" /><p className="text-stone-500 font-medium">Кошик порожній</p></div>) : (
                <>
                  <div className="space-y-4 mb-8">
                    {cart.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center group">
                        <div className="flex items-center gap-3"><div className="bg-stone-100 dark:bg-stone-800 px-2 py-1 rounded-lg text-sm font-bold text-stone-500 dark:text-stone-400">{item.quantity}x</div><p className="font-bold">{item.productName}</p></div>
                        <div className="flex items-center gap-4"><span className="font-bold">{item.price * item.quantity} ₴</span><button onClick={() => removeFromCart(item.productName)} className="text-stone-300 hover:text-red-500 dark:text-stone-600 dark:hover:text-red-500 transition p-2"><Trash2 size={18} /></button></div>
                      </div>
                    ))}
                    <div className="flex justify-between items-center pt-4 border-t border-stone-100 dark:border-stone-800 mt-4"><span className="text-stone-500 font-medium">До сплати</span><span className="text-2xl font-extrabold">{totalPrice} ₴</span></div>
                  </div>

                  <form onSubmit={submitOrder} className="bg-stone-50 dark:bg-stone-950 p-5 rounded-2xl border border-stone-100 dark:border-stone-800 space-y-4">
                    <h3 className="font-bold text-stone-800 dark:text-stone-200 mb-2">Контактні дані</h3>
                    <div className="relative"><User size={18} className="absolute left-4 top-3.5 text-stone-400" /><input required type="text" value={customerName} onChange={e => setCustomerName(e.target.value)} className="w-full pl-11 pr-4 py-3 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl outline-none focus:border-amber-500 transition font-medium" placeholder="Ваше ім'я" /></div>
                    
                    <div className="relative"><Phone size={18} className="absolute left-4 top-3.5 text-stone-400" /><input required type="tel" pattern="^\+?3?8?(0\d{9})$" title="Формат: 0501234567 або +380501234567" value={phone} onChange={e => setPhone(e.target.value)} className="w-full pl-11 pr-4 py-3 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl outline-none focus:border-amber-500 transition font-medium" placeholder="050 123 45 67" /></div>
                    <div className="relative"><Clock size={18} className="absolute left-4 top-3.5 text-stone-400" /><input required type="time" lang="en-GB" style={{colorScheme: isDarkMode ? 'dark' : 'light'}} value={pickupTime} onChange={e => setPickupTime(e.target.value)} className="w-full pl-11 pr-4 py-3 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl outline-none focus:border-amber-500 transition font-medium text-stone-600 dark:text-stone-300" /></div>

                    <div className="relative"><MapPin size={18} className="absolute left-4 top-3.5 text-stone-400" />
                      <select value={orderType} onChange={e => setOrderType(e.target.value)} className="w-full pl-11 pr-4 py-3 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl outline-none cursor-pointer focus:border-amber-500 transition font-medium">
                        <option value="З собою">З собою (Самовивіз)</option>
                        <option value="В закладі">В закладі (На місці)</option>
                        <option value="Доставка кур'єром">Доставка кур'єром</option>
                      </select>
                    </div>

                    <div className="relative"><CreditCard size={18} className="absolute left-4 top-3.5 text-stone-400" />
                      <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} className="w-full pl-11 pr-4 py-3 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl outline-none cursor-pointer focus:border-amber-500 transition font-medium">
                        <option value="Картка (Apple/Google Pay)">Картка (Apple/Google Pay)</option>
                        <option value="Готівка при отриманні">Готівка при отриманні</option>
                      </select>
                    </div>

                    <button disabled={isSubmitting} type="submit" className="w-full bg-stone-900 dark:bg-white text-white dark:text-stone-900 py-4 rounded-xl font-bold mt-2 flex justify-center items-center gap-2 text-lg active:scale-95 shadow-lg shadow-stone-900/20 dark:shadow-white/10 transition disabled:opacity-50">
                      {isSubmitting ? 'Відправка...' : <><CheckCircle size={20} /> Підтвердити замовлення</>}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;