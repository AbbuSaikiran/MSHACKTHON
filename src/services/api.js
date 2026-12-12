async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => request('/api/health'),
  bootstrap: () => request('/api/bootstrap'),
  loginWithCredentials: (identifier, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),
  registerAccount: (payload) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  sendOtp: (phone) =>
    request('/api/auth/send-otp', { method: 'POST', body: JSON.stringify({ phone }) }),
  verifyOtp: (phone, otp) =>
    request('/api/auth/verify-otp', { method: 'POST', body: JSON.stringify({ phone, otp }) }),
  createCrop: (payload) =>
    request('/api/crops', { method: 'POST', body: JSON.stringify(payload) }),
  updateCrop: (id, patch) =>
    request(`/api/crops/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteCrop: (id) => request(`/api/crops/${id}`, { method: 'DELETE' }),
  extractVoice: (transcript, mode) =>
    request('/api/ai/voice-extract', {
      method: 'POST',
      body: JSON.stringify({ transcript, mode }),
    }),
  liveStatus: () => request('/api/live/status'),
  getLiveToken: () => request('/api/live/token', { method: 'POST' }),
  liveTurn: (transcript, mode, currentContext = {}) =>
    request('/api/ai/live-turn', {
      method: 'POST',
      body: JSON.stringify({ transcript, mode, currentContext }),
    }),
  matchSupply: (cropId, quantityKg) =>
    request('/api/matching', {
      method: 'POST',
      body: JSON.stringify({ cropId, quantityKg }),
    }),
  createOrder: (payload) =>
    request('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  updateOrderStatus: (id, status, trackingStepIndex) =>
    request(`/api/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, trackingStepIndex }),
    }),
  advanceOrder: (id) => request(`/api/orders/${id}/advance`, { method: 'PATCH' }),
  rateOrder: (id, rating, feedback) =>
    request(`/api/orders/${id}/rate`, {
      method: 'POST',
      body: JSON.stringify({ rating, feedback }),
    }),
  verifyDelivery: (id) =>
    request(`/api/centre/deliveries/${id}/verify`, { method: 'POST' }),
  dispatchInventory: (id, amount) =>
    request(`/api/centre/inventory/${id}/dispatch`, {
      method: 'POST',
      body: JSON.stringify({ amount }),
    }),
  toggleUserVerify: (id) =>
    request(`/api/admin/users/${id}/toggle-verify`, { method: 'PATCH' }),
  paymentStatus: () => request('/api/payments/status'),
  createRazorpayOrder: (amountInr, receipt) =>
    request('/api/payments/razorpay/create-order', {
      method: 'POST',
      body: JSON.stringify({ amountInr, receipt }),
    }),
  verifyRazorpayPayment: (payload) =>
    request('/api/payments/razorpay/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  uploadCropImage: (payload) =>
    request('/api/images/upload', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listCropImages: () => request('/api/images'),
  yoloStatus: () => request('/api/ai/yolo-status'),
  runYoloQualityTest: (payload) =>
    request('/api/ai/yolo-test', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resetDemo: () => request('/api/demo/reset', { method: 'POST' }),
};
