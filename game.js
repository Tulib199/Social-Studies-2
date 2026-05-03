(function () {
  const pool = Array.isArray(window.QUIZ_QUESTIONS_GRADE6_CLASS)
    ? window.QUIZ_QUESTIONS_GRADE6_CLASS.slice()
    : [];
  const questions = getUniqueQuestions(pool);

  const state = {
    score: 0,
    usedSlots: new Set(),
    currentSlot: null,
    answered: false
  };

  const el = {
    board: document.getElementById("numberBoard"),
    scoreVal: document.getElementById("scoreVal"),
    remainingVal: document.getElementById("remainingVal"),
    doneBanner: document.getElementById("doneBanner"),
    modal: document.getElementById("questionModal"),
    questionCounter: document.getElementById("questionCounter"),
    questionText: document.getElementById("questionText"),
    answersWrap: document.getElementById("answersWrap"),
    resultText: document.getElementById("resultText"),
    backBtn: document.getElementById("backBtn")
  };

  function getUniqueQuestions(list) {
    const seen = new Set();
    const out = [];
    for (const q of list) {
      const key = getQuestionKey(q);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(q);
    }
    return out;
  }

  function getQuestionKey(q) {
    const questionText = String(q?.question ?? "").trim().toLowerCase();
    const optionsText = Array.isArray(q?.options)
      ? q.options.map((x) => String(x).trim().toLowerCase()).join("||")
      : "";
    return `${questionText}::${optionsText}`;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function updateHud() {
    const total = questions.length;
    const used = state.usedSlots.size;
    el.scoreVal.textContent = String(state.score);
    el.remainingVal.textContent = String(Math.max(0, total - used));
    el.doneBanner.hidden = used < total;
  }

  function renderBoard() {
    el.board.innerHTML = "";
    if (questions.length === 0) {
      el.board.innerHTML =
        "<p style='grid-column:1/-1;text-align:center;color:#94a3b8;'>No questions loaded.</p>";
      updateHud();
      return;
    }
    questions.forEach((_, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "number-cell";
      btn.textContent = String(index + 1);
      btn.dataset.slot = String(index);
      if (state.usedSlots.has(index)) {
        btn.classList.add("used");
        btn.disabled = true;
      }
      btn.addEventListener("click", () => openSlot(index));
      el.board.appendChild(btn);
    });
    updateHud();
  }

  function refreshCell(slot) {
    const btn = el.board.querySelector(`[data-slot="${slot}"]`);
    if (!btn) return;
    if (state.usedSlots.has(slot)) {
      btn.classList.add("used");
      btn.disabled = true;
    }
  }

  function openSlot(slot) {
    if (state.usedSlots.has(slot) || el.modal.classList.contains("show")) return;
    const q = questions[slot];
    if (!q) return;

    state.currentSlot = slot;
    state.answered = false;

    el.questionCounter.textContent = `Question #${slot + 1}`;
    el.questionText.textContent = q.question;
    el.resultText.textContent = "";
    el.resultText.style.color = "";
    el.backBtn.style.display = "none";

    const optionIndices = q.options.map((_, i) => i);
    const order = shuffle(optionIndices);
    el.answersWrap.innerHTML = "";
    order.forEach((originalIndex) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "answer-btn";
      b.textContent = q.options[originalIndex];
      b.addEventListener("click", () => submitAnswer(b, originalIndex, q.correctIndex, q));
      el.answersWrap.appendChild(b);
    });

    el.modal.classList.add("show");
  }

  function submitAnswer(buttonEl, selectedIndex, correctIndex, q) {
    if (state.answered) return;
    state.answered = true;

    const buttons = Array.from(el.answersWrap.querySelectorAll("button"));
    buttons.forEach((btn) => {
      btn.disabled = true;
    });

    const isCorrect = selectedIndex === correctIndex;
    if (isCorrect) {
      buttonEl.classList.add("correct");
      state.score += 1;
      el.resultText.textContent = "Correct! +1 point";
      el.resultText.style.color = "#22c55e";
      playCelebrationSound();
    } else {
      buttonEl.classList.add("wrong");
      const correctBtn = buttons.find(
        (btn) => btn.textContent === q.options[correctIndex]
      );
      if (correctBtn) correctBtn.classList.add("correct");
      el.resultText.textContent = "Wrong answer!";
      el.resultText.style.color = "#ef4444";
      playAlarmSound();
    }

    if (state.currentSlot !== null) {
      state.usedSlots.add(state.currentSlot);
      refreshCell(state.currentSlot);
    }
    updateHud();
    el.backBtn.style.display = "inline-block";
  }

  function closeModal() {
    el.modal.classList.remove("show");
    state.currentSlot = null;
    state.answered = false;
  }

  el.backBtn.addEventListener("click", () => {
    closeModal();
  });

  renderBoard();

  /* ---- Web Audio (same behavior as Grade 6 wheel game) ---- */

  function playCelebrationSound() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const master = createMasterBus(ctx, 0.9);
    playTone(ctx, 523.25, 0.16, "triangle", 0.0, 0.33, master);
    playTone(ctx, 659.25, 0.2, "triangle", 0.08, 0.31, master);
    playTone(ctx, 783.99, 0.24, "triangle", 0.16, 0.3, master);
    playTone(ctx, 1046.5, 0.32, "sine", 0.26, 0.28, master);
    playTone(ctx, 1318.51, 0.18, "sine", 0.38, 0.22, master);
    playNoiseBurst(ctx, 0.22, 0.08, 0.32, master);
  }

  function playAlarmSound() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const master = createMasterBus(ctx, 1);
    playSirenLayer(ctx, 960, 420, 0.5, 0.0, 0.58, master);
    playSirenLayer(ctx, 420, 960, 0.5, 0.52, 0.58, master);
    playSirenLayer(ctx, 960, 420, 0.5, 1.04, 0.56, master);
    playNoiseBurst(ctx, 0.24, 0.0, 0.22, master);
    playNoiseBurst(ctx, 0.24, 0.52, 0.2, master);
    playNoiseBurst(ctx, 0.24, 1.04, 0.18, master);
  }

  function playTone(ctx, freq, duration, type, delay, peak, destination) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = 0.0001;
    osc.connect(gain);
    gain.connect(destination || ctx.destination);
    const start = ctx.currentTime + delay;
    const end = start + duration;
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.start(start);
    osc.stop(end + 0.02);
  }

  function createMasterBus(ctx, level) {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.2;
    const masterGain = ctx.createGain();
    masterGain.gain.value = level;
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);
    return compressor;
  }

  function playNoiseBurst(ctx, duration, delay, peak, destination) {
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(sampleRate * duration)), sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < channel.length; i += 1) {
      channel[i] = (Math.random() * 2 - 1) * (1 - i / channel.length);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1200;
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    noise.connect(hp);
    hp.connect(gain);
    gain.connect(destination || ctx.destination);
    const start = ctx.currentTime + delay;
    const end = start + duration;
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    noise.start(start);
    noise.stop(end + 0.01);
  }

  function playSirenLayer(ctx, startFreq, endFreq, duration, delay, peak, destination) {
    const start = ctx.currentTime + delay;
    const end = start + duration;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "sawtooth";
    osc2.type = "triangle";
    const mixGain = ctx.createGain();
    mixGain.gain.value = 0.0001;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 7;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = "sine";
    lfo.frequency.value = 7.5;
    lfoGain.gain.value = 120;
    osc1.frequency.setValueAtTime(startFreq, start);
    osc1.frequency.exponentialRampToValueAtTime(endFreq, end);
    osc2.frequency.setValueAtTime(startFreq * 1.01, start);
    osc2.frequency.exponentialRampToValueAtTime(endFreq * 1.01, end);
    filter.frequency.setValueAtTime(900, start);
    filter.frequency.linearRampToValueAtTime(1800, end);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    osc1.connect(mixGain);
    osc2.connect(mixGain);
    mixGain.connect(filter);
    filter.connect(destination || ctx.destination);
    mixGain.gain.exponentialRampToValueAtTime(peak, start + 0.03);
    mixGain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc1.start(start);
    osc2.start(start);
    lfo.start(start);
    osc1.stop(end + 0.01);
    osc2.stop(end + 0.01);
    lfo.stop(end + 0.01);
  }
})();
