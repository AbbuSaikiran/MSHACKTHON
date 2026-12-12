import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  CheckCircle2,
  ClipboardList,
  Database,
  Edit3,
  Globe,
  IndianRupee,
  MapPin,
  Mic,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  ScanSearch,
  Sparkles,
  Sprout,
  Sun,
  Trash2,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BUYER_DEMAND_NEAR_FARMER, CROP_CATALOG } from '../data/mockData';
import { api } from '../services/api';
import { VoiceAssistantView } from './VoiceAssistantView';
import { CropImage } from './CropImage';
import { YoloQualityLab } from './YoloQualityLab';
import { SUPPORTED_LANGUAGES } from './GoogleTranslateWidget';

export function FarmerPortal() {
  const {
    t,
    googleLang,
    changeLanguage,
    farmerTab,
    setFarmerTab,
    farmerCrops,
    addFarmerCrop,
    updateFarmerCrop,
    deleteFarmerCrop,
    orders,
    updateOrderStatus,
    switchRoleQuick,
    resetDemoData,
    phone,
    authUser,
    runYoloQualityTest,
    showToast,
  } = useApp();

  const farmerDisplayName = authUser?.name || 'Ramesh Garu';
  const farmerLocation = authUser?.location || 'Vijayawada';
  const farmerPhone = authUser?.phone || phone;
  const farmerInitials = farmerDisplayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || 'RG';

  const [orderFilter, setOrderFilter] = useState('Pending');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCrop, setEditingCrop] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [testingYoloModal, setTestingYoloModal] = useState(false);
  const [mongoImages, setMongoImages] = useState([]);
  const [newCropForm, setNewCropForm] = useState({
    cropId: 'tomato',
    quantity: 500,
    price: 18,
    location: farmerLocation,
    harvestDate: '12 Nov 2026',
    grade: 'Grade A',
    image: '',
  });
  const modalPhotoRef = useRef(null);

  const loadMongoGallery = async () => {
    try {
      const res = await api.listCropImages();
      if (res?.images) setMongoImages(res.images);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    if (showAddModal) loadMongoGallery();
  }, [showAddModal]);

  const handleModalPhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      setUploadingPhoto(true);
      try {
        const res = await api.uploadCropImage({
          imageBase64: reader.result,
          mimeType: file.type,
          cropId: newCropForm.cropId,
          cropName: CROP_CATALOG.find((c) => c.id === newCropForm.cropId)?.name || 'Crop Photo',
          uploadedBy: farmerDisplayName,
        });
        setNewCropForm((prev) => ({ ...prev, image: res.url }));
        showToast('Photo saved directly to MongoDB!');
        loadMongoGallery();
      } catch (err) {
        showToast(err?.message || 'Photo upload failed', 'error');
      } finally {
        setUploadingPhoto(false);
        e.target.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRunYoloInModal = async () => {
    setTestingYoloModal(true);
    try {
      let report;
      if (newCropForm.image && newCropForm.image.startsWith('/api/images/')) {
        const resp = await fetch(newCropForm.image);
        const blob = await resp.blob();
        const base64 = await new Promise((resolve) => {
          const r = new FileReader();
          r.onload = () => resolve(r.result);
          r.readAsDataURL(blob);
        });
        report = await runYoloQualityTest({
          imageBase64: base64,
          mimeType: blob.type || 'image/jpeg',
          cropHint: newCropForm.cropId,
          imageUrl: newCropForm.image,
        });
      } else {
        report = await runYoloQualityTest({
          sampleCropId: newCropForm.cropId,
          cropHint: newCropForm.cropId,
        });
      }
      setNewCropForm((prev) => ({
        ...prev,
        cropId: report.primaryCropId || prev.cropId,
        grade: report.assignedGrade || prev.grade,
        price: report.suggestedPricePerKg || prev.price,
        image: prev.image || report.imageUrl,
      }));
    } catch (err) {
      showToast(err?.message || 'YOLO quality check failed', 'error');
    } finally {
      setTestingYoloModal(false);
    }
  };

  const pendingOrdersCount = orders.filter((o) => o.status === 'Pending').length;
  const activeCropsCount = farmerCrops.filter((c) => c.status === 'Active').length;
  const totalEarnings = orders
    .filter((o) => o.status === 'Completed' || o.status === 'Confirmed')
    .reduce((acc, o) => acc + o.totalAmount, 13500);

  const handleManualAdd = (e) => {
    e.preventDefault();
    const cat = CROP_CATALOG.find((c) => c.id === newCropForm.cropId) || CROP_CATALOG[0];
    addFarmerCrop({
      cropId: cat.id,
      name: cat.name,
      teName: cat.teName,
      emoji: cat.emoji,
      category: cat.category,
      quantity: Number(newCropForm.quantity),
      unit: 'kg',
      price: Number(newCropForm.price),
      location: newCropForm.location,
      harvestDate: newCropForm.harvestDate,
      grade: newCropForm.grade || 'Grade A',
      image: newCropForm.image || null,
    });
    setShowAddModal(false);
    setFarmerTab('crops');
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* HOME DASHBOARD */}
      {farmerTab === 'home' && (
        <>
          {/* Greeting Header Card */}
          <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#167A43] to-[#39A96B] text-white flex items-center justify-center font-extrabold text-xl shadow-sm shrink-0">
                {farmerInitials}
              </div>
              <div>
                <p className="text-xs text-[#5C6B5C] font-medium">{t.goodMorning}</p>
                <h2 className="text-xl font-extrabold text-[#202820]">{farmerDisplayName} 👋</h2>
                <p className="text-xs text-[#167A43] font-semibold flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {farmerLocation}, Andhra Pradesh
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => setFarmerTab('quality')}
                className="px-4 py-3 rounded-2xl bg-[#F7F9F5] hover:bg-[#EAF6EE] border border-[#E2EBE0] text-[#167A43] font-bold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer"
              >
                <ScanSearch className="w-4 h-4" />
                YOLO Quality Test
              </button>
              <button
                onClick={() => setFarmerTab('voice')}
                className="px-4 py-3 rounded-2xl bg-[#EAF6EE] hover:bg-[#d8efe0] text-[#167A43] font-bold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                Voice AI
              </button>
              <button
                onClick={() => setShowAddModal(true)}
                className="flex-1 sm:flex-initial px-4 py-3 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#167A43]/20 flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {t.addYourCrop.replace('+ ', '')}
              </button>
            </div>
          </div>

          {/* Quick 6-Tile Feature Grid (Matches Mockup #6) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <button
              onClick={() => setFarmerTab('crops')}
              className="bg-white hover:border-[#39A96B] rounded-2xl border border-[#E2EBE0] p-4 text-left transition cursor-pointer shadow-xs"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#167A43] flex items-center justify-center mb-2.5">
                <Sprout className="w-5 h-5" />
              </div>
              <div className="text-xs font-semibold text-[#5C6B5C]">{t.myCrops}</div>
              <div className="text-lg font-extrabold text-[#202820] mt-0.5">
                {farmerCrops.length} <span className="text-xs font-semibold text-[#39A96B]">({activeCropsCount} active)</span>
              </div>
            </button>

            <button
              onClick={() => setFarmerTab('orders')}
              className="bg-white hover:border-[#39A96B] rounded-2xl border border-[#E2EBE0] p-4 text-left transition cursor-pointer shadow-xs"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-2.5">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div className="text-xs font-semibold text-[#5C6B5C]">{t.orders}</div>
              <div className="text-lg font-extrabold text-[#202820] mt-0.5">
                {orders.length} <span className="text-xs font-semibold text-amber-600">({pendingOrdersCount} new)</span>
              </div>
            </button>

            <div className="bg-white rounded-2xl border border-[#E2EBE0] p-4 text-left shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#167A43] flex items-center justify-center mb-2.5">
                <IndianRupee className="w-5 h-5" />
              </div>
              <div className="text-xs font-semibold text-[#5C6B5C]">{t.earnings}</div>
              <div className="text-lg font-extrabold text-[#167A43] mt-0.5">
                ₹{totalEarnings.toLocaleString()}
              </div>
            </div>

            <button
              onClick={() => {
                const el = document.getElementById('buyer-demand-section');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="bg-white hover:border-[#39A96B] rounded-2xl border border-[#E2EBE0] p-4 text-left transition cursor-pointer shadow-xs"
            >
              <div className="w-10 h-10 rounded-xl bg-yellow-50 text-amber-700 flex items-center justify-center mb-2.5">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div className="text-xs font-semibold text-[#5C6B5C]">{t.marketDemand}</div>
              <div className="text-sm font-extrabold text-[#202820] mt-1">High in Vijayawada</div>
            </button>

            <div className="bg-white rounded-2xl border border-[#E2EBE0] p-4 text-left shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center mb-2.5">
                <Sun className="w-5 h-5" />
              </div>
              <div className="text-xs font-semibold text-[#5C6B5C]">{t.weather}</div>
              <div className="text-lg font-extrabold text-[#202820] mt-0.5">32°C Sunny</div>
            </div>

            <button
              onClick={() => setFarmerTab('voice')}
              className="bg-[#EAF6EE] hover:bg-[#d8efe0] rounded-2xl border border-[#39A96B]/40 p-4 text-left transition cursor-pointer shadow-xs"
            >
              <div className="w-10 h-10 rounded-xl bg-[#167A43] text-white flex items-center justify-center mb-2.5">
                <Mic className="w-5 h-5" />
              </div>
              <div className="text-xs font-semibold text-[#167A43]">{t.helpVoice}</div>
              <div className="text-sm font-extrabold text-[#202820] mt-1">Speak Telugu</div>
            </button>
          </div>

          {/* Buyer Demand Near You */}
          <div id="buyer-demand-section" className="bg-white rounded-3xl border border-[#E2EBE0] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base text-[#202820]">{t.buyerDemandNearYou}</h3>
                <p className="text-xs text-[#5C6B5C]">Direct wholesale requirements within 25 km</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#EAF6EE] text-[#167A43] text-xs font-bold">
                Live Demand
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {BUYER_DEMAND_NEAR_FARMER.map((dem) => (
                <div
                  key={dem.id}
                  className="p-4 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <CropImage
                        cropId={dem.cropId}
                        emoji={dem.emoji}
                        alt={dem.cropName}
                        className="w-11 h-11 rounded-xl border border-[#E2EBE0]"
                      />
                      <div>
                        <div className="font-extrabold text-sm text-[#202820]">
                          {dem.cropName} ({dem.teName})
                        </div>
                        <div className="text-xs text-[#5C6B5C]">
                          {dem.buyerName} • {dem.location}
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#F4B942]/25 text-amber-900 text-[10px] font-bold shrink-0">
                      {dem.urgency}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#E2EBE0] text-xs">
                    <div>
                      <span className="text-[#5C6B5C]">Need:</span>{' '}
                      <strong className="text-[#202820]">{dem.quantity.toLocaleString()} kg</strong>
                    </div>
                    <div>
                      <span className="text-[#5C6B5C]">Target:</span>{' '}
                      <strong className="text-[#167A43]">₹{dem.targetPrice}/kg</strong>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setNewCropForm({
                        cropId: dem.cropId,
                        quantity: Math.min(dem.quantity, 500),
                        price: dem.targetPrice,
                        location: dem.location,
                        harvestDate: '12 Nov 2026',
                      });
                      setShowAddModal(true);
                    }}
                    className="w-full py-2 rounded-xl bg-white hover:bg-[#167A43] hover:text-white border border-[#167A43]/30 text-[#167A43] font-bold text-xs transition cursor-pointer"
                  >
                    Offer My Crop
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* MY CROPS MANAGEMENT */}
      {farmerTab === 'crops' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-[#202820]">
                {t.myCrops} <span className="text-sm font-medium text-[#5C6B5C]">(నా పంటలు)</span>
              </h2>
              <p className="text-xs text-[#5C6B5C]">Manage your active listings and prices</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFarmerTab('voice')}
                className="px-3.5 py-2.5 rounded-xl bg-[#EAF6EE] text-[#167A43] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                Voice Add
              </button>
              <button
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2.5 rounded-xl bg-[#167A43] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Crop
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {farmerCrops.map((crop) => (
              <div
                key={crop.id}
                className="bg-white rounded-3xl border border-[#E2EBE0] p-4 shadow-xs flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <CropImage
                      cropId={crop.cropId}
                      image={crop.image}
                      emoji={crop.emoji}
                      alt={crop.name}
                      className="w-14 h-14 rounded-2xl border border-[#E2EBE0]"
                    />
                    <div>
                      <h3 className="font-extrabold text-base text-[#202820]">
                        {crop.name} <span className="text-xs text-[#5C6B5C]">({crop.teName})</span>
                      </h3>
                      <p className="text-sm font-bold text-[#167A43]">
                        {crop.quantity} {crop.unit} • ₹{crop.price}/{crop.unit}
                      </p>
                      <p className="text-[11px] text-[#5C6B5C] mt-0.5">
                        {crop.location} • {crop.grade || 'Grade A'} • {crop.harvestDate}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                      crop.status === 'Active'
                        ? 'bg-[#EAF6EE] text-[#167A43]'
                        : crop.status === 'In Review'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {crop.status}
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#F0F4EE]">
                  <button
                    onClick={() => setEditingCrop(crop)}
                    className="flex-1 py-2 rounded-xl bg-[#F7F9F5] hover:bg-[#EAF6EE] text-[#202820] font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={() =>
                      updateFarmerCrop(crop.id, {
                        status: crop.status === 'Active' ? 'Paused' : 'Active',
                      })
                    }
                    className="flex-1 py-2 rounded-xl bg-[#F7F9F5] hover:bg-[#EAF6EE] text-[#167A43] font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer"
                  >
                    {crop.status === 'Active' ? (
                      <>
                        <PauseCircle className="w-3.5 h-3.5" /> Pause
                      </>
                    ) : (
                      <>
                        <PlayCircle className="w-3.5 h-3.5" /> Activate
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => deleteFarmerCrop(crop.id)}
                    className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 transition cursor-pointer"
                    aria-label="Delete Crop"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI VOICE ASSISTANT */}
      {farmerTab === 'voice' && <VoiceAssistantView mode="farmer" />}

      {/* YOLO11 QUALITY TESTING LAB */}
      {farmerTab === 'quality' && (
        <YoloQualityLab
          onApplyToListing={(report) => {
            setNewCropForm({
              cropId: report.primaryCropId || 'tomato',
              quantity: 500,
              price: report.suggestedPricePerKg || 18,
              location: farmerLocation,
              harvestDate: '12 Nov 2026',
              grade: report.assignedGrade || 'Grade A',
              image: report.imageUrl || '',
            });
            setShowAddModal(true);
          }}
        />
      )}

      {/* FARMER ORDERS */}
      {farmerTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-[#202820]">
                My {t.orders} <span className="text-sm font-medium text-[#5C6B5C]">(ఆర్డర్లు)</span>
              </h2>
              <p className="text-xs text-[#5C6B5C]">Confirm buyer orders & schedule collection centre drop-off</p>
            </div>
            <div className="inline-flex bg-white p-1 rounded-2xl border border-[#E2EBE0]">
              {['Pending', 'Confirmed', 'Completed'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setOrderFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    orderFilter === tab ? 'bg-[#167A43] text-white' : 'text-[#5C6B5C] hover:text-[#202820]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {orders
              .filter((o) => o.status === orderFilter)
              .map((order) => (
                <div key={order.id} className="bg-white rounded-3xl border border-[#E2EBE0] p-4 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <CropImage
                        cropId={order.cropId}
                        emoji={order.emoji}
                        alt={order.cropName}
                        className="w-12 h-12 rounded-2xl border border-[#E2EBE0]"
                      />
                      <div>
                        <div className="text-xs font-bold text-[#167A43]">#{order.id}</div>
                        <div className="font-extrabold text-sm text-[#202820]">
                          {order.cropName} - {order.quantity.toLocaleString()} kg
                        </div>
                        <div className="text-xs text-[#5C6B5C]">Buyer: {order.buyerName}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-sm text-[#202820]">
                        ₹{order.totalAmount.toLocaleString()}
                      </div>
                      <span
                        className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          order.status === 'Pending'
                            ? 'bg-amber-100 text-amber-800'
                            : order.status === 'Confirmed'
                            ? 'bg-[#EAF6EE] text-[#167A43]'
                            : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                  </div>

                  {order.status === 'Pending' && (
                    <div className="flex gap-2 pt-2 border-t border-[#F0F4EE]">
                      <button
                        onClick={() => updateOrderStatus(order.id, 'Confirmed', 3)}
                        className="flex-1 py-2.5 rounded-xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Accept & Confirm
                      </button>
                    </div>
                  )}
                  {order.status === 'Confirmed' && (
                    <div className="flex gap-2 pt-2 border-t border-[#F0F4EE]">
                      <button
                        onClick={() => updateOrderStatus(order.id, 'Completed', 7)}
                        className="flex-1 py-2.5 rounded-xl bg-[#39A96B] hover:bg-[#167A43] text-white font-bold text-xs transition cursor-pointer"
                      >
                        Mark Delivered to Hub ({order.centreId})
                      </button>
                    </div>
                  )}
                </div>
              ))}
            {orders.filter((o) => o.status === orderFilter).length === 0 && (
              <div className="col-span-full bg-white rounded-3xl border border-[#E2EBE0] p-8 text-center text-sm text-[#5C6B5C]">
                No {orderFilter.toLowerCase()} orders right now.
              </div>
            )}
          </div>
        </div>
      )}

      {/* PROFILE */}
      {farmerTab === 'profile' && (
        <div className="max-w-lg mx-auto bg-white rounded-3xl border border-[#E2EBE0] p-6 space-y-5 shadow-xs">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#167A43] text-white flex items-center justify-center">
              <User className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-[#202820]">{farmerDisplayName}</h3>
              <p className="text-xs text-[#5C6B5C]">Verified Farmer • +91 {farmerPhone}</p>
              <p className="text-xs text-[#167A43] font-semibold mt-0.5">{farmerLocation} Hub (CC001)</p>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#F0F4EE]">
            <div className="w-full p-3.5 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex items-center justify-between gap-3 text-sm font-bold">
              <span className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#167A43]" />
                Google Translate
              </span>
              <select
                value={googleLang}
                onChange={(e) => changeLanguage(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#E2EBE0] text-xs font-bold text-[#167A43] outline-none cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.native} ({item.name})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => switchRoleQuick('buyer')}
              className="w-full p-3.5 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex items-center justify-between text-sm font-bold cursor-pointer"
            >
              <span>Switch to Buyer Portal</span>
              <span className="text-[#167A43]">Open →</span>
            </button>

            <button
              onClick={resetDemoData}
              className="w-full p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center gap-2 text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Demo Data
            </button>
          </div>
        </div>
      )}

      {/* ADD CROP MODAL (Portaled + MongoDB Photo Upload + YOLO Auto-Grading) */}
      {showAddModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleManualAdd}
              className="w-full max-w-lg max-h-[92dvh] overflow-y-auto bg-white rounded-3xl p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-lg text-[#202820]">Add Crop Listing</h3>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="w-8 h-8 rounded-full bg-[#F7F9F5] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Photo Upload + Easy MongoDB Image Retrieval */}
              <div className="p-3.5 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#202820] flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-[#167A43]" />
                    Product Photo (Saved in MongoDB)
                  </span>
                  <button
                    type="button"
                    onClick={handleRunYoloInModal}
                    disabled={testingYoloModal}
                    className="px-2.5 py-1 rounded-xl bg-[#0B4D25] hover:bg-[#167A43] text-[#F4B942] text-[11px] font-extrabold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    {testingYoloModal ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3" />
                    )}
                    {testingYoloModal ? 'Testing...' : 'YOLO Quality Check'}
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <CropImage
                    cropId={newCropForm.cropId}
                    image={newCropForm.image || null}
                    alt="Preview crop"
                    className="w-20 h-20 rounded-2xl border border-[#E2EBE0]"
                  />
                  <div className="flex-1 space-y-2">
                    <input
                      ref={modalPhotoRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleModalPhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => modalPhotoRef.current?.click()}
                      className="w-full py-2 px-3 rounded-xl bg-white hover:bg-[#EAF6EE] border border-[#39A96B]/50 text-[#167A43] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      {uploadingPhoto ? 'Saving to MongoDB...' : 'Upload / Camera Photo'}
                    </button>
                    {newCropForm.image ? (
                      <div className="text-[10px] font-bold text-[#167A43] truncate">
                        ✓ Saved in MongoDB: {newCropForm.image}
                      </div>
                    ) : (
                      <div className="text-[10px] text-[#5C6B5C]">
                        Or auto-uses verified {newCropForm.cropId} photo if left default
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#E2EBE0]">
                  <div className="flex items-center justify-between">
                    <div className="text-[10px] font-extrabold text-[#5C6B5C] uppercase flex items-center gap-1">
                      <Database className="w-3 h-3 text-[#167A43]" />
                      Easy Pick from MongoDB ({mongoImages.length})
                    </div>
                    <button
                      type="button"
                      onClick={loadMongoGallery}
                      className="text-[10px] font-bold text-[#167A43] hover:underline cursor-pointer"
                    >
                      Refresh
                    </button>
                  </div>
                  {mongoImages.length > 0 ? (
                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
                      {mongoImages.map((imgDoc) => (
                        <button
                          key={imgDoc.id}
                          type="button"
                          onClick={() =>
                            setNewCropForm((prev) => ({
                              ...prev,
                              image: imgDoc.url,
                            }))
                          }
                          className={`shrink-0 w-12 h-12 rounded-xl overflow-hidden border-2 cursor-pointer ${
                            newCropForm.image === imgDoc.url
                              ? 'border-[#167A43] ring-2 ring-[#39A96B]/40'
                              : 'border-[#E2EBE0]'
                          }`}
                          title={`Select ${imgDoc.cropName} from MongoDB`}
                        >
                          <img
                            src={imgDoc.url}
                            alt={imgDoc.cropName}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-[#5C6B5C]">
                      Upload a photo above to store it in MongoDB for 1-click reuse.
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#5C6B5C]">Select Crop</label>
                    <select
                      value={newCropForm.cropId}
                      onChange={(e) => {
                        const c = CROP_CATALOG.find((item) => item.id === e.target.value);
                        setNewCropForm({
                          ...newCropForm,
                          cropId: e.target.value,
                          price: c ? c.avgPrice : newCropForm.price,
                        });
                      }}
                      className="w-full mt-1 px-3 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-sm font-bold"
                    >
                      {CROP_CATALOG.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.emoji} {c.name} ({c.teName})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#5C6B5C]">Quality Grade</label>
                    <select
                      value={newCropForm.grade}
                      onChange={(e) => setNewCropForm({ ...newCropForm, grade: e.target.value })}
                      className="w-full mt-1 px-3 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-sm font-bold"
                    >
                      <option value="Export">Export (YOLO Top)</option>
                      <option value="Grade A">Grade A</option>
                      <option value="Grade B">Grade B</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#5C6B5C]">Quantity (kg)</label>
                    <input
                      type="number"
                      required
                      min="10"
                      value={newCropForm.quantity}
                      onChange={(e) => setNewCropForm({ ...newCropForm, quantity: e.target.value })}
                      className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#5C6B5C]">Expected Price (₹/kg)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={newCropForm.price}
                      onChange={(e) => setNewCropForm({ ...newCropForm, price: e.target.value })}
                      className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-sm font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#5C6B5C]">Farm Location</label>
                  <input
                    type="text"
                    required
                    value={newCropForm.location}
                    onChange={(e) => setNewCropForm({ ...newCropForm, location: e.target.value })}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-sm font-bold"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-sm cursor-pointer"
              >
                Publish Crop Listing
              </button>
            </form>
          </div>,
          document.body
        )}

      {/* EDIT CROP MODAL */}
      {editingCrop && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4 shadow-2xl animate-fade-up">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-[#202820]">
                Edit {editingCrop.emoji} {editingCrop.name}
              </h3>
              <button
                onClick={() => setEditingCrop(null)}
                className="w-8 h-8 rounded-full bg-[#F7F9F5] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-[#5C6B5C]">Quantity (kg)</label>
                <input
                  type="number"
                  value={editingCrop.quantity}
                  onChange={(e) => setEditingCrop({ ...editingCrop, quantity: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#5C6B5C]">Price (₹/kg)</label>
                <input
                  type="number"
                  value={editingCrop.price}
                  onChange={(e) => setEditingCrop({ ...editingCrop, price: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-sm font-bold"
                />
              </div>
            </div>
            <button
              onClick={() => {
                updateFarmerCrop(editingCrop.id, {
                  quantity: editingCrop.quantity,
                  price: editingCrop.price,
                });
                setEditingCrop(null);
              }}
              className="w-full py-3 rounded-2xl bg-[#167A43] text-white font-bold text-sm cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
