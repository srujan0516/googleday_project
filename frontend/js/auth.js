// ======================
// RECAPTCHA INITIALIZATION
// ======================
function initRecaptcha() {
  if (window.recaptchaVerifier) {
    try {
      window.recaptchaVerifier.clear();
    } catch (e) {
      console.warn("Error clearing verifier, creating new one.");
    }
  }

  // Create a fresh verifier instance
  window.recaptchaVerifier = new firebase.auth.RecaptchaVerifier(
    'recaptcha-container',
    {
      'size': 'invisible',
      'callback': (response) => {
        // reCAPTCHA solved
        console.log("✅ reCAPTCHA token generated");
      },
      'expired-callback': () => {
        console.warn("⚠️ reCAPTCHA expired, resetting...");
        initRecaptcha();
      }
    }
  );
}

// Initial call
initRecaptcha();

// ======================
// SEND OTP
// ======================
function sendOTP() {
  const phoneInput = document.getElementById("phone");
  // Remove all spaces from the input number for better UX
  const phone = phoneInput.value.replace(/\s+/g, '').trim();
  const btn = document.getElementById("btn-send");
  const btnText = document.getElementById("btn-send-text");

  // Basic E.164 validation (Starts with + followed by 10-15 digits)
  if (!/^\+[1-9]\d{10,14}$/.test(phone)) {
    alert("Please enter a valid phone number in international format (e.g., +919876543210)");
    return;
  }

  // UI Loading State
  btn.disabled = true;
  const originalText = btnText.innerText;
  btnText.innerText = "Initializing...";

  // Ensure verifier is ready
  window.recaptchaVerifier.render().then((widgetId) => {
    btnText.innerText = "Sending SMS...";

    auth.signInWithPhoneNumber(phone, window.recaptchaVerifier)
      .then(result => {
        window.confirmationResult = result;

        // Toggle Sections
        document.getElementById("phone-section").classList.add("hidden");
        document.getElementById("otp-section").classList.remove("hidden");
        document.getElementById("otp-sent-to").innerText = `Sent to ${phone}`;

        // Auto-focus OTP input
        setTimeout(() => document.getElementById("otp").focus(), 100);
      })
      .catch(err => {
        console.error("❌ SMS Send Error:", err.code, err.message);

        if (err.code === 'auth/invalid-app-credential') {
          alert("Domain Authorization Error: Please ensure '" + window.location.hostname + "' is added to Authorized Domains in Firebase Console.");
        } else {
          alert("Error: " + err.message);
        }

        // Reset for another attempt
        btn.disabled = false;
        btnText.innerText = originalText;
        initRecaptcha(); // Refresh verifier
      });
  });
}

// ======================
// VERIFY OTP
// ======================
function verifyOTP() {
  const otpInput = document.getElementById("otp");
  const otp = otpInput.value.trim();
  const btn = document.getElementById("btn-verify");
  const btnText = document.getElementById("btn-verify-text");

  if (otp.length !== 6) {
    alert("Please enter the 6-digit code sent to your phone.");
    return;
  }

  if (!window.confirmationResult) {
    alert("Session expired. Please request a new code.");
    location.reload();
    return;
  }

  // UI Loading State
  btn.disabled = true;
  const originalText = btnText.innerText;
  btnText.innerText = "Verifying...";

  console.log("🔐 Attempting verification with code:", otp);

  window.confirmationResult.confirm(otp)
    .then((result) => {
      console.log("✅ Verification successful!", result.user);
      // Success - Redirecting will be handled by onAuthStateChanged or directly here
      window.location.href = "dashboard.html";
    })
    .catch(err => {
      console.error("❌ Verification failed:", err.code, err.message);

      // Handle balance/quota issues if any
      if (err.code === 'auth/invalid-verification-code') {
        alert("The code you entered is incorrect. Please check and try again.");
      } else if (err.code === 'auth/code-expired') {
        alert("This code has expired. Please request a new one.");
        location.reload();
      } else {
        alert("Verification error: " + err.message);
      }

      // Reset UI
      btn.disabled = false;
      btnText.innerText = originalText;
      otpInput.value = "";
      otpInput.focus();
    });
}

// ======================
// AUTH STATE HANDLER
// ======================
auth.onAuthStateChanged(async user => {
  if (!user) return;

  const phone = user.phoneNumber;
  if (!phone) return; // Should not happen with SMS login

  const userRef = db.collection("users").doc(phone);
  const doc = await userRef.get();

  if (!doc.exists) {
    await userRef.set({
      phone: phone,
      subscribed: false,
      plan: "free",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    console.log("New user created in Firestore");
  } else {
    console.log("Existing user logged in");
  }
});
