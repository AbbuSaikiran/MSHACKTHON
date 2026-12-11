import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import { rateLimit } from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDb, readDb, resetDb, writeDb } from './db.js';
import { loadRootEnv } from './env.js';
import { getMongoSummary } from './mongo.js';
import { CROP_CATALOG } from './seedData.js';
import { GoogleGenAI } from '@google/genai';
import { analyzeMultilingualTurn } from './multilingualVoice.js';
import {
  buildPretrainedGeminiSystemPrompt,
  MULTILINGUAL_FEW_SHOT_EXAMPLES,
  PRETRAINED_LANGUAGE_PROFILES,
} from './multilingualTraining.js';
import { extractAndTranslateImage, translateTextWithFallback } from './translator.js';
import {
  normalizeIndianPhone,
  sendPhoneOtp,
  TwilioVerifyError,
  verifyPhoneOtp,
} from './twilioVerify.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

loadRootEnv();

function hasRealKey(val) {
  return Boolean(
    val &&
      !val.startsWith('your_') &&
      !val.includes('your_key_') &&
      !val.includes('your_gemini_') &&
      !val.includes('your_razorpay_')
  );
}

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const otpSendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many code requests. Please try again later.' },
});
const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many verification attempts. Please try again later.' },
});

// Health check & MongoDB collection status
app.get('/api/health', async (_req, res) => {
  const dbSummary = await getMongoSummary().catch(() => ({ connected: false, dbName: 'panta_setu' }));
  res.json({
    ok: true,
    service: 'panta-setu-api',
    mongodb: dbSummary.connected ? `connected (${dbSummary.dbName})` : 'local-json-fallback',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/db/status', async (_req, res) => {
  const summary = await getMongoSummary().catch((err) => ({
    connected: false,
    error: err?.message,
    collections: [],
  }));
  res.json(summary);
});

// Bootstrap all client state from persistent DB
app.get('/api/bootstrap', (_req, res) => {
  const db = readDb();
  res.json({
    farmerCrops: db.farmerCrops,
    marketplaceSupply: db.marketplaceSupply,
    orders: db.orders,
    deliveries: db.deliveries,
    inventory: db.inventory,
    adminUsers: db.adminUsers,
  });
});

// Auth: Real Credential Login & Registration + OTP
function sanitizeUser(acc) {
  return {
    id: acc.id,
    name: acc.name,
    email: acc.email,
    phone: acc.phone,
    role: acc.role,
    location: acc.location,
  };
}

function normalizePhone(val = '') {
  return String(val).replace(/\D/g, '').slice(-10);
}

app.post('/api/auth/login', (req, res) => {
  const { identifier = '', password = '' } = req.body || {};
  const idClean = String(identifier).trim().toLowerCase();
  const phoneClean = normalizePhone(identifier);
  const passClean = String(password);

  if (!idClean || !passClean) {
    return res.status(400).json({ ok: false, error: 'Email/Phone and password are required.' });
  }

  const db = readDb();
  const acc = (db.accounts || []).find(
    (u) =>
      (u.email?.toLowerCase() === idClean || (phoneClean && normalizePhone(u.phone) === phoneClean)) &&
      u.passwordHash === passClean
  );

  if (!acc) {
    return res.status(401).json({
      ok: false,
      error: 'Invalid credentials. Access denied — check your Email/Phone or Password.',
    });
  }

  res.json({
    ok: true,
    token: `ps_auth_${Buffer.from(`${acc.id}:${acc.role}`).toString('base64')}`,
    user: sanitizeUser(acc),
  });
});

app.post('/api/auth/register', (req, res) => {
  const { name = '', email = '', phone = '', password = '', role = 'buyer', location = 'Vijayawada' } =
    req.body || {};
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanPhone = normalizePhone(phone);
  if (!String(name).trim() || (!cleanEmail && !cleanPhone) || String(password).length < 4) {
    return res
      .status(400)
      .json({ ok: false, error: 'Name, Email or 10-digit Phone, and Password (min 4 chars) are required.' });
  }

  const db = readDb();
  db.accounts = db.accounts || [];
  const exists = db.accounts.find(
    (u) =>
      (cleanEmail && u.email?.toLowerCase() === cleanEmail) ||
      (cleanPhone && normalizePhone(u.phone) === cleanPhone)
  );
  if (exists) {
    return res.status(409).json({ ok: false, error: 'An account with this email or phone already exists.' });
  }

  const newAcc = {
    id: `USR-${Math.floor(10 + Math.random() * 89)}`,
    name: String(name).trim(),
    email: cleanEmail || `${cleanPhone}@pantasetu.in`,
    phone: cleanPhone || '9000000000',
    passwordHash: String(password),
    role: ['farmer', 'buyer', 'centre', 'admin'].includes(role) ? role : 'buyer',
    location: String(location).trim() || 'Vijayawada',
  };
  db.accounts.push(newAcc);
  db.adminUsers = db.adminUsers || [];
  db.adminUsers.unshift({
    id: newAcc.id,
    name: newAcc.name,
    role: newAcc.role,
    email: newAcc.email,
    location: newAcc.location,
    phone: newAcc.phone,
    verified: true,
    cropsCount: 0,
  });
  writeDb(db);

  res.status(201).json({
    ok: true,
    token: `ps_auth_${Buffer.from(`${newAcc.id}:${newAcc.role}`).toString('base64')}`,
    user: sanitizeUser(newAcc),
  });
});

app.post('/api/auth/send-otp', otpSendLimiter, async (req, res) => {
  let cleanPhone;
  try {
    cleanPhone = normalizeIndianPhone(req.body?.phone);
  } catch (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }

  try {
    await sendPhoneOtp(cleanPhone);
    return res.json({ ok: true, phone: cleanPhone, message: 'Verification code sent by SMS.' });
  } catch (error) {
    if (error instanceof TwilioVerifyError && error.status === 503) {
      return res.status(503).json({
        ok: false,
        error: 'Phone OTP is not configured. Add Twilio Verify credentials to the server environment.',
      });
    }

    console.error('Twilio Verify send failed:', {
      status: error.status || 'network error',
      code: error.providerCode || 'unknown',
    });
    const status = error.status === 429 ? 429 : 502;
    const message = status === 429
      ? 'SMS rate limit reached. Please wait before requesting another code.'
      : 'Unable to send SMS right now. Check Twilio configuration and SMS permissions.';
    return res.status(status).json({ ok: false, error: message });
  }
});

app.post('/api/auth/verify-otp', otpVerifyLimiter, async (req, res) => {
  const { phone, otp } = req.body || {};
  let cleanPhone;
  try {
    cleanPhone = normalizeIndianPhone(phone);
  } catch (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }
  const code = String(otp || '').trim();
  if (!/^\d{6}$/.test(code)) {
    return res.status(400).json({ ok: false, error: 'Enter the six-digit verification code.' });
  }

  let valid;
  try {
    valid = await verifyPhoneOtp(cleanPhone, code);
  } catch (error) {
    if (error instanceof TwilioVerifyError && error.status === 503) {
      return res.status(503).json({
        ok: false,
        error: 'Phone OTP is not configured. Add Twilio Verify credentials to the server environment.',
      });
    }
    if (error.status === 404) {
      return res.status(400).json({ ok: false, error: 'This code is invalid or has expired. Request a new code.' });
    }

    console.error('Twilio Verify check failed:', {
      status: error.status || 'network error',
      code: error.providerCode || 'unknown',
    });
    const status = error.status === 429 ? 429 : 502;
    const message = status === 429
      ? 'Too many verification attempts. Please wait before trying again.'
      : 'Unable to verify the code right now. Please try again.';
    return res.status(status).json({ ok: false, error: message });
  }

  if (!valid) {
    return res.status(400).json({ ok: false, error: 'Invalid verification code. Please try again.' });
  }

  const normPhone = normalizePhone(cleanPhone);
  const db = readDb();
  const matchedAcc = (db.accounts || []).find((u) => normalizePhone(u.phone) === normPhone);
  res.json({
    ok: true,
    token: `ps_token_${Buffer.from(cleanPhone).toString('base64')}`,
    phone: cleanPhone,
    user: matchedAcc ? sanitizeUser(matchedAcc) : null,
  });
});

// Farmer Crops CRUD
app.get('/api/crops', (_req, res) => {
  const db = readDb();
  res.json(db.farmerCrops);
});

app.post('/api/crops', (req, res) => {
  const body = req.body || {};
  const cat = CROP_CATALOG.find((c) => c.id === body.cropId) || CROP_CATALOG[0];
  const db = readDb();
  const newCrop = {
    id: `crop-${Date.now()}`,
    cropId: cat.id,
    name: body.name || cat.name,
    teName: body.teName || cat.teName,
    emoji: body.emoji || cat.emoji,
    category: body.category || cat.category,
    quantity: Number(body.quantity) || 500,
    unit: body.unit || 'kg',
    price: Number(body.price) || cat.avgPrice,
    location: body.location || 'Vijayawada',
    harvestDate: body.harvestDate || '12 Nov 2026',
    farmerName: body.farmerName || 'Ramesh Garu',
    distanceKm: 10,
    status: 'Active',
    grade: body.grade || 'Grade A',
  };
  db.farmerCrops.unshift(newCrop);
  writeDb(db);
  res.status(201).json(newCrop);
});

app.patch('/api/crops/:id', (req, res) => {
  const { id } = req.params;
  const patch = req.body || {};
  const db = readDb();
  const idx = db.farmerCrops.findIndex((c) => c.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Crop not found' });
  db.farmerCrops[idx] = { ...db.farmerCrops[idx], ...patch };
  writeDb(db);
  res.json(db.farmerCrops[idx]);
});

app.delete('/api/crops/:id', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  db.farmerCrops = db.farmerCrops.filter((c) => c.id !== id);
  writeDb(db);
  res.json({ ok: true, id });
});

// Backend AI Voice NLP Extraction (Multilingual)
app.post('/api/ai/voice-extract', (req, res) => {
  const { transcript = '', mode = 'farmer' } = req.body || {};
  const result = analyzeMultilingualTurn({ transcript, mode });
  if (result.extracted) {
    return res.json(result.extracted);
  }
  const fallback = analyzeMultilingualTurn({ transcript: 'Tomato 500 kg', mode });
  return res.json(fallback.extracted);
});

// Live AI Status (checks if GEMINI_API_KEY is configured for Gemini 3.8 Live WebSocket)
app.get('/api/live/status', (_req, res) => {
  const configured = hasRealKey(process.env.GEMINI_API_KEY);
  res.json({
    geminiConfigured: configured,
    model: 'gemini-3.8-live',
    translateModel: 'gemini-3.5-live-translate-preview',
    transcribeModel: 'gemini-3.5-transcribe-live',
    supportedLanguages: ['te', 'hi', 'ta', 'kn', 'en'],
  });
});

// Mint short-lived Ephemeral Token for direct browser WebSocket to Gemini Live API
app.post('/api/live/token', async (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!hasRealKey(apiKey)) {
    return res.json({ ok: false, fallback: true, reason: 'GEMINI_API_KEY not set on server' });
  }
  try {
    const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1alpha' } });
    const expireTime = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const token = await ai.authTokens.create({
      config: {
        uses: 3,
        expireTime,
      },
    });
    return res.json({
      ok: true,
      token: token.name,
      model: 'gemini-3.8-live',
      expireTime,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      fallback: true,
      error: err?.message || 'Failed to mint Gemini Live ephemeral token',
    });
  }
});

// Pre-trained Multilingual AI Profile & Self-Test Benchmark
app.get('/api/ai/training-profile', (_req, res) => {
  res.json({
    ok: true,
    languagesCount: Object.keys(PRETRAINED_LANGUAGE_PROFILES).length,
    languages: Object.values(PRETRAINED_LANGUAGE_PROFILES).map(({ code, bcp47, name, native }) => ({
      code,
      bcp47,
      name,
      native,
    })),
    fewShotExamplesCount: MULTILINGUAL_FEW_SHOT_EXAMPLES.length,
    geminiPretrained: hasRealKey(process.env.GEMINI_API_KEY),
  });
});

app.post('/api/ai/test-multilingual', (_req, res) => {
  const results = MULTILINGUAL_FEW_SHOT_EXAMPLES.map((ex) => {
    const out = analyzeMultilingualTurn({
      transcript: ex.utterance,
      mode: ex.expected.intent === 'buy_crop' ? 'buyer' : 'farmer',
    });
    return {
      lang: ex.lang,
      detectedLang: out.detectedLanguage.code,
      intent: out.intent,
      crop: out.extracted?.name || null,
      quantity: out.extracted?.quantity || out.extracted?.quantityKg || null,
      navTarget: out.navigationTarget?.label || null,
      reply: out.regeneratedReply,
      passed: out.detectedLanguage.code === ex.lang && out.intent === ex.expected.intent,
    };
  });
  res.json({
    total: results.length,
    passedCount: results.filter((r) => r.passed).length,
    results,
  });
});

// Multilingual Live Voice Analysis + Regeneration Turn (Pre-trained Gemini + instant local fallback)
app.post('/api/ai/live-turn', async (req, res) => {
  const { transcript = '', mode = 'farmer', currentContext = {} } = req.body || {};
  const baseline = analyzeMultilingualTurn({ transcript, mode, currentContext });
  const apiKey = process.env.GEMINI_API_KEY;

  if (
    !hasRealKey(apiKey) ||
    !transcript.trim() ||
    baseline.intent === 'confirm_pending' ||
    baseline.intent === 'cancel_pending' ||
    baseline.intent === 'show_products'
  ) {
    return res.json({
      ...baseline,
      engine: hasRealKey(apiKey) ? 'gemini-fast-intent' : 'pretrained-hybrid-local',
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const systemPrompt = buildPretrainedGeminiSystemPrompt(mode, currentContext);
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `${systemPrompt}

Now analyze this user utterance: "${transcript}".
Return STRICT JSON:
{
  "detectedLanguage": { "code": "te|hi|ta|kn|mr|ml|bn|gu|pa|or|ur|en", "bcp47": "te-IN|hi-IN|ta-IN|kn-IN|mr-IN|ml-IN|bn-IN|gu-IN|pa-IN|or-IN|ur-IN|en-IN", "name": "...", "native": "..." },
  "intent": "navigate|sell_crop|buy_crop|sensitive_action",
  "requiresConfirmation": false,
  "navigationTarget": null or { "role": "...", "tab": "...", "flowStep": "...", "stage": "...", "viewMode": "...", "label": "Human readable step name" },
  "confidence": 0.98,
  "regeneratedReply": "A short friendly 1-sentence spoken reply in the SAME detected language"
}`,
      config: { responseMimeType: 'application/json' },
    });
    const parsed = JSON.parse(response.text || '{}');
    return res.json({
      ...baseline,
      detectedLanguage: parsed.detectedLanguage || baseline.detectedLanguage,
      intent: parsed.intent || baseline.intent,
      requiresConfirmation:
        parsed.requiresConfirmation !== undefined
          ? parsed.requiresConfirmation
          : baseline.requiresConfirmation,
      navigationTarget: baseline.navigationTarget || parsed.navigationTarget || null,
      confidence: parsed.confidence || baseline.confidence,
      regeneratedReply: parsed.regeneratedReply || baseline.regeneratedReply,
      engine: 'gemini-pretrained-multilingual',
    });
  } catch {
    return res.json({ ...baseline, engine: 'pretrained-hybrid-local' });
  }
});

// AI Supply-Demand Matching Engine
app.post('/api/matching', (req, res) => {
  const { cropId = 'tomato', quantityKg = 2000 } = req.body || {};
  const db = readDb();
  const activeFarmerLots = db.farmerCrops
    .filter((c) => c.status === 'Active' && c.cropId === cropId)
    .map((c) => ({
      id: `live-${c.id}`,
      cropId: c.cropId,
      name: c.name,
      teName: c.teName,
      emoji: c.emoji,
      category: c.category,
      farmerName: 'Ramesh (You)',
      farmerFull: c.farmerName || 'Ramesh Garu',
      location: c.location,
      distanceKm: c.distanceKm || 8,
      quantity: Number(c.quantity),
      price: Number(c.price),
      rating: 4.9,
      verified: true,
      grade: c.grade || 'Grade A',
    }));

  const marketLots = db.marketplaceSupply.filter((s) => s.cropId === cropId);
  const matches = [...activeFarmerLots, ...marketLots].sort((a, b) => a.distanceKm - b.distanceKm);
  const totalAvailableKg = matches.reduce((sum, m) => sum + m.quantity, 0);

  res.json({
    cropId,
    requiredKg: Number(quantityKg),
    totalAvailableKg,
    sufficient: totalAvailableKg >= Number(quantityKg),
    matches,
  });
});

// Orders Lifecycle
app.get('/api/orders', (_req, res) => {
  const db = readDb();
  res.json(db.orders);
});

app.post('/api/orders', (req, res) => {
  const { crop, quantityKg, avgPrice, farmersCount, farmerNames, buyerName } = req.body || {};
  const db = readDb();
  const newId = `ORD${Date.now().toString().slice(-6)}`;
  const qty = Number(quantityKg) || 1000;
  const price = Number(avgPrice) || 18;

  const newOrder = {
    id: newId,
    cropId: crop?.cropId || 'tomato',
    cropName: crop?.name || 'Tomato',
    teName: crop?.teName || 'టమోటా',
    emoji: crop?.emoji || '🍅',
    quantity: qty,
    pricePerKg: Number(price.toFixed(2)),
    totalAmount: Math.round(qty * price),
    farmerName: farmerNames || 'Ramesh & 2 Farmers',
    farmersCount: farmersCount || 1,
    buyerName: String(buyerName || '').trim() || 'Srinivas Garu',
    location: crop?.location || 'Vijayawada',
    centreId: 'CC001',
    status: 'Pending',
    trackingStepIndex: 1,
    createdAt: 'Just now',
    rated: false,
    rating: 0,
    feedback: '',
  };

  db.orders.unshift(newOrder);

  // Also register incoming delivery at Collection Centre CC001
  db.deliveries.unshift({
    id: `DEL-${Math.floor(410 + Math.random() * 580)}`,
    farmerName: `${newOrder.farmerName} (Farmer)`,
    cropId: newOrder.cropId,
    cropName: newOrder.cropName,
    emoji: newOrder.emoji,
    quantity: newOrder.quantity,
    orderId: newOrder.id,
    status: 'Pending',
    eta: 'Scheduled Today',
  });

  writeDb(db);
  res.status(201).json({ order: newOrder, deliveries: db.deliveries });
});

app.patch('/api/orders/:id/status', (req, res) => {
  const { id } = req.params;
  const { status, trackingStepIndex } = req.body || {};
  const db = readDb();
  const idx = db.orders.findIndex((o) => o.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found' });

  db.orders[idx] = {
    ...db.orders[idx],
    status: status || db.orders[idx].status,
    trackingStepIndex:
      trackingStepIndex !== undefined ? trackingStepIndex : db.orders[idx].trackingStepIndex,
  };
  writeDb(db);
  res.json(db.orders[idx]);
});

app.patch('/api/orders/:id/advance', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const idx = db.orders.findIndex((o) => o.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found' });

  const nextIdx = Math.min(7, db.orders[idx].trackingStepIndex + 1);
  const nextStatus =
    nextIdx === 7 ? 'Completed' : nextIdx >= 2 ? 'Confirmed' : db.orders[idx].status;
  db.orders[idx] = {
    ...db.orders[idx],
    trackingStepIndex: nextIdx,
    status: nextStatus,
  };
  writeDb(db);
  res.json(db.orders[idx]);
});

app.post('/api/orders/:id/rate', (req, res) => {
  const { id } = req.params;
  const { rating, feedback } = req.body || {};
  const db = readDb();
  const idx = db.orders.findIndex((o) => o.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found' });

  db.orders[idx] = {
    ...db.orders[idx],
    rated: true,
    rating: Number(rating) || 5,
    feedback: String(feedback || ''),
  };
  writeDb(db);
  res.json(db.orders[idx]);
});

// Collection Centre Hub Endpoints
app.post('/api/centre/deliveries/:id/verify', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const delIdx = db.deliveries.findIndex((d) => d.id === id);
  if (delIdx === -1) return res.status(404).json({ error: 'Delivery not found' });

  const target = db.deliveries[delIdx];
  if (target.status !== 'Received') {
    db.deliveries[delIdx] = { ...target, status: 'Received', eta: 'Verified Just Now' };
    const invIdx = db.inventory.findIndex((i) => i.cropId === target.cropId);
    if (invIdx >= 0) {
      db.inventory[invIdx].quantity += target.quantity;
    } else {
      db.inventory.push({
        id: `inv-${Date.now()}`,
        cropId: target.cropId,
        cropName: target.cropName,
        emoji: target.emoji,
        quantity: target.quantity,
        capacity: 5000,
        grade: 'Grade A',
      });
    }
    writeDb(db);
  }
  res.json({ deliveries: db.deliveries, inventory: db.inventory });
});

app.post('/api/centre/inventory/:id/dispatch', (req, res) => {
  const { id } = req.params;
  const amount = Number(req.body?.amount || 250);
  const db = readDb();
  const invIdx = db.inventory.findIndex((i) => i.id === id);
  if (invIdx === -1) return res.status(404).json({ error: 'Inventory item not found' });

  db.inventory[invIdx].quantity = Math.max(0, db.inventory[invIdx].quantity - amount);
  writeDb(db);
  res.json({ inventory: db.inventory });
});

// Razorpay Payment Gateway Endpoints
app.get('/api/payments/status', (_req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const configured = hasRealKey(keyId) && hasRealKey(keySecret);
  res.json({
    razorpayConfigured: configured,
    keyId: configured ? keyId : null,
  });
});

app.post('/api/payments/razorpay/create-order', async (req, res) => {
  const { amountInr = 1000, receipt = `ps_${Date.now()}` } = req.body || {};
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!hasRealKey(keyId) || !hasRealKey(keySecret)) {
    return res.json({
      ok: true,
      demo: true,
      razorpayOrderId: `order_demo_${Date.now()}`,
      amount: Math.round(Number(amountInr) * 100),
      currency: 'INR',
      keyId: 'rzp_test_demo',
    });
  }

  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(Number(amountInr) * 100),
        currency: 'INR',
        receipt,
      }),
    });
    const data = await rzpRes.json();
    if (!rzpRes.ok) {
      return res.status(400).json({ ok: false, error: data?.error?.description || 'Razorpay order error' });
    }
    return res.json({
      ok: true,
      demo: false,
      razorpayOrderId: data.id,
      amount: data.amount,
      currency: data.currency,
      keyId,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Razorpay request failed' });
  }
});

app.post('/api/payments/razorpay/verify', (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, pantaOrderId } = req.body || {};
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  let verified = false;
  if (!hasRealKey(keySecret)) {
    verified = true; // Demo checkout verification
  } else if (razorpay_order_id && razorpay_payment_id && razorpay_signature) {
    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');
    verified = expected === razorpay_signature;
  }

  if (!verified) {
    return res.status(400).json({ ok: false, error: 'Invalid Razorpay payment signature' });
  }

  if (pantaOrderId) {
    const db = readDb();
    const idx = db.orders.findIndex((o) => o.id === pantaOrderId);
    if (idx >= 0) {
      db.orders[idx].paymentStatus = 'Paid (Razorpay)';
      db.orders[idx].paymentId = razorpay_payment_id || `pay_demo_${Date.now()}`;
      writeDb(db);
    }
  }

  res.json({ ok: true, verified: true, paymentId: razorpay_payment_id || `pay_demo_${Date.now()}` });
});

// Google Translate-Style Translation, Image OCR & Persistent History Endpoints
app.get('/api/translate/history', (_req, res) => {
  const db = readDb();
  res.json(db.translationHistory || []);
});

app.post('/api/translate', async (req, res) => {
  const { text = '', sourceLang = 'auto', targetLang = 'te', saveHistory = true } = req.body || {};
  const geminiApiKey = hasRealKey(process.env.GEMINI_API_KEY)
    ? process.env.GEMINI_API_KEY
    : null;

  const result = await translateTextWithFallback({
    text,
    sourceLang,
    targetLang,
    geminiApiKey,
  });

  let historyItem = null;
  if (saveHistory && String(text).trim()) {
    const db = readDb();
    db.translationHistory = db.translationHistory || [];
    historyItem = {
      id: `tr-${Date.now()}`,
      sourceText: String(text).trim(),
      translatedText: result.translatedText,
      sourceLang: result.detectedSourceLang || sourceLang,
      targetLang,
      starred: false,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    db.translationHistory.unshift(historyItem);
    db.translationHistory = db.translationHistory.slice(0, 50);
    writeDb(db);
  }

  res.json({
    ...result,
    historyItem,
  });
});

app.post('/api/translate/image', async (req, res) => {
  const { imageBase64 = '', mimeType = 'image/jpeg', targetLang = 'te' } = req.body || {};
  const geminiApiKey = hasRealKey(process.env.GEMINI_API_KEY)
    ? process.env.GEMINI_API_KEY
    : null;

  const result = await extractAndTranslateImage({
    imageBase64,
    mimeType,
    targetLang,
    geminiApiKey,
  });

  if (result.extractedText) {
    const db = readDb();
    db.translationHistory = db.translationHistory || [];
    db.translationHistory.unshift({
      id: `tr-${Date.now()}`,
      sourceText: result.extractedText,
      translatedText: result.translatedText,
      sourceLang: result.detectedSourceLang || 'en',
      targetLang,
      starred: false,
      createdAt: 'Image OCR',
    });
    db.translationHistory = db.translationHistory.slice(0, 50);
    writeDb(db);
  }

  res.json(result);
});

app.patch('/api/translate/history/:id/star', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  db.translationHistory = db.translationHistory || [];
  const idx = db.translationHistory.findIndex((item) => item.id === id);
  if (idx === -1) return res.status(404).json({ error: 'History item not found' });
  db.translationHistory[idx].starred = !db.translationHistory[idx].starred;
  writeDb(db);
  res.json(db.translationHistory[idx]);
});

app.delete('/api/translate/history/:id', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  db.translationHistory = (db.translationHistory || []).filter((item) => item.id !== id);
  writeDb(db);
  res.json({ ok: true });
});

app.delete('/api/translate/history', (_req, res) => {
  const db = readDb();
  db.translationHistory = [];
  writeDb(db);
  res.json({ ok: true });
});

// Admin User Verification
app.patch('/api/admin/users/:id/toggle-verify', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const idx = db.adminUsers.findIndex((u) => u.id === id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });

  db.adminUsers[idx].verified = !db.adminUsers[idx].verified;
  writeDb(db);
  res.json(db.adminUsers[idx]);
});

// Reset Demo DB
app.post('/api/demo/reset', (_req, res) => {
  const db = resetDb();
  res.json({
    ok: true,
    farmerCrops: db.farmerCrops,
    marketplaceSupply: db.marketplaceSupply,
    orders: db.orders,
    deliveries: db.deliveries,
    inventory: db.inventory,
    adminUsers: db.adminUsers,
  });
});

// Serve built frontend in production if dist/ exists
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

await initDb();

const server = app.listen(PORT, () => {
  console.log(`Panta Setu Backend API running on http://localhost:${PORT}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `[Panta Setu API] Port ${PORT} is already in use. Stop the existing process or set PORT in .env before restarting.`
    );
    process.exit(1);
  }
  console.error('[Panta Setu API] Server error:', err);
  process.exit(1);
});
