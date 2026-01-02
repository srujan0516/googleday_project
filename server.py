from flask import Flask, request, Response
from twilio.twiml.voice_response import VoiceResponse, Gather
from twilio.rest import Client
from datetime import datetime, timezone
import os
import firebase_admin
from firebase_admin import credentials, firestore
from teacher_text import get_teacher_reply
import json
from dotenv import load_dotenv

load_dotenv()  # Load environment variables from .env file

# =========================
# CONFIG
# =========================

# Twilio credentials
TWILIO_ACCOUNT_SID = os.environ.get("TWILIO_ACCOUNT_SID")
TWILIO_AUTH_TOKEN = os.environ.get("TWILIO_AUTH_TOKEN")

if not TWILIO_ACCOUNT_SID or not TWILIO_AUTH_TOKEN:
    raise Exception("❌ Twilio credentials not set in environment variables")

FREE_DAILY_LIMIT_SECONDS = 600  # 10 minutes

twilio_client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)

# =========================
# FLASK APP
# =========================

print("Starting Twilio Flask server...")
app = Flask(__name__)

# =========================
# FIREBASE INITIALIZATION
# =========================

if not firebase_admin._apps:
    # Try to load from environment variable first
    firebase_key_json = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON")
    
    if firebase_key_json:
        try:
            cred_dict = json.loads(firebase_key_json)
            cred = credentials.Certificate(cred_dict)
            firebase_admin.initialize_app(cred)
            print("🔥 Firebase initialized from environment variable")
        except Exception as e:
            print(f"❌ Failed to initialize Firebase from ENV: {e}")
            # Fallback to file if ENV fails
            if os.path.exists("firebase_key.json"):
                cred = credentials.Certificate("firebase_key.json")
                firebase_admin.initialize_app(cred)
                print("🔥 Firebase initialized from firebase_key.json")
    elif os.path.exists("firebase_key.json"):
        cred = credentials.Certificate("firebase_key.json")
        firebase_admin.initialize_app(cred)
        print("🔥 Firebase initialized from firebase_key.json")
    else:
        print("❌ No Firebase credentials found!")

db = firestore.client()
print("🔥 Firebase Firestore initialized")

# =========================
# HELPERS
# =========================

def get_today_key(phone):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    return f"{phone}_{today}", today

# =========================
# CALL START
# =========================

@app.route("/voice", methods=["POST", "GET"])
def voice():
    call_sid = request.form.get("CallSid")
    from_number = request.form.get("From")

    print("=== CALL STARTED ===")
    print("Call SID:", call_sid)
    print("From:", from_number)
    print("====================")

    # 🔍 Check subscription
    user_doc = db.collection("users").document(from_number).get()
    subscribed = user_doc.exists and user_doc.to_dict().get("subscribed", False)

    # 🔒 Enforce free daily limit
    if not subscribed:
        usage_id, today = get_today_key(from_number)
        usage_doc = db.collection("usage").document(usage_id).get()
        seconds_used = usage_doc.to_dict().get("secondsUsed", 0) if usage_doc.exists else 0

        if seconds_used >= FREE_DAILY_LIMIT_SECONDS:
            resp = VoiceResponse()
            resp.say(
                "You have reached your free practice limit for today. "
                "Please upgrade to continue learning. Thank you."
            )
            resp.hangup()
            print("⛔ Free daily limit reached")
            return Response(str(resp), mimetype="text/xml")

    # 🔥 Save call start
    db.collection("calls").document(call_sid).set({
        "phone": from_number,
        "status": "in-progress",
        "startedAt": firestore.SERVER_TIMESTAMP
    }, merge=True)

    resp = VoiceResponse()
    gather = Gather(
        input="speech",
        timeout=5,
        speech_timeout="auto",
        speech_model="phone_call",
        language="en-US",
        action="/gather",
        method="POST"
    )
    gather.say(
        "Hello. I am your Communication Trainer. "
        "Please say one sentence in English after the beep."
    )
    resp.append(gather)

    return Response(str(resp), mimetype="text/xml")

# =========================
# USER SPEAKS
# =========================

@app.route("/gather", methods=["POST"])
def gather():
    call_sid = request.form.get("CallSid")
    from_number = request.form.get("From")
    speech_text = request.form.get("SpeechResult", "").strip()

    print("=== USER SPOKE ===")
    print("Speech:", speech_text)
    print("==================")

    resp = VoiceResponse()

    if not speech_text:
        resp.say("Sorry, I did not hear you. Please try again.")
        resp.redirect("/voice")
        return Response(str(resp), mimetype="text/xml")

    # 🤖 AI reply
    reply = get_teacher_reply(speech_text)

    print("=== AI REPLY ===")
    print(reply)
    print("================")

    resp.say(" ".join(reply.splitlines()))

    gather = Gather(
        input="speech",
        timeout=5,
        speech_timeout="auto",
        speech_model="phone_call",
        language="en-US",
        action="/gather",
        method="POST"
    )
    gather.say("Now answer the question.")
    resp.append(gather)

    # 🔥 Save conversation
    db.collection("conversations").add({
        "callSid": call_sid,
        "phone": from_number,
        "userText": speech_text,
        "aiText": reply,
        "timestamp": firestore.SERVER_TIMESTAMP
    })

    return Response(str(resp), mimetype="text/xml")

# =========================
# CALL ENDED (NO TWILIO API CALL)
# =========================

@app.route("/call-ended", methods=["POST"])
def call_ended():
    call_sid = request.form.get("CallSid")
    from_number = request.form.get("From")
    duration = int(request.form.get("CallDuration") or 0)

    print("=== CALL ENDED ===")
    print("Call SID:", call_sid)
    print("Duration:", duration)

    try:
        db.collection("calls").document(call_sid).update({
            "status": "completed",
            "duration": duration,
            "endedAt": firestore.SERVER_TIMESTAMP
        })

        user_doc = db.collection("users").document(from_number).get()
        subscribed = user_doc.exists and user_doc.to_dict().get("subscribed", False)

        if not subscribed:
            usage_id, today = get_today_key(from_number)
            db.collection("usage").document(usage_id).set({
                "phone": from_number,
                "date": today,
                "secondsUsed": firestore.Increment(duration)
            }, merge=True)

            print("✅ Usage updated:", duration, "seconds")

        print("✅ Call completed successfully")

    except Exception as e:
        print("❌ Error processing call end:", e)

    print("=================")
    return ("", 200)

# =========================
# RUN SERVER
# =========================

if __name__ == "__main__":
    app.run(port=5000, debug=True)
