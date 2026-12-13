/* ==========================================================================
   MINIJUEGO: EL PAPALOTE DE LOS VIENTOS (EDICIÓN FOLCLÓRICA)
   Mecánica Canvas 2D con Entidades Tradicionales del Folclor Mexicano:
   - La Bruja de Catemaco 🧹
   - Cohetes / Cuetes de Feria Patronal 💣
   - Piñatas Tradicionales de 7 Picos 🪅
   - Nubes de Tormenta con Rayos Neón 🌩️
   - Nubes Térmicas AWS con Trivias Cloud y Impulso Estratosférico (>1000m) & Auroras Neón 🚀🌌
   - Paisaje Parallax de pueblo: Iglesia, Techos Coloniales, Palmeras y Papel Picado.
   ========================================================================== */

const PapaloteGame = (function () {
  // Adapted from an earlier game of the author. Changes for rooms: no inline handlers (CSP),
  // UI icons from Font Awesome, trivia comes from the room theme (window.ArcadeTrivia), keyboard bound once.
  let keysBound = false;
  let containerEl = null;
  let canvas = null;
  let ctx = null;
  let animId = null;
  let lastTime = 0;

  // Catálogo de Íconos AWS
  const AWS_ICONS_TYPES = [
    { name: 'Lambda', icon: '⚡', color: '#ff9900' },
    { name: 'S3', icon: '📦', color: '#10b981' },
    { name: 'CloudWatch', icon: '📊', color: '#3A6F9F' },
    { name: 'DynamoDB', icon: '🗄️', color: '#B8541E' },
    { name: 'EventBridge', icon: '🌉', color: '#C1440E' },
    { name: 'EC2', icon: '💻', color: '#f59e0b' }
  ];

  // Colores festivos de Papel Picado y Listones
  const FOLK_COLORS = ['#C1440E', '#3A6F9F', '#f59e0b', '#10b981', '#B8541E', '#A84535', '#3b82f6'];

  // Estado Principal del Juego
  let state = {
    isFlying: false,
    isGameOver: false,
    isPausedForTrivia: false,
    score: 0,
    obstaclesAvoided: 0,
    awsIconsCount: 0,
    distanceKm: 0,
    altitude: 150,
    cameraX: 0,
    screenShake: 0,
    spawnTimer: 0,
    thermalTimer: 0,
    auroraTimer: 0,
    invincibleTimer: 0,
    currentTriviaQuestion: null,

    // Física del Papalote
    kite: {
      x: 170,
      y: 200,
      vy: 0,
      gravity: 0.48,
      flapPower: -9.2,
      angle: 0,
      tension: 100,
      width: 44,
      height: 58,
      radius: 20
    },

    // Cola Cinemática de Listones (Verlet)
    tailSegments: [],

    // Capas Parallax
    stars: [],
    mountainsFar: [],
    mountainsNear: [],
    buildings: [],
    papelPicadoStrings: [],

    // Entidades del Juego
    obstacles: [],        // Brujas, Cohetes, Piñatas, Rayos Neón
    thermals: [],         // Nubes Térmicas AWS
    collectibles: [],     // Íconos AWS flotantes
    particles: [],        // Partículas, chispas, confeti, polvo mágico
    popups: []            // Textos flotantes
  };

  /* ==========================================================================
     1. INICIALIZACIÓN Y DOM
     ========================================================================== */
  function init(container) {
    containerEl = container;
    resetState();
    renderLayout();
    containerEl.querySelectorAll('[data-kite]').forEach((b) => b.addEventListener('click', () => (b.dataset.kite === 'flap' ? flap() : restartGame())));
    initCanvas();
    attachControls();
  }

  function resetState() {
    state.isFlying = true;
    state.isGameOver = false;
    state.isPausedForTrivia = false;
    state.waitingStart = true; // hover until the first flap so the kite does not fall before the player is ready
    state.score = 0;
    state.obstaclesAvoided = 0;
    state.awsIconsCount = 0;
    state.distanceKm = 0;
    state.altitude = 150;
    state.cameraX = 0;
    state.screenShake = 0;
    state.spawnTimer = 0;
    state.thermalTimer = 0;
    state.auroraTimer = 0;
    state.invincibleTimer = 0;

    state.obstacles = [];
    state.thermals = [];
    state.collectibles = [];
    state.particles = [];
    state.popups = [];

    const ch = canvas ? canvas.clientHeight || 420 : 420;
    state.kite.x = 170;
    state.kite.y = ch / 2 - 20;
    state.kite.vy = 0;
    state.kite.angle = 0;
    state.kite.tension = 100;

    state.tailSegments = [];
    for (let i = 0; i < 12; i++) {
      state.tailSegments.push({
        x: state.kite.x - i * 8,
        y: state.kite.y + 25 + i * 10,
        color: FOLK_COLORS[i % FOLK_COLORS.length]
      });
    }
  }

  function renderLayout() {
    containerEl.innerHTML = `
      <div class="game-workspace" style="display: flex; flex-direction: column; align-items: center; gap: 12px; width: 100%;">
        <!-- HUD Principal -->
        <div class="papalote-hud">
          <div class="hud-item" title="Obstáculos Tradicionales Esquivados">
            <div class="hud-label"><i class="fa-solid fa-ghost"></i> Esquivados</div>
            <div class="hud-value" id="kite-pipes" style="color: var(--amber-neon);">0</div>
          </div>

          <div class="hud-item" title="Altitud del Papalote">
            <div class="hud-label"><i class="fa-solid fa-mountain"></i> Altímetro</div>
            <div class="hud-value" id="kite-alt" style="color: var(--pink-neon);">150 m</div>
          </div>

          <div class="hud-item" title="Íconos AWS Recolectados">
            <div class="hud-label"><i class="fa-solid fa-cloud"></i> Íconos AWS</div>
            <div class="hud-value" id="kite-aws-count" style="color: var(--emerald-neon);">0</div>
          </div>

          <div class="hud-item" title="Puntuación acumulada">
            <div class="hud-label"><i class="fa-solid fa-trophy"></i> Puntuación</div>
            <div class="hud-value" id="kite-score" style="color: var(--purple-neon);">0 pts</div>
          </div>

          <div class="hud-item" title="Puntos que sumarás al marcador de la sala al terminar el vuelo: cada 20 puntos = 1 (máximo 10)">
            <div class="hud-label"><i class="fa-solid fa-ranking-star"></i> Para la sala</div>
            <div class="hud-value" id="kite-room-pts" style="color: var(--amber-neon);">+0</div>
          </div>

          <div class="hud-item" id="kite-shield-hud" style="display: none; border: 1px solid var(--cyan-neon, #3A6F9F); box-shadow: 0 0 10px rgba(58, 111, 159, 0.4);" title="Escudo de Invulnerabilidad Mágica Neón">
            <div class="hud-label" style="color: #3A6F9F;"><i class="fa-solid fa-shield-halved"></i> Escudo Neón</div>
            <div class="hud-value" id="kite-shield-time" style="color: #3A6F9F;">12s</div>
          </div>
        </div>

        <!-- Contenedor del Canvas con Modal de Trivia y Overlays -->
        <div class="canvas-container" style="position: relative; width: 100%; max-width: 760px; height: 420px; border-radius: var(--radius-md); overflow: hidden; border: 1px solid var(--border-glass); box-shadow: var(--shadow-glass);">
          <canvas id="papalote-canvas" style="display: block; width: 100%; height: 100%; background: #050811; cursor: pointer;"></canvas>

          <!-- Banner Instrucciones -->
          <div id="flappy-start-hint" style="position: absolute; top: 20px; left: 50%; transform: translateX(-50%); background: rgba(15, 23, 42, 0.85); border: 1px solid var(--pink-neon); color: #fff; padding: 8px 18px; border-radius: 20px; font-weight: 700; font-size: 0.9rem; text-align: center; pointer-events: none; box-shadow: 0 0 15px rgba(255, 0, 127, 0.4);">
            <i class="fa-solid fa-hand-pointer"></i> ¡Haz clic o presiona ESPACIO para dar un jalón de cuerda!
          </div>

          <!-- Overlay Modal Trivia Cloud AWS -->
          <div id="papalote-trivia-overlay" style="display: none; position: absolute; inset: 0; background: rgba(5, 8, 17, 0.92); backdrop-filter: blur(8px); flex-direction: column; align-items: center; justify-content: center; z-index: 20; padding: 20px; text-align: center;">
            <div style="font-size: 2.8rem; margin-bottom: 6px; animation: bounce 1s infinite alternate;"><i class="fa-solid fa-cloud-bolt"></i></div>
            <h2 style="color: var(--emerald-neon); font-size: 1.45rem; font-weight: 800; margin-bottom: 6px; text-shadow: 0 0 12px var(--emerald-neon);">
              ¡CORRIENTE TÉRMICA AWS REGISTRADA!
            </h2>
            <p style="color: #cbd5e1; font-size: 0.9rem; max-width: 480px; margin-bottom: 14px;" id="papalote-trivia-question">
              Pregunta Cloud...
            </p>
            <div id="papalote-trivia-options" style="display: flex; flex-direction: column; gap: 8px; width: 100%; max-width: 460px; margin-bottom: 10px;">
              <!-- Opciones de respuesta dinámicas -->
            </div>
            <div id="papalote-trivia-feedback" style="font-size: 0.85rem; color: var(--pink-neon); min-height: 20px;"></div>
          </div>

          <!-- Overlay Modal Game Over -->
          <div id="papalote-gameover-overlay" style="display: none; position: absolute; inset: 0; background: rgba(5, 8, 17, 0.88); backdrop-filter: blur(6px); flex-direction: column; align-items: center; justify-content: center; z-index: 10; padding: 20px; text-align: center;">
            <div style="font-size: 3rem; margin-bottom: 6px; animation: bounce 1s infinite alternate;"><i class="fa-solid fa-wind"></i></div>
            <h2 style="color: var(--pink-neon); font-size: 1.8rem; font-weight: 800; margin-bottom: 4px; text-shadow: 0 0 12px var(--pink-neon);">¡UPSS... SE ENREDÓ EL PAPALOTE!</h2>
            <p style="color: var(--text-muted); font-size: 0.95rem; margin-bottom: 16px;">El viento hizo tambalear la cuerda.</p>

            <div style="display: flex; gap: 20px; margin-bottom: 20px; background: rgba(255, 255, 255, 0.05); padding: 12px 24px; border-radius: 12px; border: 1px solid var(--border-glass);">
              <div>
                <div style="font-size: 0.8rem; color: var(--text-muted);">OBSTÁCULOS ESQUIVADOS</div>
                <div id="go-pipes-val" style="font-size: 1.6rem; font-weight: 800; color: var(--amber-neon);">0</div>
              </div>
              <div style="width: 1px; background: var(--border-glass);"></div>
              <div>
                <div style="font-size: 0.8rem; color: var(--text-muted);">ÍCONOS AWS</div>
                <div id="go-aws-val" style="font-size: 1.6rem; font-weight: 800; color: var(--emerald-neon);">0</div>
              </div>
              <div style="width: 1px; background: var(--border-glass);"></div>
              <div>
                <div style="font-size: 0.8rem; color: var(--text-muted);">TOTAL PUNTOS</div>
                <div id="go-score-val" style="font-size: 1.6rem; font-weight: 800; color: var(--purple-neon);">0</div>
              </div>
            </div>

            <p id="go-room-line" style="margin: 0 0 16px; font-weight: 800; color: var(--amber-neon);"></p>

            <button class="btn-game btn-game-accent" data-kite="restart" style="font-size: 1.1rem; padding: 12px 28px; box-shadow: 0 0 20px var(--pink-neon);">
              <i class="fa-solid fa-rotate-right"></i> ¡VOLAR DE NUEVO! (Espacio)
            </button>
          </div>
        </div>

        <!-- Botones de Acción y Control -->
        <div class="game-controls" style="display: flex; gap: 12px; justify-content: center; width: 100%; max-width: 760px;">
          <button class="btn-game btn-game-accent" data-kite="flap" style="flex: 1; max-width: 380px; padding: 14px; font-size: 1.15rem; font-weight: 800; box-shadow: 0 0 15px var(--pink-neon);">
            <i class="fa-solid fa-arrow-up"></i> JALAR CUERDA (IMPULSO)
          </button>
        </div>

        <span style="font-size: 0.82rem; color: var(--text-muted); text-align: center;">
          <i class="fa-solid fa-gamepad"></i> Controles: Clic en pantalla, Tap Táctil o Teclas <strong>ESPACIO</strong> / <strong>FLECHA ARRIBA</strong>
        </span>
      </div>
    `;

    updateHUD();
  }

  /** Same rule as the server: 20 flight points = 1 room point, at most 10 per flight. */
  function roomPoints(score) {
    return Math.min(10, Math.floor(score / 20));
  }

  function updateHUD() {
    const pipesEl = document.getElementById('kite-pipes');
    const altEl = document.getElementById('kite-alt');
    const awsCountEl = document.getElementById('kite-aws-count');
    const scoreEl = document.getElementById('kite-score');

    if (pipesEl) pipesEl.textContent = state.obstaclesAvoided;
    if (altEl) altEl.textContent = `${Math.floor(state.altitude)} m`;
    if (awsCountEl) awsCountEl.textContent = `${state.awsIconsCount}`;
    if (scoreEl) scoreEl.textContent = `${Math.floor(state.score)} pts`;
    const roomEl = document.getElementById('kite-room-pts');
    if (roomEl) roomEl.textContent = `+${roomPoints(state.score)}`;

    const shieldHud = document.getElementById('kite-shield-hud');
    const shieldTimeEl = document.getElementById('kite-shield-time');
    if (shieldHud && shieldTimeEl) {
      if (state.invincibleTimer > 0) {
        shieldHud.style.display = 'flex';
        shieldTimeEl.textContent = `${Math.ceil(state.invincibleTimer / 60)}s`;
      } else {
        shieldHud.style.display = 'none';
      }
    }
  }

  /* ==========================================================================
     2. INICIALIZACIÓN DEL CANVAS 2D Y SCENERY PARALLAX DEL PUEBLO
     ========================================================================== */
  function initCanvas() {
    canvas = document.getElementById('papalote-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    resizeCanvas();
    generateParallaxWorld();
    startFlightLoop();
  }

  function resizeCanvas() {
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = 1.0;

    canvas.width = (rect.width || 740);
    canvas.height = (rect.height || 420);

    canvas.style.width = `${rect.width || 740}px`;
    canvas.style.height = `${rect.height || 420}px`;
  }

  function generateParallaxWorld() {
    const w = canvas ? canvas.clientWidth || 740 : 740;
    const h = canvas ? canvas.clientHeight || 420 : 420;

    // Estrellas (limitadas a 35 para 60 FPS en Canvas 2D)
    state.stars = [];
    for (let i = 0; i < 35; i++) {
      state.stars.push({
        x: Math.random() * w * 3,
        y: Math.random() * (h * 0.65),
        size: Math.random() * 2.2 + 0.8,
        alpha: Math.random() * 0.7 + 0.3,
        phase: Math.random() * Math.PI * 2
      });
    }

    // Montañas lejanas y medias de Veracruz
    state.mountainsFar = [];
    const farSteps = 20;
    for (let i = 0; i <= farSteps; i++) {
      state.mountainsFar.push({
        x: (i / farSteps) * (w * 3),
        y: h - (125 + Math.sin(i * 0.7) * 45 + Math.cos(i * 1.3) * 25)
      });
    }

    state.mountainsNear = [];
    const nearSteps = 25;
    for (let i = 0; i <= nearSteps; i++) {
      state.mountainsNear.push({
        x: (i / nearSteps) * (w * 3),
        y: h - (78 + Math.sin(i * 0.9) * 35 + Math.sin(i * 1.8) * 18)
      });
    }

    // Edificios coloniales (iglesia, techos, palmeras)
    state.buildings = [];
    let curX = 0;
    let bIdx = 0;
    while (curX < w * 4) {
      bIdx++;
      const isChurch = (bIdx % 7 === 0);
      const isPalm = (!isChurch && bIdx % 3 === 0);
      const bWidth = isChurch ? 115 : isPalm ? 35 : (45 + Math.random() * 40);
      const bHeight = isChurch ? 165 : isPalm ? 90 : (40 + Math.random() * 35);

      state.buildings.push({
        x: curX,
        width: bWidth,
        height: bHeight,
        type: isChurch ? 'church' : isPalm ? 'palm' : 'house',
        color: ['#1e293b', '#0f172a', '#172554', '#312e81'][bIdx % 4],
        roofColor: '#991b1b'
      });

      curX += bWidth + (isPalm ? 15 : 4);
    }

    // Guirnaldas de Papel Picado
    state.papelPicadoStrings = [];
    for (let i = 0; i < 15; i++) {
      state.papelPicadoStrings.push({
        x1: i * 220 + 30,
        y1: h - 90 - Math.random() * 30,
        x2: i * 220 + 190,
        y2: h - 85 - Math.random() * 30,
        flags: 6
      });
    }
  }

  /* ==========================================================================
     3. CONTROLES Y JALÓN DE CUERDA
     ========================================================================== */
  function attachControls() {
    window.addEventListener('resize', resizeCanvas);

    if (!keysBound && (keysBound = true)) window.addEventListener('keydown', (e) => {
      if (!canvas || !document.body.contains(canvas) || /INPUT|TEXTAREA|SELECT|BUTTON/.test((e.target && e.target.tagName) || '')) return;
      if (e.key === ' ' || e.key === 'Spacebar' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        flap();
        e.preventDefault();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        if (state.isFlying && !state.isPausedForTrivia && !state.isGameOver) {
          state.kite.vy = Math.min(8.0, state.kite.vy + 2.5);
          state.kite.angle = 0.45;
        }
        e.preventDefault();
      }
    });

    if (canvas) {
      const handleInput = (e) => {
        flap();
        if (e.cancelable) e.preventDefault();
      };
      
      canvas.addEventListener('mousedown', handleInput);
      canvas.addEventListener('touchstart', handleInput, { passive: false });

      // Seguimiento suave por Mouse / Táctil para guiado dinámico
      let lastMoveAt = 0;
      const handlePointerMove = (clientX, clientY) => {
        if (!state.isFlying || state.isPausedForTrivia || state.isGameOver || state.waitingStart) return;
        const rect = canvas.getBoundingClientRect();
        const py = clientY - rect.top;
        // Touch and mouse events arrive more often on 120/144 Hz screens: scale the nudge by elapsed time
        // so dragging pushes the kite the same amount per second everywhere.
        const t = performance.now();
        const k = lastMoveAt ? Math.min(2, (t - lastMoveAt) / (1000 / 60)) : 1;
        lastMoveAt = t;
        if (py > 0 && py < canvas.height) {
          const dy = py - state.kite.y;
          if (Math.abs(dy) > 10) {
            state.kite.vy += dy * 0.04 * k;
            state.kite.vy = Math.max(-9.5, Math.min(7.5, state.kite.vy));
          }
        }
      };

      canvas.addEventListener('mousemove', (e) => {
        if (e.buttons === 1) handlePointerMove(e.clientX, e.clientY);
      });
      canvas.addEventListener('touchmove', (e) => {
        if (e.touches.length > 0) {
          handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
          if (e.cancelable) e.preventDefault();
        }
      }, { passive: false });
    }
  }

  function flap() {
    if (state.isGameOver) {
      restartGame();
      return;
    }
    if (!state.isFlying || state.isPausedForTrivia) return;
    state.waitingStart = false;

    state.kite.vy = state.kite.flapPower;
    state.kite.tension = 100;
    state.kite.angle = -0.45;

    const hint = document.getElementById('flappy-start-hint');
    if (hint) hint.style.display = 'none';

    if (window.App && App.AudioFX) App.AudioFX.play('spin');

    // Chispas de impulso y destellos de viento
    for (let i = 0; i < 8; i++) {
      state.particles.push({
        x: state.kite.x + (Math.random() - 0.5) * 20,
        y: state.kite.y + 20,
        len: Math.random() * 5 + 3,
        speedX: (Math.random() - 0.5) * 3,
        speedY: Math.random() * 4 + 2,
        alpha: 1.0,
        color: FOLK_COLORS[i % FOLK_COLORS.length]
      });
    }
  }

  function restartGame() {
    resetState();
    const goOverlay = document.getElementById('papalote-gameover-overlay');
    if (goOverlay) goOverlay.style.display = 'none';
    const triviaOverlay = document.getElementById('papalote-trivia-overlay');
    if (triviaOverlay) triviaOverlay.style.display = 'none';
    startFlightLoop();
  }

  /* ==========================================================================
     4. BUCLE PRINCIPAL DE FÍSICA Y ENTIDADES
     ========================================================================== */
  const STEP = 1 / 60;
  let acc = 0;

  function startFlightLoop() {
    state.isFlying = true;
    lastTime = performance.now();

    if (animId) cancelAnimationFrame(animId);

    acc = 0;
    function loop(now) {
      if (!state.isFlying) return;
      // Gravity, timers and spawns are counted in steps, so they must run at a fixed 60 steps per second.
      // Stepping once per animation frame made 120/144 Hz screens (phones, tablets, gaming laptops) play twice as fast.
      acc += Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      let steps = 0;
      while (acc >= STEP && steps < 6) {
        if (!state.isPausedForTrivia && !state.waitingStart && !state.isGameOver) updatePhysics(STEP);
        acc -= STEP;
        steps++;
      }
      if (steps === 6) acc = 0; // tab was in the background: do not fast-forward
      drawScene();
      animId = requestAnimationFrame(loop);
    }

    animId = requestAnimationFrame(loop);
  }

  function updatePhysics(dt) {
    if (!canvas || state.isGameOver) return;
    const cw = canvas.clientWidth || 740;
    const ch = canvas.clientHeight || 420;

    // 1. Gravedad y posición vertical
    state.kite.vy += state.kite.gravity;
    state.kite.y += state.kite.vy;

    // Rotación suave del papalote
    if (state.kite.vy < 0) {
      state.kite.angle = Math.max(-0.45, state.kite.angle - 0.06);
    } else {
      state.kite.angle = Math.min(0.55, state.kite.angle + 0.04);
    }

    // Decaimiento de la tensión visual de la cuerda
    state.kite.tension = Math.max(30, state.kite.tension - 1.2);

    // Invulnerabilidad Timer (12s = 720 frames a 60 FPS)
    if (state.invincibleTimer > 0) {
      state.invincibleTimer--;
    }

    // Mapeo suave de Altitud
    state.altitude = Math.max(30, Math.floor((1 - (state.kite.y / ch)) * 1200));

    // Scroll de la cámara
    const scrollSpeed = 5.6;
    state.cameraX += scrollSpeed * 60 * dt;
    state.distanceKm = (state.cameraX / 1000).toFixed(2);

    // 2. Cola Cinemática de Listones (Verlet)
    let leadX = state.kite.x;
    let leadY = state.kite.y + 25;

    state.tailSegments.forEach((seg, i) => {
      const dx = leadX - seg.x;
      const dy = leadY - seg.y;
      const dist = Math.hypot(dx, dy);
      const targetDist = 10;
      const wave = Math.sin(performance.now() / 150 + i * 0.6) * 6;

      if (dist > targetDist) {
        const angle = Math.atan2(dy, dx);
        seg.x = leadX - Math.cos(angle) * targetDist + wave * 0.2;
        seg.y = leadY - Math.sin(angle) * targetDist;
      }
      leadX = seg.x;
      leadY = seg.y;
    });

    // 3. Generación de Obstáculos Folclóricos y Nubes Térmicas AWS (Intervalos dinámicos adaptados a scrollSpeed 5.6)
    state.spawnTimer++;
    if (state.spawnTimer > 58) {
      spawnFolkloreObstacle(cw, ch);
      state.spawnTimer = 0;
    }

    state.thermalTimer++;
    if (state.thermalTimer > 120) {
      spawnThermalCloud(cw, ch);
      state.thermalTimer = 0;
    }

    updateEntities(cw, ch);

    // 4. Límites de Pantalla (Colisión Techo y Suelo con protección si está invencible)
    if (state.kite.y >= ch - 35 || state.kite.y <= 15) {
      if (state.invincibleTimer > 0) {
        if (state.kite.y <= 15) {
          state.kite.y = 15;
          state.kite.vy = Math.max(1.0, state.kite.vy);
        } else if (state.kite.y >= ch - 35) {
          state.kite.y = ch - 35;
          state.kite.vy = -4.0;
        }
      } else {
        triggerGameOver();
        return;
      }
    }

    if (state.screenShake > 0) state.screenShake -= 0.5;

    updateHUD();
  }

  /* ==========================================================================
     5. GENERACIÓN Y COLISIÓN DE ENTIDADES FOLCLÓRICAS Y CLOUD
     ========================================================================== */
  function spawnFolkloreObstacle(cw, ch) {
    const rand = Math.random();
    if (rand < 0.28) {
      // 🧹 La Bruja de Catemaco
      state.obstacles.push({
        type: 'witch',
        x: cw + 50,
        y: Math.random() * (ch * 0.5) + 40,
        phase: Math.random() * Math.PI * 2,
        radius: 24,
        passed: false
      });
    } else if (rand < 0.52) {
      // 💣 Cohete / Cuete de Feria Patronal
      state.obstacles.push({
        type: 'rocket',
        x: Math.random() * (cw * 0.5) + cw * 0.4,
        y: ch + 40,
        vy: -(Math.random() * 2.5 + 4.5),
        vx: -1.8,
        radius: 20,
        passed: false
      });
    } else if (rand < 0.76) {
      // 🪅 Piñata Tradicional de 7 Picos
      state.obstacles.push({
        type: 'pinata',
        x: cw + 50,
        y: Math.random() * (ch * 0.55) + 40,
        rotation: 0,
        rotSpeed: 0.04,
        radius: 26,
        passed: false
      });
    } else {
      // 🌩️ Nube de Tormenta con Rayos Neón
      state.obstacles.push({
        type: 'storm',
        x: cw + 50,
        y: Math.random() * (ch * 0.45) + 30,
        radius: 28,
        lightningTimer: 0,
        isFlashing: false,
        passed: false
      });
    }
  }

  function spawnThermalCloud(cw, ch) {
    const awsInfo = AWS_ICONS_TYPES[Math.floor(Math.random() * AWS_ICONS_TYPES.length)];
    state.thermals.push({
      x: cw + 50,
      y: Math.random() * (ch * 0.6) + 40,
      radius: 28,
      awsInfo,
      pulsation: Math.random() * Math.PI * 2
    });
  }

  function updateEntities(cw, ch) {
    const kx = state.kite.x;
    const ky = state.kite.y;
    const kr = state.kite.radius;
    const obsSpeed = 5.6;

    // 1. Actualizar Obstáculos Folclóricos (bucle inverso optimizado para 60 FPS)
    for (let idx = state.obstacles.length - 1; idx >= 0; idx--) {
      const ob = state.obstacles[idx];

      if (ob.type === 'witch') {
        ob.x -= obsSpeed + 0.8;
        ob.y += Math.sin(performance.now() / 250 + ob.phase) * 1.8;

        // Estela de polvo mágico optimizada
        if (Math.random() < 0.4 && state.particles.length < 40) {
          state.particles.push({
            x: ob.x + 24 + (Math.random() - 0.5) * 6,
            y: ob.y + (Math.random() - 0.5) * 8,
            len: Math.random() * 4 + 2,
            speedX: Math.random() * 2 + 1,
            speedY: (Math.random() - 0.5) * 2,
            alpha: 0.8,
            color: Math.random() < 0.5 ? '#10b981' : '#B8541E'
          });
        }
      } else if (ob.type === 'rocket') {
        ob.x += ob.vx;
        ob.y += ob.vy;

        // Chispas de cohete optimizadas
        if (Math.random() < 0.5 && state.particles.length < 40) {
          state.particles.push({
            x: ob.x + (Math.random() - 0.5) * 6,
            y: ob.y + 22,
            len: Math.random() * 5 + 2,
            speedX: (Math.random() - 0.5) * 2,
            speedY: Math.random() * 3 + 2,
            alpha: 1.0,
            color: ['#f59e0b', '#ef4444', '#eab308', '#C1440E'][Math.floor(Math.random() * 4)]
          });
        }
      } else if (ob.type === 'pinata') {
        ob.x -= obsSpeed;
        ob.rotation += ob.rotSpeed;
      } else if (ob.type === 'storm') {
        ob.x -= obsSpeed * 0.9;
        ob.lightningTimer++;
        ob.isFlashing = (ob.lightningTimer % 45 < 15);

        if (ob.isFlashing && Math.random() < 0.4 && state.particles.length < 40) {
          state.particles.push({
            x: ob.x + (Math.random() - 0.5) * 12,
            y: ob.y + 40,
            len: Math.random() * 4 + 2,
            speedX: (Math.random() - 0.5) * 4,
            speedY: Math.random() * 3 + 1,
            alpha: 0.9,
            color: '#3A6F9F'
          });
        }
      }

      // Detección de Colisión
      const dist = Math.hypot(kx - ob.x, ky - ob.y);
      let hit = dist < kr + ob.radius;

      // Colisión adicional si el rayo neón está activo
      if (ob.type === 'storm' && ob.isFlashing) {
        if (Math.abs(kx - ob.x) < 22 && ky > ob.y && ky < ob.y + 55) {
          hit = true;
        }
      }

      if (hit) {
        if (state.invincibleTimer > 0) {
          // Con invulnerabilidad activa, el papalote atraviesa libremente
          if (state.particles.length < 40) {
            for (let i = 0; i < 3; i++) {
              state.particles.push({
                x: ob.x + (Math.random() - 0.5) * 20,
                y: ob.y + (Math.random() - 0.5) * 20,
                len: Math.random() * 6 + 3,
                speedX: -3 + (Math.random() - 0.5) * 2,
                speedY: (Math.random() - 0.5) * 3,
                alpha: 1.0,
                color: ['#3A6F9F', '#C1440E', '#B8541E', '#f59e0b'][i % 4]
              });
            }
          }
        } else {
          triggerGameOver();
          return;
        }
      }

      // Obstáculo superado
      if (!ob.passed && ob.x < kx - kr) {
        ob.passed = true;
        state.obstaclesAvoided++;
        state.score += 15;
        spawnPopupText(kx, ky - 25, '+15 🎯', '#f59e0b');
        if (window.App && App.AudioFX) App.AudioFX.play('pop');
      }

      // Limpiar fuera de pantalla
      if (ob.x < -70 || ob.y < -80 || ob.y > ch + 80) {
        state.obstacles.splice(idx, 1);
      }
    }

    // 2. Actualizar Nubes Térmicas AWS (bucle inverso)
    for (let idx = state.thermals.length - 1; idx >= 0; idx--) {
      const th = state.thermals[idx];
      th.x -= obsSpeed * 0.9;

      const dist = Math.hypot(kx - th.x, ky - th.y);
      if (dist < kr + th.radius) {
        openTriviaModal(th);
        state.thermals.splice(idx, 1);
      } else if (th.x < -70) {
        state.thermals.splice(idx, 1);
      }
    }

    // 3. Actualizar Partículas (bucle inverso y límite estricto para 60 FPS constante)
    for (let idx = state.particles.length - 1; idx >= 0; idx--) {
      const p = state.particles[idx];
      p.x += p.speedX || -2;
      p.y += p.speedY || 0;
      p.alpha -= 0.025;
      if (p.alpha <= 0 || p.x < -40 || p.y > ch + 20) {
        state.particles.splice(idx, 1);
      }
    }

    // Cierre estricto de acumulación de partículas
    if (state.particles.length > 40) {
      state.particles.splice(0, state.particles.length - 40);
    }

    // 4. Actualizar Popups (bucle inverso)
    for (let idx = state.popups.length - 1; idx >= 0; idx--) {
      const pop = state.popups[idx];
      pop.y -= 1.2;
      pop.alpha -= 0.02;
      if (pop.alpha <= 0) {
        state.popups.splice(idx, 1);
      }
    }
  }

  /* ==========================================================================
     6. TRIVIA CLOUD AWS & IMPULSO ESTRATOSFÉRICO
     ========================================================================== */
  function openTriviaModal(thermal) {
    // The questions come from the room theme (window.ArcadeTrivia). Without any, the cloud is just scenery.
    const bank = window.ArcadeTrivia || [];
    if (!bank.length) return;
    state.isPausedForTrivia = true;

    // Seleccionar pregunta aleatoria
    const qObj = bank[Math.floor(Math.random() * bank.length)];
    state.currentTriviaQuestion = qObj;

    const overlay = document.getElementById('papalote-trivia-overlay');
    const qEl = document.getElementById('papalote-trivia-question');
    const optsEl = document.getElementById('papalote-trivia-options');
    const fbEl = document.getElementById('papalote-trivia-feedback');

    if (!overlay || !qEl || !optsEl) return;

    qEl.textContent = qObj.q;
    fbEl.textContent = '';
    optsEl.innerHTML = '';

    qObj.opts.forEach((optText, i) => {
      const btn = document.createElement('button');
      btn.className = 'btn-trivia-opt';
      btn.style.width = '100%';
      btn.style.padding = '10px 14px';
      btn.style.fontSize = '0.9rem';
      btn.style.fontWeight = '600';
      btn.style.textAlign = 'left';
      btn.style.borderRadius = '8px';
      btn.style.border = '1px solid rgba(255,255,255,0.15)';
      btn.style.background = 'rgba(255,255,255,0.06)';
      btn.style.color = '#fff';
      btn.style.cursor = 'pointer';
      btn.textContent = `${String.fromCharCode(65 + i)}) ${optText}`;

      btn.onclick = () => answerTrivia(i, qObj.correct, qObj);
      optsEl.appendChild(btn);
    });

    overlay.style.display = 'flex';
  }

  function answerTrivia(selectedIndex, correctIndex, qObj) {
    const overlay = document.getElementById('papalote-trivia-overlay');

    if (selectedIndex === correctIndex) {
      // RESPUESTA CORRECTA: ESCUDO DE INVULNERABILIDAD MÁGICA NEÓN (12 Segundos / 720 ticks) & AURORAS NEÓN
      if (overlay) overlay.style.display = 'none';
      state.isPausedForTrivia = false;

      state.awsIconsCount++;
      state.score += 200;
      state.invincibleTimer = 720; // 12 segundos de invulnerabilidad
      state.auroraTimer = 400; // Auroras neón por varios segundos
      state.kite.vy = -5.0; // Impulso suave y controlado de vuelo
      state.kite.tension = 100;

      spawnPopupText(state.kite.x, state.kite.y - 30, (window.arcadeT || String)('¡ESCUDO DE INVULNERABILIDAD NEÓN! (12s) +200 PTS 🛡️✨'), '#3A6F9F');

      if (window.App) {
        if (App.AudioFX) App.AudioFX.play('win');
        if (App.launchConfetti) App.launchConfetti();
      }
    } else {
      // RESPUESTA INCORRECTA: Pequeño rebote y continuar
      const fbEl = document.getElementById('papalote-trivia-feedback');
      if (fbEl) {
        fbEl.textContent = `¡Casi! ${qObj.exp || ('La respuesta era: ' + qObj.opts[qObj.correct])}`;
        setTimeout(() => {
          if (overlay) overlay.style.display = 'none';
          state.isPausedForTrivia = false;
          state.kite.vy = -4.5;
          spawnPopupText(state.kite.x, state.kite.y - 30, (window.arcadeT || String)('¡Sigue intentando! ☁️'), '#ff9900');
        }, 1600);
      } else {
        if (overlay) overlay.style.display = 'none';
        state.isPausedForTrivia = false;
        state.kite.vy = -4.5;
      }
    }
  }

  function triggerGameOver() {
    state.isGameOver = true;
    state.screenShake = 14;

    if (window.App) {
      if (App.AudioFX) App.AudioFX.play('bounce');
      App.addPoints(state.score, 'papalote', App.getCurrentPlayer().id);
      if (state.score >= 50 && App.launchConfetti) App.launchConfetti();
    }

    const goPipes = document.getElementById('go-pipes-val');
    const goAws = document.getElementById('go-aws-val');
    const goScore = document.getElementById('go-score-val');
    const goOverlay = document.getElementById('papalote-gameover-overlay');

    if (goPipes) goPipes.textContent = state.obstaclesAvoided;
    if (goAws) goAws.textContent = state.awsIconsCount;
    if (goScore) goScore.textContent = state.score;
    const goRoom = document.getElementById('go-room-line');
    if (goRoom) {
      const pts = roomPoints(state.score);
      goRoom.textContent = pts > 0
        ? `+${pts} ${pts === 1 ? 'punto' : 'puntos'} para el marcador de la sala (cada 20 pts = 1, máximo 10)`
        : 'Aún sin puntos de sala: junta 20 puntos en un vuelo para sumar 1';
    }
    if (goOverlay) goOverlay.style.display = 'flex';
  }

  function spawnPopupText(x, y, text, color) {
    text = String(text).replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').trim();
    state.popups.push({
      x,
      y,
      text,
      color: color || '#ffffff',
      alpha: 1.0
    });
  }

  /* ==========================================================================
     7. RENDERIZADO EN CANVAS 2D
     ========================================================================== */
  function drawScene() {
    if (!ctx || !canvas) return;
    const w = canvas.clientWidth || 740;
    const h = canvas.clientHeight || 420;

    ctx.save();

    if (state.screenShake > 0) {
      const rx = (Math.random() - 0.5) * state.screenShake;
      const ry = (Math.random() - 0.5) * state.screenShake;
      ctx.translate(rx, ry);
    }

    ctx.clearRect(0, 0, w, h);

    // 1. CIELO DINÁMICO & AURORAS NEÓN
    drawSkyLayer(w, h);
    drawAurorasLayer(w, h);

    // 2. MONTAÑAS DE VERACRUZ
    drawMountainsLayer(w, h);

    // 3. PAISAJE COLONIAL (IGLESIA, TECHOS, PALMERAS, PAPEL PICADO)
    drawTownLayer(w, h);

    // 4. ENTIDADES DEL JUEGO (OBSTÁCULOS FOLCLÓRICOS Y NUBES TÉRMICAS AWS)
    drawThermalCloudsLayer(w, h);
    drawObstaclesLayer(w, h);

    // 5. PAPALOTE, COLA Y CUERDA
    drawKiteAndString(w, h);

    // 6. PARTÍCULAS Y POPUPS
    drawParticlesAndPopups();

    ctx.restore();
  }

  function isTurboMode() {
    return (typeof App !== 'undefined' && App.getState && App.getState().turboMode) || document.body.classList.contains('turbo-mode');
  }

  function drawSkyLayer(w, h) {
    const turbo = isTurboMode();
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#0a091e');
    skyGrad.addColorStop(0.3, '#1e1b4b');
    skyGrad.addColorStop(0.55, '#701a75');
    skyGrad.addColorStop(0.8, '#c026d3');
    skyGrad.addColorStop(0.92, '#ea580c');
    skyGrad.addColorStop(1, '#f59e0b');

    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Sol radiante en el horizonte (Atardecer veracruzano)
    ctx.save();
    const sunX = w * 0.82;
    const sunY = h * 0.44;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 38, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.95)';
    if (!turbo) {
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 20;
    }
    ctx.fill();

    // Ráfagas de luz solar de atardecer en Ultra Graphics
    if (!turbo) {
      ctx.fillStyle = 'rgba(251, 146, 60, 0.16)';
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.arc(sunX, sunY, w * 0.9, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Estrellas
    state.stars.forEach(s => {
      const starX = (s.x - state.cameraX * 0.05) % (w * 2);
      if (starX >= -10 && starX <= w + 10) {
        const tw = Math.sin(performance.now() / 400 + s.phase) * 0.3 + s.alpha;
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.1, tw)})`;
        ctx.fillRect(starX, s.y, s.size, s.size);
      }
    });

    // Destellos de viento ascendente (Ultra mode)
    if (!turbo) {
      drawUpdraftWindSparkles(w, h);
    }
  }

  function drawUpdraftWindSparkles(w, h) {
    const now = performance.now() * 0.001;
    ctx.save();
    ctx.strokeStyle = 'rgba(58, 111, 159, 0.28)';
    ctx.lineWidth = 1.4;

    for (let i = 0; i < 7; i++) {
      const wx = ((i * 125 + now * 65) % (w + 100)) - 50;
      const wy = h * 0.7 - Math.sin(now + i) * 60 - (i * 45) % (h * 0.6);
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 15, wy - 20, wx + 5, wy - 40);
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? 'rgba(58, 111, 159, 0.7)' : 'rgba(245, 158, 11, 0.7)';
      ctx.beginPath();
      ctx.arc(wx + 5, wy - 40, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawAurorasLayer(w, h) {
    if (state.auroraTimer <= 0) return;
    state.auroraTimer--;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    const now = performance.now() / 600;
    const colors = ['rgba(58, 111, 159, 0.35)', 'rgba(16, 185, 129, 0.35)', 'rgba(168, 85, 247, 0.35)', 'rgba(255, 0, 127, 0.35)'];

    for (let b = 0; b < 3; b++) {
      ctx.fillStyle = colors[b % colors.length];
      ctx.beginPath();
      ctx.moveTo(0, 0);

      for (let x = 0; x <= w; x += 25) {
        const wave = Math.sin(now + x * 0.008 + b * 1.5) * 35 + Math.cos(now * 0.7 + x * 0.004) * 20;
        ctx.lineTo(x, 40 + wave + b * 25);
      }

      ctx.lineTo(w, 0);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function drawMountainsLayer(w, h) {
    ctx.save();
    ctx.fillStyle = '#2e1065';
    ctx.beginPath();
    ctx.moveTo(0, h);

    const farParallax = state.cameraX * 0.15;
    state.mountainsFar.forEach((pt) => {
      const mx = ((pt.x - farParallax) % (w * 2.5)) - 100;
      ctx.lineTo(mx, pt.y);
    });
    ctx.lineTo(w + 100, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.moveTo(0, h);
    const nearParallax = state.cameraX * 0.3;
    state.mountainsNear.forEach((pt) => {
      const mx = ((pt.x - nearParallax) % (w * 2.5)) - 100;
      ctx.lineTo(mx, pt.y);
    });
    ctx.lineTo(w + 100, h);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawTownLayer(w, h) {
    ctx.save();
    const townParallax = state.cameraX * 0.6;
    const totalWorldW = w * 3;

    state.buildings.forEach(b => {
      const bx = ((b.x - townParallax) % totalWorldW) - 80;
      if (bx > -120 && bx < w + 120) {
        if (b.type === 'church') {
          // Iglesia del pueblo
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(bx, h - b.height, b.width, b.height);

          const towerW = b.width * 0.38;
          const towerX = bx + (b.width - towerW) / 2;
          const towerH = 55;
          ctx.fillRect(towerX, h - b.height - towerH, towerW, towerH);

          // Campanario y ventana iluminada
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(towerX + towerW / 2, h - b.height - towerH + 20, 12, Math.PI, 0);
          ctx.fill();

          ctx.fillStyle = '#3A6F9F';
          ctx.beginPath();
          ctx.arc(bx + b.width / 2, h - 35, 14, Math.PI, 0);
          ctx.fill();

          // Cruz dorada
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 3.5;
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = isTurboMode() ? 0 : 8;
          ctx.beginPath();
          ctx.moveTo(towerX + towerW / 2, h - b.height - towerH - 18);
          ctx.lineTo(towerX + towerW / 2, h - b.height - towerH - 2);
          ctx.moveTo(towerX + towerW / 2 - 7, h - b.height - towerH - 12);
          ctx.lineTo(towerX + towerW / 2 + 7, h - b.height - towerH - 12);
          ctx.stroke();
          ctx.shadowBlur = 0;
        } else if (b.type === 'palm') {
          // Palmeras veracruzanas
          const px = bx + 15;
          const py = h - 18;
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + 12, py - 45, px + 6, py - b.height);
          ctx.stroke();

          ctx.fillStyle = '#10b981';
          for (let a = 0; a < 6; a++) {
            const ang = (a / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.ellipse(px + 6 + Math.cos(ang) * 20, py - b.height + Math.sin(ang) * 12, 20, 7, ang, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Casas Coloniales con Techos de Teja Redondeada
          ctx.fillStyle = b.color;
          ctx.fillRect(bx, h - b.height, b.width, b.height);

          ctx.fillStyle = b.roofColor || '#991b1b';
          ctx.beginPath();
          ctx.moveTo(bx - 5, h - b.height);
          ctx.lineTo(bx + b.width / 2, h - b.height - 16);
          ctx.lineTo(bx + b.width + 5, h - b.height);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#fef08a';
          ctx.fillRect(bx + 10, h - b.height + 12, 10, 14);
          ctx.fillRect(bx + b.width - 20, h - b.height + 12, 10, 14);
        }
      }
    });

    // Guirnaldas de Papel Picado
    state.papelPicadoStrings.forEach(str => {
      const sX1 = ((str.x1 - townParallax) % totalWorldW) - 80;
      const sX2 = sX1 + (str.x2 - str.x1);

      if (sX2 > -50 && sX1 < w + 50) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sX1, str.y1);
        const midX = (sX1 + sX2) / 2;
        const midY = (str.y1 + str.y2) / 2 + 15;
        ctx.quadraticCurveTo(midX, midY, sX2, str.y2);
        ctx.stroke();

        const numFlags = str.flags || 6;
        for (let f = 0; f < numFlags; f++) {
          const t = (f + 0.5) / numFlags;
          const fx = Math.pow(1 - t, 2) * sX1 + 2 * (1 - t) * t * midX + Math.pow(t, 2) * sX2;
          const fy = Math.pow(1 - t, 2) * str.y1 + 2 * (1 - t) * t * midY + Math.pow(t, 2) * str.y2;
          const flagColor = FOLK_COLORS[f % FOLK_COLORS.length];

          ctx.fillStyle = flagColor;
          ctx.beginPath();
          ctx.moveTo(fx - 7, fy);
          ctx.lineTo(fx + 7, fy);
          ctx.lineTo(fx + 5, fy + 15);
          ctx.lineTo(fx - 5, fy + 15);
          ctx.closePath();
          ctx.fill();
        }
      }
    });

    ctx.restore();
  }

  function drawObstaclesLayer(w, h) {
    state.obstacles.forEach(ob => {
      if (ob.type === 'witch') {
        drawWitch(ob);
      } else if (ob.type === 'rocket') {
        drawRocket(ob);
      } else if (ob.type === 'pinata') {
        drawPinata(ob);
      } else if (ob.type === 'storm') {
        drawStormCloud(ob);
      }
    });
  }

  function drawWitch(ob) {
    ctx.save();
    ctx.translate(ob.x, ob.y);

    ctx.shadowColor = '#10b981';
    ctx.shadowBlur = 0;

    // Escoba de bruja
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-28, 6);
    ctx.lineTo(24, -2);
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(18, -4);
    ctx.lineTo(34, -10);
    ctx.lineTo(36, 4);
    ctx.lineTo(20, 2);
    ctx.closePath();
    ctx.fill();

    // Vestido / Silueta
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-8, 6);
    ctx.lineTo(8, 6);
    ctx.lineTo(2, -14);
    ctx.lineTo(-4, -14);
    ctx.closePath();
    ctx.fill();

    // Sombrero puntiagudo
    ctx.fillStyle = '#581c87';
    ctx.beginPath();
    ctx.ellipse(-1, -16, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-7, -16);
    ctx.lineTo(7, -16);
    ctx.lineTo(-2, -34);
    ctx.closePath();
    ctx.fill();

    // Ojo mágico
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(-2, -12, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Ícono complementario
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🧹', 4, 2);

    ctx.restore();
  }

  function drawRocket(ob) {
    ctx.save();
    ctx.translate(ob.x, ob.y);

    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(0, 30);
    ctx.stroke();

    const grad = ctx.createLinearGradient(-10, -20, 10, 10);
    grad.addColorStop(0, '#ef4444');
    grad.addColorStop(0.5, '#f59e0b');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(-8, -14, 16, 22);

    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(-10, -14);
    ctx.lineTo(0, -28);
    ctx.lineTo(10, -14);
    ctx.closePath();
    ctx.fill();

    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💣', 0, -2);

    ctx.restore();
  }

  function drawPinata(ob) {
    ctx.save();
    ctx.translate(ob.x, ob.y);
    ctx.rotate(ob.rotation || 0);

    ctx.shadowColor = '#C1440E';
    ctx.shadowBlur = 0;

    const numPicos = 7;
    const outerR = 26;
    const innerR = 10;
    const colors = ['#C1440E', '#3A6F9F', '#f59e0b', '#10b981', '#B8541E', '#A84535', '#3b82f6'];

    for (let i = 0; i < numPicos; i++) {
      const angle = (i / numPicos) * Math.PI * 2;
      const nextAngle = ((i + 0.5) / numPicos) * Math.PI * 2;

      const p1x = Math.cos(angle) * outerR;
      const p1y = Math.sin(angle) * outerR;
      const p2x = Math.cos(nextAngle) * innerR;
      const p2y = Math.sin(nextAngle) * innerR;

      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();

      const tX = Math.cos(angle) * (outerR + 6);
      const tY = Math.sin(angle) * (outerR + 6);
      ctx.fillStyle = colors[(i + 1) % colors.length];
      ctx.beginPath();
      ctx.arc(tX, tY, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawStormCloud(ob) {
    ctx.save();
    ctx.translate(ob.x, ob.y);

    ctx.shadowColor = ob.isFlashing ? '#3A6F9F' : '#B8541E';
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-16, 0, 16, 0, Math.PI * 2);
    ctx.arc(0, -10, 20, 0, Math.PI * 2);
    ctx.arc(18, 0, 16, 0, Math.PI * 2);
    ctx.rect(-16, 0, 34, 16);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = ob.isFlashing ? '#3A6F9F' : '#B8541E';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Rayo Neón
    if (ob.isFlashing) {
      ctx.strokeStyle = '#f59e0b';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(-6, 28);
      ctx.lineTo(4, 28);
      ctx.lineTo(-4, 46);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawThermalCloudsLayer(w, h) {
    state.thermals.forEach(th => {
      ctx.save();
      ctx.translate(th.x, th.y);

      const pulse = Math.sin(performance.now() / 250 + (th.pulsation || 0)) * 0.12 + 1.0;
      ctx.scale(pulse, pulse);

      // Corrientes térmicas ascendentes
      ctx.strokeStyle = 'rgba(58, 111, 159, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 14, 15);
        ctx.lineTo(i * 14 + Math.sin(performance.now() / 200 + i) * 4, -30);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      ctx.shadowColor = '#3A6F9F';
      ctx.shadowBlur = 0;

      const cloudGrad = ctx.createLinearGradient(-25, -15, 25, 15);
      cloudGrad.addColorStop(0, 'rgba(16, 185, 129, 0.95)');
      cloudGrad.addColorStop(0.5, 'rgba(58, 111, 159, 0.95)');
      cloudGrad.addColorStop(1, 'rgba(245, 158, 11, 0.95)');

      ctx.fillStyle = cloudGrad;
      ctx.beginPath();
      ctx.arc(-14, 0, 15, 0, Math.PI * 2);
      ctx.arc(0, -8, 18, 0, Math.PI * 2);
      ctx.arc(14, 0, 15, 0, Math.PI * 2);
      ctx.rect(-14, 0, 28, 15);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = 'bold 13px Nunito, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 0;
      ctx.fillText(`${th.awsInfo ? th.awsInfo.name : 'AWS'}`, 0, 2);

      ctx.restore();
    });
  }

  function drawKiteAndString(w, h) {
    const kx = state.kite.x;
    const ky = state.kite.y;
    const avatarX = 65;
    const avatarY = h - 22;

    // 1. Avatar en Tierra
    ctx.save();
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(window.App && App.getCurrentPlayer ? App.getCurrentPlayer().avatar : '🤠', avatarX, avatarY);
    ctx.restore();

    // 2. Cuerda (Curva Catenaria)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(avatarX, avatarY - 8);
    const midX = (avatarX + kx) / 2;
    const sag = (100 - state.kite.tension) * 0.8;
    const midY = (avatarY + ky) / 2 + sag;
    ctx.quadraticCurveTo(midX, midY, kx, ky + 20);

    ctx.strokeStyle = state.kite.tension > 80 ? '#C1440E' : '#3A6F9F';
    ctx.lineWidth = 2.0;
    ctx.shadowColor = '#3A6F9F';
    ctx.shadowBlur = 0;
    ctx.stroke();
    ctx.restore();

    // 3. Cola Cinemática de Listones de Colores (Fluid Multi-Ribbon Physics)
    ctx.save();
    const turbo = isTurboMode();
    const ribbonOffsets = [-6, 0, 6];
    const ribbonColors = [
      ['#C1440E', '#A84535', '#f43f5e'],
      ['#3A6F9F', '#3b82f6', '#6366f1'],
      ['#f59e0b', '#10b981', '#B8541E']
    ];

    const numRibbons = turbo ? 1 : 3;

    for (let rIdx = 0; rIdx < numRibbons; rIdx++) {
      const offsetX = ribbonOffsets[rIdx];
      let leadX = kx + offsetX;
      let leadY = ky + 20;

      ctx.beginPath();
      ctx.moveTo(leadX, leadY);

      state.tailSegments.forEach((seg, i) => {
        const wave = Math.sin(performance.now() / 140 + i * 0.5 + rIdx * 1.3) * (turbo ? 3 : 8);
        const segX = seg.x + offsetX + wave * 0.4;
        const segY = seg.y + i * 0.5;

        ctx.lineTo(segX, segY);

        if (!turbo && i % 3 === 0) {
          ctx.save();
          ctx.fillStyle = ribbonColors[rIdx][(i / 3) % 3];
          ctx.beginPath();
          ctx.arc(segX, segY, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });

      ctx.strokeStyle = ribbonColors[rIdx][0];
      ctx.lineWidth = turbo ? 2.0 : 2.5 - rIdx * 0.4;
      if (!turbo) {
        ctx.shadowColor = ribbonColors[rIdx][0];
        ctx.shadowBlur = 6;
      }
      ctx.stroke();
    }
    ctx.restore();

    // 4. Papalote Neón con Aura de Cristal Neón Giratoria en Invulnerabilidad
    if (state.invincibleTimer > 0) {
      ctx.save();
      ctx.translate(kx, ky);

      const auraTime = performance.now() / 150;

      // Resplandor exterior neón
      ctx.shadowColor = '#3A6F9F';
      ctx.shadowBlur = 0;

      // Hexágono de Cristal Neón Giratorio
      ctx.rotate(auraTime);
      ctx.strokeStyle = '#3A6F9F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let c = 0; c < 6; c++) {
        const ang = (c / 6) * Math.PI * 2;
        const r = (c % 2 === 0) ? 46 : 34;
        const cx = Math.cos(ang) * r;
        const cy = Math.sin(ang) * r;
        if (c === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.closePath();
      ctx.stroke();

      // Rombo Neón Interior Giratorio en Sentido Contrario
      ctx.rotate(-auraTime * 2.2);
      ctx.strokeStyle = '#C1440E';
      ctx.shadowColor = '#C1440E';
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let c = 0; c < 4; c++) {
        const ang = (c / 4) * Math.PI * 2;
        const r = 28;
        const cx = Math.cos(ang) * r;
        const cy = Math.sin(ang) * r;
        if (c === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.closePath();
      ctx.stroke();

      // Destellos alrededor del cristal
      for (let p = 0; p < 4; p++) {
        const pAng = auraTime * 2 + (p * Math.PI / 2);
        const pr = 40;
        const px = Math.cos(pAng) * pr;
        const py = Math.sin(pAng) * pr;
        ctx.fillStyle = (p % 2 === 0) ? '#f59e0b' : '#10b981';
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(state.kite.angle);

    const kw = state.kite.width / 2;
    const kh = state.kite.height / 2;

    ctx.shadowColor = state.invincibleTimer > 0 ? '#3A6F9F' : '#C1440E';
    ctx.shadowBlur = 0;

    ctx.beginPath();
    ctx.moveTo(0, -kh);
    ctx.lineTo(kw, 0);
    ctx.lineTo(0, kh * 0.8);
    ctx.lineTo(-kw, 0);
    ctx.closePath();

    const kiteGrad = ctx.createLinearGradient(-kw, -kh, kw, kh);
    kiteGrad.addColorStop(0, '#C1440E');
    kiteGrad.addColorStop(0.5, '#B8541E');
    kiteGrad.addColorStop(1, '#3A6F9F');
    ctx.fillStyle = kiteGrad;
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Estructura de Bambú
    ctx.beginPath();
    ctx.moveTo(0, -kh); ctx.lineTo(0, kh * 0.8);
    ctx.moveTo(-kw, 0); ctx.lineTo(kw, 0);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Centro brillante
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();

    ctx.restore();
  }

  function drawParticlesAndPopups() {
    state.particles.forEach(p => {
      ctx.save();
      ctx.fillStyle = p.color || '#C1440E';
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillRect(p.x, p.y, p.len, p.len);
      ctx.restore();
    });

    state.popups.forEach(pop => {
      ctx.save();
      ctx.fillStyle = pop.color;
      ctx.globalAlpha = Math.max(0, pop.alpha);
      ctx.font = 'bold 13px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = pop.color;
      ctx.shadowBlur = 0;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    });
  }

  function stop() {
    state.isFlying = false;
    if (animId) cancelAnimationFrame(animId);
    window.removeEventListener('resize', resizeCanvas);
  }

  window.PapaloteGame = {
    init,
    flap,
    restartGame,
    stop
  };

  return window.PapaloteGame;
})();
