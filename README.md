# MSHACKTHON

## Install Panta Setu in Chrome

Open the site in Chrome and select **Install App** in the top bar. If Chrome does not show its install prompt yet, open the Chrome menu and choose **Install Panta Setu**. Production deployments must use HTTPS for browser installation; `localhost` is supported for development.

## Enable phone OTP login

Create a [Twilio Verify Service](https://www.twilio.com/docs/verify/api/verification) and a Twilio API key. Set `TWILIO_ACCOUNT_SID`, `TWILIO_API_KEY_SID`, `TWILIO_API_KEY_SECRET`, and `TWILIO_VERIFY_SERVICE_SID` in the server's local `.env` file. `TWILIO_AUTH_TOKEN` is supported as a fallback, but API-key authentication is preferred. Restart `npm run server` after adding them. The app uses Twilio Verify to generate, send, expire, and check codes; it never returns or stores OTP values. Configure the service's code lifetime and India delivery/compliance settings in Twilio. Trial accounts require recipient numbers to be verified in Twilio first.

OTP send and verification endpoints are rate-limited per server IP. For a multi-instance deployment, configure a shared rate-limit store such as Redis. Keep `.env` private and never commit provider credentials.
