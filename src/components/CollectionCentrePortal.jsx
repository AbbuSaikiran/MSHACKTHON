import React from 'react';
import {
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Package,
  QrCode,
  Send,
  Truck,
  Warehouse,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CropImage } from './CropImage';
import { YoloQualityLab } from './YoloQualityLab';

export function CollectionCentrePortal() {
  const { centreTab, setCentreTab, deliveries, verifyDelivery, inventory, dispatchInventory, orders } =
    useApp();

  const totalInventoryKg = inventory.reduce((sum, i) => sum + i.quantity, 0);
  const pendingCount = deliveries.filter((d) => d.status === 'Pending').length;
  const receivedTodayKg = deliveries
    .filter((d) => d.status === 'Received')
    .reduce((sum, d) => sum + d.quantity, 4000);

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Centre Header */}
      <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#167A43] text-white flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#167A43]">Collection Centre • ID: CC001</div>
            <h2 className="text-xl font-extrabold text-[#202820]">Vijayawada Centre</h2>
          </div>
        </div>

        <div className="inline-flex bg-[#F7F9F5] p-1 rounded-2xl border border-[#E2EBE0]">
          {[
            { id: 'home', label: 'Overview' },
            { id: 'receiving', label: `Receiving (${pendingCount})` },
            { id: 'inventory', label: 'Inventory' },
            { id: 'quality', label: 'YOLO QC' },
            { id: 'orders', label: 'Dispatches' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setCentreTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                centreTab === tab.id ? 'bg-[#167A43] text-white' : 'text-[#5C6B5C]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* OVERVIEW (#14 / #19) */}
      {centreTab === 'home' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-2xl border border-[#E2EBE0] p-4 shadow-xs">
              <div className="text-xs font-semibold text-[#5C6B5C]">Today's Receipts</div>
              <div className="text-2xl font-extrabold text-[#202820] mt-1">
                {receivedTodayKg.toLocaleString()} kg
              </div>
              <span className="text-[11px] font-bold text-[#39A96B]">Verified quality</span>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2EBE0] p-4 shadow-xs">
              <div className="text-xs font-semibold text-[#5C6B5C]">Current Inventory</div>
              <div className="text-2xl font-extrabold text-[#167A43] mt-1">
                {totalInventoryKg.toLocaleString()} kg
              </div>
              <span className="text-[11px] font-bold text-[#5C6B5C]">{inventory.length} active crops</span>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2EBE0] p-4 shadow-xs">
              <div className="text-xs font-semibold text-[#5C6B5C]">Pending Collection</div>
              <div className="text-2xl font-extrabold text-amber-600 mt-1">{pendingCount}</div>
              <span className="text-[11px] font-bold text-[#5C6B5C]">Incoming farmers</span>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2EBE0] p-4 shadow-xs">
              <div className="text-xs font-semibold text-[#5C6B5C]">Active Dispatches</div>
              <div className="text-2xl font-extrabold text-[#202820] mt-1">{orders.length}</div>
              <span className="text-[11px] font-bold text-[#39A96B]">On schedule</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Recent Incoming Deliveries */}
            <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 space-y-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-base text-[#202820]">Recent Incoming Deliveries</h3>
                <button
                  onClick={() => setCentreTab('receiving')}
                  className="text-xs font-bold text-[#167A43] cursor-pointer"
                >
                  View All →
                </button>
              </div>
              {deliveries.map((del) => (
                <div
                  key={del.id}
                  className="p-3.5 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <CropImage
                      cropId={del.cropId}
                      emoji={del.emoji}
                      alt={del.cropName}
                      className="w-11 h-11 rounded-xl border border-[#E2EBE0]"
                    />
                    <div>
                      <div className="font-extrabold text-sm text-[#202820]">{del.cropName}</div>
                      <div className="text-xs text-[#5C6B5C]">
                        {del.farmerName} • {del.quantity.toLocaleString()} kg
                      </div>
                    </div>
                  </div>
                  {del.status === 'Received' ? (
                    <span className="px-2.5 py-1 rounded-full bg-[#EAF6EE] text-[#167A43] text-xs font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Received
                    </span>
                  ) : (
                    <button
                      onClick={() => verifyDelivery(del.id)}
                      className="px-3 py-1.5 rounded-xl bg-[#167A43] text-white text-xs font-bold cursor-pointer"
                    >
                      Verify & Add
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Quick Inventory Summary */}
            <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 space-y-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-base text-[#202820]">Current Stock Snapshot</h3>
                <button
                  onClick={() => setCentreTab('inventory')}
                  className="text-xs font-bold text-[#167A43] cursor-pointer"
                >
                  Manage Stock →
                </button>
              </div>
              {inventory.map((item) => {
                const pct = Math.min(100, Math.round((item.quantity / item.capacity) * 100));
                return (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1.5">
                        <span>{item.emoji}</span> {item.cropName}
                      </span>
                      <span className="text-[#167A43]">{item.quantity.toLocaleString()} kg</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F0F4EE] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#39A96B] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* YOLO QUALITY CHECK FOR HUB */}
      {centreTab === 'quality' && <YoloQualityLab />}

      {/* RECEIVING CROPS (#20) */}
      {centreTab === 'receiving' && (
        <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-lg text-[#202820]">Incoming Deliveries</h3>
              <p className="text-xs text-[#5C6B5C]">Inspect produce quality and add directly to centre stock</p>
            </div>
            <span className="px-3 py-1.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-xs font-bold flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-[#167A43]" /> Lot Scan Ready
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {deliveries.map((del) => (
              <div
                key={del.id}
                className="p-4 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <CropImage
                      cropId={del.cropId}
                      emoji={del.emoji}
                      alt={del.cropName}
                      className="w-12 h-12 rounded-xl border border-[#E2EBE0]"
                    />
                    <div>
                      <div className="text-xs font-bold text-[#167A43]">{del.id} • Order #{del.orderId}</div>
                      <div className="font-extrabold text-base text-[#202820]">{del.farmerName}</div>
                      <div className="text-xs text-[#5C6B5C]">
                        {del.cropName} — {del.quantity.toLocaleString()} kg • {del.eta}
                      </div>
                    </div>
                  </div>
                </div>
                {del.status === 'Pending' ? (
                  <button
                    onClick={() => verifyDelivery(del.id)}
                    className="w-full py-2.5 rounded-xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    Verify Grade A & Add to Inventory
                  </button>
                ) : (
                  <div className="py-2 rounded-xl bg-[#EAF6EE] text-[#167A43] font-bold text-xs text-center">
                    ✓ Verified & Stocked
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* INVENTORY MANAGEMENT (#21) */}
      {centreTab === 'inventory' && (
        <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2">
            <Warehouse className="w-5 h-5 text-[#167A43]" />
            <h3 className="font-extrabold text-lg text-[#202820]">Inventory Management (Current Stock)</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {inventory.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <CropImage
                    cropId={item.cropId}
                    emoji={item.emoji}
                    alt={item.cropName}
                    className="w-12 h-12 rounded-xl border border-[#E2EBE0]"
                  />
                  <div>
                    <div className="font-extrabold text-base text-[#202820]">{item.cropName}</div>
                    <div className="text-sm font-bold text-[#167A43]">
                      {item.quantity.toLocaleString()} kg
                    </div>
                    <div className="text-[11px] text-[#5C6B5C]">{item.grade} • Bay A</div>
                  </div>
                </div>
                <button
                  onClick={() => dispatchInventory(item.id, 250)}
                  disabled={item.quantity < 250}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#167A43] hover:text-white border border-[#167A43]/30 text-[#167A43] font-bold text-xs flex items-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Dispatch 250 kg
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DISPATCH ORDERS */}
      {centreTab === 'orders' && (
        <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 space-y-3.5 shadow-xs">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-[#167A43]" />
            <h3 className="font-extrabold text-lg text-[#202820]">Outbound Buyer Dispatches</h3>
          </div>
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="p-4 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <Package className="w-5 h-5 text-[#167A43]" />
                <div>
                  <div className="font-extrabold text-sm text-[#202820]">
                    #{ord.id} • {ord.cropName} ({ord.quantity.toLocaleString()} kg)
                  </div>
                  <div className="text-xs text-[#5C6B5C]">
                    Buyer: {ord.buyerName} • {ord.location}
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#EAF6EE] text-[#167A43] text-xs font-bold">
                {ord.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
