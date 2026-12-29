/* ==========================================================================
   Bobikiu World — 5 Complete Interactive Experiences + Web Audio Chimes
   Zero placeholders · Local progress persisted in localStorage
   ========================================================================== */
(function () {
  const PROGRESS_KEY = "bobikiu_world_progress";

  const defaultState = {
    crown: false,
    crownBestLevel: 0,
    story: false,
    chimes: false,
    memory: false,
    postcard: false,
    watched: [],
    soundOn: false,
  };

  function loadState() {
    try {
      return { ...defaultState, ...JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}") };
    } catch {
      return { ...defaultState };
    }
  }
  function saveState(s) {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(s)); } catch {}
    renderProgressUI(s);
  }

  let state = loadState();
  let audioCtx = null;
  let activeCleanup = null;

  function ensureAudio() {
    if (!state.soundOn) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function playTone(freq, dur = 0.42, gainPeak = 0.14) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2, now);
    const g2 = ctx.createGain();
    g2.gain.value = 0.16;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    osc.connect(gain);
    osc2.connect(g2).connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  }

  function markDone(key) {
    if (!state[key]) {
      state[key] = true;
      saveState(state);
      playTone(523.25, 0.3, 0.12);
      setTimeout(() => playTone(659.25, 0.3, 0.12), 90);
      setTimeout(() => playTone(783.99, 0.45, 0.14), 180);
    } else {
      saveState(state);
    }
  }

  function renderProgressUI(s) {
    const keys = ["crown", "story", "chimes", "memory", "postcard"];
    const count = keys.filter((k) => Boolean(s[k])).length;
    const counter = document.getElementById("star-counter");
    if (counter) counter.textContent = `★ ${count}/5`;

    const soundBtn = document.getElementById("sound-toggle-btn");
    if (soundBtn) {
      soundBtn.textContent = s.soundOn ? "🔊 Sound on" : "🔇 Sound off";
      soundBtn.setAttribute("aria-pressed", String(Boolean(s.soundOn)));
    }

    keys.forEach((k) => {
      document.querySelectorAll(`[data-open-activity="${k}"]`).forEach((el) => {
        el.classList.toggle("is-done", Boolean(s[k]));
      });
    });

    const list = document.getElementById("journal-list");
    if (list) {
      const items = [
        { label: "👑 Crown Pause Challenge", status: s.crown ? (s.crownBestLevel >= 3 ? "Mastered (Lv.3) ✓" : `Best: Level ${Math.max(1, s.crownBestLevel)} ✓`) : "Go play", done: s.crown },
        { label: "📖 Starlight Story Tree", status: s.story ? "Story discovered ✓" : "Go discover", done: s.story },
        { label: "🎵 Cloud Chime Pond", status: s.chimes ? "Melody played ✓" : "Go listen", done: s.chimes },
        { label: "✨ Memory Meadow", status: s.memory ? "Pairs matched ✓" : "Go match", done: s.memory },
        { label: "💌 Keepsake Pier", status: s.postcard ? "Postcard created ✓" : "Go create", done: s.postcard },
        { label: "🎬 Harbour Cinema", status: `${(s.watched || []).length} watched`, done: (s.watched || []).length > 0 },
      ];
      list.innerHTML = items
        .map(
          (it) =>
            `<div class="journal-item"><span>${it.label}</span><span class="journal-status ${it.done ? "is-done" : ""}">${it.status}</span></div>`
        )
        .join("");
    }
  }

  /* ========================================================================
     1. CROWN PAUSE CHALLENGE (playable 3-speed HTML5 mini-game!)
     ======================================================================== */
  function mountCrownGame(container) {
    let level = 1;
    let running = true;
    let t = 0;
    let lastTs = performance.now();
    let rafId = null;
    let currentOffset = 0;
    const speeds = { 1: 2.1, 2: 3.7, 3: 5.9 };
    const levelNames = { 1: "LEVEL 1 · EASY", 2: "LEVEL 2 · FAST!", 3: "LEVEL 3 · IMPOSSIBLE!" };

    container.innerHTML = `
      <div class="eyebrow">MINI-GAME · PAUSE CHALLENGE</div>
      <h2 class="activity-title">Crown Pause Challenge</h2>
      <p class="activity-sub">Tap inside the meadow (or press Space) right when the golden crown passes over Kiu’s head!</p>
      <div class="crown-arena" id="crown-arena" role="button" tabindex="0" aria-label="Tap to stop the crown">
        <div class="crown-hud-top">
          <span class="hud-pill" id="crown-lvl-pill">${levelNames[1]}</span>
          <span class="hud-pill" id="crown-best-pill">Best: Lv.${state.crownBestLevel || 0}</span>
        </div>
        <div class="crown-feedback" id="crown-feedback"></div>
        <div class="crown-target-zone"></div>
        <img src="assets/duck-sprite.png" alt="Baby Duck Kiu" class="crown-duck" />
        <img src="assets/crown-sprite.png" alt="Golden Crown" class="crown-mover" id="crown-mover" />
      </div>
      <div class="game-controls-row">
        <button type="button" class="btn-gold" id="crown-action-btn">TAP TO CATCH!</button>
        <button type="button" class="btn-ghost-world" id="crown-lvl-1">Lv.1</button>
        <button type="button" class="btn-ghost-world" id="crown-lvl-2">Lv.2</button>
        <button type="button" class="btn-ghost-world" id="crown-lvl-3">Lv.3</button>
      </div>
    `;

    const mover = container.querySelector("#crown-mover");
    const feedback = container.querySelector("#crown-feedback");
    const lvlPill = container.querySelector("#crown-lvl-pill");
    const bestPill = container.querySelector("#crown-best-pill");
    const actionBtn = container.querySelector("#crown-action-btn");
    const arena = container.querySelector("#crown-arena");

    function updateLoop(ts) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (running) {
        t += dt * speeds[level];
        currentOffset = Math.sin(t) * 136;
        const rot = Math.cos(t) * (level * 7);
        mover.style.transform = `translate(calc(-50% + ${currentOffset.toFixed(1)}px), 0) rotate(${rot.toFixed(1)}deg)`;
      }
      rafId = requestAnimationFrame(updateLoop);
    }
    rafId = requestAnimationFrame(updateLoop);

    function startLevel(n) {
      level = n;
      running = true;
      feedback.textContent = "";
      lvlPill.textContent = levelNames[level];
      actionBtn.textContent = "TAP TO CATCH!";
      playTone(440 + n * 70, 0.14, 0.08);
    }

    function attemptCatch() {
      if (!running) {
        startLevel(level < 3 && feedback.textContent.includes("DID IT") ? level + 1 : level);
        return;
      }
      running = false;
      const dist = Math.abs(currentOffset);
      if (dist <= 26) {
        mover.style.transform = `translate(-50%, 6px) scale(1.14)`;
        feedback.textContent = "YOU DID IT! 👑";
        feedback.style.color = "#ffe854";
        if (level > state.crownBestLevel) state.crownBestLevel = level;
        bestPill.textContent = `Best: Lv.${state.crownBestLevel}`;
        markDone("crown");
        playTone(784, 0.25, 0.14);
        setTimeout(() => playTone(1046, 0.45, 0.15), 110);
        actionBtn.textContent = level < 3 ? `NEXT: LEVEL ${level + 1} →` : "PLAY AGAIN!";
      } else {
        feedback.textContent = dist <= 52 ? "SO CLOSE! TRY AGAIN" : "MISSED! TAP TO RETRY";
        feedback.style.color = "#ffb09c";
        playTone(260, 0.22, 0.09);
        actionBtn.textContent = "TRY AGAIN";
      }
    }

    arena.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      attemptCatch();
    });
    actionBtn.addEventListener("click", attemptCatch);
    [1, 2, 3].forEach((n) => container.querySelector(`#crown-lvl-${n}`).addEventListener("click", () => startLevel(n)));

    const onKey = (e) => {
      if (e.code === "Space") {
        e.preventDefault();
        attemptCatch();
      }
    };
    window.addEventListener("keydown", onKey);

    activeCleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKey);
    };
  }

  /* ========================================================================
     2. STARLIGHT STORY TREE (3 branching mini-stories)
     ======================================================================== */
  const STORIES = [
    {
      title: "Hong Kong Star Ferry",
      start: "Twilight settles over Victoria Harbour. Bobi & Kiu climb aboard the green-and-white ferry. Suddenly, a breeze lifts Kiu’s tiny knitted scarf!",
      choices: [
        {
          label: "Bobi stretches his trunk like a sail to catch it",
          ending: "Gotcha! The scarf floats right back onto Bobi’s ear. Every glowing skyscraper reflects like golden fireflies while Kiu giggles all the way across the harbour.",
        },
        {
          label: "They watch the scarf dance over the water waves",
          ending: "A friendly paper boat nudges the scarf right back to the wooden pier! Bobi shares a warm peanut biscuit and they toast the harbour lights together.",
        },
      ],
    },
    {
      title: "Giant Watermelon Slide",
      start: "On the hottest sunny afternoon, Bobi spots a giant hollowed watermelon glistening in the meadow. Kiu yells: “First one down gets the biggest splash!”",
      choices: [
        {
          label: "Kiu zooms down first with wings wide open",
          ending: "WHEEE! Kiu splashes softly into the tiny pond while Bobi claps so happily he slides right after—landing in a joyful rainbow spray of summer sparkles!",
        },
        {
          label: "Bobi goes first—and gets stuck halfway!",
          ending: "Oops! Bobi laughs nervously until Kiu pushes from behind with his tiny orange feet—POP! Together they tumble into giggles and share cool melon slices.",
        },
      ],
    },
    {
      title: "The Shy Little Rainbow",
      start: "A soft drizzle passes, and a tiny pale rainbow hides behind a fluffy cloud because she lost her golden stripe.",
      choices: [
        {
          label: "Bobi lends her warm starlight from his lantern",
          ending: "Gold returns instantly! The sky glows warm amber, and Kiu dances in the puddles beneath a full smiling arch of colour.",
        },
        {
          label: "Kiu sings a cheerful ducky melody into the breeze",
          ending: "The melody tickles the rainbow into giggling! Every stripe lights up bright again—proof that small voices can brighten the whole sky.",
        },
      ],
    },
  ];

  function mountStoryTree(container) {
    let idx = 0;
    let chosen = null;

    function render() {
      const s = STORIES[idx];
      container.innerHTML = `
        <div class="eyebrow">CHOOSE WHAT HAPPENS</div>
        <h2 class="activity-title">Starlight Story Tree</h2>
        <p class="activity-sub">Pick an adventure and choose how Bobi &amp; Kiu finish the tale.</p>
        <div class="story-tabs">
          ${STORIES.map((st, i) => `<button type="button" class="story-tab ${i === idx ? "is-active" : ""}" data-st="${i}">${st.title}</button>`).join("")}
        </div>
        <div class="story-choice-stage">
          <p class="story-prompt-text">${chosen === null ? s.start : s.choices[chosen].ending}</p>
          ${
            chosen === null
              ? `<div class="choice-list">${s.choices
                  .map((c, ci) => `<button type="button" class="choice-btn" data-ch="${ci}">→ ${c.label}</button>`)
                  .join("")}</div>`
              : `<div style="display:flex;gap:0.75rem;flex-wrap:wrap;align-items:center;">
                   <span style="color:#8ee0be;font-weight:700;font-size:0.86rem;">✓ Ending discovered!</span>
                   <button type="button" class="btn-ghost-world" id="story-again-btn">Choose another path</button>
                 </div>`
          }
        </div>
      `;
      container.querySelectorAll("[data-st]").forEach((btn) =>
        btn.addEventListener("click", () => {
          idx = Number(btn.getAttribute("data-st"));
          chosen = null;
          playTone(523.25, 0.2, 0.08);
          render();
        })
      );
      container.querySelectorAll("[data-ch]").forEach((btn) =>
        btn.addEventListener("click", () => {
          chosen = Number(btn.getAttribute("data-ch"));
          markDone("story");
          playTone(659.25, 0.35, 0.12);
          render();
        })
      );
      const again = container.querySelector("#story-again-btn");
      if (again) again.addEventListener("click", () => { chosen = null; render(); });
    }
    render();
  }

  /* ========================================================================
     3. CLOUD CHIME POND (Web Audio pentatonic lily pads + echo challenge)
     ======================================================================== */
  const PADS = [
    { name: "C5", icon: "💧", freq: 523.25, color: "#2b5978" },
    { name: "D5", icon: "🪷", freq: 587.33, color: "#446282" },
    { name: "E5", icon: "✨", freq: 659.25, color: "#68587e" },
    { name: "G5", icon: "🌙", freq: 783.99, color: "#29696b" },
    { name: "A5", icon: "🍃", freq: 880.0, color: "#4d7055" },
    { name: "C6", icon: "⭐", freq: 1046.5, color: "#9c6d39" },
  ];

  function mountChimePond(container) {
    let echoSeq = [];
    let userSeq = [];
    let playingEcho = false;

    container.innerHTML = `
      <div class="eyebrow">MUSIC MAKER · KALIMBA CHIMES</div>
      <h2 class="activity-title">Cloud Chime Pond</h2>
      <p class="activity-sub" id="chime-status">Tap any glowing lily pad to play a calm melody (enable Sound at the top for full audio).</p>
      <div class="chime-pads">
        ${PADS.map((p, i) => `<button type="button" class="chime-pad" data-pad="${i}" style="--pad-color:${p.color};">
          <span style="font-size:1.55rem;">${p.icon}</span><span>${p.name}</span></button>`).join("")}
      </div>
      <div class="game-controls-row">
        <button type="button" class="btn-gold" id="chime-echo-btn">Play a 4-note echo</button>
      </div>
    `;
    const status = container.querySelector("#chime-status");
    const padEls = container.querySelectorAll(".chime-pad");

    function flashPad(i, markSound = true) {
      const el = padEls[i];
      if (!el) return;
      el.classList.add("is-lit");
      if (markSound) playTone(PADS[i].freq, 0.55, 0.14);
      setTimeout(() => el.classList.remove("is-lit"), 220);
    }

    padEls.forEach((btn, i) => {
      btn.addEventListener("click", () => {
        if (playingEcho) return;
        if (!state.soundOn) {
          state.soundOn = true;
          saveState(state);
        }
        flashPad(i);
        markDone("chimes");
        if (echoSeq.length) {
          userSeq.push(i);
          const pos = userSeq.length - 1;
          if (userSeq[pos] !== echoSeq[pos]) {
            status.textContent = "Almost! Tap “Play a 4-note echo” to try again.";
            echoSeq = [];
            userSeq = [];
          } else if (userSeq.length === echoSeq.length) {
            status.textContent = "Beautiful echo! You matched the pond’s melody. ✨";
            echoSeq = [];
            userSeq = [];
            setTimeout(() => playTone(1046.5, 0.6, 0.12), 260);
          } else {
            status.textContent = `Great! ${echoSeq.length - userSeq.length} more note(s)...`;
          }
        }
      });
    });

    container.querySelector("#chime-echo-btn").addEventListener("click", () => {
      if (!state.soundOn) { state.soundOn = true; saveState(state); }
      echoSeq = Array.from({ length: 4 }, () => Math.floor(Math.random() * PADS.length));
      userSeq = [];
      playingEcho = true;
      status.textContent = "Listen carefully to the glowing lily pads...";
      echoSeq.forEach((pIdx, step) => {
        setTimeout(() => {
          flashPad(pIdx);
          if (step === echoSeq.length - 1) {
            setTimeout(() => {
              playingEcho = false;
              status.textContent = "Your turn! Tap the same 4 lily pads.";
            }, 380);
          }
        }, step * 480 + 180);
      });
    });
  }

  /* ========================================================================
     4. MEMORY MEADOW (12 cozy cards)
     ======================================================================== */
  function mountMemoryGame(container) {
    const emojis = ["🐘", "🦆", "👑", "🍉", "🌈", "⭐"];
    let deck = [...emojis, ...emojis].sort(() => Math.random() - 0.5);
    let open = [];
    let matched = new Set();
    let moves = 0;
    let locked = false;

    function render() {
      container.innerHTML = `
        <div class="eyebrow">COZY MEMORY GAME</div>
        <h2 class="activity-title">Memory Meadow</h2>
        <p class="activity-sub" id="mem-status">Match all 6 woodland pairs! Moves: ${moves}</p>
        <div class="memory-grid">
          ${deck
            .map((em, i) => {
              const show = open.includes(i) || matched.has(i);
              const cls = matched.has(i) ? "is-matched" : open.includes(i) ? "is-open" : "";
              return `<button type="button" class="mem-card ${cls}" data-idx="${i}" aria-label="${show ? em : "Hidden card"}">${show ? em : "✦"}</button>`;
            })
            .join("")}
        </div>
        <div class="game-controls-row">
          <button type="button" class="btn-ghost-world" id="mem-reset-btn">Shuffle again</button>
        </div>
      `;
      container.querySelectorAll(".mem-card").forEach((card) =>
        card.addEventListener("click", () => {
          const i = Number(card.getAttribute("data-idx"));
          if (locked || open.includes(i) || matched.has(i)) return;
          open.push(i);
          playTone(500 + (i % 4) * 65, 0.16, 0.08);
          render();
          if (open.length === 2) {
            moves++;
            const [a, b] = open;
            if (deck[a] === deck[b]) {
              matched.add(a);
              matched.add(b);
              open = [];
              playTone(784, 0.28, 0.11);
              if (matched.size === deck.length) {
                markDone("memory");
                setTimeout(() => {
                  const st = container.querySelector("#mem-status");
                  if (st) st.textContent = `All pairs found in ${moves} moves! ✨`;
                }, 40);
              }
              render();
            } else {
              locked = true;
              setTimeout(() => {
                open = [];
                locked = false;
                render();
              }, 680);
            }
          }
        })
      );
      container.querySelector("#mem-reset-btn").addEventListener("click", () => {
        deck = [...emojis, ...emojis].sort(() => Math.random() - 0.5);
        open = [];
        matched = new Set();
        moves = 0;
        locked = false;
        render();
      });
    }
    render();
  }

  /* ========================================================================
     5. KEEPSAKE PIER (12 comforting notes + Canvas PNG Postcard download)
     ======================================================================== */
  const THOUGHTS = [
    "Little pauses make big days gentler.",
    "You do not have to get everything right to be deeply loved.",
    "Every heavy cloud still hides a bright sky above it.",
    "Share one tiny smile today — it travels farther than you know.",
    "Even small duckling steps reach amazing places.",
    "May you always have someone to lend you an umbrella.",
    "Goodnight, little star. Tomorrow brings fresh wonder.",
    "Kindness is the softest blanket in the world.",
    "Slow down long enough to hear the pond ripple.",
    "Your giggles are someone’s favourite sound.",
    "Big hearts make cozy rooms wherever they go.",
    "A little wonder goes a very long way.",
  ];

  function mountPostcardMaker(container) {
    let thoughtIdx = 0;
    let theme = "bobi";
    let customTo = "Someone I love";

    container.innerHTML = `
      <div class="eyebrow">KEEPSAKE POSTCARD MAKER</div>
      <h2 class="activity-title">Keepsake Pier</h2>
      <p class="activity-sub">Choose a cozy note, personalize the name, and download your postcard as a crisp PNG image.</p>
      <div class="postcard-preview">
        <canvas id="postcard-canvas" width="900" height="540"></canvas>
      </div>
      <div class="postcard-controls">
        <input type="text" id="pc-to-input" maxlength="32" value="${customTo}" placeholder="To: ..." aria-label="Postcard recipient" />
        <select id="pc-theme-select" aria-label="Card theme">
          <option value="bobi">Twilight Harbour (Bobi)</option>
          <option value="kiu">Honey Meadow (Kiu)</option>
        </select>
      </div>
      <div class="game-controls-row">
        <button type="button" class="btn-ghost-world" id="pc-next-btn">Next thought ↻</button>
        <button type="button" class="btn-gold" id="pc-download-btn">Download PNG ↓</button>
      </div>
    `;

    const canvas = container.querySelector("#postcard-canvas");
    const ctx = canvas.getContext("2d");
    const portraitImgs = { bobi: new Image(), kiu: new Image() };
    portraitImgs.bobi.src = "assets/bobi.webp";
    portraitImgs.kiu.src = "assets/kiu.webp";
    portraitImgs.bobi.onload = () => drawCard();
    portraitImgs.kiu.onload = () => drawCard();

    function drawCard() {
      const w = canvas.width, h = canvas.height;
      const isBobi = theme === "bobi";
      ctx.fillStyle = isBobi ? "#162b49" : "#fbf1da";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = isBobi ? "#f4ca6e" : "#cf5534";
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, w - 48, h - 48);

      // Right-side circular portrait medallion
      const img = portraitImgs[theme];
      const cx = 716, cy = 266, rad = 112;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rad + 8, 0, Math.PI * 2);
      ctx.fillStyle = isBobi ? "rgba(244,202,110,0.22)" : "rgba(207,85,52,0.14)";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = isBobi ? "#f4ca6e" : "#cf5534";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.clip();
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, cx - rad, cy - rad, rad * 2, rad * 2);
      }
      ctx.restore();

      ctx.fillStyle = isBobi ? "#f4ca6e" : "#cf5534";
      ctx.font = "600 17px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(isBobi ? "BOBIKIU TALES · HARBOUR PIER" : "BOBIKIU TALES · HONEY MEADOW", 60, 86);
      ctx.fillStyle = isBobi ? "#faf7f2" : "#162b49";
      ctx.font = "italic 34px Georgia, serif";
      ctx.fillText(`For ${customTo || "a dear friend"},`, 60, 152);
      ctx.font = "500 37px Georgia, serif";

      // Wrap thought text neatly on left column
      const words = `“${THOUGHTS[thoughtIdx]}”`.split(" ");
      let line = "";
      let y = 238;
      for (const word of words) {
        const test = line + word + " ";
        if (ctx.measureText(test).width > 495) {
          ctx.fillText(line.trim(), 60, y);
          line = word + " ";
          y += 50;
        } else {
          line = test;
        }
      }
      if (line.trim()) ctx.fillText(line.trim(), 60, y);

      ctx.font = "600 18px 'Plus Jakarta Sans', sans-serif";
      ctx.fillStyle = isBobi ? "#b8c5d9" : "#485366";
      ctx.fillText("@bobikiutales  ·  tiny friends, big wonders", 60, h - 60);
    }

    drawCard();
    container.querySelector("#pc-to-input").addEventListener("input", (e) => { customTo = e.target.value; drawCard(); });
    container.querySelector("#pc-theme-select").addEventListener("change", (e) => { theme = e.target.value; drawCard(); });
    container.querySelector("#pc-next-btn").addEventListener("click", () => {
      thoughtIdx = (thoughtIdx + 1) % THOUGHTS.length;
      playTone(659.25, 0.2, 0.08);
      drawCard();
    });
    container.querySelector("#pc-download-btn").addEventListener("click", () => {
      markDone("postcard");
      const link = document.createElement("a");
      link.download = `bobikiu-postcard-${theme}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      if (window.bobiToast) window.bobiToast("Postcard downloaded!");
    });
  }

  /* ========================================================================
     WIRE UP PAGE CONTROLS
     ======================================================================== */
  document.addEventListener("DOMContentLoaded", () => {
    renderProgressUI(state);

    // Sound toggle
    const soundBtn = document.getElementById("sound-toggle-btn");
    if (soundBtn) {
      soundBtn.addEventListener("click", () => {
        state.soundOn = !state.soundOn;
        saveState(state);
        if (state.soundOn) playTone(523.25, 0.25, 0.1);
      });
    }

    // Map / List toggle
    const tabMap = document.getElementById("tab-map-view");
    const tabList = document.getElementById("tab-list-view");
    const mapSec = document.getElementById("island-map-section");
    const listSec = document.getElementById("places-grid-section");
    if (tabMap && tabList && mapSec && listSec) {
      tabMap.addEventListener("click", () => {
        tabMap.classList.add("is-active"); tabList.classList.remove("is-active");
        mapSec.style.display = "";
      });
      tabList.addEventListener("click", () => {
        tabList.classList.add("is-active"); tabMap.classList.remove("is-active");
        mapSec.style.display = "none";
        listSec.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    // Activity Modal routing
    const modal = document.getElementById("activity-modal");
    const content = document.getElementById("activity-content");
    const closeBtn = document.getElementById("activity-close-btn");

    const launchers = {
      crown: mountCrownGame,
      story: mountStoryTree,
      chimes: mountChimePond,
      memory: mountMemoryGame,
      postcard: mountPostcardMaker,
    };

    function openActivity(id) {
      if (!launchers[id] || !modal || !content) return;
      if (activeCleanup) { activeCleanup(); activeCleanup = null; }
      content.innerHTML = "";
      launchers[id](content);
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
    }
    function closeActivity() {
      if (activeCleanup) { activeCleanup(); activeCleanup = null; }
      if (modal) {
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
      }
    }

    document.querySelectorAll("[data-open-activity]").forEach((btn) => {
      btn.addEventListener("click", () => openActivity(btn.getAttribute("data-open-activity")));
    });
    if (closeBtn) closeBtn.addEventListener("click", closeActivity);
    if (modal) {
      modal.addEventListener("click", (e) => { if (e.target === modal) closeActivity(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal.classList.contains("is-open")) closeActivity(); });
    }

    // Meet Bobi & Kiu toggle
    const bobiBtn = document.getElementById("meet-btn-bobi");
    const kiuBtn = document.getElementById("meet-btn-kiu");
    const charImg = document.getElementById("meet-char-img");
    const charHead = document.getElementById("meet-char-heading");
    const charDesc = document.getElementById("meet-char-desc");
    const charQuote = document.getElementById("meet-char-quote");
    const charLink = document.getElementById("meet-char-link");

    const chars = {
      bobi: {
        img: "assets/bobi.webp",
        alt: "Bobi the pastel-blue baby elephant",
        head: "Big splashes. Even bigger heart.",
        desc: "Bobi might get stuck halfway down a giant watermelon slide, or tip over on a tiny bicycle — yet he is always the first to wrap his giant ear around a chilly friend.",
        quote: "“You don’t have to be tiny to fit into a warm friendship.”",
        linkText: "Watch Bobi’s Cozy Ear Blanket ↗",
        href: "https://www.youtube.com/shorts/Lv2BYFEsKKU",
      },
      kiu: {
        img: "assets/kiu.webp",
        alt: "Kiu the fluffy yellow baby duckling",
        head: "Tiny feet. Endless curiosity.",
        desc: "Whether wishing Christmas lights could stay glowing all year or racing a runaway ice cream cart, Kiu brings bright laughter to every corner of the meadow.",
        quote: "“Every day feels like a festival when your bestie is right beside you.”",
        linkText: "Watch Kiu & the New Year Stars ↗",
        href: "https://www.youtube.com/shorts/VvXycQ-Z-tY",
      },
    };

    function showChar(key) {
      const c = chars[key];
      bobiBtn.classList.toggle("is-active", key === "bobi");
      kiuBtn.classList.toggle("is-active", key === "kiu");
      charImg.src = c.img; charImg.alt = c.alt;
      charHead.textContent = c.head; charDesc.textContent = c.desc;
      charQuote.textContent = c.quote; charLink.textContent = c.linkText; charLink.href = c.href;
    }
    if (bobiBtn && kiuBtn) {
      bobiBtn.addEventListener("click", () => showChar("bobi"));
      kiuBtn.addEventListener("click", () => showChar("kiu"));
    }

    // Reset Journal button
    const resetBtn = document.getElementById("reset-progress-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state = { ...defaultState };
        saveState(state);
        if (window.bobiToast) window.bobiToast("Journal cleared.");
      });
    }

    // Direct hash launch (e.g. world.html#crown from homepage!)
    const hash = (window.location.hash || "").replace("#", "");
    if (launchers[hash]) setTimeout(() => openActivity(hash), 120);
  });
})();
