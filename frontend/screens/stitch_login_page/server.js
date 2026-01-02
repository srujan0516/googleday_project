const express = require('express');
const bodyParser = require('body-parser');
const admin = require('firebase-admin');
const twilio = require('twilio');

// Initialize Firebase Admin using service account file named serviceAccountKey.json
// Place your downloaded service account JSON in the same folder or set GOOGLE_APPLICATION_CREDENTIALS env var.
try {
  const serviceAccount = require('./serviceAccountKey.json');
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
} catch (e) {
  console.warn('serviceAccountKey.json not found. If running in GCP, set GOOGLE_APPLICATION_CREDENTIALS.');
  admin.initializeApp();
}
const db = admin.firestore();

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// Optional: Twilio signature validation middleware
function validateTwilio(req, res, next) {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) return next(); // skip if not configured
  const signature = req.headers['x-twilio-signature'];
  const url = (process.env.PUBLIC_URL || '') + req.originalUrl; // set PUBLIC_URL for validation (e.g. https://abc.ngrok.io)
  const params = req.body;
  try {
    const valid = twilio.validateRequest(authToken, signature, url, params);
    if (!valid) return res.status(403).send('invalid twilio signature');
  } catch (err) {
    console.warn('Twilio validation error', err);
    return res.status(403).send('invalid signature');
  }
  next();
}

app.post('/twilio/events', validateTwilio, async (req, res) => {
  const payload = req.body;
  const callId = payload.CallSid || `call_${Date.now()}`;
  const doc = db.collection('calls').doc(callId);
  try {
    await doc.set({
      from: payload.From || null,
      to: payload.To || null,
      status: payload.CallStatus || null,
      duration: payload.Duration ? Number(payload.Duration) : null,
      recordingUrl: payload.RecordingUrl || null,
      transcriptionText: payload.TranscriptionText || null,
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
