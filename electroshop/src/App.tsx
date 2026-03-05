import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import { ShoppingCart, User, LogOut, Package, ArrowLeft, Trash2, Plus, Minus, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Contexts ---
const AuthContext = createContext(null);
const CartContext = createContext(null);

const useAuth = () => useContext(AuthContext);
const useCart = () => useContext(CartContext);

// --- Components ---

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="text-2xl font-bold tracking-tighter text-zinc-900">
          ELECTRO<span className="text-emerald-600">SHOP</span>
        </Link>

        <div className="flex items-center gap-6">
          <Link to="/cart" className="relative p-2 hover:bg-zinc-100 rounded-full transition-colors">
            <ShoppingCart className="w-6 h-6 text-zinc-700" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-emerald-600 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full">
                {cartCount}
              </span>
            )}
          </Link>
          
          {user ? (
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-zinc-600 hidden sm:inline">Hi, {user.name}</span>
              <button onClick={logout} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
                <LogOut className="w-6 h-6 text-zinc-700" />
              </button>
            </div>
          ) : (
            <Link to="/login" className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
              <User className="w-6 h-6 text-zinc-700" />
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

const ProductCard = ({ product }: { product: any, key?: any }) => {
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="group bg-white border border-zinc-200 rounded-2xl overflow-hidden hover:shadow-xl hover:shadow-zinc-200/50 transition-all duration-300"
    >
      <Link to={`/product/${product.id}`}>
        <div className="aspect-[4/3] overflow-hidden bg-zinc-100">
          <img 
            src={product.image} 
            alt={product.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </div>
      </Link>
      <div className="p-5">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-semibold text-zinc-900 group-hover:text-emerald-600 transition-colors">{product.name}</h3>
          <span className="text-emerald-600 font-bold">₹{product.price}</span>
        </div>
        <p className="text-sm text-zinc-500 line-clamp-2 mb-4">{product.description}</p>
        <Link 
          to={`/product/${product.id}`}
          className="w-full py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-xl flex items-center justify-center gap-2 hover:bg-zinc-800 transition-colors"
        >
          View Details
        </Link>
      </div>
    </motion.div>
  );
};

// --- Pages ---

const HomePage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    fetch('/api/products')
      .then(res => res.json())
      .then(data => {
        setProducts(data);
        setLoading(false);
      });
  }, []);

  const categories = ['All', ...new Set(products.map(p => p.category))];

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         product.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (loading) return <div className="flex justify-center items-center h-96">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <header className="mb-12">
        <h1 className="text-4xl font-bold text-zinc-900 mb-4">Latest Electronics</h1>
        <p className="text-zinc-500 max-w-2xl mb-8">Discover our curated collection of high-performance gadgets and accessories designed for the modern lifestyle.</p>
        
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
            <input 
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-zinc-100 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
            />
          </div>
          
          <div className="flex gap-2 overflow-x-auto pb-2 w-full md:w-auto no-scrollbar">
            {categories.map(category => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-6 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                  selectedCategory === category 
                    ? 'bg-zinc-900 text-white shadow-lg shadow-zinc-200' 
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </header>

      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="text-center py-24 bg-zinc-50 rounded-3xl">
          <Search className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-zinc-900">No products found</h3>
          <p className="text-zinc-500">Try adjusting your search or category filter.</p>
        </div>
      )}
    </div>
  );
};

const ProductDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/products/${id}`)
      .then(res => res.json())
      .then(data => {
        setProduct(data);
        setLoading(false);
      });
  }, [id]);

  if (loading) return <div className="flex justify-center items-center h-96">Loading...</div>;
  if (!product) return <div>Product not found</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-zinc-500 hover:text-zinc-900 mb-8 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        <span>← Back</span>
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        <div className="rounded-3xl overflow-hidden bg-zinc-100 border border-zinc-200">
          <img 
            src={product.image} 
            alt={product.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex flex-col justify-center">
          <span className="text-emerald-600 font-semibold text-sm uppercase tracking-wider mb-2">{product.category}</span>
          <h1 className="text-4xl font-bold text-zinc-900 mb-4">{product.name}</h1>
          <p className="text-3xl font-bold text-zinc-900 mb-6">₹{product.price}</p>
          <div className="h-px bg-zinc-200 mb-6" />
          <p className="text-zinc-600 leading-relaxed mb-8">{product.description}</p>
          
          <button 
            onClick={() => addToCart(product)}
            className="w-full md:w-auto px-12 py-4 bg-emerald-600 text-white font-bold rounded-2xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 active:scale-95"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
};

const CartPage = () => {
  const { cart, removeFromCart, updateQuantity, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const total = cart.reduce((acc, item) => acc + item.price * item.quantity, 0).toFixed(2);

  const handleCheckout = async () => {
    if (!user) return navigate('/login');
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ total })
    });
    if (res.ok) {
      alert('Order placed successfully!');
      clearCart();
      navigate('/');
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center">
        <div className="bg-zinc-50 rounded-3xl p-12 inline-block mb-6">
          <ShoppingCart className="w-16 h-16 text-zinc-300 mx-auto" />
        </div>
        <h2 className="text-2xl font-bold text-zinc-900 mb-2">Your cart is empty</h2>
        <p className="text-zinc-500 mb-8">Looks like you haven't added anything to your cart yet.</p>
        <Link to="/" className="px-8 py-3 bg-zinc-900 text-white font-medium rounded-xl hover:bg-zinc-800 transition-colors">
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-zinc-900 mb-8">Shopping Cart</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-4">
          {cart.map(item => (
            <div key={item.id} className="flex items-center gap-4 p-4 bg-white border border-zinc-200 rounded-2xl">
              <img src={item.image} alt={item.name} className="w-24 h-24 object-cover rounded-xl" referrerPolicy="no-referrer" />
              <div className="flex-1">
                <h3 className="font-semibold text-zinc-900">{item.name}</h3>
                <p className="text-emerald-600 font-bold">₹{item.price}</p>
              </div>
              <div className="flex items-center gap-3 bg-zinc-100 rounded-lg p-1">
                <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="p-1 hover:bg-white rounded-md transition-colors"><Minus className="w-4 h-4" /></button>
                <span className="w-8 text-center font-medium">{item.quantity}</span>
                <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="p-1 hover:bg-white rounded-md transition-colors"><Plus className="w-4 h-4" /></button>
              </div>
              <button onClick={() => removeFromCart(item.id)} className="p-2 text-zinc-400 hover:text-red-500 transition-colors">
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
        <div className="bg-zinc-50 p-8 rounded-3xl h-fit border border-zinc-200">
          <h2 className="text-xl font-bold text-zinc-900 mb-6">Order Summary</h2>
          <div className="space-y-4 mb-8">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal</span>
              <span>₹{total}</span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>Shipping</span>
              <span className="text-emerald-600 font-medium">Free</span>
            </div>
            <div className="h-px bg-zinc-200" />
            <div className="flex justify-between text-xl font-bold text-zinc-900">
              <span>Total</span>
              <span>₹{total}</span>
            </div>
          </div>
          <button 
            onClick={handleCheckout}
            className="w-full py-4 bg-emerald-600 text-white font-bold rounded-2xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200"
          >
            {user ? 'Checkout Now' : 'Login to Checkout'}
          </button>
        </div>
      </div>
    </div>
  );
};

const AuthPage = ({ mode }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = mode === 'login' 
      ? await login(email, password)
      : await register(email, password, name);
    
    if (success) navigate('/');
    else alert('Authentication failed');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-24">
      <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-xl shadow-zinc-100">
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">{mode === 'login' ? 'Welcome Back' : 'Create Account'}</h1>
        <p className="text-zinc-500 mb-8">{mode === 'login' ? 'Enter your details to access your account' : 'Join our community of tech enthusiasts'}</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Full Name</label>
              <input 
                type="text" 
                value={name} 
                onChange={e => setName(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                required
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Email Address</label>
            <input 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              required
            />
          </div>
          <button className="w-full py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all">
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
        
        <div className="mt-6 text-center text-sm">
          {mode === 'login' ? (
            <p className="text-zinc-500">Don't have an account? <Link to="/register" className="text-emerald-600 font-bold">Sign Up</Link></p>
          ) : (
            <p className="text-zinc-500">Already have an account? <Link to="/login" className="text-emerald-600 font-bold">Sign In</Link></p>
          )}
        </div>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('cart');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    fetch('/api/auth/me').then(res => res.json()).then(setUser);
  }, []);

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const login = async (email, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (res.ok) {
      const data = await res.json();
      setUser(data);
      return true;
    }
    return false;
  };

  const register = async (email, password, name) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name })
    });
    if (res.ok) {
      const data = await res.json();
      setUser(data);
      return true;
    }
    return false;
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  };

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const updateQuantity = (id, quantity) => {
    if (quantity < 1) return removeFromCart(id);
    setCart(prev => prev.map(item => item.id === id ? { ...item, quantity } : item));
  };

  const clearCart = () => setCart([]);

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart }}>
        <Router>
          <div className="min-h-screen bg-white font-sans text-zinc-900 selection:bg-emerald-100 selection:text-emerald-900">
            <Navbar />
            <main>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/product/:id" element={<ProductDetailsPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/login" element={<AuthPage mode="login" />} />
                <Route path="/register" element={<AuthPage mode="register" />} />
              </Routes>
            </main>
            <footer className="border-t border-zinc-200 py-12 mt-24">
              <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-8">
                <div className="text-xl font-bold tracking-tighter">
                  ELECTRO<span className="text-emerald-600">SHOP</span>
                </div>
                <div className="flex gap-8 text-sm text-zinc-500">
                  <a href="#" className="hover:text-zinc-900 transition-colors">Privacy Policy</a>
                  <a href="#" className="hover:text-zinc-900 transition-colors">Terms of Service</a>
                  <a href="#" className="hover:text-zinc-900 transition-colors">Contact Us</a>
                </div>
                <div className="text-sm text-zinc-400">
                  © 2024 ElectroShop Inc. All rights reserved.
                </div>
              </div>
            </footer>
          </div>
        </Router>
      </CartContext.Provider>
    </AuthContext.Provider>
  );
}
