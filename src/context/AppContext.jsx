import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_ADMIN_USERS,
  INITIAL_CENTRE_DELIVERIES,
  INITIAL_CENTRE_INVENTORY,
  INITIAL_FARMER_CROPS,
  INITIAL_ORDERS,
  MARKETPLACE_SUPPLY,
} from '../data/mockData';
import { TRANSLATIONS } from '../data/translations';
import { SUPPORTED_LANGUAGES, triggerGoogleTranslate } from '../components/GoogleTranslateWidget';
import { api } from '../services/api';

const STORAGE_KEY = 'panta_setu_state_v1';

const AppContext = createContext(null);

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // ignore corrupted local storage
  }
  return null;
}

export function AppProvider({ children }) {
  const saved = loadInitialState();

  const [lang, setLang] = useState(saved?.lang || 'en');
  const [googleLang, setGoogleLang] = useState(saved?.googleLang || 'en');
  const [viewMode, setViewMode] = useState(saved?.viewMode || 'responsive'); // 'responsive' | 'mobile-frame' | 'screens'
  const [stage, setStage] = useState(saved?.stage || 'splash'); // 'splash' | 'language' | 'login' | 'otp' | 'role' | 'app'
  const [role, setRole] = useState(saved?.role || 'farmer'); // 'farmer' | 'buyer' | 'centre' | 'admin'
  const [phone, setPhone] = useState(saved?.phone || '98765 43210');
  const [authUser, setAuthUser] = useState(saved?.authUser || null);
  const [authToken, setAuthToken] = useState(saved?.authToken || null);
  const [cart, setCart] = useState(saved?.cart || []);

  // Backend connection status ('checking' | 'connected' | 'offline')
  const [apiStatus, setApiStatus] = useState('checking');
  const [geminiConfigured, setGeminiConfigured] = useState(false);

  // Active sub-tabs per role
  const [farmerTab, setFarmerTab] = useState('home');
  const [buyerTab, setBuyerTab] = useState('home');
  const [centreTab, setCentreTab] = useState('home');
  const [adminTab, setAdminTab] = useState('overview');

  // Stateful marketplace data (hydrated from Express backend when running, localStorage fallback otherwise)
  const [farmerCrops, setFarmerCrops] = useState(saved?.farmerCrops || INITIAL_FARMER_CROPS);
  const [marketplaceSupply, setMarketplaceSupply] = useState(MARKETPLACE_SUPPLY);
  const [orders, setOrders] = useState(saved?.orders || INITIAL_ORDERS);
  const [deliveries, setDeliveries] = useState(saved?.deliveries || INITIAL_CENTRE_DELIVERIES);
  const [inventory, setInventory] = useState(saved?.inventory || INITIAL_CENTRE_INVENTORY);
  const [adminUsers, setAdminUsers] = useState(saved?.adminUsers || INITIAL_ADMIN_USERS);
  const [qualityTests, setQualityTests] = useState([]);

  // Buyer flow state
  const [buyerRequirement, setBuyerRequirement] = useState(
    saved?.buyerRequirement || {
      cropId: 'tomato',
      name: 'Tomato',
      teName: 'టమోటా',
      emoji: '🍅',
      quantityKg: 2000,
      displayQty: '2 Tonnes (2,000 kg)',
      location: 'Vijayawada',
      buyerType: 'Wholesale',
    }
  );
  const [buyerFlowStep, setBuyerFlowStep] = useState('browse');
  const [selectedSupplyIds, setSelectedSupplyIds] = useState(['sup-1', 'sup-2', 'sup-3']);
  const [activeOrderId, setActiveOrderId] = useState(saved?.activeOrderId || 'ORD10856');

  // Toast feedback
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Hydrate from Express backend on mount
  const syncFromBackend = async () => {
    try {
      const data = await api.bootstrap();
      setFarmerCrops(data.farmerCrops || INITIAL_FARMER_CROPS);
      setMarketplaceSupply(data.marketplaceSupply || MARKETPLACE_SUPPLY);
      setOrders(data.orders || INITIAL_ORDERS);
      setDeliveries(data.deliveries || INITIAL_CENTRE_DELIVERIES);
      setInventory(data.inventory || INITIAL_CENTRE_INVENTORY);
      setAdminUsers(data.adminUsers || INITIAL_ADMIN_USERS);
      if (data.qualityTests) setQualityTests(data.qualityTests);
      setApiStatus('connected');
      try {
        const liveInfo = await api.liveStatus();
        setGeminiConfigured(Boolean(liveInfo.geminiConfigured));
      } catch {
        setGeminiConfigured(false);
      }
    } catch {
      setApiStatus('offline');
    }
  };

  useEffect(() => {
    syncFromBackend();
  }, []);

  // Persist UI preferences + offline cache
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          lang,
          googleLang,
          viewMode,
          stage,
          role,
          phone,
          authUser,
          authToken,
          cart,
          farmerCrops,
          orders,
          deliveries,
          inventory,
          adminUsers,
          buyerRequirement,
          activeOrderId,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [lang, googleLang, viewMode, stage, role, phone, authUser, authToken, cart, farmerCrops, orders, deliveries, inventory, adminUsers, buyerRequirement, activeOrderId]);

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const changeLanguage = (code) => {
    setGoogleLang(code);
    const gtTriggered = triggerGoogleTranslate(code);
    setLang(gtTriggered ? 'en' : code === 'te' ? 'te' : 'en');
    const found = SUPPORTED_LANGUAGES.find((l) => l.code === code);
    showToast(`Google Translate: ${found ? `${found.name} (${found.native})` : code}`);
  };

  const allMarketplaceSupply = [
    ...farmerCrops
      .filter((c) => c.status === 'Active')
      .map((c) => ({
        id: `live-${c.id}`,
        cropId: c.cropId,
        name: c.name,
        teName: c.teName,
        emoji: c.emoji,
        category: c.category,
        farmerName: c.farmerName || 'Ramesh Garu',
        farmerFull: c.farmerName || 'Ramesh Garu',
        location: c.location,
        distanceKm: c.distanceKm || 8,
        quantity: Number(c.quantity),
        price: Number(c.price),
        rating: 4.9,
        verified: true,
        grade: c.grade || 'Grade A',
        image: c.image || null,
      })),
    ...marketplaceSupply,
  ];

  // Auth Actions
  const loginWithCredentials = async (identifier, password) => {
    try {
      const res = await api.loginWithCredentials(identifier, password);
      setAuthUser(res.user);
      setAuthToken(res.token);
      setPhone(res.user.phone || phone);
      setRole(res.user.role);
      setStage('app');
      setApiStatus('connected');
      showToast(`Welcome back, ${res.user.name} (${res.user.role.toUpperCase()})!`);
      return { ok: true, user: res.user };
    } catch (err) {
      return { ok: false, error: err?.message || 'Invalid credentials' };
    }
  };

  const registerAccount = async (payload) => {
    try {
      const res = await api.registerAccount(payload);
      setAuthUser(res.user);
      setAuthToken(res.token);
      setPhone(res.user.phone || phone);
      setRole(res.user.role);
      setStage('app');
      setApiStatus('connected');
      showToast(`Account created! Signed in as ${res.user.name}.`);
      return { ok: true, user: res.user };
    } catch (err) {
      return { ok: false, error: err?.message || 'Could not create account' };
    }
  };

  const logout = () => {
    setAuthUser(null);
    setAuthToken(null);
    setStage('login');
    showToast('Signed out of Panta Setu', 'info');
  };

  // Amazon-style Shopping Cart Actions
  const addToCart = (item, qtyKg = 250) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.id === item.id ? { ...c, qtyKg: Math.min(item.quantity, c.qtyKg + qtyKg) } : c
        );
      }
      return [...prev, { ...item, qtyKg: Math.min(item.quantity, qtyKg) }];
    });
    showToast(`Added ${qtyKg} kg ${item.name} to Cart`);
  };

  const updateCartQty = (id, qtyKg) => {
    setCart((prev) =>
      prev.map((c) => (c.id === id ? { ...c, qtyKg: Math.max(50, Math.min(c.quantity, qtyKg)) } : c))
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((c) => c.id !== id));
  };

  const clearCart = () => setCart([]);

  const sendLoginOtp = async (phoneNum) => {
    try {
      const res = await api.sendOtp(phoneNum);
      setApiStatus('connected');
      showToast(res.message || 'Verification code sent by SMS.');
      return { ok: true };
    } catch (err) {
      const msg = err?.message || 'Unable to send a verification code.';
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
  };

  const verifyLoginOtp = async (phoneNum, otpStr) => {
    try {
      const res = await api.verifyOtp(phoneNum, otpStr);
      setApiStatus('connected');
      if (res.user) {
        setAuthUser(res.user);
        setAuthToken(res.token);
        setRole(res.user.role);
      } else {
        setAuthUser({
          id: 'USR-OTP',
          name: 'Verified User',
          phone: phoneNum,
          email: `${phoneNum.replace(/\D/g, '')}@pantasetu.in`,
          role,
          location: 'Vijayawada',
        });
        setAuthToken(res.token);
      }
      showToast('Mobile number verified.');
      return { ok: true };
    } catch (err) {
      const msg = err?.message || 'Invalid or expired verification code.';
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
  };

  // Crop CRUD Actions
  const addFarmerCrop = async (newCrop) => {
    const payload = {
      ...newCrop,
      farmerName: newCrop.farmerName || authUser?.name || 'Ramesh Garu',
    };
    try {
      const created = await api.createCrop(payload);
      setFarmerCrops((prev) => [created, ...prev]);
      setApiStatus('connected');
      showToast(`${created.name} (${created.quantity} ${created.unit}) saved to database!`);
    } catch {
      const item = {
        ...payload,
        id: `crop-${Date.now()}`,
        distanceKm: 10,
        status: 'Active',
        grade: 'Grade A',
      };
      setFarmerCrops((prev) => [item, ...prev]);
      showToast(`${item.name} (${item.quantity} ${item.unit}) added locally!`);
    }
  };

  const updateFarmerCrop = async (id, patch) => {
    try {
      const updated = await api.updateCrop(id, patch);
      setFarmerCrops((prev) => prev.map((c) => (c.id === id ? updated : c)));
      setApiStatus('connected');
      showToast('Crop listing updated in backend');
    } catch {
      setFarmerCrops((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
      showToast('Crop listing updated');
    }
  };

  const deleteFarmerCrop = async (id) => {
    try {
      await api.deleteCrop(id);
      setApiStatus('connected');
    } catch {
      // fallback to local delete
    }
    setFarmerCrops((prev) => prev.filter((c) => c.id !== id));
    showToast('Crop removed from listings', 'info');
  };

  // Order Lifecycle Actions
  const updateOrderStatus = async (orderId, nextStatus, nextStepIdx) => {
    try {
      const updated = await api.updateOrderStatus(orderId, nextStatus, nextStepIdx);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      setApiStatus('connected');
    } catch {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: nextStatus,
                trackingStepIndex: nextStepIdx !== undefined ? nextStepIdx : o.trackingStepIndex,
              }
            : o
        )
      );
    }
    showToast(`Order #${orderId} updated to ${nextStatus}`);
  };

  const createBuyerOrder = async ({ crop, quantityKg, avgPrice, farmersCount, farmerNames }) => {
    const buyerName = authUser?.name || 'Srinivas Garu';
    try {
      const res = await api.createOrder({
        crop,
        quantityKg,
        avgPrice,
        farmersCount,
        farmerNames,
        buyerName,
      });
      setOrders((prev) => [res.order, ...prev]);
      if (res.deliveries) setDeliveries(res.deliveries);
      setActiveOrderId(res.order.id);
      setBuyerFlowStep('browse');
      setBuyerTab('orders');
      setApiStatus('connected');
      showToast(`Order #${res.order.id} saved & scheduled at Hub CC001!`);
    } catch {
      const newId = `ORD${Date.now().toString().slice(-6)}`;
      const newOrder = {
        id: newId,
        cropId: crop.cropId,
        cropName: crop.name,
        teName: crop.teName,
        emoji: crop.emoji,
        quantity: quantityKg,
        pricePerKg: Number(avgPrice.toFixed(2)),
        totalAmount: Math.round(quantityKg * avgPrice),
        farmerName: farmerNames || 'Ramesh & 2 Farmers',
        farmersCount: farmersCount || 1,
        buyerName,
        location: crop.location || 'Vijayawada',
        centreId: 'CC001',
        status: 'Pending',
        trackingStepIndex: 1,
        createdAt: 'Just now',
        rated: false,
        rating: 0,
        feedback: '',
      };
      setOrders((prev) => [newOrder, ...prev]);
      setActiveOrderId(newId);
      setBuyerFlowStep('browse');
      setBuyerTab('orders');
      showToast(`Order #${newId} created successfully!`);
    }
  };

  const advanceTrackingStep = async (orderId) => {
    try {
      const updated = await api.advanceOrder(orderId);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      setApiStatus('connected');
    } catch {
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          const nextIdx = Math.min(7, o.trackingStepIndex + 1);
          const nextStatus = nextIdx === 7 ? 'Completed' : nextIdx >= 2 ? 'Confirmed' : o.status;
          return { ...o, trackingStepIndex: nextIdx, status: nextStatus };
        })
      );
    }
    showToast(`Order #${orderId} progressed to next stage`);
  };

  const submitOrderRating = async (orderId, rating, feedback) => {
    try {
      const updated = await api.rateOrder(orderId, rating, feedback);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      setApiStatus('connected');
    } catch {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, rated: true, rating, feedback } : o))
      );
    }
    showToast('Thank you! Feedback saved to farmer profile.');
  };

  // Collection Centre Actions
  const verifyDelivery = async (deliveryId) => {
    const target = deliveries.find((d) => d.id === deliveryId);
    if (!target || target.status === 'Received') return;
    try {
      const res = await api.verifyDelivery(deliveryId);
      setDeliveries(res.deliveries);
      setInventory(res.inventory);
      setApiStatus('connected');
      showToast(`${target.quantity} kg ${target.cropName} verified & stored in DB!`);
    } catch {
      setDeliveries((prev) =>
        prev.map((d) => (d.id === deliveryId ? { ...d, status: 'Received', eta: 'Verified Just Now' } : d))
      );
      setInventory((prev) => {
        const exists = prev.find((i) => i.cropId === target.cropId);
        if (exists) {
          return prev.map((i) =>
            i.cropId === target.cropId ? { ...i, quantity: i.quantity + target.quantity } : i
          );
        }
        return [
          ...prev,
          {
            id: `inv-${Date.now()}`,
            cropId: target.cropId,
            cropName: target.cropName,
            emoji: target.emoji,
            quantity: target.quantity,
            capacity: 5000,
            grade: 'Grade A',
          },
        ];
      });
      showToast(`${target.quantity} kg ${target.cropName} verified & added to inventory!`);
    }
  };

  const dispatchInventory = async (invId, amount = 250) => {
    try {
      const res = await api.dispatchInventory(invId, amount);
      setInventory(res.inventory);
      setApiStatus('connected');
    } catch {
      setInventory((prev) =>
        prev.map((i) =>
          i.id === invId ? { ...i, quantity: Math.max(0, i.quantity - amount) } : i
        )
      );
    }
    showToast(`Dispatched ${amount} kg from Collection Centre CC001`);
  };

  // Admin Actions
  const toggleUserVerified = async (userId) => {
    try {
      const updated = await api.toggleUserVerify(userId);
      setAdminUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      setApiStatus('connected');
    } catch {
      setAdminUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, verified: !u.verified } : u))
      );
    }
    showToast('User verification status updated');
  };

  const switchRoleQuick = (nextRole) => {
    if (viewMode === 'screens' || viewMode === 'translate') setViewMode('responsive');
    // Buyer Marketplace (Amazon-style results) is open for browsing; protected portals require valid credentials
    if (nextRole !== 'buyer' && !authUser) {
      setRole(nextRole);
      setStage('login');
      showToast(`Please sign in with ${nextRole.toUpperCase()} credentials to access this portal`, 'info');
      return;
    }
    if (authUser && nextRole !== 'buyer' && authUser.role !== 'admin' && authUser.role !== nextRole) {
      showToast(`Signed in as ${authUser.role.toUpperCase()} — sign in with ${nextRole.toUpperCase()} credentials to switch`, 'error');
      setStage('login');
      return;
    }
    setRole(nextRole);
    setStage('app');
    showToast(`Switched to ${nextRole.toUpperCase()} portal`, 'info');
  };

  const navigateByVoice = (target) => {
    if (!target) return;
    if (target.viewMode) {
      setViewMode(target.viewMode);
      showToast(`Navigated to ${target.label || target.viewMode}`);
      return;
    }
    if (target.stage) {
      if (viewMode === 'screens' || viewMode === 'translate') setViewMode('responsive');
      setStage(target.stage);
      showToast(`Navigated to ${target.label || target.stage}`);
      return;
    }
    if (viewMode === 'screens' || viewMode === 'translate') setViewMode('responsive');
    const nextRole = target.role || role;
    if (nextRole !== 'buyer' && !authUser) {
      setRole(nextRole);
      setStage('login');
      showToast(`Sign in with ${nextRole.toUpperCase()} credentials to open ${target.label || nextRole}`, 'info');
      return;
    }
    if (authUser && nextRole !== 'buyer' && authUser.role !== 'admin' && authUser.role !== nextRole) {
      showToast(`Signed in as ${authUser.role.toUpperCase()} — sign in with ${nextRole.toUpperCase()} credentials`, 'error');
      setStage('login');
      return;
    }
    setStage('app');
    if (target.role) setRole(target.role);

    if (nextRole === 'farmer' && target.tab) setFarmerTab(target.tab);
    if (nextRole === 'buyer') {
      if (target.tab) setBuyerTab(target.tab);
      if (target.flowStep) setBuyerFlowStep(target.flowStep);
    }
    if (nextRole === 'centre' && target.tab) setCentreTab(target.tab);
    if (nextRole === 'admin' && target.tab) setAdminTab(target.tab);

    showToast(`Voice Nav → ${target.label || `${nextRole} ${target.tab || ''}`}`);
  };

  // YOLO Produce Quality Inspection + MongoDB Photo Upload
  const runYoloQualityTest = async (payload) => {
    const res = await api.runYoloQualityTest({
      farmerName: authUser?.name || 'Ramesh Garu',
      location: authUser?.location || 'Vijayawada',
      ...payload,
    });
    if (res.qualityTests) setQualityTests(res.qualityTests);
    else if (res.report) setQualityTests((prev) => [res.report, ...prev]);
    showToast(
      `YOLO11 Verified: ${res.report.primaryCropName} • ${res.report.assignedGrade} (${res.report.freshnessScore}% fresh)`
    );
    return res.report;
  };

  const resetDemoData = async () => {
    localStorage.removeItem(STORAGE_KEY);
    setLang('en');
    setGoogleLang('en');
    setAuthUser(null);
    setAuthToken(null);
    setCart([]);
    setStage('splash');
    setRole('farmer');
    setFarmerTab('home');
    setBuyerTab('home');
    setCentreTab('home');
    setAdminTab('overview');
    try {
      const res = await api.resetDemo();
      setFarmerCrops(res.farmerCrops);
      setMarketplaceSupply(res.marketplaceSupply);
      setOrders(res.orders);
      setDeliveries(res.deliveries);
      setInventory(res.inventory);
      setAdminUsers(res.adminUsers);
      if (res.qualityTests) setQualityTests(res.qualityTests);
      setApiStatus('connected');
      showToast('Backend database restored to defaults', 'info');
    } catch {
      setFarmerCrops(INITIAL_FARMER_CROPS);
      setMarketplaceSupply(MARKETPLACE_SUPPLY);
      setOrders(INITIAL_ORDERS);
      setDeliveries(INITIAL_CENTRE_DELIVERIES);
      setInventory(INITIAL_CENTRE_INVENTORY);
      setAdminUsers(INITIAL_ADMIN_USERS);
      showToast('Demo data restored to defaults', 'info');
    }
  };

  return (
    <AppContext.Provider
      value={{
        apiStatus,
        geminiConfigured,
        syncFromBackend,
        lang,
        setLang,
        googleLang,
        changeLanguage,
        t,
        viewMode,
        setViewMode,
        stage,
        setStage,
        role,
        setRole,
        phone,
        setPhone,
        authUser,
        authToken,
        loginWithCredentials,
        registerAccount,
        logout,
        cart,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        sendLoginOtp,
        verifyLoginOtp,
        farmerTab,
        setFarmerTab,
        buyerTab,
        setBuyerTab,
        centreTab,
        setCentreTab,
        adminTab,
        setAdminTab,
        farmerCrops,
        addFarmerCrop,
        updateFarmerCrop,
        deleteFarmerCrop,
        orders,
        updateOrderStatus,
        createBuyerOrder,
        advanceTrackingStep,
        submitOrderRating,
        deliveries,
        verifyDelivery,
        inventory,
        dispatchInventory,
        adminUsers,
        toggleUserVerified,
        buyerRequirement,
        setBuyerRequirement,
        buyerFlowStep,
        setBuyerFlowStep,
        selectedSupplyIds,
        setSelectedSupplyIds,
        activeOrderId,
        setActiveOrderId,
        allMarketplaceSupply,
        qualityTests,
        runYoloQualityTest,
        switchRoleQuick,
        navigateByVoice,
        resetDemoData,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
