console.log("🔥 dashboard.js loaded");

auth.onAuthStateChanged(async user => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  const phone = user.phoneNumber;
  console.log("Logged in as:", phone);

  // usageInfo is not present in HTML, so remove its usage
  const upgradeBanner = document.getElementById("upgradeBanner");
  const upgradeText = document.getElementById("upgradeText");
  const upgradeLink = document.getElementById("upgradeLink");
  const table = document.getElementById("callsTable");
  const tableBody = table.querySelector('tbody') || table;
  const planBadge = document.getElementById('planBadge');
  const todayUsage = document.getElementById('todayUsage');
  const totalSessionsEl = document.getElementById('totalSessions');
  const totalMinutesEl = document.getElementById('totalMinutes');
  const avgDurationEl = document.getElementById('avgDuration');

  // ===============================
  // LOAD USER DATA
  // ===============================
  const userRef = db.collection("users").doc(phone);
  let userDoc = await userRef.get();

  if (!userDoc.exists) {
    await userRef.set({
      phone,
      subscribed: false,
      plan: "free",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    userDoc = await userRef.get();
  }

  let userData = userDoc.data();

  // ===============================
  // DETERMINE PREMIUM STATUS (FIXED)
  // ===============================
  let isPremium = false;
  let daysLeft = 0;

  if (
    userData.subscribed === true &&
    userData.plan === "premium" &&
    userData.expiresAt
  ) {
    const now = new Date();
    const expiry = userData.expiresAt.toDate();

    if (now < expiry) {
      isPremium = true;
      daysLeft = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));
    } else {
      // 🔥 Expired → downgrade
      await userRef.update({
        subscribed: false,
        plan: "free"
      });
      isPremium = false;
    }
  }

  // set plan badge
  if (planBadge) planBadge.innerText = userData.plan ? userData.plan.toUpperCase() : 'FREE';

  // ===============================
  // LOAD CALL HISTORY & STATS
  // ===============================
  // ensure table header exists (was moved to thead in HTML)
  if (tableBody && tableBody.tagName === 'TBODY') tableBody.innerHTML = '';
  db.collection("calls")
    .where("phone", "==", phone)
    .orderBy("startedAt", "desc")
    .onSnapshot(snapshot => {
      // clear previous rows
      if (tableBody && tableBody.tagName === 'TBODY') tableBody.innerHTML = '';

      let todaySeconds = 0;
      let allSeconds = 0;
      let sessionCount = 0;
      const now = new Date();
      const todayStart = new Date(now.setHours(0, 0, 0, 0));

      snapshot.forEach(doc => {
        const data = doc.data();
        sessionCount++;

        const row = (tableBody && tableBody.tagName === 'TBODY') ? tableBody.insertRow() : table.insertRow();
        row.className = "hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors";

        const startedAt = data.startedAt?.toDate();
        const c1 = row.insertCell(0);
        c1.className = "p-4 font-medium text-slate-700 dark:text-slate-300";
        c1.innerText = startedAt ? startedAt.toLocaleString() : "-";

        // normalize duration to seconds
        let durationSec = Number(data.duration) || 0;
        allSeconds += durationSec;

        // Check if call was today
        if (startedAt && startedAt >= todayStart) {
          todaySeconds += durationSec;
        }

        const c2 = row.insertCell(1);
        c2.className = "p-4 text-slate-500 dark:text-slate-400";
        c2.innerText = `${Math.floor(durationSec / 60)}m ${durationSec % 60}s`;

        const c3 = row.insertCell(2);
        c3.className = "p-4";
        const status = (data.status || "in-progress").toLowerCase();
        let statusClass = "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400";
        if (status === 'completed') statusClass = "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";

        c3.innerHTML = `<span class="px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusClass}">${status}</span>`;

        const btn = document.createElement("button");
        btn.className = "px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-sm ";

        if (isPremium) {
          btn.innerHTML = `<div class="flex items-center gap-1"><span class="material-symbols-outlined text-sm">description</span> View Transcript</div>`;
          btn.classList.add("bg-primary", "text-white", "hover:bg-primary/90");
          btn.onclick = () => {
            localStorage.setItem("callSid", doc.id);
            window.location.href = "transcripts.html";
          };
        } else {
          btn.innerHTML = `<div class="flex items-center gap-1"><span class="material-symbols-outlined text-sm">lock</span> Upgrade</div>`;
          btn.classList.add("bg-slate-100", "text-slate-600", "dark:bg-slate-800", "dark:text-slate-400", "hover:bg-slate-200");
          btn.onclick = () => {
            window.location.href = "subscription.html";
          };
        }

        const c4 = row.insertCell(3);
        c4.className = "p-4 text-right";
        c4.appendChild(btn);
      });

      // Update Top Stats Card
      if (totalSessionsEl) totalSessionsEl.innerText = sessionCount;
      if (totalMinutesEl) totalMinutesEl.innerText = Math.floor(allSeconds / 60);
      if (avgDurationEl) {
        const avg = sessionCount > 0 ? (allSeconds / sessionCount / 60).toFixed(1) : 0;
        avgDurationEl.innerHTML = `${avg}<span class="text-lg ml-1 text-slate-400 dark:text-slate-500 font-normal">min</span>`;
      }

      // Update Today's Usage Label
      const min = Math.floor(todaySeconds / 60);
      const sec = todaySeconds % 60;
      if (isPremium) {
        if (upgradeBanner) upgradeBanner.style.display = "none";
        if (planBadge) planBadge.innerText = 'PREMIUM';
        if (todayUsage) todayUsage.innerText = `${min}m ${sec}s`;
        if (upgradeText) upgradeText.innerText = '';
      } else {
        if (todayUsage) todayUsage.innerText = `${min}m ${sec}s`;
        if (upgradeBanner) upgradeBanner.style.display = "flex";
        if (upgradeText) upgradeText.innerText = `Free plan: Limited access. Today you used ${min}m ${sec}s out of 10 minutes.`;
        if (upgradeLink) { upgradeLink.href = 'subscription.html'; upgradeLink.style.display = 'inline-block'; }
        if (planBadge) planBadge.innerText = 'FREE';
      }
    });
});

// ===============================
// LOGOUT
// ===============================
function logout() {
  auth.signOut().then(() => {
    window.location.href = "login.html";
  });
}
