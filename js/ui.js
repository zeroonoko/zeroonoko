/* 北魏枭雄 · 六镇风起 — 界面与交互 */
(function () {
  'use strict';
  const BW = (window.BW = window.BW || {});
  const U = BW.Utils;
  const S = BW.State;
  const A = BW.Actions;
  const D = BW.Director;
  const UI = (BW.UI = {});

  UI.settings = {
    aiMode: 'local',
    endpoint: '/api/director',
    apiKey: '',
    reduceMotion: false,
    fontSize: 'normal',
    autoBattle: true,
  };
  UI.activeTab = 'army';
  UI.selectedCityId = null;

  UI.BUTTON_TIPS = {
    'btn-new-game': ['落子入局', '从新角色、新出身开始一局游戏。'],
    'btn-continue': ['续读旧卷', '读取主存档，从上次落笔处继续。'],
    'btn-archives': ['读取档案', '打开主存档、自动备份与三个手动档案槽。'],
    'btn-title-help': ['玩法与史鉴', '查看玩法、历史背景与快捷键。'],
    'btn-create-back': ['返回', '回到标题页，暂不创建角色。'],
    'btn-start-game': ['落子入局', '以当前姓名、出身与起家地开始自由沙盒。'],
    'btn-start-history': ['循史入局', '开始一局并让时间与历史大事自动推进。'],
    'btn-auto': ['史线', '打开或关闭自动时间推进；遇事会自动暂停。'],
    'auto-pause': ['暂停/继续', '暂停或恢复自动时间推进。'],
    'btn-save': ['存档', '把当前进度写入主存档。'],
    'btn-load': ['读取档案', '读取主存档、自动备份或手动档案槽。'],
    'btn-settings': ['设置', '调整自动战斗、叙事模式、字号与动效。'],
    'btn-story': ['天机撰史', '自己写一段剧情，让天机补齐历史、审核后写入偶然事件池，或写一段不写入系统的穿越者剧情。'],
    'btn-codex': ['史鉴', '翻看历史背景、人物与已发生的大事。'],
    'btn-character': ['人物志', '查看人物属性、志向与经历。'],
    'side-toggle': ['军府面板', '展开或收起右侧军府面板。'],
    'map-zoom-in': ['放大舆图', '放大当前舆图。'],
    'map-zoom-out': ['缩小舆图', '缩小当前舆图。'],
    'map-fit': ['总览舆图', '把全部已知城池重新纳入视野。'],
    'toggle-routes': ['显示粮道', '显示或隐藏粮道与驿路。'],
    'toggle-labels': ['显示城名', '显示或隐藏城池名称标签。'],
    'toggle-factions': ['显示势力', '显示或隐藏势力范围与光晕。'],
    'btn-help': ['如何游玩', '打开玩法说明。'],
    'open-recruit': ['募兵', '花费银钱与粮草招募新部曲；人数可自定。'],
    'open-reward': ['发赏', '花费银钱犒赏部曲，提高忠心与士气。'],
    'open-generals': ['将府', '查看、招募并任命主力与别部将领。'],
    'split-army': ['分兵', '从主力中分出一支别部，可单独调遣。'],
    'open-court': ['朝堂', '进入朝堂：投效、进言、行贿、求官与自立。'],
    'upgrade-siege-gear': ['攻城器械', '提高攻城器械装备度，增强强攻与劝降。'],
    'bulk-armor': ['全军补甲', '花费银钱为全军提高披甲率。'],
    'det-general': ['别部将领', '为这支别部任命正式将领或改由代领统带。'],
    'dispatch-detachment': ['调遣别部', '把别部派往其他城池或敌城。'],
    'assign-city-general': ['任命城守', '自立后可任命一名麾下将领管理此城。'],
    'buy-city': ['购城', '用银钱向邻近势力买下一座城；价格随人口、守军、城防与等级提高。'],
    'open-grain-market': ['城中粮市', '买卖粮秣，改变城中仓廪与军仓。'],
    'pacify-bandits': ['出兵剿匪', '清剿本地区匪寨，会消耗兵力并有战损。'],
    'travel-city': ['行军至此', '率部前往目标城池，消耗时间与粮秣。'],
    'open-siege': ['出兵攻城', '进入围城，可选择围困、断粮、强攻、水攻或劝降。'],
    'focus-city': ['定位城池', '在舆图上把镜头移到这座城。'],
    'open-city-tab': ['查看城邑', '切换右侧面板，查看此城详情。'],
    'tab-army': ['查看部曲', '切换到军府面板，查看军队与将领。'],
    'declare-independent': ['据城自立', '脱离当前主上，以自己的旗号独立。'],
    'claim-kingdom': ['称王', '占据足够城池后建立王国。'],
    'claim-empire': ['称帝', '占据旧都或州治后建立帝业。'],
    'install-puppet': ['奉迎天子', '占据旧都后奉立傀儡皇帝，以朝廷名义号令旧臣。'],
    'issue-edict': ['下圣旨', '以傀儡皇帝名义对多座城池下诏，可收复或逼反守将。'],
    'seek-aid': ['遣使求援', '独立势力以钱粮遣使，借兵、借粮或请人牵制敌军。'],
    'join-lord': ['投效', '投效该势力，获得官职、部曲与朝堂身份。'],
    'open-suppression': ['平叛', '打开平叛军务面板，查看目标与进度。'],
    'request-suppression': ['请缨平叛', '向魏廷或梁廷请求平叛诏书、别部与开拔银粮。'],
    'suppression-cycle': ['换目标', '在可进剿的贼城之间切换目标。'],
    'suppression-attack': ['进剿', '对选中的贼城发动进攻。'],
    'world-codex': ['翻看史鉴', '打开历史与大事记录。'],
    'leave-lord': ['辞官去职', '辞去当前官职，恢复无主身份。'],
    'request-aid': ['求援', '向其他势力请求援军、粮草或牵制敌军。'],
    'close-city': ['收起城邑', '关闭当前城邑面板。'],
    'city-action': ['施政', '在当前城池执行征粮、屯田、修城、赈济、括户或礼聘世家。'],
    'levy': ['征粮', '从城中军仓支取粮秣，会损耗民心与世家关系。'],
    'farm': ['屯田', '开垦荒田、修渠引水，永久提高此城粮产。'],
    'wall': ['修城', '加固城垣、疏浚城濠，提高守城能力。'],
    'relief': ['赈济', '开仓济民，收拢人心。'],
    'census': ['括户', '清查世家隐户，增加青壮与赋税，但会触怒大族。'],
    'gentry': ['礼聘世家', '宴请城中大族，缓和关系，稳固统治。'],
    'open-modal-close': ['关闭', '关闭当前弹层，不执行操作。'],
  };

  UI._tipEl = null;
  UI._tipTimer = 0;
  UI._tipButton = null;
  UI.eventOpen = false;
  UI._modalState = null;
  UI._lastCharSig = '';
  UI._gameOverShown = false;
  UI._afterTimeLock = false;
  UI.auto = {
    timer: null,
    running: false,
    busy: false,
    lastEventCheck: 0,
    saveDay: 0,
    speed: 2,
  };

  const byId = U.byId;
  const esc = U.escapeHTML;

  /* ------------------------------------------------------------------ */
  /* 主角立绘                                                           */
  /* ------------------------------------------------------------------ */
  UI.heroArt = function (accent = '#b84c38', gold = '#d7b875') {
    return `
      <svg class="hero-svg" viewBox="0 0 320 480" role="img" aria-label="边镇武将">
        <defs>
          <linearGradient id="heroCloak" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#20251f"/>
            <stop offset="0.55" stop-color="#161b16"/>
            <stop offset="1" stop-color="#0e130f"/>
          </linearGradient>
          <linearGradient id="heroArmor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#45483c"/>
            <stop offset="0.5" stop-color="#2d3128"/>
            <stop offset="1" stop-color="#1a1e19"/>
          </linearGradient>
          <linearGradient id="heroCloakEdge" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="${accent}" stop-opacity="0.55"/>
            <stop offset="1" stop-color="${accent}" stop-opacity="0.04"/>
          </linearGradient>
          <linearGradient id="heroSteel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#a7a595"/>
            <stop offset="0.4" stop-color="#dedac4"/>
            <stop offset="0.55" stop-color="#6b6f63"/>
            <stop offset="1" stop-color="#c3c0ab"/>
          </linearGradient>
        </defs>
        <g class="hero-aura">
          <circle cx="160" cy="260" r="135" fill="none" stroke="${gold}" stroke-opacity="0.12"/>
          <circle cx="160" cy="260" r="158" fill="none" stroke="${gold}" stroke-opacity="0.045"/>
          <path d="M160 84 L169 99 L160 114 L151 99 Z" fill="${gold}" fill-opacity="0.26"/>
        </g>
        <g class="hero-cloak-back">
          <path d="M142 126 C86 154 53 222 25 294 C13 330 7 371 17 414 C31 435 52 444 71 443 C64 403 83 354 114 316 C139 286 154 251 164 218 Z" fill="url(#heroCloak)"/>
          <path d="M156 132 C205 158 244 219 269 286 C282 322 291 366 286 416 C278 436 260 446 243 443 C245 395 229 351 207 318 C186 286 170 252 164 218 Z" fill="url(#heroCloak)" opacity="0.94"/>
          <path d="M32 407 C50 374 78 344 111 319 C96 354 82 388 75 434 C57 434 42 424 32 407 Z" fill="url(#heroCloakEdge)"/>
          <path d="M277 406 C263 371 239 344 208 318 C220 356 233 390 239 438 C255 437 269 425 277 406 Z" fill="url(#heroCloakEdge)"/>
        </g>
        <g class="hero-body">
          <path d="M126 376 L120 458 L151 458 L159 392 L170 392 L178 458 L210 458 L202 374 Z" fill="#171b16"/>
          <path d="M123 389 L148 389 L148 457 L128 457 Z" fill="#22271f"/>
          <path d="M178 389 L203 389 L201 457 L180 457 Z" fill="#22271f"/>
          <path d="M116 456 L151 456 L151 470 L110 470 Z" fill="#11150f"/>
          <path d="M176 456 L211 456 L220 470 L176 470 Z" fill="#11150f"/>
          <path d="M117 270 C113 310 115 353 124 386 L200 386 C208 350 211 309 207 270 Z" fill="url(#heroArmor)"/>
          <path d="M126 292 L198 292 L202 340 L191 355 L132 355 L120 338 Z" fill="#33372d"/>
          <path d="M128 294 L158 294 L158 352 L132 352 L122 336 Z" fill="${accent}" fill-opacity="0.22"/>
          <path d="M160 294 L160 356" stroke="${gold}" stroke-opacity="0.28" stroke-width="1.2"/>
          <path d="M121 338 L128 367 M199 338 L192 367 M127 385 L195 385" stroke="${gold}" stroke-opacity="0.3" stroke-width="1"/>
          <path d="M118 267 C100 276 87 294 80 318 C75 337 77 353 87 365 C99 363 110 353 115 338 L124 295 Z" fill="#2b2f27"/>
          <path d="M207 267 C225 276 238 294 245 318 C250 337 248 353 238 365 C226 363 215 353 210 338 L201 295 Z" fill="#2b2f27"/>
          <path d="M84 318 C99 310 111 309 124 314 L120 340 C108 346 96 343 86 333 Z" fill="#3d4035"/>
          <path d="M243 318 C228 310 216 309 203 314 L207 340 C219 346 231 343 241 333 Z" fill="#3d4035"/>
          <path d="M108 258 C116 242 131 234 160 234 C189 234 204 242 212 258 C205 278 192 288 160 288 C128 288 115 278 108 258 Z" fill="#2f342b"/>
          <path d="M118 264 C130 250 144 243 160 243 C176 243 190 250 202 264 L197 294 C186 282 174 277 160 277 C146 277 134 282 123 294 Z" fill="#393b2d"/>
          <path d="M125 268 C137 258 148 254 160 254 C172 254 183 258 195 268" fill="none" stroke="#917d54" stroke-opacity="0.35" stroke-width="1.4"/>
          <path d="M132 292 L160 303 L188 292 L192 306 L160 316 L128 306 Z" fill="#272c22" stroke="#756344" stroke-opacity="0.4"/>
          <path d="M224 301 L286 241" stroke="url(#heroSteel)" stroke-width="5.5" stroke-linecap="round"/>
          <path d="M284 241 L293 232 L289 245 Z" fill="#dedac4"/>
          <path d="M219 306 L236 291 L251 305 L234 321 Z" fill="#4c4434" stroke="${gold}" stroke-opacity="0.5"/>
          <path d="M150 221 L160 212 L170 221 L167 248 L153 248 Z" fill="#a2856b"/>
        </g>
        <g class="hero-head">
          <path d="M150 192 L170 192 L174 236 L146 236 Z" fill="#6f5746"/>
          <path d="M143 166 C143 152 150 144 160 144 C170 144 177 152 177 166 L174 198 C172 211 166 218 160 218 C154 218 148 211 146 198 Z" fill="#4b493d"/>
          <path d="M143 164 C146 149 152 143 160 143 C168 143 174 149 177 164 L175 176 L145 176 Z" fill="#29261f" opacity="0.96"/>
          <path d="M146 194 C151 202 167 202 174 194 L172 208 C167 216 153 216 148 208 Z" fill="#353329" opacity="0.86"/>
          <path d="M147 187 Q160 193 173 187 L172 199 Q160 205 148 199 Z" fill="#3b392e" stroke="#8d764b" stroke-opacity="0.45" stroke-width="0.9"/>
          <path d="M160 177 L160 195" stroke="#211f19" stroke-width="1.1"/>
          <path d="M152 203 C157 206 163 206 168 203" fill="none" stroke="#7e6b4b" stroke-opacity="0.5" stroke-width="1.1"/>
          <path d="M139 159 C133 177 136 202 148 219 L155 207 L151 172 Z" fill="#242a21" stroke="#726143" stroke-width="1"/>
          <path d="M181 159 C187 177 184 202 172 219 L165 207 L169 172 Z" fill="#242a21" stroke="#726143" stroke-width="1"/>
          <path d="M132 163 C132 138 144 122 160 118 C176 122 188 138 188 163 L184 175 L178 163 L142 163 L136 175 Z" fill="#2d3228" stroke="#8c7449" stroke-width="1.2"/>
          <path d="M139 151 C145 137 152 129 160 128 C168 129 175 137 181 151" fill="none" stroke="#a48a58" stroke-width="1.5"/>
          <path d="M160 118 C156 105 161 93 174 86 C168 102 171 111 180 117" fill="none" stroke="#a94b38" stroke-width="8" stroke-linecap="round"/>
          <path d="M142 166 Q160 158 178 166 L177 177 Q160 170 143 177 Z" fill="#151a14"/>
          <path d="M150 178 Q156 175 161 178" fill="none" stroke="#c6a66d" stroke-width="1.3" opacity="0.72"/>
          <path d="M166 178 Q170 176 174 178" fill="none" stroke="#c6a66d" stroke-width="1" opacity="0.42"/>
          <path d="M160 181 L158 193 L162 194" fill="none" stroke="#624a38" stroke-width="1.3"/>
          <path d="M153 202 C158 205 163 205 168 202" fill="none" stroke="#55402f" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M151 206 C153 218 157 225 160 228 C163 225 167 218 169 206 C165 211 155 211 151 206 Z" fill="#2d251d"/>
          <path d="M138 212 C129 219 125 230 129 240 C143 234 152 232 160 232 C168 232 178 234 191 240 C195 230 191 219 182 212 Z" fill="#242920" stroke="#715f42" stroke-width="1"/>
          <path d="M104 258 C114 240 132 230 160 230 C188 230 206 240 216 258 C207 270 194 276 182 278 C173 264 167 258 160 258 C153 258 147 264 138 278 C126 276 113 270 104 258 Z" fill="#37382b"/>
          <path d="M110 254 C122 244 137 239 160 239 C183 239 198 244 210 254" fill="none" stroke="#7e7055" stroke-width="2" opacity="0.6"/>
          <path d="M111 266 C121 259 133 261 139 271 L134 289 C126 285 117 280 112 273 Z" fill="#34372b" stroke="#8b744b" stroke-opacity="0.45"/>
          <path d="M209 266 C199 259 187 261 181 271 L186 289 C194 285 203 280 208 273 Z" fill="#34372b" stroke="#8b744b" stroke-opacity="0.45"/>
          <path d="M132 227 L160 216 L188 227 L184 244 L160 235 L136 244 Z" fill="#4b4231" opacity="0.55"/>
        </g>
        <g class="hero-scarf">
          <path d="M135 238 C156 248 176 250 202 242 C212 238 221 235 232 237 C214 258 190 269 163 269 C148 269 137 264 128 257 Z" fill="${accent}" fill-opacity="0.34"/>
          <path d="M197 245 C218 246 240 240 257 226 C245 253 223 266 199 269 Z" fill="${accent}" fill-opacity="0.20"/>
        </g>
        <g class="hero-dust">
          <circle cx="62" cy="174" r="1.4" fill="${gold}" fill-opacity="0.5"/>
          <circle cx="243" cy="196" r="1" fill="${gold}" fill-opacity="0.35"/>
          <circle cx="280" cy="333" r="1.5" fill="${gold}" fill-opacity="0.25"/>
          <circle cx="44" cy="295" r="1" fill="${gold}" fill-opacity="0.4"/>
          <circle cx="88" cy="126" r="1.2" fill="${gold}" fill-opacity="0.3"/>
        </g>
      </svg>`;
  };

  /* ------------------------------------------------------------------ */
  /* 初始化                                                             */
  /* ------------------------------------------------------------------ */
  UI.init = function () {
    UI.loadSettings();
    byId('title-hero').innerHTML = UI.heroArt('#c4553f', '#d7b875');
    const build = BW.BUILD || { version: '0.10.0', channel: 'dev', build: 'local' };
    const stamp = byId('build-stamp');
    if (stamp) {
      stamp.textContent = `v${build.version} · ${build.channel === 'release' ? '发布版' : '工程基线'}`;
      stamp.title = `build ${build.build} · ${build.date}`;
    }
    UI.fillTitle();
    UI.bindCore();
    UI.installButtonTips();
    UI.installCityAlerts();
    const hasSave = S.hasSave();
    byId('btn-continue').hidden = !hasSave;
    byId('btn-save')?.setAttribute('disabled', '');
  };

  UI.bindCore = function () {
    byId('btn-new-game')?.addEventListener('click', () => UI.showCreate());
    byId('btn-continue')?.addEventListener('click', () => UI.continueGame());
    byId('btn-load')?.addEventListener('click', () => UI.openArchives(BW.state));
    byId('btn-archives')?.addEventListener('click', () => UI.openArchives(null));
    byId('btn-title-help')?.addEventListener('click', () => UI.showHelp());
    byId('btn-create-back')?.addEventListener('click', () => UI.showTitle());
    byId('btn-start-game')?.addEventListener('click', () => UI.startNewGame(false));
    byId('btn-start-history')?.addEventListener('click', () => UI.startNewGame(true));
    byId('btn-auto')?.addEventListener('click', () => UI.toggleAutoTimeline());
    byId('auto-pause')?.addEventListener('click', () => UI.pauseAutoTimeline());
    byId('btn-save')?.addEventListener('click', () => {
      if (!BW.state) return;
      if (S.save(BW.state)) UI.toast('已记下这一段风尘。', 'success');
      else UI.toast('存卷失败。', 'danger');
      UI.updateSaveNote();
    });
    byId('btn-settings')?.addEventListener('click', () => UI.showSettings());
    byId('btn-story')?.addEventListener('click', () => UI.openStoryStudio(BW.state));
    byId('btn-codex')?.addEventListener('click', () => UI.showCodex());
    byId('btn-help')?.addEventListener('click', () => UI.showHelp());
    byId('btn-character')?.addEventListener('click', () => UI.showCharacter());
    byId('side-toggle')?.addEventListener('click', () => {
      document.querySelector('.side-panel')?.classList.toggle('is-open');
    });
    byId('ai-mode-label')?.addEventListener('click', () => UI.showSettings());
    byId('side-tabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-tab]');
      if (!btn) return;
      const tab = btn.dataset.tab;
      if (tab === 'city' && !UI.selectedCityId) return;
      UI.activeTab = tab;
      UI.renderTabs();
      UI.renderSide();
    });
    byId('input-name')?.addEventListener('input', UI.updateCreate);
    byId('town-grid')?.addEventListener('click', (e) => {
      const card = e.target.closest('[data-town]');
      if (!card) return;
      UI.createTown = card.dataset.town;
      UI.renderTowns();
      UI.updateCreate();
    });
    byId('origin-list')?.addEventListener('click', (e) => {
      const card = e.target.closest('[data-origin]');
      if (!card) return;
      UI.createOrigin = card.dataset.origin;
      UI.renderOrigins();
      UI.updateCreate();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (UI.eventOpen) return;
        if (UI._modalState) UI.closeModal();
        else if (BW.Battle.isActive()) return;
      }
      if (e.key === '?' && e.shiftKey) {
        e.preventDefault();
        UI.showHelp();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (BW.state && !BW.Battle.isActive()) {
          S.save(BW.state);
          UI.toast('已存档。', 'success');
        }
      }
    });
    U.bus.on('aiFallback', ({ error }) => {
      if (error) UI.toast('大模型暂不可用，天机已转本地推演。', 'warn');
    });
    U.bus.on('ambition', ({ ambition }) => {
      if (BW.state) UI.toast(`志向推进：${ambition.name}`, 'success');
    });
    U.bus.on('saved', () => UI.updateSaveNote());
  };

  UI.loadSettings = function () {
    try {
      const raw = U.storage.get(BW.SETTINGS_KEY);
      if (raw) UI.settings = { ...UI.settings, ...JSON.parse(raw) };
    } catch (e) { /* ignore */ }
    D.config.mode = UI.settings.aiMode === 'remote' ? 'remote' : 'local';
    D.config.endpoint = UI.settings.endpoint || '/api/director';
    D.config.apiKey = UI.settings.apiKey || '';
    document.documentElement.style.fontSize = UI.settings.fontSize === 'large' ? '17px' : '16px';
    document.body.classList.toggle('reduce-motion', !!UI.settings.reduceMotion);
    UI.updateAIMode();
  };
  UI.saveSettings = function () {
    U.storage.set(BW.SETTINGS_KEY, JSON.stringify(UI.settings));
    D.config.mode = UI.settings.aiMode === 'remote' ? 'remote' : 'local';
    D.config.endpoint = UI.settings.endpoint || '/api/director';
    D.config.apiKey = UI.settings.apiKey || '';
    UI.updateAIMode();
  };
  UI.updateAIMode = function () {
    const el = byId('ai-mode-label');
    if (!el) return;
    const remote = UI.settings.aiMode === 'remote';
    el.classList.toggle('remote', remote);
    el.innerHTML = `<i></i>天机 · ${remote ? '大模型' : '本地'}`;
  };

  UI.ambitionDesc = function (st, ambition) {
    const a = ambition || S.currentAmbition(st);
    if (!a) return '';
    const home = S.currentCity(st);
    const south = home && ['江东', '淮南', '荆襄', '巴蜀'].includes(home.region);
    return south ? a.desc.replace(/六镇/g, '江左').replace(/边镇/g, '江左') : a.desc;
  };

  UI.fillTitle = function () {
    const hasSave = S.hasSave();
    const note = byId('title-save-note');
    if (note) {
      note.textContent = hasSave
        ? '旧卷尚在。翻到上一次落笔之处，继续走。'
        : '一卷未启。六镇与江左的风正从南北来。';
    }
  };

  UI.updateSaveNote = function () {
    const el = byId('autosave-note');
    if (el) el.textContent = '天机已记 · 随时存卷';
  };

  UI.showScreen = function (name) {
    ['screen-title', 'screen-create', 'screen-game'].forEach((id) => {
      const el = byId(id);
      if (el) el.hidden = id !== name;
    });
    document.body.dataset.screen = name;
  };

  UI.showTitle = function () {
    UI.stopAutoTimeline({ persist: false, silent: true });
    UI.closeModal();
    BW.state = BW.state || null;
    UI.showScreen('screen-title');
    UI.fillTitle();
    const hasSave = S.hasSave();
    byId('btn-continue').hidden = !hasSave;
    if (byId('title-hero')) byId('title-hero').innerHTML = UI.heroArt('#c4553f', '#d7b875');
  };

  /* ------------------------------------------------------------------ */
  /* 建角                                                               */
  /* ------------------------------------------------------------------ */
  UI.createTown = 'huaishuo';
  UI.createOrigin = 'soldier';

  UI.showCreate = function () {
    UI.showScreen('screen-create');
    UI.createTown = UI.createTown || 'huaishuo';
    UI.createOrigin = UI.createOrigin || 'soldier';
    UI.renderOrigins();
    UI.renderTowns();
    UI.updateCreate();
    window.setTimeout(() => byId('input-name')?.focus(), 180);
  };

  UI.renderOrigins = function () {
    const box = byId('origin-list');
    if (!box) return;
    box.innerHTML = Object.values(BW.ORIGINS).map((o) => `
      <button class="origin-card ${UI.createOrigin === o.id ? 'selected' : ''}" data-origin="${o.id}">
        <span class="origin-seal">${o.seal}</span>
        <span class="origin-copy"><b>${o.name}</b><small>${o.tagline}</small></span>
      </button>`).join('');
  };

  UI.renderTowns = function () {
    const box = byId('town-grid');
    if (!box) return;
    box.innerHTML = Object.values(BW.TOWNS).sort((a, b) => a.order - b.order).map((t) => {
      const city = BW.CITY_BY_ID[t.cityId];
      return `<button class="town-card ${UI.createTown === t.cityId ? 'selected' : ''}" data-town="${t.cityId}">
        <span class="town-card-index">${String(t.order).padStart(2, '0')}</span>
        <span class="town-card-seal">${t.seal}</span>
        <span class="town-card-name">${t.name.replace('镇', '')}</span>
        <span class="town-card-epithet">${t.epithet}</span>
        <span class="town-card-line">${t.line}</span>
        <span class="town-card-stats"><i>${U.fmtNum(city.garrison)} 守军</i><i>${U.fmtNum(city.granary)} 石</i></span>
      </button>`;
    }).join('');
  };

  UI.updateCreate = function () {
    const town = BW.TOWNS[UI.createTown] || BW.TOWNS.huaishuo;
    const origin = BW.ORIGINS[UI.createOrigin] || BW.ORIGINS.soldier;
    const city = BW.CITY_BY_ID[town.cityId];
    const detail = byId('town-detail');
    if (detail) {
      detail.innerHTML = `
        <div class="town-detail-seal">${town.seal}</div>
        <div class="town-detail-main">
          <div class="town-detail-kicker">${town.epithet} · ${city.level}</div>
          <h3>${town.name}</h3>
          <p>${town.desc}</p>
          <div class="town-bonus-row">${town.bonuses.map((b) => `<span>${b}</span>`).join('')}</div>
          <div class="town-detail-meta">
            <span>户口 <b>${U.fmtNum(city.households)}</b></span>
            <span>人口 <b>${U.fmtNum(city.population)}</b></span>
            <span>世家 <b>${city.gentry} 家</b></span>
            <span>仓廪 <b>${U.fmtNum(city.granary)} 石</b></span>
          </div>
        </div>`;
    }
    const kit = byId('starting-kit');
    if (kit) {
      const silver = (origin.resources.silver || 0) + (town.mods.silver || 0);
      const grain = (origin.resources.grain || 0) + (town.mods.grain || 0) + 5;
      const horses = (origin.resources.horses || 0) + (town.mods.horses || 0);
      kit.innerHTML = `
        <span><i class="kit-icon">银</i>${silver} 两</span>
        <span><i class="kit-icon">粮</i>${grain} 石</span>
        <span><i class="kit-icon">马</i>${horses} 匹</span>
        <span><i class="kit-icon">兵</i>无</span>
        <em>${origin.trait.name} · ${origin.trait.desc}</em>`;
    }
    const start = byId('btn-start-game');
    const history = byId('btn-start-history');
    const name = (byId('input-name')?.value || '').trim();
    if (start) {
      start.disabled = !name;
      start.querySelector('.btn-sub').textContent = name ? `以${name}之名，从${town.name}开始` : '先写下你的名字';
    }
    if (history) {
      history.disabled = !name;
      history.querySelector('.btn-sub').textContent = name ? '时间、剧情、钱粮自动推进' : '先写下你的名字';
    }
  };

  UI.startNewGame = function (auto = false) {
    const name = (byId('input-name')?.value || '').trim();
    if (!name) {
      UI.toast('总得先有个名字。', 'warn');
      byId('input-name')?.focus();
      return;
    }
    const st = S.newGame({ name, townId: UI.createTown, originId: UI.createOrigin });
    st.ui.autoTimeline = !!auto;
    st.ui.historyLine = !!auto;
    BW.state = st;
    UI.showGameScreen(st);
    S.save(st);
    const intro = D.intro(st);
    window.setTimeout(() => UI.openEvent(intro), 500);
  };

  UI.continueGame = function () {
    const loaded = S.load();
    if (!loaded) {
      UI.toast('旧卷受潮，读不出来了。', 'danger');
      return;
    }
    BW.state = loaded;
    UI._gameOverShown = false;
    UI.showGameScreen(loaded);
    if (loaded.ui?.recoveredFromBackup) UI.toast('主存档不可读，已从上一份自动备份恢复。', 'warn', 6200);
    if (!loaded.story.introDone) {
      const intro = D.intro(loaded);
      window.setTimeout(() => UI.openEvent(intro), 500);
    } else {
      UI.toast('旧卷已续。', 'success');
      if (loaded.ui.autoTimeline) {
        window.setTimeout(() => UI.startAutoTimeline({ silent: true }), 700);
      }
    }
  };

  UI.archiveDate = function (data) {
    if (!data?.date) return '未知年月';
    return `${data.date.year}年${data.date.month}月`;
  };

  UI.archiveMeta = function (data) {
    if (!data) return '空档案';
    const faction = BW.FACTIONS[data.player?.faction]?.name || data.player?.faction || '无主';
    const city = BW.CITY_BY_ID[data.locationId]?.name || '边地';
    return `${data.player?.name || '无名'} · ${faction} · ${city} · ${UI.archiveDate(data)}`;
  };

  UI.loadArchived = function (data) {
    if (!data) { UI.toast('此卷已损坏，读不出来。', 'danger'); return false; }
    BW.state = data;
    UI._gameOverShown = false;
    UI.showGameScreen(data);
    S.save(data);
    UI.toast('旧卷已读，接着走。', 'success');
    if (!data.story?.introDone) {
      const intro = D.intro(data);
      window.setTimeout(() => UI.openEvent(intro), 500);
    } else if (data.ui?.autoTimeline) {
      window.setTimeout(() => UI.startAutoTimeline({ silent: true }), 700);
    }
    return true;
  };

  UI.openArchives = function (st) {
    const mainRaw = U.storage.get(BW.SAVE_KEY);
    const backupRaw = U.storage.get(S.SAVE_BACKUP_KEY);
    const readMeta = (raw) => {
      if (!raw) return null;
      try { return JSON.parse(raw); } catch (e) { return null; }
    };
    const mainData = readMeta(mainRaw);
    const backupData = readMeta(backupRaw);
    const slots = S.listSlots();
    const row = (label, data, actions) => `<div class="join-card archive-row">
      <span class="join-seal">${esc(label.slice(-1) || '档')}</span>
      <span class="join-copy"><b>${esc(label)}</b><em>${data ? esc(UI.archiveMeta(data)) : '尚无档案'}</em></span>
      <span class="join-tail">${actions || ''}</span>
    </div>`;
    const loadBtn = (kind) => `<button class="btn btn-text btn-sm" data-archive-load="${kind}">读取</button>`;
    const mainRow = row('主存档', mainData, mainData ? loadBtn('main') : '');
    const backupRow = row('自动备份', backupData, backupData ? loadBtn('backup') : '');
    const slotRows = slots.map((s) => row(`档案${s.index}`, s.data,
      (st ? `<button class="btn btn-text btn-sm" data-archive-save="${s.index}">存</button>` : '')
      + (s.data ? `<button class="btn btn-text btn-sm" data-archive-load="slot${s.index}">读</button>` : '')
      + (s.data ? `<button class="btn btn-text btn-sm" data-archive-delete="${s.index}">删</button>` : '')
    )).join('');
    UI.openModal({
      title: '读取档案',
      kicker: '旧 卷 · 档 案',
      seal: '档',
      size: 'lg',
      body: `
        <p class="modal-lead">可以读取主存档、上一份自动备份或三份手动档案，也可以导入从别处保存的档案文件。读取会覆盖当前进度。</p>
        <div class="join-list">${mainRow}${backupRow}${slotRows}</div>
        <div class="settings-inline wrap" style="margin-top:14px">
          <button class="btn btn-ghost btn-sm" data-archive-import="1">导入档案文件</button>
          ${st ? '<button class="btn btn-ghost btn-sm" data-archive-export="1">导出当前档案</button>' : ''}
          <input id="archive-import-file" type="file" accept=".json,.txt,application/json,text/plain" hidden>
        </div>
        <p class="side-note">手动档案只保存在本机；导出文件可用于备份或换机。</p>`,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">关闭</button></div>',
      onMount: (layer) => {
        const loadByKind = async (kind) => {
          const isCurrent = !!BW.state;
          if (isCurrent) {
            const ok = await UI.confirm({
              title: '读取档案', text: '当前进度会被覆盖。确定读取这份档案吗？',
              confirmText: '读取', cancelText: '再想想', danger: true, seal: '读',
            });
            if (!ok) return;
          }
          let data = null;
          if (kind === 'main') data = S.importSave(mainRaw);
          else if (kind === 'backup') data = S.importSave(backupRaw);
          else if (kind.startsWith('slot')) data = S.loadSlot(Number(kind.slice(4)));
          if (!data) { UI.toast('档案损坏或不存在。', 'danger'); return; }
          if (kind === 'backup') data.ui = { ...(data.ui || {}), recoveredFromBackup: true };
          UI.closeModal();
          UI.loadArchived(data);
        };
        layer.querySelectorAll('[data-archive-load]').forEach((b) => {
          b.addEventListener('click', () => loadByKind(b.dataset.archiveLoad));
        });
        layer.querySelectorAll('[data-archive-save]').forEach((b) => {
          b.addEventListener('click', () => {
            if (!st) return;
            const ok = S.saveSlot(st, Number(b.dataset.archiveSave));
            UI.toast(ok ? '已写入手动档案。' : '写入失败。', ok ? 'success' : 'danger');
          });
        });
        layer.querySelectorAll('[data-archive-delete]').forEach((b) => {
          b.addEventListener('click', async () => {
            const ok = await UI.confirm({
              title: '删除档案', text: '这份手动档案会被永久删除。',
              confirmText: '删除', cancelText: '取消', danger: true, seal: '删',
            });
            if (!ok) return;
            S.deleteSlot(Number(b.dataset.archiveDelete));
            UI.toast('档案已删除。', 'success');
            UI.closeModal();
            UI.openArchives(st);
          });
        });
        layer.querySelector('[data-archive-import]')?.addEventListener('click', () => {
          layer.querySelector('#archive-import-file')?.click();
        });
        layer.querySelector('#archive-import-file')?.addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const text = await file.text();
          const data = S.importSave(text);
          if (!data) { UI.toast('档案格式不正确，读不出来。', 'danger'); return; }
          if (BW.state) {
            const ok = await UI.confirm({
              title: '导入档案', text: `将读取 ${file.name}，当前进度会被覆盖。`,
              confirmText: '读取', cancelText: '取消', danger: true, seal: '读',
            });
            if (!ok) return;
          }
          UI.closeModal();
          UI.loadArchived(data);
        });
        layer.querySelector('[data-archive-export]')?.addEventListener('click', () => {
          if (!st) return;
          const encoded = S.exportSave(st);
          if (!encoded) { UI.toast('导出失败。', 'danger'); return; }
          const blob = new Blob([encoded], { type: 'text/plain;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `beiwei-archive-${st.player.name || 'save'}-${st.date.year}-${st.date.month}.txt`;
          a.click();
          URL.revokeObjectURL(url);
          UI.toast('档案已导出。', 'success');
        });
      },
    });
  };

  UI.showGameScreen = function (st) {
    UI.showScreen('screen-game');
    UI.activeTab = 'army';
    UI.selectedCityId = st.locationId;
    UI._gameOverShown = false;
    UI._lastCharSig = '';
    byId('btn-save')?.removeAttribute('disabled');
    if (BW.Map && !BW.Map.ready) {
      BW.Map.init(byId('map-canvas'));
    }
    BW.Map.setState(st);
    BW.Map.setSelected(st.locationId);
    UI.refresh();
    UI.updateAIMode();
    UI.renderAuto();
  };

  /* ------------------------------------------------------------------ */
  /* 主界面刷新                                                         */
  /* ------------------------------------------------------------------ */
  UI.refresh = function () {
    const st = BW.state;
    if (!st || byId('screen-game').hidden) return;
    UI.renderTopbar(st);
    UI.renderCharacter(st);
    UI.renderTabs();
    UI.renderActions(st);
    if (BW.Map) {
      BW.Map.setState(st);
      BW.Map.setSelected(UI.selectedCityId || st.locationId);
      BW.Map.updateLegend();
    }
    UI.updateMapHeader(st);
    UI.renderSide();
    UI.renderAuto();
    S.checkUnification(st);
    UI.playWorldAnimations(st);
    if (st.phase === 'dead') UI.checkGameOver();
  };

  UI._worldAnimating = false;

  UI.playWorldAnimations = function (st) {
    if (!st || UI._worldAnimating || byId('screen-game').hidden) return;
    const queue = st.world?.factionFallQueue;
    if (queue?.length) {
      const item = queue.shift();
      UI.showFactionFall(st, item);
      return;
    }
    if (st.world?.unified && !st.ui?.unificationShown) {
      st.ui = st.ui || {};
      st.ui.unificationShown = true;
      UI.showUnification(st);
    }
  };

  UI.showFactionFall = function (st, item) {
    if (!item) return;
    UI._worldAnimating = true;
    const layer = document.createElement('div');
    layer.className = 'world-anim faction-fall';
    layer.innerHTML = `
      <div class="world-anim-ink"></div>
      <div class="world-anim-body">
        <span class="world-anim-kicker">国 灭 · ${esc(item.date || '')}</span>
        <span class="world-anim-seal" style="--fall-color:${item.color || '#8a7660'}">${esc(item.seal || '亡')}</span>
        <h2>${esc(item.name || '某势力')}</h2>
        <p>${esc(item.city ? `${item.city}失守，` : '')}最后一面旗落下，${esc(item.name || '此势力')}亡。</p>
        <small>点击任意处继续</small>
      </div>`;
    document.body.appendChild(layer);
    requestAnimationFrame(() => layer.classList.add('is-open'));
    let finished = false;
    const finish = () => {
      if (finished || !layer.isConnected) return;
      finished = true;
      layer.classList.remove('is-open');
      layer.classList.add('is-leaving');
      window.setTimeout(() => {
        layer.remove();
        UI._worldAnimating = false;
        UI.playWorldAnimations(st);
      }, 420);
    };
    layer.addEventListener('click', finish);
    window.setTimeout(finish, UI.settings.reduceMotion ? 900 : 2600);
  };

  UI.showUnification = function (st) {
    UI._worldAnimating = true;
    const layer = document.createElement('div');
    layer.className = 'world-anim unification';
    layer.innerHTML = `
      <div class="world-anim-ink"></div>
      <div class="world-anim-body">
        <span class="world-anim-kicker">海 内 · 一 统</span>
        <span class="world-anim-seal">统</span>
        <h2>天下归一</h2>
        <p>${esc(st.player.name)}的旗帜插遍天下城池。自此山河一色，再无人能与你争这九州。</p>
        <small>点击任意处继续</small>
      </div>`;
    document.body.appendChild(layer);
    requestAnimationFrame(() => layer.classList.add('is-open'));
    let finished = false;
    const finish = () => {
      if (finished || !layer.isConnected) return;
      finished = true;
      layer.classList.remove('is-open');
      layer.classList.add('is-leaving');
      window.setTimeout(() => {
        layer.remove();
        UI._worldAnimating = false;
        if (BW.state) S.save(BW.state);
        if (BW.UI) BW.UI.toast('天下一统。', 'success', 5000);
      }, 700);
    };
    layer.addEventListener('click', finish);
    window.setTimeout(finish, UI.settings.reduceMotion ? 1200 : 5200);
  };

  UI.renderTopbar = function (st) {
    const city = S.currentCity(st);
    const faction = S.faction(st, st.player.faction);
    const weather = st.weather || BW.WEATHERS.clear;
    byId('top-date').textContent = S.dateText(st);
    byId('top-location').textContent = `${city ? city.name : '边地'} · ${faction ? faction.name : '无主'}`;
    byId('top-weather').innerHTML = `<span class="w-icon">${weather.icon || '☁'}</span><span>${weather.name}</span>`;
    byId('top-weather').title = weather.text || '';
    byId('top-silver').textContent = U.fmtNum(st.resources.silver);
    byId('top-grain').textContent = U.fmtNum(st.resources.grain);
    byId('top-army').textContent = U.fmtNum(S.totalTroops(st));
    byId('top-morale').textContent = st.army.units.length ? S.armyMorale(st) : '—';
    byId('top-morale').closest('.resource-chip')?.classList.toggle('low', st.army.units.length && S.armyMorale(st) < 35);
    UI.updateAIMode();
  };

  UI.renderCharacter = function (st) {
    const sig = `${st.player.faction}:${st.player.rank}:${st.player.health}:${st.player.name}:${st.player.title}`;
    if (UI._lastCharSig !== sig) {
      UI._lastCharSig = sig;
      const faction = S.faction(st, st.player.faction);
      const art = byId('char-art');
      if (art) art.innerHTML = UI.heroArt(faction?.color || '#b84c38', '#d7b875');
      const seal = byId('char-seal');
      if (seal) seal.textContent = S.rankData(st).name.slice(0, 1) || '卒';
      const wrap = byId('char-art-wrap');
      if (wrap) wrap.dataset.rank = st.player.rank;
    }
    byId('char-name').textContent = st.player.name;
    byId('char-title').textContent = st.player.title;
    byId('char-origin').textContent = st.player.originName;
    byId('char-health').textContent = `${Math.round(st.player.health)}`;
    byId('char-fame').textContent = Math.round(st.player.fame);
    const faction = S.faction(st, st.player.faction);
    byId('char-faction').textContent = faction?.name || '无主';
    byId('char-faction').style.color = faction?.color || 'inherit';
    const healthBar = byId('char-health-bar');
    if (healthBar) {
      const hPct = U.clamp((st.player.health / st.player.healthMax) * 100, 0, 100);
      healthBar.style.width = hPct + '%';
      healthBar.classList.toggle('low', hPct < 35);
    }
    const attrs = [
      ['武略', st.player.martial],
      ['机谋', st.player.cunning],
      ['商贾', st.player.commerce],
      ['治政', st.player.governance],
      ['魅力', st.player.charisma],
    ];
    const attrBox = byId('char-attributes');
    if (attrBox) {
      attrBox.innerHTML = attrs.map(([name, v]) => `
        <div class="char-attr" title="${name} ${v}">
          <span>${name}</span>
          <i><b style="width:${v}%"></b></i>
          <em>${v}</em>
        </div>`).join('');
    }
    const ambition = S.currentAmbition(st);
    const next = S.nextAmbition(st);
    byId('ambition-name').textContent = ambition.name;
    byId('ambition-desc').textContent = UI.ambitionDesc(st, ambition);
    byId('ambition-bar').style.width = (S.ambitionProgress(st) || 0) + '%';
    byId('ambition-next').textContent = next && next.name !== ambition.name ? `下一步：${next.name}` : '已至当世之极';
    const recent = (st.log || [])
      .filter((l) => ['story', 'war', 'court', 'army', 'milestone', 'major'].includes(l.type))
      .slice(0, 2);
    const recentBox = byId('char-recent');
    if (recentBox) {
      recentBox.innerHTML = recent.length
        ? `<span class="recent-label">近日</span>${recent.map((l) => `<p>${esc(l.text.replace(/^【[^】]+】/, ''))}</p>`).join('')}`
        : '<span class="recent-label">风物</span><p>边地的风照旧吹着，像是什么都没有发生。</p>';
    }
    byId('char-trait').textContent = `「${st.player.trait}」${st.player.traitDesc}`;
    byId('char-trait').title = st.player.traitDesc;
  };

  UI.renderTabs = function () {
    const tabs = byId('side-tabs');
    if (!tabs) return;
    const cityBtn = byId('tab-city-btn');
    if (cityBtn) {
      cityBtn.classList.toggle('hidden', !UI.selectedCityId);
      const c = UI.selectedCityId ? S.getCity(BW.state, UI.selectedCityId) : null;
      cityBtn.textContent = c ? c.name : '城邑';
    }
    const suppressBtn = byId('tab-suppress-btn');
    const showSuppress = !!(BW.state && S.suppressionTabVisible(BW.state));
    if (suppressBtn) suppressBtn.classList.toggle('hidden', !showSuppress);
    if (!showSuppress && UI.activeTab === 'suppress') UI.activeTab = 'court';
    tabs.querySelectorAll('button[data-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === UI.activeTab);
      b.classList.toggle('hidden', (b.dataset.tab === 'city' && !UI.selectedCityId) || (b.dataset.tab === 'suppress' && !showSuppress));
    });
  };

  UI.renderActions = function (st) {
    const dock = byId('action-dock');
    if (!dock) return;
    const items = A.dock(st);
    dock.innerHTML = items.map(([id, x]) => {
      const d = x.def;
      const disabled = !x.ok;
      return `<button class="act-btn ${disabled ? 'disabled' : ''}" data-action="${id}" title="${esc(x.ok ? d.desc : x.reason)}">
        <span class="act-seal">${d.seal}</span>
        <span class="act-label">${d.label}</span>
        <span class="act-days">${d.days ? d.days + '日' : '—'}</span>
      </button>`;
    }).join('');
    dock.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (UI.isBusy()) {
          UI.toast('先将眼前的事做完。', 'warn');
          return;
        }
        UI.selectedCityId = st.locationId;
        A.execute(st, btn.dataset.action);
      });
    });
  };

  UI.updateMapHeader = function (st) {
    const city = S.currentCity(st);
    byId('map-stage-era').textContent = S.dateText(st);
    byId('map-stage-name').textContent = st.story.chapter || S.chapterTitle(st);
    byId('map-objective').textContent = S.currentObjective(st);
  };

  /* ------------------------------------------------------------------ */
  /* 侧栏                                                               */
  /* ------------------------------------------------------------------ */
  UI.renderSide = function () {
    const st = BW.state;
    if (!st) return;
    const content = byId('side-content');
    if (!content) return;
    if (UI.activeTab === 'city') {
      if (!UI.selectedCityId) { UI.activeTab = 'army'; UI.renderTabs(); }
      else content.innerHTML = UI.cityTabHTML(st, S.getCity(st, UI.selectedCityId));
      UI.bindSide(content, st);
      return;
    }
    if (UI.activeTab === 'territory') content.innerHTML = UI.territoryTabHTML(st);
    else if (UI.activeTab === 'suppress') content.innerHTML = UI.suppressionTabHTML(st);
    else if (UI.activeTab === 'court') content.innerHTML = UI.courtTabHTML(st);
    else if (UI.activeTab === 'world') content.innerHTML = UI.worldTabHTML(st);
    else content.innerHTML = UI.armyTabHTML(st);
    UI.bindSide(content, st);
  };

  UI.bindSide = function (content, st) {
    content.querySelectorAll('[data-side-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.sideAction;
        if (UI.isBusy()) return;
        if (id === 'tab-army') { UI.activeTab = 'army'; UI.renderTabs(); UI.renderSide(); return; }
        if (id === 'close-city') { UI.selectedCityId = null; UI.activeTab = 'army'; UI.renderTabs(); UI.renderSide(); return; }
        if (id === 'open-court') { UI.openCourt(st); return; }
        if (id === 'open-recruit') { UI.openRecruit(st); return; }
        if (id === 'open-reward') { UI.openReward(st); return; }
        if (id === 'open-generals') { UI.openGenerals(st); return; }
        if (id === 'split-army') { UI.openSplitArmy(st); return; }
        if (id === 'dispatch-detachment') { UI.openSendDetachment(st, btn.dataset.detachmentId); return; }
        if (id === 'open-siege') {
          const id2 = btn.dataset.cityId;
          if (id2) UI.openCampaignFor(st, id2);
          return;
        }
        if (id === 'open-character') { UI.showCharacter(); return; }
        if (id === 'focus-city') {
          const id2 = btn.dataset.cityId;
          if (id2) { UI.selectCity(id2); BW.Map.focusCity(id2, 2.1); }
          return;
        }
        if (id === 'city-action') {
          const cityId = btn.dataset.cityId;
          const actionId = btn.dataset.actionId;
          if (cityId && actionId) A.cityAction(st, cityId, actionId);
          return;
        }
        if (id === 'assign-city-general') {
          UI.openCityGeneral(st, btn.dataset.cityId);
          return;
        }
        if (id === 'buy-city') {
          UI.openBuyCity(st, btn.dataset.cityId);
          return;
        }
        if (id === 'travel-city') {
          const id2 = btn.dataset.cityId;
          if (id2) UI.openTravel(st, id2);
          return;
        }
        if (id === 'unit-detail') {
          UI.openUnitDetail(btn.dataset.unitId);
          return;
        }
        if (id === 'world-codex') { UI.showCodex(); return; }
        if (id === 'join-lord') {
          const joinCheck = S.canJoinFaction(st);
          if (!joinCheck.ok) {
            UI.toast(joinCheck.reason, 'warn', 5200);
            return;
          }
          UI.confirmJoinLord(btn.dataset.faction);
          return;
        }
        if (id === 'open-grain-market') {
          const id2 = btn.dataset.cityId;
          if (id2) UI.openGrainMarket(st, id2);
          return;
        }
        if (id === 'pacify-bandits') { A.pacifyBandits(st); return; }
        if (id === 'open-suppression') { UI.activeTab = 'suppress'; UI.renderTabs(); UI.renderSide(); return; }
        if (id === 'seek-aid') { UI.openAid(st); return; }
        if (id === 'request-suppression') { UI.requestSuppression(st); return; }
        if (id === 'suppression-cycle') { S.cycleSuppressionTarget(st); UI.renderSide(); return; }
        if (id === 'suppression-attack') {
          const id2 = btn.dataset.cityId;
          if (id2) {
            UI.selectCity(id2);
            BW.Map.focusCity(id2, 2.1);
            UI.openCampaignFor(st, id2);
          }
          return;
        }
        if (id === 'tab-court') { UI.activeTab = 'court'; UI.renderTabs(); UI.renderSide(); return; }
        if (id === 'open-city-tab') {
          const id2 = btn.dataset.cityId;
          if (id2) UI.selectCity(id2);
          return;
        }
        if (id === 'declare-independent') { UI.confirmIndependence(st); return; }
        if (id === 'claim-kingdom') { UI.openDynastyName(st, 'kingdom'); return; }
        if (id === 'claim-empire') { UI.openDynastyName(st, 'empire'); return; }
        if (id === 'install-puppet') { UI.openPuppet(st); return; }
        if (id === 'issue-edict') { UI.openEdict(st); return; }
        if (id === 'bulk-armor') { UI.openBulkArmor(st); return; }
        if (id === 'det-general') { UI.openDetachmentGeneral(st, btn.dataset.detachmentId); return; }
        if (id === 'upgrade-siege-gear') { UI.openSiegeGear(st); return; }
        if (id === 'leave-lord') { UI.confirmLeaveLord(st); return; }
      });
    });
  };

  UI.tipData = function (btn) {
    if (!btn) return { title: '按钮', desc: '点击执行此操作。' };
    const action = btn.dataset.sideAction || btn.dataset.action || '';
    const cityAction = btn.dataset.actionId || '';
    const tab = btn.dataset.tab || '';
    const id = btn.id || '';
    let entry = null;
    if (action === 'city-action' && UI.BUTTON_TIPS[cityAction]) entry = UI.BUTTON_TIPS[cityAction];
    else if (action && UI.BUTTON_TIPS[action]) entry = UI.BUTTON_TIPS[action];
    else if (id && UI.BUTTON_TIPS[id]) entry = UI.BUTTON_TIPS[id];
    else if (tab) {
      const tabs = {
        army: ['军府', '查看部曲、将领、募兵、补甲、分兵与粮饷。'],
        city: ['城邑', '查看当前城池的人口、守军、粮草、世家与施政。'],
        territory: ['领地', '查看治下城池、资源与地方治理。'],
        suppress: ['平叛', '查看平叛军务、目标与进度。'],
        court: ['朝堂', '处理投效、朝议、恩宠、猜疑与自立。'],
        world: ['天下', '查看势力排名、军阀、战争与世界纪事。'],
      };
      if (tabs[tab]) entry = tabs[tab];
    }
    if (entry) return { title: entry[0], desc: entry[1] };
    if (btn.dataset.siege) return { title: '围城操作', desc: '执行这项围城决策；不同选择消耗不同时间与兵力。' };
    if (btn.dataset.move) return { title: '战法', desc: '在手动战阵中执行此战法。' };
    if (btn.dataset.modalClose != null) return { title: '关闭', desc: '关闭当前弹层，不执行操作。' };
    if (btn.dataset.helpCodex) return { title: '翻看史鉴', desc: '跳到历史背景与史册。' };
    if (btn.dataset.helpGame) return { title: '回到玩法', desc: '回到玩法说明。' };
    const label = (btn.getAttribute('aria-label') || btn.title || btn.textContent || '')
      .replace(/\s+/g, ' ').trim().slice(0, 28);
    return {
      title: label || '此按钮',
      desc: btn.disabled
        ? '当前不可用；满足条件后才能执行。'
        : '点击执行这个操作。',
    };
  };

  UI.tipText = function (btn) {
    const t = UI.tipData(btn);
    return `${t.title}：${t.desc}`;
  };

  UI.decorateButtons = function (root = document) {
    if (!root?.querySelectorAll) return;
    root.querySelectorAll('button').forEach((btn) => {
      if (!btn.title) btn.title = UI.tipText(btn);
    });
  };

  UI.installButtonTips = function () {
    if (UI._tipInstalled) return;
    UI._tipInstalled = true;
    let tip = document.getElementById('ui-tip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'ui-tip';
      tip.className = 'ui-tip';
      tip.setAttribute('role', 'tooltip');
      document.body.appendChild(tip);
    }
    UI._tipEl = tip;
    const hide = () => {
      window.clearTimeout(UI._tipTimer);
      UI._tipButton = null;
      tip.classList.remove('show');
    };
    const show = (btn) => {
      const t = UI.tipData(btn);
      tip.textContent = `${t.title}：${t.desc}`;
      const rect = btn.getBoundingClientRect();
      tip.classList.add('show');
      const tw = tip.offsetWidth;
      const th = tip.offsetHeight;
      let left = U.clamp(rect.left + rect.width / 2 - tw / 2, 10, window.innerWidth - tw - 10);
      let top = rect.top - th - 10;
      if (top < 10) top = rect.bottom + 10;
      tip.style.left = `${left}px`;
      tip.style.top = `${Math.round(top)}px`;
    };
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch') return;
      const btn = e.target.closest?.('button');
      if (!btn) { hide(); return; }
      if (btn === UI._tipButton) return;
      UI._tipButton = btn;
      window.clearTimeout(UI._tipTimer);
      UI._tipTimer = window.setTimeout(() => {
        if (UI._tipButton === btn && btn.isConnected) show(btn);
      }, 120);
    });
    document.addEventListener('pointerout', (e) => {
      const btn = e.target.closest?.('button');
      if (!btn) return;
      if (e.relatedTarget && btn.contains(e.relatedTarget)) return;
      hide();
    });
    document.addEventListener('focusin', (e) => {
      const btn = e.target.closest?.('button');
      if (btn) {
        UI._tipButton = btn;
        show(btn);
      }
    });
    document.addEventListener('focusout', hide);
    document.addEventListener('pointerdown', hide);
    window.addEventListener('scroll', hide, { passive: true });
    window.addEventListener('resize', hide);
    UI.decorateButtons(document);
    if (window.MutationObserver) {
      const observer = new MutationObserver((records) => {
        records.forEach((rec) => {
          rec.addedNodes.forEach((node) => {
            if (node.nodeType !== 1 || node.id === 'ui-tip') return;
            if (node.tagName === 'BUTTON') {
              if (!node.title) node.title = UI.tipText(node);
            } else {
              UI.decorateButtons(node);
            }
          });
        });
      });
      observer.observe(document.body, { childList: true, subtree: true });
      UI._tipObserver = observer;
    }
  };

  UI.installCityAlerts = function () {
    if (UI._cityAlertsInstalled) return;
    UI._cityAlertsInstalled = true;
    let root = document.getElementById('city-alert-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'city-alert-root';
      root.className = 'city-alert-root';
      root.setAttribute('aria-live', 'assertive');
      document.body.appendChild(root);
    }
    UI._cityAlertRoot = root;
    U.bus.on('cityChanged', (payload) => {
      const state = payload?.st;
      const city = payload?.city;
      if (!state || state !== BW.state || !city) return;
      if (!byId('screen-game') || byId('screen-game').hidden) return;
      const playerF = state.player.faction;
      const oldF = payload.oldFaction;
      const newF = city.faction;
      const gained = newF === playerF || newF === 'player';
      const lost = oldF === playerF || oldF === 'player';
      if (!gained && !lost) return;
      UI.showCityAlert(state, city, oldF, newF, lost ? 'loss' : 'gain');
    });
    U.bus.on('playerEscaped', (payload) => {
      if (!payload?.st || payload.st !== BW.state || !payload.toCity) return;
      UI.toast(`你自${payload.fromCity.name}突围，退往最近的边境${payload.toCity.name}。`, 'warn', 5600);
      UI.refresh();
    });
  };

  UI.showCityAlert = function (st, city, oldFaction, newFaction, kind) {
    const root = UI._cityAlertRoot || document.getElementById('city-alert-root');
    if (!root) return;
    const oldF = S.faction(st, oldFaction);
    const newF = S.faction(st, newFaction);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `city-alert ${kind}`;
    card.innerHTML = `<span class="city-alert-seal">${kind === 'loss' ? '陷' : '附'}</span>
      <span class="city-alert-copy"><b>${kind === 'loss' ? '城池陷落' : '城池归附'} · ${esc(city.name)}</b>
        <small>${kind === 'loss'
          ? `${esc(oldF?.name || '我势力')} → ${esc(newF?.name || '敌军')}`
          : `${esc(oldF?.name || '敌势力')} → ${esc(newF?.name || '我势力')}`}</small></span>`;
    card.addEventListener('click', () => {
      UI.selectCity(city.id);
      if (BW.Map) BW.Map.focusCity(city.id, 2.1);
      card.remove();
    });
    root.appendChild(card);
    requestAnimationFrame(() => card.classList.add('show'));
    while (root.children.length > 4) root.firstElementChild?.remove();
    window.setTimeout(() => {
      card.classList.remove('show');
      window.setTimeout(() => card.remove(), 280);
    }, 4600);
  };

  UI.armyTabHTML = function (st) {
    const troops = S.totalTroops(st);
    const morale = S.armyMorale(st);
    const capacity = S.armyCapacity(st);
    const breakdown = S.moraleBreakdown(st);
    const rank = S.rankData(st);
    const next = S.nextRank(st);
    const units = st.army.units;
    const general = S.armyGeneral(st);
    const generalBonus = S.generalBonus(st);
    const detachments = st.detachments || [];
    const armorQuote = S.armyArmorUpgradeQuote(st);
    const canChooseLord = S.canJoinFaction(st).ok;
    const unitHTML = units.length ? units.map((u) => {
      const type = BW.UNIT_TYPES[u.type] || BW.UNIT_TYPES['步'];
      const loyaltyClass = u.loyalty < 30 ? 'danger' : u.loyalty < 55 ? 'warn' : '';
      return `<button class="unit-row" data-side-action="unit-detail" data-unit-id="${u.id}">
        <span class="unit-type" style="--type-color:${type.color}">${u.type}</span>
        <span class="unit-copy">
          <b>${esc(u.name)} ${u.captive ? '<em>新附</em>' : ''}</b>
          <small>${U.fmtInt(u.size)} 人 · 甲 ${u.armor || 0}% · 攻 ${u.atk} · 防 ${u.def} · 训 ${u.training}</small>
          <span class="unit-mini">
            <i class="mini-loyalty ${loyaltyClass}"><b style="width:${u.loyalty}%"></b></i>
            <em>忠 ${u.loyalty}</em>
            <i class="mini-morale"><b style="width:${u.morale}%"></b></i>
            <em>气 ${u.morale}</em>
          </span>
        </span>
        <span class="unit-arrow">›</span>
      </button>`;
    }).join('') : `
      <div class="side-empty">
        <span class="empty-seal">孤</span>
        <h4>你仍是孤身一人</h4>
        <p>${canChooseLord ? '没有部曲，就没有攻城略地的本钱。先在城中募一队乡勇，或投效一方，借主上之势。' : '没有部曲，就没有攻城略地的本钱。先去募一队乡勇，再入府议事。'}</p>
        <div class="empty-actions">
          <button class="btn btn-primary btn-sm" data-side-action="open-recruit">募兵</button>
          <button class="btn btn-ghost btn-sm" data-side-action="open-court">${canChooseLord ? '择主' : '入府'}</button>
        </div>
      </div>`;

    return `
      <section class="side-section army-overview">
        <div class="side-section-head">
          <div><span class="eyebrow">军 府</span><h3>${esc(st.army.name || '部曲')}</h3></div>
          <span class="rank-pill">${esc(rank.name)}</span>
        </div>
        <div class="army-gauge-row">
          <div class="army-gauge">
            <span class="gauge-label">军心 <b>${units.length ? morale : '—'}</b></span>
            <div class="gauge-track morale"><i style="width:${units.length ? morale : 0}%"></i></div>
            <small>${units.length ? (morale >= 70 ? '可用' : morale >= 40 ? '疲敝' : '将溃') : '尚无部曲'}</small>
          </div>
          <div class="army-gauge">
            <span class="gauge-label">军需 <b>${st.army.supply}</b></span>
            <div class="gauge-track supply"><i style="width:${st.army.supply}%"></i></div>
            <small>${st.army.arrears ? `欠饷 ${st.army.arrears} 月` : '按月支给'}</small>
          </div>
        </div>
        <div class="army-numbers">
          <div><span>部曲</span><b>${U.fmtInt(troops)}<small> / ${U.fmtNum(capacity)}</small></b></div>
          <div><span>披甲率</span><b>${S.armyArmor(st)}%</b></div>
          <div><span>别部</span><b>${U.fmtInt(S.detachmentTroops(st))}</b></div>
          <div><span>忠心</span><b>${units.length ? S.avgLoyalty(st) : '—'}</b></div>
          <div><span>训练</span><b>${units.length ? S.avgTraining(st) : '—'}</b></div>
          <div><span>胜仗</span><b>${st.army.victories}</b></div>
        </div>
        <div class="army-progress">
          <span>官职晋升</span>
          <div class="gauge-track merit"><i style="width:${next && next.merit ? Math.min(100, (st.player.merit / next.merit) * 100) : 100}%"></i></div>
          <small>${next && next.name !== rank.name ? `${st.player.merit} / ${next.merit} 军功 · 下一阶 ${next.title}` : '已至高位'}</small>
        </div>
        <div class="quick-row">
          <button class="quick-btn" data-side-action="open-recruit"><span>募</span>募兵</button>
          <button class="quick-btn" data-side-action="open-reward"><span>赏</span>发赏</button>
          <button class="quick-btn" data-side-action="open-generals"><span>将</span>将府</button>
          <button class="quick-btn" data-side-action="split-army"><span>分</span>分兵</button>
          <button class="quick-btn" data-side-action="open-court"><span>朝</span>仕途</button>
        </div>
        <div class="siege-gear-row">
          <span>攻城器械 <b>${st.army.siegeGear || 0}%</b><small> / 100 · 器械越高，强攻越易</small></span>
          <button class="btn btn-ghost btn-sm" data-side-action="upgrade-siege-gear" ${(st.army.siegeGear || 0) >= 100 || st.resources.silver < S.siegeGearCost(st) ? 'disabled' : ''}>打造 · ${U.fmtNum(S.siegeGearCost(st))} 两</button>
        </div>
        ${armorQuote.ok ? `<div class="armor-bulk-row">
          <span>全军 ${U.fmtInt(armorQuote.troops)} 人 · 一次补甲 +5%</span>
          <button class="btn btn-ghost btn-sm" data-side-action="bulk-armor" ${st.resources.silver < armorQuote.cost ? 'disabled' : ''}>${U.fmtNum(armorQuote.cost)} 两</button>
        </div>` : ''}
      </section>
      <section class="side-section general-overview">
        <div class="side-subhead"><span>领兵大将</span><small>${general ? '主帅' : '未设'}</small></div>
        <div class="general-row">
          <span class="general-seal">${general ? esc(general.seal) : '将'}</span>
          <span class="general-copy">
            <b>${general ? esc(general.name) : '未设主帅'}</b>
            <small>${general
              ? `统 ${general.command} · 攻 +${Math.round(generalBonus.attack * 100)}% · 守 +${Math.round(generalBonus.defense * 100)}% · 士气 +${generalBonus.morale}`
              : '任一大将可增益所部攻势、守御、士气与训练。'}</small>
          </span>
          <button class="btn btn-ghost btn-sm" data-side-action="open-generals">将府</button>
        </div>
      </section>
      <section class="side-section">
        <div class="side-subhead"><span>部曲</span><small>${units.length} / ${S.maxUnits(st)} 部</small></div>
        <div class="unit-list">${unitHTML}</div>
      </section>
      ${detachments.length ? `<section class="side-section detachment-card">
        <div class="side-subhead"><span>别部</span><small>${detachments.length} 支 · ${U.fmtInt(S.detachmentTroops(st))} 人</small></div>
        <div class="detachment-list">${detachments.map((d) => {
          const troops = d.units.reduce((n, u) => n + u.size, 0);
          const g = d.generalId ? (st.generals || []).find((x) => x.id === d.generalId) : null;
          const commander = g ? g.name : (d.commanderName || '');
          return `<div class="detachment-row">
            <span class="detachment-seal">别</span>
            <span class="detachment-copy"><b>${esc(d.name)}</b><small>${commander ? esc(commander) + ' · ' : ''}${U.fmtInt(troops)} 人 · ${esc(S.getCity(st, d.locationId)?.name || '驻地')} · ${esc(d.status)}${d.status === '行军' ? `（${d.daysLeft} 日）` : ''}</small></span>
            <button class="btn btn-text btn-sm" data-side-action="det-general" data-detachment-id="${d.id}">将领</button>
            <button class="btn btn-text btn-sm" data-side-action="dispatch-detachment" data-detachment-id="${d.id}">调往</button>
          </div>`;
        }).join('')}</div>
      </section>` : ''}
      <section class="side-section army-hint">
        <div class="hint-icon">气</div>
        <p>忠心影响军心；军心影响伤害、守城与劝降。欠饷、败仗、俘虏混编都会让忠心下滑。别部可单独调往其他城池，敌军城池会自动进击，行军按日推进。城中守军按人口征发，只能守城，不能调出野战或攻城。</p>
      </section>`;
  };

  UI.cityTabHTML = function (st, city) {
    if (!city) return '<div class="side-empty"><p>没有选中城池。</p></div>';
    const faction = S.faction(st, city.faction);
    const isMine = city.faction === 'player';
    const governed = city.governor === 'player' || isMine;
    const here = st.locationId === city.id;
    const adjacent = (BW.ROAD_ADJ[st.locationId] || []).some((e) => e.to === city.id);
    const atWar = S.isAtWar(st, st.player.faction, city.faction);
    const enemy = city.faction !== st.player.faction;
    const supplyDays = S.citySupplyDays(city);
    const routes = (BW.ROAD_ADJ[city.id] || []).slice(0, 6);
    const cityActions = A.cityActions(st, city);
    const canAttack = enemy && here && S.totalTroops(st) > 0;
    const grainMarket = here ? S.grainMarket(st, city) : null;
    const bandit = S.banditInfo(st, city.region);
    const commander = S.cityCommander(st, city);
    const warlord = S.cityWarlord(st, city);
    const canGovern = S.canAssignCityGovernor(st, city).ok;
    const fiscalIncome = S.cityFiscalIncome(st, city);
    const buyCheck = S.canBuyCity(st, city);
    const tuntianCount = city.tuntianCount || 0;

    const routeHTML = routes.map((e) => {
      const other = S.getCity(st, e.to);
      if (!other) return '';
      const war = other.faction !== city.faction && S.isAtWar(st, city.faction, other.faction);
      const same = other.faction === city.faction;
      const control = same ? '畅通' : war ? '断绝' : '通商';
      return `<div class="route-row ${war ? 'cut' : same ? 'open' : ''}">
        <i></i><span>${esc(other.name)}</span><small>${e.type}</small><em>${control}</em>
      </div>`;
    }).join('');

    const govHTML = cityActions.map((a) => `
      <button class="gov-action ${a.enabled ? '' : 'disabled'}" data-side-action="city-action" data-city-id="${city.id}" data-action-id="${a.id}" ${a.enabled ? '' : 'disabled'} title="${esc(a.reason || a.desc)}">
        <span class="gov-seal">${a.seal}</span>
        <span><b>${a.label}</b><small>${a.desc}</small></span>
        <em>${a.days}日</em>
      </button>`).join('');

    return `
      <section class="side-section city-header">
        <div class="city-title-row">
          <div>
            <span class="eyebrow">${esc(city.level)} · ${esc(city.region)}</span>
            <h3>${esc(city.name)}</h3>
            <div class="city-control"><i style="background:${faction?.color || '#aaa'}"></i>${esc(faction?.name || '')}${governed ? '<em>你的治下</em>' : ''}</div>
          </div>
          <button class="icon-close" data-side-action="close-city" title="收起">×</button>
        </div>
        <p class="city-note">${esc(city.note)}</p>
        <div class="city-tags">
          <span>${esc(city.terrain)}</span>
          <span>${esc(city.climate)}</span>
          <span class="${city.floodRisk >= 2 ? 'water' : ''}">${esc(city.hydro || '地势')}</span>
          ${city.siege ? '<span class="war">围城中</span>' : ''}
        </div>
      </section>
      <section class="side-section city-stats">
        <div class="stat-grid">
          <div><span>人口</span><b>${U.fmtNum(city.population)}</b></div>
          <div><span>户口</span><b>${U.fmtNum(city.households)}</b></div>
          <div><span>青壮</span><b>${U.fmtNum(city.ablebodied)}</b></div>
          <div><span>世家</span><b>${city.gentry} 家</b></div>
          <div><span>粮产</span><b>${U.fmtNum(city.grainOutput)}<small> / ${U.fmtNum(S.maxFarmOutput(city))} 石</small></b></div>
          <div><span>存粮</span><b>${U.fmtNum(city.granary)}<small>石</small></b></div>
          <div><span>守军</span><b>${U.fmtNum(city.garrison)}<small> / ${U.fmtNum(S.maxCityGarrison(city))}</small></b></div>
          <div><span>士气</span><b>${Math.round(city.morale)}</b></div>
          <div><span>城墙</span><b>${Math.round(city.wall)}<small> / ${S.maxCityWall(city)}</small></b></div>
          <div><span>民心</span><b>${Math.round(city.support)}</b></div>
          <div><span>月税</span><b>+${U.fmtNum(fiscalIncome)}<small>两</small></b></div>
          <div><span>屯田</span><b>${tuntianCount}<small> / 5 次</small></b></div>
          <div><span>可支</span><b>${supplyDays}<small>日</small></b></div>
          <div><span>世家影响</span><b>${city.gentryInfluence}</b></div>
        </div>
        <div class="city-extra">
          <span>州郡：${esc(city.commanderyName || city.region)} · ${city.seat ? '治所' : ['镇', '关', '牙帐'].includes(city.level) ? '军镇' : '属县'}</span>
          <span>世家：${esc(city.gentryClans.join('、'))}</span>
          <span>世家亲疏：${city.gentryRelation >= 0 ? '+' : ''}${Math.round(city.gentryRelation)}</span>
          <span>粮税系数：×${S.gentryGrainFactor(city).toFixed(2)}</span>
          <span>匪患税入：×${S.cityBanditSecurity(st, city).toFixed(2)}</span>
          <span>开发上限：田 ${U.fmtNum(S.maxFarmOutput(city))} · 城 ${S.maxCityWall(city)}</span>
        </div>
        <div class="city-officer">
          <div><span>镇守</span><b>${esc(commander?.name || '未设')}</b><small>${commander?.player ? '你的部曲' : commander?.title || '守将'}</small></div>
          <div><span>军阀</span><b>${esc(warlord?.name || (city.faction === 'player' ? '你的旗号' : '未编'))}</b><small>${warlord ? `${warlord.province || '州部'} · ${warlord.cityCount || 1} 城` : '直属于主'}</small></div>
          ${canGovern ? `<button class="btn btn-ghost btn-sm" data-side-action="assign-city-general" data-city-id="${city.id}">任将</button>` : ''}
        </div>
        <div class="clan-relations">${(city.gentryClans || []).map((c) => {
          const relation = S.clanRelation(st, city, c);
          return `<span><b>${esc(c)}氏</b><em class="${relation < 0 ? 'danger' : ''}">${relation >= 0 ? '+' : ''}${Math.round(relation)}</em></span>`;
        }).join('')}</div>
      </section>
      ${grainMarket ? `<section class="side-section grain-market-card">
        <div class="side-subhead"><span>城中粮市</span><small>粟米 · 石</small></div>
        <div class="grain-market-prices">
          <div><span>买价</span><b>${grainMarket.buyPrice} <small>两/石</small></b></div>
          <div><span>卖价</span><b>${grainMarket.sellPrice} <small>两/石</small></b></div>
        </div>
        <div class="grain-market-stats">
          <span>城中存粮 <b>${U.fmtNum(grainMarket.cityGrain)}</b></span>
          <span>你的军仓 <b>${U.fmtNum(grainMarket.personalGrain)}</b></span>
        </div>
        <button class="btn btn-ghost btn-block" data-side-action="open-grain-market" data-city-id="${city.id}">入市买粮 · 卖粮</button>
        <p class="side-note">买卖会改变城中仓廪。买光一座城的粮，也能让守军先饿。</p>
      </section>` : ''}
      <section class="side-section bandit-card">
        <div class="side-subhead"><span>${esc(city.region)}匪患</span><small>${bandit.remaining ? '有限' : '已清'}</small></div>
        <p class="side-note">${bandit.remaining
          ? `此地区尚有 ${bandit.remaining} 股匪寨（已清 ${bandit.cleared}/${bandit.total}）。剿灭后不会无限再生。`
          : `此地区 ${bandit.total} 股匪寨已被清尽。`}</p>
        ${here && bandit.remaining ? `<button class="btn btn-ghost btn-block" data-side-action="pacify-bandits">出兵剿匪 · 余 ${bandit.remaining} 股</button>` : ''}
      </section>
      <section class="side-section">
        <div class="side-subhead"><span>粮道与驿路</span><small>${routes.length} 条</small></div>
        <div class="route-list">${routeHTML || '<p class="muted">此城孤悬，无路可通。</p>'}</div>
      </section>
      ${governed ? `<section class="side-section">
        <div class="side-subhead"><span>施政</span><small>你的治下</small></div>
        <div class="gov-list">${govHTML}</div>
      </section>` : ''}
      <section class="side-section city-actions">
        ${here ? '' : `<button class="btn btn-ghost btn-block" data-side-action="travel-city" data-city-id="${city.id}">行军至此</button>`}
        ${enemy && buyCheck.price > 0 ? `<button class="btn ${buyCheck.ok ? 'btn-primary' : 'btn-ghost'} btn-block" data-side-action="buy-city" data-city-id="${city.id}" ${buyCheck.ok ? '' : 'disabled'} title="${esc(buyCheck.reason)}">购城 · ${U.fmtNum(buyCheck.price)} 两<span>${buyCheck.ok ? '以银钱买下此城' : esc(buyCheck.reason)}</span></button>` : ''}
        ${canAttack ? `<button class="btn btn-danger btn-block" data-side-action="open-siege" data-city-id="${city.id}">出兵攻城 <span>${atWar ? '已交战 · 围城' : (st.court.liege ? '将宣战 · 需主上认可' : '将宣战 · 围城')}</span></button>` : ''}
        ${!here && adjacent && enemy ? `<p class="action-hint">此城就在驿路尽头。先控制本势力邻近城池，再图攻城。</p>` : ''}
        <button class="btn btn-text btn-block" data-side-action="focus-city" data-city-id="${city.id}">在舆图上定位</button>
      </section>`;
  };

  UI.territoryTabHTML = function (st) {
    const t = S.territoryStats(st);
    const faction = S.faction(st, st.player.faction);
    const fstat = S.factionStats(st, st.player.faction);
    const hasLand = t.cities > 0;
    const cityRows = t.cityList.map((c) => `
      <button class="territory-city" data-side-action="open-city-tab" data-city-id="${c.id}">
        <span class="tc-name"><i style="background:${S.faction(st, c.faction)?.color || '#aaa'}"></i>${esc(c.name)}</span>
        <span>${U.fmtNum(c.population)} 口</span>
        <span>${U.fmtNum(c.granary)} 石</span>
        <span>${Math.round(c.support)} 民心</span>
        <span>税 +${U.fmtNum(S.cityFiscalIncome(st, c))} 两</span>
        <em>›</em>
      </button>`).join('');
    if (!hasLand) {
      return `
        <section class="side-section">
          <div class="side-section-head"><div><span class="eyebrow">基 业</span><h3>尚无寸土</h3></div><span class="rank-pill">白身</span></div>
          <div class="side-empty compact">
            <span class="empty-seal">土</span>
            <h4>你还没有自己的城池</h4>
            <p>可以先投效一方，借主上之势立功；或趁乱攻取一座边城，再向主上求为镇将。</p>
            <div class="empty-actions">
              <button class="btn btn-ghost btn-sm" data-side-action="open-court">投效一方</button>
              <button class="btn btn-ghost btn-sm" data-side-action="tab-army">查看部曲</button>
            </div>
          </div>
        </section>
        <section class="side-section">
          <div class="side-subhead"><span>${esc(faction?.name || '无主')}的疆域</span><small>${fstat.cities} 城</small></div>
          <div class="stat-grid compact-grid">
            <div><span>治下人口</span><b>${U.fmtNum(fstat.population)}</b></div>
            <div><span>可调守军</span><b>${U.fmtNum(fstat.troops)}</b></div>
            <div><span>势力仓廪</span><b>${U.fmtNum(fstat.grain)}</b></div>
            <div><span>势力评估</span><b>${U.fmtNum(fstat.power)}</b></div>
          </div>
          <p class="side-note">这是你所属势力的疆域。若想拥有自己的地盘，先立军功，再向主上请镇。</p>
        </section>
        <section class="side-section ambition-card">
          <span class="eyebrow">志 向</span>
          <h3>${esc(S.currentAmbition(st).name)}</h3>
          <p>${esc(UI.ambitionDesc(st))}</p>
          <div class="gauge-track"><i style="width:${S.ambitionProgress(st)}%"></i></div>
        </section>`;
    }
    return `
      <section class="side-section">
        <div class="side-section-head"><div><span class="eyebrow">基 业</span><h3>${t.cities} 城之地</h3></div><span class="rank-pill gold">${esc(st.player.title)}</span></div>
        <div class="territory-hero">
          <div><span>治下人口</span><b>${U.fmtNum(t.population)}</b></div>
          <div><span>青壮</span><b>${U.fmtNum(t.ablebodied)}</b></div>
          <div><span>世家</span><b>${t.gentry} 家</b></div>
        </div>
        <div class="stat-grid">
          <div><span>户口</span><b>${U.fmtNum(t.households)}</b></div>
          <div><span>月粮产</span><b>${U.fmtNum(t.grainOutput)}</b></div>
          <div><span>总存粮</span><b>${U.fmtNum(t.granary)}</b></div>
          <div><span>守军</span><b>${U.fmtNum(t.garrison)}</b></div>
          <div><span>平均民心</span><b>${t.support}</b></div>
          <div><span>城池月税</span><b>+${U.fmtNum(t.monthlyTax)} 两/月</b></div>
          <div><span>州郡常入</span><b>+${U.fmtNum(S.territoryAdminBonus(st))} 两/月</b></div>
          <div><span>城中世家</span><b>${esc(t.clans.slice(0, 4).join('、'))}</b></div>
        </div>
        <div class="territory-city-list">${cityRows}</div>
      </section>
      <section class="side-section ambition-card">
        <span class="eyebrow">志 向</span>
        <h3>${esc(S.currentAmbition(st).name)}</h3>
        <p>${esc(UI.ambitionDesc(st))}</p>
        <div class="gauge-track"><i style="width:${S.ambitionProgress(st)}%"></i></div>
        ${S.canIndependence(st).ok ? '<button class="btn btn-danger btn-block" data-side-action="declare-independent">据城自立</button>' : ''}
      </section>
      ${st.player.faction === 'player' ? UI.puppetCardHTML(st) : ''}
      ${st.player.faction === 'player' ? (() => {
        const kingdom = S.canClaimKingdom(st);
        const empire = S.canClaimEmpire(st);
        if (st.player.empire) {
          return `<section class="side-section royal-card"><div class="side-section-head"><div><span class="eyebrow">帝 业</span><h3>${esc(st.player.empireTitle || '皇帝')}</h3></div><span class="rank-pill gold">已称帝</span></div><p class="side-note">你已经即皇帝位。此后每一座城、每一场仗，都是在为这个新朝廷争正统。</p></section>`;
        }
        if (st.player.kingdom) {
          return `<section class="side-section royal-card"><div class="side-section-head"><div><span class="eyebrow">王 业</span><h3>${esc(st.player.kingdomTitle || '镇北王')}</h3></div><span class="rank-pill gold">已称王</span></div><p class="side-note">${empire.ok ? '你已据平城或州、都级城池，可以即皇帝位。' : esc(empire.reasons.join('；'))}</p>${empire.ok ? '<button class="btn btn-primary btn-block" data-side-action="claim-empire">即皇帝位 · 耗银 300</button>' : ''}</section>`;
        }
        return `<section class="side-section royal-card"><div class="side-section-head"><div><span class="eyebrow">王 业</span><h3>据城称王</h3></div><span class="rank-pill">未称王</span></div><p class="side-note">${kingdom.reasons.length ? esc(kingdom.reasons.join('；')) : '已据五城，可以筑坛称王。'}</p><button class="btn ${kingdom.ok ? 'btn-primary' : 'btn-ghost'} btn-block" data-side-action="claim-kingdom" ${kingdom.ok ? '' : 'disabled'}>筑坛称王 · 耗银 120</button></section>`;
      })() : ''}`;
  };

  UI.puppetCardHTML = function (st) {
    const puppet = st.world?.puppetEmperor;
    if (puppet?.active) {
      const label = puppet.realmLabel || (puppet.realm === 'liang' ? '梁' : '北魏');
      return `<section class="side-section royal-card">
        <div class="side-section-head"><div><span class="eyebrow">挟 天 子</span><h3>奉${esc(puppet.name)}</h3></div><span class="rank-pill gold">${esc(label)}正朔</span></div>
        <p class="side-note">${esc(puppet.seatName || '洛阳')}在手，${esc(label)}旧臣暂不与你为敌。可一次选择多座城池下圣旨；每二十日一次，成功看民心与世家亲疏，失败也会逼反守将。</p>
        <button class="btn btn-primary btn-block" data-side-action="issue-edict">下圣旨 · 可多选</button>
      </section>`;
    }
    const check = S.canInstallPuppet(st);
    if (!check.ok) return '';
    const where = check.seats.map((s) => s.name).join(' / ');
    return `<section class="side-section royal-card">
      <div class="side-section-head"><div><span class="eyebrow">挟 天 子</span><h3>奉迎傀儡皇帝</h3></div><span class="rank-pill">${esc(where)}在手</span></div>
      <p class="side-note">旧都已在你手中，可奉${check.seats[0].label}宗室为帝，以天子名义号令旧臣。</p>
      <button class="btn btn-ghost btn-block" data-side-action="install-puppet">奉迎天子</button>
    </section>`;
  };

  UI.courtTabHTML = function (st) {
    if (!st.court.liege) {
      const joinCheck = S.canJoinFaction(st);
      if (!joinCheck.ok) {
        return `
          <section class="side-section">
            <div class="side-section-head"><div><span class="eyebrow">朝 堂</span><h3>自立旗号</h3></div><span class="rank-pill">不臣</span></div>
            <p class="side-note">${esc(joinCheck.reason)}</p>
            <div class="court-warning"><b>你已经不是任何人的臣属</b><span>可以继续募兵、治城、结盟或征伐；但不能再以臣属身份投效他人。</span></div>
          </section>
          <section class="side-section court-hint">
            <div class="hint-icon">孤</div>
            <p>没有主上，就没有平叛的诏书；但也没有人再能猜忌你。自立，或在这边地重新挣一个出身。记得在将府任命主将：你战死后，主将会接掌旗号继续这一卷。</p>
          </section>
          <section class="side-section">
            <button class="btn btn-primary btn-block" data-side-action="seek-aid">遣使求援</button>
            <p class="side-note">独立势力没有主上可请援，只能以礼银和粮秣遣使，向尚未交战的势力借兵、借粮或请其牵制敌军。</p>
          </section>`;
      }
      const lords = A.availableLords(st).slice(0, 4);
      const cards = lords.map((l) => `
        <button class="lord-card ${l.available ? '' : 'disabled'}" data-side-action="join-lord" data-faction="${l.faction.id}" ${l.available ? '' : 'disabled'}>
          <span class="lord-seal" style="--faction:${l.faction.color}">${l.faction.seal}</span>
          <span class="lord-copy">
            <b>${esc(l.faction.name)} <small>${esc(l.faction.ruler)}</small></b>
            <em>${l.available ? `${l.offer.title} · 部曲 ${l.offer.troops} 人 · 银 ${l.offer.silver} 两` : esc(l.reason)}</em>
          </span>
          <span class="lord-arrow">›</span>
        </button>`).join('');
      return `
        <section class="side-section">
          <div class="side-section-head"><div><span class="eyebrow">朝 堂</span><h3>白身入世</h3></div><span class="rank-pill">无主</span></div>
          <p class="side-note">你眼下只是一名边镇戍卒。投效一方，才能得到官职、兵权与参与军议的资格。主上会给你粮饷，也会怀疑你的忠心。</p>
          <div class="lord-list">${cards || '<p class="muted">眼下没有可投效的势力。</p>'}</div>
          <button class="btn btn-ghost btn-block" data-side-action="open-court">详览天下诸侯</button>
        </section>
        <section class="side-section court-hint">
          <div class="hint-icon">疑</div>
          <p>投效之后，你可以向主上进言、行贿求官、请求治理城池，也可以据城自立。你的军功越大，主上的猜疑越深。</p>
        </section>`;
    }
    const faction = S.faction(st, st.player.faction);
    const next = S.nextRank(st);
    const suspicion = S.suspicionState(st);
    const mission = st.story.mission && (!st.story.mission.expires || st.story.mission.expires > S.dayIndex(st)) ? st.story.mission : null;
    return `
      <section class="side-section court-head">
        <div class="side-section-head"><div><span class="eyebrow">朝 堂</span><h3>${esc(st.court.liegeName || '主上')}</h3></div><span class="rank-pill gold">${esc(st.player.title)}</span></div>
        <div class="court-faction"><i style="background:${faction?.color || '#aaa'}"></i>${esc(faction?.name || '')} · ${esc(faction?.court || '')}</div>
        <div class="court-meter">
          <span>恩宠 <b>${Math.round(st.court.favor)}</b></span>
          <div class="gauge-track favor"><i style="width:${st.court.favor}%"></i></div>
        </div>
        <div class="court-meter">
          <span>猜疑 <b style="color:${suspicion.color}">${Math.round(st.court.suspicion)}</b><em>${suspicion.label}</em></span>
          <div class="gauge-track suspicion"><i style="width:${st.court.suspicion}%"></i></div>
        </div>
        <div class="court-mini">
          <span>军功 <b>${st.player.merit}</b></span>
          <span>官阶 <b>${next && next.name !== S.rankData(st).name ? '将升 ' + next.title : '已至高位'}</b></span>
        </div>
        ${mission ? `<div class="mission-card"><span>主上之命</span><b>${esc(mission.title || '攻取城池')}</b><small>${Math.max(0, mission.expires - S.dayIndex(st))} 日内完成</small></div>` : ''}
        ${S.suppressionTabVisible(st) ? `<button class="suppression-entry" data-side-action="open-suppression">
          <span class="seal">平</span>
          <span><b>${st.world.suppression?.active ? '平叛军务' : '请缨平叛'}</b><em>${st.world.suppression?.active ? `已复 ${st.world.suppression.progress}/100 · ${S.suppressionTarget(st)?.name || '进剿中'}` : '奉诏进剿，以军功换官身'}</em></span>
          <i>›</i>
        </button>` : ''}
        <div class="quick-row">
          <button class="quick-btn" data-side-action="open-court"><span>谏</span>进言</button>
          <button class="quick-btn" data-side-action="open-court"><span>贿</span>行贿</button>
          <button class="quick-btn" data-side-action="open-court"><span>官</span>求官</button>
        </div>
      </section>
      <section class="side-section">
        <div class="side-subhead"><span>主上之心</span><small>${suspicion.label}</small></div>
        <p class="side-note">${st.court.suspicion >= 65
          ? '主上已经动了疑心。再立功、再扩军，都可能成为催命符。表忠、行贿、另投他处，或先下手为强。'
          : st.court.suspicion >= 35
            ? '主上看你的眼神已经与从前不同。进言需谨慎，赏赐与自污有时比军功更有用。'
            : '你尚在主上信重之中。但在这乱世，信任从来不是长久之物。'}</p>
      </section>
      <section class="side-section court-actions">
        <button class="btn btn-ghost btn-block" data-side-action="open-court">入府议事</button>
        ${S.canIndependence(st).ok ? '<button class="btn btn-danger btn-block" data-side-action="declare-independent">据城自立</button>' : ''}
        <button class="btn btn-text btn-block" data-side-action="leave-lord">辞官去职</button>
      </section>`;
  };

  UI.suppressionTabHTML = function (st) {
    const sup = st.world.suppression;
    const day = S.dayIndex(st);
    const targets = S.suppressionTargets(st);
    const target = S.suppressionTarget(st);
    const check = S.canRequestSuppression(st);
    const requestButton = (label) => `<button class="btn btn-primary btn-block" data-side-action="request-suppression">${label || '请缨平叛'}</button>`;

    if (sup && sup.active) {
      const left = Math.max(0, sup.deadlineDay - day);
      const cityRows = targets.slice(0, 7).map((c) => {
        const ratio = S.playerFieldPower(st) / Math.max(1, S.cityDefensePower(c));
        return `<button class="suppression-city" data-side-action="suppression-attack" data-city-id="${c.id}">
          <span class="suppression-city-seal" style="--faction:${S.faction(st, c.faction)?.color || '#c66'}">${c.level.slice(0, 1)}</span>
          <span><b>${esc(c.name)}</b><small>${esc(S.faction(st, c.faction)?.name || '')} · 守 ${U.fmtNum(c.garrison)} · 粮 ${S.citySupplyDays(c)} 日</small></span>
          <em class="${ratio >= 1.2 ? 'good' : ratio < 0.75 ? 'bad' : ''}">${U.round(ratio, 1)}</em>
        </button>`;
      }).join('');
      return `
        <section class="side-section suppression-head">
          <div class="side-section-head"><div><span class="eyebrow">军 务 · 奉 诏</span><h3>平叛都督</h3></div><span class="rank-pill gold">${left} 日</span></div>
          <p class="side-note">${esc(sup.liegeName || '主上')}的诏书还在案上。贼城未复，军令未销。</p>
          <div class="suppression-gauge">
            <span>平叛进度 <b>${Math.round(sup.progress)} / 100</b></span>
            <div class="gauge-track"><i style="width:${sup.progress}%"></i></div>
            <small>已复 ${sup.victories} 城 · 军功 +${sup.victories * 6}</small>
          </div>
          <div class="stat-grid suppression-stats">
            <div><span>余贼城</span><b>${targets.length}</b></div>
            <div><span>限期</span><b>${left} 日</b></div>
            <div><span>官身</span><b>${esc(st.court.appointment || '平叛都督')}</b></div>
            <div><span>部曲</span><b>${U.fmtNum(S.totalTroops(st))}</b></div>
          </div>
        </section>
        <section class="side-section">
          <div class="side-subhead"><span>当前军令</span><small>${target ? '择一城进剿' : '贼城已尽'}</small></div>
          ${target ? `<button class="suppression-target" data-side-action="suppression-attack" data-city-id="${target.id}">
            <span class="suppress-target-mark" style="--faction:${S.faction(st, target.faction)?.color || '#c66'}">${target.level.slice(0, 1)}</span>
            <span class="suppress-target-copy">
              <b>${esc(target.name)} <small>${esc(S.faction(st, target.faction)?.name || '')}</small></b>
              <em>守军 ${U.fmtNum(target.garrison)} · 城防 ${Math.round(target.wall)} · 存粮 ${S.citySupplyDays(target)} 日 · 士气 ${Math.round(target.morale)}</em>
              <i>我方可战 ${U.fmtNum(S.playerFieldPower(st))} / 守方 ${U.fmtNum(S.cityDefensePower(target))}</i>
            </span>
            <span class="suppress-target-arrow">›</span>
          </button>` : '<p class="muted">目下已无贼城。等待朝廷勘验。</p>'}
          <div class="suppression-actions">
            <button class="btn btn-ghost btn-sm" data-side-action="suppression-cycle">换一个目标</button>
            <button class="btn btn-primary btn-sm" data-side-action="suppression-attack" data-city-id="${target?.id || ''}" ${target ? '' : 'disabled'}>进剿此城</button>
          </div>
        </section>
        <section class="side-section">
          <div class="side-subhead"><span>贼城</span><small>${targets.length} 座</small></div>
          <div class="suppression-city-list">${cityRows || '<p class="muted">目下已无贼城。</p>'}</div>
          <p class="side-note">收复贼城会推进平叛进度。州城与都城权重更高；断粮、水攻与劝降都算你的军功。</p>
        </section>`;
    }

    if (sup && sup.completed) {
      return `
        <section class="side-section suppression-head">
          <div class="side-section-head"><div><span class="eyebrow">军 务 · 捷 报</span><h3>平叛功成</h3></div><span class="rank-pill gold">已复</span></div>
          <p class="side-note">贼军一路已平。朝廷的赏赐与猜忌一同进了营门。</p>
          <div class="stat-grid"><div><span>复城</span><b>${sup.victories}</b></div><div><span>军功</span><b>+30</b></div><div><span>声望</span><b>+18</b></div><div><span>官身</span><b>${esc(st.court.appointment || '平叛都督')}</b></div></div>
        </section>
        <section class="side-section">
          ${check.ok ? requestButton('再请平叛') : `<div class="court-warning"><b>暂不另授</b><span>${esc(check.reason)}</span></div>`}
        </section>`;
    }

    if (sup && sup.failed) {
      return `
        <section class="side-section suppression-head">
          <div class="side-section-head"><div><span class="eyebrow">军 务 · 失 期</span><h3>平叛未成</h3></div><span class="rank-pill">失期</span></div>
          <p class="side-note">诏书被收了回去。主上没有杀你，但朝堂上的位置已经空了。</p>
        </section>
        <section class="side-section">
          ${check.ok ? requestButton('戴罪再请') : `<div class="court-warning"><b>朝廷未允</b><span>${esc(check.reason)}</span></div>`}
        </section>`;
    }

    return `
      <section class="side-section suppression-head">
        <div class="side-section-head"><div><span class="eyebrow">军 务</span><h3>请缨平叛</h3></div><span class="rank-pill">待诏</span></div>
        <p class="side-note">六镇已反，朝廷开平叛之科。以你目前的官身，可向主上请一道进剿的诏书。</p>
        <div class="suppression-rules">
          <span>贼城 <b>${targets.length}</b></span>
          <span>首批部曲 <b>300</b></span>
          <span>银 <b>80</b></span>
          <span>粮 <b>120</b></span>
        </div>
        <div class="court-warning"><b>军令</b><span>限期五百四十日，收复贼城累计至 100 进度。失期会失宠、损声望。</span></div>
      </section>
      <section class="side-section">
        ${target ? `<button class="suppression-target" data-side-action="suppression-attack" data-city-id="${target.id}">
          <span class="suppress-target-mark" style="--faction:${S.faction(st, target.faction)?.color || '#c66'}">${target.level.slice(0, 1)}</span>
          <span class="suppress-target-copy"><b>${esc(target.name)}</b><em>${esc(S.faction(st, target.faction)?.name || '')} · 守 ${U.fmtNum(target.garrison)} · 城防 ${Math.round(target.wall)}</em></span>
          <span class="suppress-target-arrow">›</span>
        </button>` : ''}
        ${check.ok ? requestButton() : `<div class="court-warning"><b>尚不能请缨</b><span>${esc(check.reason)}</span></div>`}
        <p class="side-note">请缨后，主上会拨一队平叛别部与开拔银粮。此后收复贼城、断粮、水攻、劝降，皆计入平叛军功。</p>
      </section>`;
  };

  UI.requestSuppression = async function (st) {
    const check = S.canRequestSuppression(st);
    if (!check.ok) {
      UI.toast(check.reason, 'warn');
      return;
    }
    const target = S.suppressionTarget(st);
    const ok = await UI.confirm({
      title: '请缨平叛',
      text: `你将以${st.player.title}之身，向${st.court.liegeName || '主上'}请一道平叛诏书。首期军令指向${target?.name || '贼城'}；朝廷拨平叛别部三百人、银八十两、粮一百二十石。限期五百四十日，以收复贼城计功。`,
      confirmText: '奉诏出征',
      cancelText: '再等一等',
      danger: true,
      seal: '平',
    });
    if (!ok) return;
    const r = S.startSuppression(st);
    if (!r.ok) {
      UI.toast(r.reason, 'warn');
      return;
    }
    S.save(st);
    UI.activeTab = 'suppress';
    UI.renderTabs();
    UI.refresh();
    if (r.target) {
      UI.selectCity(r.target.id);
      BW.Map.focusCity(r.target.id, 2.2);
    }
    UI.toast(`奉诏平叛。首期军令：${r.target?.name || '进剿贼军'}。`, 'success', 5200);
  };

  UI.worldTabHTML = function (st) {
    const ranking = S.factionRanking(st).slice(0, 7);
    const maxPower = Math.max(1, ...ranking.map((r) => r.power));
    const joined = !!st.court.liege;
    const independent = st.player.faction === 'player';
    const locked = joined || independent;
    const factionsHTML = ranking.map((r) => {
      const f = r.faction;
      const active = f?.id === st.player.faction;
      const label = active ? (independent ? '我' : '我主') : independent ? '已自立' : joined ? '已择主' : U.fmtNum(r.power);
      const content = `<span class="wf-seal" style="background:${f?.color || '#aaa'}">${f?.seal || '?'}</span>
        <span class="wf-copy"><b>${esc(f?.name || '')}${f?.boss ? ' <span class="boss-tag">霸主</span>' : ''}</b><small>${r.cities} 城 · ${U.fmtNum(r.troops)} 兵 · ${U.fmtNum(r.population)} 口 · ${esc(f?.ruler || '')}</small>
          <i class="wf-bar"><b style="width:${Math.round((r.power / maxPower) * 100)}%"></b></i>
        </span>
        <em>${label}</em>`;
      if (locked) {
        const title = joined ? '你已择主，不能再投他人；辞官后可重新择主' : '你已自立，不能再投他人';
        return `<div class="world-faction ${active ? 'active' : ''} locked" title="${title}">${content}</div>`;
      }
      return `<button class="world-faction ${active ? 'active' : ''}" data-side-action="join-lord" data-faction="${f?.id}" ${active ? 'disabled' : ''}>${content}</button>`;
    }).join('');
    const wars = st.world.wars.map(([a, b]) => {
      const fa = S.faction(st, a);
      const fb = S.faction(st, b);
      return `<span class="war-chip"><i style="background:${fa?.color || '#aaa'}"></i>${esc(fa?.name || a)} <b>战</b> ${esc(fb?.name || b)}<i style="background:${fb?.color || '#aaa'}"></i></span>`;
    }).join('');
    const coalitionsHTML = (st.world.coalitions || []).map((c) => {
      const f = S.faction(st, c.factionId);
      const target = S.faction(st, c.targetFaction);
      const capital = S.getCity(st, c.capitalId);
      return `<div class="coalition-row"><i style="background:${f?.color || '#aaa'}"></i><b>${esc(f?.name || c.factionId)}</b><span>${esc(capital?.name || '旧都')} · 讨 ${esc(target?.name || c.targetFaction)}</span></div>`;
    }).join('');
    const logs = st.world.log.slice(0, 7).map((l) => `<p><span>${esc(l.stamp)}</span>${esc(l.text)}</p>`).join('');
    const warlords = S.allFactionWarlords(st).slice(0, 6);
    const warlordsHTML = warlords.map((w) => `<div class="warlord-row">
      <i style="background:${w.factionName === S.faction(st, st.player.faction)?.name ? '#b08b4f' : '#71614a'}"></i>
      <b>${esc(w.name)}</b><span>${esc(w.province || '州部')} · ${esc(w.factionName)} · ${w.cityCount || 1} 城</span>
    </div>`).join('');
    return `
      <section class="side-section">
        <div class="side-section-head"><div><span class="eyebrow">天 下</span><h3>${esc(S.stageName(st))}</h3></div><span class="rank-pill">${Math.round(st.world.tension)} 势</span></div>
        <div class="world-tension">
          <span>天下动荡</span>
          <div class="gauge-track suspicion"><i style="width:${st.world.tension}%"></i></div>
          <em>${st.world.tension > 70 ? '烽火连天' : st.world.tension > 45 ? '暗流汹涌' : '表面承平'}</em>
        </div>
        ${joined ? '<p class="side-note world-join-note">你已择主，不能再投他人；若辞官去职，便可重新择主。</p>' : ''}
        ${independent ? '<p class="side-note world-join-note">你已自立旗号，不再以臣属身份投效他人。</p>' : ''}
        ${independent ? '<button class="btn btn-primary btn-block" data-side-action="seek-aid">遣使求援</button>' : ''}
        <div class="world-factions">${factionsHTML}</div>
        ${warlordsHTML ? `<div class="warlord-list"><span>麾下军阀</span>${warlordsHTML}</div>` : ''}
        ${wars ? `<div class="war-list"><span>交兵</span>${wars}</div>` : ''}
        ${coalitionsHTML ? `<div class="coalition-list"><span>盟军</span>${coalitionsHTML}</div>` : ''}
      </section>
      <section class="side-section">
        <div class="side-subhead"><span>天下纪事</span><small>近报</small></div>
        <div class="world-log">${logs || '<p class="muted">四方尚无大事。</p>'}</div>
        <button class="btn btn-ghost btn-block" data-side-action="world-codex">翻看史鉴</button>
      </section>`;
  };

  /* ------------------------------------------------------------------ */
  /* 通用弹层                                                           */
  /* ------------------------------------------------------------------ */
  UI.isBusy = function () {
    return !!(UI._modalState || UI.eventOpen || BW.Battle.isActive());
  };

  UI.openModal = function (opts = {}) {
    const root = byId('modal-root');
    if (!root) return null;
    if (UI._modalState?.closable && opts.replace !== false) UI.closeModal();
    const size = opts.size || 'md';
    const layer = document.createElement('div');
    layer.className = `modal-layer ${opts.className || ''}`;
    layer.innerHTML = `
      <div class="modal-backdrop" ${opts.closable !== false ? 'data-modal-close="1"' : ''}></div>
      <article class="modal-panel modal-${size}">
        ${opts.closable !== false ? '<button class="modal-x" data-modal-close="1" aria-label="关闭">×</button>' : ''}
        <header class="modal-head">
          ${opts.seal ? `<span class="modal-seal">${esc(opts.seal)}</span>` : ''}
          <div>
            ${opts.kicker ? `<span class="eyebrow">${esc(opts.kicker)}</span>` : ''}
            <h2>${esc(opts.title || '')}</h2>
          </div>
        </header>
        <div class="modal-body ${opts.bodyClass || ''}" id="modal-body">${opts.body || ''}</div>
        ${opts.footer ? `<footer class="modal-footer">${opts.footer}</footer>` : ''}
      </article>`;
    root.innerHTML = '';
    root.appendChild(layer);
    requestAnimationFrame(() => layer.classList.add('is-open'));
    UI._modalState = {
      root: layer,
      closable: opts.closable !== false,
      onClose: opts.onClose,
    };
    layer.querySelectorAll('[data-modal-close]').forEach((el) => {
      el.addEventListener('click', () => UI.closeModal());
    });
    if (opts.onMount) {
      try { opts.onMount(layer, UI.closeModal); } catch (e) { console.warn(e); }
    }
    return layer;
  };

  UI.closeModal = function () {
    const root = byId('modal-root');
    const state = UI._modalState;
    if (!root) return;
    root.innerHTML = '';
    UI._modalState = null;
    if (state && typeof state.onClose === 'function') {
      try { state.onClose(); } catch (e) { /* ignore */ }
    }
  };

  UI.confirm = function (opts = {}) {
    return new Promise((resolve) => {
      let answered = false;
      const layer = UI.openModal({
        title: opts.title || '确认',
        kicker: opts.kicker || '',
        seal: opts.seal || '问',
        size: 'sm',
        closable: opts.closable !== false,
        body: `<p class="confirm-text">${esc(opts.text || '')}</p>`,
        footer: `<div class="modal-actions">
          <button class="btn btn-text" data-confirm="no">${esc(opts.cancelText || '再想想')}</button>
          <button class="btn ${opts.danger ? 'btn-danger' : 'btn-primary'}" data-confirm="yes">${esc(opts.confirmText || '确定')}</button>
        </div>`,
        onClose: () => { if (!answered) resolve(false); },
        onMount: (el) => {
          el.querySelector('[data-confirm="yes"]')?.addEventListener('click', () => {
            answered = true;
            UI.closeModal();
            resolve(true);
          });
          el.querySelector('[data-confirm="no"]')?.addEventListener('click', () => {
            answered = true;
            UI.closeModal();
            resolve(false);
          });
        },
      });
      if (!layer) resolve(false);
    });
  };

  UI.toast = function (message, tone = 'info', duration = 3200) {
    if (!message) return;
    const layer = byId('toast-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = `toast toast-${tone}`;
    el.innerHTML = `<span class="toast-mark">${tone === 'success' ? '成' : tone === 'warn' ? '慎' : tone === 'danger' ? '危' : '闻'}</span><span>${esc(message)}</span>`;
    layer.appendChild(el);
    window.setTimeout(() => {
      el.classList.add('out');
      window.setTimeout(() => el.remove(), 380);
    }, duration);
  };

  UI.showActionResult = function (result) {
    if (!result) return Promise.resolve();
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        UI.closeModal();
        resolve(true);
      };
      UI.openModal({
        title: result.title || '事毕',
        kicker: result.eyebrow || '军 报',
        seal: result.seal || '报',
        size: 'sm',
        className: 'result-modal-layer',
        closable: true,
        body: `
          <div class="result-scroll">
            <p class="result-copy">${esc(result.text || '')}</p>
            ${Array.isArray(result.lines) && result.lines.length ? `<div class="result-line-list">${result.lines.map((l) => `<span>${esc(l)}</span>`).join('')}</div>` : ''}
            ${result.extraHTML || ''}
          </div>`,
        footer: `<div class="modal-actions"><button class="btn btn-primary" data-result-continue="1">继续</button></div>`,
        onClose: () => { if (!done) { done = true; resolve(true); } },
        onMount: (el) => {
          el.querySelector('[data-result-continue]')?.addEventListener('click', finish);
        },
      });
    });
  };

  /* ------------------------------------------------------------------ */
  /* 事件弹层                                                           */
  /* ------------------------------------------------------------------ */
  UI.openEvent = function (event) {
    if (!event || UI.eventOpen) return Promise.resolve();
    UI.eventOpen = true;
    const root = byId('modal-root');
    if (!root) { UI.eventOpen = false; return Promise.resolve(); }
    const speaker = event.speaker || null;
    const closeChoices = () => {};
    const render = () => {
      root.innerHTML = `
        <div class="modal-layer event-layer is-open">
          <div class="modal-backdrop event-backdrop"></div>
          <article class="event-modal ${event.ai ? 'is-ai' : ''}" role="dialog" aria-modal="true">
            <div class="event-topline">
              <span class="event-scene">${esc(event.scene || '')}</span>
              <span class="event-tag">${event.ai ? '天机 · 大模型' : '天机 · 因势推演'}</span>
            </div>
            <div class="event-head">
              <div class="event-title-wrap">
                <span class="eyebrow">${event.tags && event.tags[0] ? esc(event.tags[0]) : '一 幕'}</span>
                <h2>${esc(event.title)}</h2>
              </div>
              ${speaker ? `<div class="event-speaker">
                <span class="speaker-seal">${esc(speaker.seal || speaker.name?.slice(0, 1) || '？')}</span>
                <div><b>${esc(speaker.name || '')}</b><small>${esc(speaker.title || '')}</small></div>
              </div>` : ''}
            </div>
            <div class="event-body" id="event-body">
              ${(event.body || []).map((p, i) => `<p style="--i:${i}">${esc(p)}</p>`).join('')}
            </div>
            <div class="event-choices" id="event-choices"></div>
            <footer class="event-footer">
              <span>${event.footer || '天机 · 因势推演'}</span>
              <span>你的选择会改写此后的局势</span>
            </footer>
          </article>
        </div>`;
      renderChoices();
    };

    const renderChoices = () => {
      const box = root.querySelector('#event-choices');
      if (!box) return;
      const choicesHTML = event.choices.map((c, i) => {
        const req = D.checkReq(BW.state, c.req);
        return `<button class="choice ${req.ok ? '' : 'locked'}" data-choice="${i}" ${req.ok ? '' : 'disabled'}>
          <span class="choice-index">${['甲', '乙', '丙', '丁', '戊'][i] || i + 1}</span>
          <span class="choice-copy">
            <b>${esc(c.label)}</b>
            <small>${esc(c.hint || '')}</small>
          </span>
          <span class="choice-tail">${req.ok ? '→' : esc(req.reason || '条件不足')}</span>
        </button>`;
      }).join('');
      box.innerHTML = `<div class="choice-label"><span>择 一 而 行</span><i></i></div>${choicesHTML}`;
      box.querySelectorAll('[data-choice]').forEach((btn) => {
        btn.addEventListener('click', () => choose(Number(btn.dataset.choice)));
      });
    };

    const choose = async (idx) => {
      const box = root.querySelector('#event-choices');
      if (!box || box.dataset.locked) return;
      box.dataset.locked = '1';
      box.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      box.insertAdjacentHTML('beforeend', '<div class="event-resolving"><span></span>天机落笔…</div>');
      const result = await D.resolve(BW.state, event, idx);
      if (!result.ok) {
        UI.toast(result.reason || '此事做不得。', 'warn');
        delete box.dataset.locked;
        renderChoices();
        return;
      }
      renderConsequence(result);
      S.save(BW.state);
      if (BW.UI) BW.UI.refresh();
    };

    const renderConsequence = (result) => {
      const body = root.querySelector('#event-body');
      const box = root.querySelector('#event-choices');
      const footer = root.querySelector('.event-footer');
      if (body) {
        body.innerHTML = `<div class="consequence-mark">后 果</div><p class="consequence-text">${esc(result.result || '此事的余波，会在往后慢慢显出来。')}</p>`;
      }
      if (box) {
        box.innerHTML = `
          ${result.lines && result.lines.length ? `<div class="event-effect-lines">${result.lines.map((l) => `<span>${esc(l)}</span>`).join('')}</div>` : ''}
          <button class="btn btn-primary event-continue" data-event-continue="1">${result.special ? '迎 战' : '承 下'}</button>`;
        box.querySelector('[data-event-continue]')?.addEventListener('click', async () => {
          box.querySelectorAll('button').forEach((b) => { b.disabled = true; });
          const wasIntro = event.key === 'intro';
          UI.eventOpen = false;
          root.innerHTML = '';
          UI.refresh();
          if (result.special) await UI.handleSpecial(result.special);
          else {
            S.save(BW.state);
            UI.refresh();
          }
          if (wasIntro) UI.afterIntro();
        });
      }
      if (footer) {
        footer.innerHTML = '<span>此选择已记入因果</span><span>天机继续推演</span>';
      }
    };

    render();
    return new Promise((resolve) => {
      const observer = new MutationObserver(() => {
        if (!root.querySelector('.event-modal')) {
          observer.disconnect();
          UI.eventOpen = false;
          resolve();
        }
      });
      observer.observe(root, { childList: true });
    });
  };

  UI.afterIntro = function () {
    if (!BW.state) return;
    S.save(BW.state);
    const auto = !!BW.state.ui.autoTimeline;
    UI.toast(auto ? '史线已启。时间会自己往前走，遇到抉择时会停下。' : '你已入局。先募一队乡勇，或去朝堂择一主而事。', 'info', 5200);
    if (auto) {
      window.setTimeout(() => UI.startAutoTimeline({ silent: true }), 450);
    } else {
      const recruit = document.querySelector('[data-action="recruit"]');
      if (recruit) {
        recruit.classList.add('first-glow');
        window.setTimeout(() => recruit.classList.remove('first-glow'), 6500);
      }
    }
  };

  /* ------------------------------------------------------------------ */
  /* 史线自动推进                                                       */
  /* ------------------------------------------------------------------ */
  UI.autoRefresh = function () {
    const st = BW.state;
    if (!st || byId('screen-game').hidden) return;
    UI.renderTopbar(st);
    UI.renderCharacter(st);
    UI.renderTabs();
    if (BW.Map) {
      BW.Map.setState(st);
      BW.Map.setSelected(UI.selectedCityId || st.locationId);
      BW.Map.updateLegend();
    }
    UI.updateMapHeader(st);
    UI.renderAuto();
  };

  UI.renderAuto = function () {
    const st = BW.state;
    const strip = byId('auto-strip');
    const btn = byId('btn-auto');
    if (!strip || !btn) return;
    const gameVisible = byId('screen-game') && !byId('screen-game').hidden;
    const enabled = !!(st && st.ui?.autoTimeline);
    strip.hidden = !(enabled && gameVisible);
    btn.classList.toggle('on', !!(enabled && UI.auto.running));
    btn.textContent = UI.auto.running ? '停' : '史';
    btn.title = UI.auto.running ? '暂停史线自动推进' : '启动史线自动推进';
    if (!enabled) return;
    const troops = S.totalTroops(st);
    const pay = troops > 0 ? Math.max(1, Math.round(troops * 0.014 + 2)) : 0;
    const food = troops > 0 ? Math.max(1, Math.round(troops * 0.14)) : 0;
    byId('auto-title').textContent = UI.auto.running ? '史线自动推进' : '史线已暂停';
    byId('auto-status').textContent = UI.auto.running ? '每刻二日 · 遇事即停 · 每月自动结算钱粮' : '时间已停，点“继续”恢复';
    byId('auto-ledger').textContent = troops > 0 ? `月耗 银${pay} · 粮${food}` : '尚无部曲';
    byId('auto-pause').textContent = UI.auto.running ? '暂停' : '继续';
  };

  UI.startAutoTimeline = function (opts = {}) {
    const st = BW.state;
    if (!st || st.phase !== 'play') return;
    UI.stopAutoTimeline({ persist: false, silent: true });
    st.ui = st.ui || {};
    st.ui.autoTimeline = true;
    st.ui.historyLine = true;
    UI.auto.running = true;
    UI.auto.busy = false;
    UI.auto.lastEventCheck = S.dayIndex(st);
    UI.auto.saveDay = S.dayIndex(st);
    UI.auto.timer = window.setInterval(() => UI.autoTick(), 620);
    UI.renderAuto();
    S.save(st);
    if (!opts.silent) UI.toast('史线已启动。时间、剧情与钱粮会自己往前走。', 'info', 3800);
  };

  UI.pauseAutoTimeline = function (opts = {}) {
    const st = BW.state;
    if (UI.auto.timer) window.clearInterval(UI.auto.timer);
    UI.auto.timer = null;
    UI.auto.running = false;
    if (st && opts.persist !== false) {
      st.ui = st.ui || {};
      st.ui.autoTimeline = false;
      S.save(st);
    }
    UI.renderAuto();
    if (!opts.silent) UI.toast('史线已暂停。点右上角“史”可继续。', 'info', 2600);
  };

  UI.stopAutoTimeline = function (opts = {}) {
    UI.pauseAutoTimeline({ ...opts, silent: true });
  };

  UI.toggleAutoTimeline = function () {
    const st = BW.state;
    if (!st) return;
    if (UI.auto.running) UI.pauseAutoTimeline();
    else UI.startAutoTimeline();
  };

  UI.autoHandleInterrupts = async function (st) {
    if (st.world.pendingDefense) {
      const pending = st.world.pendingDefense;
      st.world.pendingDefense = null;
      const city = S.getCity(st, pending.cityId);
      const prompt = await UI.confirm({
        title: '敌军围城',
        text: `斥候急报：${S.faction(st, pending.attackerFaction)?.name || '敌军'}已围住${city?.name || '你的城池'}。城在人在，你必须立刻决断。`,
        confirmText: '登城',
        cancelText: '弃城而走',
        danger: true,
        seal: '急',
      });
      if (prompt) {
        BW.Battle.openDefense(st, pending.cityId, pending);
      } else if (city) {
        city.faction = pending.attackerFaction;
        city.governor = null;
        city.support = U.clamp(city.support - 12, 0, 100);
        const escaped = S.escapePlayerToNearestBorder(st, city);
        S.addChronicle(st, `弃${city.name}而走。`, 'defeat');
        S.addLog(st, `【弃城】你放弃${city.name}，退往${escaped.city?.name || '边境'}。`, 'danger');
      }
      return true;
    }
    if (st.world.pendingMajor) {
      const ev = await D.next(st, { force: true });
      if (ev) {
        await UI.openEvent(ev);
        return true;
      }
    }
    return false;
  };

  UI.autoTick = async function () {
    const st = BW.state;
    if (!UI.auto.running || UI.auto.busy) return;
    if (!st || st.phase !== 'play' || (byId('screen-game') && byId('screen-game').hidden)) {
      UI.stopAutoTimeline({ persist: false, silent: true });
      return;
    }
    if (UI.isBusy()) {
      UI.renderAuto();
      return;
    }
    UI.auto.busy = true;
    try {
      if (await UI.autoHandleInterrupts(st)) return;
      const advance = S.advanceDays(st, UI.auto.speed, { reason: 'auto' });
      UI.autoRefresh();
      if (UI.checkGameOver()) return;
      if (advance.monthChanged) {
        const reports = (advance.reports || []).filter(Boolean);
        reports.slice(0, 4).forEach((r) => S.addLog(st, `【月报】${r}`, 'system'));
        if (reports.length) {
          UI.toast(`【月结】${reports[0]}`, reports.some((r) => /缺|哗变|逃散|失期/.test(r)) ? 'warn' : 'info', 3600);
        }
        S.save(st);
        UI.auto.saveDay = S.dayIndex(st);
        UI.refresh();
      }
      if (await UI.autoHandleInterrupts(st)) return;
      const day = S.dayIndex(st);
      if (day - (UI.auto.lastEventCheck || 0) >= 20) {
        UI.auto.lastEventCheck = day;
        const ev = await D.maybe(st, { reason: 'auto', chance: 0.55 });
        if (ev) {
          await UI.openEvent(ev);
          return;
        }
      }
      if (day - (UI.auto.saveDay || 0) >= 30) {
        S.save(st);
        UI.auto.saveDay = day;
      }
    } catch (e) {
      console.warn('auto timeline failed', e);
      UI.pauseAutoTimeline({ silent: true });
      UI.toast('史线推演一时凝滞，已暂停。', 'warn', 4200);
    } finally {
      UI.auto.busy = false;
      UI.renderAuto();
    }
  };

  UI.handleSpecial = async function (special) {
    if (!special) return;
    if (special.type === 'field') {
      const result = await BW.Battle.openField(BW.state, special.spec || {});
      UI.refresh();
      S.save(BW.state);
      if (result) {
        UI.toast(result.victory ? '此战得胜。' : '此战不利。', result.victory ? 'success' : 'warn');
      }
    }
  };

  /* ------------------------------------------------------------------ */
  /* 时间推进后的处理                                                   */
  /* ------------------------------------------------------------------ */
  UI.afterTimeAdvance = async function (advance, opts = {}) {
    const st = BW.state;
    if (!st || st.phase !== 'play' || byId('screen-game').hidden) return;
    if (UI._afterTimeLock) return;
    UI._afterTimeLock = true;
    try {
      UI.refresh();
      if (advance && advance.monthChanged) {
        const reports = (advance.reports || []).filter(Boolean);
        if (reports.length) {
          UI.toast(reports[0], reports.some((r) => /缺|哗变|逃散/.test(r)) ? 'warn' : 'info', 4200);
          reports.slice(1, 4).forEach((r) => S.addLog(st, `【月报】${r}`, 'system'));
        }
      }
      if (UI.checkGameOver()) return;
      if (st.world.pendingDefense) {
        const pending = st.world.pendingDefense;
        st.world.pendingDefense = null;
        const prompt = await UI.confirm({
          title: '敌军围城',
          text: `斥候急报：${S.faction(st, pending.attackerFaction)?.name || '敌军'}已围住${S.getCity(st, pending.cityId)?.name || '你的城池'}。城在人在，你必须立刻决断。`,
          confirmText: '登城',
          cancelText: '弃城而走',
          danger: true,
          seal: '急',
        });
        if (prompt) {
          BW.Battle.openDefense(st, pending.cityId, pending);
          return;
        }
        const city = S.getCity(st, pending.cityId);
        if (city) {
          city.faction = pending.attackerFaction;
          city.governor = null;
          city.support = U.clamp(city.support - 12, 0, 100);
          const escaped = S.escapePlayerToNearestBorder(st, city);
          S.addChronicle(st, `弃${city.name}而走。`, 'defeat');
        }
      }
      const willEvent = opts.skipEvent ? null : await D.maybe(st, { reason: opts.reason || 'action' });
      if (willEvent) {
        await UI.openEvent(willEvent);
        if (UI.checkGameOver()) return;
        S.save(st);
        UI.refresh();
      } else {
        S.save(st);
        UI.refresh();
      }
    } catch (e) {
      console.warn('afterTimeAdvance failed', e);
      UI.toast('天机一时凝滞，请再试。', 'warn');
    } finally {
      UI._afterTimeLock = false;
      UI.updateSaveNote();
    }
  };

  UI.checkGameOver = function () {
    const st = BW.state;
    if (!st) return false;
    if (st.phase === 'dead' || st.player.health <= 0) {
      if (UI.trySuccession(st)) return false;
      if (UI._gameOverShown) return true;
      UI._gameOverShown = true;
      st.phase = 'dead';
      st.ui.autoTimeline = false;
      UI.stopAutoTimeline({ persist: true, silent: true });
      UI.showGameOver();
      return true;
    }
    return false;
  };

  UI.trySuccession = function (st) {
    const candidate = S.successionCandidate(st);
    if (!candidate) return false;
    const oldName = st.player.name;
    const result = S.succeedWithGeneral(st, candidate.id);
    if (!result.ok) return false;
    UI._gameOverShown = false;
    UI.stopAutoTimeline({ persist: true, silent: true });
    st.ui.autoTimeline = false;
    UI.showSuccession(result, oldName);
    S.save(st);
    return true;
  };

  UI.showSuccession = function (result, oldName) {
    if (!result?.general) return;
    const layer = document.createElement('div');
    layer.className = 'world-anim succession';
    layer.innerHTML = `
      <div class="world-anim-ink"></div>
      <div class="world-anim-body">
        <span class="world-anim-kicker">主 将 · 继 任</span>
        <span class="world-anim-seal">继</span>
        <h2>${esc(result.general.name)}接掌</h2>
        <p>${esc(oldName || result.oldName)}倒下了。主将${esc(result.general.name)}收起旧旗，接过部曲与印信；这一卷还没有写完。</p>
        <small>点击任意处继续</small>
      </div>`;
    document.body.appendChild(layer);
    requestAnimationFrame(() => layer.classList.add('is-open'));
    let finished = false;
    const finish = () => {
      if (finished || !layer.isConnected) return;
      finished = true;
      layer.classList.remove('is-open');
      layer.classList.add('is-leaving');
      window.setTimeout(() => {
        layer.remove();
        UI.refresh();
      }, 520);
    };
    layer.addEventListener('click', finish);
    window.setTimeout(finish, UI.settings.reduceMotion ? 1100 : 3200);
  };

  UI.handleBattleClosed = function (result) {
    if (!result || !BW.state) return;
    S.save(BW.state);
    UI.refresh();
    if (BW.state.player.health <= 0) UI.checkGameOver();
  };
  UI.handleSiegeClosed = function (opts) {
    if (!BW.state) return;
    S.save(BW.state);
    UI.refresh();
    if (opts?.defeated && UI.checkGameOver()) return;
    window.setTimeout(() => {
      if (!BW.Battle.isActive() && !UI.isBusy()) UI.afterTimeAdvance(null, { reason: 'siege' });
    }, 300);
  };

  /* ------------------------------------------------------------------ */
  /* 具体行动弹层                                                       */
  /* ------------------------------------------------------------------ */
  UI.openRecruit = function (st) {
    const city = S.currentCity(st);
    if (!city) return;
    const available = S.armyCapacity(st) - S.allTroops(st);
    if (available <= 0) {
      UI.toast('官身所限，已无法再统更多兵马。先升官或整编。', 'warn');
      return;
    }
    let selectedCount = Math.min(40, available);
    let selectedType = city.region === '朔漠' || city.region === '河套' ? '骑' : '步';
    if (city.floodRisk >= 2) selectedType = '弓';
    const counts = [20, 40, 80, 120].filter((n) => n <= available);
    const clampCount = (value) => U.clamp(Math.round(Number(value) || 1), 1, Math.max(1, available));
    const costFor = (count) => ({
      silver: Math.round(count * 0.9 * (city.region === '朔漠' ? 1.1 : 1) * (1 - (BW.TOWNS[st.player.townId]?.mods?.recruitDiscount || 0))),
      grain: Math.round(count * 0.25),
    });
    const update = (layer) => {
      selectedCount = clampCount(selectedCount);
      const input = layer.querySelector('#recruit-count-input');
      if (input) input.value = String(selectedCount);
      layer.querySelectorAll('[data-recruit-counts] button').forEach((b) => {
        b.classList.toggle('active', Number(b.dataset.count) === selectedCount);
      });
      const c = costFor(selectedCount);
      const summary = layer.querySelector('#recruit-summary');
      if (summary) {
        summary.innerHTML = `
          <div><span>人数</span><b>${selectedCount} 人</b></div>
          <div><span>类型</span><b>${BW.UNIT_TYPES[selectedType].name}</b></div>
          <div><span>耗银</span><b class="${st.resources.silver < c.silver ? 'danger' : ''}">${c.silver} 两</b></div>
          <div><span>耗粮</span><b class="${st.resources.grain < c.grain ? 'danger' : ''}">${c.grain} 石</b></div>
          <div><span>可募</span><b>${U.fmtInt(available)} 人</b></div>`;
      }
      const btn = layer.querySelector('[data-recruit-confirm]');
      if (btn) btn.disabled = st.resources.silver < c.silver || st.resources.grain < c.grain || selectedCount <= 0 || selectedCount > available;
    };
    UI.openModal({
      title: `${city.name}募兵`,
      kicker: '军 府 · 募 兵',
      seal: '募',
      size: 'md',
      closable: true,
      body: `
        <p class="modal-lead">乱世里的兵，一半是活不下去的农夫，一半是想赌一个出身的少年。城中青壮 ${U.fmtNum(city.ablebodied)} 人，征兵会伤及民力。</p>
        <div class="recruit-grid">
          <div class="field-block"><span class="field-label">募兵人数</span>
            <div class="recruit-count-row"><input id="recruit-count-input" type="number" min="1" max="${available}" step="1" value="${selectedCount}" inputmode="numeric"><span>人</span><em>可募 ${U.fmtInt(available)} 人</em></div>
            <div class="choice-chips" data-recruit-counts>${counts.map((n) => `<button data-count="${n}" class="${n === selectedCount ? 'active' : ''}">${n} 人</button>`).join('')}</div>
          </div>
          <div class="field-block"><span class="field-label">兵种</span><div class="type-chips">${['步', '骑', '弓'].map((t) => `<button data-recruit-type="${t}" class="${t === selectedType ? 'active' : ''}">${t} · ${BW.UNIT_TYPES[t].name}</button>`).join('')}</div></div>
        </div>
        <div class="type-note" id="recruit-type-note">${BW.UNIT_TYPES[selectedType].desc}${city.region === '朔漠' || city.region === '河套' ? ' 此地马多，骑兵更易成军。' : ''}</div>
        <div class="recruit-summary" id="recruit-summary"></div>`,
      footer: `<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">再想想</button><button class="btn btn-primary" data-recruit-confirm="1">成军</button></div>`,
      onMount: (layer) => {
        update(layer);
        layer.querySelectorAll('[data-recruit-counts] button').forEach((b) => {
          b.addEventListener('click', () => {
            selectedCount = clampCount(Number(b.dataset.count));
            update(layer);
          });
        });
        layer.querySelector('#recruit-count-input')?.addEventListener('input', (e) => {
          selectedCount = clampCount(e.target.value);
          update(layer);
        });
        layer.querySelectorAll('[data-recruit-type] button').forEach((b) => {
          b.addEventListener('click', () => {
            selectedType = b.dataset.recruitType;
            layer.querySelectorAll('[data-recruit-type] button').forEach((x) => x.classList.toggle('active', x === b));
            const note = layer.querySelector('#recruit-type-note');
            if (note) note.textContent = BW.UNIT_TYPES[selectedType].desc;
            update(layer);
          });
        });
        layer.querySelector('[data-recruit-confirm]')?.addEventListener('click', async () => {
          const r = S.recruit(st, selectedCount, selectedType);
          if (!r.ok) { UI.toast(r.reason, 'warn'); return; }
          UI.closeModal();
          const unit = r.unit;
          await A.finish(st, 5, {
            reason: 'recruit',
            message: `${r.size} 人应募入伍。`,
            result: {
              seal: '募',
              title: '新兵入营',
              text: `五日之内，城中青壮陆续入营。他们中的许多人还不会列阵，但已经学会了在点名时大声应到。${unit ? `这支队伍被编为「${unit.name}」。` : ''}`,
              lines: [`部曲 +${r.size} 人`, `耗银 ${r.silverCost} 两`, `耗粮 ${r.grainCost} 石`, '城中青壮减少'],
            },
          });
        });
      },
    });
  };

  UI.openReward = function (st) {
    if (!st.army.units.length) {
      UI.toast('没有部曲可赏。', 'warn');
      return;
    }
    const options = [20, 50, 100, 200].filter((n) => n <= Math.max(20, st.resources.silver));
    if (!options.length) {
      UI.toast('银钱不足。', 'warn');
      return;
    }
    UI.openModal({
      title: '营中发赏',
      kicker: '军 府 · 犒 赏',
      seal: '赏',
      size: 'sm',
      body: `<p class="modal-lead">银子不会让士兵替你死，但能让他们在逃与战之间多犹豫一会儿。当前欠饷 ${st.army.arrears} 月，部曲忠心 ${S.avgLoyalty(st)}。</p>
        <div class="reward-options">${options.map((n) => `<button data-reward="${n}"><b>${n} 两</b><small>${n >= 100 ? '厚赏' : n >= 50 ? '加餐' : '薄赏'}</small></button>`).join('')}</div>`,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">算了</button></div>',
      onMount: (layer) => {
        layer.querySelectorAll('[data-reward]').forEach((b) => {
          b.addEventListener('click', () => {
            const r = S.payBonus(st, Number(b.dataset.reward));
            if (!r.ok) { UI.toast(r.reason, 'warn'); return; }
            UI.closeModal();
            UI.toast(`发赏 ${b.dataset.reward} 两，部曲忠心 +${r.gain}。`, 'success');
            S.save(st);
            UI.refresh();
          });
        });
      },
    });
  };

  UI.openTravel = function (st, preferredId) {
    const options = A.travelOptions(st);
    if (!options.length) {
      UI.toast('舆图上还没有可走的路。', 'warn');
      return;
    }
    const sorted = preferredId
      ? options.sort((a, b) => (a.city.id === preferredId ? -1 : b.city.id === preferredId ? 1 : a.path.days - b.path.days))
      : options;
    const html = sorted.slice(0, 18).map((o) => {
      const risk = o.risk > 45 ? 'danger' : o.risk > 22 ? 'warn' : 'safe';
      return `<button class="travel-row ${o.city.id === preferredId ? 'preferred' : ''}" data-travel="${o.city.id}" ${!o.passable ? 'disabled' : ''}>
        <span class="travel-dest"><b>${esc(o.city.name)}</b><small>${esc(o.city.level)} · ${esc(o.city.region)}</small></span>
        <span class="travel-path"><em>${esc(o.path.path.map((id) => S.getCity(st, id)?.name || '').join(' → '))}</em><small>${o.path.km} 里</small></span>
        <span class="travel-meta"><b>${o.path.days} 日</b><small>耗粮 ${o.cost.grain} 石</small></span>
        <span class="travel-risk ${risk}">险 ${o.risk}</span>
        <span class="travel-arrow">›</span>
      </button>`;
    }).join('');
    UI.openModal({
      title: '向何处去',
      kicker: '舆 图 · 行 军',
      seal: '行',
      size: 'lg',
      body: `<p class="modal-lead">你目前在${esc(S.currentCity(st).name)}。只能前往本势力控制城池，或与其驿道相邻的城池；路线必须经过本势力控制的邻近城池。行军消耗时日与粮秣，抵达后会推进时间。</p>
        <div class="travel-list">${html}</div>
        <p class="modal-footnote">更远的敌境与未控道路不会列出行军选项；要先夺取邻近城池，才能继续向外推进。</p>`,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">暂不启程</button></div>',
      onMount: (layer) => {
        layer.querySelectorAll('[data-travel]').forEach((b) => {
          b.addEventListener('click', async () => {
            if (b.disabled) return;
            const cityId = b.dataset.travel;
            UI.closeModal();
            await A.travel(st, cityId);
          });
        });
      },
    });
  };

  UI.openGrainMarket = function (st, cityId) {
    const city = S.getCity(st, cityId || st.locationId);
    if (!city) return;
    if (city.id !== st.locationId) { UI.toast('须在此城才能入粮市。', 'warn'); return; }
    if (city.siege) { UI.toast('围城之中，粮市已闭。', 'warn'); return; }
    const info = S.grainMarket(st, city);
    if (!info) return;
    const startQty = Math.max(1, Math.min(10, info.buyMax || info.sellMax || 1));
    UI.openModal({
      title: `${city.name} · 粮市`,
      kicker: '生 计 · 粟 米',
      seal: '粟',
      size: 'md',
      body: `<p class="modal-lead">城中的粟米价随季节、城池与战事浮动。买入会花银、减城中仓廪；卖出会得银、增城中仓廪。</p>
        <div class="grain-market-sheet">
          <div class="grain-market-prices">
            <div><span>买价</span><b>${info.buyPrice}<small>两/石</small></b></div>
            <div><span>卖价</span><b>${info.sellPrice}<small>两/石</small></b></div>
            <div><span>城中</span><b>${U.fmtNum(info.cityGrain)}<small>石</small></b></div>
            <div><span>军仓</span><b>${U.fmtNum(info.personalGrain)}<small>石</small></b></div>
          </div>
          <label class="grain-qty-label">交易量
            <input id="grain-qty" type="number" min="1" step="1" value="${startQty}" inputmode="numeric">
            <span>石</span>
          </label>
          <div class="grain-quick">
            <button data-grain-qty="10">10 石</button>
            <button data-grain-qty="50">50 石</button>
            <button data-grain-qty="100">100 石</button>
            <button data-grain-qty="${info.buyMax || 1}">买入上限</button>
            <button data-grain-qty="${info.sellMax || 1}">卖出上限</button>
          </div>
          <div class="grain-estimate" id="grain-estimate"></div>
          <p class="modal-footnote">买入上限 ${U.fmtNum(info.buyMax)} 石（受银钱与城中存粮限制）；卖出上限 ${U.fmtNum(info.sellMax)} 石（受你的军仓与城中仓容限制）。</p>
        </div>`,
      footer: `<div class="modal-actions">
        <button class="btn btn-text" data-modal-close="1">离开粮市</button>
        <button class="btn btn-ghost" data-grain-sell="1" ${info.sellMax ? '' : 'disabled'}>卖粮得银</button>
        <button class="btn btn-primary" data-grain-buy="1" ${info.buyMax ? '' : 'disabled'}>买粮入仓</button>
      </div>`,
      onMount: (layer) => {
        const input = layer.querySelector('#grain-qty');
        const estimate = layer.querySelector('#grain-estimate');
        const update = () => {
          const qty = Math.max(0, Math.floor(Number(input?.value) || 0));
          if (!qty) { estimate.textContent = '输入数量后显示交易额。'; return; }
          estimate.innerHTML = `<span>买入需 <b>${U.round(qty * info.buyPrice, 1)} 两</b></span><span>卖出得 <b>${U.round(qty * info.sellPrice, 1)} 两</b></span>`;
        };
        input?.addEventListener('input', update);
        update();
        layer.querySelectorAll('[data-grain-qty]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const qty = Number(btn.dataset.grainQty);
            if (input) input.value = String(Math.max(1, qty || 1));
            update();
          });
        });
        const doTrade = (mode) => {
          const qty = Math.max(1, Math.floor(Number(input?.value) || 0));
          const result = S.tradeGrain(st, city.id, mode, qty);
          if (!result.ok) { UI.toast(result.reason, 'warn'); return; }
          UI.closeModal();
          S.save(st);
          UI.refresh();
          UI.toast(mode === 'buy' ? `买粮 ${qty} 石，付银 ${result.cost} 两。` : `卖粮 ${qty} 石，得银 ${result.revenue} 两。`, 'success', 3600);
        };
        layer.querySelector('[data-grain-buy]')?.addEventListener('click', () => doTrade('buy'));
        layer.querySelector('[data-grain-sell]')?.addEventListener('click', () => doTrade('sell'));
      },
    });
  };

  UI.openTrade = function (st) {
    const quotes = A.tradeQuotes(st);
    if (!quotes.length) {
      UI.toast('这条路上没有可赚的差价。', 'warn');
      return;
    }
    const rows = quotes.map((q) => {
      const max = Math.min(st.resources.silver, 500);
      const def = U.clamp(Math.round(max * 0.5), 10, 200);
      return `<div class="trade-card" data-quote="${q.id}">
        <div class="trade-head">
          <div><span class="trade-route">${esc(S.currentCity(st).name)} → ${esc(q.city.name)}</span><h4>贩${esc(q.goodName)}</h4></div>
          <div class="trade-prices"><span>买 <b>${q.buy}</b></span><span>卖 <b>${q.sell}</b></span><span>差 <b class="profit">+${q.margin}</b></span></div>
        </div>
        <div class="trade-body">
          <span>路 ${q.path.days} 日</span><span>耗粮 ${q.cost.grain} 石</span><span>风险 ${q.risk}</span><span>${esc(q.city.level)} · ${esc(q.city.region)}</span>
        </div>
        <div class="trade-invest">
          <label>本钱 <input class="trade-amount" type="number" min="10" max="${max}" value="${def}" step="10"></label>
          <label>随行 <input class="trade-people" type="number" min="0" max="200" value="20" step="5"> 人</label>
          <button class="btn btn-primary btn-sm" data-trade-start="${q.id}">押货启程</button>
          <em class="trade-est">预计净利 <b>—</b></em>
        </div>
      </div>`;
    }).join('');
    UI.openModal({
      title: '行商',
      kicker: '生 计 · 商 路',
      seal: '商',
      size: 'lg',
      body: `<p class="modal-lead">你手上有 ${st.resources.silver} 两银、${st.resources.grain} 石粮。行商只能前往本势力控制或与其邻近的城池，路线须经本势力控制的邻近城池；到目的地后需要自己找路回来。</p>
        ${S.currentCity(st) ? `<div class="grain-market-entry">
          <span><b>${esc(S.currentCity(st).name)}粮市</b><small>本地买粮、卖粮，不必押货远行</small></span>
          <button class="btn btn-ghost btn-sm" data-open-grain-market="1">入市</button>
        </div>` : ''}
        <div class="trade-list">${rows}</div>
        <p class="modal-footnote">价格随月份、城池与路途变化。战乱与边境也许会让某些货物更值钱，也更危险。</p>`,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">不做这趟买卖</button></div>',
      onMount: (layer) => {
        layer.querySelector('[data-open-grain-market]')?.addEventListener('click', () => {
          UI.closeModal();
          UI.openGrainMarket(st, st.locationId);
        });
        layer.querySelectorAll('.trade-card').forEach((card) => {
          const quote = quotes.find((q) => q.id === card.dataset.quote);
          const input = card.querySelector('.trade-amount');
          const peopleInput = card.querySelector('.trade-people');
          const est = card.querySelector('.trade-est b');
          const update = () => {
            const v = Math.max(0, Number(input.value) || 0);
            const people = Math.min(200, Math.max(0, Math.round(Number(peopleInput.value) || 0)));
            const qty = Math.floor(v / quote.buy);
            const wage = U.round(people * 1.2, 1);
            est.textContent = `${Math.max(0, Math.round(qty * (quote.sell - quote.buy) - wage))} 两`;
          };
          input.addEventListener('input', update);
          peopleInput.addEventListener('input', update);
          update();
          card.querySelector('[data-trade-start]').addEventListener('click', () => {
            const amount = Math.max(10, Number(input.value) || 0);
            const people = Math.min(200, Math.max(0, Math.round(Number(peopleInput.value) || 0)));
            UI.closeModal();
            A.doTrade(st, quote.id, quote.good, amount, people);
          });
        });
      },
    });
  };

﻿  UI.openCampaign = function (st) {
    // 边境情报：让本势力接壤的地方城市进入舆图，才能被选为进攻目标。
    if (S.revealFactionBorder(st).length) S.save(st);
    const armies = S.armyList(st).filter((a) => a.kind === 'main' || a.status !== '行军');
    if (!armies.length) { UI.toast('没有可出击的军队。', 'warn'); return; }
    const defaults = armies.find((a) => S.armyAttackTargets(st, a).length) || armies[0];
    const armyButtons = armies.map((a) => {
      const city = S.getCity(st, a.locationId);
      const troops = (a.units || []).reduce((n, u) => n + u.size, 0);
      return `<button class="campaign-army-tab" data-army-id="${a.id}">
        <span class="campaign-army-seal">${a.kind === 'main' ? '主' : '别'}</span>
        <span><b>${esc(a.name)}</b><small>${esc(city?.name || '驻地')} · ${esc(a.general?.name || a.detachment?.commanderName || '未设将领')} · ${U.fmtInt(troops)} 人</small></span>
      </button>`;
    }).join('');
    UI.openModal({
      title: '各军出击',
      kicker: '军 府 · 一 战 定 局',
      seal: '征',
      size: 'lg',
      body: `<p class="modal-lead">各军分驻不同城池，各有主帅。可以进攻与本势力边境相邻的地方城市；攻城保留围城步骤，攻城器械装备度越高，强攻越容易。</p>
        <div class="campaign-army-tabs">${armyButtons}</div>
        <div class="campaign-army-panel" data-army-panel></div>`,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">按兵不动</button></div>',
      onMount: (layer) => {
        const panel = layer.querySelector('[data-army-panel]');
        const render = (armyId) => {
          const army = armies.find((a) => a.id === armyId) || defaults;
          layer.querySelectorAll('[data-army-id]').forEach((b) => b.classList.toggle('is-active', b.dataset.armyId === army.id));
          const city = S.getCity(st, army.locationId);
          const targets = S.armyAttackTargets(st, army);
          const commander = army.general
            ? `${army.general.name} · 统 ${army.general.command}`
            : (army.detachment?.commanderName ? `${army.detachment.commanderName} · 代领` : '未设将领');
          const head = `<div class="campaign-army-head"><span>${esc(city?.name || '驻地')}</span><b>${esc(army.name)}</b><em>${esc(commander)}</em></div>`;
          if (!targets.length) {
            panel.innerHTML = `${head}<div class="side-empty compact"><h4>此军暂时无城可攻</h4><p>只能攻打与本势力边境相邻的地方城市。先夺取邻近城池，或让此军移驻到前线。</p></div>`;
            return;
          }
          const rows = targets.map((t) => {
            const ratio = t.power / Math.max(1, t.defense);
            const word = ratio >= 1.6 ? '我强' : ratio >= 0.9 ? '相当' : '敌强';
            return `<button class="campaign-card" data-target="${t.city.id}">
              <span class="campaign-seal" style="--faction:${S.faction(st, t.city.faction)?.color || '#aaa'}">${S.faction(st, t.city.faction)?.seal || '敌'}</span>
              <span class="campaign-copy"><b>${esc(t.city.name)} <small>${esc(t.city.level)} · ${esc(S.faction(st, t.city.faction)?.name || '')}</small></b>
                <em>守军 ${U.fmtNum(t.city.garrison)} · 城防 ${Math.round(t.city.wall)} · 存粮 ${t.supplyDays} 日 · 士气 ${Math.round(t.city.morale)}</em></span>
              <span class="campaign-ratio ${ratio >= 1.3 ? 'good' : ratio < 0.8 ? 'bad' : ''}">${word} <b>${U.round(ratio, 1)}</b></span>
              <span class="campaign-arrow">›</span>
            </button>`;
          }).join('');
          panel.innerHTML = `${head}<div class="campaign-list">${rows}</div><p class="campaign-armies-note">交战立即结算；胜则入城，败则折兵退回。</p>`;
          panel.querySelectorAll('[data-target]').forEach((b) => {
            b.addEventListener('click', () => UI.openCampaignFor(st, b.dataset.target, army.id));
          });
        };
        layer.querySelectorAll('[data-army-id]').forEach((b) => {
          b.addEventListener('click', () => render(b.dataset.armyId));
        });
        render(defaults.id);
      },
    });
  };

  UI.openCampaignFor = async function (st, cityId, armyId) {
    const city = S.getCity(st, cityId);
    if (!city) return;
    const army = armyId
      ? S.armyById(st, armyId)
      : (S.armyList(st).find((a) => S.armyAttackTargets(st, a).some((t) => t.city.id === cityId)) || S.armyById(st, 'main'));
    const check = S.canArmyAttack(st, army, city);
    if (!check.ok) { UI.toast(check.reasons.join('；'), 'warn', 5200); return; }
    const troops = (army.units || []).reduce((n, u) => n + u.size, 0);
    UI.closeModal();
    if (!S.isAtWar(st, st.player.faction, city.faction)) {
      const auth = S.warAuthorization(st, city.faction);
      if (!auth.ok) { UI.toast(auth.reason, 'warn', 5200); return; }
      const approvalText = auth.court
        ? `主上认可此战需耗恩宠 ${auth.favorCost}、增猜疑 ${auth.suspicionCost}；`
        : '';
      const ok = await UI.confirm({
        title: '兵临城下',
        text: `${army.name}（${army.general?.name || army.detachment?.commanderName || '未设将领'}）将进攻与本势力边境相邻的${city.name}。${approvalText}攻城保留围城步骤；攻城器械 ${st.army.siegeGear || 0}%，装备度越高，强攻越容易。`,
        confirmText: '进兵',
        cancelText: '再等一等',
        danger: true,
        seal: '兵',
      });
      if (!ok) return;
      const war = A.declareWarOn(st, city.faction);
      if (!war || !war.ok) return;
    }
    S.save(st);
    BW.Battle.openSiege(st, cityId, { forceSize: troops, armyId: army.id });
  };

  UI.showAutoBattleResult = function (result) {
    if (!result) return;
    const rows = [
      ['折损', `${U.fmtNum(result.loss)} 人`],
      ['余部', `${U.fmtNum(result.survivors)} 人`],
      ['我方战力', U.fmtNum(result.power)],
      ['守军战力', U.fmtNum(result.defense)],
      ['胜算', `${result.winChance}%`],
      ['治下城池', `${S.territories(BW.state).length} 座`],
    ];
    if (result.cascade) {
      rows.push(['州郡属县', `${result.cascade.same.length} 座归附`]);
      const joined = result.cascade.neighbors.filter((n) => n.toPlayer).length;
      if (joined) rows.push(['邻郡来降', `${joined} 座`]);
    }
    UI.openModal({
      title: result.won ? '克城' : '败退',
      kicker: result.won ? '战 报 · 入 城' : '战 报 · 退 兵',
      seal: result.won ? '胜' : '败',
      size: 'md',
      body: `<p class="modal-lead">${esc(result.text)}</p>
        <div class="auto-battle-stats">${rows.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>`,
      footer: '<div class="modal-actions"><button class="btn btn-primary" data-modal-close="1">回军府</button></div>',
    });
  };

  UI.openCityGeneral = function (st, cityId) {
    const city = S.getCity(st, cityId);
    const check = S.canAssignCityGovernor(st, city);
    if (!check.ok) { UI.toast(check.reason, 'warn', 5000); return; }
    const options = (st.generals || []).map((g) => {
      const assigned = st.cities.find((c) => c.generalGovernorId === g.id);
      return `<option value="${g.id}" ${city.generalGovernorId === g.id ? 'selected' : ''}>${esc(g.name)} · 统 ${g.command}${assigned && assigned.id !== city.id ? `（现守${esc(assigned.name)}）` : ''}</option>`;
    }).join('');
    UI.openModal({
      title: `镇守${city.name}`,
      kicker: '自 立 · 城 守',
      seal: '守',
      size: 'md',
      body: `<p class="modal-lead">${esc(city.name)}是你的城池。可任命一名麾下将领为城守，负责守备与镇抚；任命不会撤销他在主力或别部的职务。</p>
        <div class="field-block"><span class="field-label">城守将领</span>
          <select id="city-general-select" class="name-input" style="height:44px;font-size:14px">
            <option value="">由你亲镇</option>${options}
          </select>
          <p class="field-note">现任：${esc(S.cityCommander(st, city)?.name || '你')}。城守会显示在城邑页与军阀名录中。</p>
        </div>`,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">取消</button><button class="btn btn-primary" data-city-general-confirm="1">任命</button></div>',
      onMount: (layer) => {
        layer.querySelector('[data-city-general-confirm]')?.addEventListener('click', () => {
          const id = layer.querySelector('#city-general-select')?.value || null;
          const r = S.assignCityGovernor(st, city.id, id);
          if (!r.ok) { UI.toast(r.reason, 'warn'); return; }
          S.save(st);
          UI.closeModal();
          UI.refresh();
          UI.toast(id ? `${r.general.name}已任${city.name}城守。` : `${city.name}由你亲镇。`, 'success');
        });
      },
    });
  };

  UI.storyListHTML = function (st) {
    const list = st?.story?.customStories || [];
    if (!list.length) return '<p class="muted story-empty">还没有写入的偶然史事。史实模式审核通过后，会出现在这里。</p>';
    return `<div class="story-saved-list">${list.map((item) => `
      <div class="story-save-row">
        <span class="story-save-seal">${item.playedDay != null ? '演' : '藏'}</span>
        <span class="story-save-copy">
          <b>${esc(item.title)}</b>
          <small>史实 · ${item.createdDay != null ? `第 ${item.createdDay} 日录入` : '已录入'}${item.playedDay != null ? ' · 已偶然触发' : ' · 待偶然触发'}</small>
        </span>
        <button class="btn btn-text btn-sm" data-story-delete="${esc(item.id)}">删去设定</button>
      </div>`).join('')}</div>`;
  };

  UI.storyResultHTML = function (result) {
    if (!result) return '';
    const story = result.story || {};
    const body = (story.body || []).map((line) => `<p>${esc(line)}</p>`).join('');
    const reasons = (result.reasons || []).map((r) => `<li>${esc(r)}</li>`).join('');
    const effects = (result.appliedEffects || []).map((x) => `<span>${esc(x)}</span>`).join('');
    const preview = result.previewEffects && Object.keys(result.previewEffects).length
      ? `<div class="story-effects preview"><b>参数变化预览（穿越者模式未结算）</b><div>${Object.entries(result.previewEffects).map(([k, v]) => `<span>${esc(k)} ${v > 0 ? '+' : ''}${v}</span>`).join('')}</div></div>`
      : '';
    const status = result.ok
      ? (result.mode === 'historical'
        ? '<span class="story-verdict ok">史实审核通过 · 已写入偶然事件池</span>'
        : '<span class="story-verdict private">穿越者模式 · 仅本次显示，未写入本局</span>')
      : '<span class="story-verdict bad">未通过审核</span>';
    return `<section class="story-result ${result.ok ? 'is-ok' : 'is-bad'}">
      ${status}
      <h3>${esc(story.title || '未命名')}</h3>
      <div class="story-body">${body || '<p class="muted">天机没有留下正文。</p>'}</div>
      ${effects ? `<div class="story-effects applied"><b>已结算参数</b><div>${effects}</div></div>` : ''}
      ${preview}
      ${reasons ? `<div class="story-reasons"><b>未通过原因</b><ul>${reasons}</ul></div>` : ''}
      ${result.audit?.source === 'remote' ? '<small class="story-source">史实审核：大模型</small>' : '<small class="story-source">史实审核：本地天机</small>'}
      ${result.remoteError ? `<small class="story-source warn">大模型接口不可用，已转本地天机：${esc(result.remoteError)}</small>` : ''}
    </section>`;
  };

  UI.openStoryStudio = function (st) {
    if (!st) { UI.toast('先入一局，再让天机补写。', 'warn'); return; }
    D.ensure(st);
    const remote = D.config.mode === 'remote';
    UI.openModal({
      title: '天机撰史',
      kicker: '自 定 剧 情 · 史 实 与 异 世',
      seal: '撰',
      size: 'lg',
      body: `<div class="story-studio">
        <p class="modal-lead">写下你想看的剧情，天机会结合当前年份、人物、城池与天下局势补全细节。史实模式会先审历史逻辑，通过后写入偶然事件池并结算参数；穿越者模式只做内容安全审核，写完即止，不写入本局。</p>
        <div class="story-api-guide ${remote ? 'is-ready' : 'needs-setup'}" id="story-api-guide">
          <div class="story-api-head">
            <span class="story-api-light"></span>
            <span><b id="story-api-title">${remote ? 'AI 接口已接入' : '尚未接入 AI API'}</b>
              <small id="story-api-note">${remote ? `当前接口：${esc(D.config.endpoint)}` : '当前会使用本地天机兜底。要真正让 AI 补齐历史、审核与改参数，请先接入叙事接口。'}</small></span>
          </div>
          <div class="story-api-form">
            <input id="story-endpoint" type="text" value="${esc(D.config.endpoint || '/api/director')}" spellcheck="false" placeholder="叙事接口，例如 /api/director">
            <input id="story-api-key" type="password" value="${esc(D.config.apiKey || '')}" spellcheck="false" placeholder="API Key（可选）">
            <button class="btn btn-ghost btn-sm" id="story-connect-ai">${remote ? '测试连接' : '测试并接入'}</button>
          </div>
        </div>
        <div class="story-mode-row">
          <label class="story-mode active"><input type="radio" name="story-mode" value="historical" checked><span><b>史实模式</b><small>补齐史实，审核通过后写入偶发事件池</small></span></label>
          <label class="story-mode"><input type="radio" name="story-mode" value="isekai"><span><b>穿越者模式</b><small>私人剧情，安全检查后写出，不写入系统</small></span></label>
        </div>
        <label class="story-prompt-label"><span>剧情梗概</span>
          <textarea id="story-prompt" class="story-prompt" maxlength="1200" rows="5" placeholder="例如：我想写一名沃野镇军户在六镇举义前夜，偷偷把一封家书送到怀朔镇。请补出沿途驿道、军镇人物与当时的粮价。"></textarea>
        </label>
        <div class="story-submit-row">
          <span id="story-status" class="story-status">天机 · ${remote ? '大模型接口' : '本地引擎'}</span>
          <button class="btn btn-primary" id="story-submit">请天机补全并审核</button>
        </div>
        <div id="story-result"></div>
        <section class="story-saved">
          <div class="story-saved-head"><b>已写入的偶然史事</b><small>${(st.story.customStories || []).length} 条设定</small></div>
          <div id="story-list">${UI.storyListHTML(st)}</div>
        </section>
      </div>`,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">收起天机</button></div>',
      onMount: (layer) => {
        const status = layer.querySelector('#story-status');
        const submit = layer.querySelector('#story-submit');
        const resultBox = layer.querySelector('#story-result');
        const promptEl = layer.querySelector('#story-prompt');
        const guide = layer.querySelector('#story-api-guide');
        const connectBtn = layer.querySelector('#story-connect-ai');
        const apiTitle = layer.querySelector('#story-api-title');
        const apiNote = layer.querySelector('#story-api-note');
        const endpointEl = layer.querySelector('#story-endpoint');
        const apiKeyEl = layer.querySelector('#story-api-key');
        connectBtn?.addEventListener('click', async () => {
          const endpoint = endpointEl?.value.trim() || '/api/director';
          const key = apiKeyEl?.value.trim() || '';
          connectBtn.disabled = true;
          connectBtn.textContent = '连接中…';
          try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 9000);
            const res = await fetch(endpoint, {
              method: 'POST',
              headers: key
                ? { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }
                : { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ping: true }),
              signal: controller.signal,
            });
            clearTimeout(timer);
            if (!res.ok) throw new Error(`接口返回 ${res.status}`);
            UI.settings.aiMode = 'remote';
            UI.settings.endpoint = endpoint;
            UI.settings.apiKey = key;
            UI.saveSettings();
            guide?.classList.remove('needs-setup', 'attention');
            guide?.classList.add('is-ready');
            if (apiTitle) apiTitle.textContent = 'AI 接口已接入';
            if (apiNote) apiNote.textContent = `当前接口：${endpoint}`;
            status.textContent = 'AI 接口已接入，可以开始补全与审核。';
            UI.toast('AI 接口已接入。', 'success', 4600);
          } catch (e) {
            guide?.classList.add('attention');
            if (apiNote) apiNote.textContent = `连接失败：${e.message || '接口无回应'}。仍可用本地天机。`;
            status.textContent = '接口未接入，当前使用本地天机。';
            UI.toast('AI 接口连接失败，已保留本地天机。', 'warn', 5000);
          } finally {
            connectBtn.disabled = false;
            connectBtn.textContent = D.config.mode === 'remote' ? '测试连接' : '测试并接入';
          }
        });
        layer.querySelectorAll('input[name="story-mode"]').forEach((input) => {
          input.addEventListener('change', () => {
            layer.querySelectorAll('.story-mode').forEach((el) => el.classList.toggle('active', el.querySelector('input')?.checked));
            const isRemote = D.config.mode === 'remote';
            status.textContent = input.value === 'historical'
              ? `史实模式 · ${isRemote ? '大模型接口' : '本地引擎'}`
              : '穿越者模式 · 写完不写入本局';
            if (!isRemote) {
              guide?.classList.add('attention');
              if (apiNote) apiNote.textContent = '选择模式后，建议先接入 AI API；否则只会使用本地天机生成草稿。';
            }
          });
        });
        const rerenderList = () => {
          const holder = layer.querySelector('#story-list');
          if (holder) holder.innerHTML = UI.storyListHTML(st);
          const count = layer.querySelector('.story-saved-head small');
          if (count) count.textContent = `${(st.story.customStories || []).length} 条设定`;
        };
        layer.addEventListener('click', (e) => {
          const del = e.target.closest?.('[data-story-delete]');
          if (!del) return;
          const r = D.removeCustomStory(st, del.dataset.storyDelete);
          if (r.ok) {
            S.save(st);
            rerenderList();
            UI.toast('已删去这条剧情设定。', 'success');
          }
        });
        submit?.addEventListener('click', async () => {
          const prompt = String(promptEl?.value || '').trim();
          if (prompt.length < 4) { UI.toast('至少写一句剧情梗概。', 'warn'); return; }
          const mode = layer.querySelector('input[name="story-mode"]:checked')?.value === 'isekai' ? 'isekai' : 'historical';
          submit.disabled = true;
          submit.textContent = '天机落笔中…';
          status.textContent = '正在补全与审核，请稍候…';
          try {
            const result = await D.authorStory(st, { mode, prompt });
            resultBox.innerHTML = UI.storyResultHTML(result);
            if (result.saved) {
              S.save(st);
              rerenderList();
              UI.toast('史实审核通过，已写入偶然事件池。', 'success', 5200);
            } else if (result.ok) {
              UI.toast('穿越者剧情已写出，未写入本局。', 'success', 4200);
            } else {
              UI.toast('剧情未通过审核，请按原因修改后再试。', 'warn', 5200);
            }
            status.textContent = result.remoteError ? '大模型不可用，已用本地天机。' : '天机已停笔。';
          } catch (e) {
            resultBox.innerHTML = `<p class="story-error">天机落笔失败：${esc(e.message || '接口不可用')}</p>`;
            status.textContent = '天机暂时无法回应。';
          } finally {
            submit.disabled = false;
            submit.textContent = '请天机补全并审核';
          }
        });
      },
    });
  };

  UI.openBuyCity = function (st, cityId) {
    const city = S.getCity(st, cityId);
    const check = S.canBuyCity(st, city);
    if (!check.price) { UI.toast(check.reason || '此城不可购买。', 'warn', 5200); return; }
    const can = check.ok;
    UI.openModal({
      title: `购取${city.name}`,
      kicker: '钱 粮 · 购 城',
      seal: '购',
      size: 'md',
      body: `<p class="modal-lead">${esc(check.target?.name || '对方')}愿意谈这笔买卖。城价随人口、守军、城防与城池等级而定。</p>
        <div class="stat-grid compact-grid">
          <div><span>城池等级</span><b>${esc(city.level)}</b></div>
          <div><span>人口</span><b>${U.fmtNum(city.population)}</b></div>
          <div><span>守军</span><b>${U.fmtNum(city.garrison)}</b></div>
          <div><span>城防</span><b>${Math.round(city.wall)}</b></div>
          <div><span>购价</span><b class="gold">${U.fmtNum(check.price)} 两</b></div>
          <div><span>府库</span><b>${U.fmtNum(st.resources.silver)} 两</b></div>
        </div>
        <p class="field-note">${can ? '成交后此城归你自领，原势力失去此城；若此城是对方都城，则不能购买。' : esc(check.reason)}</p>`,
      footer: `<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">暂不购买</button>
        <button class="btn btn-primary" data-buy-city-confirm="1" ${can ? '' : 'disabled'}>付银 ${U.fmtNum(check.price)} 两 · 购城</button></div>`,
      onMount: (layer) => {
        layer.querySelector('[data-buy-city-confirm]')?.addEventListener('click', () => {
          const r = S.buyCity(st, city.id);
          if (!r.ok) { UI.toast(r.reason, 'warn', 5200); return; }
          S.save(st);
          UI.closeModal();
          UI.refresh();
          UI.toast(`${city.name}已归你自领，耗银 ${r.price} 两。`, 'success', 5200);
        });
      },
    });
  };

  UI.openDetachmentGeneral = function (st, detachmentId) {
    const d = (st.detachments || []).find((x) => x.id === detachmentId);
    if (!d) { UI.toast('找不到这支军队。', 'warn'); return; }
    const current = S.detachmentCommander(st, d);
    const options = (st.generals || []).map((g) => {
      const assignedMain = st.army.generalId === g.id;
      const assignedOther = (st.detachments || []).some((x) => x.id !== d.id && x.generalId === g.id);
      const busy = assignedMain || assignedOther;
      return `<option value="${g.id}" ${g.id === d.generalId ? 'selected' : ''} ${busy ? 'disabled' : ''}>${esc(g.name)} · 统 ${g.command}${assignedMain ? '（主力主帅）' : assignedOther ? '（他已领兵）' : ''}</option>`;
    }).join('');
    UI.openModal({
      title: '任命别部主帅',
      kicker: '各 军 · 各 有 主 帅',
      seal: '将',
      size: 'md',
      body: `<p class="modal-lead">${esc(d.name)}驻于${esc(S.getCity(st, d.locationId)?.name || '驻地')}，可单独任命将领。主力主帅不会被调走；同一名将领不能同时领主力与别部。</p>
        <div class="field-block"><span class="field-label">别部将领</span>
          <select id="det-general-select" class="name-input" style="height:48px;font-size:14px">
            <option value="">代领（不占正式将位）</option>${options}
          </select>
          <p class="field-note">${current ? `现任：${esc(current.name)}${current.acting ? '（代领）' : `（${esc(current.title || '将领')}）`}` : '现任：无'}；代领没有统率增益，但能让每支小部队都有主事之人。</p>
        </div>`,
      footer: `<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">取消</button><button class="btn btn-primary" data-det-general-confirm="1">任命</button></div>`,
      onMount: (layer) => {
        layer.querySelector('[data-det-general-confirm]')?.addEventListener('click', () => {
          const generalId = layer.querySelector('#det-general-select')?.value || null;
          const r = S.assignDetachmentGeneral(st, d.id, generalId);
          if (!r.ok) { UI.toast(r.reason, 'warn'); return; }
          S.save(st);
          UI.closeModal();
          UI.refresh();
          UI.toast(generalId ? '别部将领已任命，主力主帅保留。' : '已改由代领统带。', 'success');
        });
      },
    });
  };

  UI.openUnitDetail = function (unitId) {
    const st = BW.state;
    const unit = st.army.units.find((u) => u.id === unitId);
    if (!unit) return;
    const t = BW.UNIT_TYPES[unit.type] || BW.UNIT_TYPES['步'];
    UI.openModal({
      title: unit.name,
      kicker: '部 曲 · 军 籍',
      seal: unit.type,
      size: 'md',
      body: `<div class="unit-detail-head"><span class="unit-type big" style="--type-color:${t.color}">${unit.type}</span>
        <div><h4>${esc(unit.name)} ${unit.captive ? '<em>新附</em>' : ''}</h4><p>${esc(t.desc)}</p></div></div>
        <div class="stat-grid">
          <div><span>人数</span><b>${U.fmtInt(unit.size)} / ${U.fmtInt(unit.maxSize)}</b></div>
          <div><span>攻击</span><b>${unit.atk}</b></div>
          <div><span>防御</span><b>${unit.def}</b></div>
          <div><span>披甲率</span><b class="${(unit.armor || 0) >= 70 ? 'good' : ''}">${unit.armor || 0}%</b></div>
          <div><span>速度</span><b>${unit.speed}</b></div>
          <div><span>训练</span><b>${unit.training}</b></div>
          <div><span>忠心</span><b class="${unit.loyalty < 35 ? 'danger' : ''}">${unit.loyalty}</b></div>
          <div><span>士气</span><b>${unit.morale}</b></div>
          <div><span>出身</span><b>${esc(S.getCity(st, unit.originCity)?.name || '边镇')}</b></div>
        </div>
        ${unit.loyalty < 35 ? '<p class="warning-text">这支部曲忠心不足，可能在苦战、欠饷或夜营时溃散。发赏、打散或调去后方，都是办法。</p>' : ''}`,
      footer: `<div class="modal-actions">
        <button class="btn btn-text" data-modal-close="1">收起</button>
        <button class="btn btn-ghost" data-unit-armor="1" ${(unit.armor || 0) >= 95 || st.resources.silver < S.armorUpgradeCost(unit) ? 'disabled' : ''}>打造甲胄 · ${S.armorUpgradeCost(unit)} 两</button>
        <button class="btn btn-ghost" data-unit-dismiss="1">遣散</button>
        <button class="btn btn-primary" data-unit-reward="1">发赏</button>
      </div>`,
      onMount: (layer) => {
        layer.querySelector('[data-unit-reward]')?.addEventListener('click', () => { UI.closeModal(); UI.openReward(st); });
        layer.querySelector('[data-unit-armor]')?.addEventListener('click', () => {
          UI.closeModal();
          A.upgradeArmor(st, unit.id);
        });
        layer.querySelector('[data-unit-dismiss]')?.addEventListener('click', async () => {
          const ok = await UI.confirm({ title: '遣散部曲', text: `确定遣散「${unit.name}」吗？这些兵会散入乡里，其中一些人可能带走军械。`, confirmText: '遣散', danger: true });
          if (!ok) return;
          S.removeUnit(st, unit.id);
          S.addLog(st, `【遣散】${unit.name}解甲归乡。`, 'army');
          UI.closeModal();
          UI.refresh();
          S.save(st);
        });
      },
    });
  };

  /* ------------------------------------------------------------------ */
  /* 将府、分兵与别部调遣                                               */
  /* ------------------------------------------------------------------ */
  UI.openGenerals = function (st) {
    const general = S.armyGeneral(st);
    const bonus = S.generalBonus(st);
    const cost = 80 + (st.player.rank || 0) * 10;
    const cards = (st.generals || []).map((g) => {
      const assigned = st.army.generalId === g.id ? '主帅' : (st.detachments || []).some((d) => d.generalId === g.id) ? '别部' : '闲居';
      return `<div class="general-card ${assigned !== '闲居' ? 'active' : ''}">
        <span class="general-seal">${esc(g.seal)}</span>
        <span class="general-copy">
          <b>${esc(g.name)} <small>${esc(g.title)} · ${esc(assigned)}</small></b>
          <em>统 ${g.command} · 武 ${g.might} · 智 ${g.intellect} · 忠 ${g.loyalty}</em>
          <p>${esc(g.traitName)}：${esc(g.traitDesc)}</p>
        </span>
        <span class="general-actions">
          ${g.id !== st.army.generalId ? `<button class="btn btn-ghost btn-sm" data-assign-general="${g.id}">任主帅</button>` : '<em class="general-tag">统兵中</em>'}
        </span>
      </div>`;
    }).join('');
    UI.openModal({
      title: '将府',
      kicker: '军 府 · 领 兵 大 将',
      seal: '将',
      size: 'lg',
      body: `<p class="modal-lead">大将之才，可遇不可求。任为统帅者，会以统率、武勇与特性增益所部；将位有限，俘虏来的降将忠心较低。</p>
        <div class="general-summary">
          <div><span>主帅</span><b>${general ? esc(general.name) : '未设'}</b></div>
          <div><span>攻势增益</span><b>${Math.round((bonus.attack || 0) * 100)}%</b></div>
          <div><span>守御增益</span><b>${Math.round((bonus.defense || 0) * 100)}%</b></div>
          <div><span>将位</span><b>${(st.generals || []).length} / ${S.maxGenerals(st)}</b></div>
        </div>
        <div class="general-list">${cards || '<p class="muted">帐下还没有可用的大将。</p>'}</div>
        <p class="modal-footnote">招募耗银 ${cost} 两；俘虏敌将可在城破后的降将选项里收降。</p>`,
      footer: `<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">合上名册</button><button class="btn btn-primary" data-recruit-general="1" ${(st.generals || []).length >= S.maxGenerals(st) || st.resources.silver < cost ? 'disabled' : ''}>招贤纳将 · ${cost} 两</button></div>`,
      onMount: (layer) => {
        layer.querySelectorAll('[data-assign-general]').forEach((b) => {
          b.addEventListener('click', () => {
            const r = S.assignGeneral(st, b.dataset.assignGeneral);
            if (!r.ok) { UI.toast(r.reason, 'warn'); return; }
            S.save(st);
            UI.closeModal();
            UI.refresh();
            UI.toast('主帅已换。', 'success');
          });
        });
        layer.querySelector('[data-recruit-general]')?.addEventListener('click', () => {
          const check = S.canAddGeneral(st);
          if (!check.ok) { UI.toast(check.reason, 'warn'); return; }
          if (st.resources.silver < cost) { UI.toast('银钱不足。', 'warn'); return; }
          const g = S.generateGeneral(st, { title: '帐下都将' });
          const added = S.addGeneral(st, g);
          if (!added.ok) { UI.toast(added.reason, 'warn'); return; }
          st.resources.silver -= cost;
          st.stats.moneySpent += cost;
          S.addLog(st, `【招将】${g.name}应募入营，授帐下都将。`, 'army');
          S.save(st);
          UI.closeModal();
          UI.refresh();
          UI.toast(`${g.name}入营。`, 'success');
        });
      },
    });
  };

  UI.openSplitArmy = function (st) {
    const total = S.totalTroops(st);
    if (total <= 0) { UI.toast('没有可分的部曲。', 'warn'); return; }
    const generalOptions = (st.generals || []).map((g) => {
      const main = st.army.generalId === g.id;
      return `<option value="${g.id}" ${main ? 'disabled' : ''}>${esc(g.name)}（统 ${g.command}）${main ? ' · 主力主帅' : ''}</option>`;
    }).join('');
    UI.openModal({
      title: '分兵别部',
      kicker: '军 府 · 别 部',
      seal: '分',
      size: 'md',
      body: `<p class="modal-lead">从主帅麾下分出一支别部，可单独派往其他己方城池。主力主帅会保留；别部可任命另一名将领，未选将时由代领统带。</p>
        <div class="field-block"><span class="field-label">分出人数（共 ${U.fmtInt(total)} 人）</span>
          <input id="split-count" class="name-input" type="number" min="1" max="${total}" value="${Math.max(1, Math.floor(total / 2))}" style="height:40px;font-size:18px">
        </div>
        <div class="field-block"><span class="field-label">别部将领</span>
          <select id="split-general" class="name-input" style="height:40px;font-size:13px"><option value="">由代领统带</option>${generalOptions}</select>
        </div>`,
      footer: `<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">取消</button><button class="btn btn-primary" data-split-confirm="1">分兵</button></div>`,
      onMount: (layer) => {
        layer.querySelector('[data-split-confirm]')?.addEventListener('click', () => {
          const count = Math.max(1, Math.min(total, Math.round(Number(layer.querySelector('#split-count')?.value) || 1)));
          const generalId = layer.querySelector('#split-general')?.value || null;
          const r = S.splitArmy(st, count, { generalId });
          if (!r.ok) { UI.toast(r.reason, 'warn'); return; }
          S.save(st);
          UI.closeModal();
          UI.refresh();
          UI.toast(`${r.detachment.name}已分立。`, 'success');
        });
      },
    });
  };

  UI.openAid = function (st) {
    if (!S.isIndependentFaction(st)) {
      UI.toast('只有独立势力才能自行遣使求援。', 'warn', 4800);
      return;
    }
    const candidates = S.aidCandidates(st);
    const rows = candidates.map((c) => {
      const common = (st.world.wars || []).some((w) => {
        const own = w[0] === st.player.faction ? w[1] : w[1] === st.player.faction ? w[0] : null;
        return own && S.isAtWar(st, c.faction.id, own);
      });
      return `<button class="lord-card" data-aid-faction="${c.faction.id}">
        <span class="lord-seal" style="--faction:${c.faction.color}">${esc(c.faction.seal || '援')}</span>
        <span class="lord-copy"><b>${esc(c.faction.name)} <small>${esc(c.faction.ruler || '')}</small></b>
          <em>关系 ${c.relation >= 0 ? '+' : ''}${c.relation} · 成算约 ${c.chance}%${common ? ' · 有共同敌人' : ''}</em></span>
        <span class="lord-arrow">›</span>
      </button>`;
    }).join('');
    const body = `
      <p class="modal-lead">你没有主上可请援，只能遣使向其他势力借兵、借粮，或请他们出兵牵制你的敌人。使团需礼银 70 两、粮 40 石；同一势力每 60 日只能求援一次。</p>
      <div class="lord-list">${rows || '<p class="muted">目下没有愿意与你通使的势力。先改善关系或结束与他们的战争。</p>'}</div>
      <p class="side-note">成算受双方关系、你的声望与是否有共同敌人影响。对方可能借兵、送粮，也可能只答应牵制敌军。</p>`;
    UI.openModal({
      title: '遣使求援',
      kicker: '独立势力 · 外交',
      seal: '援',
      size: 'md',
      body,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">暂不遣使</button></div>',
      onMount: (layer) => {
        layer.querySelectorAll('[data-aid-faction]').forEach((b) => {
          b.addEventListener('click', () => {
            const result = S.requestAid(st, b.dataset.aidFaction, { force: false });
            UI.closeModal();
            S.save(st);
            UI.refresh();
            if (!result.ok) {
              UI.openModal({
                title: result.refused ? '求援被拒' : '未能求援',
                kicker: '外交',
                seal: '援',
                size: 'sm',
                body: `<p class="modal-lead">${esc(result.reason)}</p>`,
                footer: '<div class="modal-actions"><button class="btn btn-primary" data-modal-close="1">知道了</button></div>',
              });
              return;
            }
            let detail = '';
            if (result.kind === 'troops') detail = `${esc(result.faction.name)}${esc(result.commander?.title || '援军主将')}${esc(result.commander?.name || '')}率 ${U.fmtNum(result.size)} 人入援，已驻于你的驻地。`;
            else if (result.kind === 'supplies') detail = `${esc(result.faction.name)}送来银 ${result.silver} 两、粮 ${result.grain} 石。`;
            else if (result.kind === 'diversion') detail = `${esc(result.faction.name)}答应出兵牵制${esc(S.faction(st, result.enemy)?.name || result.enemy)}。`;
            UI.openModal({
              title: '援兵已至',
              kicker: '外交 · 回书',
              seal: '援',
              size: 'sm',
              body: `<p class="modal-lead">${detail || '对方答应了你的一部分请求。'}</p>`,
              footer: '<div class="modal-actions"><button class="btn btn-primary" data-modal-close="1">收下</button></div>',
            });
          });
        });
      },
    });
  };

  UI.openSendDetachment = function (st, detachmentId) {
    const d = (st.detachments || []).find((x) => x.id === detachmentId);
    if (!d) return;
    if (d.status === '行军') { UI.toast('这支别部正在行军。', 'warn'); return; }
    const cities = st.knownCities
      .map((id) => S.getCity(st, id))
      .filter((c) => c && c.id !== d.locationId);
    if (!cities.length) { UI.toast('没有可调往的城池。', 'warn'); return; }
    const rows = cities.map((c) => {
      const friendly = c.faction === st.player.faction || c.governor === 'player' || c.faction === 'player';
      return `<button class="join-card" data-detachment-dest="${c.id}">
        <span class="join-seal" style="--faction:${S.faction(st, c.faction)?.color || '#aaa'}">${S.faction(st, c.faction)?.seal || '城'}</span>
        <span class="join-copy"><b>${esc(c.name)} <small>${esc(c.level)}</small></b><em>守军 ${U.fmtNum(c.garrison)} · 存粮 ${S.citySupplyDays(c)} 日 · ${friendly ? '己方' : '敌境'}</em></span>
        <span class="join-tail">${friendly ? '驻守 →' : '进击 →'}</span>
      </button>`;
    }).join('');
    UI.openModal({
      title: '调遣别部',
      kicker: `别 部 · ${d.name}`,
      seal: '调',
      size: 'lg',
      body: `<p class="modal-lead">${esc(d.name)}现有 ${U.fmtInt(d.units.reduce((n, u) => n + u.size, 0))} 人，驻于${esc(S.getCity(st, d.locationId)?.name || '驻地')}。选择目的地：己方城池则驻守，敌城则自动进击，并会向对方宣战。</p><div class="join-list">${rows}</div>`,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">暂不调遣</button></div>',
      onMount: (layer) => {
        layer.querySelectorAll('[data-detachment-dest]').forEach((b) => {
          b.addEventListener('click', () => {
            const r = S.sendDetachment(st, d.id, b.dataset.detachmentDest);
            if (!r.ok) { UI.toast(r.reason, 'warn'); return; }
            S.save(st);
            UI.closeModal();
            UI.refresh();
            UI.toast(`${d.name}已开拔，约 ${r.days} 日抵达。`, 'success');
          });
        });
      },
    });
  };

  UI.openSiegeGear = function (st) {
    const gear = st.army.siegeGear || 0;
    const cost = S.siegeGearCost(st);
    if (gear >= S.siegeGearCap) { UI.toast('攻城器械已至极限。', 'info'); return; }
    UI.openModal({
      title: '打造攻城器械',
      kicker: '军 府 · 器 械',
      seal: '械',
      size: 'md',
      body: `<p class="modal-lead">打造云梯、撞车、砲石与盾车，提高攻城器械装备度。装备度越高，强攻时越能压制城防。</p>
        <div class="bulk-quote"><div><span>当前装备度</span><b>${gear}%</b></div><div><span>打造后</span><b>${Math.min(100, gear + 10)}%</b></div><div><span>耗银</span><b>${U.fmtNum(cost)} 两</b></div></div>
        <p class="modal-footnote">器械最高 100%。强攻时每 10% 装备度都会削弱守军城防优势；围城与劝降也会更有利。</p>`,
      footer: `<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">再等等</button><button class="btn btn-primary" data-gear-confirm="1" ${st.resources.silver < cost ? 'disabled' : ''}>打造器械</button></div>`,
      onMount: (layer) => {
        layer.querySelector('[data-gear-confirm]')?.addEventListener('click', () => {
          const r = S.upgradeSiegeGear(st);
          if (!r.ok) { UI.toast(r.reason, 'warn'); return; }
          S.save(st);
          UI.closeModal();
          UI.refresh();
          UI.toast(`攻城器械提升至 ${r.after}%。`, 'success');
        });
      },
    });
  };

  UI.openBulkArmor = function (st) {
    const quote = S.armyArmorUpgradeQuote(st);
    if (!quote.ok) { UI.toast('全军甲胄已至极限。', 'info'); return; }
    UI.openModal({
      title: '全军补甲',
      kicker: '军 府 · 甲 胄',
      seal: '甲',
      size: 'md',
      body: `<p class="modal-lead">一次为全军补甲，披甲率整体 +5%。费用按实有人数逐人计算，兵越多，耗银越多。</p>
        <div class="bulk-quote">
          <div><span>受甲部曲</span><b>${quote.count} 部</b></div>
          <div><span>受甲人数</span><b>${U.fmtInt(quote.troops)} 人</b></div>
          <div><span>耗银</span><b>${U.fmtNum(quote.cost)} 两</b></div>
        </div>
        <p class="modal-footnote">当前军仓 ${U.fmtNum(st.resources.silver)} 两；补甲后各部长途征战仍按披甲率计算攻防。</p>`,
      footer: `<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">再等等</button><button class="btn btn-primary" data-bulk-armor-confirm="1" ${st.resources.silver < quote.cost ? 'disabled' : ''}>一次补甲</button></div>`,
      onMount: (layer) => {
        layer.querySelector('[data-bulk-armor-confirm]')?.addEventListener('click', async () => {
          const r = S.upgradeArmyArmor(st);
          if (!r.ok) { UI.toast(r.reason, 'warn'); return; }
          S.save(st);
          UI.closeModal();
          UI.refresh();
          UI.toast(`全军补甲完毕，耗银 ${r.cost} 两。`, 'success');
        });
      },
    });
  };

  UI.openDynastyName = function (st, kind) {
    const check = kind === 'kingdom' ? S.canClaimKingdom(st) : S.canClaimEmpire(st);
    if (!check.ok) { UI.toast(check.reasons.join('；'), 'warn', 5200); return; }
    const fallback = st.player.dynastyName || (kind === 'kingdom' ? '大魏' : '');
    const title = kind === 'kingdom' ? '筑坛称王' : '即皇帝位';
    const defaultName = fallback || (kind === 'kingdom' ? '大魏' : '大魏');
    UI.openModal({
      title,
      kicker: kind === 'kingdom' ? '王 业 · 定 国 号' : '帝 业 · 定 国 号',
      seal: kind === 'kingdom' ? '王' : '帝',
      size: 'md',
      body: `<p class="modal-lead">${kind === 'kingdom'
        ? '筑坛告天，先定国号。国号会写进你的称号、势力名与史册。'
        : '即皇帝位，改元建号。国号会取代旧号，成为这个朝廷的正朔。'}</p>
        <div class="field-block"><span class="field-label">国号</span>
          <input id="dynasty-name" class="name-input" maxlength="4" value="${esc(defaultName)}" placeholder="例如：大魏、大燕、大夏" style="height:54px">
          <p class="field-note">一至四字。留空则沿用旧号。</p>
        </div>
        <p class="modal-footnote">${kind === 'kingdom' ? `耗银 ${check.cost} 两` : `耗银 ${check.cost} 两`} · 当前可称${kind === 'kingdom' ? '王' : '帝'}</p>`,
      footer: `<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">再想想</button><button class="btn btn-primary" data-dynasty-confirm="1">${kind === 'kingdom' ? '称王' : '称帝'}</button></div>`,
      onMount: (layer) => {
        layer.querySelector('[data-dynasty-confirm]')?.addEventListener('click', () => {
          const name = layer.querySelector('#dynasty-name')?.value || '';
          const r = kind === 'kingdom' ? S.claimKingdom(st, name) : S.claimEmpire(st, name);
          if (!r.ok) { UI.toast(r.reason, 'warn'); return; }
          S.save(st);
          UI.closeModal();
          UI.refresh();
          UI.toast(`国号已定：${r.dynasty}。`, 'success');
        });
      },
    });
  };

  UI.openPuppet = function (st) {
    const check = S.canInstallPuppet(st);
    if (!check.ok) { UI.toast(check.reasons.join('；'), 'warn'); return; }
    const seats = check.seats;
    const seatOptions = seats.map((s) => `<option value="${s.id}">${esc(s.name)} · ${esc(s.label)}</option>`).join('');
    const initial = seats[0];
    const nameOptions = initial.names.map((n) => `<option value="${n}">${n}</option>`).join('');
    UI.openModal({
      title: '奉迎天子',
      kicker: '挟 天 子 · 定 正 朔',
      seal: '奉',
      size: 'md',
      body: `<p class="modal-lead">你已据旧都。可从宗室中择一人奉为皇帝，以天子名义号令旧臣；${seats.length > 1 ? '洛阳可奉北魏正统，建康可奉梁室正朔。' : `${initial.label}旧臣暂不与你为敌。`}</p>
        ${seats.length > 1 ? `<div class="field-block"><span class="field-label">奉迎地点</span><select id="puppet-seat" class="name-input" style="height:48px;font-size:14px">${seatOptions}</select></div>` : ''}
        <div class="field-block"><span class="field-label">傀儡皇帝</span><select id="puppet-name" class="name-input" style="height:48px;font-size:14px">${nameOptions}</select><p class="field-note">名号只是形式；诏书能否出城，要看各地守将认不认。</p></div>
        <p class="modal-footnote">奉迎后，同奉正朔的旧臣不再与你交战；可一次向多座城池下圣旨，但也会逼反一部分守将。</p>`,
      footer: `<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">暂不奉迎</button><button class="btn btn-primary" data-puppet-confirm="1">奉为皇帝</button></div>`,
      onMount: (layer) => {
        const seatSel = layer.querySelector('#puppet-seat');
        const nameSel = layer.querySelector('#puppet-name');
        const fillNames = () => {
          const seat = seats.find((s) => s.id === (seatSel?.value || initial.id)) || initial;
          if (!nameSel) return;
          nameSel.innerHTML = seat.names.map((n) => `<option value="${n}">${n}</option>`).join('');
          const note = layer.querySelector('.modal-footnote');
          if (note) note.textContent = `奉迎后，${seat.label}旧臣不再与你交战；可一次向多座城池下圣旨，但也会逼反一部分守将。`;
        };
        seatSel?.addEventListener('change', fillNames);
        layer.querySelector('[data-puppet-confirm]')?.addEventListener('click', () => {
          const seatId = seatSel?.value || initial.id;
          const name = nameSel?.value || initial.names[0];
          const r = S.installPuppet(st, name, seatId);
          if (!r.ok) { UI.toast(r.reason, 'warn'); return; }
          S.save(st);
          UI.closeModal();
          UI.refresh();
          UI.toast(`已奉${r.name}为帝。`, 'success');
        });
      },
    });
  };

  UI.openEdict = function (st) {
    if (!S.puppetActive(st)) { UI.toast('须先奉傀儡皇帝。', 'warn'); return; }
    const puppet = st.world.puppetEmperor;
    if (st.resources.silver < 40) { UI.toast('下诏需银 40 两。', 'warn'); return; }
    const nextDay = (puppet.lastEdictDay ?? -999) + 20;
    if ((puppet.edicts || 0) > 0 && S.dayIndex(st) < nextDay) {
      UI.toast(`圣旨须再等 ${nextDay - S.dayIndex(st)} 日。`, 'warn');
      return;
    }
    const realmLabel = S.puppetRealmLabel(st);
    const cities = [...new Set(st.knownCities)]
      .map((id) => S.getCity(st, id))
      .filter((c) => c && S.canIssueEdict(st, c.id).ok);
    const rows = cities.map((c) => {
      const chance = S.edictChance(st, c);
      return `<button class="join-card edict-choice" data-edict-city="${c.id}" aria-pressed="false">
        <span class="join-seal" style="--faction:${S.faction(st, c.faction)?.color || '#aaa'}">${S.faction(st, c.faction)?.seal || realmLabel}</span>
        <span class="join-copy"><b>${esc(c.name)} <small>${esc(c.level)} · ${esc(c.commanderyName || '')}</small></b><em>守军 ${U.fmtNum(c.garrison)} · 民心 ${Math.round(c.support)} · 奉诏可能 ${chance}%</em></span>
        <span class="join-tail">选择</span>
      </button>`;
    }).join('');
    UI.openModal({
      title: '一次下诏',
      kicker: `奉 ${esc(puppet.name)} · ${realmLabel} 正 朔`,
      seal: '诏',
      size: 'lg',
      body: `<p class="modal-lead">以${esc(puppet.name)}的名义下诏，可一次选择一城或多城，令${realmLabel}旧城开城归顺。每城耗银 40 两；无论成败，都会逼反不愿奉诏的守将。</p>
        <div class="join-list" data-edict-list>${rows || `<p class="muted">眼下没有可下诏的${realmLabel}城池。</p>`}</div>
        <p class="modal-footnote">每二十日可下一次；选中的城越多，耗银越多，逼反的守将也越多。</p>`,
      footer: `<div class="modal-actions"><span class="edict-total" data-edict-total>未选择城池</span><button class="btn btn-text" data-modal-close="1">收起诏书</button><button class="btn btn-primary" data-edict-submit="1" disabled>下诏</button></div>`,
      onMount: (layer) => {
        const chosen = new Set();
        const total = layer.querySelector('[data-edict-total]');
        const submit = layer.querySelector('[data-edict-submit]');
        const update = () => {
          const cost = chosen.size * 40;
          if (total) total.textContent = chosen.size ? `已选 ${chosen.size} 城 · 需银 ${cost} 两` : '未选择城池';
          if (submit) {
            submit.disabled = chosen.size === 0 || st.resources.silver < cost;
            submit.textContent = chosen.size ? `下诏 ${chosen.size} 城` : '下诏';
          }
        };
        layer.querySelectorAll('[data-edict-city]').forEach((b) => {
          b.addEventListener('click', () => {
            const id = b.dataset.edictCity;
            if (chosen.has(id)) { chosen.delete(id); b.classList.remove('is-selected'); b.setAttribute('aria-pressed', 'false'); b.querySelector('.join-tail').textContent = '选择'; }
            else { chosen.add(id); b.classList.add('is-selected'); b.setAttribute('aria-pressed', 'true'); b.querySelector('.join-tail').textContent = '已选'; }
            update();
          });
        });
        submit?.addEventListener('click', () => {
          const selected = [...chosen];
          const r = S.issueEdicts(st, selected);
          if (!r.ok) { UI.toast(r.reason, 'warn'); return; }
          S.save(st);
          UI.closeModal();
          UI.refresh();
          const won = r.results.filter((x) => x.success).length;
          const rebel = r.rebels.length ? `，${r.rebels.map((x) => x.name).join('、')}举兵讨逆` : '';
          UI.toast(`诏下 ${r.count} 城：${won} 城归顺${rebel}。`, won ? 'success' : 'warn', 5200);
        });
        update();
      },
    });
  };

  /* ------------------------------------------------------------------ */
  /* 朝堂弹层                                                           */
  /* ------------------------------------------------------------------ */
  UI.openCourt = function (st) {
    if (!st.court.liege) {
      const joinCheck = S.canJoinFaction(st);
      if (!joinCheck.ok) {
        UI.toast(joinCheck.reason, 'warn', 5200);
        return;
      }
      const lords = A.availableLords(st);
      const cards = lords.map((l) => `
        <button class="join-card ${l.available ? '' : 'locked'}" data-join-lord="${l.faction.id}" ${l.available ? '' : 'disabled'}>
          <span class="join-seal" style="--faction:${l.faction.color}">${l.faction.seal}</span>
          <span class="join-copy">
            <b>${esc(l.faction.name)} <small>${esc(l.faction.ruler)}</small></b>
            <p>${esc(l.faction.desc)}</p>
            <em>${l.available ? `${l.offer.title} · 部曲 ${l.offer.troops} 人 · 银 ${l.offer.silver} 两 · 粮 ${l.offer.grain} 石` : esc(l.reason)}</em>
          </span>
          <span class="join-tail">${l.available ? '投效 →' : '未可'}</span>
        </button>`).join('');
      UI.openModal({
        title: '择一主而事',
        kicker: '仕 途 · 投 效',
        seal: '主',
        size: 'lg',
        body: `<p class="modal-lead">没有主上，就没有官身，也没有参与军议的资格。投效之后，你会得到一支初始部曲与一个官职；主上会赏你，也会防你。</p>
          <div class="join-list">${cards || '<p class="muted">天下虽大，眼下却无人可投。</p>'}</div>
          <div class="court-warning"><b>记住</b><span>主上的猜疑会随着你的军功与兵权增长。猜疑满时，最先来的往往不是封赏，而是中使。</span></div>`,
        footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">再观风色</button></div>',
        onMount: (layer) => {
          layer.querySelectorAll('[data-join-lord]').forEach((b) => {
            b.addEventListener('click', () => {
              if (b.disabled) return;
              UI.closeModal();
              UI.confirmJoinLord(b.dataset.joinLord);
            });
          });
        },
      });
      return;
    }
    const faction = S.faction(st, st.player.faction);
    const cooldown = 20 - (S.dayIndex(st) - (st.court.lastAudienceDay || -999));
    const advice = A.adviceOptions(st);
    const adviceHTML = advice.map((a) => `
      <button class="advice-card ${a.enabled ? '' : 'locked'}" data-advice="${a.id}" ${a.enabled ? '' : 'disabled'}>
        <span class="advice-seal">${a.seal}</span>
        <span class="advice-copy"><b>${esc(a.title)}</b><p>${esc(a.desc)}</p><em>风险 ${esc(a.risk)} · ${esc(a.enabled ? '可进言' : a.reason)}</em></span>
      </button>`).join('');
    const next = S.nextRank(st);
    const suspicion = S.suspicionState(st);
    UI.openModal({
      title: faction?.court || '军府',
      kicker: '朝 堂 · 入 府',
      seal: faction?.seal || '朝',
      size: 'lg',
      body: `
        <div class="court-modal-head">
          <div><span>主上</span><h3>${esc(st.court.liegeName)}</h3><small>${esc(faction?.name || '')} · ${esc(st.player.title)}</small></div>
          <div class="court-bars">
            <span>恩宠 <b>${Math.round(st.court.favor)}</b></span><div class="gauge-track favor"><i style="width:${st.court.favor}%"></i></div>
            <span>猜疑 <b style="color:${suspicion.color}">${Math.round(st.court.suspicion)}</b></span><div class="gauge-track suspicion"><i style="width:${st.court.suspicion}%"></i></div>
          </div>
        </div>
        <div class="court-modal-note">${st.court.suspicion >= 65 ? '主上已经动疑。每一句进言，都可能被听成另一层意思。' : '帐中烛火很亮，主上的脸色却看不真切。'}</div>
        <div class="court-section-label"><span>进言</span><small>${cooldown > 0 ? `还需 ${cooldown} 日再入府` : '择一策陈说'}</small></div>
        <div class="advice-list">${adviceHTML}</div>
        <div class="court-section-label"><span>人情与官位</span><small>银钱能铺路，也会留下脚印</small></div>
        <div class="court-actions-grid">
          <div class="court-action-card">
            <b>行贿求官</b><p>向主上身边的人递银子。恩宠会涨，猜疑也可能跟着涨。</p>
            <div class="inline-buttons">
              ${[30, 60, 120].map((n) => `<button class="btn btn-ghost btn-sm" data-bribe="${n}" ${st.resources.silver < n ? 'disabled' : ''}>${n} 两</button>`).join('')}
            </div>
          </div>
          <div class="court-action-card">
            <b>以功求进</b><p>${next && next.name !== S.rankData(st).name ? `下一阶 ${next.title}，需 ${next.merit} 军功。` : '你已至当前官阶之顶。'}</p>
            <button class="btn btn-ghost btn-sm" data-ask-promote="1" ${!next || next.name === S.rankData(st).name ? 'disabled' : ''}>请主上擢升</button>
          </div>
          <div class="court-action-card danger-card">
            <b>据城自立</b><p>${S.canIndependence(st).ok ? '你已经有了自立的资本。踏出这一步，旧主就会变成敌人。' : `尚不可行：${S.canIndependence(st).reasons.join('；')}`}</p>
            <button class="btn btn-danger btn-sm" data-court-independent="1" ${S.canIndependence(st).ok ? '' : 'disabled'}>自立</button>
          </div>
          <div class="court-action-card">
            <b>辞官去职</b><p>交还印绶，离开主上。你会失去官身与俸禄，但不再受猜疑所困。</p>
            <button class="btn btn-text btn-sm" data-court-leave="1">辞官</button>
          </div>
        </div>`,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">退出军府</button></div>',
      onMount: (layer) => {
        layer.querySelectorAll('[data-advice]').forEach((b) => {
          b.addEventListener('click', () => {
            if (b.disabled) return;
            const id = b.dataset.advice;
            UI.closeModal();
            A.doAdvice(st, id);
          });
        });
        layer.querySelectorAll('[data-bribe]').forEach((b) => {
          b.addEventListener('click', () => {
            const n = Number(b.dataset.bribe);
            UI.closeModal();
            A.doBribe(st, n);
          });
        });
        layer.querySelector('[data-ask-promote]')?.addEventListener('click', () => {
          UI.closeModal();
          A.doPromote(st);
        });
        layer.querySelector('[data-court-independent]')?.addEventListener('click', () => {
          if (!S.canIndependence(st).ok) return;
          UI.closeModal();
          UI.confirmIndependence(st);
        });
        layer.querySelector('[data-court-leave]')?.addEventListener('click', () => {
          UI.closeModal();
          UI.confirmLeaveLord(st);
        });
      },
    });
  };

  UI.confirmJoinLord = async function (factionId) {
    const st = BW.state;
    const f = S.faction(st, factionId);
    if (!f) return;
    const joinCheck = S.canJoinFaction(st);
    if (!joinCheck.ok) {
      UI.toast(joinCheck.reason, 'warn', 5200);
      return;
    }
    const ok = await UI.confirm({
      title: `投效${f.name}`,
      text: `你将带着现有部曲投效${f.name}，受${f.liege}节制，授${f.join.title}。从此有了官身，也有了主上。若日后辞官，可重新择主。`,
      confirmText: '投效',
      cancelText: '再想想',
      danger: false,
      seal: f.seal,
    });
    if (!ok) return;
    UI.closeModal();
    await A.joinLord(st, factionId);
  };

  UI.confirmIndependence = async function (st) {
    const check = S.canIndependence(st);
    if (!check.ok) {
      UI.toast(check.reasons.join('；'), 'warn');
      return;
    }
    const ok = await UI.confirm({
      title: '据城自立',
      text: '从这一刻起，你不再是任何人的臣属。旧主会视你为叛将，天下也会第一次把你当作一路势力。你的旗将出现在舆图上。',
      confirmText: '竖旗',
      cancelText: '再等等',
      danger: true,
      seal: '立',
    });
    if (!ok) return;
    UI.closeModal();
    await A.doIndependence(st);
  };

  UI.confirmLeaveLord = async function (st) {
    if (!st.court.liege) return;
    const ok = await UI.confirm({
      title: '辞官去职',
      text: `确定离开${st.court.liegeName}吗？你会失去官身、俸禄与借主上之势取得的城池，但也不再受猜疑威胁。`,
      confirmText: '辞官',
      cancelText: '留下',
      danger: true,
      seal: '去',
    });
    if (!ok) return;
    UI.closeModal();
    S.leaveFaction(st);
    S.addChronicle(st, '辞官去职。', 'court');
    S.save(st);
    UI.refresh();
    UI.toast('你解下印绶，走出军府。', 'info');
  };

  /* ------------------------------------------------------------------ */
  /* 治城                                                               */
  /* ------------------------------------------------------------------ */
  UI.openCityManage = function (st, cityId) {
    const city = S.getCity(st, cityId);
    if (!city) return;
    UI.selectCity(cityId);
    if (!A.isGoverned(st, city)) {
      UI.toast('此城不在你治下，只能查看。', 'info');
    } else if (st.locationId !== cityId) {
      UI.toast('须在此城才能施政。', 'info');
    }
    const tab = byId('tab-city-btn');
    if (tab) tab.scrollIntoView({ behavior: 'smooth', inline: 'center' });
  };

  UI.selectCity = function (cityId) {
    const st = BW.state;
    if (!st || !S.getCity(st, cityId)) return;
    UI.selectedCityId = cityId;
    UI.activeTab = 'city';
    if (BW.Map) BW.Map.setSelected(cityId);
    UI.renderTabs();
    UI.renderSide();
  };

  /* ------------------------------------------------------------------ */
  /* 人物志                                                             */
  /* ------------------------------------------------------------------ */
  UI.showCharacter = function () {
    const st = BW.state;
    if (!st) return;
    const rank = S.rankData(st);
    const faction = S.faction(st, st.player.faction);
    const origin = BW.ORIGINS[st.player.originId] || BW.ORIGINS.soldier;
    const town = BW.TOWNS[st.player.townId] || BW.TOWNS.huaishuo;
    const chronicle = st.chronicle.slice(0, 8).map((c) => `<li><span>${esc(c.stamp)}</span>${esc(c.text)}</li>`).join('');
    const attrs = [['武略', st.player.martial], ['机谋', st.player.cunning], ['商贾', st.player.commerce], ['治政', st.player.governance], ['魅力', st.player.charisma]];
    UI.openModal({
      title: st.player.name,
      kicker: '人 物 志',
      seal: faction?.seal || '我',
      size: 'lg',
      className: 'character-modal-layer',
      body: `
        <div class="profile-head">
          <div class="profile-art">${UI.heroArt(faction?.color || '#b84c38', '#d7b875')}</div>
          <div class="profile-copy">
            <span class="eyebrow">${esc(town.name)} · ${esc(origin.name)}</span>
            <h3>${esc(st.player.name)}</h3>
            <p class="profile-title">${esc(st.player.title)} · ${esc(faction?.name || '无主')}</p>
            <p class="profile-bio">${esc(origin.desc)}</p>
            <div class="profile-tags"><span>${esc(st.player.trait)}</span><span>${esc(bwAge(st.player.age))}</span><span>${esc(origin.tagline)}</span></div>
            <div class="profile-attr-grid">${attrs.map(([n, v]) => `<div><span>${n}</span><b>${v}</b></div>`).join('')}</div>
          </div>
        </div>
        <div class="profile-stats">
          <div><span>体质</span><b>${Math.round(st.player.health)} / ${st.player.healthMax}</b></div>
          <div><span>声望</span><b>${Math.round(st.player.fame)}</b></div>
          <div><span>贪墨</span><b>${Math.round(st.player.corruption)}</b></div>
          <div><span>官职</span><b>${esc(rank.title)}</b></div>
          <div><span>部曲</span><b>${U.fmtInt(S.totalTroops(st))}</b></div>
          <div><span>胜 / 败</span><b>${st.player.victories} / ${st.army.defeats}</b></div>
          <div><span>克城</span><b>${st.stats.citiesCaptured}</b></div>
          <div><span>俘获</span><b>${st.player.captivesTaken}</b></div>
        </div>
        <div class="profile-section">
          <div class="profile-section-title"><span>来处</span></div>
          <p class="profile-note">${esc(town.desc)}</p>
          <p class="profile-quote">「${esc(st.player.traitDesc)}」</p>
        </div>
        <div class="profile-section">
          <div class="profile-section-title"><span>纪事</span><small>只记大事</small></div>
          <ul class="chronicle-list">${chronicle || '<li>尚无大事可记。</li>'}</ul>
        </div>`,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">收起</button></div>',
    });
  };

  function bwAge(n) { return `${n} 岁`; }

  /* ------------------------------------------------------------------ */
  /* 设置                                                               */
  /* ------------------------------------------------------------------ */
  UI.showSettings = function () {
    const s = UI.settings;
    UI.openModal({
      title: '卷册与天机',
      kicker: '设 置',
      seal: '设',
      size: 'md',
      body: `
        <div class="settings-group">
          <div class="settings-label">天机叙事</div>
          <div class="settings-segment" data-setting-mode>
            <button data-mode="local" class="${s.aiMode !== 'remote' ? 'active' : ''}">本地演算</button>
            <button data-mode="remote" class="${s.aiMode === 'remote' ? 'active' : ''}">大模型现写</button>
          </div>
          <p class="settings-note">本地演算完全离线，由局势、人物与因果生成事件。大模型模式需要一个可用的叙事接口（本桌面版默认不附带云端密钥）。</p>
          <label class="settings-field"><span>叙事接口</span><input id="setting-endpoint" type="text" value="${esc(s.endpoint || '/api/director')}" spellcheck="false"></label>
          <div class="settings-inline">
            <button class="btn btn-ghost btn-sm" data-test-ai="1">测试连接</button>
            <span class="settings-status" id="settings-status">${s.aiMode === 'remote' ? '尚未测试' : '本地引擎运行中'}</span>
          </div>
        </div>
        <div class="settings-group">
          <div class="settings-label">阅读与战阵</div>
          <label class="settings-check"><input id="setting-auto-battle" type="checkbox" ${s.autoBattle !== false ? 'checked' : ''}><span>战斗由电脑自动结算</span></label>
          <p class="settings-note">默认自动计算双方战力、伤亡与胜负；关闭后会进入手动战阵。围城中仍可亲自选择强攻、断粮或劝降。</p>
          <label class="settings-check"><input id="setting-motion" type="checkbox" ${s.reduceMotion ? 'checked' : ''}><span>减少动画（省电，也更安静）</span></label>
          <label class="settings-field"><span>正文字号</span>
            <select id="setting-font"><option value="normal" ${s.fontSize !== 'large' ? 'selected' : ''}>标准</option><option value="large" ${s.fontSize === 'large' ? 'selected' : ''}>偏大</option></select>
          </label>
        </div>
        <div class="settings-group">
          <div class="settings-label">这一卷</div>
          <div class="settings-inline wrap">
            <button class="btn btn-ghost btn-sm" data-setting-save="1">立即存档</button>
            <button class="btn btn-ghost btn-sm" data-setting-title="1">回到标题</button>
            <button class="btn btn-danger btn-sm" data-setting-restart="1">重开一局</button>
          </div>
          <p class="settings-note">存档保存在本机，不上传。重开一局会删除当前存档。</p>
        </div>
        <div class="settings-signature">北魏枭雄 · 六镇风起 · 沙盒原型 v0.53</div>`,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">取消</button><button class="btn btn-primary" data-setting-apply="1">保存设置</button></div>',
      onMount: (layer) => {
        let mode = s.aiMode;
        layer.querySelectorAll('[data-setting-mode] button').forEach((b) => {
          b.addEventListener('click', () => {
            mode = b.dataset.mode;
            layer.querySelectorAll('[data-setting-mode] button').forEach((x) => x.classList.toggle('active', x === b));
            const status = layer.querySelector('#settings-status');
            if (status) status.textContent = mode === 'remote' ? '尚未测试' : '本地引擎运行中';
          });
        });
        layer.querySelector('[data-test-ai]')?.addEventListener('click', async () => {
          const status = layer.querySelector('#settings-status');
          const endpoint = layer.querySelector('#setting-endpoint')?.value.trim() || '/api/director';
          if (mode !== 'remote') {
            if (status) status.textContent = '本地引擎正常。';
            return;
          }
          if (status) status.textContent = '正在联络天机…';
          try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 8000);
            const res = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ping: true }),
              signal: controller.signal,
            });
            clearTimeout(timer);
            if (status) status.textContent = res.ok ? '接口已回应。可以现写此后的情节。' : `接口返回 ${res.status}。请检查本机叙事服务。`;
          } catch (e) {
            if (status) status.textContent = '联络失败。可继续使用本地演算。';
          }
        });
        layer.querySelector('[data-setting-apply]')?.addEventListener('click', () => {
          UI.settings.aiMode = mode;
          UI.settings.endpoint = layer.querySelector('#setting-endpoint')?.value.trim() || '/api/director';
          UI.settings.autoBattle = layer.querySelector('#setting-auto-battle')?.checked !== false;
          UI.settings.reduceMotion = !!layer.querySelector('#setting-motion')?.checked;
          UI.settings.fontSize = layer.querySelector('#setting-font')?.value || 'normal';
          UI.saveSettings();
          document.documentElement.style.fontSize = UI.settings.fontSize === 'large' ? '17px' : '16px';
          document.body.classList.toggle('reduce-motion', UI.settings.reduceMotion);
          UI.closeModal();
          UI.toast('设置已记下。', 'success');
        });
        layer.querySelector('[data-setting-save]')?.addEventListener('click', () => {
          if (BW.state && S.save(BW.state)) UI.toast('已记下这一段风尘。', 'success');
          UI.updateSaveNote();
        });
        layer.querySelector('[data-setting-title]')?.addEventListener('click', async () => {
          if (BW.state) S.save(BW.state);
          UI.closeModal();
          UI.showTitle();
        });
        layer.querySelector('[data-setting-restart]')?.addEventListener('click', async () => {
          const ok = await UI.confirm({
            title: '重开一局',
            text: '当前存档会被覆盖。你确定要从第一日重新开始吗？',
            confirmText: '重开',
            danger: true,
            seal: '重',
          });
          if (!ok) return;
          S.deleteSave();
          UI.closeModal();
          BW.state = null;
          UI.showCreate();
        });
      },
    });
  };

  /* ------------------------------------------------------------------ */
  /* 玩法说明与史鉴                                                     */
  /* ------------------------------------------------------------------ */
  UI.showHelp = function () {
    UI.openModal({
      title: '如何在这乱世里活下去',
      kicker: '玩 法',
      seal: '法',
      size: 'lg',
      className: 'help-modal-layer',
      body: `
        <div class="help-lead">
          <p>这不是一部按章节推进的固定剧本。你走到哪里，天机就根据人物、势力、粮草、恩怨与选择，推出下一幕。没有“正确路线”，只有一条由你走出来的路。</p>
        </div>
        <div class="help-grid">
          <section><span class="help-num">一</span><h4>从一个人开始</h4><p>你起初只是六镇戍卒或江左士人。先募兵、巡边或跑一趟商路，攒出第一支部曲和第一笔银粮。没有部曲，就没有攻城与自立的资格。募兵人数可以直接输入任意数字，受官身统兵上限限制；耗银耗粮按实际成军人数结算。</p></section>
          <section><span class="help-num">十四</span><h4>存档与档案</h4><p>顶栏“存”写入主存档，顶栏“档”打开读取档案，可读取主存档、上一份自动备份和三个手动档案槽。手动槽可以随时保存/读取/删除；还可把当前进度导出为文本档案，或导入旧档案文件继续。读取档案会覆盖当前进度，请先确认。</p></section>
          <section><span class="help-num">二</span><h4>粮、钱、忠心</h4><p>每月自动发军饷、吃军粮。缺饷会掉忠心与士气；忠心低到一定程度，部曲会在夜里逃散或哗变。所在城池可入粮市：按当月市价买粮或卖粮，买卖会改变城中仓廪与守军可支天数。行商时可自定随行人数：人多降风险，但每人要付工钱。每个地区的匪寨有固定股数，剿尽后不会无限再生；剿匪需要部曲与时间。整编俘虏会得到一队低忠心的兵，打散则更稳但少人。</p></section>
          <section><span class="help-num">三</span><h4>投主与猜疑</h4><p>投效一方可得官职与初始部曲，参与朝堂。在任时不能再投他人；辞官去职后可重新择主，但自立之后便不再以臣属身份投人。军功、兵权与自立倾向都会让主上猜疑。上策不一定是继续立功，行贿、表忠、献城、或者先下手为强，都能活命。独立势力没有主上可请援，可在朝堂或天下页遣使求援：礼银七十两、粮四十石，可借兵、借粮或请对方牵制敌军；关系、声望与共同敌人决定成算，每六十日一次。出征前记得在将府任命主将：你战死后，主将会接掌旗号、部曲与势力继续游戏；没有主将才会真正终局。</p></section>
          <section><span class="help-num">四</span><h4>战阵是数值对抗</h4><p>所有按钮悬停或用键盘聚焦时都会显示用途说明；禁用按钮会额外说明为什么当前不可用。本势力城池归附或陷落时，右上角会弹出警讯，点击可定位该城。你所在的城市失守时会自动突围，退往最近的本势力边境城；若无友城，则退往非敌对边境。顶栏“撰”可以自己写剧情：史实模式通过历史逻辑审核后写入偶然事件池并结算参数，穿越者模式只做内容安全检查，写完不写入本局。撰史面板内可直接填写叙事接口和 API Key，并测试接入；未接入时可用本地天机草稿。攻城须有两倍于守军的兵力才能合围，否则只能断粮道；守军可恢复粮道。南朝出身不参与平叛六镇军务。战前看兵种克制、天气、地形、士气、忠心、训练与披甲率。战斗默认由电脑自动结算，设置中可关闭转入手动战阵；手动战法有突击、齐射、固守、诈败、鼓阵、死战和招降。披甲率对攻防的增益已放大，高披甲部曲在野战与强攻中更占优势。其他势力战力、城防与野战属性均高于旧版，敌军主动进攻也更频繁；剿匪有实际战损，不能再指望零伤亡清寨。攻城中普通守将不会轻易开城，只有守将被上面猜忌或城中粮尽时，劝降才有高成算；收买与内应可以制造猜忌。独立势力被围时，可按府库钱粮募兵；可募兵数大于围城敌军时，敌军会自行退去。骑兵克弓，弓克步，步克骑；雨天弓骑皆弱，山地弓步得利。出征弹层可自定带兵人数，并可勾选一支或多支别部与主力合编；只有出征部队参加围城与野战，余部留守。将府可任领兵大将，统率与特性会增益所部；也可从主帅分出兵部，单独调往其他城池。每支部曲可在详情中花银打造甲胄，披甲率越高，攻防乘数越强。军府可一次为全军补甲 +5%，费用按受甲人数计算；兵越多耗银越多。主力与别部可在不同城池驻军、各设主帅；出击时选择具体军队，可以进攻与本势力边境相邻的地方城市。攻城保留围城步骤，器械装备度越高，强攻越容易。向尚未交战的势力宣战，须先得本势力认可：有主上时需恩宠至少 10、军功至少 6，并耗恩宠 4、增猜疑 1；无主自立则自行决断。宣战后，敌方会逐月主动进攻你的边境城池：你在城中会转入守城战，不在城中则可能失守。</p></section>
          <section><span class="help-num">五</span><h4>各军、边境与攻城</h4><p>主力与别部可以在不同城池驻军；每支别部都能单独任命将领，未设正式将领时由代领统带，主力主帅不会被调走。每座城都有所属小军阀与镇守将领；自立后可在城邑页任命麾下将领为城守。势力治所被攻破且主帅未突围时，麾下以州为单位独立，最多保留三个州级军府，其余州部并入最近军府。可以进攻与本势力边境相邻的地方城市，不必是军队当前驻地旁边；全图已可见，出击面板会直接列出南梁的汉中、合肥、钟离、随郡、江陵、广陵与成都等边境目标。也可以先行军到本势力邻接的他势力城池，抵达后就地攻城。行商与行军可以抵达本势力控制城池或与其一驿相邻的他势力城池，但路线不能借道深入未接壤的远方。抵达敌城后可就地攻城。攻城保留围城步骤，可围困、断粮、强攻、水攻或劝降；攻城器械装备度越高，强攻时守军城防优势越低，劝降也更容易。</p></section>
          <section><span class="help-num">六</span><h4>劝降与许诺</h4><p>劝降看兵力对比、守军士气、存粮、势力大小、你的声望、许诺的赏赐与诈术。许了重赏却不兑现，天下人会记住；诈降一旦被识破，守军反而同仇敌忾。</p></section>
          <section><span class="help-num">七</span><h4>水攻与天时</h4><p>只有临水、低洼、正值汛期或暴雨的城池才能水攻。先筑堰蓄水，再决堤灌城；城墙、仓廪、士气与人口都会受损。水攻不分军民，也会让你失去民心。</p></section>
          <section><span class="help-num">八</span><h4>全图舆图</h4><p>开局即可看到天下所有城池。城池按州、郡、县、镇、关、牙帐分级；颜色是势力，金线是你的粮道，红叉是交战。舆图按朔漠、河套、代北、幽燕、河北、河南、并州、关中、陇右、河西、荆襄、巴蜀、江东、淮南铺开不同地色，山脉有暖色山脊与北方雪线，河流呈青蓝渐变。点击城池可看人口、世家、青壮、粮产、存粮与驿路。看得见不等于走得到：行军仍受本势力控制范围限制。</p></section>
          <section><span class="help-num">九</span><h4>天机如何写下一幕</h4><p>本地天机会查看你最近做了什么、与谁结仇、粮仓还剩多少、主上是否起疑，再从数十种情势中择一展开。会记下你的选择，并在日后让它们回来找你。边镇巡夜、护粮、市集纠纷、逃卒等任务从第一天起就可能刷新；据城后才会加入城务、平叛与自立等阶段事件。洛阳或建康被非原主攻陷后，各地会抱团成立盟军，首要目标是逐出占据旧都的势力。</p></section>
          <section><span class="help-num">十</span><h4>平叛军务</h4><p>六镇举义后，仍在魏廷或建康朝廷麾下的玩家都可以请缨平叛：魏廷可直接进剿，建康若尚未与六镇交战，会在请缨后下诏宣战。投效六镇义军后，平叛与魏廷监军、中使问罪等剧情立即关闭；改换门庭或辞官时，残留的平叛诏书会作废。请缨可得平叛别部、开拔银粮与平叛都督的官身；收复贼城会推进进度，限期五百四十日。</p></section>
          <section><span class="help-num">十一</span><h4>史线自动推进</h4><p>在标题页选择“循史入局”，或点右上角“史”按钮，可让时间自动往前走。时间、历史大事与每月军饷军粮会自动结算；遇到剧情、战事、守城和抉择时会停下等你。自动模式下仍可随时暂停。六镇、关陇、河北、尔朱荣等历史大事会按真实年月自动发生；若你投效尔朱荣，还会被召入河阴、洛阳与六镇处置三场军议，你的回答会改变此后时间线。江南士族或建康起家的角色走另一条江左史线：淮上北伐、陈庆之白袍入洛、侯景来降与台城风雨；北方六镇只作背景，不会把六镇抉择塞给南人。北方角色还会经历东西魏分裂、沙苑、邙山、玉壁、北齐代魏、北周代魏与北周灭齐，地图上会出现东魏、西魏、北齐、北周四家真实势力。</p></section>
          <section><span class="help-num">十二</span><h4>世家、匪患与王业</h4><p>每座城的世家不是铁板一块：各族亲疏不同，汇成粮税系数，直接影响每月粮税与粮产增长。每座自领城池还有独立月税，人口、民心与城池等级越高税入越多；每清一股匪患都会让本地区商路更通、月税更高，清尽后另有加成。礼聘会逐族缓和，括户则得罪高门。地区匪患有固定股数，剿尽不再再生；辖区匪患清完后，不再刷新柔然游骑、粮道伏击、雪夜袭屯等小规模交战任务，但民政与剧情事件仍会继续。每城屯田最多五次，城邑页会显示已用次数。投效六镇义军后魏廷平叛与监军、中使等朝堂剧情立即关闭，改换门庭或辞官时平叛诏书一并作废。据城自立后所有自立选项关闭，收入城市不再有数量上限；据五城可称王，再据平城或州、都级城池可称帝，并可自定国号。占据洛阳后可奉魏帝、占据建康后可奉梁帝，同奉正朔的旧臣暂不与你为敌；可一次选择多城下圣旨，也会逼反一部分守将。治下城市越多，每月州郡常入银越多。全国新增七十座属县：占领郡/州/都治所后，同郡属县必降，邻郡城池会按民心与声望选择降你或改投邻郡；军镇、关隘与牙帐是独立军事节点，不计入郡县属城。屯田受田亩上限、修城受城防上限约束。尔朱荣是霸主级势力，晋阳陷落后，尔朱旧部分裂为尔朱派、武川派与怀朔派。</p></section>
          <section><span class="help-num">十三</span><h4>没有终点</h4><p>你可以辅佐一位雄主，也可以据城自立、问鼎中原。这里没有必须触发的结局。活到哪一步，哪一步就是你的史书。</p></section>
        </div>
        <div class="help-shortcuts">
          <span><b>Ctrl / ⌘ + S</b> 存档</span>
          <span><b>Shift + ?</b> 玩法</span>
          <span><b>Esc</b> 关闭弹层</span>
          <span><b>拖动 / 滚轮</b> 舆图</span>
          <span><b>右上“史”</b> 自动时间</span>
        </div>`,
      footer: `<div class="modal-actions"><button class="btn btn-text" data-help-codex="1">翻看史鉴</button><button class="btn btn-primary" data-modal-close="1">知道了</button></div>`,
      onMount: (layer) => {
        layer.querySelector('[data-help-codex]')?.addEventListener('click', () => {
          UI.closeModal();
          UI.showCodex();
        });
      },
    });
  };

  UI.showCodex = function () {
    const notes = BW.HISTORY_NOTES.map((n, i) => `
      <article class="codex-note">
        <div class="codex-index">卷${['一', '二', '三', '四', '五', '六', '七'][i] || i + 1}</div>
        <div><h4>${esc(n.title)}</h4><p>${esc(n.body)}</p><span class="codex-source">${esc(n.source)}</span></div>
      </article>`).join('');
    UI.openModal({
      title: '史鉴',
      kicker: '正 光 五 年',
      seal: '史',
      size: 'lg',
      className: 'codex-modal-layer',
      body: `
        <p class="codex-lead">六镇不是六座孤城。它们是北魏北边的军镇、马场与流放地；长江以南，萧梁的台城与江左士族又是一套不同的天下。以下是与本作系统相关的几处史势。</p>
        <div class="codex-notes">${notes}</div>
        <div class="codex-footnote">城池户口、储粮、驻军为“史势 + 游戏性”的估算，并非精确统计。游戏不替代史书。</div>`,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-help-game="1">回到玩法</button><button class="btn btn-primary" data-modal-close="1">合卷</button></div>',
      onMount: (layer) => {
        layer.querySelector('[data-help-game]')?.addEventListener('click', () => {
          UI.closeModal();
          UI.showHelp();
        });
      },
    });
  };

  /* ------------------------------------------------------------------ */
  /* 终局                                                               */
  /* ------------------------------------------------------------------ */
  UI.showGameOver = function () {
    const st = BW.state;
    if (!st) return;
    const deeds = st.chronicle.slice(0, 9).map((c) => `<li><span>${esc(c.stamp)}</span>${esc(c.text)}</li>`).join('');
    const faction = S.faction(st, st.player.faction);
    UI.openModal({
      title: '此卷终',
      kicker: '你倒在了自己的时代里',
      seal: '终',
      size: 'md',
      closable: false,
      className: 'gameover-layer',
      body: `
        <div class="gameover-mark">终</div>
        <p class="gameover-lead">${esc(st.player.name)}，${esc(st.player.title)}，卒于${esc(S.dateText(st, true))}。</p>
        <p class="gameover-copy">你从${esc(st.player.townName)}的城头走出来，见过${esc(faction?.name || '边地')}的旗，也见过自己的旗。乱世没有给人太多选择，你走到的这一步，便是你的史书。</p>
        <div class="gameover-stats">
          <div><span>志向</span><b>${esc(S.currentAmbition(st).name)}</b></div>
          <div><span>声望</span><b>${Math.round(st.player.fame)}</b></div>
          <div><span>克城</span><b>${st.stats.citiesCaptured}</b></div>
          <div><span>胜仗</span><b>${st.player.victories}</b></div>
          <div><span>治下</span><b>${S.territories(st).length} 城</b></div>
          <div><span>共历</span><b>${st.stats.monthsPlayed} 月</b></div>
        </div>
        <ul class="chronicle-list gameover-chronicle">${deeds || '<li>你没有留下多少故事。</li>'}</ul>`,
      footer: `<div class="modal-actions"><button class="btn btn-text" data-gameover-title="1">回到标题</button><button class="btn btn-primary" data-gameover-restart="1">再开一卷</button></div>`,
      onMount: (layer) => {
        layer.querySelector('[data-gameover-restart]')?.addEventListener('click', () => {
          S.deleteSave();
          UI.closeModal();
          UI._gameOverShown = false;
          BW.state = null;
          UI.showCreate();
        });
        layer.querySelector('[data-gameover-title]')?.addEventListener('click', () => {
          S.deleteSave();
          UI.closeModal();
          UI._gameOverShown = false;
          BW.state = null;
          UI.showTitle();
        });
      },
    });
  };

  /* ------------------------------------------------------------------ */
  /* 对外别名与调试                                                     */
  /* ------------------------------------------------------------------ */
  UI.onBattleClosed = function (result) {
    UI.handleBattleClosed(result);
  };
  UI.onSiegeClosed = function (opts) {
    UI.handleSiegeClosed(opts);
  };

  BW.debug = {
    start(opts = {}) {
      const st = S.newGame({
        name: opts.name || '李敢',
        townId: opts.townId || 'huaishuo',
        originId: opts.originId || 'soldier',
      });
      BW.state = st;
      if (opts.units) {
        S.addUnit(st, { type: '骑', size: 80, cityId: st.locationId });
        S.addUnit(st, { type: '步', size: 60, cityId: st.locationId });
      }
      if (opts.troops) {
        S.addUnit(st, { type: opts.unitType || '骑', size: opts.troops, cityId: st.locationId });
      }
      if (opts.join) S.joinFaction(st, opts.join);
      if (opts.date) Object.assign(st.date, opts.date);
      if (opts.revealAll) st.knownCities = BW.CITIES.map((c) => c.id);
      if (opts.skipIntro) st.story.introDone = true;
      UI.showGameScreen(st);
      UI.refresh();
      return st;
    },
    battle(spec = {}) {
      if (!BW.state) return;
      return BW.Battle.openField(BW.state, {
        name: spec.name || '测试之战',
        enemyFaction: spec.enemyFaction || 'liuzhen',
        enemyLeader: spec.enemyLeader || '破六韩拔陵',
        enemySize: spec.enemySize || 90,
        enemyType: spec.enemyType || '骑',
        enemyCount: spec.enemyCount || 1,
        terrain: spec.terrain || '草原',
        ...spec,
      });
    },
    siege(cityId = 'woye') {
      if (!BW.state) return;
      return BW.Battle.openSiege(BW.state, cityId);
    },
    defense(cityId) {
      if (!BW.state) return;
      const id = cityId || BW.state.locationId;
      const city = S.getCity(BW.state, id);
      if (city) { city.governor = 'player'; }
      return BW.Battle.openDefense(BW.state, id, { attackerFaction: 'liuzhen', enemySize: 1200 });
    },
    event() {
      if (!BW.state) return;
      return D.maybe(BW.state, { force: true, reason: 'debug' }).then((ev) => ev && UI.openEvent(ev));
    },
    major(key = 'six_garrisons') {
      const st = BW.state;
      if (!st) return;
      st.world.pendingMajor = key;
      return D.next(st, { force: true }).then((ev) => (ev ? UI.openEvent(ev) : null));
    },
  };
})();
