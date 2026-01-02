// Settings interactions: theme toggle, load subscription and transactions, logout

document.addEventListener("DOMContentLoaded", () => {
  setupTheme();
  document.getElementById("btnLogout").addEventListener("click", logout);
  document.getElementById("themeToggle").addEventListener("change", toggleTheme);

  // load user-specific info when authenticated
  auth.onAuthStateChanged(user => {
    if (!user) {
      document.getElementById("userPhone").innerText = "Not signed in";
      document.getElementById("subInfo").innerText = "Not signed in";
      document.getElementById("transactionsArea").innerText = "Please sign in to view transactions.";
      return;
    }

    document.getElementById("userPhone").innerText = user.phoneNumber || "No phone number";

    loadSubscription(user).catch(err => {
      console.error(err);
      document.getElementById("subInfo").innerText = "Unable to load subscription.";
    });

    loadTransactions(user).catch(err => {
      console.error(err);
      document.getElementById("transactionsArea").innerText = "Unable to load transactions.";
    });
  });

  setupFAQ();
});

function setupTheme() {
  const saved = localStorage.getItem("theme") || "light";
  const toggle = document.getElementById("themeToggle");
  const html = document.documentElement;
  const body = document.body;

  if (saved === "dark") {
    html.classList.add("dark");
    body.classList.add("dark");
    if (toggle) toggle.checked = true;
  } else {
    html.classList.remove("dark");
    body.classList.remove("dark");
    if (toggle) toggle.checked = false;
  }
}

function toggleTheme(e) {
  const html = document.documentElement;
  const body = document.body;

  if (e.target.checked) {
    html.classList.add("dark");
    body.classList.add("dark");
    localStorage.setItem("theme", "dark");
  } else {
    html.classList.remove("dark");
    body.classList.remove("dark");
    localStorage.setItem("theme", "light");
  }
}

async function loadSubscription(user) {
  const phone = user.phoneNumber || user.uid;
  const userRef = db.collection("users").doc(phone);
  const doc = await userRef.get();
  let html = "";

  if (!doc.exists) {
    html = "You have no subscription. (Free plan)";
  } else {
    const data = doc.data();
    if (data.subscribed) {
      const expires = data.expiresAt ? data.expiresAt.toDate().toLocaleDateString() : "—";
      html = `Plan: ${data.plan || 'free'} · Expires: ${expires}`;
    } else {
      html = `Plan: free · Not subscribed`;
    }
  }

  document.getElementById("subInfo").innerText = html;
}

async function loadTransactions(user) {
  const phone = user.phoneNumber || user.uid;
  const txArea = document.getElementById("transactionsArea");
  const txRef = db.collection("users").doc(phone).collection("transactions").orderBy("createdAt", "desc");

  const snapshot = await txRef.limit(10).get();
  if (snapshot.empty) {
    txArea.innerHTML = '<div class="small muted">No transactions found.</div>';
    return;
  }

  let table = `<table><tr><th>Date</th><th>Amount</th><th>Note</th></tr>`;
  snapshot.forEach(doc => {
    const d = doc.data();
    const when = d.createdAt ? d.createdAt.toDate().toLocaleString() : "-";
    const amount = d.amount ? `₹${d.amount}` : (d.price ? `₹${d.price}` : "-");
    const note = d.note || d.description || "Subscription";
    table += `<tr><td>${when}</td><td>${amount}</td><td>${note}</td></tr>`;
  });
  table += `</table>`;
  txArea.innerHTML = table;
}

function setupFAQ() {
  document.querySelectorAll('.faq-item').forEach(item => {
    item.addEventListener('click', () => {
      const ans = item.querySelector('.faq-answer');
      const shown = ans.style.display === 'block';
      document.querySelectorAll('.faq-answer').forEach(a => a.style.display = 'none');
      ans.style.display = shown ? 'none' : 'block';
    });
  });
}

function logout() {
  auth.signOut().then(() => {
    window.location.href = "login.html";
  });
}
