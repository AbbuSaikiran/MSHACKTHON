const TWILIO_VERIFY_BASE_URL = 'https://verify.twilio.com/v2/Services';

export class TwilioVerifyError extends Error {
  constructor(message, status, providerCode = null) {
    super(message);
    this.name = 'TwilioVerifyError';
    this.status = status;
    this.providerCode = providerCode;
  }
}

export function normalizeIndianPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  throw new Error('Enter a valid 10-digit Indian mobile number.');
}

function getTwilioConfig(env) {
  const accountSid = env.TWILIO_ACCOUNT_SID?.trim();
  const apiKeySid = env.TWILIO_API_KEY_SID?.trim();
  const apiKeySecret = env.TWILIO_API_KEY_SECRET?.trim();
  const authToken = env.TWILIO_AUTH_TOKEN?.trim();
  const verifyServiceSid = env.TWILIO_VERIFY_SERVICE_SID?.trim();
  const hasApiKeySid = Boolean(apiKeySid);
  const hasApiKeySecret = Boolean(apiKeySecret);

  if (
    !accountSid ||
    !verifyServiceSid ||
    hasApiKeySid !== hasApiKeySecret ||
    (!hasApiKeySid && !authToken) ||
    [accountSid, apiKeySid, apiKeySecret, authToken, verifyServiceSid]
      .filter(Boolean)
      .some((value) => /^your[_-]/i.test(value))
  ) {
    throw new TwilioVerifyError('Twilio Verify is not configured.', 503);
  }

  return {
    username: hasApiKeySid ? apiKeySid : accountSid,
    password: hasApiKeySid ? apiKeySecret : authToken,
    verifyServiceSid,
  };
}

async function requestTwilioVerify(resource, params, env, fetchImpl) {
  const { username, password, verifyServiceSid } = getTwilioConfig(env);
  const response = await fetchImpl(
    `${TWILIO_VERIFY_BASE_URL}/${encodeURIComponent(verifyServiceSid)}/${resource}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(params),
      signal: AbortSignal.timeout(10000),
    }
  );
  let data;
  try {
    data = await response.json();
  } catch {
    throw new TwilioVerifyError('Twilio Verify returned an unreadable response.', 502);
  }

  if (!response.ok) {
    throw new TwilioVerifyError(
      data.message || `Twilio Verify returned HTTP ${response.status}.`,
      response.status,
      data.code || null
    );
  }

  return data;
}

export async function sendPhoneOtp(phone, { env = process.env, fetchImpl = fetch } = {}) {
  const data = await requestTwilioVerify(
    'Verifications',
    { To: phone, Channel: 'sms' },
    env,
    fetchImpl
  );

  if (data.status !== 'pending') {
    throw new TwilioVerifyError('Twilio did not start the verification.', 502);
  }
}

export async function verifyPhoneOtp(phone, code, { env = process.env, fetchImpl = fetch } = {}) {
  const data = await requestTwilioVerify(
    'VerificationCheck',
    { To: phone, Code: code },
    env,
    fetchImpl
  );

  return data.status === 'approved' || data.valid === true;
}
