export const APP_HTML = `
<canvas id="c"></canvas>
<div id="vignette"></div>
<div id="scanlines"></div>
<div id="grain"></div>
<div id="damage"></div>

<div id="bodycam">
  <div class="bc-top">
    <div class="bc-left"><span class="recDot"></span><b id="bcRec">REC</b><span id="recTimer">00:00:00</span></div>
    <div class="bc-mid">BODYCAM 04 <i>·</i> UNIT 214 <i>·</i> 1080P</div>
    <div class="bc-right"><span class="battery"><i></i></span><span>87%</span><span id="bcDate">2026-12-30</span><span id="bcClock">23:47:12</span></div>
  </div>
  <div class="bc-bottom">
    <span>OFFICER R. VANCE <i>·</i> BADGE #4471 <i>·</i> NIGHT PATROL</span>
    <span>GPS 41.8821°N 87.6234°W</span>
  </div>
</div>

<div id="hud">
  <div id="topCenter">
    <div class="waveLine"><span>WAVE</span><b id="waveNum">01</b><i></i><span id="waveHostiles">HOSTILES 07</span></div>
    <div class="waveBar"><i id="waveBarFill"></i></div>
  </div>
  <div id="crosshair">
    <i class="ch t"></i><i class="ch b"></i><i class="ch l"></i><i class="ch r"></i><i class="ch dot"></i>
  </div>
  <div id="adsOverlay" aria-hidden="true">
    <svg viewBox="0 0 300 300" focusable="false">
      <defs>
        <filter id="adsGlow" x="-120%" y="-120%" width="340%" height="340%">
          <feGaussianBlur stdDeviation="3.2" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <g fill="none" stroke="#ff5b46" stroke-linecap="round">
        <circle cx="150" cy="150" r="104" stroke-width="2.4" stroke-dasharray="112 52" transform="rotate(-44 150 150)" />
        <circle cx="150" cy="150" r="104" stroke-width="2.4" stroke-dasharray="112 52" transform="rotate(136 150 150)" />
        <circle cx="150" cy="150" r="76" stroke-width="1" opacity="0.32" stroke-dasharray="3 9" />
        <path d="M150 26V42M150 258V274M26 150H42M258 150H274" stroke-width="2" opacity="0.75" />
        <path d="M76 82h-12v12M224 82h12v12M76 218h-12v-12M224 218h12v-12" stroke-width="1.6" opacity="0.45" />
      </g>
      <circle cx="150" cy="150" r="4.4" fill="#ff3626" filter="url(#adsGlow)" />
      <circle cx="150" cy="150" r="1.5" fill="#fff1e8" />
    </svg>
    <span id="adsLabel">OPTIC // IRON SIGHTS</span>
  </div>
  <div id="hitmarker"><i></i><i></i><i></i><i></i></div>
  <div id="centerMsg"></div>
  <div id="subMsg"></div>
  <div id="killfeed"></div>

  <div id="vitals">
    <div class="panelLabel">OFFICER VITALS</div>
    <div class="healthRow">
      <b id="healthNum">100</b><span>HP</span>
      <div class="segBar"><i id="healthFill"></i></div>
    </div>
    <div class="staminaRow"><span>SPRINT</span><div class="staminaBar"><i id="staminaFill"></i></div></div>
  </div>

  <div id="weaponPanel">
    <div class="weaponTop"><span id="weaponCaliber">9×19MM</span><span id="weaponMode">SEMI</span></div>
    <div class="ammoRow"><b id="ammoMag">12</b><span class="slash">/</span><span id="ammoReserve">060</span></div>
    <div class="weaponName" id="weaponName">M9 SIDEARM</div>
    <div class="weaponSlots" id="weaponSlots">
      <div class="wslot active" data-slot="0"><em>1</em><span>M9</span></div>
      <div class="wslot" data-slot="1"><em>2</em><span>12G</span></div>
      <div class="wslot" data-slot="2"><em>3</em><span>M4</span></div>
    </div>
    <div id="reloadTrack"><i id="reloadFill"></i></div>
  </div>
  <div id="aimHint">RMB · AIM</div>
</div>

<div id="startScreen" class="screen">
  <div class="startInner">
    <div class="feedTag"><span class="recDot"></span> LIVE EVIDENCE FEED <i>//</i> CAM 04</div>
    <h1>NIGHT<br><span>SHIFT</span></h1>
    <p class="lede">Quarantine Block 7 has gone dark. You are the last unit on the street.<br>Hold the line until dawn.</p>
    <div class="loadout">
      <div class="weaponCard"><span class="num">01</span><b>M9 SIDEARM</b><small>12 RDS · SEMI · BALANCED</small></div>
      <div class="weaponCard"><span class="num">02</span><b>BREACHER 12G</b><small>6 SHELLS · 8 PELLETS · CQB</small></div>
      <div class="weaponCard"><span class="num">03</span><b>M4 CARBINE</b><small>30 RDS · FULL AUTO · CONTROL</small></div>
    </div>
    <div class="startRow">
      <button id="startBtn" class="btnPrimary">BEGIN PATROL <span>▸</span></button>
      <span class="hint">HEADPHONES RECOMMENDED</span>
    </div>
    <div class="controls">
      <div><kbd>WASD</kbd><span>MOVE</span></div>
      <div><kbd>MOUSE</kbd><span>AIM / FIRE</span></div>
      <div><kbd>RMB</kbd><span>AIM DOWN SIGHT</span></div>
      <div><kbd>1 2 3</kbd><span>WEAPONS</span></div>
      <div><kbd>R</kbd><span>RELOAD</span></div>
      <div><kbd>SHIFT</kbd><span>SPRINT</span></div>
      <div><kbd>ESC</kbd><span>PAUSE</span></div>
    </div>
    <div class="disclaimer">FICTIONAL TRAINING SIMULATION <i>·</i> STYLIZED GRAPHIC CONTENT</div>
  </div>
</div>

<div id="pauseScreen" class="screen hidden">
  <div class="startInner compact">
    <div class="feedTag"><span class="recDot"></span> FEED PAUSED <i>//</i> CAM 04</div>
    <h2>HOLD<br><span>POSITION</span></h2>
    <p class="lede">Bodycam recording is still active. The swarm is waiting.</p>
    <div class="startRow">
      <button id="resumeBtn" class="btnPrimary">RESUME PATROL <span>▸</span></button>
    </div>
    <div class="controls">
      <div><kbd>1 2 3</kbd><span>SWITCH WEAPON</span></div>
      <div><kbd>R</kbd><span>RELOAD</span></div>
      <div><kbd>RMB</kbd><span>AIM</span></div>
      <div><kbd>ESC</kbd><span>RESUME</span></div>
    </div>
  </div>
</div>

<div id="gameOverScreen" class="screen hidden">
  <div class="startInner compact">
    <div class="feedTag lost"><span class="recDot"></span> SIGNAL LOST <i>//</i> CAM 04 OFFLINE</div>
    <h2>OFFICER<br><span>DOWN</span></h2>
    <div class="statsGrid">
      <div><small>HOSTILES DOWN</small><b id="statKills">0</b></div>
      <div><small>WAVE REACHED</small><b id="statWave">1</b></div>
      <div><small>ACCURACY</small><b id="statAcc">0%</b></div>
      <div><small>TIME ON SHIFT</small><b id="statTime">00:00</b></div>
    </div>
    <div class="startRow">
      <button id="restartBtn" class="btnPrimary">RESTART PATROL <span>▸</span></button>
    </div>
    <div class="disclaimer">CASE FILE #N7-0412 <i>·</i> EVIDENCE SEALED</div>
  </div>
</div>

<div id="touch">
  <div id="stick"><i id="knob"></i></div>
  <div id="touchRight">
    <div id="touchWeapons">
      <button class="tbtn tiny active" data-slot="0">M9</button>
      <button class="tbtn tiny" data-slot="1">12G</button>
      <button class="tbtn tiny" data-slot="2">M4</button>
    </div>
    <div id="touchActions">
      <button id="touchReload" class="tbtn small">RELOAD</button>
      <button id="touchAim" class="tbtn small">AIM</button>
      <button id="fireBtn" class="tbtn fire">FIRE</button>
    </div>
  </div>
</div>
`;
