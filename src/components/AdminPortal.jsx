import React, { useState } from 'react';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Tractor,
  TrendingUp,
  Users,
  Warehouse,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CropImage } from './CropImage';
import { ADMIN_SUPPLY_DEMAND_7D } from '../data/mockData';

export function AdminPortal() {
  const { adminTab, setAdminTab, adminUsers, toggleUserVerified, farmerCrops, orders } = useApp();
  const [userFilter, setUserFilter] = useState('All');

  const normalizedRoleMatch = (userRole = '', filterKey = 'All') => {
    if (filterKey === 'All') return true;
    const r = String(userRole).toLowerCase();
    if (filterKey === 'centre') return r === 'centre' || r === 'collection centre';
    return r === filterKey.toLowerCase();
  };

  const filteredUsers = adminUsers.filter((u) => normalizedRoleMatch(u.role, userFilter));

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Admin Header + Tabs (#15 / #22) */}
      <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#0B4D25] text-[#F4B942] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#167A43]">PANTA SETU CONTROL TOWER</div>
            <h2 className="text-xl font-extrabold text-[#202820]">Admin Dashboard</h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-[#F7F9F5] p-1 rounded-2xl border border-[#E2EBE0]">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'users', label: 'Users' },
            { id: 'crops', label: 'Crops' },
            { id: 'orders', label: 'Orders' },
            { id: 'reports', label: 'Value Chain' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setAdminTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                adminTab === tab.id ? 'bg-[#167A43] text-white' : 'text-[#5C6B5C]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* OVERVIEW + ANALYTICS CHART (#22 / #23) */}
      {adminTab === 'overview' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total Users', value: '4,862', sub: '+12% growth', accent: 'text-[#167A43]' },
              { label: 'Farmers', value: '2,840', sub: '58% share', accent: 'text-[#202820]' },
              { label: 'Buyers', value: '1,512', sub: 'Wholesale & Retail', accent: 'text-[#202820]' },
              { label: 'Active Orders', value: String(365 + orders.length), sub: 'Live tracking', accent: 'text-amber-600' },
              { label: 'Total Volume', value: '126.5 Tons', sub: 'This month', accent: 'text-[#167A43]' },
              { label: 'Total Value', value: '₹24.8 Lakh', sub: 'Direct to farmers', accent: 'text-[#167A43]' },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white rounded-2xl border border-[#E2EBE0] p-4 shadow-xs">
                <div className="text-[11px] font-bold text-[#5C6B5C]">{kpi.label}</div>
                <div className={`text-xl font-extrabold mt-1 ${kpi.accent}`}>{kpi.value}</div>
                <div className="text-[11px] text-[#39A96B] font-semibold mt-0.5">{kpi.sub}</div>
              </div>
            ))}
          </div>

          {/* Supply vs Demand Chart (Last 7 Days) */}
          <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base text-[#202820] flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-[#167A43]" />
                  Supply vs Demand (Last 7 Days)
                </h3>
                <p className="text-xs text-[#5C6B5C]">Metric tons matched across Vijayawada & Guntur hubs</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-bold">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#167A43]" /> Supply (Tons)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#F4B942]" /> Demand (Tons)
                </span>
              </div>
            </div>

            <div className="h-52 pt-4 flex items-end justify-between gap-2 sm:gap-5 border-b border-[#E2EBE0] pb-2">
              {ADMIN_SUPPLY_DEMAND_7D.map((d) => {
                const maxVal = 40;
                const supplyH = Math.round((d.supply / maxVal) * 100);
                const demandH = Math.round((d.demand / maxVal) * 100);
                return (
                  <div key={d.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                    <div className="w-full flex items-end justify-center gap-1.5 h-full">
                      <div
                        title={`Supply: ${d.supply} Tons`}
                        style={{ height: `${supplyH}%` }}
                        className="w-3.5 sm:w-6 rounded-t-lg bg-[#167A43] group-hover:bg-[#39A96B] transition-all"
                      />
                      <div
                        title={`Demand: ${d.demand} Tons`}
                        style={{ height: `${demandH}%` }}
                        className="w-3.5 sm:w-6 rounded-t-lg bg-[#F4B942] transition-all"
                      />
                    </div>
                    <span className="text-xs font-bold text-[#5C6B5C]">{d.day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* USER MANAGEMENT (#24) */}
      {adminTab === 'users' && (
        <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#167A43]" />
              <h3 className="font-extrabold text-lg text-[#202820]">User Management</h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'All', label: 'All' },
                { key: 'farmer', label: 'Farmer' },
                { key: 'buyer', label: 'Buyer' },
                { key: 'centre', label: 'Collection Centre' },
                { key: 'admin', label: 'Admin' },
              ].map((r) => (
                <button
                  key={r.key}
                  onClick={() => setUserFilter(r.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    userFilter === r.key
                      ? 'bg-[#167A43] text-white border-[#167A43]'
                      : 'bg-[#F7F9F5] text-[#5C6B5C] border-[#E2EBE0]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className="p-4 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-[#202820]">{user.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-[#E2EBE0] text-[10px] font-bold text-[#167A43]">
                      {user.role}
                    </span>
                  </div>
                  <div className="text-xs text-[#5C6B5C] mt-0.5">
                    {user.location} • {user.phone}{user.email ? ` • ${user.email}` : ''}
                  </div>
                </div>
                <button
                  onClick={() => toggleUserVerified(user.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
                    user.verified
                      ? 'bg-[#EAF6EE] text-[#167A43]'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {user.verified ? 'Verified' : 'Verify User'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CROPS OVERSIGHT */}
      {adminTab === 'crops' && (
        <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 space-y-3.5 shadow-xs">
          <h3 className="font-extrabold text-lg text-[#202820]">Live Farmer Crop Listings</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {farmerCrops.map((c) => (
              <div key={c.id} className="p-4 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex items-center gap-3">
                <CropImage
                  cropId={c.cropId}
                  image={c.image}
                  emoji={c.emoji}
                  alt={c.name}
                  className="w-12 h-12 rounded-xl border border-[#E2EBE0]"
                />
                <div>
                  <div className="font-extrabold text-sm text-[#202820]">{c.name}</div>
                  <div className="text-xs font-bold text-[#167A43]">
                    {c.quantity} {c.unit} @ ₹{c.price}/{c.unit}
                  </div>
                  <div className="text-[11px] text-[#5C6B5C]">{c.farmerName} • {c.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ORDERS OVERSIGHT */}
      {adminTab === 'orders' && (
        <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 space-y-3.5 shadow-xs">
          <h3 className="font-extrabold text-lg text-[#202820]">All Platform Orders</h3>
          <div className="space-y-2.5">
            {orders.map((o) => (
              <div
                key={o.id}
                className="p-3.5 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-3">
                  <CropImage
                    cropId={o.cropId}
                    emoji={o.emoji}
                    alt={o.cropName}
                    className="w-11 h-11 rounded-xl border border-[#E2EBE0]"
                  />
                  <div>
                    <div className="font-extrabold text-sm text-[#202820]">
                      #{o.id} — {o.cropName} ({o.quantity.toLocaleString()} kg)
                    </div>
                    <div className="text-xs text-[#5C6B5C]">
                      {o.farmerName} → {o.buyerName} ({o.centreId})
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-sm text-[#167A43]">₹{o.totalAmount.toLocaleString()}</div>
                  <div className="text-[11px] font-bold text-[#5C6B5C]">{o.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TRANSPARENCY VALUE CHAIN (Inspired by Image 3) */}
      {adminTab === 'reports' && (
        <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 sm:p-6 space-y-5 shadow-xs">
          <div>
            <h3 className="font-extrabold text-lg text-[#202820]">
              End-to-End Agri Value Chain Transparency
            </h3>
            <p className="text-xs text-[#5C6B5C]">
              Connected digital workflow from farm gate to institutional buyers
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              {
                title: '1. Farmer App',
                desc: 'Telugu Voice AI crop listing, advisory & direct order confirmation',
                icon: Tractor,
                metric: '2,840 Farmers',
              },
              {
                title: '2. Micro-Hub / Franchise',
                desc: 'Local demand aggregation, farmer onboarding & quality grading',
                icon: Building2,
                metric: '18 Regional Hubs',
              },
              {
                title: '3. Node / Warehouse',
                desc: 'Inventory management, weighing, QR lot tracking & dispatch',
                icon: Warehouse,
                metric: '12,800 kg Stocked',
              },
              {
                title: '4. Output Buyers & Banks',
                desc: 'Live wholesale procurement, transparent pricing & instant settlement',
                icon: ShoppingBag,
                metric: '₹24.8 Lakh Volume',
              },
            ].map((node) => (
              <div
                key={node.title}
                className="p-4 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] space-y-2.5"
              >
                <div className="w-10 h-10 rounded-xl bg-[#167A43] text-white flex items-center justify-center">
                  <node.icon className="w-5 h-5" />
                </div>
                <div className="font-extrabold text-sm text-[#202820]">{node.title}</div>
                <p className="text-xs text-[#5C6B5C] leading-relaxed">{node.desc}</p>
                <div className="pt-2 border-t border-[#E2EBE0] text-xs font-extrabold text-[#167A43] flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  {node.metric}
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-[#EAF6EE] border border-[#39A96B]/40 flex items-center gap-3 text-xs font-bold text-[#167A43]">
            <Sprout className="w-5 h-5 shrink-0" />
            100% Frontend Prototype — All transactions, voice AI extraction, matching & inventory updates run locally in your browser.
          </div>
        </div>
      )}
    </div>
  );
}
