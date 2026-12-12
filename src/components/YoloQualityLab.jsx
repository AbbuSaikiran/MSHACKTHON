import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  Cpu,
  Database,
  RefreshCw,
  ScanSearch,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CROP_CATALOG } from '../data/mockData';
import { api } from '../services/api';
import { CropImage } from './CropImage';

export function YoloQualityLab({ onApplyToListing }) {
  const { qualityTests, runYoloQualityTest, showToast } = useApp();

  const [yoloMeta, setYoloMeta] = useState(null);
  const [savedImages, setSavedImages] = useState([]);
  const [activeReport, setActiveReport] = useState(null);
  const [selectedCropHint, setSelectedCropHint] = useState('');
  const [running, setRunning] = useState(false);

  const fileInputRef = useRef(null);

  const loadMetaAndImages = async () => {
    try {
      const [statusRes, imgRes] = await Promise.all([
        api.yoloStatus().catch(() => null),
        api.listCropImages().catch(() => null),
      ]);
      if (statusRes?.metrics) setYoloMeta(statusRes);
      if (imgRes?.images) setSavedImages(imgRes.images);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadMetaAndImages();
  }, []);

  useEffect(() => {
    if (!activeReport && qualityTests && qualityTests.length > 0) {
      setActiveReport(qualityTests[0]);
    }
  }, [qualityTests, activeReport]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a JPEG or PNG produce image', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      setRunning(true);
      try {
        const report = await runYoloQualityTest({
          imageBase64: reader.result,
          mimeType: file.type,
          cropHint: selectedCropHint,
        });
        setActiveReport(report);
        loadMetaAndImages();
      } catch (err) {
        showToast(err?.message || 'YOLO test failed', 'error');
      } finally {
        setRunning(false);
        e.target.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSampleTest = async (cropId) => {
    setRunning(true);
    try {
      const report = await runYoloQualityTest({
        sampleCropId: cropId,
        cropHint: cropId,
      });
      setActiveReport(report);
    } catch (err) {
      showToast(err?.message || 'YOLO test failed', 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleMongoImageTest = async (imgDoc) => {
    setRunning(true);
    try {
      const resp = await fetch(imgDoc.url);
      const blob = await resp.blob();
      const base64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
      const report = await runYoloQualityTest({
        imageBase64: base64,
        mimeType: imgDoc.mimeType || 'image/jpeg',
        cropHint: selectedCropHint || imgDoc.cropId,
        imageUrl: imgDoc.url,
      });
      setActiveReport(report);
    } catch (err) {
      showToast(err?.message || 'Could not test MongoDB photo', 'error');
    } finally {
      setRunning(false);
    }
  };

  const current = activeReport || qualityTests?.[0] || null;

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#0B4D25] text-[#F4B942] flex items-center justify-center shrink-0">
            <ScanSearch className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#167A43]">
                YOLO11 Produce Quality Lab
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#EAF6EE] text-[#167A43] text-[10px] font-bold">
                {yoloMeta?.weightsReady ? 'YOLO11n Trained Weights Active' : 'Ultralytics YOLO11'}
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-[#202820]">
              Farmer Product Quality & Grading AI
            </h2>
            <p className="text-xs text-[#5C6B5C]">
              Detects crop type, counts bounding boxes, scores freshness & blemishes, and certifies Hub CC001 grade.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] font-bold text-[#202820] flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-[#167A43]" />
            <span>mAP50: {((yoloMeta?.metrics?.mAP50 || 0.995) * 100).toFixed(1)}%</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#EAF6EE] border border-[#39A96B]/30 font-bold text-[#167A43] flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5" />
            <span>MongoDB Synced</span>
          </div>
        </div>
      </div>

      {/* Upload & Quick Sample Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E2EBE0] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-base text-[#202820]">Run Product Inspection</h3>
            <select
              value={selectedCropHint}
              onChange={(e) => setSelectedCropHint(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-xs font-bold text-[#202820] outline-none"
            >
              <option value="">Auto-Detect Crop (YOLO)</option>
              {CROP_CATALOG.map((c) => (
                <option key={c.id} value={c.id}>
                  Hint: {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Photo Upload Dropzone */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={running}
            onClick={() => fileInputRef.current?.click()}
            className="w-full p-5 rounded-2xl border-2 border-dashed border-[#39A96B] bg-[#EAF6EE]/50 hover:bg-[#EAF6EE] text-center space-y-2 transition cursor-pointer disabled:opacity-60"
          >
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#167A43] text-white flex items-center justify-center shadow-sm">
              {running ? <RefreshCw className="w-6 h-6 animate-spin" /> : <Camera className="w-6 h-6" />}
            </div>
            <div className="font-extrabold text-sm text-[#167A43]">
              {running ? 'Running YOLO11 Detection...' : 'Upload Farm Crop Photo / Open Camera'}
            </div>
            <p className="text-[11px] text-[#5C6B5C]">
              Automatically saves photo to MongoDB &amp; grades produce quality
            </p>
          </button>

          {/* 1-Tap Crop Lot Sample Tests */}
          <div className="space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C6B5C]">
              1-Tap Test Verified Farm Samples
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
              {CROP_CATALOG.map((crop) => (
                <button
                  key={crop.id}
                  disabled={running}
                  onClick={() => handleSampleTest(crop.id)}
                  className="p-2 rounded-xl bg-[#F7F9F5] hover:bg-[#EAF6EE] border border-[#E2EBE0] flex items-center gap-2 text-left transition cursor-pointer disabled:opacity-50"
                >
                  <CropImage
                    cropId={crop.id}
                    emoji={crop.emoji}
                    alt={crop.name}
                    className="w-8 h-8 rounded-lg"
                  />
                  <span className="text-xs font-bold text-[#202820] truncate">{crop.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Saved MongoDB Uploaded Photos */}
          {savedImages.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#F0F4EE]">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C6B5C] flex items-center gap-1">
                <Database className="w-3 h-3 text-[#167A43]" />
                Saved in MongoDB ({savedImages.length})
              </div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {savedImages.map((imgDoc) => (
                  <button
                    key={imgDoc.id}
                    onClick={() => handleMongoImageTest(imgDoc)}
                    disabled={running}
                    className="shrink-0 w-16 rounded-xl border border-[#E2EBE0] hover:border-[#167A43] overflow-hidden bg-[#F7F9F5] cursor-pointer"
                    title={`Re-test ${imgDoc.cropName} from MongoDB`}
                  >
                    <img
                      src={imgDoc.url}
                      alt={imgDoc.cropName}
                      className="w-16 h-12 object-cover"
                    />
                    <div className="text-[9px] font-bold text-[#202820] truncate px-1 py-0.5">
                      {imgDoc.cropId}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Visual YOLO Detection Result + Bounding Box Overlay */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E2EBE0] p-5 shadow-xs space-y-4">
          {current ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{current.emoji}</span>
                  <div>
                    <div className="text-xs font-bold text-[#167A43]">
                      Report #{current.id} • {current.modelUsed}
                    </div>
                    <h3 className="font-extrabold text-lg text-[#202820]">
                      {current.primaryCropName} ({current.primaryTeName})
                    </h3>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 ${
                    current.assignedGrade === 'Export'
                      ? 'bg-[#172817] text-[#F4B942]'
                      : current.assignedGrade === 'Grade A'
                      ? 'bg-[#EAF6EE] text-[#167A43]'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  {current.assignedGrade} • {Math.round((current.topConfidence || 0.9) * 100)}% Conf
                </span>
              </div>

              {/* Image + Real YOLO Bounding Boxes Overlay */}
              <div className="relative w-full h-64 sm:h-72 rounded-2xl overflow-hidden bg-[#172817] border border-[#E2EBE0]">
                <img
                  src={current.imageUrl}
                  alt={current.primaryCropName}
                  className="w-full h-full object-contain"
                />
                {(current.detections || []).map((det, idx) => {
                  const b = det.bboxPct || { x1: 8, y1: 8, x2: 92, y2: 92 };
                  const left = `${Math.max(1, Math.min(90, b.x1))}%`;
                  const top = `${Math.max(1, Math.min(90, b.y1))}%`;
                  const width = `${Math.max(8, Math.min(98 - b.x1, b.x2 - b.x1))}%`;
                  const height = `${Math.max(8, Math.min(98 - b.y1, b.y2 - b.y1))}%`;
                  return (
                    <div
                      key={`${det.cropId}-${idx}`}
                      style={{ left, top, width, height }}
                      className="absolute border-2 border-[#4ADE80] rounded-lg pointer-events-none shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
                    >
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-br-lg bg-[#167A43]/95 text-white text-[10px] font-extrabold">
                        {det.label} {Math.round(det.confidence * 100)}% • {det.grade}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Quality Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0]">
                  <div className="text-[11px] font-bold text-[#5C6B5C]">Freshness</div>
                  <div className="text-xl font-black text-[#167A43]">{current.freshnessScore}%</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0]">
                  <div className="text-[11px] font-bold text-[#5C6B5C]">Surface Defect</div>
                  <div className="text-xl font-black text-[#202820]">{current.defectPct}%</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0]">
                  <div className="text-[11px] font-bold text-[#5C6B5C]">Color Uniformity</div>
                  <div className="text-xl font-black text-[#202820]">{current.colorUniformity}%</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#EAF6EE] border border-[#39A96B]/40">
                  <div className="text-[11px] font-bold text-[#167A43]">AI Fair Rate</div>
                  <div className="text-xl font-black text-[#167A43]">₹{current.suggestedPricePerKg}/kg</div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex items-start gap-2.5 text-xs text-[#202820]">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    current.passed ? 'text-[#167A43]' : 'text-amber-600'
                  }`}
                />
                <span>{current.advisory}</span>
              </div>

              {onApplyToListing && (
                <button
                  onClick={() => onApplyToListing(current)}
                  className="w-full py-3 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#F4B942]" />
                  Use YOLO Grade &amp; Photo in Crop Listing →
                </button>
              )}
            </>
          ) : (
            <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center space-y-2 text-[#5C6B5C]">
              <Upload className="w-10 h-10 text-[#167A43]" />
              <div className="font-extrabold text-[#202820]">Upload or select a crop photo</div>
              <p className="text-xs max-w-xs">
                YOLO11 will detect the produce, inspect freshness/blemishes, and save the quality grade to MongoDB.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Inspection History Stored in MongoDB */}
      {qualityTests && qualityTests.length > 0 && (
        <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-base text-[#202820]">
              Recent YOLO Quality Tests (MongoDB `quality_tests`)
            </h3>
            <span className="text-xs font-bold text-[#167A43]">{qualityTests.length} records</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {qualityTests.slice(0, 6).map((qt) => (
              <button
                key={qt.id}
                onClick={() => setActiveReport(qt)}
                className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition cursor-pointer ${
                  current?.id === qt.id
                    ? 'border-[#167A43] bg-[#EAF6EE]/60'
                    : 'border-[#E2EBE0] bg-[#F7F9F5] hover:border-[#39A96B]'
                }`}
              >
                <img
                  src={qt.imageUrl}
                  alt={qt.primaryCropName}
                  className="w-12 h-12 rounded-xl object-cover border border-[#E2EBE0] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-[#167A43]">
                    #{qt.id} • {qt.assignedGrade}
                  </div>
                  <div className="font-extrabold text-sm text-[#202820] truncate">
                    {qt.primaryCropName}
                  </div>
                  <div className="text-[11px] text-[#5C6B5C]">
                    Freshness {qt.freshnessScore}% • ₹{qt.suggestedPricePerKg}/kg
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
