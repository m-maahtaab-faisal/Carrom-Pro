(() => {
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
  const ONLINE_TURN_SECONDS = 25;

  const STRIKERS = [
    {
      id: 'ivory',
      name: 'Classic Ivory',
      cost: 0,
      aimRange: 270,
      aimPct: 50,
      powerPct: 78,
      bouncePreview: false,
      perk: '270px Standard Sight',
      color: '#fef9c3',
      rim: '#ca8a04',
      sightColor: '#fde047',
      trail: 'rgba(253, 224, 71, 0.45)'
    },
    {
      id: 'neon',
      name: 'Cyber Pulse',
      cost: 250,
      aimRange: 380,
      aimPct: 70,
      powerPct: 86,
      bouncePreview: false,
      perk: '380px Extended Laser Sight',
      color: '#06b6d4',
      rim: '#cffafe',
      sightColor: '#22d3ee',
      trail: 'rgba(34, 211, 238, 0.55)'
    },
    {
      id: 'inferno',
      name: 'Inferno Core',
      cost: 500,
      aimRange: 500,
      aimPct: 86,
      powerPct: 93,
      bouncePreview: true,
      perk: '500px Sight + Wall Bank Preview',
      color: '#ef4444',
      rim: '#fde047',
      sightColor: '#fb923c',
      trail: 'rgba(249, 115, 22, 0.6)'
    },
    {
      id: 'royal',
      name: 'Royal Maharaja',
      cost: 900,
      aimRange: 640,
      aimPct: 100,
      powerPct: 100,
      bouncePreview: true,
      perk: '640px Master Sight + Bank',
      color: '#a855f7',
      rim: '#f5b942',
      sightColor: '#f5b942',
      trail: 'rgba(245, 185, 66, 0.65)'
    }
  ];

  const PUCK_SETS = [
    {
      id: 'classic_wood',
      name: 'Tournament Classic',
      cost: 0,
      perk: 'Official ICF Ivory, Ebony & Crimson',
      whiteTop: '#ffffff',
      whiteBot: '#cbd5e1',
      blackTop: '#475569',
      blackBot: '#0f172a',
      queenTop: '#fb7185',
      queenBot: '#be123c',
      ring: 'rgba(255,255,255,0.32)'
    },
    {
      id: 'emerald_jade',
      name: 'Emerald Jade',
      cost: 200,
      perk: 'Polished Pearl, Jade & Ruby Queen',
      whiteTop: '#ecfdf5',
      whiteBot: '#6ee7b7',
      blackTop: '#065f46',
      blackBot: '#022c22',
      queenTop: '#f43f5e',
      queenBot: '#9f1239',
      ring: 'rgba(167, 243, 208, 0.45)'
    },
    {
      id: 'cyber_neon',
      name: 'Cyber Neon',
      cost: 450,
      perk: 'Electric Ice, Obsidian & Magenta',
      whiteTop: '#e0f2fe',
      whiteBot: '#38bdf8',
      blackTop: '#312e81',
      blackBot: '#090d16',
      queenTop: '#e879f9',
      queenBot: '#a21caf',
      ring: 'rgba(34, 211, 238, 0.55)'
    },
    {
      id: 'imperial_gold',
      name: 'Imperial Gold',
      cost: 800,
      perk: '24K Sunburst, Onyx & Royal Rose',
      whiteTop: '#fef08a',
      whiteBot: '#d97706',
      blackTop: '#292524',
      blackBot: '#0c0a09',
      queenTop: '#fda4af',
      queenBot: '#e11d48',
      ring: 'rgba(253, 224, 71, 0.65)'
    }
  ];

  function generateUniquePlayerId(seedStr = '') {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    if (seedStr) {
      let hash = 2166136261;
      for (let i = 0; i < seedStr.length; i++) {
        hash ^= seedStr.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      let out = 'CP-';
      let v = Math.abs(hash);
      for (let i = 0; i < 6; i++) {
        out += chars[v % chars.length];
        v = Math.floor(v / chars.length) + ((i + 7) * 13);
      }
      return out;
    }
    let code = 'CP-';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  function encodeEmailKey(email) {
    return (email || '')
      .trim()
      .toLowerCase()
      .replace(/\./g, ',')
      .replace(/[@#$[\]/]/g, '_');
  }

  // ==========================================
  // 1. LOBBY NAVIGATION
  // ==========================================
  const lobbyViews = {
    home: document.getElementById('view-home'),
    friends: document.getElementById('view-friends'),
    offline: document.getElementById('view-offline'),
    social: document.getElementById('view-social'),
    profile: document.getElementById('view-profile'),
    ranks: document.getElementById('view-ranks')
  };

  function switchLobbyView(viewName) {
    Object.entries(lobbyViews).forEach(([key, el]) => {
      if (el) el.classList.toggle('hidden', key !== viewName);
    });

    document.querySelectorAll('.bnav-btn[data-bnav]').forEach(btn => {
      const target = btn.dataset.bnav;
      const isHomeFamily = target === 'home' && (viewName === 'home' || viewName === 'friends' || viewName === 'offline');
      const isProfileFamily = target === 'profile' && (viewName === 'profile' || viewName === 'ranks');
      btn.classList.toggle('active', target === viewName || isHomeFamily || isProfileFamily);
    });

    if (viewName === 'ranks') fetchLeaderboard();
    if (viewName === 'profile') renderProfileStats();
    if (viewName === 'social') refreshSocialHub();
  }

  document.getElementById('btn-open-friends-section').onclick = () => switchLobbyView('friends');
  document.getElementById('btn-open-offline-section').onclick = () => switchLobbyView('offline');
  document.getElementById('btn-header-profile').onclick = () => switchLobbyView('profile');
  document.getElementById('btn-profile-open-ranks').onclick = () => switchLobbyView('ranks');

  document.querySelectorAll('[data-nav-back]').forEach(btn => {
    btn.onclick = () => switchLobbyView(btn.dataset.navBack);
  });

  document.querySelectorAll('.bnav-btn[data-bnav]').forEach(btn => {
    btn.onclick = () => switchLobbyView(btn.dataset.bnav);
  });

  document.getElementById('btn-nav-shop').onclick = () => openShopModal('strikers');
  document.getElementById('btn-header-settings').onclick = () => openSettingsModal();

  let selectedBotDifficulty = 'pro';
  document.querySelectorAll('#bot-diff-selector .diff-card').forEach(card => {
    card.onclick = () => {
      document.querySelectorAll('#bot-diff-selector .diff-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      selectedBotDifficulty = card.dataset.diff;
    };
  });

  // ==========================================
  // 2. IN-GAME MODAL, INVITE & TOAST SYSTEM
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

  function showInviteModal({ title, message, showDecisionButtons }) {
    document.getElementById('invite-modal-title').textContent = title;
    document.getElementById('invite-modal-msg').textContent = message;
    document.getElementById('invite-action-btns').classList.toggle('hidden', !showDecisionButtons);
    document.getElementById('invite-wait-btns').classList.toggle('hidden', showDecisionButtons);
    document.getElementById('invite-modal').classList.remove('hidden');
  }

  function hideInviteModal() {
    document.getElementById('invite-modal').classList.add('hidden');
  }

  document.getElementById('btn-close-in-game-modal').onclick = () => {
    document.getElementById('in-game-modal').classList.add('hidden');
  };

  // ==========================================
  // 3. PROFILE & PERSISTENT SESSION DATABASE
  // ==========================================
  const SESSION_STORAGE_KEY = 'carrom_pro_session';
  const GUEST_STORAGE_KEY = 'carrom_pro_guest';
  const ACTIVE_MODE_KEY = 'carrom_pro_active_mode';

  let profile = {
    isGuest: true,
    uniqueId: generateUniquePlayerId(),
    email: '',
    displayName: 'Guest',
    salt: '',
    passwordHash: '',
    coins: 500,
    xp: 0,
    wins: 0,
    matches: 0,
    pucksSunk: 0,
    queensCovered: 0,
    bestStreak: 0,
    currentWinStreak: 0,
    unlocked: ['ivory'],
    equipped: 'ivory',
    unlockedPucks: ['classic_wood'],
    equippedPuck: 'classic_wood'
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
    const checks = {
      length: pw.length >= 8,
      upper: /[A-Z]/.test(pw),
      lower: /[a-z]/.test(pw),
      number: /[0-9]/.test(pw),
      symbol: /[^A-Za-z0-9]/.test(pw)
    };
    const score = Object.values(checks).filter(Boolean).length;
    return { score, valid: score === 5, checks };
  }

  function setDbStatus(text, isOnline) {
    const pill = document.getElementById('db-sync-pill');
    if (!pill) return;
    pill.textContent = text;
    pill.classList.toggle('offline', !isOnline);
  }

  function getRankTitle(level) {
    if (level >= 20) return 'CARROM EMPEROR';
    if (level >= 12) return 'GRANDMASTER';
    if (level >= 7) return 'TOURNAMENT PRO';
    if (level >= 3) return 'CLUB CONTENDER';
    return 'ROOKIE STRIKER';
  }

  function renderProfileStats() {
    const level = Math.floor((profile.xp || 0) / 300) + 1;
    const xpInLevel = (profile.xp || 0) % 300;
    const matches = profile.matches || 0;
    const wins = profile.wins || 0;
    const losses = Math.max(0, matches - wins);
    const winRate = matches > 0 ? Math.round((wins / matches) * 100) : 0;

    document.getElementById('prof-display-name').textContent = profile.displayName;
    document.getElementById('prof-email-sub').textContent = profile.isGuest
      ? 'Guest Profile (Link Gmail in Settings to add friends)'
      : profile.email;
    document.getElementById('prof-unique-id').textContent = profile.uniqueId;

    document.getElementById('prof-rank-title').textContent = `LEVEL ${level} • ${getRankTitle(level)}`;
    document.getElementById('prof-xp-numbers').textContent = `${xpInLevel} / 300 XP`;
    document.getElementById('prof-xp-fill').style.width = `${Math.round((xpInLevel / 300) * 100)}%`;

    document.getElementById('stat-matches').textContent = matches;
    document.getElementById('stat-wins').textContent = wins;
    document.getElementById('stat-losses').textContent = losses;
    document.getElementById('stat-winrate').textContent = `${winRate}%`;
    document.getElementById('stat-pucks').textContent = profile.pucksSunk || 0;
    document.getElementById('stat-queens').textContent = profile.queensCovered || 0;
    document.getElementById('stat-best-streak').textContent = profile.bestStreak || 0;
    document.getElementById('stat-cur-streak').textContent = `${profile.currentWinStreak || 0} 🔥`;

    document.getElementById('prof-equipped-striker').textContent = getActiveStrikerObj(profile.equipped).name;
    document.getElementById('prof-equipped-pucks').textContent = getActivePuckSetObj(profile.equippedPuck).name;
  }

  function updateAccountUI() {
    if (!profile.uniqueId) {
      profile.uniqueId = generateUniquePlayerId(profile.displayName);
    }
    const level = Math.floor((profile.xp || 0) / 300) + 1;
    document.getElementById('ui-level').textContent = level;
    document.getElementById('ui-coins').textContent = profile.coins;
    const shopCoins = document.getElementById('shop-coins-display');
    if (shopCoins) shopCoins.textContent = profile.coins;

    document.getElementById('header-player-name').textContent = profile.displayName;
    document.getElementById('header-player-uid').textContent = `ID: ${profile.uniqueId}`;
    document.getElementById('social-my-uid').textContent = profile.uniqueId;
    renderProfileStats();
  }

  function persistLocalSessionCache() {
    try {
      if (profile.isGuest) {
        localStorage.setItem(ACTIVE_MODE_KEY, 'guest');
        localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(profile));
      } else {
        localStorage.setItem(ACTIVE_MODE_KEY, 'cloud');
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
          username: profile.displayName,
          passwordHash: profile.passwordHash,
          cachedProfile: profile
        }));
      }
    } catch (_) {}
  }

  async function saveProfile() {
    updateAccountUI();
    persistLocalSessionCache();

    if (profile.isGuest) {
      setDbStatus('👤 GUEST MODE', false);
      return;
    }

    const key = getPlayerKey(profile.displayName);
    setDbStatus('⏳ SAVING...', true);
    try {
      const payload = {
        uniqueId: profile.uniqueId,
        displayName: profile.displayName,
        email: profile.email,
        salt: profile.salt,
        passwordHash: profile.passwordHash,
        coins: profile.coins,
        xp: profile.xp,
        wins: profile.wins || 0,
        matches: profile.matches || 0,
        pucksSunk: profile.pucksSunk || 0,
        queensCovered: profile.queensCovered || 0,
        bestStreak: profile.bestStreak || 0,
        currentWinStreak: profile.currentWinStreak || 0,
        unlocked: profile.unlocked,
        equipped: profile.equipped,
        unlockedPucks: profile.unlockedPucks,
        equippedPuck: profile.equippedPuck,
        updatedAt: Date.now()
      };

      const res = await fetch(`${FIREBASE_DB_URL}/players/${key}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Firebase write error');

      const indexWrites = [
        fetch(`${FIREBASE_DB_URL}/idLookup/${profile.uniqueId}.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key, displayName: profile.displayName, uniqueId: profile.uniqueId })
        })
      ];

      if (profile.email) {
        indexWrites.push(
          fetch(`${FIREBASE_DB_URL}/emailLookup/${encodeEmailKey(profile.email)}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key, displayName: profile.displayName })
          })
        );
      }

      await Promise.all(indexWrites).catch(() => {});
      setDbStatus('☁️ CLOUD SYNCED', true);
    } catch (_) {
      setDbStatus('⚠️ OFFLINE CACHE', false);
    }
  }

  function copyMyUniqueId() {
    navigator.clipboard?.writeText(profile.uniqueId);
    showFloatingToast(`Copied ID: ${profile.uniqueId}`);
  }

  document.getElementById('btn-copy-uid-social').onclick = copyMyUniqueId;
  document.getElementById('btn-copy-uid-profile').onclick = copyMyUniqueId;

  // ==========================================
  // 4. FRIENDS SYSTEM & DIRECT CHALLENGE INVITES
  // ==========================================
  let socialPollTimer = null;
  let handledIncomingChallengeTs = 0;
  let pendingIncomingChallenge = null;

  async function resolveTargetPlayer(rawQuery) {
    const cleaned = rawQuery.trim();
    if (!cleaned) return null;

    let normalizedId = cleaned.toUpperCase();
    if (/^[A-Z0-9]{6}$/.test(normalizedId)) normalizedId = `CP-${normalizedId}`;

    if (/^CP-[A-Z0-9]{6}$/.test(normalizedId)) {
      const idxRes = await fetch(`${FIREBASE_DB_URL}/idLookup/${normalizedId}.json`);
      const idxData = idxRes.ok ? await idxRes.json() : null;
      if (idxData && idxData.key) {
        const pRes = await fetch(`${FIREBASE_DB_URL}/players/${idxData.key}.json`);
        const pData = pRes.ok ? await pRes.json() : null;
        if (pData) return { key: idxData.key, uniqueId: normalizedId, ...pData };
      }
    }

    const directKey = getPlayerKey(cleaned);
    const dRes = await fetch(`${FIREBASE_DB_URL}/players/${directKey}.json`);
    const dData = dRes.ok ? await dRes.json() : null;
    if (dData && dData.displayName) {
      return {
        key: directKey,
        uniqueId: dData.uniqueId || generateUniquePlayerId(dData.displayName),
        ...dData
      };
    }

    return null;
  }

  document.getElementById('btn-send-friend-req').onclick = async () => {
    if (profile.isGuest) {
      return showGameAlert(
        'CLOUD ACCOUNT REQUIRED',
        'Link your Gmail in Settings (⚙️) to add friends by Unique ID and send challenges!',
        '👥'
      );
    }

    const inputEl = document.getElementById('friend-search-input');
    const query = inputEl.value.trim();
    if (!query) return showFloatingToast('Enter a Unique ID or Player Tag');

    const btn = document.getElementById('btn-send-friend-req');
    btn.disabled = true;
    btn.textContent = '...';

    try {
      const target = await resolveTargetPlayer(query);
      if (!target) {
        return showGameAlert('PLAYER NOT FOUND', `No player found matching "${query}". Check the Unique ID.`, '🔍');
      }

      const myKey = getPlayerKey(profile.displayName);
      if (target.key === myKey) {
        return showFloatingToast('You cannot add yourself');
      }

      const existingRes = await fetch(`${FIREBASE_DB_URL}/social/${myKey}/friends/${target.key}.json`);
      const existing = existingRes.ok ? await existingRes.json() : null;
      if (existing) {
        return showFloatingToast(`${target.displayName} is already your friend!`);
      }

      await fetch(`${FIREBASE_DB_URL}/social/${target.key}/requests/${myKey}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromKey: myKey,
          fromName: profile.displayName,
          fromUid: profile.uniqueId,
          sentAt: Date.now()
        })
      });

      inputEl.value = '';
      window.sfx.playPocket(false);
      showFloatingToast(`Friend request sent to ${target.displayName}!`);
    } catch (_) {
      showGameAlert('NETWORK ERROR', 'Unable to send friend request right now.', '📡');
    } finally {
      btn.disabled = false;
      btn.textContent = 'ADD';
    }
  };

  async function acceptFriendRequest(req) {
    if (profile.isGuest) return;
    const myKey = getPlayerKey(profile.displayName);

    await Promise.all([
      fetch(`${FIREBASE_DB_URL}/social/${myKey}/friends/${req.fromKey}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: req.fromKey,
          displayName: req.fromName,
          uniqueId: req.fromUid || generateUniquePlayerId(req.fromName),
          addedAt: Date.now()
        })
      }),
      fetch(`${FIREBASE_DB_URL}/social/${req.fromKey}/friends/${myKey}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: myKey,
          displayName: profile.displayName,
          uniqueId: profile.uniqueId,
          addedAt: Date.now()
        })
      }),
      fetch(`${FIREBASE_DB_URL}/social/${myKey}/requests/${req.fromKey}.json`, {
        method: 'DELETE'
      })
    ]);

    window.sfx.playPocket(true);
    showFloatingToast(`You & ${req.fromName} are now friends!`);
    refreshSocialHub();
  }

  async function declineFriendRequest(fromKey) {
    if (profile.isGuest) return;
    const myKey = getPlayerKey(profile.displayName);
    await fetch(`${FIREBASE_DB_URL}/social/${myKey}/requests/${fromKey}.json`, { method: 'DELETE' });
    showFloatingToast('Request declined');
    refreshSocialHub();
  }

  async function removeFriend(friendKey, friendName) {
    if (profile.isGuest) return;
    const myKey = getPlayerKey(profile.displayName);
    await Promise.all([
      fetch(`${FIREBASE_DB_URL}/social/${myKey}/friends/${friendKey}.json`, { method: 'DELETE' }),
      fetch(`${FIREBASE_DB_URL}/social/${friendKey}/friends/${myKey}.json`, { method: 'DELETE' })
    ]);
    showFloatingToast(`Removed ${friendName}`);
    refreshSocialHub();
  }

  async function challengeFriendDirectly(friend) {
    if (profile.isGuest) return;
    cleanupRoom(true);
    const code = generateRoomCode();

    showInviteModal({
      title: `CHALLENGING ${friend.displayName.toUpperCase()}...`,
      message: `Creating Room ${code} and sending live invite to ${friend.displayName} (${friend.uniqueId})...`,
      showDecisionButtons: false
    });

    try {
      await fetch(`${FIREBASE_DB_URL}/rooms/${code}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'waiting',
          ruleset: selectedRuleset,
          p1Name: profile.displayName,
          p1Striker: profile.equipped,
          p1Puck: profile.equippedPuck,
          createdAt: Date.now()
        })
      });

      connectRoomStream(code, true);

      await fetch(`${FIREBASE_DB_URL}/social/${friend.key}/challenge.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomCode: code,
          fromKey: getPlayerKey(profile.displayName),
          fromName: profile.displayName,
          fromUid: profile.uniqueId,
          ruleset: selectedRuleset,
          ts: Date.now()
        })
      });
    } catch (_) {
      cleanupRoom(true);
      showGameAlert('CHALLENGE FAILED', 'Could not reach friend. Try again.', '📡');
    }
  }

  async function refreshSocialHub() {
    const reqCard = document.getElementById('friend-requests-card');
    const reqList = document.getElementById('friend-requests-list');
    const friendsList = document.getElementById('friends-list');
    const navDot = document.getElementById('nav-friend-badge');

    if (profile.isGuest) {
      reqCard.classList.add('hidden');
      navDot.classList.add('hidden');
      document.getElementById('friends-count-pill').textContent = '0';
      friendsList.innerHTML = '<div class="lb-empty">Guest Mode: Link Gmail in Settings (⚙️) to add friends & send 1v1 invites!</div>';
      return;
    }

    const myKey = getPlayerKey(profile.displayName);
    try {
      const res = await fetch(`${FIREBASE_DB_URL}/social/${myKey}.json`);
      const socialData = res.ok ? (await res.json()) || {} : {};

      const requests = Object.values(socialData.requests || {}).filter(r => r && r.fromKey);
      document.getElementById('req-count-pill').textContent = requests.length;
      navDot.classList.toggle('hidden', requests.length === 0);

      if (requests.length > 0) {
        reqCard.classList.remove('hidden');
        reqList.innerHTML = '';
        requests.forEach(req => {
          const row = document.createElement('div');
          row.className = 'friend-row';
          row.innerHTML = `
            <div class="friend-meta">
              <strong>${req.fromName}</strong>
              <span>ID: ${req.fromUid || 'CP-PLAYER'}</span>
            </div>
            <div class="friend-actions">
              <button type="button" class="mini-btn" style="background:var(--emerald);color:#090d16">ACCEPT</button>
              <button type="button" class="mini-btn danger-mini">✕</button>
            </div>
          `;
          const [accBtn, decBtn] = row.querySelectorAll('button');
          accBtn.onclick = () => acceptFriendRequest(req);
          decBtn.onclick = () => declineFriendRequest(req.fromKey);
          reqList.appendChild(row);
        });
      } else {
        reqCard.classList.add('hidden');
      }

      const friends = Object.values(socialData.friends || {}).filter(f => f && f.key);
      document.getElementById('friends-count-pill').textContent = friends.length;

      if (friends.length === 0) {
        friendsList.innerHTML = '<div class="lb-empty">No friends added yet. Share your Unique ID above!</div>';
      } else {
        friendsList.innerHTML = '';
        friends.forEach(f => {
          const row = document.createElement('div');
          row.className = 'friend-row';
          row.innerHTML = `
            <div class="friend-meta">
              <strong>${f.displayName}</strong>
              <span>ID: ${f.uniqueId || 'CP-PLAYER'}</span>
            </div>
            <div class="friend-actions">
              <button type="button" class="challenge-btn">⚔️ PLAY</button>
              <button type="button" class="mini-btn danger-mini" title="Remove Friend">✕</button>
            </div>
          `;
          const [playBtn, remBtn] = row.querySelectorAll('button');
          playBtn.onclick = () => challengeFriendDirectly(f);
          remBtn.onclick = () => removeFriend(f.key, f.displayName);
          friendsList.appendChild(row);
        });
      }

      const ch = socialData.challenge;
      if (
        ch &&
        ch.roomCode &&
        ch.ts &&
        ch.ts > handledIncomingChallengeTs &&
        Date.now() - ch.ts < 45000 &&
        !screens.game.classList.contains('active')
      ) {
        handledIncomingChallengeTs = ch.ts;
        pendingIncomingChallenge = ch;
        window.sfx.playInviteChime();
        showInviteModal({
          title: 'FRIEND CHALLENGE!',
          message: `${ch.fromName} (${ch.fromUid}) challenged you to a ${(ch.ruleset || 'classic').toUpperCase()} match!`,
          showDecisionButtons: true
        });
      }
    } catch (_) {}
  }

  function startSocialListener() {
    if (socialPollTimer) clearInterval(socialPollTimer);
    refreshSocialHub();
    socialPollTimer = setInterval(() => {
      if (!profile.isGuest && screens.menu.classList.contains('active')) {
        refreshSocialHub();
      }
    }, 3500);
  }

  document.getElementById('btn-refresh-friends').onclick = () => {
    refreshSocialHub();
    showFloatingToast('Friends list synced');
  };

  async function fetchLeaderboard() {
    const list = document.getElementById('leaderboard-list');
    if (!list) return;

    try {
      const queryUrl = `${FIREBASE_DB_URL}/players.json?orderBy=${encodeURIComponent('"xp"')}&limitToLast=15`;
      let res = await fetch(queryUrl);
      if (!res.ok) {
        res = await fetch(`${FIREBASE_DB_URL}/players.json`);
      }
      if (!res.ok) throw new Error('Leaderboard fetch error');
      const all = await res.json();
      if (!all) {
        list.innerHTML = '<div class="lb-empty">No cloud players yet. Be the first!</div>';
        return;
      }

      const sorted = Object.values(all)
        .filter(p => p && p.displayName)
        .sort((a, b) => (b.xp || 0) - (a.xp || 0))
        .slice(0, 15);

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
    startSocialListener();
    switchLobbyView('home');
    showScreen('menu');
  }

  // ==========================================
  // 5. INDEXED AUTHENTICATION & AUTO-RESTORE
  // ==========================================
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
    fill.style.width = `${(score / 5) * 100}%`;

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

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showAuthError('Enter a valid Gmail/email address.');
      if (!/^[a-zA-Z0-9_-]{3,16}$/.test(rawUser)) return showAuthError('Player Tag must be 3–16 characters.');
      if (!evaluatePasswordStrength(rawPass).valid) return showAuthError('Use 8+ chars with upper, lower, number & symbol.');
      if (rawPass !== confirmPass) return showAuthError('Passwords do not match.');

      submitBtn.disabled = true;
      submitBtn.textContent = 'CREATING ACCOUNT...';

      try {
        const key = getPlayerKey(rawUser);
        const emailKey = encodeEmailKey(email);

        const [tagRes, emailRes] = await Promise.all([
          fetch(`${FIREBASE_DB_URL}/players/${key}.json`),
          fetch(`${FIREBASE_DB_URL}/emailLookup/${emailKey}.json`)
        ]);

        if (!tagRes.ok) throw new Error('Database unreachable.');
        const existingTag = await tagRes.json();
        const existingEmail = emailRes.ok ? await emailRes.json() : null;

        if (existingTag && existingTag.passwordHash) {
          return showAuthError('That Player Tag is already registered.');
        }
        if (existingEmail && existingEmail.key) {
          return showAuthError('Gmail/Email already registered. Switch to SIGN IN.');
        }

        const salt = generateSaltHex();
        const passHash = await derivePasswordHash(rawPass, salt);
        const uniqueId = generateUniquePlayerId(rawUser + '_' + Date.now());

        profile = {
          isGuest: false,
          uniqueId,
          email,
          displayName: rawUser,
          salt,
          passwordHash: passHash,
          coins: 500,
          xp: 0,
          wins: 0,
          matches: 0,
          pucksSunk: 0,
          queensCovered: 0,
          bestStreak: 0,
          currentWinStreak: 0,
          unlocked: ['ivory'],
          equipped: 'ivory',
          unlockedPucks: ['classic_wood'],
          equippedPuck: 'classic_wood'
        };

        await saveProfile();
        enterLobby();
      } catch (err) {
        showAuthError(err.message || 'Registration failed.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = prevLabel;
      }
    } else {
      const loginId = document.getElementById('auth-login-id').value.trim();
      if (!loginId || !rawPass) return showAuthError('Enter your credentials.');

      submitBtn.disabled = true;
      submitBtn.textContent = 'AUTHENTICATING...';

      try {
        let targetKey = getPlayerKey(loginId);
        if (loginId.includes('@')) {
          const idxRes = await fetch(`${FIREBASE_DB_URL}/emailLookup/${encodeEmailKey(loginId)}.json`);
          const idxData = idxRes.ok ? await idxRes.json() : null;
          if (!idxData || !idxData.key) {
            return showAuthError('No account linked to that Gmail.');
          }
          targetKey = idxData.key;
        }

        const res = await fetch(`${FIREBASE_DB_URL}/players/${targetKey}.json`);
        if (!res.ok) throw new Error('Database unreachable.');
        const account = await res.json();

        if (!account || !account.passwordHash || !account.salt) {
          return showAuthError('Account not found.');
        }

        const computedHash = await derivePasswordHash(rawPass, account.salt);
        if (computedHash !== account.passwordHash) {
          return showAuthError('Invalid password.');
        }

        profile = {
          isGuest: false,
          uniqueId: account.uniqueId || generateUniquePlayerId(account.displayName),
          email: account.email || '',
          displayName: account.displayName,
          salt: account.salt,
          passwordHash: account.passwordHash,
          coins: typeof account.coins === 'number' ? account.coins : 500,
          xp: account.xp || 0,
          wins: account.wins || 0,
          matches: account.matches || 0,
          pucksSunk: account.pucksSunk || 0,
          queensCovered: account.queensCovered || 0,
          bestStreak: account.bestStreak || 0,
          currentWinStreak: account.currentWinStreak || 0,
          unlocked: Array.isArray(account.unlocked) ? account.unlocked : ['ivory'],
          equipped: account.equipped || 'ivory',
          unlockedPucks: Array.isArray(account.unlockedPucks) ? account.unlockedPucks : ['classic_wood'],
          equippedPuck: account.equippedPuck || 'classic_wood'
        };

        await saveProfile();
        enterLobby();
      } catch (err) {
        showAuthError(err.message || 'Sign in failed.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = prevLabel;
      }
    }
  });

  function restoreGuestFromStorage() {
    try {
      const savedGuest = JSON.parse(localStorage.getItem(GUEST_STORAGE_KEY) || 'null');
      if (savedGuest && typeof savedGuest.coins === 'number') {
        profile = {
          uniqueId: savedGuest.uniqueId || generateUniquePlayerId(savedGuest.displayName),
          pucksSunk: 0,
          queensCovered: 0,
          bestStreak: 0,
          currentWinStreak: 0,
          unlockedPucks: ['classic_wood'],
          equippedPuck: 'classic_wood',
          ...savedGuest,
          isGuest: true
        };
        setDbStatus('👤 GUEST MODE', false);
        return true;
      }
    } catch (_) {}
    return false;
  }

  document.getElementById('btn-guest-mode').onclick = () => {
    window.sfx.init();
    if (!restoreGuestFromStorage()) {
      const guestNum = Math.floor(100 + Math.random() * 899);
      const guestName = `Guest_${guestNum}`;
      profile = {
        isGuest: true,
        uniqueId: generateUniquePlayerId(guestName),
        email: '',
        displayName: guestName,
        salt: '',
        passwordHash: '',
        coins: 500,
        xp: 0,
        wins: 0,
        matches: 0,
        pucksSunk: 0,
        queensCovered: 0,
        bestStreak: 0,
        currentWinStreak: 0,
        unlocked: ['ivory'],
        equipped: 'ivory',
        unlockedPucks: ['classic_wood'],
        equippedPuck: 'classic_wood'
      };
    }
    persistLocalSessionCache();
    setDbStatus('👤 GUEST MODE', false);
    enterLobby();
  };

  function performLogout() {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(ACTIVE_MODE_KEY);
    } catch (_) {}
    if (socialPollTimer) clearInterval(socialPollTimer);
    cleanupRoom(true);
    document.getElementById('settings-modal').classList.add('hidden');
    document.getElementById('shop-modal').classList.add('hidden');
    clearAuthError();
    passInput.value = '';
    showScreen('auth');
    showFloatingToast('Signed out');
  }

  function hydrateCloudProfile(data, fallbackName) {
    profile = {
      isGuest: false,
      uniqueId: data.uniqueId || generateUniquePlayerId(data.displayName || fallbackName),
      email: data.email || '',
      displayName: data.displayName || fallbackName,
      salt: data.salt || '',
      passwordHash: data.passwordHash,
      coins: typeof data.coins === 'number' ? data.coins : 500,
      xp: data.xp || 0,
      wins: data.wins || 0,
      matches: data.matches || 0,
      pucksSunk: data.pucksSunk || 0,
      queensCovered: data.queensCovered || 0,
      bestStreak: data.bestStreak || 0,
      currentWinStreak: data.currentWinStreak || 0,
      unlocked: Array.isArray(data.unlocked) ? data.unlocked : ['ivory'],
      equipped: data.equipped || 'ivory',
      unlockedPucks: Array.isArray(data.unlockedPucks) ? data.unlockedPucks : ['classic_wood'],
      equippedPuck: data.equippedPuck || 'classic_wood'
    };
    persistLocalSessionCache();
  }

  async function tryRestoreSavedSession() {
    let activeMode = '';
    let saved = null;
    try {
      activeMode = localStorage.getItem(ACTIVE_MODE_KEY) || '';
      saved = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || 'null');
    } catch (_) {}

    // 1. Restore Guest session immediately if user was playing as Guest
    if (activeMode === 'guest' && restoreGuestFromStorage()) {
      return true;
    }

    // 2. Restore Cloud Account session (with offline/timeout fallback to cached profile)
    if (saved && saved.username && saved.passwordHash) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3200);
        const res = await fetch(`${FIREBASE_DB_URL}/players/${getPlayerKey(saved.username)}.json`, {
          signal: controller.signal
        });
        clearTimeout(timeout);
        if (res.ok) {
          const data = await res.json();
          if (data && data.passwordHash === saved.passwordHash) {
            hydrateCloudProfile(data, saved.username);
            setDbStatus('☁️ CLOUD SYNCED', true);
            return true;
          }
        }
      } catch (_) {}

      // Network slow or offline? Use cached cloud profile so refresh never logs you out
      if (saved.cachedProfile && saved.cachedProfile.passwordHash === saved.passwordHash) {
        hydrateCloudProfile(saved.cachedProfile, saved.username);
        setDbStatus('⚠️ OFFLINE CACHE', false);
        return true;
      }
    }

    // 3. Fallback to saved Guest profile if present
    if (restoreGuestFromStorage()) {
      return true;
    }

    return false;
  }

  // ==========================================
  // 6. SHOP SYSTEM
  // ==========================================
  let currentShopTab = 'strikers';

  function getActiveStrikerObj(id) {
    return STRIKERS.find(s => s.id === id) || STRIKERS[0];
  }

  function getActivePuckSetObj(id) {
    const targetId = id || (state && state.arenaPuckSet) || profile.equippedPuck;
    return PUCK_SETS.find(p => p.id === targetId) || PUCK_SETS[0];
  }

  function openShopModal(defaultTab = 'strikers') {
    window.sfx.init();
    currentShopTab = defaultTab;
    document.querySelectorAll('.shop-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.shopTab === currentShopTab);
    });
    document.getElementById('shop-coins-display').textContent = profile.coins;
    renderShopItems();
    document.getElementById('shop-modal').classList.remove('hidden');
  }

  function renderShopItems() {
    const grid = document.getElementById('shop-items-grid');
    document.getElementById('shop-coins-display').textContent = profile.coins;
    grid.innerHTML = '';

    if (currentShopTab === 'strikers') {
      STRIKERS.forEach(s => {
        const unlocked = profile.unlocked.includes(s.id);
        const equipped = profile.equipped === s.id;
        const card = document.createElement('div');
        card.className = `shop-item-card ${equipped ? 'equipped' : ''}`;
        card.innerHTML = `
          <div>
            <div class="striker-preview" style="background:${s.color}; border-color:${s.rim}; box-shadow:0 0 16px ${s.trail}"></div>
            <h4 style="margin-top:8px">${s.name}</h4>
            <div class="shop-item-perk">${s.perk}</div>
          </div>
          <div>
            <div class="stat-bar-row">
              <span>AIM LENGTH (${s.aimRange}px)</span>
              <div class="stat-track"><div class="stat-fill" style="width:${s.aimPct}%"></div></div>
            </div>
            <div class="stat-bar-row" style="margin-top:5px">
              <span>STRIKE FORCE</span>
              <div class="stat-track"><div class="stat-fill" style="width:${s.powerPct}%"></div></div>
            </div>
          </div>
          <button type="button" class="shop-action-btn ${equipped ? 'is-equipped' : unlocked ? 'is-select' : 'is-buy'}">
            ${equipped ? '✓ EQUIPPED' : unlocked ? 'EQUIP STRIKER' : `BUY • 🪙 ${s.cost}`}
          </button>
        `;

        card.querySelector('button').onclick = () => {
          window.sfx.init();
          if (unlocked) {
            profile.equipped = s.id;
            if (state.striker && (state.mode !== 'online' || state.myRole === 1)) {
              state.p1Striker = s.id;
              if (state.turn === 1) state.striker.skin = s;
            } else if (state.striker && state.mode === 'online' && state.myRole === 2) {
              state.p2Striker = s.id;
              if (state.turn === 2) state.striker.skin = s;
            }
            saveProfile();
            renderShopItems();
            showFloatingToast(`Equipped ${s.name}`);
          } else if (profile.coins >= s.cost) {
            profile.coins -= s.cost;
            profile.unlocked.push(s.id);
            profile.equipped = s.id;
            if (state.striker) {
              if (state.mode === 'online' && state.myRole === 2) {
                state.p2Striker = s.id;
                if (state.turn === 2) state.striker.skin = s;
              } else {
                state.p1Striker = s.id;
                if (state.turn === 1) state.striker.skin = s;
              }
            }
            saveProfile();
            renderShopItems();
            window.sfx.playPocket(true);
            showFloatingToast(`Unlocked & Equipped ${s.name}!`);
          } else {
            showGameAlert(
              'INSUFFICIENT COINS',
              `You need ${s.cost - profile.coins} more coins to unlock ${s.name}. Win matches to earn more!`,
              '🪙'
            );
          }
        };

        grid.appendChild(card);
      });
    } else {
      PUCK_SETS.forEach(p => {
        const unlocked = profile.unlockedPucks.includes(p.id);
        const equipped = profile.equippedPuck === p.id;
        const card = document.createElement('div');
        card.className = `shop-item-card ${equipped ? 'equipped' : ''}`;
        card.innerHTML = `
          <div>
            <div class="puck-trio-preview">
              <div class="mini-puck-dot" style="background:radial-gradient(circle at 30% 30%, ${p.whiteTop}, ${p.whiteBot})"></div>
              <div class="mini-puck-dot" style="background:radial-gradient(circle at 30% 30%, ${p.queenTop}, ${p.queenBot}); border-color:#fde047"></div>
              <div class="mini-puck-dot" style="background:radial-gradient(circle at 30% 30%, ${p.blackTop}, ${p.blackBot})"></div>
            </div>
            <h4 style="margin-top:8px">${p.name}</h4>
            <div class="shop-item-perk">${p.perk}</div>
          </div>
          <button type="button" class="shop-action-btn ${equipped ? 'is-equipped' : unlocked ? 'is-select' : 'is-buy'}">
            ${equipped ? '✓ EQUIPPED' : unlocked ? 'EQUIP PUCKS' : `BUY • 🪙 ${p.cost}`}
          </button>
        `;

        card.querySelector('button').onclick = () => {
          window.sfx.init();
          if (unlocked) {
            profile.equippedPuck = p.id;
            state.arenaPuckSet = p.id;
            saveProfile();
            renderShopItems();
            showFloatingToast(`Equipped ${p.name} Pucks`);
          } else if (profile.coins >= p.cost) {
            profile.coins -= p.cost;
            profile.unlockedPucks.push(p.id);
            profile.equippedPuck = p.id;
            state.arenaPuckSet = p.id;
            saveProfile();
            renderShopItems();
            window.sfx.playPocket(true);
            showFloatingToast(`Unlocked & Equipped ${p.name} Pucks!`);
          } else {
            showGameAlert(
              'INSUFFICIENT COINS',
              `You need ${p.cost - profile.coins} more coins to unlock ${p.name}.`,
              '🪙'
            );
          }
        };

        grid.appendChild(card);
      });
    }
  }

  document.querySelectorAll('.shop-tab').forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll('.shop-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentShopTab = tab.dataset.shopTab;
      renderShopItems();
    };
  });

  document.getElementById('btn-open-shop-game').onclick = () => openShopModal('strikers');
  document.getElementById('btn-close-shop').onclick = () => {
    document.getElementById('shop-modal').classList.add('hidden');
  };

  // ==========================================
  // 7. SETTINGS MODAL
  // ==========================================
  function openSettingsModal() {
    window.sfx.init();
    const soundBtn = document.getElementById('btn-setting-sound');
    soundBtn.textContent = window.sfx.enabled ? 'ON' : 'OFF';
    soundBtn.className = `toggle-pill ${window.sfx.enabled ? 'on' : 'off'}`;

    const gmailStatus = document.getElementById('setting-gmail-status');
    const guestConnectForm = document.getElementById('guest-connect-form');
    if (profile.isGuest) {
      gmailStatus.textContent = 'Guest Mode — Link Gmail to save coins & add friends';
      guestConnectForm.classList.remove('hidden');
    } else {
      gmailStatus.textContent = `Connected: ${profile.email} (${profile.displayName})`;
      guestConnectForm.classList.add('hidden');
    }

    document.getElementById('settings-modal').classList.remove('hidden');
  }

  document.getElementById('btn-close-settings').onclick = () => {
    document.getElementById('settings-modal').classList.add('hidden');
  };

  document.getElementById('btn-setting-sound').onclick = (e) => {
    const on = window.sfx.toggle();
    e.target.textContent = on ? 'ON' : 'OFF';
    e.target.className = `toggle-pill ${on ? 'on' : 'off'}`;
    showFloatingToast(on ? 'Sound Effects ON' : 'Sound Effects OFF');
  };

  document.getElementById('btn-connect-gmail').onclick = async () => {
    const email = document.getElementById('connect-gmail-input').value.trim().toLowerCase();
    const rawUser = document.getElementById('connect-tag-input').value.trim();
    const rawPass = document.getElementById('connect-pass-input').value;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return showGameAlert('INVALID GMAIL', 'Please enter a valid Gmail address.', '📧');
    }
    if (!/^[a-zA-Z0-9_-]{3,16}$/.test(rawUser)) {
      return showGameAlert('INVALID TAG', 'Player Tag must be 3–16 characters.', '🏷️');
    }
    if (!evaluatePasswordStrength(rawPass).valid) {
      return showGameAlert('WEAK PASSWORD', 'Use 8+ chars with Uppercase, Lowercase, Number & Symbol.', '🔒');
    }

    const btn = document.getElementById('btn-connect-gmail');
    btn.disabled = true;
    btn.textContent = 'LINKING GMAIL...';

    try {
      const key = getPlayerKey(rawUser);
      const emailKey = encodeEmailKey(email);
      const [tagRes, emailRes] = await Promise.all([
        fetch(`${FIREBASE_DB_URL}/players/${key}.json`),
        fetch(`${FIREBASE_DB_URL}/emailLookup/${emailKey}.json`)
      ]);

      const existingTag = tagRes.ok ? await tagRes.json() : null;
      const existingEmail = emailRes.ok ? await emailRes.json() : null;

      if (existingTag && existingTag.passwordHash) {
        return showGameAlert('TAG TAKEN', 'That Player Tag already exists. Pick another one.', '⚠️');
      }
      if (existingEmail && existingEmail.key) {
        return showGameAlert('GMAIL IN USE', 'This Gmail is already linked to another account.', '📧');
      }

      const salt = generateSaltHex();
      const passHash = await derivePasswordHash(rawPass, salt);

      profile = {
        ...profile,
        isGuest: false,
        email,
        displayName: rawUser,
        salt,
        passwordHash: passHash
      };
      localStorage.removeItem(GUEST_STORAGE_KEY);
      await saveProfile();
      openSettingsModal();
      refreshSocialHub();
      showFloatingToast(`Connected to ${email}!`);
    } catch (_) {
      showGameAlert('CONNECTION ERROR', 'Could not reach cloud server. Try again.', '📡');
    } finally {
      btn.disabled = false;
      btn.textContent = 'LINK GMAIL & SAVE CLOUD';
    }
  };

  document.getElementById('btn-settings-logout').onclick = performLogout;

  document.getElementById('btn-settings-delete').onclick = () => {
    document.getElementById('delete-confirm-msg').textContent = profile.isGuest
      ? 'This will erase your local Guest progress, coins, and unlocked items.'
      : `This will permanently delete ${profile.displayName} (${profile.email}) and all cloud progress.`;
    document.getElementById('delete-confirm-modal').classList.remove('hidden');
  };

  document.getElementById('btn-confirm-delete-no').onclick = () => {
    document.getElementById('delete-confirm-modal').classList.add('hidden');
  };

  document.getElementById('btn-confirm-delete-yes').onclick = async () => {
    const delBtn = document.getElementById('btn-confirm-delete-yes');
    delBtn.disabled = true;
    delBtn.textContent = 'DELETING...';

    try {
      if (!profile.isGuest) {
        const key = getPlayerKey(profile.displayName);
        const deletions = [
          fetch(`${FIREBASE_DB_URL}/players/${key}.json`, { method: 'DELETE' }),
          fetch(`${FIREBASE_DB_URL}/social/${key}.json`, { method: 'DELETE' }),
          fetch(`${FIREBASE_DB_URL}/idLookup/${profile.uniqueId}.json`, { method: 'DELETE' })
        ];
        if (profile.email) {
          deletions.push(fetch(`${FIREBASE_DB_URL}/emailLookup/${encodeEmailKey(profile.email)}.json`, { method: 'DELETE' }));
        }
        await Promise.all(deletions).catch(() => {});
      }
      localStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(GUEST_STORAGE_KEY);
      localStorage.removeItem(ACTIVE_MODE_KEY);
      if (socialPollTimer) clearInterval(socialPollTimer);
      cleanupRoom(true);

      profile = {
        isGuest: true,
        uniqueId: generateUniquePlayerId(),
        email: '',
        displayName: 'Guest',
        salt: '',
        passwordHash: '',
        coins: 500,
        xp: 0,
        wins: 0,
        matches: 0,
        pucksSunk: 0,
        queensCovered: 0,
        bestStreak: 0,
        currentWinStreak: 0,
        unlocked: ['ivory'],
        equipped: 'ivory',
        unlockedPucks: ['classic_wood'],
        equippedPuck: 'classic_wood'
      };

      document.getElementById('delete-confirm-modal').classList.add('hidden');
      document.getElementById('settings-modal').classList.add('hidden');
      passInput.value = '';
      showScreen('auth');
      showFloatingToast('Account permanently deleted');
    } finally {
      delBtn.disabled = false;
      delBtn.textContent = 'YES, DELETE';
    }
  };

  // ==========================================
  // 8. REALTIME MULTIPLAYER & PRIVATE ROOMS
  // ==========================================
  let activeRoomCode = null;
  let isRoomHost = false;
  let roomEventSource = null;
  let backupPollTimer = null;
  let localSeqCounter = 0;
  let lastAppliedSeq = 0;
  let lastAimPushMs = 0;
  let lastAimTimestamp = 0;
  let pendingRoomSnapshot = null;
  let invitePromptShownForGuest = '';
  let shotClockTimerId = null;
  let shotClockRemaining = ONLINE_TURN_SECONDS;

  function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  function startOnlineShotClock() {
    stopOnlineShotClock();
    if (state.mode !== 'online' || state.phase === 'gameover') return;

    const pill = document.getElementById('shotclock-pill');
    shotClockRemaining = ONLINE_TURN_SECONDS;
    pill.textContent = `⏱️ ${shotClockRemaining}s`;
    pill.classList.remove('hidden', 'urgent');

    shotClockTimerId = setInterval(() => {
      if (state.phase === 'gameover' || state.mode !== 'online') {
        stopOnlineShotClock();
        return;
      }
      if (state.phase === 'moving') return;

      shotClockRemaining--;
      pill.textContent = `⏱️ ${Math.max(0, shotClockRemaining)}s`;
      pill.classList.toggle('urgent', shotClockRemaining <= 7);

      if (shotClockRemaining <= 0) {
        stopOnlineShotClock();
        if (state.turn === state.myRole && state.phase === 'aim') {
          window.sfx.playFoul();
          state.turn = state.turn === 1 ? 2 : 1;
          state.streak = 1;
          resetStrikerForTurn();
          updateHUD();
          sendOrderedEvent({
            type: 'sync_state',
            turn: state.turn,
            queenState: state.queenState,
            coins: state.coins.map(c => ({ id: c.id, x: c.x, y: c.y, pocketed: c.pocketed }))
          });
          showToast('SHOT CLOCK EXPIRED — TURN PASSED');
          startOnlineShotClock();
        } else if (state.turn !== state.myRole) {
          state.turn = state.myRole;
          state.phase = 'aim';
          resetStrikerForTurn();
          updateHUD();
          sendOrderedEvent({
            type: 'sync_state',
            turn: state.myRole,
            queenState: state.queenState,
            coins: state.coins.map(c => ({ id: c.id, x: c.x, y: c.y, pocketed: c.pocketed }))
          });
          showToast('OPPONENT TIMED OUT — YOUR TURN!');
          startOnlineShotClock();
        }
      }
    }, 1000);
  }

  function stopOnlineShotClock() {
    if (shotClockTimerId) {
      clearInterval(shotClockTimerId);
      shotClockTimerId = null;
    }
    const pill = document.getElementById('shotclock-pill');
    if (pill) pill.classList.add('hidden');
  }

  function cleanupRoom(deleteRemote = true) {
    stopOnlineShotClock();
    if (roomEventSource) {
      roomEventSource.close();
      roomEventSource = null;
    }
    if (backupPollTimer) {
      clearInterval(backupPollTimer);
      backupPollTimer = null;
    }
    hideInviteModal();
    document.getElementById('room-status-box').classList.add('hidden');
    const roomHudPill = document.getElementById('room-code-hud-pill');
    if (roomHudPill) roomHudPill.classList.add('hidden');

    if (activeRoomCode && deleteRemote) {
      const codeToRemove = activeRoomCode;
      fetch(`${FIREBASE_DB_URL}/rooms/${codeToRemove}.json`, { method: 'DELETE' }).catch(() => {});
    }
    activeRoomCode = null;
    isRoomHost = false;
    localSeqCounter = 0;
    lastAppliedSeq = 0;
    lastAimTimestamp = 0;
    pendingRoomSnapshot = null;
    invitePromptShownForGuest = '';
    pendingIncomingChallenge = null;
  }

  function sendAimLive(x, drag) {
    if (!activeRoomCode || state.mode !== 'online') return;
    const now = performance.now();
    if (drag !== null && now - lastAimPushMs < 95) return;
    lastAimPushMs = now;
    fetch(`${FIREBASE_DB_URL}/rooms/${activeRoomCode}/aim.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senderRole: state.myRole, x, drag, ts: Date.now() })
    }).catch(() => {});
  }

  async function sendOrderedEvent(payload) {
    if (!activeRoomCode) return;
    localSeqCounter++;
    const seq = localSeqCounter;
    const packet = { ...payload, senderRole: state.myRole, seq, ts: Date.now() };
    try {
      await fetch(`${FIREBASE_DB_URL}/rooms/${activeRoomCode}/events/${seq}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(packet)
      });
    } catch (_) {}
  }

  function handleRoomSnapshot(room) {
    if (!activeRoomCode) return;

    if (!room) {
      const wasInGame = screens.game.classList.contains('active');
      const wasWaitingInvite = !document.getElementById('invite-modal').classList.contains('hidden');
      cleanupRoom(false);
      if (wasInGame && state.phase !== 'gameover') {
        document.getElementById('quit-confirm-modal').classList.add('hidden');
        showScreen('menu');
        showGameAlert('OPPONENT LEFT ROOM', 'Your opponent exited the private room.', '🚪');
      } else if (wasWaitingInvite) {
        showGameAlert('INVITATION DECLINED', 'The room host declined or closed the match request.', '❌');
      }
      return;
    }

    pendingRoomSnapshot = room;

    if (isRoomHost && room.status === 'requested' && !screens.game.classList.contains('active')) {
      const guestTag = room.p2Name || 'A Player';
      if (invitePromptShownForGuest !== guestTag) {
        invitePromptShownForGuest = guestTag;
        window.sfx.playInviteChime();
        showInviteModal({
          title: 'CHALLENGE INVITATION!',
          message: `${guestTag} wants to join Room ${activeRoomCode} (${(room.ruleset || 'classic').toUpperCase()}). Do you want to play?`,
          showDecisionButtons: true
        });
      }
      return;
    }

    if (!isRoomHost && room.status === 'rejected') {
      cleanupRoom(false);
      showGameAlert('REQUEST REJECTED', 'The host declined your match invitation.', '🚫');
      return;
    }

    if (room.status === 'playing' && !screens.game.classList.contains('active')) {
      hideInviteModal();
      startMatch({
        mode: 'online',
        ruleset: room.ruleset || 'classic',
        myRole: isRoomHost ? 1 : 2,
        p1Name: room.p1Name,
        p2Name: room.p2Name,
        p1Striker: room.p1Striker,
        p2Striker: room.p2Striker,
        arenaPuckSet: room.p1Puck || profile.equippedPuck
      });
    }

    if (room.aim && room.aim.senderRole !== state.myRole && room.aim.ts > lastAimTimestamp) {
      lastAimTimestamp = room.aim.ts;
      if (state.phase === 'aim' && state.turn !== state.myRole && state.striker) {
        state.striker.x = room.aim.x;
        state.remoteAim = room.aim.drag;
      }
    }

    if (room.events) {
      const seqKeys = Object.keys(room.events)
        .map(Number)
        .filter(n => !Number.isNaN(n) && n > lastAppliedSeq)
        .sort((a, b) => a - b);

      for (const seq of seqKeys) {
        const ev = room.events[seq];
        if (!ev) continue;
        lastAppliedSeq = Math.max(lastAppliedSeq, seq);
        if (ev.seq && ev.seq > localSeqCounter) localSeqCounter = ev.seq;

        if (ev.senderRole === state.myRole) continue;

        if (ev.type === 'take_shot') {
          launchStriker(ev.x, ev.y, ev.vx, ev.vy);
        } else if (ev.type === 'sync_state') {
          state.turn = ev.turn;
          state.queenState = ev.queenState;
          state.phase = 'aim';
          state.remoteAim = null;
          state.interactionMode = null;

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
          startOnlineShotClock();
          const activeName = state.turn === 1 ? state.p1Name : state.p2Name;
          showToast(state.turn === state.myRole ? 'YOUR TURN — DRAG STRIKER!' : `${activeName.toUpperCase()}'S TURN`);
        } else if (ev.type === 'emote') {
          showEmoteBubble(ev.emote);
        } else if (ev.type === 'forfeit') {
          if (state.phase !== 'gameover') {
            document.getElementById('quit-confirm-modal').classList.add('hidden');
            finishMatch(state.myRole, `${ev.fromName || 'Opponent'} forfeited the match!`);
          }
        } else if (ev.type === 'rematch') {
          document.getElementById('gameover-modal').classList.add('hidden');
          startMatch({
            mode: 'online',
            ruleset: state.ruleset,
            myRole: state.myRole,
            p1Name: state.p1Name,
            p2Name: state.p2Name,
            p1Striker: state.p1Striker,
            p2Striker: state.p2Striker,
            arenaPuckSet: state.arenaPuckSet
          });
        }
      }
    }
  }

  function connectRoomStream(code, hostFlag) {
    if (roomEventSource) roomEventSource.close();
    if (backupPollTimer) clearInterval(backupPollTimer);

    activeRoomCode = code;
    isRoomHost = hostFlag;
    localSeqCounter = 0;
    lastAppliedSeq = 0;
    lastAimTimestamp = 0;
    invitePromptShownForGuest = '';

    try {
      roomEventSource = new EventSource(`${FIREBASE_DB_URL}/rooms/${code}.json`);
      roomEventSource.addEventListener('put', (e) => {
        try {
          const payload = JSON.parse(e.data);
          if (payload.path === '/') {
            handleRoomSnapshot(payload.data);
          } else {
            fetch(`${FIREBASE_DB_URL}/rooms/${code}.json`)
              .then(r => r.ok ? r.json() : null)
              .then(full => { if (activeRoomCode === code) handleRoomSnapshot(full); })
              .catch(() => {});
          }
        } catch (_) {}
      });
      roomEventSource.addEventListener('patch', () => {
        fetch(`${FIREBASE_DB_URL}/rooms/${code}.json`)
          .then(r => r.ok ? r.json() : null)
          .then(full => { if (activeRoomCode === code) handleRoomSnapshot(full); })
          .catch(() => {});
      });
    } catch (_) {}

    backupPollTimer = setInterval(async () => {
      if (!activeRoomCode) return;
      try {
        const res = await fetch(`${FIREBASE_DB_URL}/rooms/${activeRoomCode}.json`);
        if (res.ok) handleRoomSnapshot(await res.json());
      } catch (_) {}
    }, 1600);
  }

  async function joinRoomByCode(rawCode, autoAcceptForFriend = false) {
    cleanupRoom();
    showInviteModal({
      title: 'CONNECTING TO ARENA...',
      message: `Joining Room ${rawCode}...`,
      showDecisionButtons: false
    });

    try {
      const res = await fetch(`${FIREBASE_DB_URL}/rooms/${rawCode}.json`);
      if (!res.ok) throw new Error('Database error');
      const room = await res.json();

      if (!room || room.status !== 'waiting') {
        hideInviteModal();
        return showGameAlert(
          'ROOM UNAVAILABLE',
          'Room expired or another player is already inside.',
          '🚫'
        );
      }

      if (autoAcceptForFriend) {
        const updatedRoom = {
          ...room,
          status: 'playing',
          p2Name: profile.displayName,
          p2Striker: profile.equipped,
          events: null,
          aim: null
        };
        await fetch(`${FIREBASE_DB_URL}/rooms/${rawCode}.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedRoom)
        });
        connectRoomStream(rawCode, false);
        hideInviteModal();
        startMatch({
          mode: 'online',
          ruleset: updatedRoom.ruleset || 'classic',
          myRole: 2,
          p1Name: updatedRoom.p1Name,
          p2Name: profile.displayName,
          p1Striker: updatedRoom.p1Striker,
          p2Striker: profile.equipped,
          arenaPuckSet: updatedRoom.p1Puck || profile.equippedPuck
        });
        return;
      }

      await fetch(`${FIREBASE_DB_URL}/rooms/${rawCode}.json`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'requested',
          p2Name: profile.displayName,
          p2Striker: profile.equipped
        })
      });

      showInviteModal({
        title: 'WAITING FOR HOST...',
        message: `Challenge sent to ${room.p1Name}! Waiting for them to accept or decline...`,
        showDecisionButtons: false
      });

      connectRoomStream(rawCode, false);
    } catch (_) {
      hideInviteModal();
      showGameAlert('CONNECTION ERROR', 'Unable to reach room. Check your internet connection.', '📡');
    }
  }

  document.getElementById('btn-accept-invite').onclick = async () => {
    if (pendingIncomingChallenge) {
      const ch = pendingIncomingChallenge;
      pendingIncomingChallenge = null;
      hideInviteModal();
      if (!profile.isGuest) {
        const myKey = getPlayerKey(profile.displayName);
        fetch(`${FIREBASE_DB_URL}/social/${myKey}/challenge.json`, { method: 'DELETE' }).catch(() => {});
      }
      await joinRoomByCode(ch.roomCode, true);
      return;
    }

    if (!activeRoomCode || !pendingRoomSnapshot) return;
    hideInviteModal();
    const updatedRoom = {
      ...pendingRoomSnapshot,
      status: 'playing',
      events: null,
      aim: null
    };
    await fetch(`${FIREBASE_DB_URL}/rooms/${activeRoomCode}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedRoom)
    });
    startMatch({
      mode: 'online',
      ruleset: updatedRoom.ruleset || 'classic',
      myRole: 1,
      p1Name: updatedRoom.p1Name,
      p2Name: updatedRoom.p2Name,
      p1Striker: updatedRoom.p1Striker,
      p2Striker: updatedRoom.p2Striker,
      arenaPuckSet: updatedRoom.p1Puck || profile.equippedPuck
    });
  };

  document.getElementById('btn-decline-invite').onclick = async () => {
    if (pendingIncomingChallenge) {
      pendingIncomingChallenge = null;
      hideInviteModal();
      if (!profile.isGuest) {
        const myKey = getPlayerKey(profile.displayName);
        fetch(`${FIREBASE_DB_URL}/social/${myKey}/challenge.json`, { method: 'DELETE' }).catch(() => {});
      }
      showFloatingToast('Friend challenge declined');
      return;
    }

    if (!activeRoomCode) return;
    hideInviteModal();
    invitePromptShownForGuest = '';
    await fetch(`${FIREBASE_DB_URL}/rooms/${activeRoomCode}.json`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'rejected' })
    }).catch(() => {});
    setTimeout(async () => {
      if (!activeRoomCode || !isRoomHost) return;
      await fetch(`${FIREBASE_DB_URL}/rooms/${activeRoomCode}.json`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'waiting', p2Name: null, p2Striker: null })
      }).catch(() => {});
    }, 1500);
    showFloatingToast('Invitation rejected');
  };

  document.getElementById('btn-cancel-invite').onclick = () => {
    cleanupRoom(true);
    showFloatingToast('Match request cancelled');
  };

  // ==========================================
  // 9. CANVAS & RESPONSIVE SIZING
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
    arenaPuckSet: 'classic_wood',
    coins: [],
    striker: null,
    queenState: 'board',
    streak: 1,
    blitzTime: 60,
    blitzTimerId: null,
    interactionMode: null,
    dragStart: null,
    dragCurrent: null,
    remoteAim: null,
    particles: [],
    pocketAnims: [],
    floatingTexts: [],
    shakeTime: 0,
    hitStopFrames: 0,
    shotPocketedOwn: false,
    shotPocketedQueen: false,
    shotFoul: false,
    matchPucksSunk: 0,
    matchQueenCovered: false,
    matchMaxStreak: 1
  };

  const screens = {
    loader: document.getElementById('loader-screen'),
    auth: document.getElementById('auth-screen'),
    menu: document.getElementById('menu-screen'),
    game: document.getElementById('game-screen')
  };

  function showScreen(name) {
    Object.values(screens).forEach(s => {
      if (s) s.classList.remove('active');
    });
    if (screens[name]) screens[name].classList.add('active');
    if (name === 'game') requestAnimationFrame(fitCanvasToStage);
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
      { pct: 70, text: 'VERIFYING SAVED SESSION...' },
      { pct: 100, text: 'ARENA READY!' }
    ];
    let pct = 0;
    let completed = false;
    const sessionPromise = tryRestoreSavedSession();

    const finishLoading = (restored) => {
      if (completed) return;
      completed = true;
      if (restored) enterLobby();
      else showScreen('auth');
    };

    const interval = setInterval(() => {
      pct += 5;
      if (bar) bar.style.width = `${Math.min(100, pct)}%`;
      const step = steps.find(s => pct <= s.pct);
      if (step && status) status.textContent = step.text;
      if (pct >= 100) {
        clearInterval(interval);
        sessionPromise
          .then((restored) => setTimeout(() => finishLoading(restored), 180))
          .catch(() => finishLoading(restoreGuestFromStorage()));
      }
    }, 65);

    // Failsafe: still restore cached/guest session if network stalls
    setTimeout(() => {
      clearInterval(interval);
      if (completed) return;
      let fallbackOk = false;
      try {
        const saved = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || 'null');
        if (saved && saved.cachedProfile && saved.cachedProfile.passwordHash === saved.passwordHash) {
          hydrateCloudProfile(saved.cachedProfile, saved.username);
          setDbStatus('⚠️ OFFLINE CACHE', false);
          fallbackOk = true;
        } else if (restoreGuestFromStorage()) {
          fallbackOk = true;
        }
      } catch (_) {}
      finishLoading(fallbackOk);
    }, 3400);
  }

  // ==========================================
  // 10. CARROM PHYSICS & RULES ENGINE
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
    while (whites.length > 9) whites.pop().type = 'black';
    while (blacks.length > 9) blacks.pop().type = 'white';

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
      skin: getActiveStrikerObj(strikerSkin)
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

  function startMatch({ mode, ruleset, difficulty, myRole, p1Name, p2Name, p1Striker, p2Striker, arenaPuckSet }) {
    window.sfx.init();
    if (state.blitzTimerId) clearInterval(state.blitzTimerId);
    stopOnlineShotClock();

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
    state.arenaPuckSet = arenaPuckSet || profile.equippedPuck;
    state.coins = rackCoins();
    state.queenState = 'board';
    state.streak = 1;
    state.blitzTime = 60;
    state.particles = [];
    state.pocketAnims = [];
    state.floatingTexts = [];
    state.remoteAim = null;
    state.interactionMode = null;
    state.dragStart = null;
    state.dragCurrent = null;
    state.matchPucksSunk = 0;
    state.matchQueenCovered = false;
    state.matchMaxStreak = 1;

    document.getElementById('gameover-modal').classList.add('hidden');
    document.getElementById('quit-confirm-modal').classList.add('hidden');
    document.getElementById('hud-p1-name').textContent = state.p1Name;
    document.getElementById('hud-p2-name').textContent = state.p2Name;

    const roomHudPill = document.getElementById('room-code-hud-pill');
    if (state.mode === 'online' && activeRoomCode) {
      roomHudPill.textContent = `ROOM: ${activeRoomCode}`;
      roomHudPill.classList.remove('hidden');
    } else {
      roomHudPill.classList.add('hidden');
    }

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
    if (state.mode === 'online') {
      startOnlineShotClock();
      showToast(state.myRole === 1 ? 'YOUR BREAK — SLIDE & DRAG!' : `WAITING FOR ${state.p1Name.toUpperCase()}'S BREAK`);
    } else {
      showToast(`${state.p1Name.toUpperCase()}'S BREAK!`);
    }
  }

  function isBoardFlipped() {
    if (state.mode === 'online') return state.myRole === 2;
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

  function getEffectiveAimPoint() {
    if (!state.striker || !state.dragCurrent) return null;
    if (!state.dragStart) return state.dragCurrent;
    const deltaX = state.dragCurrent.x - state.dragStart.x;
    const deltaY = state.dragCurrent.y - state.dragStart.y;
    return {
      x: state.striker.x + deltaX,
      y: state.striker.y + deltaY
    };
  }

  document.getElementById('striker-slider').addEventListener('input', (e) => {
    if (!isMyInputAllowed() || !state.striker) return;
    let pct = Number(e.target.value) / 100;
    if (isBoardFlipped()) pct = 1 - pct;
    state.striker.x = BASELINE_X_MIN + pct * (BASELINE_X_MAX - BASELINE_X_MIN);
    resolveStrikerOverlap();
    sendAimLive(state.striker.x, null);
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (!isMyInputAllowed() || !state.striker) return;
    e.preventDefault();
    window.sfx.init();
    const pt = getBoardCoords(e.clientX, e.clientY);
    const distToStriker = Math.hypot(pt.x - state.striker.x, pt.y - state.striker.y);

    if (distToStriker <= state.striker.r + 68) {
      state.interactionMode = 'aim';
      state.dragStart = pt;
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
      sendAimLive(state.striker.x, null);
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
      sendAimLive(state.striker.x, null);
    } else if (state.interactionMode === 'aim') {
      state.dragCurrent = pt;
      sendAimLive(state.striker.x, getEffectiveAimPoint());
    }
  });

  function releasePointer() {
    if (!state.interactionMode || !state.striker) return;
    const mode = state.interactionMode;
    const aimPt = getEffectiveAimPoint();
    state.interactionMode = null;
    state.dragStart = null;
    state.dragCurrent = null;

    if (mode === 'aim' && aimPt) {
      const dx = state.striker.x - aimPt.x;
      const dy = state.striker.y - aimPt.y;
      const pull = Math.min(MAX_PULL, Math.hypot(dx, dy));

      if (pull > 14) {
        const angle = Math.atan2(dy, dx);
        const normalized = pull / MAX_PULL;
        const speed = Math.pow(normalized, 1.12) * MAX_SPEED;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;

        if (state.mode === 'online') {
          sendOrderedEvent({ type: 'take_shot', x: state.striker.x, y: state.striker.y, vx, vy });
        }
        launchStriker(state.striker.x, state.striker.y, vx, vy);
      }
    }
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

  function spawnPocketAnimation(body, pocket) {
    const startAngle = Math.atan2(body.y - pocket.y, body.x - pocket.x);
    const startDist = Math.hypot(body.x - pocket.x, body.y - pocket.y);
    const ringColor = body === state.striker
      ? '#fb7185'
      : body.type === 'queen'
      ? '#f43f5e'
      : body.type === 'white'
      ? '#fde047'
      : '#22d3ee';

    state.pocketAnims.push({
      pocketX: pocket.x,
      pocketY: pocket.y,
      angle: startAngle,
      dist: startDist,
      r: body.r,
      type: body === state.striker ? 'striker' : body.type,
      skin: body.skin || null,
      ringColor,
      progress: 0
    });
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

        if (Math.hypot(b.vx, b.vy) < 0.045) {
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

    const anyMoving = bodies.some(b => !b.pocketed && (Math.abs(b.vx) > 0.045 || Math.abs(b.vy) > 0.045));
    if (!anyMoving && state.phase === 'moving') {
      evaluateTurnEnd();
    }
  }

  function handlePocketCapture(body, pocket) {
    spawnPocketAnimation(body, pocket);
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
    const isMyTurn = state.mode === 'local' ? state.turn === 1 : state.turn === state.myRole;

    if (body.type === 'queen') {
      state.shotPocketedQueen = true;
      state.hitStopFrames = 4;
      window.sfx.playPocket(true);
      spawnParticles(pocket.x, pocket.y, '#f43f5e', 28);
      spawnFloatingText(pocket.x, pocket.y, 'QUEEN +3!', '#f43f5e');
    } else if (body.type === ownColor) {
      state.shotPocketedOwn = true;
      if (isMyTurn) state.matchPucksSunk++;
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
    if (state.mode === 'online' && state.turn !== state.myRole) {
      state.phase = 'waiting_sync';
      return;
    }

    const ownColor = state.turn === 1 ? 'white' : 'black';
    const pendingKey = `pending_p${state.turn}`;
    const coveredKey = `covered_p${state.turn}`;
    const isMyTurn = state.mode === 'local' ? state.turn === 1 : state.turn === state.myRole;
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
          if (isMyTurn) state.matchQueenCovered = true;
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
          if (isMyTurn) state.matchQueenCovered = true;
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
        if (isMyTurn) state.matchMaxStreak = Math.max(state.matchMaxStreak, state.streak);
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
      if (state.mode === 'online') {
        sendOrderedEvent({
          type: 'sync_state',
          turn: 1,
          queenState: state.queenState,
          coins: state.coins.map(c => ({ id: c.id, x: c.x, y: c.y, pocketed: c.pocketed }))
        });
      }
      return finishMatch(1, 'All White Coins Cleared + Queen Covered!');
    }
    if (blackLeft === 0 && queenResolved) {
      if (state.mode === 'online') {
        sendOrderedEvent({
          type: 'sync_state',
          turn: 2,
          queenState: state.queenState,
          coins: state.coins.map(c => ({ id: c.id, x: c.x, y: c.y, pocketed: c.pocketed }))
        });
      }
      return finishMatch(2, 'All Black Coins Cleared + Queen Covered!');
    }

    if (!keepTurn) {
      state.turn = state.turn === 1 ? 2 : 1;
    }

    resetStrikerForTurn();
    updateHUD();

    if (state.mode === 'online') {
      startOnlineShotClock();
      sendOrderedEvent({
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
      showToast(state.mode === 'online' && state.turn === state.myRole ? 'YOUR TURN — DRAG STRIKER!' : `${activeName.toUpperCase()}'S TURN`);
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
    stopOnlineShotClock();

    const won = state.mode === 'local' ? true : winnerRole === state.myRole;
    const coinsEarned = won ? 150 : 40;
    const xpEarned = won ? 220 : 75;

    profile.coins += coinsEarned;
    profile.xp += xpEarned;
    profile.matches = (profile.matches || 0) + 1;
    profile.pucksSunk = (profile.pucksSunk || 0) + state.matchPucksSunk;
    if (state.matchQueenCovered) profile.queensCovered = (profile.queensCovered || 0) + 1;
    profile.bestStreak = Math.max(profile.bestStreak || 0, state.matchMaxStreak);

    if (won) {
      profile.wins = (profile.wins || 0) + 1;
      profile.currentWinStreak = (profile.currentWinStreak || 0) + 1;
    } else {
      profile.currentWinStreak = 0;
    }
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
  // 11. AIM & BOARD RENDERING
  // ==========================================
  function traceStrikerSight(sx, sy, dirX, dirY, maxRange) {
    let bestT = maxRange;
    let hitType = 'none';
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
      endX: sx + dirX * bestT,
      endY: sy + dirY * bestT,
      dist: bestT,
      hitType,
      hitCoin,
      wallNormal
    };
  }

  function drawStrikerScaledAim(striker, dragPt, nowMs) {
    const dx = striker.x - dragPt.x;
    const dy = striker.y - dragPt.y;
    const pull = Math.min(MAX_PULL, Math.hypot(dx, dy));
    if (pull <= 12) return;

    const angle = Math.atan2(dy, dx);
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    const powerRatio = pull / MAX_PULL;

    const skin = striker.skin || STRIKERS[0];
    const baseRange = skin.aimRange || 270;
    const effectiveRange = baseRange * (0.45 + 0.55 * powerRatio);
    const sightColor = powerRatio > 0.88 ? '#fb7185' : skin.sightColor;

    const sight = traceStrikerSight(striker.x, striker.y, dirX, dirY, effectiveRange);

    ctx.save();

    const pullX = striker.x - dirX * pull;
    const pullY = striker.y - dirY * pull;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(striker.x - dirY * 14, striker.y + dirX * 14);
    ctx.lineTo(pullX, pullY);
    ctx.lineTo(striker.x + dirY * 14, striker.y - dirX * 14);
    ctx.stroke();

    const handlePulse = 7 + powerRatio * 4 + Math.sin(nowMs * 0.015) * 1.2;
    ctx.fillStyle = sightColor;
    ctx.beginPath();
    ctx.arc(pullX, pullY, handlePulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(striker.x, striker.y, striker.r + 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = sightColor;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(striker.x, striker.y, striker.r + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * powerRatio);
    ctx.stroke();

    const startX = striker.x + dirX * (striker.r + 6);
    const startY = striker.y + dirY * (striker.r + 6);
    const lineLen = Math.hypot(sight.endX - startX, sight.endY - startY);

    if (lineLen > 6) {
      const grad = ctx.createLinearGradient(startX, startY, sight.endX, sight.endY);
      grad.addColorStop(0, sightColor);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.18)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(sight.endX, sight.endY);
      ctx.stroke();

      const dotSpacing = 22;
      const animShift = (nowMs * 0.085) % dotSpacing;
      for (let d = animShift; d < lineLen; d += dotSpacing) {
        const ratio = d / lineLen;
        const px = startX + dirX * d;
        const py = startY + dirY * d;
        ctx.fillStyle = sightColor;
        ctx.globalAlpha = (1 - ratio * 0.78) * 0.95;
        ctx.beginPath();
        ctx.arc(px, py, 3.4 * (1 - ratio * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    if (sight.hitType === 'coin' && sight.hitCoin) {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(sight.endX, sight.endY, STRIKER_RADIUS * 0.94, 0, Math.PI * 2);
      ctx.stroke();

      const impDx = sight.hitCoin.x - sight.endX;
      const impDy = sight.hitCoin.y - sight.endY;
      const impDist = Math.hypot(impDx, impDy) || 1;
      const nx = impDx / impDist;
      const ny = impDy / impDist;
      const kickLen = 42 + powerRatio * 68;

      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.8;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -nowMs * 0.09;
      ctx.beginPath();
      ctx.moveTo(sight.hitCoin.x + nx * sight.hitCoin.r, sight.hitCoin.y + ny * sight.hitCoin.r);
      ctx.lineTo(sight.hitCoin.x + nx * (sight.hitCoin.r + kickLen), sight.hitCoin.y + ny * (sight.hitCoin.r + kickLen));
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (sight.hitType === 'wall' && skin.bouncePreview) {
      const dot = dirX * sight.wallNormal.x + dirY * sight.wallNormal.y;
      const refX = dirX - 2 * dot * sight.wallNormal.x;
      const refY = dirY - 2 * dot * sight.wallNormal.y;
      const bankLen = 95 + powerRatio * 80;

      ctx.strokeStyle = sightColor;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -nowMs * 0.09;
      ctx.beginPath();
      ctx.moveTo(sight.endX, sight.endY);
      ctx.lineTo(sight.endX + refX * bankLen, sight.endY + refY * bankLen);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = sightColor;
      ctx.beginPath();
      ctx.arc(sight.endX, sight.endY, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPocketAnimations() {
    for (let i = state.pocketAnims.length - 1; i >= 0; i--) {
      const a = state.pocketAnims[i];
      a.progress += 0.065;
      if (a.progress >= 1) {
        state.pocketAnims.splice(i, 1);
        continue;
      }

      const ease = 1 - Math.pow(1 - a.progress, 2);
      const curDist = a.dist * (1 - ease);
      const curAngle = a.angle + a.progress * 5.2;
      const curX = a.pocketX + Math.cos(curAngle) * curDist;
      const curY = a.pocketY + Math.sin(curAngle) * curDist;
      const curScale = Math.max(0.15, 1 - ease * 0.85);

      ctx.save();
      ctx.strokeStyle = a.ringColor;
      ctx.globalAlpha = (1 - a.progress) * 0.85;
      ctx.lineWidth = 3.5 * (1 - a.progress * 0.5);
      ctx.beginPath();
      ctx.arc(a.pocketX, a.pocketY, POCKET_RADIUS * (0.7 + ease * 0.85), 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 1 - a.progress * 0.7;
      if (a.type === 'striker' && a.skin) {
        ctx.fillStyle = a.skin.color;
        ctx.beginPath();
        ctx.arc(curX, curY, a.r * curScale, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawDisc(curX, curY, a.r * curScale, a.type);
      }
      ctx.restore();
    }
  }

  let lastFrameMs = 0;
  let physicsAccumulator = 0;
  const FIXED_STEP_MS = 1000 / 60;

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

    drawPocketAnimations();

    for (const c of state.coins) {
      if (c.pocketed) continue;
      drawDisc(c.x, c.y, c.r, c.type);
    }

    if (state.striker && !state.striker.pocketed && isMyInputAllowed() && state.interactionMode !== 'aim') {
      const idlePulse = 4 + Math.sin(nowMs * 0.006) * 2.5;
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(state.striker.x, state.striker.y, state.striker.r + idlePulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    const activeDrag = state.interactionMode === 'aim' ? getEffectiveAimPoint() : state.remoteAim;
    if (state.striker && !state.striker.pocketed && activeDrag) {
      drawStrikerScaledAim(state.striker, activeDrag, nowMs);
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
    const pSet = getActivePuckSetObj();
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.38)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;

    const grad = ctx.createRadialGradient(x - 5, y - 5, 2, x, y, r);
    if (type === 'white') {
      grad.addColorStop(0, pSet.whiteTop);
      grad.addColorStop(1, pSet.whiteBot);
    } else if (type === 'black') {
      grad.addColorStop(0, pSet.blackTop);
      grad.addColorStop(1, pSet.blackBot);
    } else {
      grad.addColorStop(0, pSet.queenTop);
      grad.addColorStop(1, pSet.queenBot);
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = type === 'queen' ? '#fde047' : pSet.ring;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function gameLoop(nowMs) {
    const now = nowMs || performance.now();
    if (!lastFrameMs) lastFrameMs = now;
    const dt = Math.min(64, now - lastFrameMs);
    lastFrameMs = now;

    if (screens.game.classList.contains('active')) {
      if (state.phase === 'moving') {
        physicsAccumulator += dt;
        while (physicsAccumulator >= FIXED_STEP_MS && state.phase === 'moving') {
          stepPhysics();
          physicsAccumulator -= FIXED_STEP_MS;
        }
      } else {
        physicsAccumulator = 0;
      }
      drawBoard(now);
    }
    requestAnimationFrame(gameLoop);
  }

  // ==========================================
  // 12. LOBBY, PRIVATE ROOMS & QUIT CONFIRMATION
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
    startMatch({
      mode: 'bot',
      ruleset: selectedRuleset,
      difficulty: selectedBotDifficulty,
      p1Name: profile.displayName,
      arenaPuckSet: profile.equippedPuck
    });
  };

  document.getElementById('btn-play-local').onclick = () => {
    startMatch({
      mode: 'local',
      ruleset: selectedRuleset,
      p1Name: profile.displayName,
      p2Name: 'Player 2',
      arenaPuckSet: profile.equippedPuck
    });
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
          p1Puck: profile.equippedPuck,
          createdAt: Date.now()
        })
      });
      if (!res.ok) throw new Error('Publish updated Firebase rules first.');

      codeLabel.textContent = code;
      waitMsg.textContent = 'Waiting for friend to enter code & send challenge...';
      connectRoomStream(code, true);
    } catch (err) {
      codeLabel.textContent = 'ERROR';
      waitMsg.textContent = err.message || 'Could not create room.';
    }
  };

  document.getElementById('btn-cancel-room').onclick = () => {
    cleanupRoom(true);
    showFloatingToast('Room closed');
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
    await joinRoomByCode(rawCode, false);
  };

  document.getElementById('btn-copy-code').onclick = () => {
    const code = document.getElementById('display-room-code').textContent;
    navigator.clipboard?.writeText(code);
    document.getElementById('btn-copy-code').textContent = 'COPIED!';
    showFloatingToast(`Room code ${code} copied!`);
    setTimeout(() => { document.getElementById('btn-copy-code').textContent = 'COPY'; }, 1500);
  };

  document.getElementById('btn-share-room').onclick = async () => {
    const code = document.getElementById('display-room-code').textContent;
    if (!code || code === '------' || code === '...') return;
    const shareText = `Join my Carrom Pro 1v1 match! Room Code: ${code} — Play here: ${window.location.origin}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Carrom Pro Invite', text: shareText });
        return;
      } catch (_) {}
    }
    navigator.clipboard?.writeText(shareText);
    showFloatingToast('Invite message copied to clipboard!');
  };

  document.querySelectorAll('.emote-btn').forEach(btn => {
    btn.onclick = () => {
      const emote = btn.dataset.emote;
      showEmoteBubble(emote);
      if (state.mode === 'online') sendOrderedEvent({ type: 'emote', emote });
    };
  });

  document.getElementById('btn-quit-match').onclick = () => {
    const titleEl = document.getElementById('quit-modal-title');
    const msgEl = document.getElementById('quit-modal-msg');

    if (state.mode === 'online') {
      titleEl.textContent = 'FORFEIT PRIVATE ROOM?';
      msgEl.textContent = `Leaving Room ${activeRoomCode || ''} will forfeit the match to your opponent and close the room. Are you sure?`;
    } else {
      titleEl.textContent = 'LEAVE MATCH?';
      msgEl.textContent = 'Are you sure you want to quit this match? Your current match progress will be lost.';
    }
    document.getElementById('quit-confirm-modal').classList.remove('hidden');
  };

  document.getElementById('btn-quit-cancel').onclick = () => {
    document.getElementById('quit-confirm-modal').classList.add('hidden');
  };

  document.getElementById('btn-quit-confirm').onclick = async () => {
    document.getElementById('quit-confirm-modal').classList.add('hidden');
    if (state.blitzTimerId) clearInterval(state.blitzTimerId);

    if (state.mode === 'online') {
      await sendOrderedEvent({ type: 'forfeit', fromName: profile.displayName });
      cleanupRoom(true);
    }

    switchLobbyView('home');
    showScreen('menu');
    showFloatingToast('Match ended');
  };

  document.getElementById('btn-rematch').onclick = () => {
    if (state.mode === 'online') sendOrderedEvent({ type: 'rematch' });
    startMatch({
      mode: state.mode,
      ruleset: state.ruleset,
      difficulty: state.difficulty,
      myRole: state.myRole,
      p1Name: state.p1Name,
      p2Name: state.p2Name,
      p1Striker: state.p1Striker,
      p2Striker: state.p2Striker,
      arenaPuckSet: state.arenaPuckSet
    });
  };

  document.getElementById('btn-back-lobby').onclick = () => {
    document.getElementById('gameover-modal').classList.add('hidden');
    if (state.mode === 'online') cleanupRoom(true);
    switchLobbyView('home');
    showScreen('menu');
  };

  runLoader();
  requestAnimationFrame(gameLoop);
})();