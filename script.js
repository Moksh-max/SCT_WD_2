
  // ── State ──
  let startTime = 0;
  let elapsed = 0;
  let timerInterval = null;
  let isRunning = false;
  let laps = [];
  let lastLapElapsed = 0;

  // ── Elements ──
  const timeDisplay  = document.getElementById('timeDisplay');
  const msDisplay    = document.getElementById('msDisplay');
  const statusLabel  = document.getElementById('statusLabel');
  const btnMain      = document.getElementById('btnMain');
  const btnLap       = document.getElementById('btnLap');
  const btnReset     = document.getElementById('btnReset');
  const lapList      = document.getElementById('lapList');
  const lapEmpty     = document.getElementById('lapEmpty');
  const lapCountBadge= document.getElementById('lapCountBadge');
  const lapFooter    = document.getElementById('lapFooter');
  const ringProgress = document.getElementById('ringProgress');
  const CIRCUMFERENCE = 2 * Math.PI * 148; // ~929.9

  ringProgress.style.strokeDasharray  = CIRCUMFERENCE;
  ringProgress.style.strokeDashoffset = CIRCUMFERENCE;

  // ── Formatting ──
  function formatTime(ms) {
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  function formatMs(ms) { return '.' + String(ms % 1000).padStart(3, '0'); }
  function formatLapTime(ms) {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    const centis = Math.floor((ms % 1000) / 10);
    return `${pad(m)}:${pad(s)}.${pad(centis)}`;
  }
  function pad(n) { return String(n).padStart(2, '0'); }

  // ── Ring update ──
  function updateRing(ms) {
    const sec = (ms / 1000) % 60;
    const progress = sec / 60;
    const offset = CIRCUMFERENCE * (1 - progress);
    ringProgress.style.strokeDashoffset = offset;
  }

  // ── Tick ──
  function tick() {
    elapsed = Date.now() - startTime;
    timeDisplay.textContent = formatTime(elapsed);
    msDisplay.textContent   = formatMs(elapsed);
    updateRing(elapsed);
  }

  // ── Toggle Start / Pause ──
  function toggleStartPause() {
    if (!isRunning) {
      // Start / Resume
      startTime = Date.now() - elapsed;
      timerInterval = setInterval(tick, 30);
      isRunning = true;

      btnMain.textContent = 'Pause';
      btnMain.classList.add('running');
      timeDisplay.classList.remove('paused'); timeDisplay.classList.add('running');
      statusLabel.classList.remove('paused'); statusLabel.classList.add('running');
      statusLabel.textContent = 'Running';
      btnLap.disabled = false;
      btnReset.disabled = false;
    } else {
      // Pause
      clearInterval(timerInterval);
      isRunning = false;

      btnMain.textContent = 'Resume';
      btnMain.classList.remove('running');
      timeDisplay.classList.remove('running'); timeDisplay.classList.add('paused');
      statusLabel.classList.remove('running'); statusLabel.classList.add('paused');
      statusLabel.textContent = 'Paused';
      btnLap.disabled = true;
    }
  }

  // ── Lap ──
  function recordLap() {
    if (!isRunning) return;
    const lapTime = elapsed - lastLapElapsed;
    lastLapElapsed = elapsed;
    laps.unshift({ num: laps.length + 1, lapMs: lapTime, splitMs: elapsed });
    // fix numbering after unshift
    laps = laps.map((l, i) => ({ ...l, num: laps.length - i }));
    renderLaps();
    lapCountBadge.textContent = laps.length;
  }

  // ── Reset ──
  function resetTimer() {
    clearInterval(timerInterval);
    isRunning = false;
    elapsed = 0;
    lastLapElapsed = 0;
    laps = [];

    timeDisplay.textContent = '00:00:00';
    msDisplay.textContent   = '.000';
    updateRing(0);
    timeDisplay.classList.remove('running', 'paused');
    statusLabel.classList.remove('running', 'paused');
    statusLabel.textContent = 'Ready';

    btnMain.textContent = 'Start';
    btnMain.classList.remove('running');
    btnLap.disabled   = true;
    btnReset.disabled = true;
    lapCountBadge.textContent = 0;
    renderLaps();
  }

  // ── Render Laps ──
  function renderLaps() {
    if (laps.length === 0) {
      lapList.innerHTML = '';
      lapList.appendChild(lapEmpty);
      lapFooter.style.display = 'none';
      return;
    }

    const lapMs = laps.map(l => l.lapMs);
    const bestMs  = Math.min(...lapMs);
    const worstMs = Math.max(...lapMs);
    const avgMs   = lapMs.reduce((a, b) => a + b, 0) / lapMs.length;

    lapList.innerHTML = laps.map(l => {
      const isBest  = l.lapMs === bestMs  && laps.length > 1;
      const isWorst = l.lapMs === worstMs && laps.length > 1;
      const rowClass = isBest ? 'best' : isWorst ? 'worst' : '';
      const badgeClass = isBest ? 'best' : isWorst ? 'worst' : 'empty';
      const badgeText  = isBest ? 'Best' : isWorst ? 'Worst' : '–';
      return `
        <div class="lap-row ${rowClass}">
          <span class="lap-num">${String(l.num).padStart(2,'0')}</span>
          <span class="lap-time">${formatLapTime(l.lapMs)}</span>
          <span class="lap-split">${formatLapTime(l.splitMs)}</span>
          <span class="lap-badge ${badgeClass}">${badgeText}</span>
        </div>`;
    }).join('');

    lapFooter.style.display = 'grid';
    document.getElementById('statBest').textContent  = formatLapTime(bestMs);
    document.getElementById('statAvg').textContent   = formatLapTime(Math.round(avgMs));
    document.getElementById('statWorst').textContent = formatLapTime(worstMs);
  }

  // ── Keyboard shortcuts ──
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.code === 'Space') { e.preventDefault(); toggleStartPause(); }
    if (e.code === 'KeyL' && !btnLap.disabled) recordLap();
    if (e.code === 'KeyR' && !btnReset.disabled) resetTimer();
  });
