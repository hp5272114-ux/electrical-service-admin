import React, { useState, useEffect, useMemo, Component } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, collection, doc, setDoc, getDoc, 
  onSnapshot, updateDoc, deleteDoc, addDoc 
} from 'firebase/firestore';
import { 
  Zap, Wrench, LayoutDashboard, PhoneCall, MessageCircle, 
  AlertTriangle, User, X, CheckCircle2, Clock, Truck, Star, 
  AlertCircle, Edit3, Trash2, PlusCircle, Megaphone, Shield, 
  TrendingUp, Camera, QrCode, FileText, Check, Send, RotateCcw, 
  Lock, RefreshCw, LogOut, Package, DollarSign, Bell 
} from 'lucide-react';

const ADMIN_PHONE = "6367626276";
const ADMIN_PIN = "2026";

// वही समान Google Cloud Database (जिससे दोनों ऐप्स आपस में कनेक्ट रहेंगी)
const firebaseConfig = {
  apiKey: "AIzaSyDzD7cmC7h_uSOB22uNBvPlaO7U1w6Y1_k",
  authDomain: "electrical-service-hub-742d9.firebaseapp.com",
  projectId: "electrical-service-hub-742d9",
  storageBucket: "electrical-service-hub-742d9.firebasestorage.app",
  messagingSenderId: "311450205670",
  appId: "1:311450205670:web:33f31485bdbd55ba272a27"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// कैमरा फोटो कंप्रेसर
const compressImage = (file, callback) => {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const maxDim = 400;
      let w = img.width, h = img.height;
      if (w > h && w > maxDim) { h = (h * maxDim) / w; w = maxDim; }
      else if (h > maxDim) { w = (w * maxDim) / h; h = maxDim; }
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      callback(canvas.toDataURL('image/jpeg', 0.6));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};

// एरर शील्ड
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorMsg: error?.message || 'सिस्टम एरर' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B1528] text-white p-6 flex flex-col items-center justify-center text-center font-sans max-w-md mx-auto">
          <AlertTriangle className="w-16 h-16 text-[#FF9900] mb-4 animate-bounce" />
          <h2 className="text-xl font-black">एडमिन पार्टनर • रिकवरी</h2>
          <p className="text-xs text-slate-300 mt-2">{this.state.errorMsg}</p>
          <button onClick={() => window.location.reload()} className="mt-5 bg-[#FF9900] text-slate-950 font-black px-6 py-2.5 rounded-2xl text-xs">पुनः लोड करें</button>
        </div>
      );
    }
    return this.props.children;
  }
}

function AdminApp() {
  const [adminUser, setAdminUser] = useState(() => {
    try {
      const saved = localStorage.getItem('esh_admin_session');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [loginPhone, setLoginPhone] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [activeSubTab, setActiveSubTab] = useState('bookings'); // 'bookings' | 'orders' | 'services' | 'products' | 'payment' | 'broadcast'
  const [statusFilter, setStatusFilter] = useState('all');

  // Realtime Collections
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState([]);
  const [products, setProducts] = useState([]);
  const [broadcast, setBroadcast] = useState({ text: "", active: true });
  const [paymentConfig, setPaymentConfig] = useState({ upiId: "6367626276@upi", upiName: "Electrical Hub" });

  // Modals
  const [billModal, setBillModal] = useState(null);
  const [detailModal, setDetailModal] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [showAddService, setShowAddService] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);

  // Billing States
  const [beforePhoto, setBeforePhoto] = useState('');
  const [afterPhoto, setAfterPhoto] = useState('');
  const [workDetails, setWorkDetails] = useState('');
  const [labourFee, setLabourFee] = useState(199);
  const [materialFee, setMaterialFee] = useState(0);
  const [visitFee, setVisitFee] = useState(99);

  // Real-Time Listeners
  useEffect(() => {
    const unsubBookings = onSnapshot(collection(db, "bookings"), (snap) => {
      const list = snap.docs.map(d => ({ docId: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setBookings(list);
    });

    const unsubOrders = onSnapshot(collection(db, "orders"), (snap) => {
      const list = snap.docs.map(d => ({ docId: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setOrders(list);
    });

    const unsubServices = onSnapshot(collection(db, "services"), (snap) => {
      setServices(snap.docs.map(d => ({ docId: d.id, ...d.data() })));
    });

    const unsubProducts = onSnapshot(collection(db, "products"), (snap) => {
      setProducts(snap.docs.map(d => ({ docId: d.id, ...d.data() })));
    });

    const unsubBroadcast = onSnapshot(doc(db, "settings", "broadcast"), (snap) => {
      if (snap.exists()) setBroadcast(snap.data());
    });

    const unsubPayment = onSnapshot(doc(db, "settings", "payment"), (snap) => {
      if (snap.exists()) setPaymentConfig(snap.data());
    });

    return () => {
      unsubBookings();
      unsubOrders();
      unsubServices();
      unsubProducts();
      unsubBroadcast();
      unsubPayment();
    };
  }, []);

  // Metrics
  const totalRevenue = useMemo(() => {
    return bookings
      .filter(b => b.paymentStatus === 'paid')
      .reduce((sum, b) => sum + (Number(b.finalTotal || b.price) || 0), 0);
  }, [bookings]);

  // Login
  const handleLogin = (e) => {
    e.preventDefault();
    if (loginPhone.trim() === ADMIN_PHONE && loginPin.trim() === ADMIN_PIN) {
      const data = { name: "हेमंत जी (मास्टर एडमिन)", phone: ADMIN_PHONE };
      setAdminUser(data);
      localStorage.setItem('esh_admin_session', JSON.stringify(data));
    } else {
      alert("❌ गलत एडमिन नंबर या पिन! (सही पिन: 2026)");
    }
  };

  const handleLogout = () => {
    setAdminUser(null);
    localStorage.removeItem('esh_admin_session');
  };

  // 1-Click Direct Status Switcher
  const changeBookingStatus = async (bookingId, newStatus) => {
    try {
      await updateDoc(doc(db, "bookings", bookingId), {
        status: newStatus,
        statusUpdatedAt: Date.now()
      });
      alert(`✔ स्टेटस तुरंत बदलकर '${newStatus}' हो गया! ग्राहक के फोन पर लाइव दिख रहा है।`);
    } catch (err) {
      alert("एरर: " + err.message);
    }
  };

  // Final Bill & Work Proof Submission
  const handleGenerateBill = async (e) => {
    e.preventDefault();
    if (!billModal) return;
    const total = Number(labourFee) + Number(materialFee) + Number(visitFee);

    try {
      await updateDoc(doc(db, "bookings", billModal.docId), {
        beforePhoto: beforePhoto || billModal.beforePhoto || null,
        afterPhoto: afterPhoto || billModal.afterPhoto || null,
        workDetails: workDetails || "कार्य सफलतापूर्वक पूर्ण हुआ।",
        labourFee: Number(labourFee),
        materialFee: Number(materialFee),
        visitFee: Number(visitFee),
        finalTotal: total,
        status: "Completed",
        isBilled: true,
        paymentStatus: billModal.paymentStatus || "unpaid"
      });
      alert(`✔ फाइनल बिल ₹${total} जारी! ग्राहक के फोन पर रसीद व फोटो पहुंच गए।`);
      setBillModal(null);
      setBeforePhoto('');
      setAfterPhoto('');
      setWorkDetails('');
    } catch (err) {
      alert("एरर: " + err.message);
    }
  };

  // Reopen Service
  const handleReopenService = async (booking) => {
    if (!window.confirm("क्या आप इस सर्विस को दोबारा खोलना चाहते हैं?")) return;
    try {
      await updateDoc(doc(db, "bookings", booking.docId), {
        status: "In Progress",
        isBilled: false
      });
      alert("✔ सर्विस दोबारा खोल दी गई है!");
    } catch (err) {
      alert("एरर: " + err.message);
    }
  };

  // Toggle Payment
  const togglePayment = async (booking) => {
    const nextStatus = booking.paymentStatus === 'paid' ? 'unpaid' : 'paid';
    try {
      await updateDoc(doc(db, "bookings", booking.docId), { paymentStatus: nextStatus });
      const statusText = nextStatus === 'paid' ? 'भुगतान प्राप्त (Paid)' : 'लंबित (Unpaid)';
      alert(`✔ पेमेंट स्थिति '${statusText}' सेट हुई!`);
    } catch (err) {
      alert("एरर: " + err.message);
    }
  };

  // LOGIN SCREEN
  if (!adminUser) {
    return (
      <div className="min-h-screen bg-[#0B1528] flex flex-col justify-center items-center p-4 font-sans max-w-md mx-auto">
        <div className="w-full bg-white rounded-3xl shadow-2xl overflow-hidden p-6 text-xs">
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-[#FF9900] rounded-2xl flex items-center justify-center mx-auto mb-2 text-slate-950 font-black shadow-lg">
              <Zap className="w-7 h-7 fill-slate-950" />
            </div>
            <h2 className="text-xl font-black text-slate-900">Electrical Hub Partner</h2>
            <p className="text-slate-500 font-bold">मास्टर एडमिन कंट्रोल रूम लॉगिन</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">एडमिन मोबाइल नंबर</label>
              <input required type="tel" maxLength={10} value={loginPhone} onChange={(e) => setLoginPhone(e.target.value)} placeholder="6367626276" className="w-full p-3 border rounded-xl font-bold bg-slate-50 text-sm" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">4-अंकों का मास्टर पिन</label>
              <input required type="password" maxLength={4} value={loginPin} onChange={(e) => setLoginPin(e.target.value)} placeholder="****" className="w-full p-3 border rounded-xl text-center font-black tracking-widest text-lg bg-slate-50" />
              <span className="text-[10px] text-slate-400 mt-1 block">डिफ़ॉल्ट मास्टर पिन: <strong>2026</strong></span>
            </div>
            <button type="submit" className="w-full bg-[#0B1528] hover:bg-slate-900 text-[#FF9900] font-black py-3 rounded-xl text-sm shadow-xl transition active:scale-95">
              कंट्रोल रूम खोलें ➔
            </button>
          </form>
        </div>
      </div>
    );
  }

  // MAIN ADMIN DASHBOARD
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-16 font-sans max-w-md mx-auto shadow-2xl relative">
      
      {/* Header */}
      <header className="bg-[#0B1528] text-white p-4 sticky top-0 z-30 shadow-md flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="bg-[#FF9900] p-1.5 rounded-xl text-slate-950 font-black shadow">
            <Zap className="w-5 h-5 fill-slate-950" />
          </div>
          <div>
            <h1 className="font-black text-base leading-none text-white">Electrical Hub Partner</h1>
            <span className="text-[10px] text-[#FF9900] font-bold uppercase">Executive Control Center</span>
          </div>
        </div>
        <button onClick={handleLogout} className="text-slate-400 hover:text-white p-1"><LogOut className="w-5 h-5" /></button>
      </header>

      <main className="p-4 space-y-4">
        
        {/* KPI Revenue & Jobs Cards */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="bg-white p-3.5 rounded-2xl border shadow-sm">
            <span className="text-[10px] font-bold text-slate-400 uppercase">कुल प्राप्त कमाई</span>
            <div className="text-xl font-black text-slate-900 mt-1">₹{totalRevenue}</div>
            <span className="text-[10px] text-emerald-600 font-bold">✔ सत्यापित पेड</span>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border shadow-sm">
            <span className="text-[10px] font-bold text-slate-400 uppercase">सर्विस टिकट्स</span>
            <div className="text-xl font-black text-blue-900 mt-1">{bookings.length}</div>
            <span className="text-[10px] text-blue-700 font-bold">लाइव आर्डर्स</span>
          </div>
        </div>

        {/* Subtabs Menu */}
        <div className="bg-white p-1 rounded-2xl border flex shadow-sm text-[11px] font-bold overflow-x-auto">
          <button onClick={() => setActiveSubTab('bookings')} className={`flex-1 py-2 px-2 rounded-xl whitespace-nowrap ${activeSubTab === 'bookings' ? 'bg-[#0B1528] text-[#FF9900]' : 'text-slate-500'}`}>📋 बुकिंग्स ({bookings.length})</button>
          <button onClick={() => setActiveSubTab('orders')} className={`flex-1 py-2 px-2 rounded-xl whitespace-nowrap ${activeSubTab === 'orders' ? 'bg-[#0B1528] text-[#FF9900]' : 'text-slate-500'}`}>📦 ऑर्डर्स ({orders.length})</button>
          <button onClick={() => setActiveSubTab('services')} className={`flex-1 py-2 px-2 rounded-xl whitespace-nowrap ${activeSubTab === 'services' ? 'bg-[#0B1528] text-[#FF9900]' : 'text-slate-500'}`}>⚡ सर्विसेज</button>
          <button onClick={() => setActiveSubTab('products')} className={`flex-1 py-2 px-2 rounded-xl whitespace-nowrap ${activeSubTab === 'products' ? 'bg-[#0B1528] text-[#FF9900]' : 'text-slate-500'}`}>🛍️ प्रोडक्ट्स</button>
          <button onClick={() => setActiveSubTab('payment')} className={`flex-1 py-2 px-2 rounded-xl whitespace-nowrap ${activeSubTab === 'payment' ? 'bg-[#0B1528] text-[#FF9900]' : 'text-slate-500'}`}>💳 UPI सेटिंग</button>
        </div>

        {/* 1. BOOKINGS & DIRECT STATUS SWITCHER */}
        {activeSubTab === 'bookings' && (
          <div className="bg-white p-4 rounded-3xl border space-y-3 shadow-sm text-xs">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-slate-900">सर्विस टिकट्स (लाइव आर्डर्स)</h3>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="p-1 border rounded-lg text-[10px] font-bold bg-slate-50">
                <option value="all">सभी देखें</option>
                <option value="Placed">नये (Placed)</option>
                <option value="Confirmed">स्वीकृत (Confirmed)</option>
                <option value="On The Way">रास्ते में (On The Way)</option>
                <option value="In Progress">काम चालू (In Progress)</option>
                <option value="Completed">पूरा हुआ (Completed)</option>
              </select>
            </div>

            <div className="space-y-3">
              {bookings.filter(b => statusFilter === 'all' || b.status === statusFilter).map((b) => (
                <div key={b.docId} className="p-3.5 bg-slate-50 border rounded-2xl space-y-2.5">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-blue-900">#{b.bookingId}</span>
                        <span className="text-slate-300">•</span>
                        <strong className="text-slate-900">{b.customerName}</strong>
                      </div>
                      <div className="font-bold text-slate-800 mt-0.5">{b.serviceName}</div>
                      <div className="text-[11px] text-slate-500">📞 {b.customerPhone} | 📍 {b.address}</div>
                    </div>
                    <div className="text-right">
                      <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-black ${
                        b.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                        b.status === 'In Progress' ? 'bg-blue-100 text-blue-800' :
                        b.status === 'On The Way' ? 'bg-purple-100 text-purple-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {b.status}
                      </span>
                      <span className={`text-[9px] font-bold block mt-1 ${b.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {b.paymentStatus === 'paid' ? '✔ पेड' : '⏳ अनपेड'}
                      </span>
                    </div>
                  </div>

                  {/* 1-TAP STATUS BUTTONS */}
                  <div className="bg-white p-2 rounded-xl border space-y-1">
                    <span className="text-[9px] font-black text-slate-400 uppercase block">1-क्लिक स्टेटस बदलें:</span>
                    <div className="grid grid-cols-3 gap-1">
                      <button onClick={() => changeBookingStatus(b.docId, "Confirmed")} className={`py-1 rounded font-bold text-[10px] ${b.status === 'Confirmed' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>🔵 स्वीकृत</button>
                      <button onClick={() => changeBookingStatus(b.docId, "On The Way")} className={`py-1 rounded font-bold text-[10px] ${b.status === 'On The Way' ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-700'}`}>🟣 रास्ते में</button>
                      <button onClick={() => changeBookingStatus(b.docId, "In Progress")} className={`py-1 rounded font-bold text-[10px] ${b.status === 'In Progress' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}>⚙️ काम चालू</button>
                      <button onClick={() => changeBookingStatus(b.docId, "Completed")} className={`py-1 rounded font-bold text-[10px] ${b.status === 'Completed' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}`}>🟢 पूरा हुआ</button>
                      <button onClick={() => changeBookingStatus(b.docId, "Cancelled")} className="py-1 rounded font-bold text-[10px] bg-rose-50 text-rose-700">🔴 रद्द करें</button>
                      <button onClick={() => handleReopenService(b)} className="py-1 rounded font-bold text-[10px] bg-[#FF9900] text-slate-950 flex items-center justify-center gap-0.5"><RotateCcw className="w-2.5 h-2.5" /> री-ओपन</button>
                    </div>
                  </div>

                  {/* Bill & Payment */}
                  <div className="flex gap-1.5 pt-1 border-t items-center flex-wrap">
                    {b.isBilled && b.status === 'Completed' ? (
                      <span className="bg-slate-200 text-slate-600 text-[10px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1">
                        <Lock className="w-3 h-3" /> बिल लॉक (₹{b.finalTotal})
                      </span>
                    ) : (
                      <button onClick={() => { setBillModal(b); setLabourFee(b.price || 199); }} className="bg-emerald-600 text-white text-[10px] px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 shadow">
                        <Camera className="w-3 h-3" /> फोटो व फाइनल बिल
                      </button>
                    )}

                    <button onClick={() => togglePayment(b)} className={`text-[10px] font-bold px-2.5 py-1 rounded-lg ml-auto ${b.paymentStatus === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-600 text-white'}`}>
                      {b.paymentStatus === 'paid' ? '✔ पेड (Mark Unpaid)' : 'पेमेंट प्राप्त हुआ'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. PRODUCT ORDERS */}
        {activeSubTab === 'orders' && (
          <div className="bg-white p-4 rounded-3xl border space-y-3 shadow-sm text-xs">
            <h3 className="font-black text-slate-900">स्टोर ऑर्डर्स मैनेजमेंट ({orders.length})</h3>
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.docId} className="p-3 bg-slate-50 border rounded-2xl space-y-2">
                  <div className="flex justify-between">
                    <div>
                      <span className="font-black text-blue-900">#{o.orderNumber}</span> • <strong>{o.customerName}</strong>
                      <div className="font-bold text-slate-800">{o.items?.length || 1} उत्पाद • ₹{o.finalAmount}</div>
                      <div className="text-[11px] text-slate-500">📞 {o.customerPhone} | मोड: {o.paymentMode}</div>
                    </div>
                    <select 
                      value={o.orderStatus} 
                      onChange={(e) => updateDoc(doc(db, "orders", o.docId), { orderStatus: e.target.value })} 
                      className="p-1 border rounded-lg font-bold text-[10px] bg-white h-fit"
                    >
                      <option>Placed</option>
                      <option>Confirmed</option>
                      <option>Shipped</option>
                      <option>Out for Delivery</option>
                      <option>Delivered</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. SERVICES CATALOG */}
        {activeSubTab === 'services' && (
          <div className="bg-white p-4 rounded-3xl border space-y-3 shadow-sm text-xs">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-slate-900">सर्विस लिस्ट व चार्ज</h3>
              <button onClick={() => setShowAddService(true)} className="bg-blue-900 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-1">
                <PlusCircle className="w-3.5 h-3.5 text-yellow-400" /> नई सर्विस
              </button>
            </div>
            {services.map((s) => (
              <div key={s.docId} className="p-3 bg-slate-50 border rounded-2xl flex justify-between items-center">
                <div>
                  <span className="font-bold text-slate-800 block">{s.name}</span>
                  <span className="text-blue-900 font-black">₹{s.price}</span>
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => setEditItem({ type: 'service', data: s })} className="bg-blue-100 text-blue-900 px-2 py-1 rounded font-bold text-[10px]">बदलें</button>
                  <button onClick={() => deleteDoc(doc(db, "services", s.docId))} className="text-red-500 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 4. PRODUCTS CATALOG */}
        {activeSubTab === 'products' && (
          <div className="bg-white p-4 rounded-3xl border space-y-3 shadow-sm text-xs">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-slate-900">स्टोर सामान व कीमतें</h3>
              <button onClick={() => setShowAddProduct(true)} className="bg-emerald-700 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-1">
                <PlusCircle className="w-3.5 h-3.5 text-yellow-300" /> नया सामान
              </button>
            </div>
            {products.map((p) => (
              <div key={p.docId} className="p-3 bg-slate-50 border rounded-2xl flex justify-between items-center">
                <div>
                  <span className="font-bold text-slate-800 block">{p.name}</span>
                  <span className="text-slate-900 font-black">₹{p.price}</span>
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => setEditItem({ type: 'product', data: p })} className="bg-emerald-100 text-emerald-900 px-2 py-1 rounded font-bold text-[10px]">बदलें</button>
                  <button onClick={() => deleteDoc(doc(db, "products", p.docId))} className="text-red-500 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 5. UPI SETTINGS */}
        {activeSubTab === 'payment' && (
          <div className="bg-white p-5 rounded-3xl border space-y-3 text-xs shadow-sm">
            <h3 className="font-black text-slate-900">UPI व QR सेटिंग्स</h3>
            <form onSubmit={async (e) => {
              e.preventDefault();
              const f = e.target;
              await setDoc(doc(db, "settings", "payment"), { upiId: f.upiId.value.trim(), upiName: f.upiName.value.trim() });
              alert("✔ UPI सेव हो गई!");
            }} className="space-y-3">
              <input required name="upiId" defaultValue={paymentConfig.upiId} placeholder="UPI ID" className="w-full p-2.5 border rounded-xl font-bold bg-slate-50" />
              <input required name="upiName" defaultValue={paymentConfig.upiName} placeholder="खाताधारक का नाम" className="w-full p-2.5 border rounded-xl font-bold bg-slate-50" />
              <button type="submit" className="w-full bg-emerald-700 text-white font-black py-2.5 rounded-xl shadow">सेव करें</button>
            </form>
          </div>
        )}

      </main>

      {/* MODAL: BILL & BEFORE/AFTER PHOTO PROOF */}
      {billModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form onSubmit={handleGenerateBill} className="bg-white p-6 rounded-3xl w-full max-w-sm space-y-3.5 text-xs shadow-2xl relative my-8">
            <button type="button" onClick={() => setBillModal(null)} className="absolute right-4 top-4 text-slate-400"><X className="w-5 h-5" /></button>
            <h3 className="font-black text-sm text-slate-900">फोटो व फाइनल बिल जारी करें</h3>

            <div className="space-y-1">
              <label className="font-bold block">1. काम से पहले की फोटो:</label>
              <input type="file" accept="image/*" capture="environment" onChange={(e) => compressImage(e.target.files[0], setBeforePhoto)} />
              {beforePhoto && <img src={beforePhoto} alt="Before" className="h-20 rounded-lg mt-1 object-cover" />}
            </div>

            <div className="space-y-1">
              <label className="font-bold block text-emerald-800">2. काम के बाद की फोटो:</label>
              <input type="file" accept="image/*" capture="environment" onChange={(e) => compressImage(e.target.files[0], setAfterPhoto)} />
              {afterPhoto && <img src={afterPhoto} alt="After" className="h-20 rounded-lg mt-1 object-cover" />}
            </div>

            <textarea required value={workDetails} onChange={(e) => setWorkDetails(e.target.value)} placeholder="काम का विवरण लिखें" rows={2} className="w-full p-2 border rounded-xl" />

            <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl space-y-2">
              <div className="flex justify-between items-center">
                <span>लेबर चार्ज:</span>
                <input required type="number" value={labourFee} onChange={(e) => setLabourFee(e.target.value)} className="w-20 p-1 border rounded text-right font-bold" />
              </div>
              <div className="flex justify-between items-center">
                <span>पार्ट्स का खर्चा:</span>
                <input required type="number" value={materialFee} onChange={(e) => setMaterialFee(e.target.value)} className="w-20 p-1 border rounded text-right font-bold" />
              </div>
              <div className="flex justify-between items-center font-black">
                <span>कुल फाइनल बिल:</span>
                <span className="text-emerald-700 text-sm">₹{Number(labourFee) + Number(materialFee) + Number(visitFee)}</span>
              </div>
            </div>

            <button type="submit" className="w-full bg-emerald-600 text-white font-black py-3 rounded-xl shadow">जारी करें (Lock Bill)</button>
          </form>
        </div>
      )}

      {/* MODAL: ADD SERVICE */}
      {showAddService && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <form onSubmit={async (e) => {
            e.preventDefault();
            const f = e.target;
            await addDoc(collection(db, "services"), { name: f.name.value, price: Number(f.price.value), visiting: 99 });
            setShowAddService(false);
          }} className="bg-white p-5 rounded-3xl w-full max-w-sm space-y-3 text-xs relative">
            <button type="button" onClick={() => setShowAddService(false)} className="absolute right-4 top-4 text-slate-400"><X className="w-5 h-5" /></button>
            <h3 className="font-black text-sm">नई सर्विस जोड़ें</h3>
            <input required name="name" placeholder="सर्विस का नाम" className="w-full p-2 border rounded-xl" />
            <input required type="number" name="price" placeholder="चार्ज (₹)" className="w-full p-2 border rounded-xl" />
            <button type="submit" className="w-full bg-blue-900 text-white py-2 rounded-xl font-bold">सेव करें</button>
          </form>
        </div>
      )}

      {/* MODAL: ADD PRODUCT */}
      {showAddProduct && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <form onSubmit={async (e) => {
            e.preventDefault();
            const f = e.target;
            await addDoc(collection(db, "products"), { name: f.name.value, brand: f.brand.value, price: Number(f.price.value) });
            setShowAddProduct(false);
          }} className="bg-white p-5 rounded-3xl w-full max-w-sm space-y-3 text-xs relative">
            <button type="button" onClick={() => setShowAddProduct(false)} className="absolute right-4 top-4 text-slate-400"><X className="w-5 h-5" /></button>
            <h3 className="font-black text-sm">नया सामान जोड़ें</h3>
            <input required name="name" placeholder="नाम" className="w-full p-2 border rounded-xl" />
            <input required name="brand" placeholder="ब्रांड" className="w-full p-2 border rounded-xl" />
            <input required type="number" name="price" placeholder="कीमत (₹)" className="w-full p-2 border rounded-xl" />
            <button type="submit" className="w-full bg-emerald-700 text-white py-2.5 rounded-xl font-bold">स्टोर में जोड़ें</button>
          </form>
        </div>
      )}

    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AdminApp />
    </ErrorBoundary>
  );
}
