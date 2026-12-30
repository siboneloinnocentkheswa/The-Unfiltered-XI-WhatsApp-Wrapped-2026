(function () {
  "use strict";
  const D = window.WRAPPED_DATA;
  if (!D) { console.error("WRAPPED_DATA not found."); return; }

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // ===== WEB AUDIO API SOUND & VIBE ENGINE =====
  let audioCtx = null, soundOn = false, bgInterval = null, beatStep = 0;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return true;
  }
  function playTone(freq, dur, type = "sine", vol = 0.08, delay = 0) {
    if (!soundOn || !ensureAudio()) return;
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur);
  }
  function sfxClick() { playTone(520, 0.06, "triangle", 0.05); }
  function sfxNominees() { playTone(392, 0.14, "triangle", 0.07, 0); playTone(494, 0.18, "triangle", 0.07, 0.09); }
  function sfxReveal() {
    [0, 0.07, 0.14, 0.21, 0.28].forEach((d, i) => playTone(160 + i * 25, 0.06, "sawtooth", 0.04, d));
    playTone(523.25, 0.45, "triangle", 0.09, 0.36);
    playTone(659.25, 0.45, "triangle", 0.08, 0.42);
    playTone(783.99, 0.55, "triangle", 0.09, 0.48);
  }
  const bassNotes = [110, 110, 130.81, 98];
  function startBgBeat() {
    stopBgBeat(); beatStep = 0;
    bgInterval = setInterval(() => {
      if (!soundOn) return;
      const step = beatStep % 8;
      if (step === 0 || step === 4) playTone(bassNotes[Math.floor(beatStep / 4) % bassNotes.length], 0.35, "sine", 0.045);
      if (step === 2 || step === 6) playTone(660, 0.04, "triangle", 0.015);
      beatStep++;
    }, 340);
  }
  function stopBgBeat() { if (bgInterval) { clearInterval(bgInterval); bgInterval = null; } }
  function setSound(state) {
    soundOn = state;
    if (soundOn) { ensureAudio(); startBgBeat(); playTone(440, 0.15, "triangle", 0.06); showToast("Vibes ON 🔊 (award drumrolls active)"); }
    else { stopBgBeat(); showToast("Sound muted 🔇"); }
    const tb = $("#soundToggle"); if (tb) { tb.textContent = soundOn ? "🔊 Vibes ON" : "🔇 Sound"; tb.classList.toggle("on", soundOn); }
    const hb = $("#heroSoundBtn"); if (hb) hb.textContent = soundOn ? "Mute 🔇" : "Vibes 🔊";
  }
  $("#soundToggle")?.addEventListener("click", () => setSound(!soundOn));
  $("#heroSoundBtn")?.addEventListener("click", () => setSound(!soundOn));

  let toastTimer = null;
  function showToast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2500);
  }
  function copyText(text, label) {
    sfxClick();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(label || "Copied!"), () => showToast("Open on HTTPS for one-tap copy."));
    } else showToast("Open on HTTPS for one-tap copy.");
  }
  function esc(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  window.addEventListener("scroll", () => {
    const h = document.documentElement;
    $("#progressFill").style.width = `${((h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100).toFixed(1)}%`;
  }, { passive: true });

  const drawer = $("#mobileDrawer");
  $("#menuBtn").addEventListener("click", () => { sfxClick(); drawer.hidden = false; });
  $("#drawerClose").addEventListener("click", () => { drawer.hidden = true; });
  drawer.addEventListener("click", (e) => { if (e.target === drawer) drawer.hidden = true; });
  $$(".drawer-link").forEach((a) => a.addEventListener("click", () => { drawer.hidden = true; }));

  // Hero counters
  $$(".kpi-val[data-count]").forEach((el) => {
    const target = Number(el.dataset.count), dur = 950, start = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - start) / dur);
      el.textContent = Math.floor(target * (1 - Math.pow(1 - p, 3))).toLocaleString();
      if (p < 1) requestAnimationFrame(tick); else el.textContent = target.toLocaleString();
    }
    requestAnimationFrame(tick);
  });

  // 02: Timeline
  $("#timelineContainer").innerHTML = D.timeline.map((t) => `
    <div class="tl-item type-${esc(t.type)}">
      <div class="tl-date">${esc(t.date)}</div>
      <div class="tl-title">${esc(t.title)}</div>
      <div class="tl-desc">${esc(t.desc)}</div>
    </div>`).join("");

  // 03: Greatest Eras
  $("#erasGrid").innerHTML = (D.eras || []).map((e) => `
    <article class="hall-card">
      <div class="hall-num">${esc(e.era)}</div>
      <h3 class="hall-title">${esc(e.title)}</h3>
      <p class="hall-desc">${esc(e.desc)}</p>
    </article>`).join("");

  // 04: Main Cast Spotlights (top 8 personalities)
  $("#castGrid").innerHTML = D.members.slice(0, 8).map((x) => `
    <div class="member-card" data-member="${esc(x.name)}">
      <div class="member-head"><span class="member-rank">#${x.rank}</span><span class="status-dot">${esc(x.identity_status)}</span></div>
      <div class="member-name">${esc(x.name)}</div>
      <div class="member-tag">${esc(x.tag)}</div>
      <p style="font-size:0.78rem;color:var(--muted);margin-top:4px;">${esc(x.bio.slice(0, 100))}${x.bio.length > 100 ? "…" : ""}</p>
    </div>`).join("");
  $$("#castGrid .member-card").forEach((c) => c.addEventListener("click", () => { sfxClick(); openMemberModal(c.dataset.member); }));

  // 05: Compact Quick Stats
  const m = D.meta;
  $("#recordsGrid").innerHTML = [
    { val: m.busiest_day.count.toLocaleString(), lbl: "Busiest Day", sub: m.busiest_day.date },
    { val: m.quietest_day.count, lbl: "Quietest Day", sub: m.quietest_day.date },
    { val: `${m.best_session.count} msgs`, lbl: "Longest Session", sub: "Oct 26 (3.5 hrs)" },
    { val: `${m.peak_5min.count} / 5m`, lbl: "Peak Burst", sub: m.peak_5min.bucket },
  ].map((r) => `<div class="rec-card"><div class="rec-val">${esc(r.val)}</div><div class="rec-lbl">${esc(r.lbl)}</div><div class="rec-sub">${esc(r.sub)}</div></div>`).join("");

  const monthNames = { "06": "Jun", "07": "Jul", "08": "Aug", "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dec" };
  const maxMo = Math.max(...D.months.map((x) => x.count));
  $("#monthlyChart").innerHTML = D.months.map((x) => `
    <div class="bar-col"><span class="bar-num">${(x.count / 1000).toFixed(1)}k</span><div class="bar-fill" style="height:${Math.round((x.count / maxMo) * 100)}%"></div><span class="bar-lbl">${monthNames[x.month.slice(5)] || x.month}</span></div>`).join("");
  $("#emojiWall").innerHTML = D.top_emojis.slice(0, 9).map((e) => `<div class="emoji-tile"><span class="emoji-glyph">${esc(e.emoji)}</span><span class="emoji-cnt">${e.count.toLocaleString()}</span></div>`).join("");

  // Quotes helper
  function renderQuotes(elId, items, cls) {
    $(elId).innerHTML = items.map((q) => `
      <article class="quote-card ${cls}">
        <div class="quote-tag">${esc(q.tag)}</div>
        <p class="quote-text">“${esc(q.quote)}”</p>
        <div class="quote-meta"><strong>${esc(q.sender)}</strong><span>${esc(q.date)}</span></div>
        <div class="quote-ctx">${esc(q.context)}</div>
      </article>`).join("");
  }
  renderQuotes("#rageGrid", D.rage_moments, "rage-card");
  renderQuotes("#lolGrid", D.lol_moments, "lol-card");
  renderQuotes("#wholesomeGrid", D.wholesome_moments, "wholesome-card");
  renderQuotes("#randomGrid", D.random_moments, "random-card");

  // 09: GROUP LORE HALL OF FAME (WhatsApp-style documentary replays!)
  $("#loreGrid").innerHTML = (D.lore_stories || []).map((st) => `
    <article class="lore-card">
      <div class="lore-head">
        <span class="lore-tag">${esc(st.tag)}</span>
        <span class="lore-date">${esc(st.date)}</span>
      </div>
      <h3 class="lore-title">${esc(st.title)}</h3>
      <p class="lore-summary">${esc(st.summary)}</p>
      <div class="chat-replay">
        ${st.dialogue.map((line) => `
          <div class="chat-bubble ${line.sender === "WhatsApp System" ? "sys" : ""}">
            <div class="cb-meta"><strong>${esc(line.sender)}</strong><span>${esc(line.time)}</span></div>
            <div class="cb-text">${esc(line.text)}</div>
          </div>`).join("")}
      </div>
    </article>`).join("");

  // 10: Football bars
  function renderHBars(elId, items) {
    const maxV = Math.max(1, ...items.map((x) => x.count));
    $(elId).innerHTML = items.map((x) => `<div class="h-row"><div class="h-meta"><span>${esc(x.name)}</span><span>${x.count}</span></div><div class="h-track"><div class="h-fill" style="width:${Math.round((x.count / maxV) * 100)}%"></div></div></div>`).join("");
  }
  renderHBars("#playersChart", D.top_players.slice(0, 8));
  renderHBars("#clubsChart", D.top_clubs.slice(0, 6));
  renderHBars("#compsChart", D.top_competitions.slice(0, 5));

  // 11: 33 AWARDS + LIVE SCOREBOARD
  const nomShown = new Set(), revealed = new Set();
  function renderScoreboard() {
    $("#revealedCount").textContent = `${revealed.size} / ${D.awards.length} revealed`;
    if (revealed.size === 0) {
      $("#scoreboardList").innerHTML = `<p style="color:var(--muted);font-size:0.86rem;">Reveal awards above to watch the live trophy table fill up!</p>`;
      return;
    }
    const tally = {};
    D.awards.forEach((a) => {
      if (!revealed.has(a.id)) return;
      if (a.winner.includes(" & ")) {
        a.winner.split(" & ").forEach((p) => { tally[p.trim()] = (tally[p.trim()] || 0) + 1; });
      } else {
        tally[a.winner] = (tally[a.winner] || 0) + 1;
      }
    });
    const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1]);
    $("#scoreboardList").innerHTML = sorted.map(([w, cnt]) => `
      <div class="sb-row"><span>${esc(w)}</span><strong>${"🏆".repeat(Math.min(cnt, 6))} ${cnt}</strong></div>`).join("");
  }

  function renderAwards() {
    $("#awardsGrid").innerHTML = D.awards.map((a) => {
      const hasNom = nomShown.has(a.id) || revealed.has(a.id);
      const isOpen = revealed.has(a.id);
      return `
        <article class="award-card ${isOpen ? "revealed" : ""}" data-id="${esc(a.id)}">
          <div class="award-top"><span class="award-icon">${a.icon}</span><span class="award-conf">Confidence: ${esc(a.confidence)}</span></div>
          <h3 class="award-title">${esc(a.title)}</h3>
          ${hasNom ? `<div class="award-nominees"><strong>Nominees:</strong> ${esc([a.winner, ...a.nominees].join(" · "))}</div>` : ""}
          ${isOpen ? `
            <div class="award-winner">🏆 ${esc(a.winner)}</div>
            <div class="award-stat">${esc(a.stat)}</div>
            <p class="award-reason">${esc(a.reason)}</p>
            <div class="award-evidence">Evidence: ${esc(a.evidence)}</div>
            <button class="btn btn-ghost btn-sm share-award-btn" data-id="${esc(a.id)}">Copy Share Card 📋</button>
          ` : `
            <div class="award-sealed">
              ${!hasNom ? `<button class="btn btn-ghost btn-sm nom-btn" data-id="${esc(a.id)}">1. Show Nominees 👀</button>` : ""}
              <button class="btn btn-gold btn-sm reveal-one-btn" data-id="${esc(a.id)}">${hasNom ? "Reveal Winner ✨" : "2. Reveal Winner ✨"}</button>
            </div>
          `}
        </article>`;
    }).join("");

    $$(".nom-btn").forEach((b) => b.addEventListener("click", () => { sfxNominees(); nomShown.add(b.dataset.id); renderAwards(); }));
    $$(".reveal-one-btn").forEach((b) => b.addEventListener("click", () => { sfxReveal(); revealed.add(b.dataset.id); renderAwards(); renderScoreboard(); }));
    $$(".share-award-btn").forEach((b) => b.addEventListener("click", () => {
      const a = D.awards.find((x) => x.id === b.dataset.id);
      if (!a) return;
      copyText(`🏆 THE UNFILTERED XI WRAPPED 2026\n${a.icon} ${a.title}\nWinner: ${a.winner}\nStat: ${a.stat}\n\n#TheUnfilteredXI #KAppsStudio`, `Copied ${a.title} card!`);
    }));
    renderScoreboard();
  }
  $("#revealAllBtn").addEventListener("click", () => {
    sfxReveal(); D.awards.forEach((a) => { nomShown.add(a.id); revealed.add(a.id); });
    renderAwards(); showToast(`All ${D.awards.length} award winners revealed!`);
  });
  $("#hideAllBtn").addEventListener("click", () => { sfxClick(); nomShown.clear(); revealed.clear(); renderAwards(); });
  renderAwards();

  // 12: ALL 41 MEMBERS
  let activeTier = "all", searchTerm = "";
  function renderMembers() {
    const filtered = D.members.filter((x) => (activeTier === "all" || x.tier === activeTier) && x.name.toLowerCase().includes(searchTerm));
    $("#membersGrid").innerHTML = filtered.map((x) => {
      const stClass = x.identity_status === "Flagged Discrepancy" ? "flagged" : (x.identity_status === "Unresolved" ? "unresolved" : "");
      return `
        <div class="member-card" data-member="${esc(x.name)}">
          <div class="member-head"><span class="member-rank">#${x.rank}</span><span class="status-dot ${stClass}">${esc(x.identity_status)}</span></div>
          <div class="member-name">${esc(x.name)}</div>
          <div class="member-tag">${esc(x.tag)}</div>
          <div class="member-foot"><strong>${x.messages.toLocaleString()} msgs</strong><span>${x.pct}%</span></div>
        </div>`;
    }).join("") || `<p style="color:var(--muted)">No matching members found.</p>`;
    $$("#membersGrid .member-card").forEach((c) => c.addEventListener("click", () => { sfxClick(); openMemberModal(c.dataset.member); }));
  }
  $("#memberSearch").addEventListener("input", (e) => { searchTerm = e.target.value.trim().toLowerCase(); renderMembers(); });
  $$("#tierFilters .pill").forEach((p) => p.addEventListener("click", () => {
    sfxClick(); $$("#tierFilters .pill").forEach((b) => b.classList.remove("active"));
    p.classList.add("active"); activeTier = p.dataset.tier; renderMembers();
  }));
  renderMembers();

  // PNG Card Generator
  function downloadMemberPNG(x, myAwards) {
    sfxReveal();
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
    const ctx = c.getContext("2d");
    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, "#0b2619"); bg.addColorStop(0.55, "#050a07"); bg.addColorStop(1, "#091c12");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 1080, 1350);
    ctx.strokeStyle = "#10f587"; ctx.lineWidth = 6; ctx.strokeRect(42, 42, 996, 1266);

    ctx.fillStyle = "#fbbf24"; ctx.font = "bold 28px system-ui, sans-serif"; ctx.fillText("THE UNFILTERED XI  ·  WRAPPED 2026", 90, 130);
    ctx.fillStyle = "#10f587"; ctx.font = "bold 30px system-ui, sans-serif"; ctx.fillText(`RANK #${x.rank} OF 41 SENDER IDS`, 90, 210);
    ctx.fillStyle = "#f3faf6"; ctx.font = "900 78px system-ui, sans-serif"; ctx.fillText(x.name.slice(0, 20), 90, 310);
    ctx.fillStyle = "#9cb3a5"; ctx.font = "600 34px system-ui, sans-serif"; ctx.fillText(x.tag, 90, 370);

    [["MESSAGES", x.messages.toLocaleString()], ["SHARE", `${x.pct}%`], ["ACTIVE DAYS", `${x.days_active} / 194`], ["MEDIA", x.media.toLocaleString()]].forEach((b, i) => {
      const bx = 90 + (i % 2) * 460, by = 440 + Math.floor(i / 2) * 200;
      ctx.fillStyle = "rgba(16, 245, 135, 0.08)"; ctx.fillRect(bx, by, 430, 165);
      ctx.strokeStyle = "rgba(16, 245, 135, 0.35)"; ctx.lineWidth = 2; ctx.strokeRect(bx, by, 430, 165);
      ctx.fillStyle = "#10f587"; ctx.font = "900 58px system-ui, sans-serif"; ctx.fillText(b[1], bx + 28, by + 95);
      ctx.fillStyle = "#9cb3a5"; ctx.font = "bold 24px system-ui, sans-serif"; ctx.fillText(b[0], bx + 28, by + 136);
    });

    ctx.fillStyle = "#9cb3a5"; ctx.font = "bold 24px system-ui, sans-serif"; ctx.fillText("MONTHLY ACTIVITY (JUN – DEC 2026)", 90, 895);
    const mLabels = ["JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    const mMax = Math.max(1, ...(x.monthly || [0]));
    (x.monthly || []).forEach((val, i) => {
      const xPos = 90 + i * 130;
      const barH = val === 0 ? 3 : Math.max(8, Math.round((val / mMax) * 150));
      ctx.fillStyle = val === 0 ? "rgba(156, 179, 165, 0.35)" : "#10f587";
      ctx.fillRect(xPos, 1085 - barH, 86, barH);
      ctx.fillStyle = "#9cb3a5"; ctx.font = "bold 22px system-ui, sans-serif"; ctx.fillText(mLabels[i], xPos + 16, 1120);
    });
    if (myAwards.length) {
      ctx.fillStyle = "#fbbf24"; ctx.font = "bold 26px system-ui, sans-serif";
      ctx.fillText(`AWARDS (${myAwards.length}): ${myAwards.map((a) => a.title).join(" · ").slice(0, 44)}`, 90, 1190);
    }
    ctx.fillStyle = "#9cb3a5"; ctx.font = "600 24px system-ui, sans-serif"; ctx.fillText("K-APPS STUDIO  ·  ZERO PHONE NUMBERS EXPOSED", 90, 1265);
    const link = document.createElement("a");
    link.download = `unfiltered_xi_2026_${x.name.replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase() || "member"}.png`;
    link.href = c.toDataURL("image/png"); link.click();
    showToast(`Downloaded PNG card for ${x.name}!`);
  }

  // Modal
  const modal = $("#memberModal");
  function openMemberModal(name) {
    const x = D.members.find((mem) => mem.name === name);
    if (!x) return;
    const total = Math.max(1, x.morning + x.afternoon + x.evening + x.night);
    const pM = (x.morning / total) * 100, pA = (x.afternoon / total) * 100, pE = (x.evening / total) * 100, pN = (x.night / total) * 100;
    const myAwards = D.awards.filter((a) => a.winner === x.name || a.winner.startsWith(x.name + " &") || a.winner.endsWith("& " + x.name));
    const moLabels = ["J", "J", "A", "S", "O", "N", "D"];
    const moMax = Math.max(1, ...(x.monthly || [0]));
    $("#modalContent").innerHTML = `
      <div class="chapter-tag">RANK #${x.rank} OF 41 · ${esc(x.identity_status).toUpperCase()}</div>
      <h2 style="font-size:1.7rem;font-weight:900;margin-bottom:4px;">${esc(x.name)}</h2>
      <p style="color:var(--gold);font-weight:700;font-size:0.88rem;margin-bottom:8px;">${esc(x.tag)}</p>
      <p style="color:var(--muted);font-size:0.86rem;margin-bottom:10px;">${esc(x.bio)}</p>
      ${myAwards.length ? `<div class="chip-row" style="margin-bottom:10px;">${myAwards.map((a) => `<span class="chip">${a.icon} ${esc(a.title)}</span>`).join("")}</div>` : ""}
      <div class="modal-grid">
        <div class="modal-stat"><strong>${x.messages.toLocaleString()}</strong><span>Messages (${x.pct}%)</span></div>
        <div class="modal-stat"><strong>${x.days_active}</strong><span>Active Days</span></div>
        <div class="modal-stat"><strong>${x.media.toLocaleString()}</strong><span>Media (${x.media_pct}%)</span></div>
        <div class="modal-stat"><strong>${x.avg_words}</strong><span>Words / Message</span></div>
      </div>
      <div style="font-size:0.7rem;font-weight:800;letter-spacing:0.08em;color:var(--muted);">MONTHLY TIMELINE (JUN – DEC 2026)</div>
      <div class="mini-bars">${(x.monthly || [0,0,0,0,0,0,0]).map((v, i) => `<div class="mini-col" title="${moLabels[i]}: ${v} msgs"><div class="mini-fill" style="height:${Math.round((v / moMax) * 100)}%"></div><span class="mini-lbl">${moLabels[i]}</span></div>`).join("")}</div>
      ${x.sample_quote ? `<div class="modal-quote">“${esc(x.sample_quote.text)}”<small>Verified line · ${esc(x.sample_quote.date)}</small></div>` : ""}
      <div class="tod-bar"><div style="width:${pM}%;background:#38bdf8;"></div><div style="width:${pA}%;background:#10f587;"></div><div style="width:${pE}%;background:#fbbf24;"></div><div style="width:${pN}%;background:#a855f7;"></div></div>
      <div class="tod-legend"><span>🌅 ${Math.round(pM)}% AM</span><span>☀️ ${Math.round(pA)}% PM</span><span>🌆 ${Math.round(pE)}% Eve</span><span>🌙 ${Math.round(pN)}% Night</span></div>
      <div class="modal-actions">
        <button class="btn btn-primary btn-sm" id="dlMemberPngBtn">Download PNG 🖼️</button>
        <button class="btn btn-ghost btn-sm" id="shareMemberBtn">Copy Card 📋</button>
      </div>`;
    $("#dlMemberPngBtn").addEventListener("click", () => downloadMemberPNG(x, myAwards));
    $("#shareMemberBtn").addEventListener("click", () => copyText(`💚 THE UNFILTERED XI — 2026 WRAPPED\n${x.name} (#${x.rank})\nMessages: ${x.messages.toLocaleString()} (${x.pct}%)\nActive Days: ${x.days_active}\n\n#TheUnfilteredXI #KAppsStudio`, `Copied ${x.name}'s card!`));
    modal.hidden = false;
  }
  $("#modalClose").addEventListener("click", () => { modal.hidden = true; });
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") modal.hidden = true; });

  $("#identityNotesList").innerHTML = D.identity_notes.map((n) => `<li>${esc(n)}</li>`).join("");
})();
