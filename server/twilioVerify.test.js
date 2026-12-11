import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeIndianPhone,
  sendPhoneOtp,
  TwilioVerifyError,
  verifyPhoneOtp,
} from './twilioVerify.js';

const credentials = {
  TWILIO_ACCOUNT_SID: 'AC-test',
  TWILIO_API_KEY_SID: 'SK-test',
  TWILIO_API_KEY_SECRET: 'test-secret',
  TWILIO_VERIFY_SERVICE_SID: 'VA-test',
};

test('normalizes Indian numbers and rejects malformed input', () => {
  assert.equal(normalizeIndianPhone('98765 43210'), '+919876543210');
  assert.equal(normalizeIndianPhone('+91 98765 43210'), '+919876543210');
  assert.throws(() => normalizeIndianPhone('1234'), /10-digit Indian mobile number/);
});

test('starts Twilio SMS verification without returning an OTP', async () => {
  let request;
  await sendPhoneOtp('+919876543210', {
    env: credentials,
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, status: 201, json: async () => ({ status: 'pending' }) };
    },
  });

  assert.match(request.url, /Services\/VA-test\/Verifications$/);
  assert.equal(request.options.method, 'POST');
  assert.equal(
    request.options.headers.Authorization,
    `Basic ${Buffer.from('SK-test:test-secret').toString('base64')}`
  );
  assert.deepEqual(Object.fromEntries(new URLSearchParams(request.options.body)), {
    To: '+919876543210',
    Channel: 'sms',
  });
});

test('accepts only approved Twilio verification codes', async () => {
  const approved = await verifyPhoneOtp('+919876543210', '123456', {
    env: credentials,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ status: 'approved', valid: true }),
    }),
  });
  const rejected = await verifyPhoneOtp('+919876543210', '000000', {
    env: credentials,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ status: 'pending', valid: false }),
    }),
  });

  assert.equal(approved, true);
  assert.equal(rejected, false);
});

test('fails closed when Twilio Verify is not configured', async () => {
  await assert.rejects(
    sendPhoneOtp('+919876543210', { env: {}, fetchImpl: async () => assert.fail('must not fetch') }),
    (error) => error instanceof TwilioVerifyError && error.status === 503
  );
  await assert.rejects(
    sendPhoneOtp('+919876543210', {
      env: {
        TWILIO_ACCOUNT_SID: 'your_account_sid',
        TWILIO_API_KEY_SID: 'your_api_key_sid',
        TWILIO_API_KEY_SECRET: 'your_api_key_secret',
        TWILIO_VERIFY_SERVICE_SID: 'your_verify_service_sid',
      },
      fetchImpl: async () => assert.fail('must not fetch'),
    }),
    (error) => error instanceof TwilioVerifyError && error.status === 503
  );
  await assert.rejects(
    sendPhoneOtp('+919876543210', {
      env: {
        TWILIO_ACCOUNT_SID: 'AC-test',
        TWILIO_API_KEY_SID: 'SK-test',
        TWILIO_VERIFY_SERVICE_SID: 'VA-test',
      },
      fetchImpl: async () => assert.fail('must not fetch'),
    }),
    (error) => error instanceof TwilioVerifyError && error.status === 503
  );
});

test('continues to support account SID and auth token credentials', async () => {
  let authorization;
  await sendPhoneOtp('+919876543210', {
    env: {
      TWILIO_ACCOUNT_SID: 'AC-test',
      TWILIO_AUTH_TOKEN: 'test-token',
      TWILIO_VERIFY_SERVICE_SID: 'VA-test',
    },
    fetchImpl: async (_url, options) => {
      authorization = options.headers.Authorization;
      return { ok: true, status: 201, json: async () => ({ status: 'pending' }) };
    },
  });

  assert.equal(authorization, `Basic ${Buffer.from('AC-test:test-token').toString('base64')}`);
});
