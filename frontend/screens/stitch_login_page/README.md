# CallTutor (local) — Linking, Firebase & Twilio setup

This workspace contains static HTML pages for a simple CallTutor UI. I added a shared top navigation to each page so you can move between screens while developing.

## Pages
- Login: `login_page/code.html`
- Dashboard (free): `main_dashboard_(free_user)_2/code.html`
- Dashboard (settings): `main_dashboard_(free_user)_1/code.html`
- Dashboard (subscribed): `main_dashboard_(subscribed_user)/code.html`
- Transcript (free): `call_transcript_page_(free_user)/code.html`
- Transcript (subscribed): `call_transcript_page_(subscribed_user)/code.html`
- Subscription: `subscription_page/code.html`

Open any `code.html` in a browser to navigate using the top bar.

## Goal
Store call logs/transcripts in Firebase and obtain call events/recordings from Twilio. The example below demonstrates a minimal Node.js server that accepts Twilio webhooks and writes call metadata to Firestore.

WARNING: For production, secure webhooks, validate Twilio signatures, and tighten Firestore rules.

---

## Firebase (Firestore) setup
1. Create a Firebase project at https://console.firebase.google.com/
2. Go to Firestore Database → Create database → select a mode (start in test for dev).
3. Create a Web app (Project settings → General → Add app) if you want client-side SDK usage. For server writes use the Admin SDK.
4. Service account: Project settings → Service accounts → Generate new private key. Save the JSON.
5. Install Node SDKs in your server project:

```bash
npm init -y
npm install express body-parser firebase-admin twilio
```

6. Use the Admin SDK to write to Firestore (example server below).

Firestore structure example (collection: `calls`):
- callId (document id) {
  - from: string
  - to: string
  - status: string
  - duration: number
  - recordingUrl: string (optional)
  - transcribedText: string (optional)
  - receivedAt: timestamp
}

Security: After testing, update Firestore rules to restrict writes to authenticated accounts or only allow your server to write.

---

## Twilio setup (receive call logs/recordings)
1. Create a Twilio account and buy a number (https://www.twilio.com/console).
2. In the Phone Numbers console, configure the number's Voice webhook: "A Call Comes In" → set to "Webhook" and add your publicly reachable endpoint, e.g. `https://your-domain.com/twilio/voice`.
3. To receive recordings & transcription, enable `Record` on the TwiML you serve, or configure the Twilio call settings to record calls. Twilio can POST `RecordingUrl` and `CallSid` to your webhook once recording is complete.
4. For local development, expose your local server using `ngrok` and set the webhook to the `ngrok` HTTPS URL.

Install ngrok and run:

```bash
npx ngrok http 3000
# copy the https://xxxx.ngrok.io URL and use it in Twilio webhooks
```

---

## Sample Node.js server (Express) — receive Twilio webhooks and write to Firestore
Create `server.js` and put your Firebase service account JSON next to it (or point via `GOOGLE_APPLICATION_CREDENTIALS`).

```js
// server.js
const express = require('express');
const bodyParser = require('body-parser');
const admin = require('firebase-admin');
const {twilio} = require('twilio'); // optional, for signature validation

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(require('./serviceAccountKey.json'))
});
const db = admin.firestore();

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// Basic Twilio webhook endpoint for call events / recordings
app.post('/twilio/events', async (req, res) => {
  // IMPORTANT: In production, validate the Twilio signature here.
  const payload = req.body; // Twilio posts form data

  // Example fields: CallSid, From, To, CallStatus, RecordingUrl, RecordingSid, Duration
  const callId = payload.CallSid || `call_${Date.now()}`;
  const doc = db.collection('calls').doc(callId);
  try {
    await doc.set({
      from: payload.From || null,
      to: payload.To || null,
      status: payload.CallStatus || null,
      duration: payload.Duration ? Number(payload.Duration) : null,
      recordingUrl: payload.RecordingUrl || null,
      receivedAt: admin.firestore.FieldValue.serverTimestamp(),
      raw: payload
    }, { merge: true });

    res.status(200).send('OK');
  } catch (err) {
    console.error('Firestore write failed', err);
    res.status(500).send('error');
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
```

Notes:
- For secure validation, use `twilio.validateRequest` with your `TWILIO_AUTH_TOKEN` to ensure the webhook originated from Twilio.
- To capture recordings, configure TwiML to record and/or use Twilio Studio/Functions.

---

## Example: Validating Twilio webhook signature (optional)

```js
const twilio = require('twilio');
app.post('/twilio/events', (req, res) => {
  const authToken = process.env.TWILIO_AUTH_TOKEN; // set in env
  const signature = req.headers['x-twilio-signature'];
  const url = process.env.PUBLIC_URL + req.originalUrl; // e.g. https://abc.ngrok.io/twilio/events

  const isValid = twilio.validateRequest(authToken, signature, url, req.body);
  if (!isValid) return res.status(403).send('invalid signature');
  // continue processing
});
```

---

## Run locally (quick)
1. Install packages: `npm install`
2. Start server: `node server.js`
3. Run `npx ngrok http 3000` and copy the HTTPS URL to Twilio webhook (Phone Number configuration).  
4. Trigger a call to your Twilio number and watch Firestore collection `calls` update.

## Next steps I can do for you
- Add the sample `server.js` and a basic `package.json` into this repo and commit.
- Add a small client-side example to write/read Firestore from the browser (uses firebase web SDK).

If you want, I can add the server files now and mark the Twilio integration step done. 
