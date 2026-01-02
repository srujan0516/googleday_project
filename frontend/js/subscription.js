async function subscribe() {
  const btn = document.getElementById('btnSubscribe');
  if (btn) { btn.disabled = true; btn.innerText = 'Processing...'; }

  try {
    const user = auth.currentUser;
    if (!user) {
      alert("Please login first");
      if (btn) { btn.disabled = false; btn.innerText = 'Subscribe Now'; }
      return;
    }

    const phone = user.phoneNumber || user.uid;

    // Premium = 30 days
    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setDate(now.getDate() + 30);

    const userRef = db.collection('users').doc(phone);

    // ensure user doc exists (merge)
    await userRef.set({ phone }, { merge: true });

    // write subscription info
    await userRef.update({
      subscribed: true,
      plan: 'premium',
      expiresAt: firebase.firestore.Timestamp.fromDate(expiresAt),
      lastPaymentAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    // create transaction record
    const tx = {
      transactionId: 'txn_' + Date.now(),
      amount: 30,
      currency: 'INR',
      plan: 'premium',
      note: 'Monthly subscription',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    await userRef.collection('transactions').add(tx);

    alert('🎉 Subscription activated!');
    window.location.href = 'dashboard.html';
  } catch (err) {
    console.error('Subscription error', err);
    alert('Unable to complete subscription: ' + (err.message || err));
    if (btn) { btn.disabled = false; btn.innerText = 'Subscribe Now'; }
  }
}

// Update subscription UI when auth state changes
const statusEl = document.getElementById('subStatus');
const btnEl = document.getElementById('btnSubscribe');

function showStatus(textHtml){
  if(!statusEl) return;
  statusEl.innerHTML = textHtml;
}

auth.onAuthStateChanged(async user => {
  if (!statusEl) return;
  if (!user) {
    showStatus('Please sign in to manage your subscription.');
    if(btnEl) btnEl.style.display = 'inline-block';
    return;
  }

  try {
    const phone = user.phoneNumber || user.uid;
    const doc = await db.collection('users').doc(phone).get();
    if (!doc.exists) {
      showStatus('Plan: free · Not subscribed');
      if(btnEl) btnEl.style.display = 'inline-block';
      return;
    }

    const data = doc.data();
    // check expiry
    if (data.subscribed && data.expiresAt) {
      const now = new Date();
      const expiry = data.expiresAt.toDate();
      if (now > expiry) {
        // subscription expired — reflect status
        await db.collection('users').doc(phone).update({ subscribed: false, plan: 'free' });
        showStatus('Plan: free · Not subscribed (previous subscription expired)');
        if(btnEl) btnEl.style.display = 'inline-block';
        return;
      }
    }

    if (data.subscribed) {
      const expires = data.expiresAt ? data.expiresAt.toDate().toLocaleString() : '—';
      showStatus(`<strong>Plan:</strong> ${data.plan || 'premium'} · <strong>Expires:</strong> ${expires}`);
      if (btnEl) btnEl.style.display = 'none';
    } else {
      showStatus('Plan: free · Not subscribed');
      if (btnEl) btnEl.style.display = 'inline-block';
    }
  } catch (err) {
    console.error('Unable to load subscription status', err);
    showStatus('Unable to load subscription status.');
    if (btnEl) btnEl.style.display = 'inline-block';
  }
});
