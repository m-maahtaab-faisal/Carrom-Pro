(() => {
  // Firebase Realtime Database Endpoint
  const FIREBASE_DB_URL = 'https://carrom-pro-1a302-default-rtdb.firebaseio.com';

  const BOARD_SIZE = 760;
  const FRAME_WIDTH = 56;
  const PLAY_MIN = FRAME_WIDTH;
  const PLAY_MAX = BOARD_SIZE - FRAME_WIDTH;
  const CENTER = BOARD_SIZE / 2;

  const POCKET_RADIUS = 33;
  const POCKET_OFFSET = FRAME_WIDTH + 22;
  const POCKETS = [
    { x: POCKET_OFFSET, y: POCKET_OFFSET },
    { x: BOARD_SIZE - POCKET_OFFSET, y: POCKET_OFFSET },
    { x: POCKET_OFFSET, y: BOARD_SIZE - POCKET_OFFSET },
    { x: BOARD_SIZE - POCKET_OFFSET, y: BOARD_SIZE - POCKET_OFFSET }
  ];

  const COIN_RADIUS = 17.5;
  const STRIKER_RADIUS = 24.5;
  const BASELINE_Y_BOTTOM = BOARD_SIZE - 142;
  const BASELINE_Y_TOP = 142;
  const BASELINE_X_MIN = 175;
  const BASELINE_X_MAX = BOARD_SIZE - 175;
  const MAX_PULL = 145;
  const MAX_SPEED = 36;

  const STRIKERS = [
    { id: 'ivory', name: 'Classic Ivory', cost: 0, color: '#fef9c3', rim: '#ca8a04', trail: 'rgba(253, 224, 71, 0.45)' },
    { id: 'neon', name: 'Cyber Pulse', cost: 250, color: '#06b6d4', rim: '#cffafe', trail: 'rgba(34, 211, 238, 0.55)' },
    { id: 'inferno', name: 'Inferno Core', cost: 500, color: '#ef4444', rim: '#fde047', trail: 'rgba(249, 115, 22, 0.6)' },
    { id: 'royal', name: 'Royal Maharaja', cost: 900, color: '#a855f7', rim: '#f5b942', trail: 'rgba(245, 185, 66, 0.65)' }
  ];

  // ==========================================
  // 0. IN-GAME MODAL & TOAST SYSTEM (NO BROWSER ALERTS)
  // ==========================================
  let floatingToastTimer = null;

  function showGameAlert(title, message, icon = '⚠️') {
    window.sfx.playFoul();
    document.getElementById('in-game-modal-icon').textContent = icon;
    document.getElementById('in-game-modal-title').textContent = title;
    document.getElementById('in-game-modal-msg').textContent = message;
    document.getElementById('in-game-modal').classList.remove('hidden');
  }

  function showFloatingToast(message) {
    const el = document.getElementById('floating-game-toast');
    el.textContent = message;
    el.classList.remove('hidden');
    if (floatingToastTimer) clearTimeout(floatingToastTimer);
    floatingToastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  document.getElementById('btn-close-in-game-modal').onclick = () => {
    document.getElementById('in-game-modal').classList.add('hidden');
  };

  // ==========================================
  // 1. STRONG PBKDF2 AUTH & CLOUD DATABASE
  // ==========================================
  let profile = {
    isGuest: true,
    email: '',
    displayName: 'Guest',
    salt: '',
    passwordHash: '',
    coins: 500,
    xp: 0,
    wins: 0,
    matches: 0,
    unlocked: ['ivory'],
    equipped: 'ivory'
  };

  function getPlayerKey(name) {
    return (name || 'player')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_')
      .slice(0, 20) || 'player';
  }

  function generateSaltHex() {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async function derivePasswordHash(password, saltHex) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: enc.encode('carrom_pro_v2_' + saltHex),
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      256
    );
    return Array.from(new Uint8Array(derivedBits))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  function evaluatePasswordStrength(pw) {
    let score = 0;
    const checks = {
      length: pw.length >= 8,
      upper: /[A-Z]/.test(pw),
      lower: /[a-z]/.test(pw),
      number: /[0-9]/.test(pw),
      symbol: /[^A-Za-z0-9]/.test(pw)
    };
    if (checks.length) score++;
    if (checks.upper) score++;
    if (checks.lower) score++;
    if (checks.number) score++;
    if (checks.symbol) score++;
    const valid = checks.length && checks.upper && checks.lower && checks.number && checks.symbol;
    return { score, valid, checks };
  }

  function setDbStatus(text, isOnline) {
    const pill = document.getElementById('db-sync-pill');
    if (!pill) return;
    pill.textContent = text;
    pill.classList.toggle('offline', !isOnline);
  }

  function updateAccountUI() {
    const level = Math.floor(profile.xp / 300) + 1;
    document.getElementById('ui-level').textContent = level;
    document.getElementById('ui-coins').textContent = profile.coins;
    document.getElementById('ui-player-tag').textContent = profile.displayName;
    document.getElementById('ui-account-type').textContent = profile.isGuest
      ? 'Guest Mode (Local Only)'
      : `${profile.email} • Cloud Synced`;
  }

  async function saveProfile() {
    updateAccountUI();

    if (profile.isGuest) {
      localStorage.setItem('carrom_pro_guest', JSON.stringify(profile));
      setDbStatus('👤 GUEST MODE', false);
      return;
    }

    localStorage.setItem('carrom_pro_session', JSON.stringify({
      username: profile.displayName,
      passwordHash: profile.passwordHash
    }));

    const key = getPlayerKey(profile.displayName);
    setDbStatus('⏳ SAVING...', true);
    try {
      const res = await fetch(`${FIREBASE_DB_URL}/players/${key}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: profile.displayName,
          email: profile.email,
          salt: profile.salt,
          passwordHash: profile.passwordHash,
          coins: profile.coins,
          xp: profile.xp,
          wins: profile.wins || 0,
          matches: profile.matches || 0,
          unlocked: profile.unlocked,
          equipped: profile.equipped,
          updatedAt: Date.now()
        })
      });
      if (!res.ok) throw new Error('Firebase write error');
      setDbStatus('☁️ CLOUD SYNCED', true);
      fetchLeaderboard();
    } catch (_) {
      setDbStatus('⚠️ OFFLINE CACHE', false);
    }
  }

  async function fetchLeaderboard() {
    const list = document.getElementById('leaderboard-list');
    if (!list) return;

    try {
      const res = await fetch(`${FIREBASE_DB_URL}/players.json`);
      if (!res.ok) throw new Error('Leaderboard fetch error');
      const all = await res.json();
      if (!all) {
        list.innerHTML = '<div class="lb-empty">No cloud players yet. Be the first!</div>';
        return;
      }

      const sorted = Object.values(all)
        .filter(p => p && p.displayName)
        .sort((a, b) => (b.xp || 0) - (a.xp || 0))
        .slice(0, 10);

      const myKey = profile.isGuest ? '' : getPlayerKey(profile.displayName);
      list.innerHTML = sorted.map((p, idx) => {
        const lvl = Math.floor((p.xp || 0) / 300) + 1;
        const isMe = !profile.isGuest && getPlayerKey(p.displayName) === myKey;
        return `
          <div class="lb-row ${isMe ? 'me' : ''}">
            <span><span class="lb-rank">#${idx + 1}</span>${p.displayName}</span>
            <span class="lb-stats">LVL ${lvl} • ${p.wins || 0}W • 🪙 ${p.coins || 0}</span>
          </div>
        `;
      }).join('');
    } catch (_) {
      list.innerHTML = '<div class="lb-empty">Unable to load cloud leaderboard</div>';
    }
  }

  function enterLobby() {
    updateAccountUI();
    renderArmory();
    fetchLeaderboard();
    showScreen('menu');
  }

  // Auth Form Interactions
  let currentAuthTab = 'signin';
  const authErrorBox = document.getElementById('auth-error');
  const passInput = document.getElementById('auth-password');

  function showAuthError(msg) {
    authErrorBox.textContent = msg;
    authErrorBox.classList.remove('hidden');
  }

  function clearAuthError() {
    authErrorBox.classList.add('hidden');
  }

  document.getElementById('btn-toggle-pass').onclick = () => {
    const isHidden = passInput.type === 'password';
    passInput.type = isHidden ? 'text' : 'password';
    document.getElementById('btn-toggle-pass').textContent = isHidden ? '🙈' : '👁️';
  };

  passInput.addEventListener('input', () => {
    if (currentAuthTab !== 'register') return;
    const { score, valid } = evaluatePasswordStrength(passInput.value);
    const fill = document.getElementById('pass-meter-fill');
    const txt = document.getElementById('pass-strength-text');
    const pct = (score / 5) * 100;
    fill.style.width = `${pct}%`;

    if (score <= 2) {
      fill.style.background = '#f43f5e';
      txt.textContent = 'Weak — Need 8+ chars, Uppercase, Lowercase, Number & Symbol';
    } else if (!valid) {
      fill.style.background = '#f5b942';
      txt.textContent = 'Medium — Include Uppercase, Lowercase, Number & Symbol';
    } else {
      fill.style.background = '#10b981';
      txt.textContent = 'Strong Password ✓';
    }
  });

  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentAuthTab = tab.dataset.authTab;
      clearAuthError();

      const isRegister = currentAuthTab === 'register';
      document.getElementById('group-login-id').classList.toggle('hidden', isRegister);
      document.getElementById('group-reg-fields').classList.toggle('hidden', !isRegister);
      document.getElementById('group-confirm-pass').classList.toggle('hidden', !isRegister);
      document.getElementById('pass-meter-wrap').classList.toggle('hidden', !isRegister);

      document.getElementById('btn-auth-submit').textContent = isRegister
        ? 'CREATE SECURE ACCOUNT'
        : 'SIGN IN TO ARENA';
    };
  });

  document.getElementById('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAuthError();
    window.sfx.init();

    const submitBtn = document.getElementById('btn-auth-submit');
    const prevLabel = submitBtn.textContent;
    const rawPass = passInput.value;

    if (currentAuthTab === 'register') {
      const email = document.getElementById('auth-email').value.trim().toLowerCase();
      const rawUser = document.getElementById('auth-username').value.trim();
      const confirmPass = document.getElementById('auth-confirm').value;

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return showAuthError('Enter a valid email address.');
      }
      if (!/^[a-zA-Z0-9_-]{3,16}$/.test(rawUser)) {
        return showAuthError('Player Tag must be 3–16 characters (letters, numbers, _ or -).');
      }
      const strength = evaluatePasswordStrength(rawPass);
      if (!strength.valid) {
        return showAuthError('Password must be 8+ chars with uppercase, lowercase, number, and symbol.');
      }
      if (rawPass !== confirmPass) {
        return showAuthError('Passwords do not match.');
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'CREATING ACCOUNT...';

      try {
        const key = getPlayerKey(rawUser);
        const allRes = await fetch(`${FIREBASE_DB_URL}/players.json`);
        if (!allRes.ok) throw new Error('Database unreachable. Check Firebase Rules.');
        const allPlayers = (await allRes.json()) || {};

        if (allPlayers[key] && allPlayers[key].passwordHash) {
          return showAuthError('That Player Tag is already registered. Choose another tag or Sign In.');
        }
        const emailExists = Object.values(allPlayers).some(
          p => p && p.email && p.email.toLowerCase() === email
        );
        if (emailExists) {
          return showAuthError('An account with this Email already exists. Switch to SIGN IN.');
        }

        const salt = generateSaltHex();
        const passHash = await derivePasswordHash(rawPass, salt);

        profile = {
          isGuest: false,
          email,
          displayName: rawUser,
          salt,
          passwordHash: passHash,
          coins: 500,
          xp: 0,
          wins: 0,
          matches: 0,
          unlocked: ['ivory'],
          equipped: 'ivory'
        };

        await saveProfile();
        enterLobby();
      } catch (err) {
        showAuthError(err.message || 'Registration failed. Check internet connection.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = prevLabel;
      }
    } else {
      const loginId = document.getElementById('auth-login-id').value.trim();
      if (!loginId) {
        return showAuthError('Enter your Email or Player Tag.');
      }
      if (!rawPass) {
        return showAuthError('Enter your password.');
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'AUTHENTICATING...';

      try {
        let account = null;

        if (loginId.includes('@')) {
          const allRes = await fetch(`${FIREBASE_DB_URL}/players.json`);
          if (!allRes.ok) throw new Error('Database unreachable.');
          const allPlayers = (await allRes.json()) || {};
          account = Object.values(allPlayers).find(
            p => p && p.email && p.email.toLowerCase() === loginId.toLowerCase()
          );
        } else {
          const key = getPlayerKey(loginId);
          const res = await fetch(`${FIREBASE_DB_URL}/players/${key}.json`);
          if (!res.ok) throw new Error('Database unreachable.');
          account = await res.json();
        }

        if (!account || !account.passwordHash || !account.salt) {
          return showAuthError('Account not found. Check your Email/Player Tag or Create an Account.');
        }

        const computedHash = await derivePasswordHash(rawPass, account.salt);
        if (computedHash !== account.passwordHash) {
          return showAuthError('Invalid password. Please try again.');
        }

        profile = {
          isGuest: false,
          email: account.email || '',
          displayName: account.displayName,
          salt: account.salt,
          passwordHash: account.passwordHash,
          coins: typeof account.coins === 'number' ? account.coins : 500,
          xp: account.xp || 0,
          wins: account.wins || 0,
          matches: account.matches || 0,
          unlocked: Array.isArray(account.unlocked) ? account.unlocked : ['ivory'],
          equipped: account.equipped || 'ivory'
        };

        localStorage.setItem('carrom_pro_session', JSON.stringify({
          username: profile.displayName,
          passwordHash: profile.passwordHash
        }));
        setDbStatus('☁️ CLOUD LOADED', true);
        enterLobby();
      } catch (err) {
        showAuthError(err.message || 'Sign in failed. Check internet connection.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = prevLabel;
      }
    }
  });

  document.getElementById('btn-guest-mode').onclick = () => {
    window.sfx.init();
    const savedGuest = JSON.parse(localStorage.getItem('carrom_pro_guest') || 'null');
    if (savedGuest && typeof savedGuest.coins === 'number') {
      profile = { ...savedGuest, isGuest: true };
    } else {
      const guestNum = Math.floor(100 + Math.random() * 899);
      profile = {
        isGuest: true,
        email: '',
        displayName: `Guest_${guestNum}`,
        salt: '',
        passwordHash: '',
        coins: 500,
        xp: 0,
        wins: 0,
        matches: 0,
        unlocked: ['ivory'],
        equipped: 'ivory'
      };
      localStorage.setItem('carrom_pro_guest', JSON.stringify(profile));
    }
    setDbStatus('👤 GUEST MODE', false);
    enterLobby();
  };

  document.getElementById('btn-logout').onclick = () => {
    localStorage.removeItem('carrom_pro_session');
    cleanupRoom();
    clearAuthError();
    passInput.value = '';
    showScreen('auth');
  };

  async function tryRestoreSavedSession() {
    const saved = JSON.parse(localStorage.getItem('carrom_pro_session') || 'null');
    if (!saved || !saved.username || !saved.passwordHash) return false;

    try {
      const key = getPlayerKey(saved.username);
      const res = await fetch(`${FIREBASE_DB_URL}/players/${key}.json`);
      if (!res.ok) return false;
      const data = await res.json();
      if (data && data.passwordHash === saved.passwordHash) {
        profile = {
          isGuest: false,
          email: data.email || '',
          displayName: data.displayName || saved.username,
          salt: data.salt || '',
          passwordHash: data.passwordHash,
          coins: typeof data.coins === 'number' ? data.coins : 500,
          xp: data.xp || 0,
          wins: data.wins || 0,
          matches: data.matches || 0,
          unlocked: Array.isArray(data.unlocked) ? data.unlocked : ['ivory'],
          equipped: data.equipped || 'ivory'
        };
        setDbStatus('☁️ CLOUD SYNCED', true);
        return true;
      }
    } catch (_) {}
    return false;
  }

  // ==========================================
  // 2. FIREBASE REALTIME ROOM MULTIPLAYER ENGINE
  // ==========================================
  let activeRoomCode = null;
  let roomPollTimer = null;
  let lastProcessedEventId = 0;

  function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  function cleanupRoom() {
    if (roomPollTimer) {
      clearInterval(roomPollTimer);
      roomPollTimer = null;
    }
    if (activeRoomCode) {
      const codeToRemove = activeRoomCode;
      activeRoomCode = null;
      fetch(`${FIREBASE_DB_URL}/rooms/${codeToRemove}.json`, { method: 'DELETE' }).catch(() => {});
    }
    lastProcessedEventId = 0;
  }

  async function sendNet(payload) {
    if (!activeRoomCode) return;
    const eventId = Date.now() + Math.floor(Math.random() * 1000);
    const packet = { ...payload, senderRole: state.myRole, eventId };
    try {
      await fetch(`${FIREBASE_DB_URL}/rooms/${activeRoomCode}/lastEvent.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(packet)
      });
    } catch (_) {}
  }

  function startRoomPolling(code, isHost, rulesetForHost) {
    if (roomPollTimer) clearInterval(roomPollTimer);
    activeRoomCode = code;
    lastProcessedEventId = 0;

    roomPollTimer = setInterval(async () => {
      if (!activeRoomCode) return;
      try {
        const res = await fetch(`${FIREBASE_DB_URL}/rooms/${activeRoomCode}.json`);
        if (!res.ok) return;
        const room = await res.json();

        if (!room) {
          if (screens.game.classList.contains('active')) {
            cleanupRoom();
            showScreen('menu');
            showGameAlert('OPPONENT LEFT', 'Your opponent disconnected from the room.', '🚪');
          }
          return;
        }

        if (isHost && room.status === 'ready' && !screens.game.classList.contains('active')) {
          await fetch(`${FIREBASE_DB_URL}/rooms/${activeRoomCode}/status.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify('playing')
          });
          startMatch({
            mode: 'online',
            ruleset: room.ruleset || rulesetForHost,
            myRole: 1,
            p1Name: room.p1Name,
            p2Name: room.p2Name,
            p1Striker: room.p1Striker,
            p2Striker: room.p2Striker
          });
          return;
        }

        const ev = room.lastEvent;
        if (ev && ev.eventId && ev.eventId !== lastProcessedEventId && ev.senderRole !== state.myRole) {
          lastProcessedEventId = ev.eventId;

          if (ev.type === 'aim_update') {
            if (state.striker) state.striker.x = ev.x;
            state.remoteAim = ev.drag;
          } else if (ev.type === 'take_shot') {
            launchStriker(ev.x, ev.y, ev.vx, ev.vy);
          } else if (ev.type === 'sync_state') {
            state.turn = ev.turn;
            state.queenState = ev.queenState;
            ev.coins.forEach(sc => {
              const local = state.coins.find(c => c.id === sc.id);
              if (local) {
                local.x = sc.x;
                local.y = sc.y;
                local.pocketed = sc.pocketed;
                local.vx = 0;
                local.vy = 0;
              }
            });
            resetStrikerForTurn();
            updateHUD();
          } else if (ev.type === 'emote') {
            showEmoteBubble(ev.emote);
          } else if (ev.type === 'rematch') {
            startMatch({
              mode: 'online',
              ruleset: state.ruleset,
              myRole: state.myRole,
              p1Name: state.p1Name,
              p2Name: state.p2Name,
              p1Striker: state.p1Striker,
              p2Striker: state.p2Striker
            });
          }
        }
      } catch (_) {}
    }, 350);
  }

  // ==========================================
  // 3. CANVAS & RESPONSIVE SIZING
  // ==========================================
  const canvas = document.getElementById('carrom-canvas');
  const boardStage = document.getElementById('board-stage');
  const ctx = canvas.getContext('2d');

  function fitCanvasToStage() {
    if (!boardStage) return;
    const rect = boardStage.getBoundingClientRect();
    const size = Math.max(240, Math.floor(Math.min(rect.width, rect.height) - 4));
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
  }

  window.addEventListener('resize', fitCanvasToStage);
  window.addEventListener('orientationchange', () => setTimeout(fitCanvasToStage, 120));
  if (typeof ResizeObserver !== 'undefined' && boardStage) {
    new ResizeObserver(fitCanvasToStage).observe(boardStage);
  }

  let state = {
    mode: 'bot',
    ruleset: 'classic',
    difficulty: 'pro',
    myRole: 1,
    turn: 1,
    phase: 'aim',
    p1Name: 'Player 1',
    p2Name: 'Pro Bot',
    p1Striker: 'ivory',
    p2Striker: 'neon',
    coins: [],
    striker: null,
    queenState: 'board',
    streak: 1,
    blitzTime: 60,
    blitzTimerId: null,
    interactionMode: null,
    dragCurrent: null,
    remoteAim: null,
    particles: [],
    floatingTexts: [],
    shakeTime: 0,
    hitStopFrames: 0,
    shotPocketedOwn: false,
    shotPocketedQueen: false,
    shotFoul: false
  };

  const screens = {
    loader: document.getElementById('loader-screen'),
    auth: document.getElementById('auth-screen'),
    menu: document.getElementById('menu-screen'),
    game: document.getElementById('game-screen')
  };

  function showScreen(name) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[name].classList.add('active');
    if (name === 'game') {
      requestAnimationFrame(fitCanvasToStage);
    }
  }

  function showToast(msg) {
    document.getElementById('toast-banner').textContent = msg;
  }

  function showEmoteBubble(emote) {
    const bubble = document.getElementById('emote-bubble');
    bubble.textContent = emote;
    bubble.classList.remove('hidden');
    setTimeout(() => bubble.classList.add('hidden'), 1700);
  }

  function runLoader() {
    const bar = document.getElementById('loader-bar');
    const status = document.getElementById('loader-status');
    const steps = [
      { pct: 35, text: 'POLISHING ROSEWOOD FRAME...' },
      { pct: 70, text: 'VERIFYING CLOUD SESSION...' },
      { pct: 100, text: 'ARENA READY!' }
    ];
    let pct = 0;
    const sessionPromise = tryRestoreSavedSession();

    const interval = setInterval(() => {
      pct += 4;
      bar.style.width = `${Math.min(100, pct)}%`;
      const step = steps.find(s => pct <= s.pct);
      if (step) status.textContent = step.text;
      if (pct >= 100) {
        clearInterval(interval);
        sessionPromise.then((restored) => {
          setTimeout(() => {
            if (restored) {
              enterLobby();
            } else {
              showScreen('auth');
            }
          }, 220);
        });
      }
    }, 85);
  }

  function renderArmory() {
    const grid = document.getElementById('striker-grid');
    grid.innerHTML = '';
    STRIKERS.forEach(s => {
      const unlocked = profile.unlocked.includes(s.id);
      const equipped = profile.equipped === s.id;
      const card = document.createElement('div');
      card.className = `striker-card ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div class="striker-preview" style="background:${s.color}; border-color:${s.rim}; box-shadow:0 0 14px ${s.trail}"></div>
        <strong>${s.name}</strong>
        <span>${equipped ? 'EQUIPPED' : unlocked ? 'SELECT' : `🪙 ${s.cost}`}</span>
      `;
      card.onclick = () => {
        window.sfx.init();
        if (unlocked) {
          profile.equipped = s.id;
          saveProfile();
          renderArmory();
          showFloatingToast(`Equipped ${s.name}`);
        } else if (profile.coins >= s.cost) {
          profile.coins -= s.cost;
          profile.unlocked.push(s.id);
          profile.equipped = s.id;
          saveProfile();
          renderArmory();
          window.sfx.playPocket(true);
          showFloatingToast(`Unlocked & Equipped ${s.name}!`);
        } else {
          const needed = s.cost - profile.coins;
          showGameAlert(
            'INSUFFICIENT COINS',
            `You need ${needed} more coins to unlock ${s.name}. Win matches in the arena to earn more!`,
            '🪙'
          );
        }
      };
      grid.appendChild(card);
    });
  }

  // ==========================================
  // 4. CARROM PHYSICS & RULES ENGINE
  // ==========================================
  function rackCoins() {
    const list = [];
    list.push({ id: 0, type: 'queen', x: CENTER, y: CENTER, vx: 0, vy: 0, r: COIN_RADIUS, mass: 1, pocketed: false });

    const ring1Dist = COIN_RADIUS * 2.04;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const type = i % 2 === 0 ? 'white' : 'black';
      list.push({
        id: list.length,
        type,
        x: CENTER + Math.cos(a) * ring1Dist,
        y: CENTER + Math.sin(a) * ring1Dist,
        vx: 0, vy: 0, r: COIN_RADIUS, mass: 1, pocketed: false
      });
    }

    const ring2Dist = COIN_RADIUS * 4.08;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const type = i % 3 === 0 ? 'white' : (i % 2 === 0 ? 'white' : 'black');
      list.push({
        id: list.length,
        type,
        x: CENTER + Math.cos(a) * ring2Dist,
        y: CENTER + Math.sin(a) * ring2Dist,
        vx: 0, vy: 0, r: COIN_RADIUS, mass: 1, pocketed: false
      });
    }

    let whites = list.filter(c => c.type === 'white');
    let blacks = list.filter(c => c.type === 'black');
    while (whites.length > 9) { whites.pop().type = 'black'; }
    while (blacks.length > 9) { blacks.pop().type = 'white'; }

    return list;
  }

  function syncSliderToStriker() {
    if (!state.striker) return;
    let pct = (state.striker.x - BASELINE_X_MIN) / (BASELINE_X_MAX - BASELINE_X_MIN);
    if (isBoardFlipped()) pct = 1 - pct;
    document.getElementById('striker-slider').value = Math.round(Math.max(0, Math.min(100, pct * 100)));
  }

  function resetStrikerForTurn() {
    const y = state.turn === 1 ? BASELINE_Y_BOTTOM : BASELINE_Y_TOP;
    const strikerSkin = state.turn === 1 ? state.p1Striker : state.p2Striker;
    state.striker = {
      x: CENTER,
      y,
      vx: 0,
      vy: 0,
      r: STRIKER_RADIUS,
      mass: 2.35,
      pocketed: false,
      skin: STRIKERS.find(s => s.id === strikerSkin) || STRIKERS[0]
    };
    resolveStrikerOverlap();
    syncSliderToStriker();
  }

  function resolveStrikerOverlap() {
    if (!state.striker) return;
    const isBlocked = (x, y) =>
      state.coins.some(c => !c.pocketed && Math.hypot(c.x - x, c.y - y) < c.r + state.striker.r + 3);

    if (!isBlocked(state.striker.x, state.striker.y)) return;
    for (let offset = 6; offset <= 210; offset += 6) {
      for (const dir of [1, -1]) {
        const testX = state.striker.x + offset * dir;
        if (testX >= BASELINE_X_MIN && testX <= BASELINE_X_MAX && !isBlocked(testX, state.striker.y)) {
          state.striker.x = testX;
          return;
        }
      }
    }
  }

  function startMatch({ mode, ruleset, difficulty, myRole, p1Name, p2Name, p1Striker, p2Striker }) {
    window.sfx.init();
    if (state.blitzTimerId) clearInterval(state.blitzTimerId);

    state.mode = mode;
    state.ruleset = ruleset || 'classic';
    state.difficulty = difficulty || 'pro';
    state.myRole = myRole || 1;
    state.turn = 1;
    state.phase = 'aim';
    state.p1Name = p1Name || profile.displayName;
    state.p2Name = p2Name || (mode === 'bot' ? `Bot (${state.difficulty})` : 'Player 2');
    state.p1Striker = p1Striker || profile.equipped;
    state.p2Striker = p2Striker || 'neon';
    state.coins = rackCoins();
    state.queenState = 'board';
    state.streak = 1;
    state.blitzTime = 60;
    state.particles = [];
    state.floatingTexts = [];
    state.remoteAim = null;
    state.interactionMode = null;

    document.getElementById('gameover-modal').classList.add('hidden');
    document.getElementById('hud-p1-name').textContent = state.p1Name;
    document.getElementById('hud-p2-name').textContent = state.p2Name;

    const timerPill = document.getElementById('timer-pill');
    if (state.ruleset === 'blitz') {
      timerPill.classList.remove('hidden');
      timerPill.textContent = '01:00';
      state.blitzTimerId = setInterval(() => {
        if (state.phase === 'gameover') return;
        state.blitzTime--;
        const sec = String(Math.max(0, state.blitzTime)).padStart(2, '0');
        timerPill.textContent = `00:${sec}`;
        if (state.blitzTime <= 0) {
          clearInterval(state.blitzTimerId);
          concludeByBlitzTimer();
        }
      }, 1000);
    } else {
      timerPill.classList.add('hidden');
    }

    resetStrikerForTurn();
    updateHUD();
    showScreen('game');
    showToast(`${state.p1Name.toUpperCase()}'S BREAK!`);
  }

  function isBoardFlipped() {
    if (state.mode === 'online') return state.myRole === 2;
    if (state.mode === 'local') return state.turn === 2;
    return false;
  }

  function isMyInputAllowed() {
    if (state.phase !== 'aim') return false;
    if (state.mode === 'bot') return state.turn === 1;
    if (state.mode === 'online') return state.turn === state.myRole;
    return true;
  }

  function getBoardCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    let x = ((clientX - rect.left) / rect.width) * BOARD_SIZE;
    let y = ((clientY - rect.top) / rect.height) * BOARD_SIZE;
    if (isBoardFlipped()) {
      x = BOARD_SIZE - x;
      y = BOARD_SIZE - y;
    }
    return { x, y };
  }

  document.getElementById('striker-slider').addEventListener('input', (e) => {
    if (!isMyInputAllowed() || !state.striker) return;
    let pct = Number(e.target.value) / 100;
    if (isBoardFlipped()) pct = 1 - pct;
    state.striker.x = BASELINE_X_MIN + pct * (BASELINE_X_MAX - BASELINE_X_MIN);
    resolveStrikerOverlap();
    if (state.mode === 'online') {
      sendNet({ type: 'aim_update', x: state.striker.x, drag: null });
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (!isMyInputAllowed() || !state.striker) return;
    e.preventDefault();
    window.sfx.init();
    const pt = getBoardCoords(e.clientX, e.clientY);
    const distToStriker = Math.hypot(pt.x - state.striker.x, pt.y - state.striker.y);

    if (distToStriker <= state.striker.r + 58) {
      state.interactionMode = 'aim';
      state.dragCurrent = pt;
      canvas.setPointerCapture(e.pointerId);
    } else if (
      Math.abs(pt.y - state.striker.y) <= 46 &&
      pt.x >= BASELINE_X_MIN - 30 &&
      pt.x <= BASELINE_X_MAX + 30
    ) {
      state.interactionMode = 'slide';
      state.striker.x = Math.max(BASELINE_X_MIN, Math.min(BASELINE_X_MAX, pt.x));
      resolveStrikerOverlap();
      syncSliderToStriker();
      canvas.setPointerCapture(e.pointerId);
      if (state.mode === 'online') {
        sendNet({ type: 'aim_update', x: state.striker.x, drag: null });
      }
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!state.interactionMode || !state.striker) return;
    e.preventDefault();
    const pt = getBoardCoords(e.clientX, e.clientY);

    if (state.interactionMode === 'slide') {
      state.striker.x = Math.max(BASELINE_X_MIN, Math.min(BASELINE_X_MAX, pt.x));
      resolveStrikerOverlap();
      syncSliderToStriker();
      if (state.mode === 'online') {
        sendNet({ type: 'aim_update', x: state.striker.x, drag: null });
      }
    } else if (state.interactionMode === 'aim') {
      state.dragCurrent = pt;
      if (state.mode === 'online') {
        sendNet({ type: 'aim_update', x: state.striker.x, drag: state.dragCurrent });
      }
    }
  });

  function releasePointer() {
    if (!state.interactionMode || !state.striker) return;
    const mode = state.interactionMode;
    state.interactionMode = null;

    if (mode === 'aim' && state.dragCurrent) {
      const dx = state.striker.x - state.dragCurrent.x;
      const dy = state.striker.y - state.dragCurrent.y;
      const pull = Math.min(MAX_PULL, Math.hypot(dx, dy));

      if (pull > 14) {
        const angle = Math.atan2(dy, dx);
        const speed = (pull / MAX_PULL) * MAX_SPEED;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;

        if (state.mode === 'online') {
          sendNet({ type: 'take_shot', x: state.striker.x, y: state.striker.y, vx, vy });
        }
        launchStriker(state.striker.x, state.striker.y, vx, vy);
      }
    }
    state.dragCurrent = null;
  }

  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);

  function launchStriker(x, y, vx, vy) {
    state.striker.x = x;
    state.striker.y = y;
    state.striker.vx = vx;
    state.striker.vy = vy;
    state.phase = 'moving';
    state.remoteAim = null;
    state.shotPocketedOwn = false;
    state.shotPocketedQueen = false;
    state.shotFoul = false;
    window.sfx.playClack(Math.hypot(vx, vy));
  }

  function spawnParticles(x, y, color, count = 16) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 5.5;
      state.particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 1, color });
    }
  }

  function spawnFloatingText(x, y, text, color = '#fbbf24') {
    state.floatingTexts.push({ x, y, text, color, life: 1 });
  }

  function stepPhysics() {
    if (state.hitStopFrames > 0) {
      state.hitStopFrames--;
      return;
    }

    const bodies = [...state.coins.filter(c => !c.pocketed)];
    if (state.striker && !state.striker.pocketed) bodies.push(state.striker);

    const SUBSTEPS = 6;
    const friction = Math.pow(0.985, 1 / SUBSTEPS);

    for (let step = 0; step < SUBSTEPS; step++) {
      for (const b of bodies) {
        if (b.pocketed) continue;
        b.x += b.vx / SUBSTEPS;
        b.y += b.vy / SUBSTEPS;
        b.vx *= friction;
        b.vy *= friction;

        if (Math.hypot(b.vx, b.vy) < 0.04) {
          b.vx = 0;
          b.vy = 0;
        }

        if (b.x - b.r < PLAY_MIN) {
          b.x = PLAY_MIN + b.r;
          b.vx = Math.abs(b.vx) * 0.84;
          if (step === 0 && Math.abs(b.vx) > 2) window.sfx.playWall(Math.abs(b.vx));
        } else if (b.x + b.r > PLAY_MAX) {
          b.x = PLAY_MAX - b.r;
          b.vx = -Math.abs(b.vx) * 0.84;
          if (step === 0 && Math.abs(b.vx) > 2) window.sfx.playWall(Math.abs(b.vx));
        }

        if (b.y - b.r < PLAY_MIN) {
          b.y = PLAY_MIN + b.r;
          b.vy = Math.abs(b.vy) * 0.84;
          if (step === 0 && Math.abs(b.vy) > 2) window.sfx.playWall(Math.abs(b.vy));
        } else if (b.y + b.r > PLAY_MAX) {
          b.y = PLAY_MAX - b.r;
          b.vy = -Math.abs(b.vy) * 0.84;
          if (step === 0 && Math.abs(b.vy) > 2) window.sfx.playWall(Math.abs(b.vy));
        }
      }

      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          if (a.pocketed || b.pocketed) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.r + b.r;

          if (dist > 0 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            const totalMass = a.mass + b.mass;

            a.x -= nx * overlap * (b.mass / totalMass);
            a.y -= ny * overlap * (b.mass / totalMass);
            b.x += nx * overlap * (a.mass / totalMass);
            b.y += ny * overlap * (a.mass / totalMass);

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;

            if (velAlongNormal < 0) {
              const restitution = 0.91;
              const impulse = (-(1 + restitution) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
              a.vx -= (impulse / a.mass) * nx;
              a.vy -= (impulse / a.mass) * ny;
              b.vx += (impulse / b.mass) * nx;
              b.vy += (impulse / b.mass) * ny;

              const impactSpeed = Math.abs(velAlongNormal);
              if (impactSpeed > 1.8) {
                window.sfx.playClack(impactSpeed);
                if (impactSpeed > 22) state.shakeTime = 8;
              }
            }
          }
        }
      }

      for (const b of bodies) {
        if (b.pocketed) continue;
        for (const p of POCKETS) {
          if (Math.hypot(b.x - p.x, b.y - p.y) < POCKET_RADIUS - 3) {
            handlePocketCapture(b, p);
            break;
          }
        }
      }
    }

    const anyMoving = bodies.some(b => !b.pocketed && (Math.abs(b.vx) > 0.04 || Math.abs(b.vy) > 0.04));
    if (!anyMoving && state.phase === 'moving') {
      evaluateTurnEnd();
    }
  }

  function handlePocketCapture(body, pocket) {
    body.pocketed = true;
    body.vx = 0;
    body.vy = 0;

    if (body === state.striker) {
      state.shotFoul = true;
      window.sfx.playFoul();
      spawnParticles(pocket.x, pocket.y, '#fb7185', 22);
      spawnFloatingText(pocket.x, pocket.y, 'FOUL!', '#fb7185');
      return;
    }

    const ownColor = state.turn === 1 ? 'white' : 'black';
    if (body.type === 'queen') {
      state.shotPocketedQueen = true;
      state.hitStopFrames = 5;
      window.sfx.playPocket(true);
      spawnParticles(pocket.x, pocket.y, '#f43f5e', 28);
      spawnFloatingText(pocket.x, pocket.y, 'QUEEN +3!', '#f43f5e');
    } else if (body.type === ownColor) {
      state.shotPocketedOwn = true;
      window.sfx.playPocket(false);
      spawnParticles(pocket.x, pocket.y, '#34d399', 18);
      spawnFloatingText(pocket.x, pocket.y, `+${state.streak} PTS`, '#34d399');
    } else {
      window.sfx.playPocket(false);
      spawnParticles(pocket.x, pocket.y, '#94a3b8', 14);
      spawnFloatingText(pocket.x, pocket.y, 'OPPONENT COIN', '#94a3b8');
    }
  }

  function returnCoinToCenter(type) {
    const coin = state.coins.find(c => c.pocketed && c.type === type);
    if (!coin) return;
    coin.pocketed = false;
    coin.vx = 0;
    coin.vy = 0;

    for (let r = 0; r < 160; r += 8) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
        const tx = CENTER + Math.cos(a) * r;
        const ty = CENTER + Math.sin(a) * r;
        const overlap = state.coins.some(o => o !== coin && !o.pocketed && Math.hypot(o.x - tx, o.y - ty) < COIN_RADIUS * 2.05);
        if (!overlap) {
          coin.x = tx;
          coin.y = ty;
          return;
        }
      }
    }
  }

  function evaluateTurnEnd() {
    const ownColor = state.turn === 1 ? 'white' : 'black';
    const pendingKey = `pending_p${state.turn}`;
    const coveredKey = `covered_p${state.turn}`;
    let keepTurn = false;

    if (state.shotFoul) {
      returnCoinToCenter(ownColor);
      if (state.shotPocketedQueen || state.queenState === pendingKey) {
        returnCoinToCenter('queen');
        state.queenState = 'board';
      }
      state.streak = 1;
      showToast('FOUL! STRIKER POCKETED — PENALTY APPLIED');
    } else {
      if (state.queenState === pendingKey) {
        if (state.shotPocketedOwn) {
          state.queenState = coveredKey;
          keepTurn = true;
          showToast('👑 QUEEN COVERED!');
        } else {
          returnCoinToCenter('queen');
          state.queenState = 'board';
          showToast('QUEEN UNCOVERED — RETURNED TO CENTER');
        }
      } else if (state.shotPocketedQueen) {
        const ownPocketedCount = state.coins.filter(c => c.type === ownColor && c.pocketed).length;
        if (ownPocketedCount === 0) {
          returnCoinToCenter('queen');
          state.queenState = 'board';
          showToast('NEED 1 COIN POCKETED BEFORE QUEEN');
        } else if (state.shotPocketedOwn) {
          state.queenState = coveredKey;
          keepTurn = true;
          showToast('👑 INSTANT QUEEN COVER!');
        } else {
          state.queenState = pendingKey;
          keepTurn = true;
          showToast('👑 POCKET 1 OWN COIN TO COVER QUEEN!');
        }
      } else if (state.shotPocketedOwn) {
        keepTurn = true;
        state.streak = Math.min(4, state.streak + 1);
        showToast(`NICE SHOT! ${state.streak}X STREAK CONTINUES`);
      } else {
        state.streak = 1;
      }
    }

    updateHUD();

    const whiteLeft = state.coins.filter(c => c.type === 'white' && !c.pocketed).length;
    const blackLeft = state.coins.filter(c => c.type === 'black' && !c.pocketed).length;
    const queenResolved = state.queenState === 'covered_p1' || state.queenState === 'covered_p2';

    if (whiteLeft === 0 && queenResolved) {
      return finishMatch(1, 'All White Coins Cleared + Queen Covered!');
    }
    if (blackLeft === 0 && queenResolved) {
      return finishMatch(2, 'All Black Coins Cleared + Queen Covered!');
    }

    if (!keepTurn) {
      state.turn = state.turn === 1 ? 2 : 1;
    }

    resetStrikerForTurn();
    updateHUD();

    if (state.mode === 'online' && state.myRole === 1) {
      sendNet({
        type: 'sync_state',
        turn: state.turn,
        queenState: state.queenState,
        coins: state.coins.map(c => ({ id: c.id, x: c.x, y: c.y, pocketed: c.pocketed }))
      });
    }

    if (state.mode === 'bot' && state.turn === 2) {
      state.phase = 'bot_thinking';
      showToast('🤖 PRO BOT ANALYZING ANGLES...');
      setTimeout(runProBotAI, 850);
    } else {
      state.phase = 'aim';
      const activeName = state.turn === 1 ? state.p1Name : state.p2Name;
      showToast(`${activeName.toUpperCase()}'S TURN`);
    }
  }

  function runProBotAI() {
    if (state.phase !== 'bot_thinking') return;

    const targetType = state.queenState === 'board' &&
      state.coins.filter(c => c.type === 'black' && c.pocketed).length >= 2
      ? 'queen' : 'black';

    let targets = state.coins.filter(c => !c.pocketed && c.type === targetType);
    if (targets.length === 0) targets = state.coins.filter(c => !c.pocketed && c.type === 'black');
    if (targets.length === 0) targets = state.coins.filter(c => !c.pocketed);

    let bestShot = null;
    let bestScore = -Infinity;

    for (let i = 0; i <= 14; i++) {
      const sx = BASELINE_X_MIN + (i / 14) * (BASELINE_X_MAX - BASELINE_X_MIN);
      const sy = BASELINE_Y_TOP;

      const blocked = state.coins.some(c => !c.pocketed && Math.hypot(c.x - sx, c.y - sy) < c.r + STRIKER_RADIUS + 3);
      if (blocked) continue;

      for (const coin of targets) {
        for (const pocket of POCKETS) {
          const toPocketX = pocket.x - coin.x;
          const toPocketY = pocket.y - coin.y;
          const distToPocket = Math.hypot(toPocketX, toPocketY);
          const nx = toPocketX / distToPocket;
          const ny = toPocketY / distToPocket;

          const ghostX = coin.x - nx * (COIN_RADIUS + STRIKER_RADIUS - 2);
          const ghostY = coin.y - ny * (COIN_RADIUS + STRIKER_RADIUS - 2);

          const shotDx = ghostX - sx;
          const shotDy = ghostY - sy;
          const shotDist = Math.hypot(shotDx, shotDy);
          const sNx = shotDx / shotDist;
          const sNy = shotDy / shotDist;

          const cutDot = sNx * nx + sNy * ny;
          if (cutDot > 0.28) {
            let score = cutDot * 120 - distToPocket * 0.08 - shotDist * 0.04;
            if (coin.type === 'queen') score += 35;

            for (const obs of state.coins) {
              if (obs.pocketed || obs === coin) continue;
              const proj = (obs.x - sx) * sNx + (obs.y - sy) * sNy;
              if (proj > 0 && proj < shotDist) {
                const perp = Math.abs((obs.x - sx) * sNy - (obs.y - sy) * sNx);
                if (perp < COIN_RADIUS + STRIKER_RADIUS) score -= 95;
              }
            }

            if (score > bestScore) {
              bestScore = score;
              const power = Math.min(MAX_SPEED * 0.92, 18 + (shotDist + distToPocket) * 0.018);
              bestShot = { sx, sy, vx: sNx * power, vy: sNy * power };
            }
          }

          if (state.difficulty !== 'casual') {
            for (const wallX of [PLAY_MIN + COIN_RADIUS, PLAY_MAX - COIN_RADIUS]) {
              const mirrorPocketX = 2 * wallX - pocket.x;
              const bDx = mirrorPocketX - coin.x;
              const bDy = pocket.y - coin.y;
              const bDist = Math.hypot(bDx, bDy);
              const bNx = bDx / bDist;
              const bNy = bDy / bDist;

              const bGhostX = coin.x - bNx * (COIN_RADIUS + STRIKER_RADIUS - 2);
              const bGhostY = coin.y - bNy * (COIN_RADIUS + STRIKER_RADIUS - 2);
              const bsDx = bGhostX - sx;
              const bsDy = bGhostY - sy;
              const bsDist = Math.hypot(bsDx, bsDy);
              const bsNx = bsDx / bsDist;
              const bsNy = bsDy / bsDist;

              const bankDot = bsNx * bNx + bsNy * bNy;
              if (bankDot > 0.45) {
                const bankScore = bankDot * 85 - bDist * 0.09;
                if (bankScore > bestScore) {
                  bestScore = bankScore;
                  const power = Math.min(MAX_SPEED * 0.95, 22 + bDist * 0.018);
                  bestShot = { sx, sy, vx: bsNx * power, vy: bsNy * power };
                }
              }
            }
          }
        }
      }
    }

    if (!bestShot) {
      bestShot = { sx: CENTER, sy: BASELINE_Y_TOP, vx: (Math.random() - 0.5) * 4, vy: MAX_SPEED * 0.88 };
    }

    const jitter = state.difficulty === 'casual' ? 0.13 : state.difficulty === 'pro' ? 0.045 : 0.012;
    const angle = Math.atan2(bestShot.vy, bestShot.vx) + (Math.random() - 0.5) * jitter;
    const speed = Math.hypot(bestShot.vx, bestShot.vy);

    launchStriker(bestShot.sx, bestShot.sy, Math.cos(angle) * speed, Math.sin(angle) * speed);
  }

  function concludeByBlitzTimer() {
    const wScore = state.coins.filter(c => c.type === 'white' && c.pocketed).length;
    const bScore = state.coins.filter(c => c.type === 'black' && c.pocketed).length;
    const winner = wScore >= bScore ? 1 : 2;
    finishMatch(winner, `Time Expired! Score ${wScore} vs ${bScore}`);
  }

  function finishMatch(winnerRole, subtitle) {
    state.phase = 'gameover';
    if (state.blitzTimerId) clearInterval(state.blitzTimerId);

    const won = state.mode === 'local' ? true : winnerRole === state.myRole;
    const coinsEarned = won ? 150 : 40;
    const xpEarned = won ? 220 : 75;

    profile.coins += coinsEarned;
    profile.xp += xpEarned;
    profile.matches = (profile.matches || 0) + 1;
    if (won) profile.wins = (profile.wins || 0) + 1;
    saveProfile();

    const winnerName = winnerRole === 1 ? state.p1Name : state.p2Name;
    document.getElementById('winner-title').textContent = `${winnerName.toUpperCase()} WINS!`;
    document.getElementById('winner-subtitle').textContent = subtitle;
    document.getElementById('reward-coins').textContent = `+${coinsEarned} 🪙`;
    document.getElementById('reward-xp').textContent = `+${xpEarned} XP`;
    document.getElementById('gameover-modal').classList.remove('hidden');
    window.sfx.playPocket(true);
  }

  function updateHUD() {
    const wPocketed = state.coins.filter(c => c.type === 'white' && c.pocketed).length;
    const bPocketed = state.coins.filter(c => c.type === 'black' && c.pocketed).length;
    document.getElementById('hud-p1-score').textContent = `${wPocketed} / 9`;
    document.getElementById('hud-p2-score').textContent = `${bPocketed} / 9`;

    document.getElementById('p1-card').classList.toggle('active-turn', state.turn === 1);
    document.getElementById('p2-card').classList.toggle('active-turn', state.turn === 2);

    const qPill = document.getElementById('queen-pill');
    const qLabels = {
      board: '♛ QUEEN: ON BOARD',
      pending_p1: '♛ COVERING (P1)',
      pending_p2: '♛ COVERING (P2)',
      covered_p1: '♛ COVERED BY P1',
      covered_p2: '♛ COVERED BY P2'
    };
    qPill.textContent = qLabels[state.queenState];

    const sPill = document.getElementById('streak-pill');
    if (state.streak > 1) {
      sPill.classList.remove('hidden');
      sPill.textContent = `🔥 ${state.streak}X STREAK`;
    } else {
      sPill.classList.add('hidden');
    }
  }

  // ==========================================
  // 5. RAYCAST AIM & BOARD RENDERING
  // ==========================================
  function traceAimRay(sx, sy, dirX, dirY) {
    let bestT = Infinity;
    let hitType = 'wall';
    let hitCoin = null;
    let wallNormal = { x: 0, y: 0 };

    const minBound = PLAY_MIN + STRIKER_RADIUS;
    const maxBound = PLAY_MAX - STRIKER_RADIUS;

    if (dirX > 0.0001) {
      const t = (maxBound - sx) / dirX;
      if (t > 0 && t < bestT) { bestT = t; hitType = 'wall'; wallNormal = { x: -1, y: 0 }; }
    } else if (dirX < -0.0001) {
      const t = (minBound - sx) / dirX;
      if (t > 0 && t < bestT) { bestT = t; hitType = 'wall'; wallNormal = { x: 1, y: 0 }; }
    }

    if (dirY > 0.0001) {
      const t = (maxBound - sy) / dirY;
      if (t > 0 && t < bestT) { bestT = t; hitType = 'wall'; wallNormal = { x: 0, y: -1 }; }
    } else if (dirY < -0.0001) {
      const t = (minBound - sy) / dirY;
      if (t > 0 && t < bestT) { bestT = t; hitType = 'wall'; wallNormal = { x: 0, y: 1 }; }
    }

    for (const c of state.coins) {
      if (c.pocketed) continue;
      const sumR = STRIKER_RADIUS + c.r;
      const ocX = sx - c.x;
      const ocY = sy - c.y;
      const b = ocX * dirX + ocY * dirY;
      const cVal = ocX * ocX + ocY * ocY - sumR * sumR;
      const disc = b * b - cVal;
      if (disc >= 0) {
        const t = -b - Math.sqrt(disc);
        if (t > 0 && t < bestT) {
          bestT = t;
          hitType = 'coin';
          hitCoin = c;
        }
      }
    }

    return {
      hitX: sx + dirX * bestT,
      hitY: sy + dirY * bestT,
      hitType,
      hitCoin,
      wallNormal
    };
  }

  function drawAnimatedAimSystem(striker, dragPt, nowMs) {
    const dx = striker.x - dragPt.x;
    const dy = striker.y - dragPt.y;
    const pull = Math.min(MAX_PULL, Math.hypot(dx, dy));
    if (pull <= 12) return;

    const angle = Math.atan2(dy, dx);
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    const powerRatio = pull / MAX_PULL;

    const beamColor = powerRatio < 0.45 ? '#22d3ee' : powerRatio < 0.8 ? '#f5b942' : '#fb7185';
    const glowColor = powerRatio < 0.45 ? 'rgba(34,211,238,0.45)' : powerRatio < 0.8 ? 'rgba(245,185,66,0.5)' : 'rgba(251,113,133,0.55)';

    const ray = traceAimRay(striker.x, striker.y, dirX, dirY);

    ctx.save();

    const pullClampedX = striker.x - dirX * pull;
    const pullClampedY = striker.y - dirY * pull;

    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(striker.x, striker.y);
    ctx.lineTo(pullClampedX, pullClampedY);
    ctx.stroke();

    ctx.fillStyle = beamColor;
    ctx.beginPath();
    ctx.arc(pullClampedX, pullClampedY, 9 + powerRatio * 4, 0, Math.PI * 2);
    ctx.fill();

    const spinOffset = nowMs * 0.004;
    ctx.strokeStyle = beamColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(striker.x, striker.y, striker.r + 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * powerRatio);
    ctx.stroke();

    ctx.setLineDash([6, 8]);
    ctx.lineDashOffset = -nowMs * 0.04;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(striker.x, striker.y, striker.r + 17 + Math.sin(nowMs * 0.008) * 2, spinOffset, spinOffset + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const grad = ctx.createLinearGradient(striker.x, striker.y, ray.hitX, ray.hitY);
    grad.addColorStop(0, beamColor);
    grad.addColorStop(1, '#ffffff');

    ctx.shadowColor = beamColor;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(striker.x, striker.y);
    ctx.lineTo(ray.hitX, ray.hitY);
    ctx.stroke();

    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(striker.x, striker.y);
    ctx.lineTo(ray.hitX, ray.hitY);
    ctx.stroke();
    ctx.shadowBlur = 0;

    const segLen = Math.hypot(ray.hitX - striker.x, ray.hitY - striker.y);
    const spacing = 34;
    const flowOffset = (nowMs * 0.14) % spacing;

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    for (let d = flowOffset + 24; d < segLen - 12; d += spacing) {
      const px = striker.x + dirX * d;
      const py = striker.y + dirY * d;
      const alpha = Math.sin((d / segLen) * Math.PI);
      ctx.globalAlpha = Math.max(0.2, alpha);
      ctx.beginPath();
      ctx.moveTo(px - dirX * 6 - dirY * 5, py - dirY * 6 + dirX * 5);
      ctx.lineTo(px + dirX * 3, py + dirY * 3);
      ctx.lineTo(px - dirX * 6 + dirY * 5, py - dirY * 6 - dirX * 5);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const pulse = 1 + Math.sin(nowMs * 0.012) * 0.08;
    ctx.strokeStyle = beamColor;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 5]);
    ctx.lineDashOffset = nowMs * 0.03;
    ctx.beginPath();
    ctx.arc(ray.hitX, ray.hitY, STRIKER_RADIUS * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const branchLen = 85 + powerRatio * 110;

    if (ray.hitType === 'coin' && ray.hitCoin) {
      const impDx = ray.hitCoin.x - ray.hitX;
      const impDy = ray.hitCoin.y - ray.hitY;
      const impDist = Math.hypot(impDx, impDy) || 1;
      const nx = impDx / impDist;
      const ny = impDy / impDist;

      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ray.hitCoin.x, ray.hitCoin.y, ray.hitCoin.r + 4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -nowMs * 0.12;
      ctx.beginPath();
      ctx.moveTo(ray.hitCoin.x, ray.hitCoin.y);
      ctx.lineTo(ray.hitCoin.x + nx * branchLen, ray.hitCoin.y + ny * branchLen);
      ctx.stroke();

      const dot = dirX * nx + dirY * ny;
      const tangX = dirX - dot * nx;
      const tangY = dirY - dot * ny;
      const tangMag = Math.hypot(tangX, tangY);
      if (tangMag > 0.08) {
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ray.hitX, ray.hitY);
        ctx.lineTo(ray.hitX + (tangX / tangMag) * 65, ray.hitY + (tangY / tangMag) * 65);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    } else if (ray.hitType === 'wall') {
      const dot = dirX * ray.wallNormal.x + dirY * ray.wallNormal.y;
      const refX = dirX - 2 * dot * ray.wallNormal.x;
      const refY = dirY - 2 * dot * ray.wallNormal.y;

      ctx.strokeStyle = beamColor;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -nowMs * 0.12;
      ctx.beginPath();
      ctx.moveTo(ray.hitX, ray.hitY);
      ctx.lineTo(ray.hitX + refX * branchLen, ray.hitY + refY * branchLen);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  function drawBoard(nowMs) {
    ctx.save();
    if (state.shakeTime > 0) {
      state.shakeTime--;
      ctx.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7);
    }

    if (isBoardFlipped()) {
      ctx.translate(CENTER, CENTER);
      ctx.rotate(Math.PI);
      ctx.translate(-CENTER, -CENTER);
    }

    const frameGrad = ctx.createLinearGradient(0, 0, BOARD_SIZE, BOARD_SIZE);
    frameGrad.addColorStop(0, '#3b1d0e');
    frameGrad.addColorStop(0.5, '#5c2d16');
    frameGrad.addColorStop(1, '#2b1308');
    ctx.fillStyle = frameGrad;
    ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);

    ctx.strokeStyle = 'rgba(245, 185, 66, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(FRAME_WIDTH - 4, FRAME_WIDTH - 4, BOARD_SIZE - (FRAME_WIDTH - 4) * 2, BOARD_SIZE - (FRAME_WIDTH - 4) * 2);

    const woodGrad = ctx.createRadialGradient(CENTER, CENTER, 40, CENTER, CENTER, 460);
    woodGrad.addColorStop(0, '#f7e3be');
    woodGrad.addColorStop(1, '#e2be87');
    ctx.fillStyle = woodGrad;
    ctx.fillRect(PLAY_MIN, PLAY_MIN, PLAY_MAX - PLAY_MIN, PLAY_MAX - PLAY_MIN);

    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(CENTER, CENTER, COIN_RADIUS * 1.15, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(CENTER, CENTER, COIN_RADIUS * 5.2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
    ctx.lineWidth = 2;
    [
      [115, 115, 250, 250],
      [BOARD_SIZE - 115, 115, BOARD_SIZE - 250, 250],
      [115, BOARD_SIZE - 115, 250, BOARD_SIZE - 250],
      [BOARD_SIZE - 115, BOARD_SIZE - 115, BOARD_SIZE - 250, BOARD_SIZE - 250]
    ].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });

    [BASELINE_Y_TOP, BASELINE_Y_BOTTOM].forEach(by => {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(BASELINE_X_MIN, by - 16);
      ctx.lineTo(BASELINE_X_MAX, by - 16);
      ctx.moveTo(BASELINE_X_MIN, by + 16);
      ctx.lineTo(BASELINE_X_MAX, by + 16);
      ctx.stroke();

      [BASELINE_X_MIN, BASELINE_X_MAX].forEach(bx => {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(bx, by, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    });

    POCKETS.forEach(p => {
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(p.x, p.y, POCKET_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    for (const c of state.coins) {
      if (c.pocketed) continue;
      drawDisc(c.x, c.y, c.r, c.type);
    }

    if (state.striker && !state.striker.pocketed && isMyInputAllowed() && state.interactionMode !== 'aim') {
      const idlePulse = 4 + Math.sin(nowMs * 0.006) * 3;
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(state.striker.x, state.striker.y, state.striker.r + idlePulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    const activeDrag = state.interactionMode === 'aim' && state.dragCurrent ? state.dragCurrent : state.remoteAim;
    if (state.striker && !state.striker.pocketed && activeDrag) {
      drawAnimatedAimSystem(state.striker, activeDrag, nowMs);
    }

    if (state.striker && !state.striker.pocketed) {
      const s = state.striker;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;

      const grad = ctx.createRadialGradient(s.x - 6, s.y - 6, 3, s.x, s.y, s.r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, s.skin.color);
      grad.addColorStop(1, s.skin.rim);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = s.skin.rim;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.035;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4 * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 1.1;
      ft.life -= 0.022;
      if (ft.life <= 0) {
        state.floatingTexts.splice(i, 1);
        continue;
      }
      const drawX = isBoardFlipped() ? BOARD_SIZE - ft.x : ft.x;
      const drawY = isBoardFlipped() ? BOARD_SIZE - ft.y : ft.y;
      ctx.save();
      ctx.globalAlpha = ft.life;
      ctx.font = '900 20px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090d16';
      ctx.fillText(ft.text, drawX + 2, drawY + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, drawX, drawY);
      ctx.restore();
    }
  }

  function drawDisc(x, y, r, type) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.38)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;

    const grad = ctx.createRadialGradient(x - 5, y - 5, 2, x, y, r);
    if (type === 'white') {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(1, '#cbd5e1');
    } else if (type === 'black') {
      grad.addColorStop(0, '#475569');
      grad.addColorStop(1, '#0f172a');
    } else {
      grad.addColorStop(0, '#fb7185');
      grad.addColorStop(1, '#be123c');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = type === 'queen' ? '#fde047' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function gameLoop(nowMs) {
    if (screens.game.classList.contains('active')) {
      if (state.phase === 'moving') stepPhysics();
      drawBoard(nowMs || performance.now());
    }
    requestAnimationFrame(gameLoop);
  }

  // ==========================================
  // 6. LOBBY & ONLINE ROOM LISTENERS
  // ==========================================
  document.getElementById('btn-refresh-lb').onclick = () => {
    fetchLeaderboard();
    showFloatingToast('Global rankings updated');
  };

  let selectedRuleset = 'classic';
  document.querySelectorAll('.mode-pill').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.mode-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedRuleset = btn.dataset.ruleset;
    };
  });

  document.getElementById('btn-play-bot').onclick = () => {
    const diff = document.getElementById('bot-difficulty').value;
    startMatch({ mode: 'bot', ruleset: selectedRuleset, difficulty: diff, p1Name: profile.displayName });
  };

  document.getElementById('btn-play-local').onclick = () => {
    startMatch({ mode: 'local', ruleset: selectedRuleset, p1Name: profile.displayName, p2Name: 'Player 2' });
  };

  document.getElementById('btn-open-online').onclick = () => {
    document.getElementById('online-drawer').classList.toggle('hidden');
  };

  document.getElementById('btn-create-room').onclick = async () => {
    cleanupRoom();
    const code = generateRoomCode();
    const statusBox = document.getElementById('room-status-box');
    const codeLabel = document.getElementById('display-room-code');
    const waitMsg = document.getElementById('room-wait-msg');

    statusBox.classList.remove('hidden');
    codeLabel.textContent = '...';
    waitMsg.textContent = 'Creating cloud room...';

    try {
      const res = await fetch(`${FIREBASE_DB_URL}/rooms/${code}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'waiting',
          ruleset: selectedRuleset,
          p1Name: profile.displayName,
          p1Striker: profile.equipped,
          createdAt: Date.now()
        })
      });
      if (!res.ok) throw new Error('Publish updated Firebase rules first.');

      codeLabel.textContent = code;
      waitMsg.textContent = 'Share this 6-letter code with your friend...';
      startRoomPolling(code, true, selectedRuleset);
    } catch (err) {
      codeLabel.textContent = 'ERROR';
      waitMsg.textContent = err.message || 'Could not create room. Check Firebase Rules.';
    }
  };

  document.getElementById('btn-join-room').onclick = async () => {
    const rawCode = document.getElementById('room-code-input').value.trim().toUpperCase();
    if (rawCode.length !== 6) {
      return showGameAlert(
        'INVALID ROOM CODE',
        'Please enter the exact 6-character room code shared by your friend.',
        '🔑'
      );
    }

    cleanupRoom();
    const statusBox = document.getElementById('room-status-box');
    const codeLabel = document.getElementById('display-room-code');
    const waitMsg = document.getElementById('room-wait-msg');

    statusBox.classList.remove('hidden');
    codeLabel.textContent = rawCode;
    waitMsg.textContent = 'Joining room...';

    try {
      const res = await fetch(`${FIREBASE_DB_URL}/rooms/${rawCode}.json`);
      if (!res.ok) throw new Error('Database error');
      const room = await res.json();

      if (!room || room.status !== 'waiting') {
        waitMsg.textContent = 'Room not found or already full. Check the 6-letter code.';
        return;
      }

      const updatedRoom = {
        ...room,
        status: 'ready',
        p2Name: profile.displayName,
        p2Striker: profile.equipped
      };

      await fetch(`${FIREBASE_DB_URL}/rooms/${rawCode}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedRoom)
      });

      startRoomPolling(rawCode, false, updatedRoom.ruleset);
      startMatch({
        mode: 'online',
        ruleset: updatedRoom.ruleset || 'classic',
        myRole: 2,
        p1Name: updatedRoom.p1Name,
        p2Name: updatedRoom.p2Name,
        p1Striker: updatedRoom.p1Striker,
        p2Striker: updatedRoom.p2Striker
      });
    } catch (_) {
      waitMsg.textContent = 'Unable to join room. Check internet connection.';
    }
  };

  document.getElementById('btn-copy-code').onclick = () => {
    const code = document.getElementById('display-room-code').textContent;
    navigator.clipboard?.writeText(code);
    document.getElementById('btn-copy-code').textContent = 'COPIED!';
    showFloatingToast(`Room code ${code} copied!`);
    setTimeout(() => { document.getElementById('btn-copy-code').textContent = 'COPY'; }, 1500);
  };

  document.querySelectorAll('.emote-btn').forEach(btn => {
    btn.onclick = () => {
      const emote = btn.dataset.emote;
      showEmoteBubble(emote);
      if (state.mode === 'online') sendNet({ type: 'emote', emote });
    };
  });

  document.getElementById('btn-sound').onclick = (e) => {
    const on = window.sfx.toggle();
    e.target.textContent = on ? '🔊' : '🔇';
    showFloatingToast(on ? 'Audio Enabled' : 'Audio Muted');
  };

  document.getElementById('btn-quit-match').onclick = () => {
    if (state.blitzTimerId) clearInterval(state.blitzTimerId);
    if (state.mode === 'online') cleanupRoom();
    showScreen('menu');
  };

  document.getElementById('btn-rematch').onclick = () => {
    if (state.mode === 'online') sendNet({ type: 'rematch' });
    startMatch({
      mode: state.mode,
      ruleset: state.ruleset,
      difficulty: state.difficulty,
      myRole: state.myRole,
      p1Name: state.p1Name,
      p2Name: state.p2Name,
      p1Striker: state.p1Striker,
      p2Striker: state.p2Striker
    });
  };

  document.getElementById('btn-back-lobby').onclick = () => {
    document.getElementById('gameover-modal').classList.add('hidden');
    if (state.mode === 'online') cleanupRoom();
    showScreen('menu');
  };

  runLoader();
  requestAnimationFrame(gameLoop);
})();