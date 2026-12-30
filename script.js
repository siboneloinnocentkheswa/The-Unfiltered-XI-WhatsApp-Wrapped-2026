(function () {
  "use strict";
  const D = window.WRAPPED_DATA;
  if (!D) {
    console.error("WRAPPED_DATA not found.");
    return;
  }

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  let toastTimer = null;
  function showToast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(label || "Copied share card!"),
        () => showToast("Copy ready — open on HTTPS/GitHub Pages for one-tap copy.")
      );
    } else {
      showToast("Copy ready — open on HTTPS/GitHub Pages for one-tap copy.");
    }
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Progress bar
  window.addEventListener("scroll", () => {
    const h = document.documentElement;
    const pct = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100;
    $("#progressFill").style.width = `${pct.toFixed(1)}%`;
  }, { passive: true });

  // Mobile drawer
  const drawer = $("#mobileDrawer");
  $("#menuBtn").addEventListener("click", () => { drawer.hidden = false; });
  $("#drawerClose").addEventListener("click", () => { drawer.hidden = true; });
  drawer.addEventListener("click", (e) => { if (e.target === drawer) drawer.hidden = true; });
  $$(".drawer-link").forEach((a) => a.addEventListener("click", () => { drawer.hidden = true; }));

  // Hero counters
  $$(".kpi-val[data-count]").forEach((el) => {
    const target = Number(el.dataset.count);
    const dur = 1100;
    const start = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.floor(target * eased).toLocaleString();
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = target.toLocaleString();
    }
    requestAnimationFrame(tick);
  });

  // Chapter 02: Timeline
  $("#timelineContainer").innerHTML = D.timeline.map((t) => `
    <div class="tl-item type-${esc(t.type)}">
      <div class="tl-date">${esc(t.date)}</div>
      <div class="tl-title">${esc(t.title)}</div>
      <div class="tl-desc">${esc(t.desc)}</div>
    </div>
  `).join("");

  // Chapter 03: Records & Charts
  const m = D.meta;
  const records = [
    { val: m.busiest_day.count.toLocaleString(), lbl: "Busiest Single Day", sub: `${m.busiest_day.date} · Shards & Baggio` },
    { val: m.quietest_day.count, lbl: "Quietest Day", sub: `${m.quietest_day.date} · Rare silence` },
    { val: `${m.best_session.count} msgs`, lbl: "Longest Session", sub: "Oct 26 · 18:21 → 21:55" },
    { val: `${m.peak_5min.count} / 5m`, lbl: "Peak 5-Min Burst", sub: m.peak_5min.bucket },
  ];
  $("#recordsGrid").innerHTML = records.map((r) => `
    <div class="rec-card">
      <div class="rec-val">${esc(r.val)}</div>
      <div class="rec-lbl">${esc(r.lbl)}</div>
      <div class="rec-sub">${esc(r.sub)}</div>
    </div>
  `).join("");

  const monthNames = { "06": "Jun", "07": "Jul", "08": "Aug", "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dec" };
  const maxMo = Math.max(...D.months.map((x) => x.count));
  $("#monthlyChart").innerHTML = D.months.map((x) => {
    const hPct = Math.round((x.count / maxMo) * 100);
    const lbl = monthNames[x.month.slice(5)] || x.month;
    return `
      <div class="bar-col" title="${x.month}: ${x.count.toLocaleString()} msgs (${x.avg_daily}/day)">
        <span class="bar-num">${(x.count / 1000).toFixed(1)}k</span>
        <div class="bar-fill" style="height:${hPct}%"></div>
        <span class="bar-lbl">${lbl}</span>
      </div>`;
  }).join("");

  // Monthly comparison table
  $("#monthlyTable tbody").innerHTML = D.months.map((x) => {
    const lbl = `${monthNames[x.month.slice(5)]} (${x.days}d)`;
    const momHtml = x.mom_pct === null
      ? `<td>—</td>`
      : `<td class="${x.mom_pct >= 0 ? "up" : "down"}">${x.mom_pct >= 0 ? "+" : ""}${x.mom_pct}%</td>`;
    return `<tr><td><strong>${lbl}</strong></td><td>${x.count.toLocaleString()}</td><td>${x.avg_daily}</td>${momHtml}</tr>`;
  }).join("");

  // Hourly chart
  const maxHr = Math.max(...D.hours.map((x) => x.count));
  $("#hourlyChart").innerHTML = D.hours.map((x) => {
    const hPct = Math.round((x.count / maxHr) * 100);
    return `
      <div class="hour-col" title="${String(x.hour).padStart(2, "0")}:00 — ${x.count.toLocaleString()} msgs">
        <div class="hour-fill" style="height:${hPct}%"></div>
        <span class="hour-lbl">${x.hour % 3 === 0 ? String(x.hour).padStart(2, "0") : ""}</span>
      </div>`;
  }).join("");

  // Weekday chart
  const maxWd = Math.max(...D.weekdays.map((x) => x.count));
  $("#weekdayChart").innerHTML = D.weekdays.map((x) => {
    const hPct = Math.round((x.count / maxWd) * 100);
    return `
      <div class="bar-col" title="${x.day}: ${x.count.toLocaleString()} msgs">
        <span class="bar-num">${(x.count / 1000).toFixed(1)}k</span>
        <div class="bar-fill" style="height:${hPct}%"></div>
        <span class="bar-lbl">${x.day.slice(0, 3)}</span>
      </div>`;
  }).join("");

  // Emoji wall
  $("#emojiWall").innerHTML = D.top_emojis.slice(0, 9).map((e) => `
    <div class="emoji-tile">
      <span class="emoji-glyph">${esc(e.emoji)}</span>
      <span class="emoji-cnt">${e.count.toLocaleString()}</span>
    </div>
  `).join("");

  function renderHBars(elId, items, labelKey = "name", valKey = "count") {
    const maxV = Math.max(1, ...items.map((x) => x[valKey]));
    $(elId).innerHTML = items.map((x) => `
      <div class="h-row">
        <div class="h-meta"><span>${esc(x[labelKey])}</span><span>${x[valKey]}</span></div>
        <div class="h-track"><div class="h-fill" style="width:${Math.round((x[valKey] / maxV) * 100)}%"></div></div>
      </div>
    `).join("");
  }

  renderHBars("#distChart", D.activity_distribution.map((x) => ({ name: `${x.tier} msgs (${x.desc})`, count: x.count })));
  renderHBars("#playersChart", D.top_players);
  renderHBars("#clubsChart", D.top_clubs);
  renderHBars("#compsChart", D.top_competitions);

  // Leaderboards
  function renderLeaderboard(board) {
    let list = [], labelFn = () => "", valFn = () => 0, displayFn = (v) => v;
    if (board === "messages") {
      list = [...D.members].sort((a, b) => b.messages - a.messages).slice(0, 12);
      valFn = (x) => x.messages;
      displayFn = (x) => `${x.messages.toLocaleString()}<small>${x.pct}% share</small>`;
      labelFn = (x) => `${x.days_active} active days · ${x.tag}`;
    } else if (board === "media") {
      list = [...D.members].sort((a, b) => b.media - a.media).slice(0, 10);
      valFn = (x) => x.media;
      displayFn = (x) => `${x.media.toLocaleString()}<small>${x.media_pct}% of total</small>`;
      labelFn = () => `Images, videos, stickers & GIFs`;
    } else if (board === "night") {
      list = [...D.members].filter((x) => x.messages >= 200).sort((a, b) => b.night - a.night).slice(0, 10);
      valFn = (x) => x.night;
      displayFn = (x) => `${x.night.toLocaleString()}<small>${x.night_pct}% own share</small>`;
      labelFn = () => `Messages sent 22:00 – 04:59`;
    } else if (board === "emoji") {
      list = [...D.members].filter((x) => x.text_messages >= 100).sort((a, b) => b.emoji_rate - a.emoji_rate).slice(0, 10);
      valFn = (x) => x.emoji_rate;
      displayFn = (x) => `${x.emoji_rate}<small>emojis/msg</small>`;
      labelFn = (x) => `${x.emoji_total.toLocaleString()} emojis · ${x.top_emojis.slice(0, 3).join(" ")}`;
    } else if (board === "length") {
      list = [...D.members].filter((x) => x.text_messages >= 100).sort((a, b) => b.avg_words - a.avg_words).slice(0, 10);
      valFn = (x) => x.avg_words;
      displayFn = (x) => `${x.avg_words}<small>words/msg</small>`;
      labelFn = (x) => `Average across ${x.text_messages.toLocaleString()} texts`;
    } else if (board === "edits") {
      list = [...D.members].sort((a, b) => (b.edited + b.deleted) - (a.edited + a.deleted)).slice(0, 10);
      valFn = (x) => x.edited + x.deleted;
      displayFn = (x) => `${x.edited}E / ${x.deleted}D<small>edited / deleted</small>`;
      labelFn = () => `Edits + deleted message indicators`;
    }
    const maxVal = Math.max(1, ...list.map(valFn));
    $("#leaderboardList").innerHTML = list.map((x, i) => `
      <div class="lb-row top-${i + 1}" data-member="${esc(x.name)}">
        <div class="lb-rank">#${i + 1}</div>
        <div>
          <div class="lb-name">${esc(x.name)}</div>
          <div class="lb-sub">${esc(labelFn(x))}</div>
          <div class="lb-bar"><span style="width:${Math.round((valFn(x) / maxVal) * 100)}%"></span></div>
        </div>
        <div class="lb-val">${displayFn(x)}</div>
      </div>`).join("");
    $$("#leaderboardList .lb-row").forEach((r) => r.addEventListener("click", () => openMemberModal(r.dataset.member)));
  }
  $$("#leaderboardTabs .tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$("#leaderboardTabs .tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderLeaderboard(btn.dataset.board);
    });
  });
  renderLeaderboard("messages");

  // Quotes helper
  function renderQuotes(elId, items, cls) {
    $(elId).innerHTML = items.map((q) => `
      <article class="quote-card ${cls}">
        <div class="quote-tag">${esc(q.tag)}</div>
        <p class="quote-text">“${esc(q.quote)}”</p>
        <div class="quote-meta"><strong>${esc(q.sender)}</strong><span>${esc(q.date)}</span></div>
        <div class="quote-ctx">${esc(q.context)}</div>
      </article>
    `).join("");
  }
  renderQuotes("#rageGrid", D.rage_moments, "rage-card");
  renderQuotes("#lolGrid", D.lol_moments, "lol-card");
  renderQuotes("#wholesomeGrid", D.wholesome_moments, "wholesome-card");
  renderQuotes("#randomGrid", D.random_moments, "random-card");

  // Pairs
  $("#pairsGrid").innerHTML = D.top_pairs.map((p, i) => `
    <div class="pair-card">
      <div class="pair-names">#${i + 1} · ${esc(p.pair[0])} <span>⇄</span> ${esc(p.pair[1])}</div>
      <div class="pair-count">${p.count.toLocaleString()}</div>
    </div>
  `).join("");

  // Hall of Fame
  $("#hallGrid").innerHTML = D.hall_of_fame.map((h) => `
    <article class="hall-card">
      <div class="hall-num">HALL OF FAME · #${esc(h.rank)}</div>
      <h3 class="hall-title">${esc(h.title)}</h3>
      <div class="hall-date">${esc(h.date)}</div>
      <p class="hall-desc">${esc(h.desc)}</p>
    </article>
  `).join("");

  // Awards Ceremony: 3-state suspense (sealed -> nominees -> revealed)
  const nomShown = new Set();
  const revealed = new Set();
  function renderAwards() {
    $("#awardsGrid").innerHTML = D.awards.map((a) => {
      const hasNom = nomShown.has(a.id) || revealed.has(a.id);
      const isOpen = revealed.has(a.id);
      return `
        <article class="award-card ${isOpen ? "revealed" : ""}" data-id="${esc(a.id)}">
          <div class="award-top">
            <span class="award-icon">${a.icon}</span>
            <span class="award-conf">Confidence: ${esc(a.confidence)}</span>
          </div>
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

    $$(".nom-btn").forEach((b) => b.addEventListener("click", () => { nomShown.add(b.dataset.id); renderAwards(); }));
    $$(".reveal-one-btn").forEach((b) => b.addEventListener("click", () => { revealed.add(b.dataset.id); renderAwards(); }));
    $$(".share-award-btn").forEach((b) => b.addEventListener("click", () => {
      const a = D.awards.find((x) => x.id === b.dataset.id);
      if (!a) return;
      copyText(`🏆 THE UNFILTERED XI WRAPPED 2026\n${a.icon} ${a.title}\nWinner: ${a.winner}\nStat: ${a.stat}\n\n#TheUnfilteredXI #KAppsStudio`, `Copied ${a.title} card!`);
    }));
  }
  $("#revealAllBtn").addEventListener("click", () => {
    D.awards.forEach((a) => { nomShown.add(a.id); revealed.add(a.id); });
    renderAwards();
    showToast("All 12 award winners revealed!");
  });
  $("#hideAllBtn").addEventListener("click", () => { nomShown.clear(); revealed.clear(); renderAwards(); });
  renderAwards();

  // Members Grid & Filters
  let activeTier = "all", searchTerm = "";
  function renderMembers() {
    const filtered = D.members.filter((x) => (activeTier === "all" || x.tier === activeTier) && x.name.toLowerCase().includes(searchTerm));
    $("#membersGrid").innerHTML = filtered.map((x) => {
      const stClass = x.identity_status === "Flagged Discrepancy" ? "flagged" : (x.identity_status === "Unresolved" ? "unresolved" : "");
      return `
        <div class="member-card" data-member="${esc(x.name)}">
          <div class="member-head">
            <span class="member-rank">#${x.rank}</span>
            <span class="status-dot ${stClass}">${esc(x.identity_status)}</span>
          </div>
          <div class="member-name">${esc(x.name)}</div>
          <div class="member-tag">${esc(x.tag)}</div>
          <div class="member-foot"><strong>${x.messages.toLocaleString()} msgs</strong><span>${x.pct}%</span></div>
        </div>`;
    }).join("") || `<p style="color:var(--muted)">No matching members found.</p>`;
    $$("#membersGrid .member-card").forEach((c) => c.addEventListener("click", () => openMemberModal(c.dataset.member)));
  }
  $("#memberSearch").addEventListener("input", (e) => { searchTerm = e.target.value.trim().toLowerCase(); renderMembers(); });
  $$("#tierFilters .pill").forEach((p) => p.addEventListener("click", () => {
    $$("#tierFilters .pill").forEach((b) => b.classList.remove("active"));
    p.classList.add("active");
    activeTier = p.dataset.tier;
    renderMembers();
  }));
  renderMembers();

  // PNG Share Card Generator (100% client-side, zero phone numbers)
  function downloadMemberPNG(x, myAwards) {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1350;
    const ctx = c.getContext("2d");

    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, "#0b2619");
    bg.addColorStop(0.55, "#050a07");
    bg.addColorStop(1, "#091c12");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Subtle border
    ctx.strokeStyle = "#10f587";
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, 996, 1266);

    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 28px system-ui, sans-serif";
    ctx.fillText("THE UNFILTERED XI  ·  WRAPPED 2026", 90, 130);

    ctx.fillStyle = "#10f587";
    ctx.font = "bold 30px system-ui, sans-serif";
    ctx.fillText(`RANK #${x.rank} OF 41 SENDER IDS`, 90, 210);

    ctx.fillStyle = "#f3faf6";
    ctx.font = "900 78px system-ui, sans-serif";
    ctx.fillText(x.name.slice(0, 20), 90, 310);

    ctx.fillStyle = "#9cb3a5";
    ctx.font = "600 34px system-ui, sans-serif";
    ctx.fillText(x.tag, 90, 370);

    // Stats boxes
    const boxes = [
      ["MESSAGES", x.messages.toLocaleString()],
      ["SHARE", `${x.pct}%`],
      ["ACTIVE DAYS", `${x.days_active} / 194`],
      ["MEDIA DROPS", x.media.toLocaleString()],
    ];
    boxes.forEach((b, i) => {
      const bx = 90 + (i % 2) * 460;
      const by = 440 + Math.floor(i / 2) * 200;
      ctx.fillStyle = "rgba(16, 245, 135, 0.08)";
      ctx.fillRect(bx, by, 430, 165);
      ctx.strokeStyle = "rgba(16, 245, 135, 0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, 430, 165);
      ctx.fillStyle = "#10f587";
      ctx.font = "900 58px system-ui, sans-serif";
      ctx.fillText(b[1], bx + 28, by + 95);
      ctx.fillStyle = "#9cb3a5";
      ctx.font = "bold 24px system-ui, sans-serif";
      ctx.fillText(b[0], bx + 28, by + 136);
    });

    // Monthly spark bars
    ctx.fillStyle = "#9cb3a5";
    ctx.font = "bold 24px system-ui, sans-serif";
    ctx.fillText("MONTHLY ACTIVITY (JUN – DEC 2026)", 90, 895);
    const mLabels = ["JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    const mMax = Math.max(1, ...(x.monthly || [0]));
    (x.monthly || []).forEach((val, i) => {
      const xPos = 90 + i * 130;
      const barH = Math.max(8, Math.round((val / mMax) * 150));
      ctx.fillStyle = "#10f587";
      ctx.fillRect(xPos, 1085 - barH, 86, barH);
      ctx.fillStyle = "#9cb3a5";
      ctx.font = "bold 22px system-ui, sans-serif";
      ctx.fillText(mLabels[i], xPos + 16, 1120);
    });

    // Awards line
    if (myAwards.length) {
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 28px system-ui, sans-serif";
      ctx.fillText(`AWARDS: ${myAwards.map((a) => a.title).join("  ·  ").slice(0, 48)}`, 90, 1190);
    }

    ctx.fillStyle = "#9cb3a5";
    ctx.font = "600 24px system-ui, sans-serif";
    ctx.fillText("K-APPS STUDIO  ·  ZERO PHONE NUMBERS EXPOSED", 90, 1265);

    const safeName = x.name.replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase() || "member";
    const link = document.createElement("a");
    link.download = `unfiltered_xi_2026_${safeName}.png`;
    link.href = c.toDataURL("image/png");
    link.click();
    showToast(`Downloaded PNG card for ${x.name}!`);
  }

  // Modal
  const modal = $("#memberModal");
  function openMemberModal(name) {
    const x = D.members.find((mem) => mem.name === name);
    if (!x) return;
    const total = Math.max(1, x.morning + x.afternoon + x.evening + x.night);
    const pM = (x.morning / total) * 100, pA = (x.afternoon / total) * 100, pE = (x.evening / total) * 100, pN = (x.night / total) * 100;
    const myAwards = D.awards.filter((a) => a.winner === x.name);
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
        <div class="modal-stat"><strong>${x.edited} / ${x.deleted}</strong><span>Edited / Deleted</span></div>
        <div class="modal-stat"><strong>${x.emoji_rate}</strong><span>Emojis / Text</span></div>
      </div>

      <div style="font-size:0.7rem;font-weight:800;letter-spacing:0.08em;color:var(--muted);">MONTHLY TIMELINE (JUN – DEC 2026)</div>
      <div class="mini-bars">
        ${(x.monthly || [0,0,0,0,0,0,0]).map((v, i) => `
          <div class="mini-col" title="${moLabels[i]}: ${v} msgs">
            <div class="mini-fill" style="height:${Math.round((v / moMax) * 100)}%"></div>
            <span class="mini-lbl">${moLabels[i]}</span>
          </div>`).join("")}
      </div>

      ${x.sample_quote ? `<div class="modal-quote">“${esc(x.sample_quote.text)}”<small>Verified archive line · ${esc(x.sample_quote.date)}</small></div>` : ""}

      <div style="font-size:0.7rem;font-weight:800;letter-spacing:0.08em;color:var(--muted);">TIME OF DAY</div>
      <div class="tod-bar">
        <div style="width:${pM}%;background:#38bdf8;"></div>
        <div style="width:${pA}%;background:#10f587;"></div>
        <div style="width:${pE}%;background:#fbbf24;"></div>
        <div style="width:${pN}%;background:#a855f7;"></div>
      </div>
      <div class="tod-legend">
        <span>🌅 ${Math.round(pM)}% AM</span><span>☀️ ${Math.round(pA)}% PM</span>
        <span>🌆 ${Math.round(pE)}% Eve</span><span>🌙 ${Math.round(pN)}% Night</span>
      </div>

      ${x.top_emojis.length ? `<div style="font-size:0.74rem;color:var(--muted);margin-bottom:4px;">Top Emojis: <span style="font-size:1.05rem;">${x.top_emojis.join(" ")}</span></div>` : ""}
      ${x.top_words.length ? `<div style="font-size:0.74rem;color:var(--muted);">Signature Words: <span style="color:var(--text);font-weight:700;">${esc(x.top_words.join(", "))}</span></div>` : ""}

      <div class="modal-actions">
        <button class="btn btn-primary btn-sm" id="dlMemberPngBtn">Download PNG Card 🖼️</button>
        <button class="btn btn-ghost btn-sm" id="shareMemberBtn">Copy Text Card 📋</button>
      </div>
    `;

    $("#dlMemberPngBtn").addEventListener("click", () => downloadMemberPNG(x, myAwards));
    $("#shareMemberBtn").addEventListener("click", () => {
      copyText(`💚 THE UNFILTERED XI — 2026 WRAPPED\n${x.name} (#${x.rank})\n${x.tag}\nMessages: ${x.messages.toLocaleString()} (${x.pct}%)\nActive Days: ${x.days_active}\nMedia: ${x.media.toLocaleString()}\n\n#TheUnfilteredXI #KAppsStudio`, `Copied ${x.name}'s Wrapped card!`);
    });
    modal.hidden = false;
  }

  $("#modalClose").addEventListener("click", () => { modal.hidden = true; });
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") modal.hidden = true; });

  // Audit notes
  $("#identityNotesList").innerHTML = D.identity_notes.map((n) => `<li>${esc(n)}</li>`).join("");
})();
