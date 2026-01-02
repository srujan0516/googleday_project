const callSid = localStorage.getItem("callSid");

if (!callSid) {
  alert("No call selected");
  window.location.href = "dashboard.html";
}

// ======================
// HELPER FUNCTIONS
// ======================
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ======================
// TEXT TO SPEECH LOGIC
// ======================
function playText(btn) {
  // Stop any current speech
  window.speechSynthesis.cancel();

  // Get text from the sibling paragraph
  const p = btn.parentElement.querySelector('p');
  if (!p) return;
  const text = p.innerText;

  if (!text) return;

  const utterance = new SpeechSynthesisUtterance(text);

  // Robust voice selection
  const voices = window.speechSynthesis.getVoices();
  // Try to find a good English voice
  const voice = voices.find(v => v.lang === 'en-US' && v.name.includes('Google')) ||
    voices.find(v => v.lang.startsWith('en-US')) ||
    voices.find(v => v.lang.startsWith('en')) ||
    voices[0];

  if (voice) utterance.voice = voice;
  utterance.lang = 'en-US';
  utterance.rate = 0.9;
  utterance.pitch = 1.0;

  // Visual feedback on button
  const icon = btn.querySelector('.material-symbols-outlined');
  const originalIcon = icon.innerText;

  utterance.onstart = () => {
    icon.innerText = 'volume_up';
    btn.classList.add('text-primary');
  };

  utterance.onend = () => {
    icon.innerText = originalIcon;
    btn.classList.remove('text-primary');
  };

  utterance.onerror = (event) => {
    console.error('SpeechSynthesisUtterance error', event);
    icon.innerText = originalIcon;
    btn.classList.remove('text-primary');
  };

  window.speechSynthesis.speak(utterance);
}

// Pre-load voices for some browsers
window.speechSynthesis.getVoices();
if (speechSynthesis.onvoiceschanged !== undefined) {
  speechSynthesis.onvoiceschanged = window.speechSynthesis.getVoices;
}

// ======================
// UI GENERATION
// ======================
function makeEntry(who, text, ts) {
  const time = ts ? (ts.toDate ? ts.toDate().toLocaleString() : new Date(ts).toLocaleString()) : '';
  const isAI = who === 'AI' || who === 'AI Teacher';

  if (isAI) {
    return `
      <div class="flex items-start gap-3">
        <div class="bg-center bg-no-repeat aspect-square bg-cover rounded-full w-10 shrink-0 border border-gray-200 dark:border-gray-700 bg-slate-100 flex items-center justify-center">
            <span class="material-symbols-outlined text-primary text-xl">smart_toy</span>
        </div>
        <div class="flex flex-col gap-2 items-start">
          <p class="text-slate-500 dark:text-slate-400 text-xs font-medium">${who} · ${time}</p>
          <div class="flex items-center gap-3">
            <p class="text-base font-normal leading-relaxed max-w-md rounded-2xl rounded-tl-none px-4 py-3 shadow-sm bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">${text || ''}</p>
            <button class="text-slate-400 hover:text-primary transition-colors" onclick="playText(this)">
              <span class="material-symbols-outlined text-xl">play_circle</span>
            </button>
          </div>
        </div>
      </div>
    `;
  } else {
    return `
      <div class="flex items-start gap-3 justify-end">
        <div class="flex flex-col gap-2 items-end">
          <p class="text-slate-500 dark:text-slate-400 text-xs font-medium">${who} · ${time}</p>
          <div class="flex items-center gap-3">
            <button class="text-slate-400 hover:text-primary transition-colors" onclick="playText(this)">
              <span class="material-symbols-outlined text-xl">play_circle</span>
            </button>
            <p class="text-base font-normal leading-relaxed max-w-md rounded-2xl rounded-tr-none px-4 py-3 shadow-sm bg-primary text-white">${text || ''}</p>
          </div>
        </div>
        <div class="bg-center bg-no-repeat aspect-square bg-cover rounded-full w-10 shrink-0 border border-gray-200 dark:border-gray-700 bg-slate-100 flex items-center justify-center">
            <span class="material-symbols-outlined text-slate-400 text-xl">person</span>
        </div>
      </div>
    `;
  }
}

// ======================
// DATA LISTENER & DOWNLOAD
// ======================
let transcriptData = [];

function downloadTranscript() {
  if (transcriptData.length === 0) {
    alert("No transcript data to download.");
    return;
  }

  let content = `Call Transcript - SID: ${callSid}\n`;
  content += `Date: ${new Date().toLocaleString()}\n`;
  content += `==========================================\n\n`;

  transcriptData.forEach(item => {
    content += `[${item.time}] ${item.who.toUpperCase()}:\n${item.text}\n\n`;
  });

  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `transcript_${callSid}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

document.getElementById("btnDownload").addEventListener("click", downloadTranscript);

db.collection("conversations")
  .where("callSid", "==", callSid)
  .orderBy("timestamp")
  .onSnapshot(snapshot => {
    const chat = document.getElementById("chat");
    if (!chat) return;
    chat.innerHTML = "";
    transcriptData = [];

    if (snapshot.empty) {
      chat.innerHTML = '<div class="transcript-empty text-center py-20 text-slate-400">No transcript available for this call.</div>';
      return;
    }

    snapshot.forEach(doc => {
      const d = doc.data();
      const time = d.timestamp ? (d.timestamp.toDate ? d.timestamp.toDate().toLocaleString() : new Date(d.timestamp).toLocaleString()) : 'Unknown';

      if (d.userText) {
        chat.innerHTML += makeEntry('You', escapeHtml(d.userText), d.timestamp);
        transcriptData.push({ who: 'You', text: d.userText, time });
      }
      if (d.aiText) {
        chat.innerHTML += makeEntry('AI', escapeHtml(d.aiText), d.timestamp);
        transcriptData.push({ who: 'AI Teacher', text: d.aiText, time });
      }
    });
  });
