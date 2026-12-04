const DEFAULT_THEME = {
  appearanceMode: 'dark',
  themeId: 'month-11',
  partialAccent: true,
  customColors: {
    enabled: false,
    bgRoot: '#0d1117',
    bgSidebar: '#131922',
    bgCard: '#161d27',
    accent: '#6366f1'
  },
  decor: {
    enabled: true,
    position: 'top-right',
    customImageDataUrl: '',
    size: 52,
    snowflakes: true,
    particleMode: 'snow',
    particleDensity: 'low',
    topGarland: true,
    searchPerch: true,
    btnCorner: true
  }
};

let state = null;
let currentView = 'commander';
let activeGroupId = 'all';
let activeAccount = null;
let editingCloudAccount = null;
let editingCloudProfileId = null;
let contextTarget = null;
let cookieTargetPartition = '';
let cookieTargetWebview = null;
let lastForwardedLeaderMsg = '';
let toastTimer = null;

// 快捷搜索与状态筛选
let searchQuery = '';
let quickFilter = 'all'; // 'all' | 'pinned' | 'unread' | 'awake' | 'need-login'

// 拖拽状态
let draggingGroupId = null;
let draggingAccountId = null;

// 审批 & 跟进日志 + 连续回复计数器
const approverLogs = [];
const autoFollowUpCounter = new Map();
const processedFollowUpKeys = new Set();
const consecutiveBlacklistBlocks = new Map();
const apScopeSelectedGroups = new Set();
const apScopeSelectedAccounts = new Set();
const fuScopeSelectedGroups = new Set();
const fuScopeSelectedAccounts = new Set();

// 总指挥调度状态
let cmdScope = 'all';
let cmdSelectedIds = new Set();
let expandedGroups = new Set(['ops-a']);
let lastFailedTargets = [];
let lastFailedText = '';
let hoverShowTimer = null;
let hoverHideTimer = null;
const chatgptWebviewMap = new Map();
let activeChatGptAccount = null;
const flowWebviewMap = new Map();
let activeFlowAccount = null;
const flowBusyAccounts = new Set();
const flowPoolBusyIds = new Set();
let activeFlowRunnerKey = null;
let activeFlowPartition = '';
let activeFlowLabel = '';
let poolImportTarget = 'chatgpt'; // 'chatgpt' | 'flow'
const bridgeLogs = [];
const processedBridgeKeys = new Set();
const bridgeBusyAccounts = new Set();
const bridgeQueues = new Map(); // accountId -> Array<{promptText, filename}>
const poolBusyIds = new Set();
const runnerImageCounts = new Map(); // runnerKey -> number of generated images since last fresh chat
let activeChatGptRunnerKey = null;
let activeChatGptPartition = '';
let activeChatGptLabel = '';

// 按需唤醒 Webview 池
const webviewMap = new Map();

/* ================= 12 个月份主题与小巧右上角挂件 ================= */
const MONTH_THEMES = [
  {
    id: 'month-1', month: '1月 · 初雪', desc: '冰晶蓝 · 银雪',
    bgRootDark: '#0e131a', bgSidebarDark: '#141c26', bgCardDark: '#17202c', bgCardHoverDark: '#1e2938', bgInputDark: '#0b0f15',
    bgRootLight: '#f3f6fa', bgSidebarLight: '#ffffff', bgCardLight: '#ffffff', bgCardHoverLight: '#f8fafc', bgInputLight: '#f1f5f9',
    accent: '#38bdf8', accent2: '#818cf8',
    svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M32 8V56M8 32H56M15 15L49 49M49 15L15 49" stroke="#7dd3fc" stroke-width="2.6" stroke-linecap="round"/><circle cx="32" cy="32" r="5" fill="#e0f2fe"/></svg>`
  },
  {
    id: 'month-2', month: '2月 · 新春', desc: '暖红 · 灯笼',
    bgRootDark: '#150e12', bgSidebarDark: '#1e141a', bgCardDark: '#22171e', bgCardHoverDark: '#2b1d26', bgInputDark: '#100a0d',
    bgRootLight: '#faf5f5', bgSidebarLight: '#ffffff', bgCardLight: '#ffffff', bgCardHoverLight: '#fff7f7', bgInputLight: '#f9f1f1',
    accent: '#f43f5e', accent2: '#fb923c',
    svg: `<svg viewBox="0 0 64 64" fill="none"><rect x="18" y="16" width="28" height="34" rx="13" fill="#e11d48" stroke="#fda4af" stroke-width="2"/><path d="M26 11H38M27 50V58M32 50V60M37 50V58" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round"/></svg>`
  },
  {
    id: 'month-3', month: '3月 · 樱花', desc: '暮樱粉 · 花瓣',
    bgRootDark: '#140f18', bgSidebarDark: '#1c1522', bgCardDark: '#201827', bgCardHoverDark: '#291f32', bgInputDark: '#0f0b12',
    bgRootLight: '#faf5f9', bgSidebarLight: '#ffffff', bgCardLight: '#ffffff', bgCardHoverLight: '#fdf7fc', bgInputLight: '#f7f0f6',
    accent: '#f472b6', accent2: '#c084fc',
    svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M32 14C37 22 37 29 32 32C27 29 27 22 32 14ZM50 32C42 37 35 37 32 32C35 27 42 27 50 32ZM32 50C27 42 27 35 32 32C37 35 37 42 32 50ZM14 32C22 27 29 27 32 32C29 37 22 37 14 32Z" fill="#f9a8d4"/><circle cx="32" cy="32" r="4" fill="#fef08a"/></svg>`
  },
  {
    id: 'month-4', month: '4月 · 谷雨', desc: '森绿 · 嫩芽',
    bgRootDark: '#0c1512', bgSidebarDark: '#111e1a', bgCardDark: '#14231e', bgCardHoverDark: '#1a2d27', bgInputDark: '#09100e',
    bgRootLight: '#f3f8f6', bgSidebarLight: '#ffffff', bgCardLight: '#ffffff', bgCardHoverLight: '#f6fbf9', bgInputLight: '#edf4f1',
    accent: '#10b981', accent2: '#34d399',
    svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M16 48C16 27 33 16 50 16C50 35 37 48 16 48Z" fill="#10b981"/><path d="M16 48L44 21" stroke="#a7f3d0" stroke-width="2.4" stroke-linecap="round"/></svg>`
  },
  {
    id: 'month-5', month: '5月 · 薄荷', desc: '青绿 · 清风',
    bgRootDark: '#0c1517', bgSidebarDark: '#111e21', bgCardDark: '#142327', bgCardHoverDark: '#1a2d32', bgInputDark: '#091012',
    bgRootLight: '#f2f8fa', bgSidebarLight: '#ffffff', bgCardLight: '#ffffff', bgCardHoverLight: '#f6fbfc', bgInputLight: '#ebf3f6',
    accent: '#06b6d4', accent2: '#2dd4bf',
    svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M12 36C19 28 26 44 33 35C40 26 47 41 53 33" stroke="#22d3ee" stroke-width="3.6" stroke-linecap="round"/></svg>`
  },
  {
    id: 'month-6', month: '6月 · 仲夏', desc: '星蓝 · 双星',
    bgRootDark: '#0d121e', bgSidebarDark: '#131b2c', bgCardDark: '#161f33', bgCardHoverDark: '#1c2840', bgInputDark: '#090d16',
    bgRootLight: '#f3f5fb', bgSidebarLight: '#ffffff', bgCardLight: '#ffffff', bgCardHoverLight: '#f7f9fd', bgInputLight: '#edf0f8',
    accent: '#3b82f6', accent2: '#6366f1',
    svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M32 12L37 25L51 26L40 35L44 49L32 41L20 49L24 35L13 26L27 25Z" fill="#60a5fa"/><circle cx="49" cy="15" r="3.5" fill="#fde047"/></svg>`
  },
  {
    id: 'month-7', month: '7月 · 盛夏', desc: '暖阳 · 琥珀',
    bgRootDark: '#16120d', bgSidebarDark: '#201a13', bgCardDark: '#251e16', bgCardHoverDark: '#2f261c', bgInputDark: '#110e0a',
    bgRootLight: '#fbf8f2', bgSidebarLight: '#ffffff', bgCardLight: '#ffffff', bgCardHoverLight: '#fdfaf5', bgInputLight: '#f7f3eb',
    accent: '#f59e0b', accent2: '#f97316',
    svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="13" fill="#fbbf24"/><path d="M32 9V15M32 49V55M9 32H15M49 32H55M16 16L20 20M44 44L48 48M48 16L44 20M20 44L16 48" stroke="#f59e0b" stroke-width="2.8" stroke-linecap="round"/></svg>`
  },
  {
    id: 'month-8', month: '8月 · 流萤', desc: '暮紫 · 星轨',
    bgRootDark: '#120e1b', bgSidebarDark: '#1a1427', bgCardDark: '#1e172d', bgCardHoverDark: '#261e39', bgInputDark: '#0e0b14',
    bgRootLight: '#f6f4fb', bgSidebarLight: '#ffffff', bgCardLight: '#ffffff', bgCardHoverLight: '#f9f8fd', bgInputLight: '#f0edf8',
    accent: '#a855f7', accent2: '#ec4899',
    svg: `<svg viewBox="0 0 64 64" fill="none"><ellipse cx="32" cy="32" rx="22" ry="10" transform="rotate(-22 32 32)" stroke="#c084fc" stroke-width="2.2"/><circle cx="32" cy="32" r="7" fill="#e879f9"/></svg>`
  },
  {
    id: 'month-9', month: '9月 · 金秋', desc: '桂月 · 暖金',
    bgRootDark: '#15130d', bgSidebarDark: '#1f1b13', bgCardDark: '#242016', bgCardHoverDark: '#2e281c', bgInputDark: '#100e0a',
    bgRootLight: '#faf8f2', bgSidebarLight: '#ffffff', bgCardLight: '#ffffff', bgCardHoverLight: '#fdfcf7', bgInputLight: '#f5f2e8',
    accent: '#eab308', accent2: '#d97706',
    svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M40 15C28 17 20 26 20 37C20 47 29 54 41 53C32 49 28 41 29 32C30 24 34 19 40 15Z" fill="#facc15"/></svg>`
  },
  {
    id: 'month-10', month: '10月 · 红枫', desc: '霜枫 · 赤陶',
    bgRootDark: '#17100d', bgSidebarDark: '#211713', bgCardDark: '#261b16', bgCardHoverDark: '#30221c', bgInputDark: '#120c0a',
    bgRootLight: '#faf5f3', bgSidebarLight: '#ffffff', bgCardLight: '#ffffff', bgCardHoverLight: '#fdf8f6', bgInputLight: '#f6efec',
    accent: '#ea580c', accent2: '#ef4444',
    svg: `<svg viewBox="0 0 64 64" fill="none"><path d="M32 11L38 24L52 23L43 34L49 47L34 43L32 55L30 43L15 47L21 34L12 23L26 24Z" fill="#f97316"/></svg>`
  },
  {
    id: 'month-11', month: '11月 · 曜石', desc: '深海灰蓝 · 经典',
    bgRootDark: '#0d1117', bgSidebarDark: '#131922', bgCardDark: '#161d27', bgCardHoverDark: '#1d2633', bgInputDark: '#0f141c',
    bgRootLight: '#f4f6f9', bgSidebarLight: '#ffffff', bgCardLight: '#ffffff', bgCardHoverLight: '#f8fafc', bgInputLight: '#f1f5f9',
    accent: '#6366f1', accent2: '#8b5cf6',
    svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="20" fill="rgba(99,102,241,0.16)" stroke="#818cf8" stroke-width="2"/><path d="M22 41V23L32 34L42 23V41" stroke="#c7d2fe" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  },
  {
    id: 'month-12', month: '12月 · 圣诞', desc: '松绿 · 圣诞挂球',
    bgRootDark: '#0d1512', bgSidebarDark: '#121e1a', bgCardDark: '#15231e', bgCardHoverDark: '#1b2d27', bgInputDark: '#0a100e',
    bgRootLight: '#f3f8f5', bgSidebarLight: '#ffffff', bgCardLight: '#ffffff', bgCardHoverLight: '#f6fbf8', bgInputLight: '#edf4f0',
    accent: '#22c55e', accent2: '#ef4444',
    svg: `<svg viewBox="0 0 64 64" fill="none"><line x1="32" y1="4" x2="32" y2="18" stroke="#cbd5e1" stroke-width="2"/><rect x="27" y="16" width="10" height="5" rx="2" fill="#eab308"/><circle cx="32" cy="36" r="15" fill="#dc2626" stroke="#fca5a5" stroke-width="1.8"/><path d="M32 26L34.6 32L41 32.5L36 36.8L37.6 43L32 39.5L26.4 43L28 36.8L23 32.5L29.4 32Z" fill="#fde047"/></svg>`
  }
];


/* ================= 界面挂件 / 装饰贴图（UI Overlays） ================= */
function getThemeOverlays(themeId) {
  const auroraBar = (c1, c2, c3) => `
    <svg viewBox="0 0 1200 44" preserveAspectRatio="none" fill="none">
      <defs>
        <linearGradient id="aur_${themeId}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="${c1}" stop-opacity="0.32"/>
          <stop offset="48%" stop-color="${c2}" stop-opacity="0.26"/>
          <stop offset="100%" stop-color="${c3}" stop-opacity="0.32"/>
        </linearGradient>
        <radialGradient id="glow_${themeId}" cx="50%" cy="0%" r="70%">
          <stop offset="0%" stop-color="${c2}" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="${c2}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="1200" height="44" fill="url(#aur_${themeId})"/>
      <ellipse cx="600" cy="0" rx="460" ry="38" fill="url(#glow_${themeId})"/>
      <path d="M0 10 Q 150 28 300 12 T 600 14 T 900 12 T 1200 10" stroke="${c2}" stroke-opacity="0.38" stroke-width="1.5" fill="none"/>
      ${[90, 230, 390, 540, 700, 860, 1020, 1130].map((x, i) => {
        const col = [c1, c2, c3][i % 3];
        const y = i % 2 === 0 ? 14 : 21;
        return `<circle cx="${x}" cy="${y}" r="8" fill="${col}" opacity="0.16"/><circle cx="${x}" cy="${y}" r="2.8" fill="#ffffff" opacity="0.75"/>`;
      }).join('')}
    </svg>`;

  // 梦幻立体卡通小雪人（带柔光与腮红）
  const dreamySnowman = `
    <svg viewBox="0 0 64 52" fill="none">
      <defs>
        <radialGradient id="snBody" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="75%" stop-color="#e2e8f0"/>
          <stop offset="100%" stop-color="#cbd5e1"/>
        </radialGradient>
        <linearGradient id="snHat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fb7185"/>
          <stop offset="100%" stop-color="#e11d48"/>
        </linearGradient>
      </defs>
      <circle cx="32" cy="28" r="14" fill="url(#snBody)"/>
      <path d="M19 16 C22 5 39 3 44 14 Z" fill="url(#snHat)"/>
      <rect x="17" y="13" width="29" height="5.5" rx="2.7" fill="#fff1f2"/>
      <circle cx="45" cy="9" r="3.6" fill="#ffffff"/>
      <circle cx="27" cy="26" r="2" fill="#1e293b"/>
      <circle cx="37" cy="26" r="2" fill="#1e293b"/>
      <circle cx="27.6" cy="25.3" r="0.7" fill="#ffffff"/>
      <circle cx="37.6" cy="25.3" r="0.7" fill="#ffffff"/>
      <ellipse cx="23.5" cy="29.5" rx="2.6" ry="1.5" fill="#fda4af" opacity="0.75"/>
      <ellipse cx="40.5" cy="29.5" rx="2.6" ry="1.5" fill="#fda4af" opacity="0.75"/>
      <path d="M32 27.5 L38 29.5 L32 31.2 Z" fill="#fb923c"/>
      <path d="M21 38 Q32 42 43 38" stroke="#f43f5e" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="18" cy="43" rx="6" ry="3.8" fill="url(#snBody)"/>
      <ellipse cx="46" cy="43" rx="6" ry="3.8" fill="url(#snBody)"/>
    </svg>`;

  // 梦幻云朵小星猫（趴在搜索框上）
  const dreamyCloudCat = `
    <svg viewBox="0 0 64 52" fill="none">
      <defs>
        <radialGradient id="catGlow" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#fdf4ff"/>
          <stop offset="65%" stop-color="#e9d5ff"/>
          <stop offset="100%" stop-color="#c084fc"/>
        </radialGradient>
      </defs>
      <path d="M18 22 L15 8 L27 16 Z" fill="#d8b4fe"/>
      <path d="M46 22 L49 8 L37 16 Z" fill="#d8b4fe"/>
      <ellipse cx="32" cy="29" rx="16" ry="13.5" fill="url(#catGlow)"/>
      <circle cx="26" cy="28" r="2.1" fill="#3b0764"/>
      <circle cx="38" cy="28" r="2.1" fill="#3b0764"/>
      <circle cx="26.7" cy="27.3" r="0.8" fill="#ffffff"/>
      <circle cx="38.7" cy="27.3" r="0.8" fill="#ffffff"/>
      <ellipse cx="21.5" cy="31.5" rx="2.8" ry="1.5" fill="#f472b6" opacity="0.65"/>
      <ellipse cx="42.5" cy="31.5" rx="2.8" ry="1.5" fill="#f472b6" opacity="0.65"/>
      <path d="M29.5 31.5 Q32 34 34.5 31.5" stroke="#581c87" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="18" cy="43" rx="6" ry="3.5" fill="#f3e8ff"/>
      <ellipse cx="46" cy="43" rx="6" ry="3.5" fill="#f3e8ff"/>
    </svg>`;

  // 梦幻发光樱花精灵
  const dreamySakura = `
    <svg viewBox="0 0 64 52" fill="none">
      <defs>
        <radialGradient id="sakG" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="#fff1f2"/>
          <stop offset="60%" stop-color="#f9a8d4"/>
          <stop offset="100%" stop-color="#ec4899"/>
        </radialGradient>
      </defs>
      <circle cx="32" cy="27" r="18" fill="#f472b6" opacity="0.18"/>
      <path d="M32 7 C38 17 38 24 32 27 C26 24 26 17 32 7 Z" fill="url(#sakG)"/>
      <path d="M51 24 C42 30 35 30 32 27 C35 21 42 21 51 24 Z" fill="url(#sakG)"/>
      <path d="M13 24 C22 21 29 21 32 27 C29 30 22 30 13 24 Z" fill="url(#sakG)"/>
      <path d="M44 44 C36 39 32 34 32 27 C38 30 42 36 44 44 Z" fill="url(#sakG)"/>
      <path d="M20 44 C22 36 26 30 32 27 C32 34 28 39 20 44 Z" fill="url(#sakG)"/>
      <circle cx="32" cy="27" r="4.5" fill="#fef08a"/>
    </svg>`;

  // 梦幻发光小圣诞帽 / 星月贴图
  const dreamyHat = `
    <svg viewBox="0 0 36 36" fill="none">
      <defs>
        <linearGradient id="hatG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fb7185"/>
          <stop offset="100%" stop-color="#dc2626"/>
        </linearGradient>
      </defs>
      <path d="M7 24 C9 11 19 6 28 11 C24 16 23 20 24 24 Z" fill="url(#hatG)"/>
      <rect x="4" y="22" width="23" height="6" rx="3" fill="#ffffff"/>
      <circle cx="29" cy="12" r="3.6" fill="#ffffff"/>
    </svg>`;

  const dreamySparkle = (c1, c2) => `
    <svg viewBox="0 0 36 36" fill="none">
      <defs>
        <radialGradient id="sp_${themeId}" cx="40%" cy="40%" r="60%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="50%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </radialGradient>
      </defs>
      <path d="M18 3 L21.5 14.5 L33 18 L21.5 21.5 L18 33 L14.5 21.5 L3 18 L14.5 14.5 Z" fill="url(#sp_${themeId})"/>
    </svg>`;

  const map = {
    'month-1':  { garland: auroraBar('#38bdf8', '#818cf8', '#e0f2fe'), perch: dreamySnowman,  corner: dreamySparkle('#bae6fd', '#38bdf8') },
    'month-2':  { garland: auroraBar('#f43f5e', '#fbbf24', '#fb923c'), perch: dreamyCloudCat, corner: dreamySparkle('#fde047', '#f43f5e') },
    'month-3':  { garland: auroraBar('#f472b6', '#f9a8d4', '#c084fc'), perch: dreamySakura,   corner: dreamySparkle('#fbcfe8', '#f472b6') },
    'month-4':  { garland: auroraBar('#10b981', '#6ee7b7', '#38bdf8'), perch: dreamyCloudCat, corner: dreamySparkle('#a7f3d0', '#10b981') },
    'month-5':  { garland: auroraBar('#06b6d4', '#67e8f9', '#34d399'), perch: dreamyCloudCat, corner: dreamySparkle('#a5f3fc', '#06b6d4') },
    'month-6':  { garland: auroraBar('#3b82f6', '#818cf8', '#fde047'), perch: dreamyCloudCat, corner: dreamySparkle('#93c5fd', '#6366f1') },
    'month-7':  { garland: auroraBar('#f59e0b', '#fcd34d', '#fb923c'), perch: dreamyCloudCat, corner: dreamySparkle('#fef08a', '#f59e0b') },
    'month-8':  { garland: auroraBar('#a855f7', '#e879f9', '#818cf8'), perch: dreamyCloudCat, corner: dreamySparkle('#f0abfc', '#a855f7') },
    'month-9':  { garland: auroraBar('#eab308', '#fde047', '#f59e0b'), perch: dreamyCloudCat, corner: dreamySparkle('#fef08a', '#eab308') },
    'month-10': { garland: auroraBar('#ea580c', '#fb923c', '#facc15'), perch: dreamySakura,   corner: dreamySparkle('#fed7aa', '#ea580c') },
    'month-11': { garland: auroraBar('#6366f1', '#a855f7', '#38bdf8'), perch: dreamyCloudCat, corner: dreamySparkle('#c7d2fe', '#6366f1') },
    'month-12': { garland: auroraBar('#ef4444', '#22c55e', '#facc15'), perch: dreamySnowman,  corner: dreamyHat }
  };
  return map[themeId] || map['month-12'];
}

// DOM 引用
const snowLayer = document.getElementById('snowLayer');
const cornerDecorLayer = document.getElementById('cornerDecorLayer');
const topGarlandOverlay = document.getElementById('topGarlandOverlay');
const searchPerchOverlay = document.getElementById('searchPerchOverlay');
const btnCornerOverlay = document.getElementById('btnCornerOverlay');
const cmdPresetPills = document.getElementById('cmdPresetPills');
const cmdAddPresetBtn = document.getElementById('cmdAddPresetBtn');
const quickPresetModal = document.getElementById('quickPresetModal');
const qpTitleInput = document.getElementById('qpTitleInput');
const qpContentInput = document.getElementById('qpContentInput');
const qpCancelBtn = document.getElementById('qpCancelBtn');
const qpConfirmBtn = document.getElementById('qpConfirmBtn');
const activeSessionCounter = document.getElementById('activeSessionCounter');
const maxActiveInput = document.getElementById('maxActiveInput');
const wakeCurrentGroupBtn = document.getElementById('wakeCurrentGroupBtn');
const sleepAllBtn = document.getElementById('sleepAllBtn');
const clearCacheBtn = document.getElementById('clearCacheBtn');
const commanderTopbar = document.getElementById('commanderTopbar');
const toggleTopToolsBtn = document.getElementById('toggleTopToolsBtn');
const topbarCollapsibleDrawer = document.getElementById('topbarCollapsibleDrawer');
const cmdDispatchCard = document.getElementById('cmdDispatchCard');
const cmdDispatchCollapsedHint = document.getElementById('cmdDispatchCollapsedHint');
const cmdScopeTabsWrap = document.getElementById('cmdScopeTabsWrap');
const toggleDispatchBtn = document.getElementById('toggleDispatchBtn');
const cmdDispatchBody = document.getElementById('cmdDispatchBody');
const markAllReadBtn = document.getElementById('markAllReadBtn');

const navCommanderBtn = document.getElementById('navCommanderBtn');
const navLeaderBtn = document.getElementById('navLeaderBtn');
const viewCommander = document.getElementById('viewCommander');
const viewLeader = document.getElementById('viewLeader');

const groupListEl = document.getElementById('groupList');
const newGroupInputEl = document.getElementById('newGroupInput');
const addGroupBtnEl = document.getElementById('addGroupBtn');

const currentGroupTitleEl = document.getElementById('currentGroupTitle');
const accountCountEl = document.getElementById('accountCount');
const keepAwakeBtn = document.getElementById('keepAwakeBtn');
const modeToggleBtn = document.getElementById('modeToggleBtn');
const dashImgStats = document.getElementById('dashImgStats');
const dashQueueCount = document.getElementById('dashQueueCount');
const dashApproverStats = document.getElementById('dashApproverStats');
const dashStalledList = document.getElementById('dashStalledList');
const openThemeBtn = document.getElementById('openThemeBtn');
const openApproverBtn = document.getElementById('openApproverBtn');
const openGlobalCloudBtn = document.getElementById('openGlobalCloudBtn');
const broadcastCloudBtn = document.getElementById('broadcastCloudBtn');
const openBackupBtn = document.getElementById('openBackupBtn');
const batchImportChromeBtn = document.getElementById('batchImportChromeBtn');
const syncAllBtnEl = document.getElementById('syncAllBtn');
const newAccountNameEl = document.getElementById('newAccountName');
const newAccountGroupEl = document.getElementById('newAccountGroup');
const addAccountBtnEl = document.getElementById('addAccountBtn');
const webviewPoolEl = document.getElementById('webviewPool');

const cmdGroupPicker = document.getElementById('cmdGroupPicker');
const cmdTargetGroupSelect = document.getElementById('cmdTargetGroupSelect');
const cmdMemberPicker = document.getElementById('cmdMemberPicker');
const cmdMessageInput = document.getElementById('cmdMessageInput');
const cmdSendBtn = document.getElementById('cmdSendBtn');
const cmdDispatchLog = document.getElementById('cmdDispatchLog');
const cmdRetryWrap = document.getElementById('cmdRetryWrap');
const cmdRetryFailedBtn = document.getElementById('cmdRetryFailedBtn');
const hoverHistoryPopover = document.getElementById('hoverHistoryPopover');
const autoSortLatestToggle = document.getElementById('autoSortLatestToggle');
const cmdOnlineSummary = document.getElementById('cmdOnlineSummary');
const memberSearchInput = document.getElementById('memberSearchInput');
const pinnedSectionWrap = document.getElementById('pinnedSectionWrap');
const pinnedFeedList = document.getElementById('pinnedFeedList');
const commanderFeedList = document.getElementById('commanderFeedList');

// 组长 Muse DOM
const leaderStatusPill = document.getElementById('leaderStatusPill');
const leaderModeToggleBtn = document.getElementById('leaderModeToggleBtn');
const leaderThemeBtn = document.getElementById('leaderThemeBtn');
const leaderApproverBtn = document.getElementById('leaderApproverBtn');
const leaderCloudSettingsBtn = document.getElementById('leaderCloudSettingsBtn');
const leaderWakeSleepBtn = document.getElementById('leaderWakeSleepBtn');
const leaderCookieBtn = document.getElementById('leaderCookieBtn');
const leaderReloadBtn = document.getElementById('leaderReloadBtn');
const leaderWebviewHost = document.getElementById('leaderWebviewHost');
const leaderDailyReportBtn = document.getElementById('leaderDailyReportBtn');
const leaderInjectRosterBtn = document.getElementById('leaderInjectRosterBtn');
const leaderAutoForwardToggle = document.getElementById('leaderAutoForwardToggle');
const leaderScanAiCmdBtn = document.getElementById('leaderScanAiCmdBtn');
const leaderAiCmdPreview = document.getElementById('leaderAiCmdPreview');
const reportLeaderEnabledToggle = document.getElementById('reportLeaderEnabledToggle');
const reportLeaderTagInput = document.getElementById('reportLeaderTagInput');
const reportPoolBufferInput = document.getElementById('reportPoolBufferInput');
const reportCooldownInput = document.getElementById('reportCooldownInput');
const reportLeaderAckToggle = document.getElementById('reportLeaderAckToggle');
const commPoolStatusText = document.getElementById('commPoolStatusText');
const commPoolFlushBtn = document.getElementById('commPoolFlushBtn');
const commPoolClearBtn = document.getElementById('commPoolClearBtn');
const commPoolList = document.getElementById('commPoolList');
const leaderBroadcastReportRuleBtn = document.getElementById('leaderBroadcastReportRuleBtn');
const leaderSaveReportCfgBtn = document.getElementById('leaderSaveReportCfgBtn');
const leaderReportLogBox = document.getElementById('leaderReportLogBox');
const processedReportKeys = new Set();

// 沟通调度池（待报组长队列 + 待回传组员队列）与单人冷却记录
const pendingReportsToLeader = []; // Array<{ id, accountId, accountName, groupName, issueBody, timeStr, ts }>
const pendingRepliesToMembers = []; // Array<{ id, targetLabel, accountIds, text, timeStr, status }>
const memberReportCooldownMap = new Map(); // accountId -> lastReportTs
const waitingLeaderMemberIds = new Set(); // 当前正在等待组长裁定的组员 ID（轮巡期间不强制休眠）
let reportPoolFlushTimer = null;
let isFlushingReportPool = false;
let isDispatchingMemberReplies = false;
let rollingWakeCursor = 0;
let rollingWakeActiveBatchIds = new Set();
let rollingWakeReleaseTimer = null;
let rollingWakeIntervalTimer = null;
const templateListEl = document.getElementById('templateList');
const newTplTitle = document.getElementById('newTplTitle');
const newTplContent = document.getElementById('newTplContent');
const addTplBtn = document.getElementById('addTplBtn');

// 主题与装饰 DOM
const themeModal = document.getElementById('themeModal');
const btnAppearanceDark = document.getElementById('btnAppearanceDark');
const btnAppearanceLight = document.getElementById('btnAppearanceLight');
const partialAccentToggle = document.getElementById('partialAccentToggle');
const monthThemeGrid = document.getElementById('monthThemeGrid');
const resetThemeBtn = document.getElementById('resetThemeBtn');
const customColorToggle = document.getElementById('customColorToggle');
const colorBgRoot = document.getElementById('colorBgRoot');
const colorBgSidebar = document.getElementById('colorBgSidebar');
const colorBgCard = document.getElementById('colorBgCard');
const colorAccent = document.getElementById('colorAccent');
const decorEnabledToggle = document.getElementById('decorEnabledToggle');
const decorPositionSelect = document.getElementById('decorPositionSelect');
const decorSizeInput = document.getElementById('decorSizeInput');
const decorTopGarlandToggle = document.getElementById('decorTopGarlandToggle');
const decorSearchPerchToggle = document.getElementById('decorSearchPerchToggle');
const decorBtnCornerToggle = document.getElementById('decorBtnCornerToggle');
const decorParticleModeSelect = document.getElementById('decorParticleModeSelect');
const decorParticleDensitySelect = document.getElementById('decorParticleDensitySelect');

// 表格批量导入 DOM
const openTableImportBtn = document.getElementById('openTableImportBtn');
const tableImportModal = document.getElementById('tableImportModal');
const tableImportFileInput = document.getElementById('tableImportFileInput');
const tableImportExampleBtn = document.getElementById('tableImportExampleBtn');
const tableImportParseBtn = document.getElementById('tableImportParseBtn');
const tableImportTextarea = document.getElementById('tableImportTextarea');
const tableImportPreview = document.getElementById('tableImportPreview');
const tableImportCancelBtn = document.getElementById('tableImportCancelBtn');
const tableImportConfirmBtn = document.getElementById('tableImportConfirmBtn');

// 本地 ChatGPT 生图桥接 DOM
const openBridgeBtn = document.getElementById('openBridgeBtn');
const bridgeModal = document.getElementById('bridgeModal');
const bridgeEnabledToggle = document.getElementById('bridgeEnabledToggle');
const bridgeSaveDirInput = document.getElementById('bridgeSaveDirInput');
const bridgeSelectFolderBtn = document.getElementById('bridgeSelectFolderBtn');
const bridgeDriveFolderLinkInput = document.getElementById('bridgeDriveFolderLinkInput');
const bridgeSyncDelayInput = document.getElementById('bridgeSyncDelayInput');
const bridgeNewChatEveryNInput = document.getElementById('bridgeNewChatEveryNInput');
const bridgeTriggerTagInput = document.getElementById('bridgeTriggerTagInput');
const bridgeAutoSubfolderToggle = document.getElementById('bridgeAutoSubfolderToggle');
const bridgeSoundAlertToggle = document.getElementById('bridgeSoundAlertToggle');
const bridgeAutoPrefixToggle = document.getElementById('bridgeAutoPrefixToggle');
const bridgeAutoReplyToggle = document.getElementById('bridgeAutoReplyToggle');
const bridgeUseSharedPoolToggle = document.getElementById('bridgeUseSharedPoolToggle');
const bridgePoolList = document.getElementById('bridgePoolList');
const openPoolImportBtn = document.getElementById('openPoolImportBtn');
const bridgePoolNewNameInput = document.getElementById('bridgePoolNewNameInput');
const bridgePoolNewCategorySelect = document.getElementById('bridgePoolNewCategorySelect');
const bridgePoolNewCooldownInput = document.getElementById('bridgePoolNewCooldownInput');
const bridgePoolNewCookieInput = document.getElementById('bridgePoolNewCookieInput');
const bridgePoolAddBtn = document.getElementById('bridgePoolAddBtn');

// 号池批量导入弹窗 DOM
const poolBatchImportModal = document.getElementById('poolBatchImportModal');
const poolImportFileInput = document.getElementById('poolImportFileInput');
const poolImportExampleBtn = document.getElementById('poolImportExampleBtn');
const poolImportParseBtn = document.getElementById('poolImportParseBtn');
const poolImportTextarea = document.getElementById('poolImportTextarea');
const poolImportPreview = document.getElementById('poolImportPreview');
const poolImportCancelBtn = document.getElementById('poolImportCancelBtn');
const poolImportConfirmBtn = document.getElementById('poolImportConfirmBtn');
const bridgeReplyTemplateInput = document.getElementById('bridgeReplyTemplateInput');
const bridgeClearLogBtn = document.getElementById('bridgeClearLogBtn');
const bridgeLogList = document.getElementById('bridgeLogList');
const bridgeCancelBtn = document.getElementById('bridgeCancelBtn');
const bridgeSaveBtn = document.getElementById('bridgeSaveBtn');

// Google Flow 桥接设置 DOM
const tabBridgeGpt = document.getElementById('tabBridgeGpt');
const tabBridgeFlow = document.getElementById('tabBridgeFlow');
const paneBridgeGpt = document.getElementById('paneBridgeGpt');
const paneBridgeFlow = document.getElementById('paneBridgeFlow');
const flowEnabledToggle = document.getElementById('flowEnabledToggle');
const flowUrlInput = document.getElementById('flowUrlInput');
const flowSaveDirInput = document.getElementById('flowSaveDirInput');
const flowSelectFolderBtn = document.getElementById('flowSelectFolderBtn');
const flowDriveFolderLinkInput = document.getElementById('flowDriveFolderLinkInput');
const flowImageTagInput = document.getElementById('flowImageTagInput');
const flowVideoTagInput = document.getElementById('flowVideoTagInput');
const flowSyncDelayInput = document.getElementById('flowSyncDelayInput');
const flowAutoSubfolderToggle = document.getElementById('flowAutoSubfolderToggle');
const flowAutoReplyToggle = document.getElementById('flowAutoReplyToggle');
const flowReplyTemplateInput = document.getElementById('flowReplyTemplateInput');
const flowUseSharedPoolToggle = document.getElementById('flowUseSharedPoolToggle');
const flowPoolList = document.getElementById('flowPoolList');
const openFlowPoolImportBtn = document.getElementById('openFlowPoolImportBtn');
const flowPoolNewNameInput = document.getElementById('flowPoolNewNameInput');
const flowPoolNewCategorySelect = document.getElementById('flowPoolNewCategorySelect');
const flowPoolNewCooldownInput = document.getElementById('flowPoolNewCooldownInput');
const flowPoolNewCookieInput = document.getElementById('flowPoolNewCookieInput');
const flowPoolAddBtn = document.getElementById('flowPoolAddBtn');
const poolBatchImportTitle = document.getElementById('poolBatchImportTitle');

// 组员专属 Google Flow 弹窗 DOM
const flowModal = document.getElementById('flowModal');
const flowModalTitle = document.getElementById('flowModalTitle');
const flowModalPartition = document.getElementById('flowModalPartition');
const flowStatusBadge = document.getElementById('flowStatusBadge');
const flowGrabImageBtn = document.getElementById('flowGrabImageBtn');
const flowGrabVideoBtn = document.getElementById('flowGrabVideoBtn');
const flowCookieBtn = document.getElementById('flowCookieBtn');
const flowReloadBtn = document.getElementById('flowReloadBtn');
const flowCloseBtn = document.getElementById('flowCloseBtn');
const flowTestTypeSelect = document.getElementById('flowTestTypeSelect');
const flowTestPromptInput = document.getElementById('flowTestPromptInput');
const flowTestRunBtn = document.getElementById('flowTestRunBtn');
const flowWebviewHost = document.getElementById('flowWebviewHost');

// 组员专属 ChatGPT 弹窗 DOM
const chatgptModal = document.getElementById('chatgptModal');
const chatgptModalTitle = document.getElementById('chatgptModalTitle');
const chatgptModalPartition = document.getElementById('chatgptModalPartition');
const chatgptStatusBadge = document.getElementById('chatgptStatusBadge');
const chatgptGrabLatestBtn = document.getElementById('chatgptGrabLatestBtn');
const chatgptCookieBtn = document.getElementById('chatgptCookieBtn');
const chatgptReloadBtn = document.getElementById('chatgptReloadBtn');
const chatgptCloseBtn = document.getElementById('chatgptCloseBtn');
const chatgptTestPromptInput = document.getElementById('chatgptTestPromptInput');
const chatgptTestRunBtn = document.getElementById('chatgptTestRunBtn');
const chatgptWebviewHost = document.getElementById('chatgptWebviewHost');
const decorUploadInput = document.getElementById('decorUploadInput');
const decorClearUploadBtn = document.getElementById('decorClearUploadBtn');
const themeCloseBtn = document.getElementById('themeCloseBtn');

// 审批 & 跟进 DOM
const approverModal = document.getElementById('approverModal');
const tabApApproval = document.getElementById('tabApApproval');
const tabApFollowUp = document.getElementById('tabApFollowUp');
const paneApApproval = document.getElementById('paneApApproval');
const paneApFollowUp = document.getElementById('paneApFollowUp');
const apEnabledToggle = document.getElementById('apEnabledToggle');
const apDriveBasicToggle = document.getElementById('apDriveBasicToggle');
const apSheetsToggle = document.getElementById('apSheetsToggle');
const apAuthLoginToggle = document.getElementById('apAuthLoginToggle');
const apThirdPartyToggle = document.getElementById('apThirdPartyToggle');
const apDeleteToggle = document.getElementById('apDeleteToggle');
const apNotifyMuseToggle = document.getElementById('apNotifyMuseToggle');
const apDebugLogToggle = document.getElementById('apDebugLogToggle');
const apScopeSelect = document.getElementById('apScopeSelect');
const apScopeChipsWrap = document.getElementById('apScopeChipsWrap');
const apCustomBtnKeywordsInput = document.getElementById('apCustomBtnKeywordsInput');
const apWhitelistInput = document.getElementById('apWhitelistInput');
const apBlacklistInput = document.getElementById('apBlacklistInput');
const fuEnabledToggle = document.getElementById('fuEnabledToggle');
const fuMaxRepliesInput = document.getElementById('fuMaxRepliesInput');
const fuScopeSelect = document.getElementById('fuScopeSelect');
const fuScopeChipsWrap = document.getElementById('fuScopeChipsWrap');
const fuFallbackInput = document.getElementById('fuFallbackInput');
const fuRulesList = document.getElementById('fuRulesList');
const newFuKeywords = document.getElementById('newFuKeywords');
const newFuReply = document.getElementById('newFuReply');
const addFuRuleBtn = document.getElementById('addFuRuleBtn');
const approverLogList = document.getElementById('approverLogList');
const apClearLogBtn = document.getElementById('apClearLogBtn');
const apCancelBtn = document.getElementById('apCancelBtn');
const apSaveBtn = document.getElementById('apSaveBtn');

// 多套云端方案库弹窗 DOM
const globalCloudModal = document.getElementById('globalCloudModal');
const shareLeaderGoogleToggle = document.getElementById('shareLeaderGoogleToggle');
const cloudAutoSyncToggle = document.getElementById('cloudAutoSyncToggle');
const cloudProfilesList = document.getElementById('cloudProfilesList');
const cpNameInput = document.getElementById('cpNameInput');
const cpGroupSelect = document.getElementById('cpGroupSelect');
const cpSheetInput = document.getElementById('cpSheetInput');
const cpDriveInput = document.getElementById('cpDriveInput');
const cpScriptInput = document.getElementById('cpScriptInput');
const cpSaveProfileBtn = document.getElementById('cpSaveProfileBtn');
const cpResetFormBtn = document.getElementById('cpResetFormBtn');
const globalCloudCancelBtn = document.getElementById('globalCloudCancelBtn');

// 备份弹窗 DOM
const backupModal = document.getElementById('backupModal');
const exportBackupBtn = document.getElementById('exportBackupBtn');
const importBackupBtn = document.getElementById('importBackupBtn');
const backupCloseBtn = document.getElementById('backupCloseBtn');

// 放大弹窗 DOM
const detailModalEl = document.getElementById('detailModal');
const modalTitleEl = document.getElementById('modalTitle');
const modalPartitionEl = document.getElementById('modalPartition');
const captureStatusBadgeEl = document.getElementById('captureStatusBadge');
const modalCloudBtn = document.getElementById('modalCloudBtn');
const captureNowBtnEl = document.getElementById('captureNowBtn');
const openCookieModalBtn = document.getElementById('openCookieModalBtn');
const webviewHostEl = document.getElementById('webviewHost');
const reloadViewBtnEl = document.getElementById('reloadViewBtn');
const closeModalBtnEl = document.getElementById('closeModalBtn');
const quickReplyInputEl = document.getElementById('quickReplyInput');
const sendQuickReplyBtnEl = document.getElementById('sendQuickReplyBtn');

// 组员专属云端弹窗 DOM
const memberCloudModal = document.getElementById('memberCloudModal');
const memberCloudTitle = document.getElementById('memberCloudTitle');
const mcModeSelect = document.getElementById('mcModeSelect');
const mcProfilePickerWrap = document.getElementById('mcProfilePickerWrap');
const mcProfileSelect = document.getElementById('mcProfileSelect');
const mcCustomFields = document.getElementById('mcCustomFields');
const mcSheetUrl = document.getElementById('mcSheetUrl');
const mcDriveUrl = document.getElementById('mcDriveUrl');
const mcAppsScriptUrl = document.getElementById('mcAppsScriptUrl');
const mcEffectivePreview = document.getElementById('mcEffectivePreview');
const mcSendToMuseBtn = document.getElementById('mcSendToMuseBtn');
const mcPushRowBtn = document.getElementById('mcPushRowBtn');
const mcCancelBtn = document.getElementById('mcCancelBtn');
const mcSaveBtn = document.getElementById('mcSaveBtn');

// Cookie & 批量导入 & 话术浮层 & 右键菜单
const cookieModal = document.getElementById('cookieModal');
const cookieModalTitle = document.getElementById('cookieModalTitle');
const cookieJsonInput = document.getElementById('cookieJsonInput');
const cookieCancelBtn = document.getElementById('cookieCancelBtn');
const cookieConfirmBtn = document.getElementById('cookieConfirmBtn');

const batchChromeModal = document.getElementById('batchChromeModal');
const batchImportGroupSelect = document.getElementById('batchImportGroupSelect');
const batchChromeList = document.getElementById('batchChromeList');
const batchChromeCancelBtn = document.getElementById('batchChromeCancelBtn');
const batchChromeConfirmBtn = document.getElementById('batchChromeConfirmBtn');

const presetPopover = document.getElementById('presetPopover');
const contextMenuEl = document.getElementById('contextMenu');
const ctxPinBtnEl = document.getElementById('ctxPinBtn');
const ctxRenameBtnEl = document.getElementById('ctxRenameBtn');
const ctxWakeSleepBtnEl = document.getElementById('ctxWakeSleepBtn');
const ctxCloudBtnEl = document.getElementById('ctxCloudBtn');
const ctxDeleteBtnEl = document.getElementById('ctxDeleteBtn');
const renameModalEl = document.getElementById('renameModal');
const renameDialogTitleEl = document.getElementById('renameDialogTitle');
const renameDialogInputEl = document.getElementById('renameDialogInput');
const renameCancelBtnEl = document.getElementById('renameCancelBtn');
const renameConfirmBtnEl = document.getElementById('renameConfirmBtn');
const toastEl = document.getElementById('toast');

function showToast(msg, duration = 2800) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), duration);
}

function getPartitionForAccount(accountId) {
  return `persist:muse_${accountId}`;
}

function getGroupName(groupId) {
  const found = state.groups.find((g) => g.id === groupId);
  return found ? found.name : '未分组';
}

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getNowTimeStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

async function persist() {
  await window.deskAPI.saveState(state);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

/* ================= ☕ 挂机防休眠 + 🔔 macOS 系统声音告警 + 📊 今日产出迷你看板 ================= */
async function applyKeepAwakeState(enabled, silent = false) {
  const isOn = Boolean(enabled);
  const res = await window.deskAPI.setKeepAwake(isOn);
  const active = res && res.ok ? Boolean(res.active) : false;
  keepAwakeBtn.classList.toggle('active', active);
  keepAwakeBtn.textContent = active ? '☕ 防休眠: 开' : '☕ 防休眠: 关';
  if (!silent) {
    showToast(active ? '☕ 已开启挂机防休眠：电脑将保持唤醒不锁屏' : '已关闭挂机防休眠');
  }
}

keepAwakeBtn.addEventListener('click', async () => {
  state.settings.keepAwake = !Boolean(state.settings.keepAwake);
  await persist();
  await applyKeepAwakeState(state.settings.keepAwake, false);
});

function triggerSystemAlert(title, body, urgent = true, accountId = '') {
  if (state?.settings?.soundAlerts === false) return;
  try {
    window.deskAPI.notifySystem({ title, body, urgent, accountId });
  } catch (_) {}
}

function ensureTodayStats() {
  const today = getTodayKey();
  if (!state.dailyStats || state.dailyStats.date !== today) {
    state.dailyStats = {
      date: today,
      imgSuccess: 0,
      imgFail: 0,
      approvedCount: 0,
      blockedCount: 0
    };
  }
  return state.dailyStats;
}

async function bumpDailyStat(field) {
  const st = ensureTodayStats();
  st[field] = Number(st[field] || 0) + 1;
  renderMiniDashboard();
  await persist();
}

function getTotalQueuedImages() {
  let total = 0;
  bridgeQueues.forEach((q) => {
    total += Array.isArray(q) ? q.length : 0;
  });
  return total;
}

function renderMiniDashboard() {
  if (!state) return;
  const st = ensureTodayStats();
  dashImgStats.textContent = `成功 ${st.imgSuccess} / 失败 ${st.imgFail}`;
  const queued = getTotalQueuedImages();
  const running = bridgeBusyAccounts.size;
  dashQueueCount.textContent = running > 0 ? `生图中 ${running} · 排队 ${queued} 张` : `${queued} 张`;
  dashApproverStats.textContent = `通过 ${st.approvedCount} / 拦截 ${st.blockedCount}`;

  // 找出异常（未登录）或已唤醒但超过 30 分钟无新动态的组员
  const now = Date.now();
  const stalledThresholdMs = 30 * 60 * 1000;
  const abnormal = [];

  (state.accounts || []).forEach((acc) => {
    if (acc.status === 'need-login') {
      abnormal.push({ acc, label: `${acc.name}(未登录)`, isError: true });
    } else if (webviewMap.has(acc.id)) {
      const lastTs = acc.lastUpdatedTs || 0;
      if (lastTs > 0 && now - lastTs > stalledThresholdMs) {
        const mins = Math.floor((now - lastTs) / 60000);
        abnormal.push({ acc, label: `${acc.name}(${mins}分无动静)`, isError: false });
      }
    }
  });

  dashStalledList.innerHTML = '';
  if (abnormal.length === 0) {
    dashStalledList.innerHTML = `<span class="muted">全部正常</span>`;
    return;
  }
  abnormal.slice(0, 8).forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `dash-stalled-pill ${item.isError ? 'is-error' : ''}`;
    btn.textContent = item.label;
    btn.title = '点击立即定位到该组员';
    btn.addEventListener('click', () => locateMemberInCommander(item.acc));
    dashStalledList.appendChild(btn);
  });
}


/* ================= 柔和雪花生成器（仅少量微雪） ================= */
function renderAmbientParticles(mode = 'snow', density = 'low') {
  snowLayer.innerHTML = '';
  if (!mode || mode === 'none') {
    snowLayer.classList.add('hidden');
    return;
  }
  snowLayer.classList.remove('hidden');
  const countMap = { low: 10, medium: 20, high: 32 };
  const count = countMap[density] || 10;
  const bokehColors = [
    'rgba(99, 102, 241, 0.35)',
    'rgba(244, 114, 182, 0.32)',
    'rgba(56, 189, 248, 0.32)',
    'rgba(250, 204, 21, 0.28)'
  ];

  for (let i = 0; i < count; i += 1) {
    const el = document.createElement('span');
    if (mode === 'snow') {
      el.className = 'snowflake-dot';
      const size = 3 + (i % 4);
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.left = `${(i * 17 + 5) % 96}%`;
      el.style.animationDuration = `${10 + (i % 6) * 2.4}s`;
      el.style.animationDelay = `${-(i * 1.9)}s`;
    } else if (mode === 'stars') {
      el.className = 'particle-star';
      const size = 4 + (i % 5);
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.left = `${(i * 23 + 7) % 95}%`;
      el.style.top = `${(i * 19 + 6) % 92}%`;
      el.style.animationDuration = `${2.4 + (i % 5) * 0.9}s`;
      el.style.animationDelay = `${-(i * 0.7)}s`;
    } else if (mode === 'bokeh') {
      el.className = 'particle-bokeh';
      const size = 10 + (i % 4) * 5;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.left = `${(i * 19 + 4) % 94}%`;
      el.style.background = bokehColors[i % bokehColors.length];
      el.style.animationDuration = `${12 + (i % 5) * 2.8}s`;
      el.style.animationDelay = `${-(i * 2.3)}s`;
    } else if (mode === 'petals') {
      el.className = 'particle-petal';
      const size = 7 + (i % 4) * 2;
      el.style.width = `${size}px`;
      el.style.height = `${Math.round(size * 0.72)}px`;
      el.style.left = `${(i * 17 + 3) % 94}%`;
      el.style.animationDuration = `${10 + (i % 6) * 2.1}s`;
      el.style.animationDelay = `${-(i * 1.8)}s`;
    }
    snowLayer.appendChild(el);
  }
}

/* ================= 黑天/白天模式 + 12 月份局部主题 + 角落装饰 ================= */
function isSafeImageDataUrl(url) {
  return typeof url === 'string' && /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(url.trim());
}

function setSafeImageEl(container, dataUrl, altText) {
  container.innerHTML = '';
  const img = document.createElement('img');
  img.src = dataUrl.trim();
  img.alt = altText;
  container.appendChild(img);
}

function hexToRgba(hex, alpha) {
  const clean = (hex || '#6366f1').replace('#', '');
  if (clean.length !== 6) return `rgba(99, 102, 241, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function applyThemeAndDecor() {
  const tCfg = state.theme || {};
  const isLight = tCfg.appearanceMode === 'light';
  document.body.classList.toggle('light-mode', isLight);

  const modeLabel = isLight ? '☀️ 白天模式' : '🌙 黑天模式';
  modeToggleBtn.textContent = modeLabel;
  leaderModeToggleBtn.textContent = modeLabel;

  const preset = MONTH_THEMES.find((m) => m.id === tCfg.themeId) || MONTH_THEMES[10];
  const custom = tCfg.customColors || {};
  const partial = tCfg.partialAccent !== false;

  const baseRoot = isLight ? '#f4f6f9' : '#0d1117';
  const baseSidebar = isLight ? '#ffffff' : '#131922';
  const baseCard = isLight ? '#ffffff' : '#161d27';
  const baseInput = isLight ? '#f1f5f9' : '#0f141c';

  const bgRoot = custom.enabled
    ? custom.bgRoot
    : partial
      ? baseRoot
      : isLight
        ? preset.bgRootLight
        : preset.bgRootDark;

  const bgCard = custom.enabled
    ? custom.bgCard
    : partial
      ? baseCard
      : isLight
        ? preset.bgCardLight
        : preset.bgCardDark;

  const bgSidebar = custom.enabled
    ? custom.bgSidebar
    : isLight
      ? preset.bgSidebarLight
      : preset.bgSidebarDark;

  const accent = custom.enabled ? custom.accent : preset.accent;
  const accent2 = custom.enabled ? custom.accent : preset.accent2;

  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--bg-root', bgRoot);
  rootStyle.setProperty('--bg-sidebar', bgSidebar);
  rootStyle.setProperty('--bg-card', bgCard);
  rootStyle.setProperty('--bg-card-hover', isLight ? preset.bgCardHoverLight : preset.bgCardHoverDark);
  rootStyle.setProperty('--bg-input', isLight ? preset.bgInputLight : baseInput);
  rootStyle.setProperty('--accent', accent);
  rootStyle.setProperty('--accent-2', accent2);
  rootStyle.setProperty('--accent-soft', hexToRgba(accent, isLight ? 0.14 : 0.2));

  const decor = tCfg.decor || { enabled: true, position: 'top-right', size: 56, snowflakes: true };
  cornerDecorLayer.classList.toggle('hidden', !decor.enabled);
  cornerDecorLayer.classList.remove('top-right', 'bottom-left');
  cornerDecorLayer.classList.add(decor.position === 'bottom-left' ? 'bottom-left' : 'top-right');
  const size = Math.max(36, Math.min(120, Number(decor.size) || 56));
  cornerDecorLayer.style.width = `${size}px`;
  cornerDecorLayer.style.height = `${size}px`;

  if (isSafeImageDataUrl(decor.customImageDataUrl)) {
    setSafeImageEl(cornerDecorLayer, decor.customImageDataUrl, '装饰');
  } else {
    cornerDecorLayer.innerHTML = preset.svg;
  }

  const pMode = decor.particleMode || (decor.snowflakes === false ? 'none' : 'snow');
  renderAmbientParticles(pMode, decor.particleDensity || 'low');

  // 界面挂件 / 装饰贴图（顶部彩灯、搜索框小挂件、按钮角落贴图）
  const overlays = getThemeOverlays(preset.id);
  const showGarland = decor.topGarland !== false;
  const showPerch = decor.searchPerch !== false;
  const showBtnCorner = decor.btnCorner !== false;

  topGarlandOverlay.classList.toggle('hidden', !showGarland);
  if (showGarland) topGarlandOverlay.innerHTML = overlays.garland;

  searchPerchOverlay.classList.toggle('hidden', !showPerch);
  if (showPerch) {
    if (isSafeImageDataUrl(decor.customImageDataUrl)) {
      setSafeImageEl(searchPerchOverlay, decor.customImageDataUrl, '挂件');
    } else {
      searchPerchOverlay.innerHTML = overlays.perch;
    }
  }

  btnCornerOverlay.classList.toggle('hidden', !showBtnCorner);
  if (showBtnCorner) btnCornerOverlay.innerHTML = overlays.corner;
}

async function toggleAppearanceMode() {
  state.theme.appearanceMode = state.theme.appearanceMode === 'light' ? 'dark' : 'light';
  applyThemeAndDecor();
  await persist();
}

modeToggleBtn.addEventListener('click', toggleAppearanceMode);
leaderModeToggleBtn.addEventListener('click', toggleAppearanceMode);

function renderThemeModal() {
  const tCfg = state.theme;
  const isLight = tCfg.appearanceMode === 'light';
  btnAppearanceDark.classList.toggle('active', !isLight);
  btnAppearanceLight.classList.toggle('active', isLight);
  partialAccentToggle.checked = tCfg.partialAccent !== false;

  monthThemeGrid.innerHTML = '';
  MONTH_THEMES.forEach((m) => {
    const card = document.createElement('div');
    card.className = `month-card ${tCfg.themeId === m.id ? 'active' : ''}`;
    card.style.background = isLight ? m.bgCardLight : m.bgCardDark;
    card.innerHTML = `
      <div class="month-card-top">
        <span>${escapeHtml(m.month)}</span>
        <div class="color-dots">
          <span style="background:${isLight ? m.bgRootLight : m.bgRootDark}"></span>
          <span style="background:${m.accent}"></span>
        </div>
      </div>
      <div class="month-card-sub">${escapeHtml(m.desc)}</div>
    `;
    card.addEventListener('click', async () => {
      state.theme.themeId = m.id;
      applyThemeAndDecor();
      renderThemeModal();
      await persist();
    });
    monthThemeGrid.appendChild(card);
  });

  const c = tCfg.customColors;
  customColorToggle.checked = Boolean(c.enabled);
  colorBgRoot.value = c.bgRoot || '#0d1117';
  colorBgSidebar.value = c.bgSidebar || '#131922';
  colorBgCard.value = c.bgCard || '#161d27';
  colorAccent.value = c.accent || '#6366f1';

  const d = tCfg.decor;
  decorEnabledToggle.checked = Boolean(d.enabled);
  decorPositionSelect.value = d.position || 'top-right';
  decorSizeInput.value = String(d.size || 56);
  decorTopGarlandToggle.checked = d.topGarland !== false;
  decorSearchPerchToggle.checked = d.searchPerch !== false;
  decorBtnCornerToggle.checked = d.btnCorner !== false;
  decorParticleModeSelect.value = d.particleMode || (d.snowflakes === false ? 'none' : 'snow');
  decorParticleDensitySelect.value = d.particleDensity || 'low';
}

openThemeBtn.addEventListener('click', () => {
  renderThemeModal();
  themeModal.classList.remove('hidden');
});
leaderThemeBtn.addEventListener('click', () => {
  renderThemeModal();
  themeModal.classList.remove('hidden');
});
themeCloseBtn.addEventListener('click', async () => {
  await persist();
  themeModal.classList.add('hidden');
});

btnAppearanceDark.addEventListener('click', async () => {
  state.theme.appearanceMode = 'dark';
  applyThemeAndDecor();
  renderThemeModal();
  await persist();
});
btnAppearanceLight.addEventListener('click', async () => {
  state.theme.appearanceMode = 'light';
  applyThemeAndDecor();
  renderThemeModal();
  await persist();
});
partialAccentToggle.addEventListener('change', async () => {
  state.theme.partialAccent = partialAccentToggle.checked;
  applyThemeAndDecor();
  await persist();
});

resetThemeBtn.addEventListener('click', async () => {
  state.theme = { ...DEFAULT_THEME, customColors: { ...DEFAULT_THEME.customColors }, decor: { ...DEFAULT_THEME.decor } };
  applyThemeAndDecor();
  renderThemeModal();
  await persist();
  showToast('已恢复默认主题设置');
});

[customColorToggle, colorBgRoot, colorBgSidebar, colorBgCard, colorAccent].forEach((el) => {
  el.addEventListener('input', async () => {
    state.theme.customColors = {
      enabled: customColorToggle.checked,
      bgRoot: colorBgRoot.value,
      bgSidebar: colorBgSidebar.value,
      bgCard: colorBgCard.value,
      accent: colorAccent.value
    };
    applyThemeAndDecor();
    await persist();
  });
});

[decorEnabledToggle, decorPositionSelect, decorSizeInput, decorTopGarlandToggle, decorSearchPerchToggle, decorBtnCornerToggle, decorParticleModeSelect, decorParticleDensitySelect].forEach((el) => {
  el.addEventListener('change', async () => {
    state.theme.decor.enabled = decorEnabledToggle.checked;
    state.theme.decor.position = decorPositionSelect.value;
    state.theme.decor.size = Number(decorSizeInput.value) || 52;
    state.theme.decor.topGarland = decorTopGarlandToggle.checked;
    state.theme.decor.searchPerch = decorSearchPerchToggle.checked;
    state.theme.decor.btnCorner = decorBtnCornerToggle.checked;
    state.theme.decor.particleMode = decorParticleModeSelect.value;
    state.theme.decor.particleDensity = decorParticleDensitySelect.value;
    state.theme.decor.snowflakes = decorParticleModeSelect.value !== 'none';
    applyThemeAndDecor();
    await persist();
  });
});

decorUploadInput.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    state.theme.decor.customImageDataUrl = String(reader.result || '');
    state.theme.decor.enabled = true;
    decorEnabledToggle.checked = true;
    applyThemeAndDecor();
    await persist();
    showToast('已应用自定义角落装饰图片');
  };
  reader.readAsDataURL(file);
});

decorClearUploadBtn.addEventListener('click', async () => {
  state.theme.decor.customImageDataUrl = '';
  applyThemeAndDecor();
  await persist();
  showToast('已恢复月份内置挂件');
});

/* ================= 多套云端与表格方案解析 ================= */
function getDefaultCloudProfile() {
  return (
    state.cloudProfiles.find((p) => p.groupId === 'all') ||
    state.cloudProfiles[0] || { name: '未配置', sheetUrl: '', driveFolderUrl: '', appsScriptUrl: '' }
  );
}

function getGroupCloudProfile(groupId) {
  return state.cloudProfiles.find((p) => p.groupId === groupId) || getDefaultCloudProfile();
}

function getEffectiveCloudForAccount(acc) {
  const c = acc.cloud || { mode: 'auto' };
  const def = getDefaultCloudProfile();

  if (c.mode === 'custom') {
    return {
      sourceLabel: '独立自定义',
      sheetUrl: c.sheetUrl || '',
      driveFolderUrl: c.driveFolderUrl || '',
      appsScriptUrl: c.appsScriptUrl || def.appsScriptUrl || ''
    };
  }
  if (c.mode === 'profile' && c.profileId) {
    const chosen = state.cloudProfiles.find((p) => p.id === c.profileId);
    if (chosen) {
      return {
        sourceLabel: chosen.name,
        sheetUrl: chosen.sheetUrl || '',
        driveFolderUrl: chosen.driveFolderUrl || '',
        appsScriptUrl: chosen.appsScriptUrl || def.appsScriptUrl || ''
      };
    }
  }
  const matched = getGroupCloudProfile(acc.groupId);
  return {
    sourceLabel: matched ? matched.name : '未配置',
    sheetUrl: matched?.sheetUrl || '',
    driveFolderUrl: matched?.driveFolderUrl || '',
    appsScriptUrl: matched?.appsScriptUrl || def.appsScriptUrl || ''
  };
}

function hasCloudConfigured(acc) {
  const eff = getEffectiveCloudForAccount(acc);
  return Boolean(eff.sheetUrl || eff.driveFolderUrl || eff.appsScriptUrl);
}

/* ================= 局部 DOM 更新（不打断打字） ================= */
function getStatusPillInfo(acc, isAwake) {
  if (!isAwake || acc.status === 'sleeping') return { cls: 'sleeping', text: '休眠中 · 省内存' };
  if (acc.status === 'online') return { cls: 'online', text: `已连接 · ${acc.latestTime || '--:--'}` };
  if (acc.status === 'need-login') return { cls: 'need-login', text: '未登录 · 点击放大登录' };
  return { cls: 'idle', text: '正在唤醒...' };
}

function updateSummaryCounters() {
  activeSessionCounter.textContent = `${webviewMap.size} / ${getMaxActiveSessions()}`;
  const list = getFilteredAccounts();
  const awakeInGroup = list.filter((a) => webviewMap.has(a.id)).length;
  accountCountEl.textContent = `共 ${list.length} 名组员 · 当前唤醒 ${awakeInGroup} 名`;
  const totalAwake = state.accounts.filter((a) => webviewMap.has(a.id)).length;
  cmdOnlineSummary.textContent = `总计 ${state.accounts.length} 名 · 已唤醒 ${totalAwake} 名`;
}

function renderHistoryItemsHtml(acc) {
  const hist = acc.recentMessages || [];
  if (hist.length === 0) {
    return `<div class="history-item">暂无更多历史记录，收到或发送消息后自动记录最近 3 条。</div>`;
  }
  return hist
    .map((h) => `<div class="history-item"><span class="history-time">[${escapeHtml(h.time || '--:--')}]</span>${escapeHtml(h.text)}</div>`)
    .join('');
}

function patchEntityRowDOM(itemObj, isLeader = false) {
  updateSummaryCounters();
  const selector = isLeader
    ? '.member-row[data-leader="true"]'
    : `.member-row[data-id="${CSS.escape(itemObj.id)}"]`;
  const row = document.querySelector(selector);
  if (!row) return;

  const isAwake = webviewMap.has(itemObj.id);
  row.classList.toggle('is-sleeping', !isAwake);
  row.classList.toggle('is-pinned', Boolean(itemObj.pinned));
  if (!isLeader) {
    row.classList.toggle('has-unread', Boolean(itemObj.hasUnread));
    const wb = row.querySelector('.waiting-leader-badge');
    if (wb) wb.classList.toggle('hidden', !waitingLeaderMemberIds.has(itemObj.id));
    if (typeof renderGroups === 'function') {
      renderGroups();
    }
  }

  const statusPill = row.querySelector('.status-pill');
  if (statusPill) {
    const info = getStatusPillInfo(itemObj, isAwake);
    statusPill.className = `status-pill ${info.cls}`;
    statusPill.innerHTML = `<span class="status-dot"></span>${escapeHtml(info.text)}`;
  }

  const wakeBtn = row.querySelector('.wake-sleep-btn');
  if (wakeBtn) {
    wakeBtn.className = isAwake ? 'btn-ghost wake-sleep-btn' : 'btn-secondary wake-sleep-btn';
    wakeBtn.textContent = isAwake ? '💤 休眠' : '⚡ 唤醒';
  }

  const msgBox = row.querySelector('.row-message-box');
  const msgText = row.querySelector('.row-msg-text');
  const msgTime = row.querySelector('.row-msg-time');
  if (msgText) {
    const isPlaceholder =
      !itemObj.latestMessage ||
      itemObj.latestMessage === '等待加载当天最新消息...' ||
      itemObj.latestMessage === '等待加载组长 Muse 消息...';
    msgText.textContent = itemObj.latestMessage || '暂无消息';
    if (msgBox) msgBox.classList.toggle('is-placeholder', isPlaceholder);
  }
  if (msgTime) {
    msgTime.textContent = `${isLeader ? '组长最新消息' : '当天最新消息'} · ${itemObj.latestTime || '--:--'}`;
  }

  const histBox = row.querySelector('.recent-history-box');
  if (histBox) histBox.innerHTML = renderHistoryItemsHtml(itemObj);
}

/* ================= 按需唤醒 & 并发控制 ================= */
function getMaxActiveSessions() {
  const val = Number(state?.settings?.maxActiveSessions ?? 20);
  return Math.max(1, Math.min(30, Number.isFinite(val) ? val : 20));
}

function sleepSessionById(id, silent = false) {
  const entry = webviewMap.get(id);
  if (!entry) return false;

  if (activeAccount && activeAccount.id === id) closeAccountDetail();
  if (entry.el && entry.el.parentNode) entry.el.parentNode.removeChild(entry.el);
  webviewMap.delete(id);

  if (id === state.leader.id) {
    state.leader.status = 'sleeping';
    renderLeaderPlaceholder();
    renderLeaderStatus();
    patchEntityRowDOM(state.leader, true);
  } else {
    const acc = state.accounts.find((a) => a.id === id);
    if (acc) {
      acc.status = 'sleeping';
      patchEntityRowDOM(acc, false);
    }
  }

  updateSummaryCounters();
  if (!silent) {
    const name = id === state.leader.id ? state.leader.name : state.accounts.find((a) => a.id === id)?.name || id;
    showToast(`💤 已休眠「${name}」，释放内存`);
  }
  return true;
}

function evictLruIfNeeded(incomingId) {
  const maxAllowed = getMaxActiveSessions();
  if (webviewMap.has(incomingId) || webviewMap.size < maxAllowed) return;

  const nowTs = Date.now();
  const candidates = Array.from(webviewMap.values())
    .filter((entry) => {
      if (entry.id === incomingId) return false;
      if (activeAccount && entry.id === activeAccount.id) return false;
      if (currentView === 'leader' && entry.id === state.leader.id) return false;
      if (entry.sendingUntil && nowTs < entry.sendingUntil) return false;
      return true;
    })
    .sort((a, b) => a.lastUsed - b.lastUsed);

  if (candidates.length > 0) {
    const victim = candidates[0];
    const victimName =
      victim.id === state.leader.id
        ? state.leader.name
        : state.accounts.find((a) => a.id === victim.id)?.name || victim.id;
    sleepSessionById(victim.id, true);
    showToast(`已达同时唤醒上限(${maxAllowed})，自动休眠「${victimName}」`, 3000);
  }
}

function wakeSession(id, url = 'https://muse.ai', isLeader = false) {
  if (webviewMap.has(id)) {
    const existing = webviewMap.get(id);
    existing.lastUsed = Date.now();
    return existing;
  }

  evictLruIfNeeded(id);

  const partition = getPartitionForAccount(id);
  const wv = document.createElement('webview');
  wv.setAttribute('src', url);
  wv.setAttribute('partition', partition);
  wv.setAttribute('allowpopups', 'true');
  wv.setAttribute('webpreferences', 'backgroundThrottling=no');

  const entry = { el: wv, ready: false, id, isLeader, lastUsed: Date.now() };
  webviewMap.set(id, entry);
  webviewPoolEl.appendChild(wv);

  if (isLeader) {
    state.leader.status = 'idle';
    renderLeaderStatus();
    patchEntityRowDOM(state.leader, true);
  } else {
    const acc = state.accounts.find((a) => a.id === id);
    if (acc) {
      acc.status = 'idle';
      patchEntityRowDOM(acc, false);
    }
  }

  const autoHealWebview = (reasonLabel) => {
    const now = Date.now();
    if (entry.lastAutoHealAt && now - entry.lastAutoHealAt < 30000) return;
    entry.lastAutoHealAt = now;
    entry.ready = false;
    const whoName = isLeader ? state.leader.name : (state.accounts.find((a) => a.id === id)?.name || id);
    showToast(`🔄 检测到 [${whoName}] 页面${reasonLabel}，正在自动刷新恢复...`, 3500);
    setTimeout(() => {
      try {
        if (webviewMap.has(id) && entry.el) entry.el.reload();
      } catch (_) {}
    }, 1200);
  };
  wv.addEventListener('render-process-gone', () => autoHealWebview('崩溃白屏'));
  wv.addEventListener('unresponsive', () => autoHealWebview('无响应卡死'));

  wv.addEventListener('did-finish-load', () => {
    entry.ready = true;
    entry.lastUsed = Date.now();
    setTimeout(() => {
      if (isLeader) captureLatestForLeader(true);
      else {
        const acc = state.accounts.find((a) => a.id === id);
        if (acc) captureLatestForAccount(acc, true);
      }
      runAutoApproverOnWebview(entry);
    }, 1600);
  });

  updateSummaryCounters();
  return entry;
}

function renderLeaderPlaceholder() {
  leaderWebviewHost.innerHTML = `
    <div class="sleep-placeholder">
      <p>组长 Muse 当前处于休眠状态以节省内存</p>
      <button id="leaderPlaceholderWakeBtn" type="button" class="btn-primary">⚡ 立即唤醒组长 Muse</button>
    </div>
  `;
  const btn = document.getElementById('leaderPlaceholderWakeBtn');
  if (btn) btn.addEventListener('click', () => mountLeaderWebview());
}

function mountLeaderWebview() {
  const entry = wakeSession(state.leader.id, state.leader.url, true);
  if (entry.el.parentNode !== leaderWebviewHost) {
    leaderWebviewHost.innerHTML = '';
    leaderWebviewHost.appendChild(entry.el);
  }
  renderLeaderStatus();
}

/* ================= 内置自动审批引擎（完整版） & 触发词自动跟进 ================= */
function isAccountInScope(accountId, scope, groupIds, accountIds) {
  if (!scope || scope === 'all') return true;
  const acc = state.accounts.find((a) => a.id === accountId);
  if (!acc) return true; // 组长默认放行或按全部处理
  if (scope === 'group') {
    return Array.isArray(groupIds) && groupIds.includes(acc.groupId);
  }
  if (scope === 'individual') {
    return Array.isArray(accountIds) && accountIds.includes(acc.id);
  }
  return true;
}

const approverFailCooldown = new Map();

async function runAutoApproverInPage(cfg) {
  try {
    if (!cfg || !cfg.enabled) return { action: 'disabled' };

    const customKws = String(
      cfg.customButtonKeywords ||
        '允许,同意,批准,确认,确认上传,允许上传,始终允许,继续,allow,approve,confirm,continue'
    )
      .split(/[,，]/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const isMatchBtnText = (txt) => {
      if (!txt || txt.length > 26) return false;
      if (
        txt.includes('取消') ||
        txt.includes('拒绝') ||
        txt.includes('cancel') ||
        txt.includes('deny') ||
        txt.includes('reject') ||
        txt.includes('删除') ||
        txt.includes('delete') ||
        txt.includes('已允许') ||
        txt.includes('已批准') ||
        txt.includes('approved') ||
        txt.includes('allowed')
      ) {
        return false;
      }
      return customKws.some((kw) => txt === kw || txt.includes(kw));
    };

    const isVisibleAndClickable = (el) => {
      if (!el || el.disabled) return false;
      if (el.getAttribute('aria-disabled') === 'true' || el.getAttribute('aria-hidden') === 'true') return false;
      // 排除下拉菜单箭头/组合按钮的展开按钮
      const hasPopup = el.getAttribute('aria-haspopup');
      if (hasPopup === 'menu' || hasPopup === 'listbox') return false;
      const st = window.getComputedStyle(el);
      if (!st || st.display === 'none' || st.visibility === 'hidden' || st.pointerEvents === 'none' || parseFloat(st.opacity) < 0.1) {
        return false;
      }
      const r = el.getBoundingClientRect();
      if (r.width < 22 || r.height < 18) return false;
      if (r.bottom < 0 || r.right < 0 || r.top > window.innerHeight || r.left > window.innerWidth) return false;
      return true;
    };

    const allCandidates = Array.from(document.querySelectorAll('button, [role="button"]')).filter((btn) => {
      if (!isVisibleAndClickable(btn)) return false;
      const txt = (btn.innerText || btn.textContent || '').trim().toLowerCase();
      return isMatchBtnText(txt);
    });

    if (allCandidates.length === 0) return { action: 'none' };

    // 严格过滤：排除任务进度条/子智能体卡片（如「继续生成生图」「进行中」「Browser Login Attempted」）
    const isTaskCardOrDrawer = (el, txt) => {
      const lowTxt = String(txt || '').trim().toLowerCase();
      if (!lowTxt || lowTxt.length > 16) return true;
      if (/继续生成|生成生图|正在生成|进行中|子智能体|已开始|已完成|browser login|checked browser/i.test(lowTxt)) return true;
      let p = el;
      for (let i = 0; i < 6 && p; i += 1) {
        const pt = (p.innerText || '').trim();
        if (pt.length > 20 && pt.length < 2200) {
          if (/Browser Login Attempted|Checked Browser Tabs|子智能体\s*0?\d|启动浏览器任务|检查浏览器标签页/i.test(pt)) {
            return true;
          }
        }
        p = p.parentElement;
      }
      return false;
    };

    const safeCandidates = allCandidates.filter((btn) => {
      const t = (btn.innerText || btn.textContent || '').trim();
      return !isTaskCardOrDrawer(btn, t);
    });
    if (safeCandidates.length === 0) return { action: 'none' };

    // 优先选择位于活跃弹窗 / 对话框 / 悬浮卡片内的按钮，避免误点历史对话里的旧按钮
    const modalCandidates = safeCandidates.filter((btn) =>
      Boolean(btn.closest('[role="dialog"], [role="alertdialog"], [aria-modal="true"], [data-state="open"], .modal'))
    );
    const pool = modalCandidates.length > 0 ? modalCandidates : safeCandidates;
    const btn = pool[pool.length - 1];
    const btnTextRaw = (btn.innerText || btn.textContent || '').trim();

    let card = btn.parentElement;
    for (let i = 0; i < 6 && card; i += 1) {
      const len = (card.innerText || '').trim().length;
      if (len > 25 && len < 1800) break;
      card = card.parentElement;
    }
    const cardText = ((card && card.innerText) || btnTextRaw || '').toLowerCase();

    const matchesRootDomain = (text, domain) => {
      const d = String(domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      if (!d) return false;
      const escaped = d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(^|[^a-z0-9.-])([a-z0-9-]+\\.)*${escaped}([^a-z0-9.-]|$)`, 'i');
      return re.test(text);
    };

    const blacklist = (cfg.blacklist || []).filter(Boolean);
    for (const domain of blacklist) {
      if (matchesRootDomain(cardText, domain)) {
        return { action: 'blocked', blockType: 'blacklist', domain, reason: `命中黑名单根域名: ${domain}` };
      }
    }

    const isDelete =
      cardText.includes('delete') ||
      cardText.includes('remove') ||
      cardText.includes('trash') ||
      cardText.includes('删除') ||
      cardText.includes('清空') ||
      cardText.includes('移除文件');

    if (isDelete && !cfg.approveDelete) {
      return { action: 'blocked', blockType: 'delete', reason: '拦截高危删除操作（需手动确认）' };
    }

    const isDriveBasic =
      cardText.includes('google drive') ||
      cardText.includes('drive.google.com') ||
      cardText.includes('云端') ||
      cardText.includes('上传') ||
      cardText.includes('重命名') ||
      cardText.includes('移动') ||
      cardText.includes('下载') ||
      cardText.includes('upload') ||
      cardText.includes('rename') ||
      cardText.includes('download');

    const isSheets =
      cardText.includes('google sheets') ||
      cardText.includes('docs.google.com/spreadsheets') ||
      cardText.includes('表格') ||
      cardText.includes('spreadsheet') ||
      cardText.includes('sheet');

    const isAuth =
      cardText.includes('auth.openai.com') ||
      cardText.includes('verification') ||
      cardText.includes('code') ||
      cardText.includes('sign in') ||
      cardText.includes('验证码') ||
      cardText.includes('登录');

    const isThirdParty =
      cardText.includes('connect') ||
      cardText.includes('oauth') ||
      cardText.includes('第三方') ||
      cardText.includes('连接账号') ||
      cardText.includes('授权访问');

    const whitelist = (cfg.whitelist || []).filter(Boolean);
    const hitWhitelist = whitelist.some((d) => matchesRootDomain(cardText, d));

    let allowClick = false;
    let matchLabel = '';

    if (isDriveBasic && cfg.approveDriveBasic !== false) {
      allowClick = true;
      matchLabel = 'Google 云端基础操作';
    } else if (isSheets && cfg.approveSheets !== false) {
      allowClick = true;
      matchLabel = 'Google 表格操作';
    } else if (isAuth && cfg.approveAuthLogin !== false) {
      allowClick = true;
      matchLabel = '登录/验证码授权';
    } else if (isThirdParty) {
      if (cfg.approveThirdParty) {
        allowClick = true;
        matchLabel = '第三方账号连接';
      } else {
        return { action: 'skipped', reason: `第三方连接默认人工确认（按钮：${btnTextRaw}）` };
      }
    } else if (hitWhitelist && !isDelete) {
      allowClick = true;
      matchLabel = '白名单域名放行';
    }

    if (!allowClick) {
      return { action: 'skipped', reason: `未命中放行规则（按钮：${btnTextRaw} | 文本：${cardText.slice(0, 45).replace(/\s+/g, ' ')}）` };
    }

    // 防误点：延迟 300ms 后二次复核按钮状态再触发完整指针+鼠标事件
    await new Promise((r) => setTimeout(r, 300));
    if (!document.body.contains(btn) || !isVisibleAndClickable(btn)) {
      return { action: 'skipped', reason: '二次复核时按钮已消失或不可点击' };
    }

    try { btn.scrollIntoView({ block: 'center', inline: 'center' }); } catch (_) {}
    try { btn.focus({ preventScroll: true }); } catch (_) {}

    const rect = btn.getBoundingClientRect();
    const cx = Math.round(rect.left + rect.width / 2);
    const cy = Math.round(rect.top + rect.height / 2);
    const commonInit = { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy, button: 0, buttons: 1 };

    try { btn.dispatchEvent(new PointerEvent('pointerover', commonInit)); } catch (_) {}
    try { btn.dispatchEvent(new PointerEvent('pointerenter', commonInit)); } catch (_) {}
    try { btn.dispatchEvent(new MouseEvent('mouseover', commonInit)); } catch (_) {}
    try { btn.dispatchEvent(new PointerEvent('pointerdown', commonInit)); } catch (_) {}
    try { btn.dispatchEvent(new MouseEvent('mousedown', commonInit)); } catch (_) {}
    try { btn.dispatchEvent(new PointerEvent('pointerup', { ...commonInit, buttons: 0 })); } catch (_) {}
    try { btn.dispatchEvent(new MouseEvent('mouseup', { ...commonInit, buttons: 0 })); } catch (_) {}
    btn.click();

    // 点击生效校验：等待 550ms 检查按钮是否消失、禁用或文案改变
    await new Promise((r) => setTimeout(r, 550));
    const stillAlive = document.body.contains(btn) && isVisibleAndClickable(btn);
    const afterText = stillAlive ? (btn.innerText || btn.textContent || '').trim() : '';
    if (!stillAlive || afterText !== btnTextRaw) {
      return { action: 'approved', reason: `[${matchLabel}] 点击「${btnTextRaw}」并校验生效` };
    }

    // DOM 点击未关闭弹窗，交由 Electron 原生鼠标坐标点击兜底
    return {
      action: 'needs_native_click',
      x: cx,
      y: cy,
      btnTextRaw,
      matchLabel,
      reason: `[${matchLabel}] DOM点击未生效，尝试原生坐标(${cx},${cy})点击「${btnTextRaw}」`
    };
  } catch (err) {
    return { action: 'error', reason: String(err) };
  }
}

function appendApproverLog(text) {
  approverLogs.unshift(`[${getNowTimeStr()}] ${text}`);
  if (approverLogs.length > 60) approverLogs.pop();
  if (!approverModal.classList.contains('hidden')) {
    approverLogList.innerHTML = approverLogs.map((l) => `<div>${escapeHtml(l)}</div>`).join('');
  }
}

async function runAutoApproverOnWebview(entry) {
  const ap = state?.approver;
  if (!ap || !ap.enabled || !entry || !entry.ready) return;
  if (!entry.isLeader && !isAccountInScope(entry.id, ap.scope, ap.scopeGroupIds, ap.scopeAccountIds)) {
    return;
  }

  try {
    const code = `(${runAutoApproverInPage.toString()})(${JSON.stringify(ap)})`;
    const res = await entry.el.executeJavaScript(code, true);
    if (!res || res.action === 'none' || res.action === 'disabled') {
      if (window.__vkBlockedAlertCounts) {
        for (const k of Array.from(window.__vkBlockedAlertCounts.keys())) {
          if (k.startsWith(`${entry.id}:`)) window.__vkBlockedAlertCounts.delete(k);
        }
      }
      return;
    }

    const who =
      entry.id === state.leader.id
        ? state.leader.name
        : state.accounts.find((a) => a.id === entry.id)?.name || entry.id;

    if (res.action === 'skipped') {
      if (ap.debugLogSkipped) {
        appendApproverLog(`ℹ️ [${who}] 跳过：${res.reason}`);
      }
      return;
    }

    if (res.action === 'needs_native_click') {
      const coolUntil = approverFailCooldown.get(entry.id) || 0;
      if (Date.now() < coolUntil) return;
      try {
        entry.el.sendInputEvent({ type: 'mouseMove', x: res.x, y: res.y });
        entry.el.sendInputEvent({ type: 'mouseDown', x: res.x, y: res.y, button: 'left', clickCount: 1 });
        await new Promise((r) => setTimeout(r, 60));
        entry.el.sendInputEvent({ type: 'mouseUp', x: res.x, y: res.y, button: 'left', clickCount: 1 });
        await new Promise((r) => setTimeout(r, 650));
        const verifyRes = await entry.el.executeJavaScript(`(() => {
          const el = document.elementFromPoint(${res.x}, ${res.y});
          const btn = el && el.closest ? el.closest('button, [role="button"]') : null;
          if (!btn) return { closed: true };
          const txt = (btn.innerText || btn.textContent || '').trim();
          return { closed: btn.disabled || txt !== ${JSON.stringify(res.btnTextRaw)} };
        })()`, true);
        if (verifyRes && verifyRes.closed) {
          consecutiveBlacklistBlocks.set(entry.id, 0);
          appendApproverLog(`✅ [${who}] 原生鼠标点击审批通过：[${res.matchLabel}]「${res.btnTextRaw}」`);
          showToast(`🛡️ [${who}] 已自动审批通过`);
          bumpDailyStat('approvedCount');
        } else {
          approverFailCooldown.set(entry.id, Date.now() + 12000);
          appendApproverLog(`⚠️ [${who}] 点击「${res.btnTextRaw}」后弹窗仍未消失（已冷却12秒防刷屏）`);
        }
      } catch (nativeErr) {
        approverFailCooldown.set(entry.id, Date.now() + 12000);
        appendApproverLog(`⚠️ [${who}] 原生点击兜底失败：${nativeErr.message || nativeErr}`);
      }
    } else if (res.action === 'approved') {
      consecutiveBlacklistBlocks.set(entry.id, 0);
      appendApproverLog(`✅ [${who}] 自动审批通过：${res.reason}`);
      showToast(`🛡️ [${who}] 已自动审批通过`);
      bumpDailyStat('approvedCount');
    } else if (res.action === 'blocked') {
      const alertKey = `${entry.id}:${res.blockType || 'block'}:${res.reason || ''}`;
      if (!window.__vkBlockedAlertCounts) window.__vkBlockedAlertCounts = new Map();
      const seenCount = (window.__vkBlockedAlertCounts.get(alertKey) || 0) + 1;
      window.__vkBlockedAlertCounts.set(alertKey, seenCount);

      if (seenCount <= 3) {
        appendApproverLog(`🚫 [${who}] 拦截（第 ${seenCount}/3 次提醒）：${res.reason}`);
        showToast(`🚫 [${who}] ${res.reason}`, 3800);
        bumpDailyStat('blockedCount');
        triggerSystemAlert(`🚫 安全拦截 [${who}]`, res.reason, true, entry.id);
      } else if (seenCount === 4) {
        appendApproverLog(`🔇 [${who}] 同一拦截已提醒 3 次仍未处理，已自动静默不再弹窗（处理后自动恢复）`);
      }

      if (res.blockType === 'blacklist') {
        const count = (consecutiveBlacklistBlocks.get(entry.id) || 0) + 1;
        consecutiveBlacklistBlocks.set(entry.id, count);
        if (count >= 3) {
          consecutiveBlacklistBlocks.set(entry.id, 0);
          alert(`⚠️ 高危安全告警：组员「${who}」已连续 3 次触发黑名单域名拦截（${res.domain || res.reason}），请立即检查该组员操作！`);
        }
        if (ap.notifyMuseOnBlock && !entry.isLeader) {
          const acc = state.accounts.find((a) => a.id === entry.id);
          if (acc) {
            await sendDirectReplyToAccount(acc, `【安全拦截通知】${res.reason}，该操作已被禁止，请更换合规工具或等待指示。`, null, null, true);
          }
        }
      }
    }
  } catch (_) {}
}

async function evaluateAutoFollowUp(account, incomingMsg) {
  const fu = state?.followUp;
  if (!fu || !fu.enabled || !incomingMsg) return;
  if (incomingMsg.startsWith('我：')) return;
  if (!isAccountInScope(account.id, fu.scope, fu.scopeGroupIds, fu.scopeAccountIds)) return;

  // 严格去重：同一条消息绝不重复自动回复
  const dedupeKey = `${account.id}:${incomingMsg}`;
  if (processedFollowUpKeys.has(dedupeKey)) return;

  // 按该组员连续自动回复次数计数（用户人工回复该组员时清零）
  const used = autoFollowUpCounter.get(account.id) || 0;
  const maxAllowed = Math.max(1, Number(fu.maxRepliesPerChat) || 3);
  if (used >= maxAllowed) return;

  const lower = incomingMsg.toLowerCase();
  let matchedReply = '';

  for (const r of fu.rules || []) {
    const kws = String(r.keywords || '')
      .split(/[,，]/)
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    if (kws.some((kw) => lower.includes(kw))) {
      matchedReply = r.reply;
      break;
    }
  }

  if (!matchedReply && fu.fallbackReply && fu.fallbackReply.trim()) {
    matchedReply = fu.fallbackReply.trim();
  }

  if (matchedReply) {
    processedFollowUpKeys.add(dedupeKey);
    autoFollowUpCounter.set(account.id, used + 1);
    appendApproverLog(`💬 [${account.name}] 命中跟进规则(${used + 1}/${maxAllowed})，自动回复：${matchedReply}`);
    await sendDirectReplyToAccount(account, matchedReply, null, null, true, true);
  }
}

/* ================= 视图切换 ================= */
function switchView(view) {
  currentView = view;
  viewCommander.classList.toggle('hidden', view !== 'commander');
  viewLeader.classList.toggle('hidden', view !== 'leader');
  navCommanderBtn.classList.toggle('active', view === 'commander');
  navLeaderBtn.classList.toggle('active', view === 'leader');

  if (view === 'leader') {
    if (webviewMap.has(state.leader.id)) mountLeaderWebview();
    else renderLeaderPlaceholder();
    renderLeaderPanel();
  } else {
    renderCmdPresetPills();
  renderCommanderFeed();
  }
}

navCommanderBtn.addEventListener('click', () => switchView('commander'));
navLeaderBtn.addEventListener('click', () => switchView('leader'));

/* ================= 页面内抓消息 & 直接发消息 ================= */
function scrapeMuseLatestMessageInPage() {
  try {
    const bodyText = (document.body && document.body.innerText) || '';
    const hasEditable = Boolean(
      document.querySelector('textarea, [contenteditable="true"], [role="textbox"]')
    );
    const isLoginPage =
      bodyText.includes('登录或创建账户') ||
      bodyText.includes('手机号或邮箱') ||
      (bodyText.includes('Sign in') && !hasEditable) ||
      (bodyText.includes('登录') && !hasEditable);

    if (isLoginPage) return { ok: false, needLogin: true, message: '', recent: [] };

    const winW = window.innerWidth || 1200;
    const timeLineRegex = /^(?:(?:今天|昨天|前天|Today|Yesterday)\s*)?(\d{1,2}:\d{2})(?:\s*([APap][Mm]))?$/;
    const timeInlineRegex = /(?:^|\s)(\d{1,2}:\d{2})(?:\s*([APap][Mm]))?(?:\s|$)/;

    const normalizeTimeStr = (rawStr) => {
      if (!rawStr) return '';
      const s = String(rawStr).trim();
      // ISO datetime e.g. 2026-11-28T22:15:00Z
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) {
        const d = new Date(s);
        if (!Number.isNaN(d.getTime())) {
          return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        }
      }
      const m = s.match(timeLineRegex) || s.match(timeInlineRegex);
      if (!m) return '';
      let [hh, mm] = m[1].split(':').map((n) => parseInt(n, 10));
      const ampm = (m[2] || '').toLowerCase();
      if (ampm === 'pm' && hh < 12) hh += 12;
      if (ampm === 'am' && hh === 12) hh = 0;
      if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return '';
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    };

    const extractBubbleTime = (el) => {
      // 1. 优先查元素内部的 <time> 或时间戳节点
      const checkScope = (root) => {
        if (!root) return '';
        const timeTag = root.querySelector('time');
        if (timeTag) {
          const dt = normalizeTimeStr(timeTag.getAttribute('datetime') || '');
          if (dt) return dt;
          const tt = normalizeTimeStr(timeTag.innerText || timeTag.textContent || '');
          if (tt) return tt;
        }
        const timeNodes = root.querySelectorAll('[class*="time"], [class*="Time"], [data-testid*="time"], [aria-label*=":"]');
        for (const tn of timeNodes) {
          const cand = normalizeTimeStr(tn.getAttribute('datetime') || tn.getAttribute('title') || tn.innerText || tn.textContent || '');
          if (cand) return cand;
        }
        return '';
      };

      let found = checkScope(el);
      if (found) return found;

      // 2. 查元素自身文本中的独立时间行（如末尾的 21:35 或 9:35 PM）
      const rawLines = (el.innerText || el.textContent || '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      for (let i = rawLines.length - 1; i >= 0; i -= 1) {
        if (timeLineRegex.test(rawLines[i])) {
          const t = normalizeTimeStr(rawLines[i]);
          if (t) return t;
        }
      }

      // 3. 查相邻兄弟节点（很多聊天气泡把时间放在气泡下方/旁边的兄弟元素里）
      const siblings = [el.nextElementSibling, el.previousElementSibling];
      for (const sib of siblings) {
        if (!sib) continue;
        const sibText = (sib.innerText || sib.textContent || '').trim();
        if (sibText && sibText.length <= 24) {
          const t = normalizeTimeStr(sibText);
          if (t) return t;
        }
        const t2 = checkScope(sib);
        if (t2) return t2;
      }

      // 4. 向上查单条消息容器（最多 3 层，避免越界抓到别的消息时间）
      let p = el.parentElement;
      for (let depth = 0; depth < 3 && p; depth += 1) {
        if (p.querySelectorAll('[data-message-id], article').length > 1) break;
        const t = checkScope(p);
        if (t) return t;
        // 检查父容器的直接子元素里是否有纯时间短文本
        for (const child of Array.from(p.children)) {
          if (child === el || child.contains(el)) continue;
          const ct = (child.innerText || child.textContent || '').trim();
          if (ct && ct.length <= 24) {
            const parsed = normalizeTimeStr(ct);
            if (parsed) return parsed;
          }
        }
        p = p.parentElement;
      }

      return '';
    };

    const isNoise = (s) => {
      if (!s) return true;
      const lower = s.toLowerCase();
      return (
        s.length < 2 ||
        s.length > 20000 ||
        lower.includes('heartbeat') ||
        lower.includes('searched memories') ||
        lower.includes('预定任务') ||
        lower.includes('查看所有预定任务') ||
        lower.includes('登录或创建账户') ||
        lower.includes('手机号或邮箱') ||
        lower === '今天' ||
        lower === '聊天' ||
        lower === '邀请' ||
        lower === '已连接' ||
        lower === 'muse' ||
        lower === '+ 消息' ||
        lower === '消息' ||
        lower.includes('打开添加文件菜单') ||
        lower.includes('打开浏览器') ||
        lower.includes('任务已完成') ||
        lower.includes('打开预览') ||
        lower.includes('浏览器 已完成') ||
        lower === '添加文件' ||
        lower === '浏览器'
      );
    };

    const isInsideToolbarOrInput = (el) => {
      return Boolean(
        el.closest('button, nav, header, footer, textarea, input, [contenteditable="true"], [role="textbox"], [role="toolbar"], [role="menu"], [role="menubar"], [role="navigation"]')
      );
    };

    const extractCleanText = (el) => {
      const raw = (el.innerText || el.textContent || '').trim();
      if (!raw) return '';
      return raw
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line && !timeLineRegex.test(line))
        .join(' ');
    };

    const selectors = [
      '[data-message-id]',
      '[class*="message"]',
      '[class*="bubble"]',
      '[class*="markdown"]',
      '[class*="prose"]',
      'article',
      '[role="listitem"]'
    ];
    const rawNodes = Array.from(document.querySelectorAll(selectors.join(',')));

    const validNodes = [];
    for (const el of rawNodes) {
      if (isInsideToolbarOrInput(el)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 36 || rect.width > winW * 0.85) continue;
      if (rect.height < 18 || rect.height > 4000) continue;
      if (rect.left < 16 || rect.left > winW * 0.85) continue;
      const txt = extractCleanText(el);
      if (isNoise(txt)) continue;
      const timeStr = extractBubbleTime(el);
      validNodes.push({ el, txt, time: timeStr, bottom: rect.bottom, top: rect.top, area: rect.width * rect.height });
    }

    const leafBubbles = validNodes.filter((item) => {
      let containedOthers = 0;
      for (const other of validNodes) {
        if (other.el !== item.el && item.el.contains(other.el) && other.txt.length < item.txt.length * 0.85) {
          containedOthers += 1;
          if (containedOthers >= 2) return false;
        }
      }
      return true;
    });

    if (leafBubbles.length > 0) {
      leafBubbles.sort((a, b) => a.bottom - b.bottom || a.area - b.area);
      const uniqueFull = [];
      for (const item of leafBubbles) {
        if (uniqueFull.length === 0) {
          uniqueFull.push({ text: item.txt, time: item.time });
        } else {
          const prev = uniqueFull[uniqueFull.length - 1];
          if (item.txt.includes(prev.text.slice(0, 40))) {
            uniqueFull[uniqueFull.length - 1] = { text: item.txt, time: item.time || prev.time };
          } else if (!prev.text.includes(item.txt.slice(0, 40))) {
            uniqueFull.push({ text: item.txt, time: item.time });
          } else if (!prev.time && item.time) {
            prev.time = item.time;
          }
        }
      }
      const latestItem = uniqueFull[uniqueFull.length - 1];
      const recent5 = uniqueFull.slice(-5).map((it) => ({
        text: it.text.length > 600 ? it.text.slice(0, 600) + '…' : it.text,
        time: it.time || ''
      }));
      return {
        ok: true,
        needLogin: false,
        message: recent5[recent5.length - 1].text,
        messageTime: latestItem.time || '',
        fullMessage: latestItem.text,
        recent: recent5
      };
    }

    // 兜底抓取
    const fallbackItems = [];
    const divs = Array.from(document.querySelectorAll('p, div'));
    for (const el of divs) {
      if (el.children.length > 6 || isInsideToolbarOrInput(el)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 36 || rect.width > winW * 0.82) continue;
      if (rect.height < 18 || rect.height > 2000) continue;
      if (rect.left < 16 || rect.left > winW * 0.85) continue;
      const txt = extractCleanText(el);
      if (isNoise(txt)) continue;
      fallbackItems.push({ txt, time: extractBubbleTime(el), bottom: rect.bottom });
    }

    if (fallbackItems.length > 0) {
      fallbackItems.sort((a, b) => a.bottom - b.bottom);
      const uniqueFull = [];
      for (const item of fallbackItems) {
        const last = uniqueFull[uniqueFull.length - 1];
        if (!last || last.text !== item.txt) {
          uniqueFull.push({ text: item.txt, time: item.time });
        } else if (!last.time && item.time) {
          last.time = item.time;
        }
      }
      const latestItem = uniqueFull[uniqueFull.length - 1];
      const recent5 = uniqueFull.slice(-5).map((it) => ({
        text: it.text.length > 600 ? it.text.slice(0, 600) + '…' : it.text,
        time: it.time || ''
      }));
      return {
        ok: true,
        needLogin: false,
        message: recent5[recent5.length - 1].text,
        messageTime: latestItem.time || '',
        fullMessage: latestItem.text,
        recent: recent5
      };
    }

    return { ok: false, needLogin: false, message: '', messageTime: '', recent: [] };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

async function sendReplyInMusePage(replyText) {
  try {
    const bodyText = (document.body && document.body.innerText) || '';
    if (bodyText.includes('登录或创建账户') || bodyText.includes('手机号或邮箱')) {
      return { ok: false, needLogin: true, reason: '账号尚未登录' };
    }

    // 若页面被「继续生成生图 / Browser Login Attempted」详情抽屉遮挡，先自动尝试关闭
    try {
      const dialogs = Array.from(document.querySelectorAll('[role="dialog"], [aria-modal="true"], .modal'));
      for (const dlg of dialogs) {
        const dt = (dlg.innerText || '').trim();
        if (/Browser Login Attempted|Checked Browser Tabs|继续生成生图|子智能体/i.test(dt)) {
          const closeBtn = dlg.querySelector('button[aria-label*="Close" i], button[aria-label*="关闭"], button svg, button');
          if (closeBtn) {
            const btnEl = closeBtn.closest('button') || closeBtn;
            btnEl.click();
            await new Promise((r) => setTimeout(r, 250));
          }
        }
      }
    } catch (_) {}

    const collectEditable = (root, out = []) => {
      if (!root) return out;
      const nodes = root.querySelectorAll(
        'textarea, [contenteditable="true"], [contenteditable=""], [role="textbox"], input[type="text"], input:not([type])'
      );
      nodes.forEach((el) => {
        if (el.disabled || el.readOnly) return;
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') return;
        out.push(el);
      });
      const all = root.querySelectorAll('*');
      all.forEach((el) => {
        if (el.shadowRoot) collectEditable(el.shadowRoot, out);
      });
      return out;
    };

    let candidates = [];
    for (let attempt = 0; attempt < 15; attempt += 1) {
      candidates = collectEditable(document);
      if (candidates.length > 0) break;
      await new Promise((r) => setTimeout(r, 400));
    }

    if (candidates.length === 0) {
      return { ok: false, reason: '未检测到 Muse 输入框（页面未就绪或未进入聊天）' };
    }

    const scored = candidates.map((el) => {
      const rect = el.getBoundingClientRect();
      const hint = (
        (el.getAttribute('placeholder') || '') +
        ' ' +
        (el.getAttribute('aria-label') || '') +
        ' ' +
        (el.getAttribute('data-placeholder') || '')
      ).toLowerCase();

      let score = 0;
      if (hint.includes('消息') || hint.includes('message') || hint.includes('reply') || hint.includes('ask')) score += 100;
      if (el.tagName === 'TEXTAREA' || el.isContentEditable || el.getAttribute('role') === 'textbox') score += 40;
      if (rect.width > 120) score += 20;
      score += Math.min(rect.bottom / 20, 40);
      return { el, score };
    });

    scored.sort((a, b) => b.score - a.score);
    const inputEl = scored[0].el;

    const getInputVal = () => {
      if (inputEl.tagName === 'TEXTAREA' || inputEl.tagName === 'INPUT') {
        return (inputEl.value || '').trim();
      }
      return (inputEl.innerText || inputEl.textContent || '').trim();
    };

    const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
    const snippet = norm(replyText).slice(0, 24);

    const countInChatOutsideInput = () => {
      const full = norm(document.body ? document.body.innerText : '');
      const inp = norm(getInputVal());
      if (!snippet) return 0;
      let countFull = 0;
      let pos = 0;
      while ((pos = full.indexOf(snippet, pos)) !== -1) {
        countFull += 1;
        pos += snippet.length;
      }
      let countInp = 0;
      pos = 0;
      while (inp && (pos = inp.indexOf(snippet, pos)) !== -1) {
        countInp += 1;
        pos += snippet.length;
      }
      return Math.max(0, countFull - countInp);
    };

    const beforeCount = countInChatOutsideInput();

    const countSendingBadges = () => {
      const full = norm(document.body ? document.body.innerText : '');
      const m = full.match(/仍在发送中|正在发送中|Sending\.\.\.|发送失败|Failed to send/gi);
      return m ? m.length : 0;
    };

    const isLatestSnippetStuckSending = () => {
      const full = norm(document.body ? document.body.innerText : '');
      if (!snippet) return false;
      const lastIdx = full.lastIndexOf(snippet);
      if (lastIdx === -1) return false;
      const windowText = full.slice(Math.max(0, lastIdx - 30), Math.min(full.length, lastIdx + snippet.length + 140));
      return /仍在发送中|正在发送中|Sending\.\.\.|发送失败|Failed to send/i.test(windowText);
    };

    const beforeSendingCount = countSendingBadges();

    const fillInput = () => {
      inputEl.scrollIntoView({ block: 'center' });
      inputEl.focus();
      if (inputEl.tagName === 'TEXTAREA' || inputEl.tagName === 'INPUT') {
        const proto = inputEl.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (setter) setter.call(inputEl, replyText);
        else inputEl.value = replyText;
        inputEl.dispatchEvent(new InputEvent('input', { bubbles: true, data: replyText, inputType: 'insertText' }));
        inputEl.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        try {
          document.execCommand('selectAll', false, null);
          document.execCommand('insertText', false, replyText);
        } catch (_) {
          inputEl.textContent = replyText;
        }
        inputEl.dispatchEvent(new InputEvent('input', { bubbles: true, data: replyText, inputType: 'insertText' }));
      }
    };

    fillInput();
    await new Promise((r) => setTimeout(r, 200));

    // 校验 1：确认文字真的写进了输入框，没写进则重试一次
    if (!norm(getInputVal()).includes(snippet.slice(0, 10))) {
      fillInput();
      await new Promise((r) => setTimeout(r, 250));
      if (!norm(getInputVal()).includes(snippet.slice(0, 10))) {
        return { ok: false, reason: '未能将文字写入 Muse 输入框（请点重发或放大查看）' };
      }
    }

    const triggerSend = () => {
      const inputRect = inputEl.getBoundingClientRect();
      const buttons = Array.from(document.querySelectorAll('button')).filter((btn) => {
        if (btn.disabled) return false;
        const r = btn.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        const nearY = Math.abs(r.top - inputRect.top) < 90;
        const aria = (
          (btn.getAttribute('aria-label') || '') +
          ' ' +
          (btn.getAttribute('title') || '') +
          ' ' +
          (btn.textContent || '')
        ).toLowerCase();
        const isSendLike =
          btn.type === 'submit' ||
          aria.includes('send') ||
          aria.includes('发送') ||
          (nearY && r.left >= inputRect.left && r.left > inputRect.right - 140);
        return nearY && isSendLike;
      });

      if (buttons.length > 0) {
        buttons[buttons.length - 1].click();
      } else {
        ['keydown', 'keypress', 'keyup'].forEach((type) => {
          inputEl.dispatchEvent(
            new KeyboardEvent(type, {
              key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true
            })
          );
        });
      }
    };

    triggerSend();
    await new Promise((r) => setTimeout(r, 850));

    // 若输入框未清空或聊天区未出现，再补一次 Enter
    if (norm(getInputVal()).includes(snippet.slice(0, 10)) || countInChatOutsideInput() <= beforeCount) {
      inputEl.focus();
      ['keydown', 'keypress', 'keyup'].forEach((type) => {
        inputEl.dispatchEvent(
          new KeyboardEvent(type, {
            key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true
          })
        );
      });
      await new Promise((r) => setTimeout(r, 850));
    }

    // 校验 2：必须同时满足「输入框已清空」且「聊天记录中确实出现了刚发的内容」
    const stillInInput = norm(getInputVal()).includes(snippet.slice(0, 10));
    const afterCount = countInChatOutsideInput();

    if (stillInInput) {
      return { ok: false, reason: '未确认送达（消息仍留在输入框，请点重发）' };
    }
    if (afterCount <= beforeCount) {
      return { ok: false, reason: '未在聊天记录中检测到已发送消息（请点重发或放大查看）' };
    }

    // 校验 3：等待「仍在发送中」消失（最长 8 秒），绝不把断线假气泡误判为已送达
    let stuck = isLatestSnippetStuckSending() || countSendingBadges() > beforeSendingCount;
    if (stuck) {
      for (let waitStep = 0; waitStep < 16; waitStep += 1) {
        await new Promise((r) => setTimeout(r, 500));
        stuck = isLatestSnippetStuckSending() || countSendingBadges() > beforeSendingCount;
        if (!stuck) break;
      }
    }
    if (stuck) {
      return { ok: false, stuckSending: true, reason: '卡在「仍在发送中」（后台连接休眠或网络抖动）' };
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, reason: String(err) };
  }
}

/* ================= 抓消息 & 最新排序 ================= */
function pushRecentHistory(entityObj, text, timeStr) {
  entityObj.recentMessages = entityObj.recentMessages || [];
  const last = entityObj.recentMessages[entityObj.recentMessages.length - 1];
  if (!last || last.text !== text) {
    entityObj.recentMessages.push({ text, time: timeStr });
    if (entityObj.recentMessages.length > 5) {
      entityObj.recentMessages = entityObj.recentMessages.slice(-5);
    }
  }
}

function mergeRecentMessagesWithRealTimes(prevList, extractedRecent, isInitial, nowTime) {
  const prevTimeByText = new Map();
  (prevList || []).forEach((item) => {
    if (item && item.text && item.time && item.time !== '--:--') {
      prevTimeByText.set(item.text, item.time);
    }
  });

  const list = Array.isArray(extractedRecent) ? extractedRecent.slice(-5) : [];
  return list.map((rawItem, idx) => {
    const text = typeof rawItem === 'string' ? rawItem : String(rawItem?.text || '');
    const domTime = typeof rawItem === 'object' && rawItem?.time ? String(rawItem.time) : '';
    const isNewest = idx === list.length - 1;

    // 优先使用 Muse 网页上真实提取到的发送时间
    if (domTime) {
      return { text, time: domTime };
    }
    // 其次保留这条消息之前已记录的时间（绝不用唤醒/轮询时间覆盖旧消息）
    if (prevTimeByText.has(text)) {
      return { text, time: prevTimeByText.get(text) };
    }
    // 再次：仅当非首次唤醒加载且是刚到达的最新一条消息时，使用当前收到时间；历史旧消息若页面未标时间则显示「--:--」
    if (!isInitial && isNewest) {
      return { text, time: nowTime };
    }
    return { text, time: '--:--' };
  });
}

async function captureLatestForAccount(account, silent = true) {
  const entry = webviewMap.get(account.id);
  if (!entry || !entry.ready) return;

  try {
    const code = `(${scrapeMuseLatestMessageInPage.toString()})()`;
    const extracted = await entry.el.executeJavaScript(code, true);

    if (extracted && extracted.needLogin) {
      account.status = 'need-login';
      if (activeAccount && activeAccount.id === account.id) {
        captureStatusBadgeEl.textContent = '未登录 · 请粘贴 Cookie 或下方登录';
      }
      patchEntityRowDOM(account, false);
      return;
    }

    if (extracted && extracted.ok && extracted.message) {
      const nowTime = getNowTimeStr();
      const prevMsg = account.latestMessage || '';
      const isInitial = !prevMsg || prevMsg === '等待加载当天最新消息...';
      const isOwnEcho = prevMsg === `我：${extracted.message}`;
      const changed = prevMsg !== extracted.message;

      if (Array.isArray(extracted.recent) && extracted.recent.length > 0) {
        account.recentMessages = mergeRecentMessagesWithRealTimes(
          account.recentMessages,
          extracted.recent,
          isInitial,
          nowTime
        );
      }

      const newestRecent = account.recentMessages?.[account.recentMessages.length - 1];
      const realLatestTime = extracted.messageTime || (newestRecent && newestRecent.time !== '--:--' ? newestRecent.time : '');

      if (changed) {
        if (!isInitial && !isOwnEcho && (!activeAccount || activeAccount.id !== account.id)) {
          account.hasUnread = true;
        }
        account.latestMessage = extracted.message;
        account.latestTime = realLatestTime || nowTime;
        account.latestDate = getTodayKey();
        account.lastUpdatedTs = Date.now();
        entry.lastUsed = Date.now();
      } else if (realLatestTime && account.latestTime !== realLatestTime) {
        // 如果之前存的是唤醒时间，而现在抓到了 Muse 真实时间，自动修正过来
        account.latestTime = realLatestTime;
        await persist();
      }
      account.status = 'online';

      if (activeAccount && activeAccount.id === account.id) {
        captureStatusBadgeEl.textContent = `已同步 (${account.latestTime || nowTime})`;
      }
      if (changed) {
        await persist();
        if (state.settings.autoSyncToSheet) pushSingleAccountToSheet(account, true);
        if (!isInitial && !isOwnEcho) {
          const fullMsg = extracted.fullMessage || extracted.message;
          await evaluateReportLeaderForAccount(account, fullMsg);
          await evaluateAutoFollowUp(account, fullMsg);
          await evaluateChatGptBridgeForAccount(account, fullMsg);
          await evaluateFlowBridgeForAccount(account, fullMsg);
          await evaluateVideoKitBridgeForAccount(account, fullMsg);
        }
        if (state.settings.autoSortByLatest && currentView === 'commander') {
          renderCommanderFeed();
          return;
        }
      }
      patchEntityRowDOM(account, false);
    } else if (!silent) {
      showToast(`${account.name} 暂未匹配到新消息`);
    }
  } catch (_) {}
}

async function captureLatestForLeader(silent = true) {
  const entry = webviewMap.get(state.leader.id);
  if (!entry || !entry.ready) return;

  try {
    const code = `(${scrapeMuseLatestMessageInPage.toString()})()`;
    const extracted = await entry.el.executeJavaScript(code, true);

    if (extracted && extracted.needLogin) {
      state.leader.status = 'need-login';
      renderLeaderStatus();
      patchEntityRowDOM(state.leader, true);
      return;
    }

    if (extracted && extracted.ok && extracted.message) {
      const nowTime = getNowTimeStr();
      const prevMsg = state.leader.latestMessage || '';
      const isInitial = !prevMsg || prevMsg === '等待加载组长 Muse 消息...';
      const changed = prevMsg !== extracted.message;

      if (Array.isArray(extracted.recent) && extracted.recent.length > 0) {
        state.leader.recentMessages = mergeRecentMessagesWithRealTimes(
          state.leader.recentMessages,
          extracted.recent,
          isInitial,
          nowTime
        );
      }

      const newestRecent = state.leader.recentMessages?.[state.leader.recentMessages.length - 1];
      const realLatestTime = extracted.messageTime || (newestRecent && newestRecent.time !== '--:--' ? newestRecent.time : '');

      if (changed) {
        state.leader.latestMessage = extracted.message;
        state.leader.latestTime = realLatestTime || nowTime;
        state.leader.lastUpdatedTs = Date.now();
      } else if (realLatestTime && state.leader.latestTime !== realLatestTime) {
        state.leader.latestTime = realLatestTime;
        await persist();
      }
      state.leader.status = 'online';

      if (changed) {
        await persist();
        renderCmdPresetPills();
        if (currentView === 'commander') renderCommanderFeed();
        if (state.leader.autoForwardAI && extracted.message !== lastForwardedLeaderMsg) {
          await parseAndForwardLeaderAICommand(extracted.fullMessage || extracted.message, true);
        }
      }
      renderLeaderStatus();
      patchEntityRowDOM(state.leader, true);
    }
  } catch (err) {
    if (!silent) console.warn('抓取组长消息失败:', err);
  }
}

async function clearUnreadBorder(account) {
  if (!account || !account.hasUnread) return;
  account.hasUnread = false;
  await persist();
  patchEntityRowDOM(account, false);
}

async function togglePinItem(target) {
  if (!target) return;
  if (target.type === 'leader') {
    state.leader.pinned = !state.leader.pinned;
    await persist();
    renderCommanderFeed();
    showToast(state.leader.pinned ? '📌 已固定「组长 Muse」置顶' : '已取消「组长 Muse」置顶');
  } else if (target.type === 'account') {
    const acc = state.accounts.find((a) => a.id === target.id);
    if (!acc) return;
    acc.pinned = !acc.pinned;
    await persist();
    renderCommanderFeed();
    showToast(acc.pinned ? `📌 已固定「${acc.name}」置顶` : `已取消「${acc.name}」置顶`);
  }
}

async function sendDirectReplyToAccount(account, text, inputEl = null, btnEl = null, silentToast = false, isAutoFollowUp = false) {
  if (!isAutoFollowUp) {
    autoFollowUpCounter.set(account.id, 0);
  }
  const trimmed = (text || '').trim();
  if (!trimmed) return { ok: false, reason: '内容为空' };

  if (btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = '发送中...';
  }

  try {
    const entry = wakeSession(account.id, account.url, false);
    entry.lastUsed = Date.now();
    entry.sendingUntil = Date.now() + 30000;

    const waitWebviewReady = (wvEl, maxWaitMs = 8000, settleMs = 2200) =>
      new Promise((resolve) => {
        const timer = setTimeout(resolve, maxWaitMs);
        wvEl.addEventListener(
          'did-finish-load',
          () => {
            clearTimeout(timer);
            setTimeout(resolve, settleMs);
          },
          { once: true }
        );
      });

    if (!entry.ready) {
      if (!silentToast) showToast(`⚡ 按需唤醒 ${account.name} 中，请稍候...`);
      await waitWebviewReady(entry.el, 8000, 2200);
    }

    const code = `(${sendReplyInMusePage.toString()})(${JSON.stringify(trimmed)})`;
    let res = await entry.el.executeJavaScript(code, true);

    // 若检测到卡在「仍在发送中」，自动刷新页面重连 WebSocket，检查是否已送达；未送达则自动补发 1 次
    if (res && res.stuckSending) {
      if (!silentToast) showToast(`🔄 ${account.name} 卡在「仍在发送中」，正在自动刷新重连并补发...`, 3500);
      entry.ready = false;
      entry.sendingUntil = Date.now() + 35000;
      try {
        entry.el.reload();
      } catch (_) {}
      await waitWebviewReady(entry.el, 9000, 2600);

      // 刷新后先检查刚发的消息是否其实已经落库（避免重复发 2 条）
      const checkAfterReload = await entry.el.executeJavaScript(
        `(() => {
          const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
          const full = norm(document.body ? document.body.innerText : '');
          const snip = norm(${JSON.stringify(trimmed)}).slice(0, 24);
          if (!snip) return { alreadyDelivered: false };
          const idx = full.lastIndexOf(snip);
          if (idx === -1) return { alreadyDelivered: false };
          const tail = full.slice(Math.max(0, idx - 20), Math.min(full.length, idx + snip.length + 140));
          const stillStuck = /仍在发送中|正在发送中|Sending\.\.\.|发送失败|Failed to send/i.test(tail);
          return { alreadyDelivered: !stillStuck && idx > Math.max(0, full.length - 1200) };
        })()`,
        true
      ).catch(() => ({ alreadyDelivered: false }));

      if (checkAfterReload && checkAfterReload.alreadyDelivered) {
        res = { ok: true };
      } else {
        res = await entry.el.executeJavaScript(code, true);
      }
    }

    entry.sendingUntil = Date.now() + 20000;

    if (res && res.needLogin) {
      account.status = 'need-login';
      patchEntityRowDOM(account, false);
      if (!silentToast) showToast(`${account.name} 尚未登录，请点「放大查看」登录或导入 Cookie`);
      return { ok: false, reason: '未登录' };
    }

    if (res && res.ok) {
      if (inputEl) inputEl.value = '';
      const nowTime = getNowTimeStr();
      account.latestMessage = `我：${trimmed}`;
      account.latestTime = nowTime;
      account.latestDate = getTodayKey();
      account.lastUpdatedTs = Date.now();
      account.hasUnread = false;
      account.status = 'online';
      pushRecentHistory(account, `我：${trimmed}`, nowTime);
      await persist();
      if (state.settings.autoSortByLatest && currentView === 'commander') {
        renderCommanderFeed();
      } else {
        patchEntityRowDOM(account, false);
      }
      if (!silentToast) showToast(`已发送到 ${account.name}`);

      setTimeout(() => captureLatestForAccount(account, true), 3000);
      setTimeout(() => captureLatestForAccount(account, true), 8000);
      setTimeout(() => captureLatestForAccount(account, true), 15000);
      return { ok: true };
    } else {
      if (!silentToast) showToast(res?.reason || `发送失败，请点开 ${account.name} 检查`);
      return { ok: false, reason: res?.reason || '未找到输入框' };
    }
  } catch (err) {
    if (!silentToast) showToast(`发送异常：${err.message || err}`);
    return { ok: false, reason: String(err.message || err) };
  } finally {
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.textContent = btnEl.dataset.defaultText || '发送';
    }
  }
}

/* ================= 云端与表格推送 ================= */
async function sendCloudContextToAccountMuse(account, silent = false) {
  const eff = getEffectiveCloudForAccount(account);
  if (!eff.sheetUrl && !eff.driveFolderUrl) {
    if (!silent) showToast(`${account.name} 尚未配置 Google 表格或 Drive 链接`);
    return { ok: false, reason: '未配置云端链接' };
  }
  const msg = [
    `【${account.name} 云端与表格连接（${eff.sourceLabel}）】`,
    eff.sheetUrl ? `Google 表格：${eff.sheetUrl}` : '',
    eff.driveFolderUrl ? `Google Drive 云端目录：${eff.driveFolderUrl}` : '',
    '请基于以上云端文件与表格协作处理任务，并按要求记录进度。'
  ]
    .filter(Boolean)
    .join('\n');

  return await sendDirectReplyToAccount(account, msg, null, null, silent);
}

async function pushSingleAccountToSheet(account, silent = false) {
  const eff = getEffectiveCloudForAccount(account);
  if (!eff.appsScriptUrl) {
    if (!silent) showToast(`${account.name} 对应的方案未配置 Apps Script 桥接 URL`);
    return;
  }
  const res = await window.deskAPI.callAppsScript({
    url: eff.appsScriptUrl,
    action: 'sync_members',
    payload: {
      sheetUrl: eff.sheetUrl,
      driveFolderUrl: eff.driveFolderUrl,
      updatedAt: new Date().toISOString(),
      rows: [
        {
          id: account.id,
          name: account.name,
          group: getGroupName(account.groupId),
          status: account.status,
          latestMessage: account.latestMessage,
          latestTime: account.latestTime,
          latestDate: account.latestDate || getTodayKey()
        }
      ]
    }
  });
  if (res.ok) {
    account.cloud = account.cloud || { mode: 'auto' };
    account.cloud.lastSyncTime = `${getTodayKey()} ${getNowTimeStr()}`;
    await persist();
    if (!silent) showToast(`已推送「${account.name}」消息到表格`);
  } else if (!silent) {
    showToast(res.message || '推送失败');
  }
}

async function pushProfileGroupToSheet(profile) {
  const url = profile.appsScriptUrl || getDefaultCloudProfile().appsScriptUrl;
  if (!url) {
    showToast('该方案与默认方案均未填写 Apps Script URL');
    return;
  }
  const targets =
    profile.groupId === 'all'
      ? state.accounts
      : state.accounts.filter((a) => a.groupId === profile.groupId);
  const rows = targets.map((a) => ({
    id: a.id,
    name: a.name,
    group: getGroupName(a.groupId),
    status: a.status,
    latestMessage: a.latestMessage,
    latestTime: a.latestTime,
    latestDate: a.latestDate || getTodayKey()
  }));

  const res = await window.deskAPI.callAppsScript({
    url,
    action: 'sync_members',
    payload: {
      sheetUrl: profile.sheetUrl,
      driveFolderUrl: profile.driveFolderUrl,
      updatedAt: new Date().toISOString(),
      rows
    }
  });

  if (res.ok) {
    profile.lastSyncTime = `${getTodayKey()} ${getNowTimeStr()}`;
    await persist();
    renderCloudProfilesModal();
    showToast(`已将 ${targets.length} 名组员推送到「${profile.name}」`);
  } else {
    showToast(res.message || '推送失败');
  }
}

/* ================= 批量调度 & 组长 AI 拆任务 ================= */
function resolveTargetAccounts(scope, groupId, selectedSet) {
  if (scope === 'all') return [...state.accounts];
  if (scope === 'group') return state.accounts.filter((a) => a.groupId === groupId);
  return state.accounts.filter((a) => selectedSet.has(a.id));
}

async function dispatchToTargets(targets, text, logEl = null) {
  const trimmed = (text || '').trim();
  if (!trimmed) {
    showToast('请输入要发送的消息内容');
    return;
  }
  if (!targets.length) {
    showToast('请至少选择一个目标组员');
    return;
  }

  if (logEl) {
    logEl.classList.remove('hidden');
    logEl.innerHTML = `<div>正在向 ${targets.length} 个组员下发消息（含真送达校验）...</div>`;
    cmdRetryWrap.classList.add('hidden');
  }

  let okCount = 0;
  let failCount = 0;
  const failedList = [];

  const staggerSec = Math.max(0.5, Math.min(10, parseFloat(document.getElementById('cmdStaggerSecInput')?.value) || 1.8));
  const staggerMs = Math.round(staggerSec * 1000);

  for (let i = 0; i < targets.length; i += 1) {
    const acc = targets[i];
    if (i > 0) {
      await new Promise((r) => setTimeout(r, staggerMs));
    }
    let res = await sendDirectReplyToAccount(acc, trimmed, null, null, true);
    if (!res.ok && !res.needLogin) {
      await new Promise((r) => setTimeout(r, 1500));
      res = await sendDirectReplyToAccount(acc, trimmed, null, null, true);
    }
    if (res.ok) {
      okCount += 1;
    } else {
      failCount += 1;
      failedList.push(acc);
    }

    if (logEl) {
      const line = document.createElement('div');
      line.textContent = res.ok
        ? `✅ [${acc.name}] 已确认送达 (${getNowTimeStr()})`
        : `⚠️ [${acc.name}] 失败：${res.reason}`;
      logEl.appendChild(line);
      logEl.scrollTop = logEl.scrollHeight;
    }
  }

  if (logEl && failedList.length > 0) {
    lastFailedTargets = failedList;
    lastFailedText = trimmed;
    cmdRetryWrap.classList.remove('hidden');
    cmdRetryFailedBtn.textContent = `🔁 重发失败项 (${failedList.length})`;
  } else if (logEl) {
    lastFailedTargets = [];
    lastFailedText = '';
    cmdRetryWrap.classList.add('hidden');
  }

  showToast(`下发完成：已送达 ${okCount} 个，失败 ${failCount} 个`);
}

cmdRetryFailedBtn.addEventListener('click', async () => {
  if (!lastFailedTargets.length || !lastFailedText) return;
  const retryList = [...lastFailedTargets];
  const retryText = lastFailedText;
  await dispatchToTargets(retryList, retryText, cmdDispatchLog);
});

function renderCommPoolUI() {
  if (!commPoolStatusText || !commPoolList) return;
  const toLeaderCount = pendingReportsToLeader.length;
  const toMemberCount = pendingRepliesToMembers.length;

  if (toLeaderCount === 0 && toMemberCount === 0) {
    commPoolStatusText.textContent = '📭 沟通池空闲（待报组长 0 · 待回传组员 0）';
    commPoolList.innerHTML = `<div class="muted">暂无排队中的求助或待回传指令</div>`;
    return;
  }

  commPoolStatusText.textContent = `📬 沟通池排队中（待报组长 ${toLeaderCount} · 待回传组员 ${toMemberCount}）`;
  const rowsHtml = [];

  pendingReportsToLeader.forEach((item) => {
    rowsHtml.push(`
      <div class="comm-pool-item">
        <span><b>⬆️ 待报组长</b> [${escapeHtml(item.accountName)} · ${escapeHtml(item.timeStr)}]：${escapeHtml(item.issueBody.slice(0, 42))}</span>
        <span class="muted">缓冲排队</span>
      </div>
    `);
  });

  pendingRepliesToMembers.forEach((item) => {
    rowsHtml.push(`
      <div class="comm-pool-item is-reply">
        <span><b>⬇️ 待回传</b> [→ ${escapeHtml(item.targetLabel)} · ${escapeHtml(item.timeStr)}]：${escapeHtml(item.text.slice(0, 42))}</span>
        <span class="muted">${escapeHtml(item.status || '等待投递')}</span>
      </div>
    `);
  });

  commPoolList.innerHTML = rowsHtml.join('');
}

async function sendMessageToLeaderMuse(text, silentToast = false) {
  const trimmed = (text || '').trim();
  if (!trimmed) return { ok: false, reason: '内容为空' };

  try {
    const wasSleeping = !webviewMap.has(state.leader.id);
    const entry = wakeSession(state.leader.id, state.leader.url, true);
    entry.lastUsed = Date.now();
    if (currentView === 'leader') {
      mountLeaderWebview();
    }

    if (!entry.ready) {
      if (!silentToast) showToast('⚡ 组长 Muse 正在休眠，自动唤醒中...');
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 6500);
        entry.el.addEventListener(
          'did-finish-load',
          () => {
            clearTimeout(timer);
            setTimeout(resolve, 1400);
          },
          { once: true }
        );
      });
    } else if (wasSleeping) {
      await new Promise((r) => setTimeout(r, 800));
    }

    const code = `(${sendReplyInMusePage.toString()})(${JSON.stringify(trimmed)})`;
    const res = await entry.el.executeJavaScript(code, true);
    if (res && res.needLogin) {
      state.leader.status = 'need-login';
      renderLeaderStatus();
      patchEntityRowDOM(state.leader, true);
      return { ok: false, reason: '组长 Muse 尚未登录' };
    }
    if (res && res.ok) {
      const nowTime = getNowTimeStr();
      state.leader.latestMessage = `我：${trimmed}`;
      state.leader.latestTime = nowTime;
      state.leader.lastUpdatedTs = Date.now();
      state.leader.status = 'online';
      pushRecentHistory(state.leader, `我：${trimmed}`, nowTime);
      await persist();
      renderLeaderStatus();
      patchEntityRowDOM(state.leader, true);
      setTimeout(() => captureLatestForLeader(true), 4000);
      setTimeout(() => captureLatestForLeader(true), 10000);
      setTimeout(() => captureLatestForLeader(true), 18000);
      return { ok: true };
    }
    return { ok: false, reason: res?.reason || '发送给组长 Muse 失败' };
  } catch (err) {
    return { ok: false, reason: String(err.message || err) };
  }
}

async function flushReportPoolToLeader() {
  if (reportPoolFlushTimer) {
    clearTimeout(reportPoolFlushTimer);
    reportPoolFlushTimer = null;
  }
  if (isFlushingReportPool || pendingReportsToLeader.length === 0) return;

  isFlushingReportPool = true;
  const batch = pendingReportsToLeader.splice(0, pendingReportsToLeader.length);
  renderCommPoolUI();

  try {
    const namesList = batch.map((b) => `@${b.accountName}`).join('、');
    const itemsText = batch
      .map(
        (b, idx) =>
          `${idx + 1}. 【组员代号：${b.accountName} | 分组：${b.groupName} | 时间：${b.timeStr}】
   具体问题：${b.issueBody}`
      )
      .join('\n\n');

    // 每次提问尾部强注入：明确要求给出具体解决方法，并严格按 @组员代号: 具体解决方法 格式输出
    const mergedPrompt = [
      `【组员求助汇总（共 ${batch.length} 条）】`,
      itemsText,
      `---`,
      `【系统格式与裁定要求（务必严格遵守）】`,
      `1. 请针对以上每个组员的具体问题，直接给出可执行的具体解决方法或下一步操作指令（不要只做空泛安慰）。`,
      `2. 回复时必须严格按「@组员代号: 具体解决方法」的格式逐行输出（例如：@${batch[0].accountName}: 跳过报错文件，改用备用模板重新生成并继续下一步）。`,
      `3. 涉及组员代号（${namesList}）与冒号缺一不可，不要在指令后面写多余闲聊解释，系统将自动解析并回传给对应组员。`
    ].join('\n');

    const res = await sendMessageToLeaderMuse(mergedPrompt, true);
    if (res.ok) {
      const logLine = `✅ [${getNowTimeStr()}] 沟通池已合并转报 ${batch.length} 条求助给组长（${batch.map((b) => b.accountName).join(', ')}）`;
      appendApproverLog(logLine);
      if (leaderReportLogBox) {
        leaderReportLogBox.classList.remove('hidden');
        leaderReportLogBox.textContent = logLine;
      }
      showToast(`📨 已将沟通池 ${batch.length} 条求助合并发送给组长 Muse`, 3500);
    } else {
      // 发送失败则放回队列头部，避免丢失
      pendingReportsToLeader.unshift(...batch);
      const errLine = `❌ [${getNowTimeStr()}] 沟通池上报组长失败：${res.reason}`;
      appendApproverLog(errLine);
      if (leaderReportLogBox) {
        leaderReportLogBox.classList.remove('hidden');
        leaderReportLogBox.textContent = errLine;
      }
      showToast(errLine, 4200);
    }
  } finally {
    isFlushingReportPool = false;
    renderCommPoolUI();
  }
}

async function processPendingMemberRepliesQueue() {
  if (isDispatchingMemberReplies || pendingRepliesToMembers.length === 0) return;
  isDispatchingMemberReplies = true;

  try {
    while (pendingRepliesToMembers.length > 0) {
      const job = pendingRepliesToMembers[0];
      job.status = '正在唤醒/投递...';
      renderCommPoolUI();

      const targets = state.accounts.filter((a) => job.accountIds.includes(a.id));
      if (targets.length > 0) {
        await dispatchToTargets(targets, `[组长裁定与解决方法] ${job.text}`, null);
        targets.forEach((acc) => {
          waitingLeaderMemberIds.delete(acc.id);
          patchEntityRowDOM(acc, false);
        });
      }
      pendingRepliesToMembers.shift();
      renderCommPoolUI();
    }
  } finally {
    isDispatchingMemberReplies = false;
    renderCommPoolUI();
  }
}

async function evaluateReportLeaderForAccount(account, incomingMsg) {
  const cfg = state?.reportLeader;
  if (!cfg || cfg.enabled === false || !incomingMsg) return;
  if (incomingMsg.startsWith('我：') || incomingMsg.startsWith('[系统')) return;

  const tag = (cfg.triggerTag || '[报告组长]').trim();
  if (!tag || !incomingMsg.includes(tag)) return;

  const dedupeKey = `report:${account.id}:${incomingMsg}`;
  if (processedReportKeys.has(dedupeKey)) return;
  processedReportKeys.add(dedupeKey);

  // 单组员防刷屏冷却检查
  const cooldownMins = Math.max(1, Number(cfg.memberCooldownMinutes ?? 10));
  const lastReportTs = memberReportCooldownMap.get(account.id) || 0;
  const now = Date.now();
  if (lastReportTs > 0 && now - lastReportTs < cooldownMins * 60 * 1000) {
    const remainMin = Math.ceil((cooldownMins * 60 * 1000 - (now - lastReportTs)) / 60000);
    appendApproverLog(`⏳ [${account.name}] 触发「${tag}」，但在 ${cooldownMins} 分钟冷却期内（剩余约 ${remainMin} 分），已拦截防刷屏`);
    return;
  }
  memberReportCooldownMap.set(account.id, now);

  const idx = incomingMsg.indexOf(tag);
  const issueBody = incomingMsg.slice(idx + tag.length).trim() || incomingMsg.trim();
  const groupLabel = getGroupName(account.groupId);

  // 标记该组员处于「等待组长裁定」状态（轮巡休眠时保留活跃，且卡片显示橙色徽章）
  waitingLeaderMemberIds.add(account.id);
  patchEntityRowDOM(account, false);

  pendingReportsToLeader.push({
    id: `rep-${now}-${account.id}`,
    accountId: account.id,
    accountName: account.name,
    groupName: groupLabel,
    issueBody,
    timeStr: getNowTimeStr(),
    ts: now
  });
  renderCommPoolUI();

  const bufferSec = Math.max(0, Math.min(120, Number(cfg.poolBufferSeconds ?? 15)));
  appendApproverLog(`🆘 [${account.name}] 求助已进入沟通池（${bufferSec}秒缓冲聚合后上报组长）：${issueBody.slice(0, 40)}`);
  showToast(`🆘 [${account.name}] 已入沟通池，${bufferSec} 秒后自动合并转报组长...`, 3500);
  triggerSystemAlert(`🆘 组员求助入池 [${account.name}]`, issueBody.slice(0, 80), true);

  // 第一层默认静默（ackMember=false），不给组员发废话回执彻底杜绝来回客套死循环；若开启则发绝对静默系统命令
  if (cfg.ackMember === true) {
    const ackMsg =
      cfg.ackText || '[系统指令：问题已入队等待组长裁定，请立即停止输出，严禁回复本条，静默等待 @指令]';
    await sendDirectReplyToAccount(account, ackMsg, null, null, true, true);
  }

  if (bufferSec === 0) {
    await flushReportPoolToLeader();
  } else if (!reportPoolFlushTimer) {
    reportPoolFlushTimer = setTimeout(() => {
      reportPoolFlushTimer = null;
      flushReportPoolToLeader();
    }, bufferSec * 1000);
  }
}

commPoolFlushBtn.addEventListener('click', async () => {
  if (pendingReportsToLeader.length === 0) {
    showToast('当前沟通池没有待上报组长的求助');
    return;
  }
  await flushReportPoolToLeader();
});

commPoolClearBtn.addEventListener('click', () => {
  if (reportPoolFlushTimer) {
    clearTimeout(reportPoolFlushTimer);
    reportPoolFlushTimer = null;
  }
  pendingReportsToLeader.length = 0;
  pendingRepliesToMembers.length = 0;
  renderCommPoolUI();
  showToast('已清空沟通池待发队列');
});

leaderSaveReportCfgBtn.addEventListener('click', async () => {
  const bufVal = Math.max(0, Math.min(120, parseInt(reportPoolBufferInput.value, 10) || 0));
  const cdVal = Math.max(1, Math.min(120, parseInt(reportCooldownInput.value, 10) || 10));
  reportPoolBufferInput.value = String(bufVal);
  reportCooldownInput.value = String(cdVal);

  state.reportLeader = {
    ...(state.reportLeader || {}),
    enabled: reportLeaderEnabledToggle.checked,
    triggerTag: reportLeaderTagInput.value.trim() || '[报告组长]',
    poolBufferSeconds: bufVal,
    memberCooldownMinutes: cdVal,
    autoWakeLeader: true,
    ackMember: reportLeaderAckToggle.checked
  };
  await persist();
  showToast('🆘 沟通调度池设置已保存');
});

reportLeaderEnabledToggle.addEventListener('change', async () => {
  state.reportLeader = {
    ...(state.reportLeader || {}),
    enabled: reportLeaderEnabledToggle.checked
  };
  await persist();
  showToast(reportLeaderEnabledToggle.checked ? '已开启 [报告组长] 自动入池' : '已关闭 [报告组长] 自动入池');
});

leaderBroadcastReportRuleBtn.addEventListener('click', async () => {
  const tag = (reportLeaderTagInput.value || state.reportLeader?.triggerTag || '[报告组长]').trim() || '[报告组长]';
  const ruleMsg = [
    `【系统协作规范通知】`,
    `日常正常进度无需汇报；如果遇到卡住、报错、缺少素材或需要组长裁定的问题，请直接在回复中严格按以下格式输出一行：`,
    `${tag} 简要描述你遇到的具体问题和卡点`,
    `输出该行后请立即停止说话并静默等待，系统会自动转报组长并把「[组长裁定与解决方法]」回传给你。`
  ].join('\n');

  if (!state.accounts || state.accounts.length === 0) {
    showToast('当前没有组员');
    return;
  }
  showToast(`正在向全部 ${state.accounts.length} 名组员下发「${tag}」求助规范...`);
  await dispatchToTargets([...state.accounts], ruleMsg, null);
});

let lastRemindedBadFormatLeaderMsg = '';

async function parseAndForwardLeaderAICommand(messageText, isAuto = false) {
  if (!messageText) return;
  // 跳过我们自己发给组长的系统消息或提醒消息
  if (
    messageText.startsWith('我：') ||
    messageText.includes('【组员求助汇总') ||
    messageText.includes('【系统格式与裁定要求') ||
    messageText.includes('⚠️ 系统未识别到')
  ) {
    return;
  }

  // 容错正则解析：兼容 @A1: 内容、@A1：内容、[@A1]: 内容、@A1 内容（空格分隔）
  const regex = /\[?@([^\s:：\]]+)\]?\s*(?:[:：]|\s+)\s*([\s\S]+?)(?=(?:\s+\[?@[^\s:：\]]+\]?\s*(?:[:：]|\s+))|$)/g;
  const matches = [];
  let m;
  while ((m = regex.exec(messageText)) !== null) {
    const targetName = m[1].trim();
    const content = m[2].trim();
    if (targetName && content) {
      matches.push({ targetName, content });
    }
  }

  if (matches.length === 0) {
    if (!isAuto) {
      showToast('组长最新回复中未检测到 @目标: 内容 格式的指令');
    } else if (
      waitingLeaderMemberIds.size > 0 &&
      messageText.length > 8 &&
      lastRemindedBadFormatLeaderMsg !== messageText
    ) {
      // 兜底校验：当前有组员在等待裁定，但组长回复没带 @代号 格式时，自动追问纠正一次
      lastRemindedBadFormatLeaderMsg = messageText;
      const waitingNames = state.accounts
        .filter((a) => waitingLeaderMemberIds.has(a.id))
        .map((a) => `@${a.name}`)
        .join('、');
      const remindMsg = `⚠️ 系统未识别到「@组员代号: 具体解决方法」格式，无法自动回传给组员（当前等待裁定：${waitingNames || '相关组员'}）。请严格按「@组员代号: 具体解决方法」格式重新输出一次。`;
      appendApproverLog(`⚠️ 组长回复缺少 @代号 格式，已自动触发兜底格式提醒`);
      await sendMessageToLeaderMuse(remindMsg, true);
    }
    return;
  }

  lastForwardedLeaderMsg = messageText;
  const summaryLines = [];

  for (const cmd of matches) {
    let targets = [];
    if (cmd.targetName === '全部' || cmd.targetName === '所有人' || cmd.targetName.toLowerCase() === 'all') {
      targets = [...state.accounts];
    } else {
      const matchedGroup = state.groups.find((g) => g.name === cmd.targetName);
      if (matchedGroup) {
        targets = state.accounts.filter((a) => a.groupId === matchedGroup.id);
      } else {
        const matchedAcc = state.accounts.find(
          (a) => a.name.toLowerCase() === cmd.targetName.toLowerCase()
        );
        if (matchedAcc) targets = [matchedAcc];
      }
    }

    if (targets.length > 0) {
      pendingRepliesToMembers.push({
        id: `rep-back-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        targetLabel: cmd.targetName,
        accountIds: targets.map((t) => t.id),
        text: cmd.content,
        timeStr: getNowTimeStr(),
        status: '排队回传中'
      });
      summaryLines.push(`已入池回传「${cmd.targetName}」(${targets.length}人)：${cmd.content.slice(0, 36)}`);
    } else {
      summaryLines.push(`未找到目标「${cmd.targetName}」`);
    }
  }

  renderCommPoolUI();
  leaderAiCmdPreview.classList.remove('hidden');
  leaderAiCmdPreview.textContent = summaryLines.join(' | ');

  // 立即顺序投递回传队列（自动唤醒休眠组员）
  await processPendingMemberRepliesQueue();
}

/* ================= 渲染逻辑（支持最新自动排序 + 固定置顶 + 拖拽换位/换组） ================= */
function getFilteredAccounts() {
  let list =
    activeGroupId === 'all'
      ? [...state.accounts]
      : state.accounts.filter((a) => a.groupId === activeGroupId);

  if (quickFilter === 'pinned') {
    list = list.filter((a) => Boolean(a.pinned));
  } else if (quickFilter === 'unread') {
    list = list.filter((a) => Boolean(a.hasUnread));
  } else if (quickFilter === 'awake') {
    list = list.filter((a) => webviewMap.has(a.id));
  } else if (quickFilter === 'need-login') {
    list = list.filter((a) => a.status === 'need-login');
  }

  const q = searchQuery.trim().toLowerCase();
  if (q) {
    list = list.filter(
      (a) =>
        (a.name || '').toLowerCase().includes(q) ||
        (a.latestMessage || '').toLowerCase().includes(q)
    );
  }

  if (state.settings.autoSortByLatest !== false) {
    list.sort((a, b) => (b.lastUpdatedTs || 0) - (a.lastUpdatedTs || 0));
  }
  return list;
}

function locateMemberInCommander(acc) {
  if (!acc) return;
  if (quickFilter !== 'all' || searchQuery.trim()) {
    quickFilter = 'all';
    searchQuery = '';
    memberSearchInput.value = '';
    document.querySelectorAll('.filter-pill').forEach((b) => {
      b.classList.toggle('active', b.dataset.filter === 'all');
    });
  }
  if (activeGroupId !== 'all' && activeGroupId !== acc.groupId) {
    activeGroupId = acc.groupId;
  }
  if (currentView !== 'commander') {
    switchView('commander');
  } else {
    renderGroups();
    renderCommanderFeed();
  }

  requestAnimationFrame(() => {
    const row = document.querySelector(`.member-row[data-id="${CSS.escape(acc.id)}"]`);
    if (row) {
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      row.classList.remove('locate-flash');
      void row.offsetWidth;
      row.classList.add('locate-flash');
    }
  });
}

function renderGroups() {
  groupListEl.innerHTML = '';

  state.groups.forEach((group) => {
    const membersInGroup =
      group.id === 'all'
        ? state.accounts
        : state.accounts.filter((a) => a.groupId === group.id);

    const block = document.createElement('div');
    const isExpanded = group.id !== 'all' && expandedGroups.has(group.id);
    block.className = `group-block ${isExpanded ? 'expanded' : ''}`;

    const item = document.createElement('div');
    item.className = `group-item ${group.id === activeGroupId ? 'active' : ''}`;
    item.dataset.id = group.id;

    if (group.id !== 'all') {
      item.draggable = true;

      const chevron = document.createElement('span');
      chevron.className = 'group-chevron';
      chevron.textContent = '▶';
      chevron.title = '展开 / 收起组内组员';
      chevron.addEventListener('click', (e) => {
        e.stopPropagation();
        if (expandedGroups.has(group.id)) expandedGroups.delete(group.id);
        else expandedGroups.add(group.id);
        renderGroups();
      });
      item.appendChild(chevron);

      const handle = document.createElement('span');
      handle.className = 'drag-handle';
      handle.textContent = '⋮⋮';
      handle.title = '上下拖拽调整分组顺序';
      item.appendChild(handle);

      item.addEventListener('dragstart', (e) => {
        draggingGroupId = group.id;
        draggingAccountId = null;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', group.id);
      });
    }

    item.addEventListener('dragover', (e) => {
      if (draggingGroupId && draggingGroupId !== group.id && group.id !== 'all') {
        e.preventDefault();
        item.classList.add('drag-over');
      } else if (draggingAccountId && group.id !== 'all') {
        e.preventDefault();
        item.classList.add('drop-member-target');
      }
    });

    item.addEventListener('dragleave', () => {
      item.classList.remove('drag-over', 'drop-member-target');
    });

    item.addEventListener('drop', async (e) => {
      e.preventDefault();
      item.classList.remove('drag-over', 'drop-member-target');

      if (draggingGroupId && draggingGroupId !== group.id && group.id !== 'all') {
        const fromIdx = state.groups.findIndex((g) => g.id === draggingGroupId);
        const toIdx = state.groups.findIndex((g) => g.id === group.id);
        if (fromIdx > 0 && toIdx > 0) {
          const [moved] = state.groups.splice(fromIdx, 1);
          state.groups.splice(toIdx, 0, moved);
          await persist();
          renderGroups();
        }
        draggingGroupId = null;
        return;
      }

      if (draggingAccountId && group.id !== 'all') {
        const acc = state.accounts.find((a) => a.id === draggingAccountId);
        if (acc && acc.groupId !== group.id) {
          acc.groupId = group.id;
          await persist();
          fullRender();
          showToast(`已将「${acc.name}」移入「${group.name}」`);
        }
        draggingAccountId = null;
      }
    });

    item.addEventListener('dragend', () => {
      draggingGroupId = null;
      document
        .querySelectorAll('.group-item.drag-over, .group-item.drop-member-target')
        .forEach((el) => el.classList.remove('drag-over', 'drop-member-target'));
    });

    const labelSpan = document.createElement('span');
    labelSpan.className = 'group-label';
    labelSpan.textContent = group.name;

    const countSpan = document.createElement('span');
    countSpan.className = 'group-count';
    countSpan.textContent = String(membersInGroup.length);

    item.appendChild(labelSpan);
    item.appendChild(countSpan);

    item.addEventListener('click', () => {
      activeGroupId = group.id;
      if (group.id !== 'all') {
        expandedGroups.add(group.id);
      }
      if (currentView !== 'commander') switchView('commander');
      else {
        renderGroups();
        renderCommanderFeed();
      }
    });

    if (group.id !== 'all') {
      item.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        showContextMenu(e.clientX, e.clientY, { type: 'group', id: group.id });
      });
    }

    block.appendChild(item);

    if (group.id !== 'all' && membersInGroup.length > 0) {
      const subWrap = document.createElement('div');
      subWrap.className = 'group-submembers';
      membersInGroup.forEach((acc) => {
        const subItem = document.createElement('div');
        subItem.className = 'submember-item';
        const dotCls = acc.hasUnread
          ? 'unread'
          : acc.status === 'need-login'
            ? 'need-login'
            : webviewMap.has(acc.id)
              ? 'online'
              : '';
        subItem.innerHTML = `
          <span class="submember-dot ${dotCls}"></span>
          <span class="submember-name">${escapeHtml(acc.name)}</span>
        `;
        subItem.title = `点击定位到主界面「${acc.name}」`;
        subItem.addEventListener('click', (e) => {
          e.stopPropagation();
          locateMemberInCommander(acc);
        });
        subWrap.appendChild(subItem);
      });
      block.appendChild(subWrap);
    }

    groupListEl.appendChild(block);
  });

  const selectableGroups = state.groups.filter((g) => g.id !== 'all');
  const optionsHtml = selectableGroups
    .map((g) => `<option value="${g.id}">${escapeHtml(g.name)}</option>`)
    .join('');

  newAccountGroupEl.innerHTML = optionsHtml;
  cmdTargetGroupSelect.innerHTML = optionsHtml;
  batchImportGroupSelect.innerHTML = optionsHtml;
  cpGroupSelect.innerHTML = `<option value="all">全部组员（默认总表）</option>` + optionsHtml;
}


function cancelHoverHide() {
  if (hoverHideTimer) {
    clearTimeout(hoverHideTimer);
    hoverHideTimer = null;
  }
}

function scheduleHoverHide() {
  if (hoverShowTimer) {
    clearTimeout(hoverShowTimer);
    hoverShowTimer = null;
  }
  cancelHoverHide();
  hoverHideTimer = setTimeout(() => {
    hoverHistoryPopover.classList.add('hidden');
  }, 260);
}

hoverHistoryPopover.addEventListener('mouseenter', () => {
  cancelHoverHide();
});
hoverHistoryPopover.addEventListener('mouseleave', () => {
  scheduleHoverHide();
});

function showHoverHistoryPopover(acc, anchorEl) {
  cancelHoverHide();
  const hist = (acc.recentMessages || []).slice(-5);
  let bodyHtml = '';
  if (hist.length === 0) {
    bodyHtml = `<div class="muted">暂无更多历史消息，收到或发送消息后自动记录最近 5 条。</div>`;
  } else {
    bodyHtml = hist
      .map((h) => {
        const txt = String(h.text || '');
        const isMe = txt.startsWith('我：') || txt.startsWith('你：');
        return `
          <div class="hover-msg-bubble ${isMe ? 'from-me' : 'from-muse'}">
            <div class="hover-msg-meta">${isMe ? '我' : escapeHtml(acc.name)} · ${escapeHtml(h.time || '--:--')}</div>
            <div>${escapeHtml(txt)}</div>
          </div>
        `;
      })
      .join('');
  }

  hoverHistoryPopover.innerHTML = `
    <div class="hover-history-title">💬 ${escapeHtml(acc.name)} · 最新 ${hist.length || 0} 条消息预览（可移入上下滚动 / 复制）</div>
    ${bodyHtml}
  `;

  const rect = anchorEl.getBoundingClientRect();
  hoverHistoryPopover.classList.remove('hidden');
  const popH = hoverHistoryPopover.offsetHeight || 240;
  const popW = hoverHistoryPopover.offsetWidth || 460;
  const left = Math.max(12, Math.min(rect.left, window.innerWidth - popW - 16));
  // 紧贴触发区上方 4px，方便鼠标无缝滑入滚动
  const top = rect.top - popH - 4 > 12 ? rect.top - popH - 4 : Math.min(rect.bottom + 4, window.innerHeight - popH - 12);
  hoverHistoryPopover.style.left = `${left}px`;
  hoverHistoryPopover.style.top = `${top}px`;
  // 默认自动滚动到最底部，确保最新一条立刻可见
  hoverHistoryPopover.scrollTop = hoverHistoryPopover.scrollHeight;
}

function hideHoverHistoryPopover() {
  scheduleHoverHide();
}

function openPresetPopoverForInput(anchorBtn, inputEl) {
  const templates = state.templates || [];
  if (templates.length === 0) {
    showToast('暂无预设话术，可在「👑 组长 Muse」右侧面板添加');
    return;
  }
  presetPopover.innerHTML = '';
  templates.forEach((tpl) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `⚡ ${tpl.title}`;
    b.title = tpl.content;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      inputEl.value = tpl.content;
      inputEl.focus();
      presetPopover.classList.add('hidden');
    });
    presetPopover.appendChild(b);
  });

  const rect = anchorBtn.getBoundingClientRect();
  presetPopover.style.left = `${Math.min(rect.left, window.innerWidth - 220)}px`;
  presetPopover.style.top = `${Math.min(rect.bottom + 6, window.innerHeight - 220)}px`;
  presetPopover.classList.remove('hidden');
}

function buildLeaderPinRowElement() {
  const ldr = state.leader;
  const isAwake = webviewMap.has(ldr.id);
  const row = document.createElement('div');
  row.className = `member-row is-pinned ${isAwake ? '' : 'is-sleeping'}`;
  row.dataset.leader = 'true';

  const header = document.createElement('div');
  header.className = 'row-header';

  const identity = document.createElement('div');
  identity.className = 'row-identity';

  const avatar = document.createElement('div');
  avatar.className = 'avatar-circle leader-avatar';
  avatar.textContent = '长';

  const nameSpan = document.createElement('span');
  nameSpan.className = 'member-name';
  nameSpan.textContent = ldr.name || '组长 Muse';

  const pinTag = document.createElement('span');
  pinTag.className = 'pin-badge';
  pinTag.textContent = '📌 置顶';

  const statusInfo = getStatusPillInfo(ldr, isAwake);
  const statusPill = document.createElement('span');
  statusPill.className = `status-pill ${statusInfo.cls}`;
  statusPill.innerHTML = `<span class="status-dot"></span>${escapeHtml(statusInfo.text)}`;

  identity.appendChild(avatar);
  identity.appendChild(nameSpan);
  identity.appendChild(pinTag);
  identity.appendChild(statusPill);

  const actions = document.createElement('div');
  actions.className = 'row-actions';

  const unpinBtn = document.createElement('button');
  unpinBtn.type = 'button';
  unpinBtn.className = 'btn-ghost';
  unpinBtn.textContent = '取消置顶';
  unpinBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    togglePinItem({ type: 'leader' });
  });

  const wakeSleepBtn = document.createElement('button');
  wakeSleepBtn.type = 'button';
  wakeSleepBtn.className = isAwake ? 'btn-ghost wake-sleep-btn' : 'btn-secondary wake-sleep-btn';
  wakeSleepBtn.textContent = isAwake ? '💤 休眠' : '⚡ 唤醒';
  wakeSleepBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (webviewMap.has(ldr.id)) sleepSessionById(ldr.id);
    else {
      wakeSession(ldr.id, ldr.url, true);
      showToast('⚡ 正在唤醒组长 Muse...');
    }
  });

  const openLeaderBtn = document.createElement('button');
  openLeaderBtn.type = 'button';
  openLeaderBtn.className = 'btn-secondary';
  openLeaderBtn.textContent = '进入组长界面 ↗';
  openLeaderBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    switchView('leader');
  });

  actions.appendChild(unpinBtn);
  actions.appendChild(wakeSleepBtn);
  actions.appendChild(openLeaderBtn);

  header.appendChild(identity);
  header.appendChild(actions);

  const msgBox = document.createElement('div');
  msgBox.className = 'row-message-box';
  msgBox.addEventListener('click', () => switchView('leader'));
  msgBox.innerHTML = `
    <div class="row-msg-text">${escapeHtml(ldr.latestMessage || '等待加载组长 Muse 消息...')}</div>
    <div class="row-message-meta">
      <span class="row-msg-time">组长最新消息 · ${escapeHtml(ldr.latestTime || '--:--')}</span>
      <span>点击进入组长 Muse 统筹界面</span>
    </div>
  `;

  row.appendChild(header);
  row.appendChild(msgBox);
  row.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    showContextMenu(e.clientX, e.clientY, { type: 'leader', id: ldr.id });
  });

  return row;
}

function buildMemberRowElement(acc) {
  const isAwake = webviewMap.has(acc.id);
  const row = document.createElement('div');
  row.className = `member-row ${acc.pinned ? 'is-pinned' : ''} ${isAwake ? '' : 'is-sleeping'} ${acc.hasUnread ? 'has-unread' : ''}`;
  row.dataset.id = acc.id;
  row.draggable = true;

  row.addEventListener('dragstart', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      e.preventDefault();
      return;
    }
    draggingAccountId = acc.id;
    draggingGroupId = null;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', acc.id);
  });
  row.addEventListener('dragover', (e) => {
    if (!draggingAccountId || draggingAccountId === acc.id) return;
    e.preventDefault();
    row.classList.add('drag-over');
  });
  row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
  row.addEventListener('drop', async (e) => {
    e.preventDefault();
    row.classList.remove('drag-over');
    if (!draggingAccountId || draggingAccountId === acc.id) return;
    state.settings.autoSortByLatest = false;
    autoSortLatestToggle.checked = false;
    const fromIdx = state.accounts.findIndex((a) => a.id === draggingAccountId);
    const toIdx = state.accounts.findIndex((a) => a.id === acc.id);
    if (fromIdx >= 0 && toIdx >= 0) {
      const [moved] = state.accounts.splice(fromIdx, 1);
      state.accounts.splice(toIdx, 0, moved);
      await persist();
      renderCommanderFeed();
    }
    draggingAccountId = null;
  });
  row.addEventListener('dragend', () => {
    draggingAccountId = null;
    document
      .querySelectorAll('.member-row.drag-over, .group-item.drop-member-target')
      .forEach((el) => el.classList.remove('drag-over', 'drop-member-target'));
  });

  let vkHoverReadTimer = null;
  row.addEventListener('mouseenter', () => {
    if (!acc.hasUnread) return;
    if (vkHoverReadTimer) clearTimeout(vkHoverReadTimer);
    vkHoverReadTimer = setTimeout(() => {
      vkHoverReadTimer = null;
      if (acc.hasUnread) {
        clearUnreadBorder(acc);
      }
    }, 1000);
  });
  row.addEventListener('mouseleave', () => {
    if (vkHoverReadTimer) {
      clearTimeout(vkHoverReadTimer);
      vkHoverReadTimer = null;
    }
  });

  row.addEventListener('click', () => {
    if (vkHoverReadTimer) {
      clearTimeout(vkHoverReadTimer);
      vkHoverReadTimer = null;
    }
    if (acc.hasUnread) clearUnreadBorder(acc);
  });

  const header = document.createElement('div');
  header.className = 'row-header';

  const identity = document.createElement('div');
  identity.className = 'row-identity';

  const handle = document.createElement('span');
  handle.className = 'drag-handle';
  handle.textContent = '⋮⋮';
  handle.title = '上下拖拽排序，或拖入左侧分组换组';

  const avatar = document.createElement('div');
  avatar.className = 'avatar-circle';
  avatar.textContent = (acc.name || 'M').slice(0, 2).toUpperCase();

  const nameSpan = document.createElement('span');
  nameSpan.className = 'member-name';
  nameSpan.textContent = acc.name;

  identity.appendChild(handle);
  identity.appendChild(avatar);
  identity.appendChild(nameSpan);

  if (acc.pinned) {
    const pinBadge = document.createElement('span');
    pinBadge.className = 'pin-badge';
    pinBadge.textContent = '📌 置顶';
    identity.appendChild(pinBadge);
  }

  const waitBadge = document.createElement('span');
  waitBadge.className = `waiting-leader-badge ${waitingLeaderMemberIds.has(acc.id) ? '' : 'hidden'}`;
  waitBadge.textContent = '⏳ 等待组长裁定';
  identity.appendChild(waitBadge);

  const groupTag = document.createElement('span');
  groupTag.className = 'group-tag';
  groupTag.textContent = getGroupName(acc.groupId);

  const statusInfo = getStatusPillInfo(acc, isAwake);
  const statusPill = document.createElement('span');
  statusPill.className = `status-pill ${statusInfo.cls}`;
  statusPill.innerHTML = `<span class="status-dot"></span>${escapeHtml(statusInfo.text)}`;

  const linked = hasCloudConfigured(acc);
  const eff = getEffectiveCloudForAccount(acc);
  const cloudPill = document.createElement('span');
  cloudPill.className = `cloud-pill ${linked ? 'linked' : 'unlinked'}`;
  cloudPill.textContent = linked ? `☁️ ${eff.sourceLabel}` : '☁️ 未连云端';
  cloudPill.title = '点击配置该组员的 Google 云端与表格连接';
  cloudPill.addEventListener('click', (e) => {
    e.stopPropagation();
    openMemberCloudModal(acc);
  });

  identity.appendChild(groupTag);
  identity.appendChild(statusPill);
  identity.appendChild(cloudPill);

  const actions = document.createElement('div');
  actions.className = 'row-actions';

  const pinBtn = document.createElement('button');
  pinBtn.type = 'button';
  pinBtn.className = acc.pinned ? 'btn-secondary' : 'btn-ghost';
  pinBtn.textContent = acc.pinned ? '取消置顶' : '📌 置顶';
  pinBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    togglePinItem({ type: 'account', id: acc.id });
  });



  const wakeSleepBtn = document.createElement('button');
  wakeSleepBtn.type = 'button';
  wakeSleepBtn.className = isAwake ? 'btn-ghost wake-sleep-btn' : 'btn-secondary wake-sleep-btn';
  wakeSleepBtn.textContent = isAwake ? '💤 休眠' : '⚡ 唤醒';
  wakeSleepBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (webviewMap.has(acc.id)) sleepSessionById(acc.id);
    else {
      wakeSession(acc.id, acc.url, false);
      showToast(`⚡ 正在唤醒「${acc.name}」...`);
    }
  });

  const gptBtn = document.createElement('button');
  gptBtn.type = 'button';
  gptBtn.className = 'btn-ghost';
  gptBtn.textContent = '🎨 GPT';
  gptBtn.title = '打开该组员专属本地 ChatGPT 浏览器（支持导入 Cookie 自动生图）';
  gptBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openMemberChatGptModal(acc);
  });

  const flowBtn = document.createElement('button');
  flowBtn.type = 'button';
  flowBtn.className = 'btn-ghost flow-btn-accent';
  flowBtn.textContent = '🌊 Flow';
  flowBtn.title = '打开该组员专属 Google Flow 工作台（支持抓取 Flow 生图与 Flow 视频）';
  flowBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openMemberFlowModal(acc);
  });

  const cloudBtn = document.createElement('button');
  cloudBtn.type = 'button';
  cloudBtn.className = 'btn-ghost';
  cloudBtn.textContent = '☁️ 云端';
  cloudBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openMemberCloudModal(acc);
  });

  const syncBtn = document.createElement('button');
  syncBtn.type = 'button';
  syncBtn.className = 'btn-ghost';
  syncBtn.textContent = '⟳ 刷新';
  syncBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const entry = wakeSession(acc.id, acc.url, false);
    if (entry.ready) {
      await captureLatestForAccount(acc, false);
      showToast(`已刷新 ${acc.name} 最新消息`);
    } else {
      showToast(`⚡ 正在按需唤醒并同步 ${acc.name}...`);
    }
  });

  const expandBtn = document.createElement('button');
  expandBtn.type = 'button';
  expandBtn.className = 'btn-secondary';
  expandBtn.textContent = '放大查看 ↗';
  expandBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openAccountDetail(acc);
  });

  actions.appendChild(pinBtn);
  actions.appendChild(wakeSleepBtn);
  actions.appendChild(gptBtn);
  actions.appendChild(flowBtn);
  actions.appendChild(cloudBtn);
  actions.appendChild(syncBtn);
  actions.appendChild(expandBtn);

  header.appendChild(identity);
  header.appendChild(actions);

  const isPlaceholder = !acc.latestMessage || acc.latestMessage === '等待加载当天最新消息...';
  const msgBox = document.createElement('div');
  msgBox.className = `row-message-box ${isPlaceholder ? 'is-placeholder' : ''}`;
  msgBox.addEventListener('click', (e) => {
    e.stopPropagation();
    clearUnreadBorder(acc);
    openAccountDetail(acc);
  });

  const msgText = document.createElement('div');
  msgText.className = 'row-msg-text';
  msgText.textContent = acc.latestMessage || '等待加载当天最新消息...';

  const msgMeta = document.createElement('div');
  msgMeta.className = 'row-message-meta';
  msgMeta.innerHTML = `
    <span class="row-msg-time hover-trigger" title="悬停预览最新5条消息">当天最新消息 · ${escapeHtml(acc.latestTime || '--:--')}</span>
    <span class="row-msg-hint">${isAwake ? '点击消息区放大查看完整对话' : '休眠中（点击消息或发消息将自动唤醒）'}</span>
  `;

  const hoverTriggerEl = msgMeta.querySelector('.hover-trigger');
  hoverTriggerEl.addEventListener('mouseenter', () => {
    if (hoverShowTimer) clearTimeout(hoverShowTimer);
    hoverShowTimer = setTimeout(() => {
      showHoverHistoryPopover(acc, hoverTriggerEl);
    }, 180);
  });
  hoverTriggerEl.addEventListener('mouseleave', () => {
    hideHoverHistoryPopover();
  });

  msgBox.appendChild(msgText);
  msgBox.appendChild(msgMeta);

  const replyBar = document.createElement('div');
  replyBar.className = 'row-reply-bar';

  const replyInput = document.createElement('input');
  replyInput.type = 'text';
  replyInput.placeholder = `直接回复 ${acc.name}...（休眠时发送将自动按需唤醒）`;
  replyInput.addEventListener('focus', () => clearUnreadBorder(acc));
  replyInput.addEventListener('click', (e) => {
    e.stopPropagation();
    clearUnreadBorder(acc);
  });

  const presetBtn = document.createElement('button');
  presetBtn.type = 'button';
  presetBtn.className = 'btn-ghost preset-trigger-btn';
  presetBtn.textContent = '⚡ 预设';
  presetBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openPresetPopoverForInput(presetBtn, replyInput);
  });

  const replyBtn = document.createElement('button');
  replyBtn.type = 'button';
  replyBtn.className = 'btn-primary';
  replyBtn.textContent = '发送';
  replyBtn.dataset.defaultText = '发送';
  replyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    sendDirectReplyToAccount(acc, replyInput.value, replyInput, replyBtn);
  });

  replyInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      sendDirectReplyToAccount(acc, replyInput.value, replyInput, replyBtn);
    }
  });

  replyBar.appendChild(replyInput);
  replyBar.appendChild(presetBtn);
  replyBar.appendChild(replyBtn);

  row.appendChild(header);
  row.appendChild(msgBox);
  row.appendChild(replyBar);

  row.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    showContextMenu(e.clientX, e.clientY, { type: 'account', id: acc.id });
  });

  return row;
}

function renderMemberChips() {
  cmdMemberPicker.innerHTML = '';
  state.accounts.forEach((acc) => {
    const chip = document.createElement('div');
    chip.className = `chip-item ${cmdSelectedIds.has(acc.id) ? 'selected' : ''}`;
    chip.textContent = `${acc.name} (${getGroupName(acc.groupId)})`;
    chip.addEventListener('click', () => {
      if (cmdSelectedIds.has(acc.id)) cmdSelectedIds.delete(acc.id);
      else cmdSelectedIds.add(acc.id);
      renderMemberChips();
    });
    cmdMemberPicker.appendChild(chip);
  });
}

function renderCommanderFeed() {
  cmdGroupPicker.classList.toggle('hidden', cmdScope !== 'group');
  cmdMemberPicker.classList.toggle('hidden', cmdScope !== 'individual');
  if (cmdScope === 'individual') renderMemberChips();

  autoSortLatestToggle.checked = state.settings.autoSortByLatest !== false;
  currentGroupTitleEl.textContent = `🎯 总指挥中心 · ${getGroupName(activeGroupId)}`;
  updateSummaryCounters();

  const filtered = getFilteredAccounts();
  const pinnedMembers = filtered.filter((a) => Boolean(a.pinned));
  const normalMembers = filtered.filter((a) => !a.pinned);
  const showLeaderPin = Boolean(state.leader.pinned) && quickFilter !== 'unread' && quickFilter !== 'need-login';

  pinnedFeedList.innerHTML = '';
  if (showLeaderPin) {
    pinnedFeedList.appendChild(buildLeaderPinRowElement());
  }
  pinnedMembers.forEach((acc) => {
    pinnedFeedList.appendChild(buildMemberRowElement(acc));
  });
  pinnedSectionWrap.classList.toggle('hidden', !showLeaderPin && pinnedMembers.length === 0);

  commanderFeedList.innerHTML = '';
  if (normalMembers.length === 0 && pinnedMembers.length === 0) {
    commanderFeedList.innerHTML = `<div class="muted" style="padding: 20px;">当前筛选条件下暂无组员。</div>`;
    return;
  }
  normalMembers.forEach((acc) => commanderFeedList.appendChild(buildMemberRowElement(acc)));
}

function renderLeaderStatus() {
  const isAwake = webviewMap.has(state.leader.id);
  const info = getStatusPillInfo(state.leader, isAwake);
  leaderStatusPill.className = `status-pill ${info.cls}`;
  leaderStatusPill.innerHTML = `<span class="status-dot"></span>${escapeHtml(info.text)}`;
  leaderWakeSleepBtn.textContent = isAwake ? '💤 休眠组长' : '⚡ 唤醒组长';
}


function renderCmdPresetPills() {
  cmdPresetPills.innerHTML = '';
  (state.templates || []).forEach((tpl) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cmd-preset-pill';
    btn.textContent = `⚡ ${tpl.title}`;
    btn.title = tpl.content;
    btn.addEventListener('click', () => {
      cmdMessageInput.value = tpl.content;
      cmdMessageInput.focus();
    });
    cmdPresetPills.appendChild(btn);
  });
}

cmdAddPresetBtn.addEventListener('click', () => {
  qpTitleInput.value = '';
  qpContentInput.value = '';
  quickPresetModal.classList.remove('hidden');
  setTimeout(() => qpTitleInput.focus(), 20);
});
qpCancelBtn.addEventListener('click', () => quickPresetModal.classList.add('hidden'));
qpConfirmBtn.addEventListener('click', async () => {
  const title = qpTitleInput.value.trim();
  const content = qpContentInput.value.trim();
  if (!title || !content) {
    showToast('请填写预设名称和正文');
    return;
  }
  state.templates = state.templates || [];
  state.templates.push({ id: `tpl-${Date.now()}`, title, content });
  await persist();
  renderCmdPresetPills();
  renderTemplates();
  quickPresetModal.classList.add('hidden');
  showToast(`已新增快捷预设「${title}」`);
});

function renderTemplates() {
  templateListEl.innerHTML = '';
  (state.templates || []).forEach((tpl) => {
    const div = document.createElement('div');
    div.className = 'template-item';
    div.innerHTML = `
      <div class="template-item-top">
        <strong>${escapeHtml(tpl.title)}</strong>
        <button type="button" class="btn-ghost xs-btn del-tpl-btn" title="删除预设">✕</button>
      </div>
      <div class="template-item-body">${escapeHtml(tpl.content)}</div>
      <div class="template-item-actions">
        <button type="button" class="btn-secondary xs-btn send-leader-tpl">发给组长</button>
        <button type="button" class="btn-ghost xs-btn fill-cmd-tpl">填入指挥群发框</button>
      </div>
    `;
    div.querySelector('.del-tpl-btn').addEventListener('click', async () => {
      state.templates = state.templates.filter((x) => x.id !== tpl.id);
      await persist();
      renderTemplates();
      renderCmdPresetPills();
    });
    div.querySelector('.send-leader-tpl').addEventListener('click', async () => {
      mountLeaderWebview();
      const entry = webviewMap.get(state.leader.id);
      if (!entry || !entry.ready) {
        showToast('组长 Muse 正在唤醒加载，请稍候再点');
        return;
      }
      const code = `(${sendReplyInMusePage.toString()})(${JSON.stringify(tpl.content)})`;
      const res = await entry.el.executeJavaScript(code, true);
      showToast(res?.ok ? `已发送预设「${tpl.title}」给组长 Muse` : res?.reason || '发送失败');
    });
    div.querySelector('.fill-cmd-tpl').addEventListener('click', () => {
      cmdMessageInput.value = tpl.content;
      switchView('commander');
      cmdMessageInput.focus();
      showToast(`已将预设「${tpl.title}」填入总指挥下发框`);
    });
    templateListEl.appendChild(div);
  });
}

function renderLeaderPanel() {
  renderLeaderStatus();
  leaderAutoForwardToggle.checked = Boolean(state.leader.autoForwardAI);
  const rCfg = state.reportLeader || {};
  reportLeaderEnabledToggle.checked = rCfg.enabled !== false;
  reportLeaderTagInput.value = rCfg.triggerTag || '[报告组长]';
  reportPoolBufferInput.value = String(rCfg.poolBufferSeconds ?? 15);
  reportCooldownInput.value = String(rCfg.memberCooldownMinutes ?? 10);
  reportLeaderAckToggle.checked = Boolean(rCfg.ackMember ?? false);
  renderCommPoolUI();
  renderTemplates();
}

function fullRender() {
  renderGroups();
  if (currentView === 'commander') renderCommanderFeed();
  else renderLeaderPanel();
  updateSummaryCounters();
}

autoSortLatestToggle.addEventListener('change', async () => {
  state.settings.autoSortByLatest = autoSortLatestToggle.checked;
  await persist();
  renderCommanderFeed();
  showToast(state.settings.autoSortByLatest ? '已开启最新消息自动排最前' : '已切换为手动排序');
});

/* ================= 快捷搜索与过滤条 ================= */
memberSearchInput.addEventListener('input', () => {
  searchQuery = memberSearchInput.value;
  renderCommanderFeed();
});

document.querySelectorAll('.filter-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    quickFilter = btn.dataset.filter;
    renderCommanderFeed();
  });
});

/* ================= 自动审批 & 触发词自动跟进弹窗 ================= */
tabApApproval.addEventListener('click', () => {
  tabApApproval.classList.add('active');
  tabApFollowUp.classList.remove('active');
  paneApApproval.classList.remove('hidden');
  paneApFollowUp.classList.add('hidden');
});

tabApFollowUp.addEventListener('click', () => {
  tabApFollowUp.classList.add('active');
  tabApApproval.classList.remove('active');
  paneApFollowUp.classList.remove('hidden');
  paneApApproval.classList.add('hidden');
});

function renderFollowUpRules() {
  fuRulesList.innerHTML = '';
  const rules = state.followUp?.rules || [];
  if (rules.length === 0) {
    fuRulesList.innerHTML = `<div class="muted">暂无触发词规则，可在下方添加。</div>`;
    return;
  }
  rules.forEach((r) => {
    const div = document.createElement('div');
    div.className = 'template-item';
    div.innerHTML = `
      <div class="template-item-top">
        <strong>触发词：${escapeHtml(r.keywords)}</strong>
        <button type="button" class="btn-ghost xs-btn del-fu-btn">✕</button>
      </div>
      <div class="template-item-body">自动回复：${escapeHtml(r.reply)}</div>
    `;
    div.querySelector('.del-fu-btn').addEventListener('click', async () => {
      state.followUp.rules = state.followUp.rules.filter((x) => x.id !== r.id);
      await persist();
      renderFollowUpRules();
    });
    fuRulesList.appendChild(div);
  });
}

function renderScopeChips(containerEl, scopeVal, selectedGroupsSet, selectedAccountsSet) {
  containerEl.innerHTML = '';
  if (scopeVal === 'all') {
    containerEl.classList.add('hidden');
    return;
  }
  containerEl.classList.remove('hidden');
  if (scopeVal === 'group') {
    state.groups
      .filter((g) => g.id !== 'all')
      .forEach((g) => {
        const chip = document.createElement('div');
        chip.className = `chip-item ${selectedGroupsSet.has(g.id) ? 'selected' : ''}`;
        chip.textContent = g.name;
        chip.addEventListener('click', () => {
          if (selectedGroupsSet.has(g.id)) selectedGroupsSet.delete(g.id);
          else selectedGroupsSet.add(g.id);
          renderScopeChips(containerEl, scopeVal, selectedGroupsSet, selectedAccountsSet);
        });
        containerEl.appendChild(chip);
      });
  } else if (scopeVal === 'individual') {
    state.accounts.forEach((acc) => {
      const chip = document.createElement('div');
      chip.className = `chip-item ${selectedAccountsSet.has(acc.id) ? 'selected' : ''}`;
      chip.textContent = `${acc.name} (${getGroupName(acc.groupId)})`;
      chip.addEventListener('click', () => {
        if (selectedAccountsSet.has(acc.id)) selectedAccountsSet.delete(acc.id);
        else selectedAccountsSet.add(acc.id);
        renderScopeChips(containerEl, scopeVal, selectedGroupsSet, selectedAccountsSet);
      });
      containerEl.appendChild(chip);
    });
  }
}

apScopeSelect.addEventListener('change', () => {
  renderScopeChips(apScopeChipsWrap, apScopeSelect.value, apScopeSelectedGroups, apScopeSelectedAccounts);
});
fuScopeSelect.addEventListener('change', () => {
  renderScopeChips(fuScopeChipsWrap, fuScopeSelect.value, fuScopeSelectedGroups, fuScopeSelectedAccounts);
});

function openApproverModal() {
  const ap = state.approver;
  apEnabledToggle.checked = Boolean(ap.enabled);
  apDriveBasicToggle.checked = ap.approveDriveBasic !== false;
  apSheetsToggle.checked = ap.approveSheets !== false;
  apAuthLoginToggle.checked = ap.approveAuthLogin !== false;
  apThirdPartyToggle.checked = Boolean(ap.approveThirdParty);
  apDeleteToggle.checked = Boolean(ap.approveDelete);
  apNotifyMuseToggle.checked = Boolean(ap.notifyMuseOnBlock);
  apDebugLogToggle.checked = Boolean(ap.debugLogSkipped);
  apCustomBtnKeywordsInput.value =
    ap.customButtonKeywords ||
    '允许,同意,批准,确认,确认上传,允许上传,始终允许,继续,allow,approve,confirm,continue';
  apWhitelistInput.value = (ap.whitelist || []).join('\n');
  apBlacklistInput.value = (ap.blacklist || []).join('\n');

  apScopeSelectedGroups.clear();
  (ap.scopeGroupIds || []).forEach((id) => apScopeSelectedGroups.add(id));
  apScopeSelectedAccounts.clear();
  (ap.scopeAccountIds || []).forEach((id) => apScopeSelectedAccounts.add(id));
  apScopeSelect.value = ap.scope || 'all';
  renderScopeChips(apScopeChipsWrap, apScopeSelect.value, apScopeSelectedGroups, apScopeSelectedAccounts);

  const fu = state.followUp;
  fuEnabledToggle.checked = Boolean(fu.enabled);
  fuMaxRepliesInput.value = String(fu.maxRepliesPerChat || 3);
  fuFallbackInput.value = fu.fallbackReply || '';

  fuScopeSelectedGroups.clear();
  (fu.scopeGroupIds || []).forEach((id) => fuScopeSelectedGroups.add(id));
  fuScopeSelectedAccounts.clear();
  (fu.scopeAccountIds || []).forEach((id) => fuScopeSelectedAccounts.add(id));
  fuScopeSelect.value = fu.scope || 'all';
  renderScopeChips(fuScopeChipsWrap, fuScopeSelect.value, fuScopeSelectedGroups, fuScopeSelectedAccounts);

  renderFollowUpRules();

  approverLogList.innerHTML = approverLogs.length
    ? approverLogs.map((l) => `<div>${escapeHtml(l)}</div>`).join('')
    : '暂无记录';
  approverModal.classList.remove('hidden');
}

openApproverBtn.addEventListener('click', openApproverModal);
leaderApproverBtn.addEventListener('click', openApproverModal);
apCancelBtn.addEventListener('click', () => approverModal.classList.add('hidden'));
apClearLogBtn.addEventListener('click', () => {
  approverLogs.length = 0;
  approverLogList.textContent = '暂无记录';
});

addFuRuleBtn.addEventListener('click', async () => {
  const kws = newFuKeywords.value.trim();
  const rep = newFuReply.value.trim();
  if (!kws || !rep) {
    showToast('请填写触发词和自动回复内容');
    return;
  }
  state.followUp.rules.push({ id: `fu-${Date.now()}`, keywords: kws, reply: rep });
  newFuKeywords.value = '';
  newFuReply.value = '';
  await persist();
  renderFollowUpRules();
  showToast('已添加自动跟进规则');
});

apSaveBtn.addEventListener('click', async () => {
  const prevBlacklist = (state.approver?.blacklist || []).map((d) => String(d).trim().toLowerCase()).filter(Boolean);
  const nextBlacklist = apBlacklistInput.value
    .split(/\r?\n/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const removedFromBlacklist = prevBlacklist.filter((d) => !nextBlacklist.includes(d));
  if (removedFromBlacklist.length > 0) {
    const confirmed = confirm(
      `⚠️ 安全二次确认：你正在从黑名单移出以下域名：\n${removedFromBlacklist.join(', ')}\n\n确定要移出黑名单并保存吗？`
    );
    if (!confirmed) return;
  }

  state.approver = {
    enabled: apEnabledToggle.checked,
    approveDriveBasic: apDriveBasicToggle.checked,
    approveSheets: apSheetsToggle.checked,
    approveAuthLogin: apAuthLoginToggle.checked,
    approveThirdParty: apThirdPartyToggle.checked,
    approveDelete: apDeleteToggle.checked,
    notifyMuseOnBlock: apNotifyMuseToggle.checked,
    debugLogSkipped: apDebugLogToggle.checked,
    customButtonKeywords:
      apCustomBtnKeywordsInput.value.trim() ||
      '允许,同意,批准,确认,确认上传,允许上传,始终允许,继续,allow,approve,confirm,continue',
    scope: apScopeSelect.value || 'all',
    scopeGroupIds: Array.from(apScopeSelectedGroups),
    scopeAccountIds: Array.from(apScopeSelectedAccounts),
    whitelist: apWhitelistInput.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
    blacklist: nextBlacklist
  };
  state.followUp = {
    ...state.followUp,
    enabled: fuEnabledToggle.checked,
    maxRepliesPerChat: Math.max(1, Math.min(20, parseInt(fuMaxRepliesInput.value, 10) || 3)),
    scope: fuScopeSelect.value || 'all',
    scopeGroupIds: Array.from(fuScopeSelectedGroups),
    scopeAccountIds: Array.from(fuScopeSelectedAccounts),
    fallbackReply: fuFallbackInput.value.trim()
  };
  await persist();
  approverModal.classList.add('hidden');
  showToast('🛡️ 自动审批与跟进规则已保存并生效');
});

/* ================= 多套云端与表格方案库弹窗 ================= */
function resetCloudProfileForm() {
  editingCloudProfileId = null;
  cpNameInput.value = '';
  cpGroupSelect.value = 'all';
  cpSheetInput.value = '';
  cpDriveInput.value = '';
  cpScriptInput.value = '';
  cpSaveProfileBtn.textContent = '添加为新方案';
}

function renderCloudProfilesModal() {
  shareLeaderGoogleToggle.checked = state.settings.shareLeaderGoogleForViewer !== false;
  cloudAutoSyncToggle.checked = Boolean(state.settings.autoSyncToSheet);
  cloudProfilesList.innerHTML = '';

  state.cloudProfiles.forEach((p) => {
    const card = document.createElement('div');
    card.className = 'cp-card';
    card.innerHTML = `
      <div class="cp-card-top">
        <div>
          <strong>${escapeHtml(p.name)}</strong>
          <span class="group-tag" style="margin-left:6px;">适用：${escapeHtml(getGroupName(p.groupId))}</span>
        </div>
        <div class="cp-card-actions">
          <button type="button" class="btn-secondary xs-btn cp-push-btn">⬆️ 推送该组到表格</button>
          <button type="button" class="btn-ghost xs-btn cp-edit-btn">编辑</button>
          ${state.cloudProfiles.length > 1 ? '<button type="button" class="btn-danger xs-btn cp-del-btn">删除</button>' : ''}
        </div>
      </div>
      <div class="cp-card-meta">
        <div>表格：${p.sheetUrl ? escapeHtml(p.sheetUrl) : '未填写'}</div>
        <div>云端：${p.driveFolderUrl ? escapeHtml(p.driveFolderUrl) : '未填写'}</div>
        <div>同步：${p.lastSyncTime || '尚未同步'}</div>
      </div>
    `;

    card.querySelector('.cp-push-btn').addEventListener('click', () => pushProfileGroupToSheet(p));
    card.querySelector('.cp-edit-btn').addEventListener('click', () => {
      editingCloudProfileId = p.id;
      cpNameInput.value = p.name;
      cpGroupSelect.value = p.groupId || 'all';
      cpSheetInput.value = p.sheetUrl || '';
      cpDriveInput.value = p.driveFolderUrl || '';
      cpScriptInput.value = p.appsScriptUrl || '';
      cpSaveProfileBtn.textContent = '保存修改';
    });
    const delBtn = card.querySelector('.cp-del-btn');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        state.cloudProfiles = state.cloudProfiles.filter((x) => x.id !== p.id);
        await persist();
        renderCloudProfilesModal();
        state.accounts.forEach((a) => patchEntityRowDOM(a, false));
        showToast(`已删除方案「${p.name}」`);
      });
    }
    cloudProfilesList.appendChild(card);
  });
}

function openGlobalCloudModal() {
  renderGroups();
  resetCloudProfileForm();
  renderCloudProfilesModal();
  globalCloudModal.classList.remove('hidden');
}

openGlobalCloudBtn.addEventListener('click', openGlobalCloudModal);
leaderCloudSettingsBtn.addEventListener('click', openGlobalCloudModal);
globalCloudCancelBtn.addEventListener('click', () => globalCloudModal.classList.add('hidden'));
cpResetFormBtn.addEventListener('click', resetCloudProfileForm);

shareLeaderGoogleToggle.addEventListener('change', async () => {
  state.settings.shareLeaderGoogleForViewer = shareLeaderGoogleToggle.checked;
  await persist();
  showToast(
    state.settings.shareLeaderGoogleForViewer
      ? '已开启：云端/表格大屏窗统一共用组长谷歌账号'
      : '已关闭：各组员使用各自独立谷歌会话'
  );
});

cloudAutoSyncToggle.addEventListener('change', async () => {
  state.settings.autoSyncToSheet = cloudAutoSyncToggle.checked;
  await persist();
  showToast(state.settings.autoSyncToSheet ? '已开启新消息自动推送到对应表格' : '已关闭自动推送');
});

cpSaveProfileBtn.addEventListener('click', async () => {
  const name = cpNameInput.value.trim();
  if (!name) {
    showToast('请填写方案名称（如：A组表格）');
    return;
  }
  const payload = {
    name,
    groupId: cpGroupSelect.value || 'all',
    sheetUrl: cpSheetInput.value.trim(),
    driveFolderUrl: cpDriveInput.value.trim(),
    appsScriptUrl: cpScriptInput.value.trim()
  };

  if (editingCloudProfileId) {
    const idx = state.cloudProfiles.findIndex((p) => p.id === editingCloudProfileId);
    if (idx >= 0) state.cloudProfiles[idx] = { ...state.cloudProfiles[idx], ...payload };
    showToast(`已更新方案「${name}」`);
  } else {
    state.cloudProfiles.push({ id: `cp-${Date.now()}`, ...payload, lastSyncTime: '' });
    showToast(`已添加方案「${name}」`);
  }

  await persist();
  resetCloudProfileForm();
  renderCloudProfilesModal();
  state.accounts.forEach((a) => patchEntityRowDOM(a, false));
});

/* ================= 配置一键导出/导入备份 ================= */
openBackupBtn.addEventListener('click', () => backupModal.classList.remove('hidden'));
backupCloseBtn.addEventListener('click', () => backupModal.classList.add('hidden'));

exportBackupBtn.addEventListener('click', async () => {
  const res = await window.deskAPI.exportBackup(state);
  if (res.ok) showToast(`配置备份已导出：${res.filePath}`, 4000);
});

importBackupBtn.addEventListener('click', async () => {
  const res = await window.deskAPI.importBackup();
  if (res.ok && res.state) {
    const ids = Array.from(webviewMap.keys());
    ids.forEach((id) => sleepSessionById(id, true));
    state = res.state;
    maxActiveInput.value = String(getMaxActiveSessions());
    applyThemeAndDecor();
    fullRender();
    backupModal.classList.add('hidden');
    showToast('配置已成功从备份恢复！');
  } else if (res.message) {
    showToast(res.message, 4000);
  }
});

/* ================= 组员专属云端配置弹窗 ================= */
function updateMemberCloudModalPreview() {
  if (!editingCloudAccount) return;
  const mode = mcModeSelect.value;
  mcProfilePickerWrap.classList.toggle('hidden', mode !== 'profile');
  mcCustomFields.classList.toggle('hidden', mode !== 'custom');

  const tempAcc = {
    ...editingCloudAccount,
    cloud: {
      mode,
      profileId: mcProfileSelect.value,
      sheetUrl: mcSheetUrl.value.trim(),
      driveFolderUrl: mcDriveUrl.value.trim(),
      appsScriptUrl: mcAppsScriptUrl.value.trim()
    }
  };
  const eff = getEffectiveCloudForAccount(tempAcc);
  mcEffectivePreview.innerHTML = `
    <div><b>当前生效方案：</b>${escapeHtml(eff.sourceLabel)}</div>
    <div><b>Google 表格：</b>${eff.sheetUrl ? escapeHtml(eff.sheetUrl) : '<span style="color:#94a3b8">未设置</span>'}</div>
    <div><b>Google 云端：</b>${eff.driveFolderUrl ? escapeHtml(eff.driveFolderUrl) : '<span style="color:#94a3b8">未设置</span>'}</div>
  `;
}

function openMemberCloudModal(acc) {
  editingCloudAccount = acc;
  acc.cloud = acc.cloud || { mode: 'auto', profileId: '', sheetUrl: '', driveFolderUrl: '', appsScriptUrl: '' };
  memberCloudTitle.textContent = `☁️ 「${acc.name}」专属 Google 云端与表格连接`;

  mcProfileSelect.innerHTML = state.cloudProfiles
    .map((p) => `<option value="${p.id}">${escapeHtml(p.name)}（${escapeHtml(getGroupName(p.groupId))}）</option>`)
    .join('');

  mcModeSelect.value = acc.cloud.mode || 'auto';
  if (acc.cloud.profileId) mcProfileSelect.value = acc.cloud.profileId;
  mcSheetUrl.value = acc.cloud.sheetUrl || '';
  mcDriveUrl.value = acc.cloud.driveFolderUrl || '';
  mcAppsScriptUrl.value = acc.cloud.appsScriptUrl || '';
  updateMemberCloudModalPreview();
  memberCloudModal.classList.remove('hidden');
}

mcModeSelect.addEventListener('change', updateMemberCloudModalPreview);
mcProfileSelect.addEventListener('change', updateMemberCloudModalPreview);
mcSheetUrl.addEventListener('input', updateMemberCloudModalPreview);
mcDriveUrl.addEventListener('input', updateMemberCloudModalPreview);
mcAppsScriptUrl.addEventListener('input', updateMemberCloudModalPreview);

mcCancelBtn.addEventListener('click', () => {
  memberCloudModal.classList.add('hidden');
  editingCloudAccount = null;
});

async function saveEditingMemberCloud() {
  if (!editingCloudAccount) return;
  editingCloudAccount.cloud = {
    ...(editingCloudAccount.cloud || {}),
    mode: mcModeSelect.value,
    profileId: mcProfileSelect.value,
    sheetUrl: mcSheetUrl.value.trim(),
    driveFolderUrl: mcDriveUrl.value.trim(),
    appsScriptUrl: mcAppsScriptUrl.value.trim()
  };
  await persist();
  patchEntityRowDOM(editingCloudAccount, false);
}

mcSaveBtn.addEventListener('click', async () => {
  await saveEditingMemberCloud();
  memberCloudModal.classList.add('hidden');
  showToast(`已保存「${editingCloudAccount.name}」的云端配置`);
  editingCloudAccount = null;
});

mcSendToMuseBtn.addEventListener('click', async () => {
  await saveEditingMemberCloud();
  const acc = editingCloudAccount;
  const res = await sendCloudContextToAccountMuse(acc, false);
  if (res.ok) {
    memberCloudModal.classList.add('hidden');
    editingCloudAccount = null;
  }
});

mcPushRowBtn.addEventListener('click', async () => {
  await saveEditingMemberCloud();
  await pushSingleAccountToSheet(editingCloudAccount, false);
});

/* ================= 放大弹窗 & Cookie 免登录 ================= */
async function openAccountDetail(account) {
  activeAccount = account;
  if (account.hasUnread) await clearUnreadBorder(account);

  const partition = getPartitionForAccount(account.id);
  modalTitleEl.textContent = `${account.name} - 放大查看`;
  modalPartitionEl.textContent = `独立会话: ${partition}`;
  captureStatusBadgeEl.textContent =
    account.status === 'online' ? `已同步 (${account.latestTime})` : '正在唤醒连接...';
  quickReplyInputEl.value = '';

  const entry = wakeSession(account.id, account.url, false);
  entry.lastUsed = Date.now();
  webviewHostEl.innerHTML = '';
  webviewHostEl.appendChild(entry.el);
  detailModalEl.classList.remove('hidden');

  if (entry.ready) captureLatestForAccount(account, true);
}

function closeAccountDetail() {
  if (activeAccount) {
    const entry = webviewMap.get(activeAccount.id);
    if (entry && entry.el) webviewPoolEl.appendChild(entry.el);
    patchEntityRowDOM(activeAccount, false);
  }
  activeAccount = null;
  detailModalEl.classList.add('hidden');
}

function openCookieImportModal(title, partitionName, webviewEl) {
  cookieTargetPartition = partitionName;
  cookieTargetWebview = webviewEl;
  cookieModalTitle.textContent = `🍪 为「${title}」粘贴 Cookie JSON 免登录`;
  const hintEl = cookieModal.querySelector('.hint-text');
  if (hintEl) {
    if (partitionName && partitionName.startsWith('persist:flow')) {
      hintEl.innerHTML =
        '在 Chrome 登录 Google 账号并打开 <code>labs.google/fx/tools/flow</code> 进入创作界面后，用 Cookie-Editor 点击 <b>Export → JSON</b> 粘贴到下方即可免登录（也可导入后点击页面里的「使用 Google Flow 创建」按钮自动静默登录）。';
    } else if (partitionName && partitionName.startsWith('persist:chatgpt')) {
      hintEl.innerHTML =
        '在 Chrome 打开已登录的 <code>chatgpt.com</code>，用 Cookie-Editor 扩展点击 <b>Export → JSON</b>，粘贴到下方即可免登录且永久保存。';
    } else {
      hintEl.innerHTML =
        '在 Chrome 打开已登录的 <code>muse.ai</code>，用 Cookie-Editor 扩展点击 <b>Export → JSON</b>，粘贴到下方即可直接写入该账号独立会话，免重新登录且永久保存。';
    }
  }
  cookieJsonInput.value = '';
  cookieModal.classList.remove('hidden');
  setTimeout(() => cookieJsonInput.focus(), 30);
}

cookieCancelBtn.addEventListener('click', () => cookieModal.classList.add('hidden'));
cookieConfirmBtn.addEventListener('click', async () => {
  const raw = cookieJsonInput.value.trim();
  if (!raw) {
    showToast('请先粘贴 Cookie JSON 内容');
    return;
  }
  const res = await window.deskAPI.importCookiesJson({
    partitionName: cookieTargetPartition,
    cookiesJson: raw
  });
  showToast(res.message || '导入处理完成', 4000);
  if (res.ok) {
    cookieModal.classList.add('hidden');
    if (cookieTargetWebview) {
      if (cookieTargetPartition && cookieTargetPartition.startsWith('persist:flow')) {
        const flowUrl = (state?.flowBridge?.flowUrl || 'https://labs.google/fx/tools/flow').trim() || 'https://labs.google/fx/tools/flow';
        try {
          cookieTargetWebview.loadURL(flowUrl);
        } catch (_) {
          cookieTargetWebview.reload();
        }
      } else {
        cookieTargetWebview.reload();
      }
    }
  }
});

/* ================= 批量导入 Chrome 名单 ================= */
batchImportChromeBtn.addEventListener('click', async () => {
  const res = await window.deskAPI.listChromeProfiles();
  batchChromeList.innerHTML = '';
  const profiles = res.profiles || [];
  if (profiles.length === 0) {
    batchChromeList.innerHTML = `<div class="muted">未在默认路径检测到 Chrome 用户配置。</div>`;
  } else {
    profiles.forEach((p) => {
      const label = document.createElement('label');
      label.className = 'batch-row';
      label.innerHTML = `
        <input type="checkbox" value="${escapeHtml(p.dirName)}" data-name="${escapeHtml(p.shortName)}" />
        <span>${escapeHtml(p.displayName)}</span>
      `;
      batchChromeList.appendChild(label);
    });
  }
  batchChromeModal.classList.remove('hidden');
});

batchChromeCancelBtn.addEventListener('click', () => batchChromeModal.classList.add('hidden'));
batchChromeConfirmBtn.addEventListener('click', async () => {
  const checked = Array.from(batchChromeList.querySelectorAll('input[type="checkbox"]:checked'));
  if (checked.length === 0) {
    showToast('请先勾选至少一个 Chrome 用户');
    return;
  }
  const groupId = batchImportGroupSelect.value || state.groups.find((g) => g.id !== 'all')?.id || 'ops-a';
  const baseTs = Date.now();
  checked.forEach((cb, i) => {
    state.accounts.push({
      id: `member-${baseTs}-${i}`,
      name: cb.dataset.name || cb.value,
      groupId,
      url: 'https://muse.ai',
      latestMessage: '等待加载当天最新消息...',
      recentMessages: [],
      latestTime: '--:--',
      latestDate: '',
      lastUpdatedTs: baseTs + i,
      pinned: false,
      hasUnread: false,
      status: 'sleeping',
      cloud: { mode: 'auto', profileId: '', sheetUrl: '', driveFolderUrl: '', appsScriptUrl: '', lastSyncTime: '' }
    });
  });
  await persist();
  batchChromeModal.classList.add('hidden');
  fullRender();
  showToast(`已导入 ${checked.length} 名组员（最新导入自动排在最前）`);
});

/* ================= 右键菜单与重命名 ================= */
function hideContextMenu() {
  contextMenuEl.classList.add('hidden');
  presetPopover.classList.add('hidden');
}

function showContextMenu(x, y, target) {
  contextTarget = target;
  const isAccount = target.type === 'account';
  const isLeader = target.type === 'leader';
  const canPin = isAccount || isLeader;

  ctxPinBtnEl.style.display = canPin ? 'block' : 'none';
  if (isLeader) {
    ctxPinBtnEl.textContent = state.leader.pinned ? '取消组长置顶' : '📌 固定组长置顶';
  } else if (isAccount) {
    const acc = state.accounts.find((a) => a.id === target.id);
    ctxPinBtnEl.textContent = acc?.pinned ? '取消固定置顶' : '📌 固定置顶';
  }

  ctxRenameBtnEl.style.display = isLeader ? 'none' : 'block';
  ctxWakeSleepBtnEl.style.display = canPin ? 'block' : 'none';
  ctxCloudBtnEl.style.display = isAccount ? 'block' : 'none';
  ctxDeleteBtnEl.style.display = isLeader ? 'none' : 'block';

  if (canPin) {
    ctxWakeSleepBtnEl.textContent = webviewMap.has(target.id) ? '💤 休眠' : '⚡ 唤醒';
  }
  contextMenuEl.style.left = `${x}px`;
  contextMenuEl.style.top = `${y}px`;
  contextMenuEl.classList.remove('hidden');
}

document.addEventListener('click', () => hideContextMenu());

function openRenameDialog(target) {
  contextTarget = target;
  if (target.type === 'group') {
    const g = state.groups.find((x) => x.id === target.id);
    if (!g) return;
    renameDialogTitleEl.textContent = '重命名分组';
    renameDialogInputEl.value = g.name;
  } else if (target.type === 'account') {
    const a = state.accounts.find((x) => x.id === target.id);
    if (!a) return;
    renameDialogTitleEl.textContent = '重命名组员';
    renameDialogInputEl.value = a.name;
  }
  renameModalEl.classList.remove('hidden');
  setTimeout(() => {
    renameDialogInputEl.focus();
    renameDialogInputEl.select();
  }, 20);
}

ctxPinBtnEl.addEventListener('click', (e) => {
  e.stopPropagation();
  const t = contextTarget;
  hideContextMenu();
  if (t) togglePinItem(t);
});

ctxRenameBtnEl.addEventListener('click', (e) => {
  e.stopPropagation();
  const t = contextTarget;
  hideContextMenu();
  if (t) openRenameDialog(t);
});

ctxWakeSleepBtnEl.addEventListener('click', (e) => {
  e.stopPropagation();
  const t = contextTarget;
  hideContextMenu();
  if (!t) return;
  if (t.type === 'leader') {
    if (webviewMap.has(state.leader.id)) sleepSessionById(state.leader.id);
    else mountLeaderWebview();
  } else if (t.type === 'account') {
    const acc = state.accounts.find((a) => a.id === t.id);
    if (!acc) return;
    if (webviewMap.has(acc.id)) sleepSessionById(acc.id);
    else wakeSession(acc.id, acc.url, false);
  }
});

ctxCloudBtnEl.addEventListener('click', (e) => {
  e.stopPropagation();
  const t = contextTarget;
  hideContextMenu();
  if (t && t.type === 'account') {
    const acc = state.accounts.find((a) => a.id === t.id);
    if (acc) openMemberCloudModal(acc);
  }
});

ctxDeleteBtnEl.addEventListener('click', async (e) => {
  e.stopPropagation();
  const target = contextTarget;
  hideContextMenu();
  if (!target) return;

  if (target.type === 'group') {
    const g = state.groups.find((x) => x.id === target.id);
    if (!g || g.id === 'all') return;
    state.groups = state.groups.filter((x) => x.id !== target.id);
    const fallback = state.groups.find((x) => x.id !== 'all')?.id || 'all';
    state.accounts.forEach((a) => {
      if (a.groupId === target.id) a.groupId = fallback;
    });
    if (activeGroupId === target.id) activeGroupId = 'all';
    await persist();
    fullRender();
    showToast(`已删除分组「${g.name}」`);
  } else if (target.type === 'account') {
    const acc = state.accounts.find((a) => a.id === target.id);
    if (!acc) return;
    sleepSessionById(acc.id, true);
    state.accounts = state.accounts.filter((a) => a.id !== target.id);
    await persist();
    fullRender();
    showToast(`已移除组员「${acc.name}」`);
  }
});

renameCancelBtnEl.addEventListener('click', () => {
  renameModalEl.classList.add('hidden');
  contextTarget = null;
});

async function confirmRename() {
  if (!contextTarget) return;
  const trimmed = renameDialogInputEl.value.trim();
  if (!trimmed) return;
  if (contextTarget.type === 'group') {
    const g = state.groups.find((x) => x.id === contextTarget.id);
    if (g) g.name = trimmed;
  } else {
    const a = state.accounts.find((x) => x.id === contextTarget.id);
    if (a) {
      a.name = trimmed;
      if (activeAccount && activeAccount.id === a.id) modalTitleEl.textContent = `${a.name} - 放大查看`;
    }
  }
  await persist();
  renameModalEl.classList.add('hidden');
  contextTarget = null;
  fullRender();
  showToast(`已重命名为「${trimmed}」`);
}

renameConfirmBtnEl.addEventListener('click', confirmRename);
renameDialogInputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') confirmRename();
  if (e.key === 'Escape') renameModalEl.classList.add('hidden');
});

/* ================= 各类按钮事件 ================= */
maxActiveInput.addEventListener('change', async () => {
  const val = Math.max(1, Math.min(30, parseInt(maxActiveInput.value, 10) || 5));
  maxActiveInput.value = String(val);
  state.settings.maxActiveSessions = val;
  await persist();
  while (webviewMap.size > val) {
    const prevSize = webviewMap.size;
    evictLruIfNeeded('__shrink__');
    if (webviewMap.size === prevSize) break;
  }
  updateSummaryCounters();
  showToast(`同时唤醒上限已设为 ${val} 个会话`);
});

wakeCurrentGroupBtn.addEventListener('click', () => {
  const list = getFilteredAccounts();
  const limit = getMaxActiveSessions();
  const toWake = list.slice(0, limit);
  toWake.forEach((acc) => wakeSession(acc.id, acc.url, false));
  showToast(
    list.length > limit
      ? `已按上限(${limit})唤醒当前分组前 ${toWake.length} 名组员`
      : `已唤醒当前分组 ${toWake.length} 名组员`
  );
});

sleepAllBtn.addEventListener('click', () => {
  const ids = Array.from(webviewMap.keys());
  ids.forEach((id) => sleepSessionById(id, true));
  showToast(`💤 已休眠全部 ${ids.length} 个活跃会话，内存已释放`);
});

clearCacheBtn.addEventListener('click', async () => {
  clearCacheBtn.disabled = true;
  clearCacheBtn.textContent = '🧹 正在清理...';
  try {
    const partitions = ['persist:muse_viewer_shared'];
    if (state?.leader?.id) partitions.push(getPartitionForAccount(state.leader.id));
    (state?.accounts || []).forEach((a) => {
      partitions.push(getPartitionForAccount(a.id));
      partitions.push(getChatGptPartition(a.id));
    });
    (state?.accounts || []).forEach((a) => {
      partitions.push(getFlowPartition(a.id));
    });
    (state?.chatgptBridge?.pool || []).forEach((p) => {
      partitions.push(getPoolPartition(p.id));
    });
    (state?.flowBridge?.pool || []).forEach((p) => {
      partitions.push(getFlowPoolPartition(p.id));
    });
    const res = await window.deskAPI.clearWebCache(partitions);
    if (res && res.ok) {
      showToast(`🧹 已清理 ${res.clearedCount} 个会话的网页缓存（释放约 ${res.freedMB} MB），所有账号登录态均已保留！`, 4200);
    } else {
      showToast(res?.message || '清理缓存失败', 3600);
    }
  } catch (err) {
    showToast(`清理异常：${err.message || err}`, 3600);
  } finally {
    clearCacheBtn.disabled = false;
    clearCacheBtn.textContent = '🧹 清理网页缓存（不掉登录）';
  }
});

broadcastCloudBtn.addEventListener('click', async () => {
  const list = getFilteredAccounts();
  const targets = list.filter((a) => hasCloudConfigured(a));
  if (targets.length === 0) {
    showToast('当前分组尚无已配置云端/表格链接的组员，请先点「☁️ 云端与表格库」');
    return;
  }
  showToast(`正在向 ${targets.length} 名组员的 Muse 发送各自的云端与表格链接...`);
  let ok = 0;
  for (const acc of targets) {
    const res = await sendCloudContextToAccountMuse(acc, true);
    if (res.ok) ok += 1;
  }
  showToast(`云端/表格链接下发完成：成功 ${ok} / ${targets.length}`);
});

addGroupBtnEl.addEventListener('click', async () => {
  const name = newGroupInputEl.value.trim();
  if (!name) return;
  state.groups.push({ id: `grp-${Date.now()}`, name });
  newGroupInputEl.value = '';
  await persist();
  fullRender();
  showToast(`已添加分组「${name}」`);
});

addAccountBtnEl.addEventListener('click', async () => {
  const name = newAccountNameEl.value.trim();
  const groupId = newAccountGroupEl.value || state.groups.find((g) => g.id !== 'all')?.id || 'ops-a';
  if (!name) return;

  const nowTs = Date.now();
  state.accounts.push({
    id: `member-${nowTs}`,
    name,
    groupId,
    url: 'https://muse.ai',
    latestMessage: '等待加载当天最新消息...',
    recentMessages: [],
    latestTime: '--:--',
    latestDate: '',
    lastUpdatedTs: nowTs,
    pinned: false,
    hasUnread: false,
    status: 'sleeping',
    cloud: { mode: 'auto', profileId: '', sheetUrl: '', driveFolderUrl: '', appsScriptUrl: '', lastSyncTime: '' }
  });
  newAccountNameEl.value = '';
  await persist();
  fullRender();
  showToast(`已添加组员「${name}」（最新组员自动排在最前）`);
});

syncAllBtnEl.addEventListener('click', async () => {
  const awake = state.accounts.filter((a) => webviewMap.has(a.id));
  if (awake.length === 0) {
    showToast('当前没有已唤醒的组员，请先点「⚡ 唤醒当前组」或单个组员唤醒');
    return;
  }
  showToast(`正在同步 ${awake.length} 名已唤醒组员的最新消息...`);
  for (const acc of awake) await captureLatestForAccount(acc, true);
});

document.querySelectorAll('.scope-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.scope-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    cmdScope = btn.dataset.scope;
    cmdGroupPicker.classList.toggle('hidden', cmdScope !== 'group');
    cmdMemberPicker.classList.toggle('hidden', cmdScope !== 'individual');
    if (cmdScope === 'individual') renderMemberChips();
  });
});

cmdSendBtn.addEventListener('click', async () => {
  const targets = resolveTargetAccounts(cmdScope, cmdTargetGroupSelect.value, cmdSelectedIds);
  const text = cmdMessageInput.value.trim();
  if (!text) return;
  cmdMessageInput.value = '';
  await dispatchToTargets(targets, text, cmdDispatchLog);
});

cmdMessageInput.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    e.preventDefault();
    cmdSendBtn.click();
  }
});

// 组长 Muse 统筹事件
leaderWakeSleepBtn.addEventListener('click', () => {
  if (webviewMap.has(state.leader.id)) sleepSessionById(state.leader.id);
  else {
    mountLeaderWebview();
    showToast('⚡ 正在唤醒组长 Muse...');
  }
});

leaderCookieBtn.addEventListener('click', () => {
  mountLeaderWebview();
  const entry = webviewMap.get(state.leader.id);
  openCookieImportModal('组长 Muse', getPartitionForAccount(state.leader.id), entry.el);
});

leaderReloadBtn.addEventListener('click', () => {
  const entry = webviewMap.get(state.leader.id);
  if (entry && entry.el) entry.el.reload();
  else mountLeaderWebview();
});

leaderDailyReportBtn.addEventListener('click', async () => {
  mountLeaderWebview();
  const entry = webviewMap.get(state.leader.id);
  if (!entry || !entry.ready) {
    showToast('组长 Muse 正在唤醒加载，请稍候再点');
    return;
  }
  const report = state.accounts
    .map((a) => `- [${a.name} | ${getGroupName(a.groupId)} | ${a.latestTime || '--:--'}]: ${a.latestMessage}`)
    .join('\n');
  const promptText = `【今日日报与异常巡检请求】\n以下是全部组员今天的最新消息记录：\n${report}\n\n请你帮我快速总结：\n1. 已完成或进展正常的组员\n2. 出现报错、卡顿或异常的组员\n3. 尚未汇报或需要催促的组员\n如果需要下发催促或处理指令，请直接用 @组员名: 指令内容 的格式列出。`;
  const code = `(${sendReplyInMusePage.toString()})(${JSON.stringify(promptText)})`;
  const res = await entry.el.executeJavaScript(code, true);
  showToast(res?.ok ? '已发送全部组员动态给组长 Muse 生成日报' : res?.reason || '发送失败');
});

leaderInjectRosterBtn.addEventListener('click', async () => {
  mountLeaderWebview();
  const entry = webviewMap.get(state.leader.id);
  if (!entry || !entry.ready) {
    showToast('组长 Muse 正在唤醒加载，请稍候再点');
    return;
  }
  const rosterText = state.accounts
    .map((a) => `- ${a.name}（${getGroupName(a.groupId)}）`)
    .join('\n');
  const promptText = `【系统同步组员名单】当前组员如下：\n${rosterText}\n\n如需拆解任务派发，请使用格式：@全部: 内容、@分组名: 内容 或 @组员名: 内容。`;
  const code = `(${sendReplyInMusePage.toString()})(${JSON.stringify(promptText)})`;
  const res = await entry.el.executeJavaScript(code, true);
  showToast(res?.ok ? '已同步组员名单给组长 Muse' : res?.reason || '发送失败');
});

leaderAutoForwardToggle.addEventListener('change', async () => {
  state.leader.autoForwardAI = leaderAutoForwardToggle.checked;
  await persist();
  showToast(state.leader.autoForwardAI ? '已开启组长 AI 指令自动派发' : '已关闭自动派发');
});

leaderScanAiCmdBtn.addEventListener('click', async () => {
  if (!webviewMap.has(state.leader.id)) mountLeaderWebview();
  await captureLatestForLeader(false);
  await parseAndForwardLeaderAICommand(state.leader.latestMessage, false);
});

addTplBtn.addEventListener('click', async () => {
  const title = newTplTitle.value.trim();
  const content = newTplContent.value.trim();
  if (!title || !content) {
    showToast('请填写预设标题和正文');
    return;
  }
  state.templates = state.templates || [];
  state.templates.push({ id: `tpl-${Date.now()}`, title, content });
  newTplTitle.value = '';
  newTplContent.value = '';
  await persist();
  renderTemplates();
  showToast(`已保存快捷话术预设「${title}」`);
});

// 放大弹窗按钮
modalCloudBtn.addEventListener('click', () => {
  if (activeAccount) openMemberCloudModal(activeAccount);
});

captureNowBtnEl.addEventListener('click', async () => {
  if (!activeAccount) return;
  await captureLatestForAccount(activeAccount, false);
  showToast('已触发抓取最新消息');
});

openCookieModalBtn.addEventListener('click', () => {
  if (!activeAccount) return;
  const entry = wakeSession(activeAccount.id, activeAccount.url, false);
  openCookieImportModal(activeAccount.name, getPartitionForAccount(activeAccount.id), entry.el);
});

reloadViewBtnEl.addEventListener('click', () => {
  if (!activeAccount) return;
  const entry = webviewMap.get(activeAccount.id);
  if (entry && entry.el) entry.el.reload();
});

closeModalBtnEl.addEventListener('click', closeAccountDetail);

sendQuickReplyBtnEl.dataset.defaultText = '直接发送到 Muse';
sendQuickReplyBtnEl.addEventListener('click', () => {
  if (!activeAccount) return;
  sendDirectReplyToAccount(activeAccount, quickReplyInputEl.value, quickReplyInputEl, sendQuickReplyBtnEl);
});

quickReplyInputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && activeAccount) {
    e.preventDefault();
    sendDirectReplyToAccount(activeAccount, quickReplyInputEl.value, quickReplyInputEl, sendQuickReplyBtnEl);
  }
});


/* ================= 📊 表格批量导入新组员 + Muse Cookie ================= */
function parseTableImportText(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    // 跳过表头行
    if (i === 0 && (line.includes('组员名称') || line.toLowerCase().startsWith('name'))) {
      continue;
    }

    let cols = [];
    if (line.includes('\t')) {
      cols = line.split('\t');
    } else if (line.includes('|')) {
      cols = line.split('|');
    } else {
      // 兼容简单 CSV（第 3 列可能是包含逗号的 Cookie JSON，只切前两段）
      const firstComma = line.indexOf(',');
      if (firstComma === -1) {
        cols = [line];
      } else {
        const namePart = line.slice(0, firstComma);
        const rest = line.slice(firstComma + 1);
        const secondComma = rest.indexOf(',');
        if (secondComma === -1) {
          cols = [namePart, rest];
        } else {
          cols = [namePart, rest.slice(0, secondComma), rest.slice(secondComma + 1)];
        }
      }
    }

    const name = (cols[0] || '').trim().replace(/^"|"$/g, '');
    const groupName = (cols[1] || '').trim().replace(/^"|"$/g, '') || 'A组';
    let cookieRaw = (cols.slice(2).join('\t') || '').trim();
    // Excel/Sheets 导出 CSV 时可能给 JSON 外层加了双引号并把内部引号转成 ""
    if (cookieRaw.startsWith('"') && cookieRaw.endsWith('"')) {
      cookieRaw = cookieRaw.slice(1, -1).replace(/""/g, '"');
    }
    if (!name) continue;

    let cookieStatus = '未填（后续可补）';
    let cookieValid = false;
    if (cookieRaw) {
      try {
        const arr = JSON.parse(cookieRaw);
        if (Array.isArray(arr) && arr.length > 0) {
          cookieValid = true;
          cookieStatus = `✅ 有效 Cookie (${arr.length} 条)`;
        } else {
          cookieStatus = '⚠️ JSON 非数组，将跳过导入';
        }
      } catch (_) {
        cookieStatus = '⚠️ JSON 格式有误，将跳过导入';
      }
    }

    parsed.push({ name, groupName, cookieRaw, cookieValid, cookieStatus });
  }
  return parsed;
}

function renderTableImportPreview() {
  const rows = parseTableImportText(tableImportTextarea.value);
  if (rows.length === 0) {
    tableImportPreview.innerHTML = `<div class="muted">未解析到有效组员行，请检查格式。</div>`;
    return rows;
  }
  tableImportPreview.innerHTML = rows
    .map(
      (r) => `
      <div class="table-preview-row">
        <div><strong>${escapeHtml(r.name)}</strong> <span class="group-tag" style="margin-left:6px;">${escapeHtml(r.groupName)}</span></div>
        <div class="muted">${escapeHtml(r.cookieStatus)}</div>
      </div>`
    )
    .join('');
  return rows;
}

openTableImportBtn.addEventListener('click', () => {
  tableImportTextarea.value = '';
  tableImportPreview.innerHTML = `<div class="muted">粘贴表格内容后点击「🔍 预览解析结果」，或直接点击「确认批量导入」。</div>`;
  tableImportModal.classList.remove('hidden');
});
tableImportCancelBtn.addEventListener('click', () => tableImportModal.classList.add('hidden'));
tableImportExampleBtn.addEventListener('click', () => {
  tableImportTextarea.value =
    '组员名称\t所属分组\tMuse Cookie JSON\nA8\tA组\t[{"name":"session","value":"example","domain":".muse.ai"}]\nA9\tB组\t';
  renderTableImportPreview();
});
tableImportParseBtn.addEventListener('click', () => renderTableImportPreview());
tableImportFileInput.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    tableImportTextarea.value = String(reader.result || '');
    renderTableImportPreview();
  };
  reader.readAsText(file, 'utf-8');
});

tableImportConfirmBtn.addEventListener('click', async () => {
  const rows = renderTableImportPreview();
  if (rows.length === 0) {
    showToast('请先粘贴或上传有效的表格内容');
    return;
  }

  let addedCount = 0;
  let updatedCount = 0;
  let cookieOkCount = 0;
  const baseTs = Date.now();

  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i];
    // 自动匹配或创建分组
    let grp = state.groups.find((g) => g.id !== 'all' && g.name === r.groupName);
    if (!grp) {
      grp = { id: `grp-${baseTs}-${i}`, name: r.groupName };
      state.groups.push(grp);
    }

    // 若同名组员已存在则更新分组与 Cookie，否则新建
    let acc = state.accounts.find((a) => a.name === r.name);
    if (acc) {
      acc.groupId = grp.id;
      updatedCount += 1;
    } else {
      acc = {
        id: `member-${baseTs}-${i}`,
        name: r.name,
        groupId: grp.id,
        url: 'https://muse.ai',
        latestMessage: '等待加载当天最新消息...',
        recentMessages: [],
        latestTime: '--:--',
        latestDate: '',
        lastUpdatedTs: baseTs + i,
        pinned: false,
        hasUnread: false,
        status: 'sleeping',
        cloud: { mode: 'auto', profileId: '', sheetUrl: '', driveFolderUrl: '', appsScriptUrl: '', lastSyncTime: '' }
      };
      state.accounts.push(acc);
      addedCount += 1;
    }

    if (r.cookieValid && r.cookieRaw) {
      const res = await window.deskAPI.importCookiesJson({
        partitionName: getPartitionForAccount(acc.id),
        cookiesJson: r.cookieRaw
      });
      if (res && res.ok) cookieOkCount += 1;
    }
  }

  await persist();
  tableImportModal.classList.add('hidden');
  fullRender();
  showToast(`📊 导入完成：新增 ${addedCount} 人，更新 ${updatedCount} 人，已写入 Cookie ${cookieOkCount} 人`, 4200);
});

/* ================= 🎨 本地 ChatGPT 自动生图桥接（v0.15.0 全能挂机版） ================= */
function getChatGptPartition(accountId) {
  return `persist:chatgpt_${accountId}`;
}

function getPoolPartition(poolId) {
  return `persist:chatgpt_pool_${poolId}`;
}

function appendBridgeLog(text) {
  bridgeLogs.unshift(`[${getNowTimeStr()}] ${text}`);
  if (bridgeLogs.length > 80) bridgeLogs.pop();
  if (!bridgeModal.classList.contains('hidden')) {
    bridgeLogList.innerHTML = bridgeLogs.map((l) => `<div>${escapeHtml(l)}</div>`).join('');
  }
}

function ensureChatGptWebviewByKey(runnerKey, partition) {
  if (chatgptWebviewMap.has(runnerKey)) {
    return chatgptWebviewMap.get(runnerKey);
  }
  const wv = document.createElement('webview');
  wv.setAttribute('src', 'https://chatgpt.com/');
  wv.setAttribute('partition', partition);
  wv.setAttribute('allowpopups', 'true');

  const entry = { el: wv, ready: false, id: runnerKey, partition };
  chatgptWebviewMap.set(runnerKey, entry);
  webviewPoolEl.appendChild(wv);

  wv.addEventListener('did-finish-load', () => {
    entry.ready = true;
  });
  return entry;
}

function ensureChatGptWebview(account) {
  return ensureChatGptWebviewByKey(account.id, getChatGptPartition(account.id));
}

function openChatGptModalForRunner({ runnerKey, partition, title, memberAccount = null }) {
  activeChatGptAccount = memberAccount;
  activeChatGptRunnerKey = runnerKey;
  activeChatGptPartition = partition;
  activeChatGptLabel = title;

  chatgptModalTitle.textContent = title;
  chatgptModalPartition.textContent = `独立会话: ${partition}`;
  chatgptStatusBadge.textContent = '已连接本地会话';
  chatgptTestPromptInput.value = '';

  const entry = ensureChatGptWebviewByKey(runnerKey, partition);
  chatgptWebviewHost.innerHTML = '';
  chatgptWebviewHost.appendChild(entry.el);
  chatgptModal.classList.remove('hidden');
}

function openMemberChatGptModal(account) {
  openChatGptModalForRunner({
    runnerKey: account.id,
    partition: getChatGptPartition(account.id),
    title: `🎨 ${account.name} · 专属本地 ChatGPT 生图窗口`,
    memberAccount: account
  });
}

function closeMemberChatGptModal() {
  if (activeChatGptRunnerKey) {
    const entry = chatgptWebviewMap.get(activeChatGptRunnerKey);
    if (entry && entry.el) webviewPoolEl.appendChild(entry.el);
  }
  activeChatGptAccount = null;
  activeChatGptRunnerKey = null;
  activeChatGptPartition = '';
  chatgptModal.classList.add('hidden');
}

chatgptCloseBtn.addEventListener('click', closeMemberChatGptModal);
chatgptReloadBtn.addEventListener('click', () => {
  if (!activeChatGptRunnerKey) return;
  const entry = chatgptWebviewMap.get(activeChatGptRunnerKey);
  if (entry && entry.el) entry.el.reload();
});
chatgptCookieBtn.addEventListener('click', () => {
  if (!activeChatGptRunnerKey || !activeChatGptPartition) return;
  const entry = ensureChatGptWebviewByKey(activeChatGptRunnerKey, activeChatGptPartition);
  openCookieImportModal(activeChatGptLabel || 'ChatGPT', activeChatGptPartition, entry.el);
});

// 切换分类时智能推荐默认冷却时长（免费号24h，Plus/Team 3h）
bridgePoolNewCategorySelect.addEventListener('change', () => {
  const cat = bridgePoolNewCategorySelect.value;
  if (cat === 'Plus号' || cat === 'Team号') {
    bridgePoolNewCooldownInput.value = '3';
  } else {
    bridgePoolNewCooldownInput.value = '24';
  }
});

function formatRemainingCooldown(ms) {
  const totalMin = Math.max(1, Math.ceil(ms / 60000));
  if (totalMin < 60) return `${totalMin}分`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h}小时${m}分` : `${h}小时`;
}

function getPoolCatBadgeClass(cat) {
  const c = String(cat || '');
  if (c.includes('Plus') || c.includes('Pro') || c.toLowerCase().includes('plus') || c.toLowerCase().includes('pro')) return 'cat-plus';
  if (c.includes('Team') || c.includes('Ultra') || c.toLowerCase().includes('team') || c.toLowerCase().includes('ultra')) return 'cat-team';
  if (c.includes('免费') || c.toLowerCase().includes('free')) return 'cat-free';
  return 'cat-other';
}

// 渲染共享账号池列表（支持行内改备注、改分类、自定义单号冷却时长）
function renderBridgePoolList() {
  const pool = state?.chatgptBridge?.pool || [];
  const now = Date.now();
  if (pool.length === 0) {
    bridgePoolList.innerHTML = `<div class="muted">暂无共享池账号，可在下方单条添加或点「📊 批量导入号池」。</div>`;
    return;
  }
  bridgePoolList.innerHTML = '';
  pool.forEach((p) => {
    if (!p.category) p.category = '免费号';
    if (!Number.isFinite(Number(p.cooldownHours)) || Number(p.cooldownHours) <= 0) p.cooldownHours = 24;

    const inCooldown = p.cooldownUntil && p.cooldownUntil > now;
    if (!inCooldown && p.status === 'cooldown') {
      p.status = 'available';
      p.cooldownUntil = 0;
    }
    const isBusy = poolBusyIds.has(p.id);
    const statusText = isBusy
      ? '🎨 生图中'
      : inCooldown
        ? `⏳ 冷却 (${formatRemainingCooldown(p.cooldownUntil - now)})`
        : p.status === 'auth_needed'
          ? '⚠️ 需验证/登录'
          : '✅ 可用';

    const row = document.createElement('div');
    row.className = 'pool-item-row';
    const catCls = getPoolCatBadgeClass(p.category);
    row.innerHTML = `
      <div class="pool-item-info">
        <span class="pool-cat-badge ${catCls}">${escapeHtml(p.category)}</span>
        <strong class="pool-name-txt" title="点击「改名」可修改备注">${escapeHtml(p.name)}</strong>
        <span class="badge">${escapeHtml(statusText)}</span>
        <span class="muted">已出 ${Number(p.usedCount || 0)} 张</span>
        <label class="pool-cooldown-edit" title="该账号额度耗尽后的冷却小时数">
          <span>冷却</span>
          <input type="number" class="pool-inline-num pool-cd-input" min="0.5" max="168" step="0.5" value="${escapeHtml(p.cooldownHours)}" />
          <span>h</span>
        </label>
        <select class="pool-inline-select pool-cat-select" title="修改账号分类">
          <option value="免费号" ${p.category === '免费号' ? 'selected' : ''}>免费号</option>
          <option value="Plus号" ${p.category === 'Plus号' ? 'selected' : ''}>Plus号</option>
          <option value="Team号" ${p.category === 'Team号' ? 'selected' : ''}>Team号</option>
          <option value="其他" ${!['免费号', 'Plus号', 'Team号'].includes(p.category) ? 'selected' : ''}>其他</option>
        </select>
      </div>
      <div class="pool-item-actions" style="flex-wrap:wrap;gap:4px;">
        <input type="text" class="pool-inline-select pool-proxy-input" placeholder="独立代理(选填)" value="${escapeHtml(p.proxy || '')}" style="width:128px;font-size:11px;" title="该槽位独立代理，如 http://127.0.0.1:7890" />
        <span class="badge" style="font-size:11px;">${p.chromeLoggedIn ? '🟢 Chrome已登' : '⚪ 未登Chrome'}</span>
        <button type="button" class="btn-primary xs-btn pool-chrome-btn" title="用本机真实 Chrome 独立目录打开 Flow 登录（防风控）">🌐 打开登录窗</button>
        <button type="button" class="btn-secondary xs-btn pool-open-btn">内置窗</button>
        ${inCooldown || p.status === 'auth_needed' ? '<button type="button" class="btn-ghost xs-btn pool-reset-btn">恢复可用</button>' : ''}
        <button type="button" class="btn-ghost xs-btn pool-rename-btn">改名</button>
        <button type="button" class="btn-danger xs-btn pool-del-btn">删除</button>
      </div>
    `;

    row.querySelector('.pool-cd-input').addEventListener('change', async (e) => {
      const val = Math.max(0.5, Math.min(168, parseFloat(e.target.value) || 24));
      e.target.value = String(val);
      p.cooldownHours = val;
      await persist();
      showToast(`已将「${p.name}」冷却时长设为 ${val} 小时`);
    });

    row.querySelector('.pool-cat-select').addEventListener('change', async (e) => {
      p.category = e.target.value;
      await persist();
      renderBridgePoolList();
      showToast(`已将「${p.name}」分类修改为「${p.category}」`);
    });

    row.querySelector('.pool-rename-btn').addEventListener('click', async () => {
      const nextName = prompt('请输入新的账号备注名称：', p.name);
      if (nextName && nextName.trim()) {
        p.name = nextName.trim();
        await persist();
        renderBridgePoolList();
      }
    });

    row.querySelector('.pool-open-btn').addEventListener('click', () => {
      bridgeModal.classList.add('hidden');
      openChatGptModalForRunner({
        runnerKey: `pool_${p.id}`,
        partition: getPoolPartition(p.id),
        title: `🌐 共享号池 · [${p.category}] ${p.name}`,
        memberAccount: null
      });
    });

    const resetBtn = row.querySelector('.pool-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        p.status = 'available';
        p.cooldownUntil = 0;
        await persist();
        renderBridgePoolList();
        showToast(`已将共享号「${p.name}」恢复为可用状态`);
      });
    }

    row.querySelector('.pool-del-btn').addEventListener('click', async () => {
      const entry = chatgptWebviewMap.get(`pool_${p.id}`);
      if (entry && entry.el && entry.el.parentNode) entry.el.parentNode.removeChild(entry.el);
      chatgptWebviewMap.delete(`pool_${p.id}`);
      state.chatgptBridge.pool = state.chatgptBridge.pool.filter((x) => x.id !== p.id);
      await persist();
      renderBridgePoolList();
      showToast(`已移除共享号「${p.name}」`);
    });

    bridgePoolList.appendChild(row);
  });
}

bridgePoolAddBtn.addEventListener('click', async () => {
  const category = bridgePoolNewCategorySelect.value || '免费号';
  const defaultCd = category === 'Plus号' || category === 'Team号' ? 3 : 24;
  const cooldownHours = Math.max(0.5, Math.min(168, parseFloat(bridgePoolNewCooldownInput.value) || defaultCd));
  const name =
    bridgePoolNewNameInput.value.trim() ||
    `${category.replace('号', '')}-${String((state.chatgptBridge.pool || []).length + 1).padStart(2, '0')}`;
  const cookieRaw = bridgePoolNewCookieInput.value.trim();
  const id = `p${Date.now()}`;
  const newAcc = { id, name, category, cooldownHours, status: 'available', cooldownUntil: 0, usedCount: 0 };

  state.chatgptBridge.pool = state.chatgptBridge.pool || [];
  state.chatgptBridge.pool.push(newAcc);

  let msg = `已添加共享号「${name}」（${category} · 冷却 ${cooldownHours}h）`;
  if (cookieRaw) {
    const res = await window.deskAPI.importCookiesJson({
      partitionName: getPoolPartition(id),
      cookiesJson: cookieRaw
    });
    msg =
      res && res.ok
        ? `✅ 已添加「${name}」（${category} · ${cooldownHours}h）并导入 Cookie`
        : `已添加「${name}」，但 Cookie 导入失败：${res?.message || ''}`;
  }

  bridgePoolNewNameInput.value = '';
  bridgePoolNewCookieInput.value = '';
  await persist();
  renderBridgePoolList();
  showToast(msg, 3800);
});

/* ================= 📊 共享号池表格批量导入 ================= */
function parsePoolImportText(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (i === 0 && (line.includes('账号备注') || line.toLowerCase().startsWith('name'))) {
      continue;
    }

    let cols = [];
    if (line.includes('\t')) {
      cols = line.split('\t');
    } else if (line.includes('|')) {
      cols = line.split('|');
    } else {
      // 兼容 CSV，最多切前 3 个逗号，避免切碎 Cookie JSON 内部逗号
      let rest = line;
      for (let c = 0; c < 3; c += 1) {
        const idx = rest.indexOf(',');
        if (idx === -1) break;
        const head = rest.slice(0, idx);
        // 若剩下的已经是 JSON 数组开头则停止切分
        if (head.trim().startsWith('[')) break;
        cols.push(head);
        rest = rest.slice(idx + 1);
      }
      cols.push(rest);
    }

    const name = (cols[0] || '').trim().replace(/^"|"$/g, '');
    if (!name) continue;

    let category = '免费号';
    let cooldownHours = 24;
    let cookieRaw = '';

    // 智能兼容 2 列 / 3 列 / 4 列
    if (cols.length === 2) {
      const c1 = (cols[1] || '').trim();
      if (c1.startsWith('[') || c1.startsWith('"[') ) cookieRaw = c1;
      else if (c1) category = c1.replace(/^"|"$/g, '');
    } else if (cols.length === 3) {
      const c1 = (cols[1] || '').trim().replace(/^"|"$/g, '');
      const c2 = (cols[2] || '').trim();
      if (c1) category = c1;
      if (c2.startsWith('[') || c2.startsWith('"[')) {
        cookieRaw = c2;
        cooldownHours = category.includes('Plus') || category.includes('Team') ? 3 : 24;
      } else if (c2 && Number.isFinite(parseFloat(c2))) {
        cooldownHours = Math.max(0.5, Math.min(168, parseFloat(c2)));
      }
    } else if (cols.length >= 4) {
      const c1 = (cols[1] || '').trim().replace(/^"|"$/g, '');
      const c2 = (cols[2] || '').trim().replace(/^"|"$/g, '');
      if (c1) category = c1;
      const defaultCd = category.includes('Plus') || category.includes('Team') ? 3 : 24;
      cooldownHours = c2 && Number.isFinite(parseFloat(c2))
        ? Math.max(0.5, Math.min(168, parseFloat(c2)))
        : defaultCd;
      cookieRaw = cols.slice(3).join('\t').trim();
    }

    if (cookieRaw.startsWith('"') && cookieRaw.endsWith('"')) {
      cookieRaw = cookieRaw.slice(1, -1).replace(/""/g, '"');
    }

    let cookieValid = false;
    let cookieStatus = '未填（可点打开窗口登录）';
    if (cookieRaw) {
      try {
        const arr = JSON.parse(cookieRaw);
        if (Array.isArray(arr) && arr.length > 0) {
          cookieValid = true;
          cookieStatus = `✅ 有效 Cookie (${arr.length} 条)`;
        } else {
          cookieStatus = '⚠️ JSON 非数组，将跳过';
        }
      } catch (_) {
        cookieStatus = '⚠️ JSON 格式有误，将跳过';
      }
    }

    parsed.push({ name, category, cooldownHours, cookieRaw, cookieValid, cookieStatus });
  }
  return parsed;
}

function renderPoolImportPreview() {
  const rows = parsePoolImportText(poolImportTextarea.value);
  if (rows.length === 0) {
    poolImportPreview.innerHTML = `<div class="muted">未解析到有效账号行，请检查格式。</div>`;
    return rows;
  }
  poolImportPreview.innerHTML = rows
    .map(
      (r) => `
      <div class="table-preview-row">
        <div>
          <span class="pool-cat-badge ${getPoolCatBadgeClass(r.category)}" style="margin-right:6px;">${escapeHtml(r.category)}</span>
          <strong>${escapeHtml(r.name)}</strong>
          <span class="muted" style="margin-left:6px;">冷却 ${escapeHtml(r.cooldownHours)}h</span>
        </div>
        <div class="muted">${escapeHtml(r.cookieStatus)}</div>
      </div>`
    )
    .join('');
  return rows;
}

function openPoolBatchImportFor(target) {
  poolImportTarget = target;
  poolBatchImportTitle.textContent =
    target === 'flow'
      ? '📊 批量导入 Google Flow 共享账号池（含备注、分类与冷却时长）'
      : '📊 批量导入 ChatGPT 共享账号池（含备注、分类与冷却时长）';
  poolImportTextarea.value = '';
  poolImportPreview.innerHTML = `<div class="muted">粘贴表格内容后点击「🔍 预览解析结果」，或直接点击「确认批量导入号池」。</div>`;
  poolBatchImportModal.classList.remove('hidden');
}

openPoolImportBtn.addEventListener('click', () => openPoolBatchImportFor('chatgpt'));
openFlowPoolImportBtn.addEventListener('click', () => openPoolBatchImportFor('flow'));
poolImportCancelBtn.addEventListener('click', () => poolBatchImportModal.classList.add('hidden'));
poolImportExampleBtn.addEventListener('click', () => {
  if (poolImportTarget === 'flow') {
    poolImportTextarea.value =
      '账号备注\t分类\t冷却小时数\tGoogle Flow Cookie JSON\nFlow-01\t免费号\t24\t[{"name":"SID","value":"example","domain":".google.com"}]\nFlow-Pro-01\tPro号\t3\t';
  } else {
    poolImportTextarea.value =
      '账号备注\t分类\t冷却小时数\tChatGPT Cookie JSON\n免费-01\t免费号\t24\t[{"name":"__Secure-next-auth.session-token","value":"example","domain":".chatgpt.com"}]\n免费-02\t免费号\t24\t\nPlus-01\tPlus号\t3\t';
  }
  renderPoolImportPreview();
});
poolImportParseBtn.addEventListener('click', () => renderPoolImportPreview());
poolImportFileInput.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    poolImportTextarea.value = String(reader.result || '');
    renderPoolImportPreview();
  };
  reader.readAsText(file, 'utf-8');
});

poolImportConfirmBtn.addEventListener('click', async () => {
  const rows = renderPoolImportPreview();
  if (rows.length === 0) {
    showToast('请先粘贴或上传有效的账号列表');
    return;
  }

  const isFlow = poolImportTarget === 'flow';
  const bridgeObj = isFlow ? state.flowBridge : state.chatgptBridge;
  bridgeObj.pool = bridgeObj.pool || [];
  let added = 0;
  let updated = 0;
  let cookieOk = 0;
  const baseTs = Date.now();

  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i];
    let item = bridgeObj.pool.find((x) => x.name === r.name);
    if (item) {
      item.category = r.category;
      item.cooldownHours = r.cooldownHours;
      updated += 1;
    } else {
      item = {
        id: `${isFlow ? 'fp' : 'p'}${baseTs}_${i}`,
        name: r.name,
        category: r.category,
        cooldownHours: r.cooldownHours,
        status: 'available',
        cooldownUntil: 0,
        usedCount: 0
      };
      bridgeObj.pool.push(item);
      added += 1;
    }

    if (r.cookieValid && r.cookieRaw) {
      const res = await window.deskAPI.importCookiesJson({
        partitionName: isFlow ? getFlowPoolPartition(item.id) : getPoolPartition(item.id),
        cookiesJson: r.cookieRaw
      });
      if (res && res.ok) cookieOk += 1;
    }
  }

  await persist();
  if (isFlow) renderFlowPoolList();
  else renderBridgePoolList();
  poolBatchImportModal.classList.add('hidden');
  showToast(`📊 ${isFlow ? 'Flow ' : ''}号池导入完成：新增 ${added} 个，更新 ${updated} 个，已写入 Cookie ${cookieOk} 个`, 4200);
});

function pickAvailablePoolAccount(excludeIds = new Set()) {
  const pool = state?.chatgptBridge?.pool || [];
  const now = Date.now();
  // 优先选非忙碌、非冷却、非需验证，且使用次数最少的账号（负载均衡）
  const avail = pool
    .filter((p) => {
      if (excludeIds.has(p.id)) return false;
      if (poolBusyIds.has(p.id)) return false;
      if (p.status === 'auth_needed') return false;
      if (p.cooldownUntil && p.cooldownUntil > now) return false;
      return true;
    })
    .sort((a, b) => Number(a.usedCount || 0) - Number(b.usedCount || 0));
  return avail[0] || null;
}

// Step 1：在 ChatGPT 页面内填词并发送，立即返回已有图片列表
async function sendChatGptPromptInPage(promptText) {
  try {
    const bodyText = (document.body && document.body.innerText) || '';
    const lowerBody = bodyText.toLowerCase();
    if (
      lowerBody.includes('verify you are human') ||
      lowerBody.includes('cloudflare') ||
      bodyText.includes('验证您是真人')
    ) {
      return { ok: false, isAuthError: true, reason: '触发人机验证（请点开窗口手动通过）' };
    }
    if (
      (lowerBody.includes('log in') && lowerBody.includes('sign up') && !document.querySelector('#prompt-textarea')) ||
      (bodyText.includes('登录') && bodyText.includes('注册') && !document.querySelector('#prompt-textarea'))
    ) {
      return { ok: false, isAuthError: true, reason: 'ChatGPT 未登录（请导入 ChatGPT Cookie）' };
    }

    const findComposer = () =>
      document.querySelector('#prompt-textarea') ||
      document.querySelector('textarea[data-id="root"]') ||
      document.querySelector('div[contenteditable="true"][id*="prompt"]') ||
      document.querySelector('div[contenteditable="true"]');

    let inputEl = null;
    for (let i = 0; i < 15; i += 1) {
      inputEl = findComposer();
      if (inputEl) break;
      await new Promise((r) => setTimeout(r, 350));
    }
    if (!inputEl) {
      return { ok: false, isAuthError: true, reason: '未找到 ChatGPT 输入框（请检查登录状态）' };
    }

    const beforeSrcs = Array.from(document.querySelectorAll('img'))
      .map((img) => img.currentSrc || img.src || '')
      .filter(Boolean);

    inputEl.scrollIntoView({ block: 'center' });
    inputEl.focus();
    if (inputEl.tagName === 'TEXTAREA') {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
      if (setter) setter.call(inputEl, promptText);
      else inputEl.value = promptText;
      inputEl.dispatchEvent(new InputEvent('input', { bubbles: true, data: promptText, inputType: 'insertText' }));
    } else {
      try {
        document.execCommand('selectAll', false, null);
        document.execCommand('insertText', false, promptText);
      } catch (_) {
        inputEl.textContent = promptText;
      }
      inputEl.dispatchEvent(new InputEvent('input', { bubbles: true, data: promptText, inputType: 'insertText' }));
    }

    await new Promise((r) => setTimeout(r, 300));

    const sendBtn =
      document.querySelector('button[data-testid="send-button"]') ||
      document.querySelector('button[aria-label*="Send"]') ||
      document.querySelector('button[aria-label*="发送"]');
    if (sendBtn && !sendBtn.disabled) {
      sendBtn.click();
    } else {
      inputEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
    }

    return { ok: true, beforeSrcs };
  } catch (err) {
    return { ok: false, reason: String(err) };
  }
}

// Step 2：短时巡检 ChatGPT 助手回复区是否出现新生成的大图
async function inspectChatGptLatestImageInPage(beforeSrcsList) {
  try {
    const beforeSet = new Set(Array.isArray(beforeSrcsList) ? beforeSrcsList : []);
    const curText = ((document.body && document.body.innerText) || '').toLowerCase();
    if (curText.includes('verify you are human') || curText.includes('验证您是真人')) {
      return { status: 'error', isAuthError: true, reason: '触发人机验证（请点开窗口手动通过）' };
    }
    if (
      curText.includes('reached your limit') ||
      curText.includes('too many requests') ||
      curText.includes('image generation limit') ||
      curText.includes('额度已用完') ||
      curText.includes('请求过多')
    ) {
      return { status: 'error', isQuotaError: true, reason: 'ChatGPT 账号额度已用完或触发限流' };
    }

    const assistantTurns = Array.from(document.querySelectorAll('[data-message-author-role="assistant"], article'));
    const scopeImgs = assistantTurns.length > 0
      ? assistantTurns.flatMap((turn) => Array.from(turn.querySelectorAll('img')))
      : Array.from(document.querySelectorAll('img'));

    const candidates = scopeImgs.filter((img) => {
      const src = img.currentSrc || img.src || '';
      if (!src || beforeSet.has(src)) return false;
      if (src.includes('avatar') || src.includes('icon') || src.includes('favicon') || src.includes('profile')) return false;
      if (!img.complete) return false;
      const nw = img.naturalWidth || 0;
      const nh = img.naturalHeight || 0;
      const r = img.getBoundingClientRect();
      const bigEnough = (nw >= 256 && nh >= 256) || (r.width >= 180 && r.height >= 180);
      if (!bigEnough) return false;
      return (
        src.includes('oaiusercontent.com') ||
        src.includes('estuary') ||
        src.includes('backend-api/files') ||
        src.startsWith('blob:') ||
        src.startsWith('data:image/') ||
        nw >= 512
      );
    });

    if (candidates.length === 0) {
      return { status: 'pending' };
    }

    const targetImg = candidates[candidates.length - 1];
    const imgUrl = targetImg.currentSrc || targetImg.src || '';

    if (imgUrl.startsWith('blob:')) {
      const resp = await fetch(imgUrl);
      const blob = await resp.blob();
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      return { status: 'ready', dataUrl };
    }
    if (imgUrl.startsWith('data:image/')) {
      return { status: 'ready', dataUrl: imgUrl };
    }
    return { status: 'ready', imageUrl: imgUrl };
  } catch (err) {
    return { status: 'error', reason: String(err) };
  }
}

async function openFreshChatOnEntry(entry) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, 6500);
    entry.el.addEventListener(
      'did-finish-load',
      () => {
        clearTimeout(timer);
        setTimeout(resolve, 1400);
      },
      { once: true }
    );
    entry.el.loadURL('https://chatgpt.com/');
  });
}

async function executeChatGptImageBridge(account, promptText, filename, excludedPoolIds = new Set()) {
  const cfg = state.chatgptBridge || {};
  if (!cfg.saveDir) {
    appendBridgeLog(`⚠️ [${account.name}] 未设置本地保存目录，请点「🎨 生图桥接」配置`);
    showToast(`⚠️ [${account.name}] 请先在「🎨 生图桥接」选择本地保存目录`, 4000);
    return false;
  }

  // 同组员连续 [生图] 自动排队不漏单（首次调用且当前组员正在画图时入队）
  if (excludedPoolIds.size === 0 && bridgeBusyAccounts.has(account.id)) {
    const q = bridgeQueues.get(account.id) || [];
    q.push({ promptText, filename });
    bridgeQueues.set(account.id, q);
    appendBridgeLog(`📥 [${account.name}] 上一张图还在生成中，已自动加入排队（当前排队 ${q.length} 张）：${filename}`);
    showToast(`📥 [${account.name}] 已加入生图队列（第 ${q.length} 顺位）`);
    renderMiniDashboard();
    return true;
  }

  bridgeBusyAccounts.add(account.id);
  renderMiniDashboard();

  let selectedPoolAcc = null;
  let runnerKey = account.id;
  let runnerPartition = getChatGptPartition(account.id);
  let runnerLabel = account.name;

  const usePool = Boolean(cfg.useSharedPool) && Array.isArray(cfg.pool) && cfg.pool.length > 0;
  if (usePool) {
    selectedPoolAcc = pickAvailablePoolAccount(excludedPoolIds);
    if (!selectedPoolAcc) {
      bridgeBusyAccounts.delete(account.id);
      const errMsg = '共享号池暂无可用账号（全部在冷却或需验证），请补充新号或恢复冷却';
      appendBridgeLog(`❌ [${account.name}] ${errMsg}`);
      bumpDailyStat('imgFail');
      triggerSystemAlert(`❌ 共享号池不可用 [${account.name}]`, errMsg, true);
      showToast(`❌ ${errMsg}`, 4500);
      renderMiniDashboard();
      return false;
    }
    poolBusyIds.add(selectedPoolAcc.id);
    runnerKey = `pool_${selectedPoolAcc.id}`;
    runnerPartition = getPoolPartition(selectedPoolAcc.id);
    runnerLabel = `${account.name}→号池:${selectedPoolAcc.name}`;
  }

  const safeFile = (filename || `${account.name}_${Date.now()}.png`).trim();
  appendBridgeLog(`🎨 [${runnerLabel}] 接单生图：${safeFile}（${promptText.slice(0, 32)}...）`);
  showToast(`🎨 [${runnerLabel}] 正在后台生图：${safeFile}`);

  let needFailoverRetry = false;

  try {
    const entry = ensureChatGptWebviewByKey(runnerKey, runnerPartition);
    if (!entry.ready) {
      await new Promise((resolve) => {
        const t = setTimeout(resolve, 7000);
        entry.el.addEventListener(
          'did-finish-load',
          () => {
            clearTimeout(t);
            setTimeout(resolve, 1500);
          },
          { once: true }
        );
      });
    }

    // 🔄 自动开新聊天防卡顿、防串图
    const newChatEveryN = Math.max(0, Number(cfg.newChatEveryN ?? 5));
    const curCount = runnerImageCounts.get(runnerKey) || 0;
    if (newChatEveryN > 0 && curCount > 0 && curCount % newChatEveryN === 0) {
      appendBridgeLog(`🔄 [${runnerLabel}] 已连续生成 ${curCount} 张，自动开启新聊天防卡顿/防串图...`);
      await openFreshChatOnEntry(entry);
    }

    // Step 1: 自动补全生图指令前缀
    let finalPrompt = promptText;
    if (cfg.autoPrefixPrompt !== false) {
      const lowerP = finalPrompt.toLowerCase();
      const hasDrawIntent =
        finalPrompt.includes('生成一张') ||
        finalPrompt.includes('生成图片') ||
        finalPrompt.includes('画一张') ||
        finalPrompt.includes('请画') ||
        lowerP.includes('generate an image') ||
        lowerP.includes('create an image') ||
        lowerP.includes('draw ');
      if (!hasDrawIntent) {
        finalPrompt = `请生成一张图片：${finalPrompt}`;
      }
    }

    const sendCode = `(${sendChatGptPromptInPage.toString()})(${JSON.stringify(finalPrompt)})`;
    const sendRes = await entry.el.executeJavaScript(sendCode, true);
    if (!sendRes || !sendRes.ok) {
      const errMsg = sendRes?.reason || '发送提示词失败';
      if (selectedPoolAcc && sendRes?.isAuthError) {
        selectedPoolAcc.status = 'auth_needed';
        await persist();
        renderBridgePoolList();
        excludedPoolIds.add(selectedPoolAcc.id);
        appendBridgeLog(`⚠️ [${runnerLabel}] ${errMsg}，自动尝试切换下一个共享号...`);
        needFailoverRetry = true;
        return false;
      }
      appendBridgeLog(`❌ [${runnerLabel}] 发送失败：${errMsg}`);
      account.hasUnread = true;
      patchEntityRowDOM(account, false);
      bumpDailyStat('imgFail');
      triggerSystemAlert(`❌ 生图失败 [${account.name}]`, errMsg, true);
      showToast(`❌ [${account.name}] ${errMsg}`, 4500);
      return false;
    }

    appendBridgeLog(`⏳ [${runnerLabel}] 提示词已发给 ChatGPT，等待出图中...`);
    const beforeSrcs = sendRes.beforeSrcs || [];

    // Step 2: 主界面短轮询检测出图
    let foundResult = null;
    for (let step = 0; step < 65; step += 1) {
      await new Promise((r) => setTimeout(r, 2500));
      try {
        const curEntry = chatgptWebviewMap.get(runnerKey);
        if (!curEntry || !curEntry.el) continue;
        const pollCode = `(${inspectChatGptLatestImageInPage.toString()})(${JSON.stringify(beforeSrcs)})`;
        const pollRes = await curEntry.el.executeJavaScript(pollCode, true);
        if (pollRes && pollRes.status === 'error') {
          if (selectedPoolAcc && (pollRes.isQuotaError || pollRes.isAuthError)) {
            if (pollRes.isQuotaError) {
              const cdHours = Math.max(0.5, Number(selectedPoolAcc.cooldownHours ?? 24));
              selectedPoolAcc.status = 'cooldown';
              selectedPoolAcc.cooldownUntil = Date.now() + cdHours * 60 * 60 * 1000;
              appendBridgeLog(`🔄 [${runnerLabel}] ${pollRes.reason}，自动进入 ${cdHours} 小时冷却并切换下一个可用号重试...`);
            } else {
              selectedPoolAcc.status = 'auth_needed';
              appendBridgeLog(`🔄 [${runnerLabel}] ${pollRes.reason}，标记为需验证并切换下一个可用号重试...`);
            }
            await persist();
            renderBridgePoolList();
            excludedPoolIds.add(selectedPoolAcc.id);
            needFailoverRetry = true;
            return false;
          }
          appendBridgeLog(`❌ [${runnerLabel}] ${pollRes.reason}`);
          account.hasUnread = true;
          patchEntityRowDOM(account, false);
          bumpDailyStat('imgFail');
          triggerSystemAlert(`❌ 生图受阻 [${account.name}]`, pollRes.reason, true);
          showToast(`❌ [${account.name}] ${pollRes.reason}`, 4500);
          return false;
        }
        if (pollRes && pollRes.status === 'ready') {
          await new Promise((r) => setTimeout(r, 2500));
          const finalRes = await curEntry.el.executeJavaScript(pollCode, true);
          foundResult = finalRes && finalRes.status === 'ready' ? finalRes : pollRes;
          break;
        }
      } catch (_) {}
    }

    if (!foundResult) {
      appendBridgeLog(`❌ [${runnerLabel}] 等待出图超时（约 160 秒），可点 🎨 GPT 顶部「⬇️ 保存当前图」补存`);
      account.hasUnread = true;
      patchEntityRowDOM(account, false);
      bumpDailyStat('imgFail');
      triggerSystemAlert(`⏳ 生图超时 [${account.name}]`, `文件 ${safeFile} 等待出图超时，请检查 ChatGPT 窗口`, true);
      showToast(`❌ [${account.name}] 等待出图超时，请点 🎨 GPT 查看`, 4500);
      return false;
    }

    // Step 3: 按「日期 / 分组」自动分目录存图（若开启）
    const subPath = cfg.autoSubfolderByDateGroup
      ? `${getTodayKey()}/${getGroupName(account.groupId)}`
      : '';

    appendBridgeLog(`⬇️ [${runnerLabel}] 已检测到成品图，正在静默下载到本地...`);
    const saveRes = await window.deskAPI.saveChatGptImage({
      saveDir: cfg.saveDir,
      subPath,
      filename: safeFile,
      imageUrl: foundResult.imageUrl || '',
      dataUrl: foundResult.dataUrl || '',
      partitionName: runnerPartition
    });

    if (!saveRes || !saveRes.ok) {
      appendBridgeLog(`❌ [${runnerLabel}] 保存失败：${saveRes?.message || '未知错误'}`);
      bumpDailyStat('imgFail');
      triggerSystemAlert(`❌ 保存失败 [${account.name}]`, saveRes?.message || '未知错误', true);
      showToast(`❌ [${account.name}] 保存失败：${saveRes?.message || '未知错误'}`, 4500);
      return false;
    }

    runnerImageCounts.set(runnerKey, curCount + 1);
    if (selectedPoolAcc) {
      selectedPoolAcc.usedCount = Number(selectedPoolAcc.usedCount || 0) + 1;
      await persist();
      renderBridgePoolList();
    }
    bumpDailyStat('imgSuccess');

    const kb = saveRes.bytes ? ` (${Math.round(saveRes.bytes / 1024)} KB)` : '';
    appendBridgeLog(`✅ [${runnerLabel}] 已静默保存${kb}：${saveRes.filePath}`);
    showToast(`✅ [${account.name}] 已保存 ${saveRes.relativePath || saveRes.filename}`, 4200);

    if (cfg.autoReplyMuse !== false) {
      const delaySec = Math.max(0, Math.min(120, Number(cfg.syncDelaySeconds ?? 15)));
      if (delaySec > 0) {
        appendBridgeLog(`⏳ [${account.name}] 等待 ${delaySec} 秒让 Google Drive 完成云端同步...`);
        await new Promise((r) => setTimeout(r, delaySec * 1000));
      }
      const baseFolder = (cfg.driveFolderLink || '').trim() || cfg.saveDir || 'Google Drive 同步目录';
      const folderInfo = saveRes.subPath ? `${baseFolder} 的子目录「${saveRes.subPath}」` : baseFolder;
      const tpl =
        cfg.replyTemplate ||
        '图片已生成并同步到云端目录（{folder}），文件名：{filename}，请去该目录核对并继续下一步。';
      let replyMsg = tpl
        .replaceAll('{filename}', saveRes.filename)
        .replaceAll('{folder}', folderInfo);
      if (!tpl.includes('{folder}') && (cfg.driveFolderLink || '').trim()) {
        replyMsg += `（云端目录：${folderInfo}）`;
      }
      await sendDirectReplyToAccount(account, replyMsg, null, null, true);
      appendBridgeLog(`📨 [${account.name}] 已自动通知 Muse：${replyMsg}`);
    }
    return true;
  } catch (err) {
    appendBridgeLog(`❌ [${runnerLabel}] 桥接异常：${err.message || err}`);
    bumpDailyStat('imgFail');
    return false;
  } finally {
    if (selectedPoolAcc) poolBusyIds.delete(selectedPoolAcc.id);
    if (needFailoverRetry) {
      bridgeBusyAccounts.delete(account.id);
      setTimeout(() => {
        executeChatGptImageBridge(account, promptText, filename, excludedPoolIds);
      }, 1000);
    } else {
      bridgeBusyAccounts.delete(account.id);
      const q = bridgeQueues.get(account.id);
      if (q && q.length > 0) {
        const nextJob = q.shift();
        appendBridgeLog(`▶️ [${account.name}] 自动开始队列下一张：${nextJob.filename}（剩余 ${q.length} 张）`);
        setTimeout(() => {
          executeChatGptImageBridge(account, nextJob.promptText, nextJob.filename);
        }, 1200);
      }
    }
    renderMiniDashboard();
  }
}

chatgptGrabLatestBtn.addEventListener('click', async () => {
  if (!activeChatGptRunnerKey || !activeChatGptPartition) return;
  const cfg = state.chatgptBridge || {};
  if (!cfg.saveDir) {
    showToast('请先点顶栏「🎨 生图桥接」选择本地保存目录', 3600);
    return;
  }
  const entry = chatgptWebviewMap.get(activeChatGptRunnerKey);
  if (!entry || !entry.el) return;
  try {
    const code = `(${inspectChatGptLatestImageInPage.toString()})([])`;
    const res = await entry.el.executeJavaScript(code, true);
    if (!res || res.status !== 'ready') {
      showToast(res?.reason || '当前页面未检测到已生成的大图');
      return;
    }
    const rawInput = chatgptTestPromptInput.value.trim();
    const parts = rawInput.split(/[|｜]/);
    const baseName = activeChatGptAccount ? activeChatGptAccount.name : 'pool';
    const filename = (parts[1] || '').trim() || `${baseName}_${Date.now()}.png`;
    const subPath =
      cfg.autoSubfolderByDateGroup && activeChatGptAccount
        ? `${getTodayKey()}/${getGroupName(activeChatGptAccount.groupId)}`
        : cfg.autoSubfolderByDateGroup
          ? getTodayKey()
          : '';

    const saveRes = await window.deskAPI.saveChatGptImage({
      saveDir: cfg.saveDir,
      subPath,
      filename,
      imageUrl: res.imageUrl || '',
      dataUrl: res.dataUrl || '',
      partitionName: activeChatGptPartition
    });
    if (saveRes && saveRes.ok) {
      appendBridgeLog(`✅ [${activeChatGptLabel}] 手动保存当前图成功：${saveRes.filePath}`);
      showToast(`✅ 已保存 ${saveRes.relativePath || saveRes.filename} 到同步目录`, 3600);
    } else {
      showToast(saveRes?.message || '保存失败', 4000);
    }
  } catch (err) {
    showToast(`抓取失败：${err.message || err}`, 4000);
  }
});

async function evaluateChatGptBridgeForAccount(account, incomingMsg) {
  const cfg = state?.chatgptBridge;
  if (!cfg || !cfg.enabled || !incomingMsg) return;
  const tag = (cfg.triggerTag || '[生图]').trim();
  if (!tag || !incomingMsg.includes(tag)) return;

  const dedupeKey = `${account.id}:${incomingMsg}`;
  if (processedBridgeKeys.has(dedupeKey)) return;
  processedBridgeKeys.add(dedupeKey);

  const idx = incomingMsg.indexOf(tag);
  const body = incomingMsg.slice(idx + tag.length).trim();
  if (!body) return;

  const parts = body.split(/[|｜]/);
  const promptText = (parts[0] || '').trim();
  const filename = (parts[1] || '').trim() || `${account.name}_${Date.now()}.png`;
  if (!promptText) return;

  await executeChatGptImageBridge(account, promptText, filename);
}

// 桥接设置弹窗事件
openBridgeBtn.addEventListener('click', () => {
  const cfg = state.chatgptBridge || {};
  bridgeEnabledToggle.checked = Boolean(cfg.enabled);
  bridgeSaveDirInput.value = cfg.saveDir || '';
  bridgeDriveFolderLinkInput.value = cfg.driveFolderLink || '';
  bridgeSyncDelayInput.value = String(cfg.syncDelaySeconds ?? 15);
  bridgeNewChatEveryNInput.value = String(cfg.newChatEveryN ?? 5);
  bridgeTriggerTagInput.value = cfg.triggerTag || '[生图]';
  bridgeAutoSubfolderToggle.checked = Boolean(cfg.autoSubfolderByDateGroup);
  bridgeSoundAlertToggle.checked = state.settings?.soundAlerts !== false;
  bridgeAutoPrefixToggle.checked = cfg.autoPrefixPrompt !== false;
  bridgeAutoReplyToggle.checked = cfg.autoReplyMuse !== false;
  bridgeUseSharedPoolToggle.checked = Boolean(cfg.useSharedPool);
  bridgeReplyTemplateInput.value =
    cfg.replyTemplate || '图片已生成并同步到云端目录（{folder}），文件名：{filename}，请去该目录核对并继续下一步。';

  const fCfg = state.flowBridge || {};
  flowEnabledToggle.checked = Boolean(fCfg.enabled);
  flowUrlInput.value = fCfg.flowUrl || 'https://labs.google/fx/tools/flow';
  flowSaveDirInput.value = fCfg.saveDir || '';
  flowDriveFolderLinkInput.value = fCfg.driveFolderLink || '';
  flowImageTagInput.value = fCfg.imageTriggerTag || '[Flow生图]';
  flowVideoTagInput.value = fCfg.videoTriggerTag || '[Flow视频]';
  flowSyncDelayInput.value = String(fCfg.syncDelaySeconds ?? 15);
  flowAutoSubfolderToggle.checked = Boolean(fCfg.autoSubfolderByDateGroup);
  flowAutoReplyToggle.checked = fCfg.autoReplyMuse !== false;
  flowUseSharedPoolToggle.checked = Boolean(fCfg.useSharedPool);
  flowReplyTemplateInput.value =
    fCfg.replyTemplate || 'Google Flow {mediaType}已生成并同步到云端目录（{folder}），文件名：{filename}，请去该目录核对并继续下一步。';

  renderBridgePoolList();
  renderFlowPoolList();
  bridgeLogList.innerHTML = bridgeLogs.length
    ? bridgeLogs.map((l) => `<div>${escapeHtml(l)}</div>`).join('')
    : '暂无生图任务记录';
  bridgeModal.classList.remove('hidden');
});

bridgeSelectFolderBtn.addEventListener('click', async () => {
  const res = await window.deskAPI.selectFolder();
  if (res && res.ok && res.dirPath) {
    bridgeSaveDirInput.value = res.dirPath;
  }
});

bridgeClearLogBtn.addEventListener('click', () => {
  bridgeLogs.length = 0;
  bridgeLogList.textContent = '暂无生图任务记录';
});

bridgeCancelBtn.addEventListener('click', () => bridgeModal.classList.add('hidden'));

bridgeSaveBtn.addEventListener('click', async () => {
  const delayVal = Math.max(0, Math.min(120, parseInt(bridgeSyncDelayInput.value, 10) || 0));
  const newChatVal = Math.max(0, Math.min(50, parseInt(bridgeNewChatEveryNInput.value, 10) || 0));
  state.settings.soundAlerts = bridgeSoundAlertToggle.checked;
  state.chatgptBridge = {
    ...(state.chatgptBridge || {}),
    enabled: bridgeEnabledToggle.checked,
    saveDir: bridgeSaveDirInput.value.trim(),
    driveFolderLink: bridgeDriveFolderLinkInput.value.trim(),
    syncDelaySeconds: delayVal,
    newChatEveryN: newChatVal,
    autoSubfolderByDateGroup: bridgeAutoSubfolderToggle.checked,
    autoPrefixPrompt: bridgeAutoPrefixToggle.checked,
    useSharedPool: bridgeUseSharedPoolToggle.checked,
    pool: Array.isArray(state.chatgptBridge?.pool) ? state.chatgptBridge.pool : [],
    triggerTag: bridgeTriggerTagInput.value.trim() || '[生图]',
    autoReplyMuse: bridgeAutoReplyToggle.checked,
    replyTemplate:
      bridgeReplyTemplateInput.value.trim() ||
      '图片已生成并同步到云端目录（{folder}），文件名：{filename}，请去该目录核对并继续下一步。'
  };
  const flowDelayVal = Math.max(0, Math.min(120, parseInt(flowSyncDelayInput.value, 10) || 0));
  state.flowBridge = {
    ...(state.flowBridge || {}),
    enabled: flowEnabledToggle.checked,
    flowUrl: flowUrlInput.value.trim() || 'https://labs.google/fx/tools/flow',
    saveDir: flowSaveDirInput.value.trim(),
    driveFolderLink: flowDriveFolderLinkInput.value.trim(),
    imageTriggerTag: flowImageTagInput.value.trim() || '[Flow生图]',
    videoTriggerTag: flowVideoTagInput.value.trim() || '[Flow视频]',
    syncDelaySeconds: flowDelayVal,
    autoSubfolderByDateGroup: flowAutoSubfolderToggle.checked,
    useSharedPool: flowUseSharedPoolToggle.checked,
    pool: Array.isArray(state.flowBridge?.pool) ? state.flowBridge.pool : [],
    autoReplyMuse: flowAutoReplyToggle.checked,
    replyTemplate:
      flowReplyTemplateInput.value.trim() ||
      'Google Flow {mediaType}已生成并同步到云端目录（{folder}），文件名：{filename}，请去该目录核对并继续下一步。'
  };
  await persist();
  bridgeModal.classList.add('hidden');
  showToast('🎨 本地 ChatGPT 自动生图桥接配置已保存');
});

chatgptTestRunBtn.addEventListener('click', async () => {
  const targetAcc = activeChatGptAccount || state.accounts[0];
  if (!targetAcc) {
    showToast('请先添加至少一个组员');
    return;
  }
  const raw = chatgptTestPromptInput.value.trim();
  if (!raw) {
    showToast('请输入测试提示词，格式：提示词 | 文件名.png');
    return;
  }
  const parts = raw.split(/[|｜]/);
  const promptText = (parts[0] || '').trim();
  const filename = (parts[1] || '').trim() || `test_${Date.now()}.png`;
  await executeChatGptImageBridge(targetAcc, promptText, filename);
});


/* ================= 笔记本小屏收纳折叠（顶部工具栏 & 指挥调度栏） ================= */
function applyCollapsibleLayoutState() {
  const topCollapsed = state?.settings?.collapseTopTools !== false;
  topbarCollapsibleDrawer.classList.toggle('collapsed', topCollapsed);
  if (commanderTopbar) commanderTopbar.classList.toggle('is-compact', topCollapsed);
  toggleTopToolsBtn.textContent = topCollapsed ? '☰ 顶部菜单 ▸' : '☰ 收起菜单 ▾';

  const dispatchCollapsed = state?.settings?.collapseCommanderDispatch !== false;
  cmdDispatchBody.classList.toggle('collapsed', dispatchCollapsed);
  cmdDispatchCard.classList.toggle('is-collapsed', dispatchCollapsed);
  cmdScopeTabsWrap.classList.toggle('hidden', dispatchCollapsed);
  cmdDispatchCollapsedHint.classList.toggle('hidden', !dispatchCollapsed);
  toggleDispatchBtn.textContent = dispatchCollapsed ? '▸ 展开下发' : '▾ 收起';
}

markAllReadBtn.addEventListener('click', async () => {
  let clearedCount = 0;
  (state.accounts || []).forEach((acc) => {
    if (acc.hasUnread) {
      acc.hasUnread = false;
      clearedCount += 1;
    }
  });
  await persist();
  if (quickFilter === 'unread') {
    renderCommanderFeed();
  } else {
    (state.accounts || []).forEach((acc) => patchEntityRowDOM(acc, false));
    if (typeof renderGroups === 'function') renderGroups();
  }
  showToast(clearedCount > 0 ? `✓ 已将 ${clearedCount} 个组员标为已读并消除红框` : '当前没有未读红框提示');
});

toggleTopToolsBtn.addEventListener('click', async () => {
  state.settings.collapseTopTools = !Boolean(state.settings.collapseTopTools);
  applyCollapsibleLayoutState();
  await persist();
});

toggleDispatchBtn.addEventListener('click', async () => {
  state.settings.collapseCommanderDispatch = !Boolean(state.settings.collapseCommanderDispatch);
  applyCollapsibleLayoutState();
  await persist();
});

/* ================= 🌊 Google Flow 生图 & 视频自动抓取桥接（含独立共享账号池） ================= */
function getFlowPartition(accountId) {
  return `persist:flow_${accountId}`;
}

function getFlowPoolPartition(poolId) {
  return `persist:flow_pool_${poolId}`;
}

function getEffectiveFlowSaveDir() {
  const fCfg = state?.flowBridge || {};
  const gCfg = state?.chatgptBridge || {};
  return (fCfg.saveDir || gCfg.saveDir || '').trim();
}

function getEffectiveFlowDriveLink() {
  const fCfg = state?.flowBridge || {};
  const gCfg = state?.chatgptBridge || {};
  return (fCfg.driveFolderLink || gCfg.driveFolderLink || '').trim();
}

function ensureFlowWebviewByKey(runnerKey, partition) {
  if (flowWebviewMap.has(runnerKey)) {
    return flowWebviewMap.get(runnerKey);
  }
  const flowUrl = (state?.flowBridge?.flowUrl || 'https://labs.google/fx/tools/flow').trim() || 'https://labs.google/fx/tools/flow';
  const wv = document.createElement('webview');
  wv.setAttribute('src', flowUrl);
  wv.setAttribute('partition', partition);
  wv.setAttribute('allowpopups', 'true');

  const entry = { el: wv, ready: false, id: runnerKey, partition };
  flowWebviewMap.set(runnerKey, entry);
  webviewPoolEl.appendChild(wv);

  wv.addEventListener('did-finish-load', () => {
    entry.ready = true;
  });
  return entry;
}

function ensureFlowWebview(account) {
  return ensureFlowWebviewByKey(account.id, getFlowPartition(account.id));
}

function openFlowModalForRunner({ runnerKey, partition, title, memberAccount = null }) {
  activeFlowAccount = memberAccount;
  activeFlowRunnerKey = runnerKey;
  activeFlowPartition = partition;
  activeFlowLabel = title;

  flowModalTitle.textContent = title;
  flowModalPartition.textContent = `独立会话: ${partition}`;
  flowStatusBadge.textContent = '独立本地会话';
  flowTestPromptInput.value = '';

  const entry = ensureFlowWebviewByKey(runnerKey, partition);
  flowWebviewHost.innerHTML = '';
  flowWebviewHost.appendChild(entry.el);
  flowModal.classList.remove('hidden');
}

function openMemberFlowModal(account) {
  openFlowModalForRunner({
    runnerKey: account.id,
    partition: getFlowPartition(account.id),
    title: `🌊 ${account.name} · 专属 Google Flow 工作台（生图 / 视频）`,
    memberAccount: account
  });
}

function closeMemberFlowModal() {
  if (activeFlowRunnerKey) {
    const entry = flowWebviewMap.get(activeFlowRunnerKey);
    if (entry && entry.el) webviewPoolEl.appendChild(entry.el);
  }
  activeFlowAccount = null;
  activeFlowRunnerKey = null;
  activeFlowPartition = '';
  flowModal.classList.add('hidden');
}

flowCloseBtn.addEventListener('click', closeMemberFlowModal);
flowReloadBtn.addEventListener('click', () => {
  if (!activeFlowRunnerKey) return;
  const entry = flowWebviewMap.get(activeFlowRunnerKey);
  if (entry && entry.el) entry.el.reload();
});
flowCookieBtn.addEventListener('click', () => {
  if (!activeFlowRunnerKey || !activeFlowPartition) return;
  const entry = ensureFlowWebviewByKey(activeFlowRunnerKey, activeFlowPartition);
  openCookieImportModal(activeFlowLabel || 'Google Flow', activeFlowPartition, entry.el);
});

// 切换 Flow 账号分类时推荐默认冷却时长（免费号 24h，Pro/Ultra 3h）
flowPoolNewCategorySelect.addEventListener('change', () => {
  const cat = flowPoolNewCategorySelect.value;
  if (cat === 'Pro号' || cat === 'Ultra号') {
    flowPoolNewCooldownInput.value = '3';
  } else {
    flowPoolNewCooldownInput.value = '24';
  }
});

function renderFlowPoolList() {
  const pool = state?.flowBridge?.pool || [];
  const now = Date.now();
  if (pool.length === 0) {
    flowPoolList.innerHTML = `<div class="muted">暂无 Flow 共享池账号，可在下方单条添加或点「📊 批量导入号池」。</div>`;
    return;
  }
  flowPoolList.innerHTML = '';
  pool.forEach((p) => {
    if (!p.category) p.category = '免费号';
    if (!Number.isFinite(Number(p.cooldownHours)) || Number(p.cooldownHours) <= 0) p.cooldownHours = 24;

    const inCooldown = p.cooldownUntil && p.cooldownUntil > now;
    if (!inCooldown && p.status === 'cooldown') {
      p.status = 'available';
      p.cooldownUntil = 0;
    }
    const isBusy = flowPoolBusyIds.has(p.id);
    const statusText = isBusy
      ? '🌊 生成中'
      : inCooldown
        ? `⏳ 冷却 (${formatRemainingCooldown(p.cooldownUntil - now)})`
        : p.status === 'auth_needed'
          ? '⚠️ 需验证/登录'
          : '✅ 可用';

    const row = document.createElement('div');
    row.className = 'pool-item-row';
    const catCls = getPoolCatBadgeClass(p.category);
    row.innerHTML = `
      <div class="pool-item-info">
        <span class="pool-cat-badge ${catCls}">${escapeHtml(p.category)}</span>
        <strong class="pool-name-txt" title="点击「改名」可修改备注">${escapeHtml(p.name)}</strong>
        <span class="badge">${escapeHtml(statusText)}</span>
        <span class="muted">已出 ${Number(p.usedCount || 0)} 次</span>
        <label class="pool-cooldown-edit" title="该账号额度耗尽后的冷却小时数">
          <span>冷却</span>
          <input type="number" class="pool-inline-num pool-cd-input" min="0.5" max="168" step="0.5" value="${escapeHtml(p.cooldownHours)}" />
          <span>h</span>
        </label>
        <select class="pool-inline-select pool-cat-select" title="修改账号分类">
          <option value="免费号" ${p.category === '免费号' ? 'selected' : ''}>免费号</option>
          <option value="Pro号" ${p.category === 'Pro号' ? 'selected' : ''}>Pro号</option>
          <option value="Ultra号" ${p.category === 'Ultra号' ? 'selected' : ''}>Ultra号</option>
          <option value="其他" ${!['免费号', 'Pro号', 'Ultra号'].includes(p.category) ? 'selected' : ''}>其他</option>
        </select>
      </div>
      <div class="pool-item-actions">
        <button type="button" class="btn-secondary xs-btn pool-open-btn">打开窗口</button>
        ${inCooldown || p.status === 'auth_needed' ? '<button type="button" class="btn-ghost xs-btn pool-reset-btn">恢复可用</button>' : ''}
        <button type="button" class="btn-ghost xs-btn pool-rename-btn">改名</button>
        <button type="button" class="btn-danger xs-btn pool-del-btn">删除</button>
      </div>
    `;

    row.querySelector('.pool-cd-input').addEventListener('change', async (e) => {
      const val = Math.max(0.5, Math.min(168, parseFloat(e.target.value) || 24));
      e.target.value = String(val);
      p.cooldownHours = val;
      await persist();
      showToast(`已将 Flow 号「${p.name}」冷却时长设为 ${val} 小时`);
    });

    row.querySelector('.pool-cat-select').addEventListener('change', async (e) => {
      p.category = e.target.value;
      await persist();
      renderFlowPoolList();
      showToast(`已将 Flow 号「${p.name}」分类修改为「${p.category}」`);
    });

    row.querySelector('.pool-rename-btn').addEventListener('click', async () => {
      const nextName = prompt('请输入新的账号备注名称：', p.name);
      if (nextName && nextName.trim()) {
        p.name = nextName.trim();
        await persist();
        renderFlowPoolList();
      }
    });

    row.querySelector('.pool-proxy-input')?.addEventListener('change', async (e) => {
      p.proxy = String(e.target.value || '').trim();
      await persist();
      showToast(`已更新「${p.name}」独立代理`);
    });
    row.querySelector('.pool-chrome-btn')?.addEventListener('click', async () => {
      const flowUrl = (flowUrlInput?.value || state?.flowBridge?.flowUrl || 'https://labs.google/fx/tools/flow').trim();
      const res = await window.deskAPI.flowLaunchChrome({
        slotId: p.id,
        slotName: p.name,
        url: flowUrl,
        proxy: p.proxy || ''
      });
      showToast(res?.message || (res?.ok ? '已打开真实 Chrome' : '启动失败'), 4500);
    });
    row.querySelector('.pool-open-btn').addEventListener('click', () => {
      bridgeModal.classList.add('hidden');
      openFlowModalForRunner({
        runnerKey: `flow_pool_${p.id}`,
        partition: getFlowPoolPartition(p.id),
        title: `🌊 Flow 共享号池 · [${p.category}] ${p.name}`,
        memberAccount: null
      });
    });

    const resetBtn = row.querySelector('.pool-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        p.status = 'available';
        p.cooldownUntil = 0;
        await persist();
        renderFlowPoolList();
        showToast(`已将 Flow 共享号「${p.name}」恢复为可用状态`);
      });
    }

    row.querySelector('.pool-del-btn').addEventListener('click', async () => {
      const entry = flowWebviewMap.get(`flow_pool_${p.id}`);
      if (entry && entry.el && entry.el.parentNode) entry.el.parentNode.removeChild(entry.el);
      flowWebviewMap.delete(`flow_pool_${p.id}`);
      state.flowBridge.pool = state.flowBridge.pool.filter((x) => x.id !== p.id);
      await persist();
      renderFlowPoolList();
      showToast(`已移除 Flow 共享号「${p.name}」`);
    });

    flowPoolList.appendChild(row);
  });
}

flowPoolAddBtn.addEventListener('click', async () => {
  const category = flowPoolNewCategorySelect.value || '免费号';
  const defaultCd = category === 'Pro号' || category === 'Ultra号' ? 3 : 24;
  const cooldownHours = Math.max(0.5, Math.min(168, parseFloat(flowPoolNewCooldownInput.value) || defaultCd));
  const name =
    flowPoolNewNameInput.value.trim() ||
    `Flow-${String((state.flowBridge.pool || []).length + 1).padStart(2, '0')}`;
  const extraRaw = flowPoolNewCookieInput.value.trim();
  const isJsonCookie = extraRaw.startsWith('[') || extraRaw.startsWith('{');
  const proxyVal = isJsonCookie ? '' : extraRaw;
  const cookieRaw = isJsonCookie ? extraRaw : '';
  const id = `fp${Date.now()}`;
  const newAcc = { id, name, category, cooldownHours, proxy: proxyVal, chromeLoggedIn: false, status: 'available', cooldownUntil: 0, usedCount: 0 };

  state.flowBridge.pool = state.flowBridge.pool || [];
  state.flowBridge.pool.push(newAcc);

  let msg = `已添加 Flow 槽位「${name}」（${category} · 冷却 ${cooldownHours}h${proxyVal ? ` · 代理 ${proxyVal}` : ''}），请点「🌐 打开登录窗」完成首次登录`;
  if (cookieRaw) {
    const res = await window.deskAPI.importCookiesJson({
      partitionName: getFlowPoolPartition(id),
      cookiesJson: cookieRaw
    });
    msg =
      res && res.ok
        ? `✅ 已添加 Flow 号「${name}」（${category} · ${cooldownHours}h）并导入 Cookie`
        : `已添加 Flow 号「${name}」，但 Cookie 导入失败：${res?.message || ''}`;
  }

  flowPoolNewNameInput.value = '';
  flowPoolNewCookieInput.value = '';
  await persist();
  renderFlowPoolList();
  showToast(msg, 3800);
});

function pickAvailableFlowPoolAccount(excludeIds = new Set()) {
  const pool = state?.flowBridge?.pool || [];
  const now = Date.now();
  const avail = pool
    .filter((p) => {
      if (excludeIds.has(p.id)) return false;
      if (flowPoolBusyIds.has(p.id)) return false;
      if (p.status === 'auth_needed') return false;
      if (p.cooldownUntil && p.cooldownUntil > now) return false;
      return true;
    })
    .sort((a, b) => Number(a.usedCount || 0) - Number(b.usedCount || 0));
  return avail[0] || null;
}

// Tab 切换：ChatGPT 生图 vs Google Flow 生图/视频
tabBridgeGpt.addEventListener('click', () => {
  tabBridgeGpt.classList.add('active');
  tabBridgeFlow.classList.remove('active');
  paneBridgeGpt.classList.remove('hidden');
  paneBridgeFlow.classList.add('hidden');
});

tabBridgeFlow.addEventListener('click', () => {
  tabBridgeFlow.classList.add('active');
  tabBridgeGpt.classList.remove('active');
  paneBridgeFlow.classList.remove('hidden');
  paneBridgeGpt.classList.add('hidden');
});

flowSelectFolderBtn.addEventListener('click', async () => {
  const res = await window.deskAPI.selectFolder();
  if (res && res.ok && res.dirPath) {
    flowSaveDirInput.value = res.dirPath;
  }
});

// 页面内脚本：在 Google Flow 页面输入提示词并点击生成
async function sendFlowPromptInPage(promptText) {
  try {
    const bodyText = (document.body && document.body.innerText) || '';
    const lowerBody = bodyText.toLowerCase();
    if (
      (lowerBody.includes('sign in') && !document.querySelector('textarea, [contenteditable="true"]')) ||
      (bodyText.includes('登录') && !document.querySelector('textarea, [contenteditable="true"]'))
    ) {
      return { ok: false, isAuthError: true, reason: 'Google Flow 尚未登录（请点顶部 🍪 导入 Cookie 或在窗口中登录 Google 账号）' };
    }

    const collectInputs = () =>
      Array.from(document.querySelectorAll('textarea, [contenteditable="true"], [role="textbox"]')).filter((el) => {
        if (el.disabled || el.readOnly) return false;
        const st = window.getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden') return false;
        const r = el.getBoundingClientRect();
        return r.width > 80 && r.height > 20;
      });

    let inputs = [];
    for (let i = 0; i < 15; i += 1) {
      inputs = collectInputs();
      if (inputs.length > 0) break;
      await new Promise((r) => setTimeout(r, 400));
    }
    if (inputs.length === 0) {
      return { ok: false, isAuthError: true, reason: '未找到 Google Flow 提示词输入框（请确认已登录并进入项目界面）' };
    }

    // 记录发送前已有的图片与视频 URL，避免抓到旧素材
    const beforeMedia = [];
    document.querySelectorAll('img').forEach((img) => {
      const s = img.currentSrc || img.src || '';
      if (s) beforeMedia.push(s);
    });
    document.querySelectorAll('video, video source').forEach((v) => {
      const s = v.currentSrc || v.src || '';
      if (s) beforeMedia.push(s);
    });

    inputs.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width);
    const inputEl = inputs[0];
    inputEl.scrollIntoView({ block: 'center' });
    inputEl.focus();

    if (inputEl.tagName === 'TEXTAREA') {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
      if (setter) setter.call(inputEl, promptText);
      else inputEl.value = promptText;
      inputEl.dispatchEvent(new InputEvent('input', { bubbles: true, data: promptText, inputType: 'insertText' }));
      inputEl.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      try {
        document.execCommand('selectAll', false, null);
        document.execCommand('insertText', false, promptText);
      } catch (_) {
        inputEl.textContent = promptText;
      }
      inputEl.dispatchEvent(new InputEvent('input', { bubbles: true, data: promptText, inputType: 'insertText' }));
    }

    await new Promise((r) => setTimeout(r, 350));

    // 查找生成/发送按钮（arrow_forward / Generate / Create / 发送 / 生成）
    const inputRect = inputEl.getBoundingClientRect();
    const btns = Array.from(document.querySelectorAll('button')).filter((btn) => {
      if (btn.disabled) return false;
      const r = btn.getBoundingClientRect();
      if (r.width < 18 || r.height < 18) return false;
      const txt = (
        (btn.innerText || '') +
        ' ' +
        (btn.getAttribute('aria-label') || '') +
        ' ' +
        (btn.getAttribute('title') || '')
      ).toLowerCase();
      if (
        txt.includes('generate') ||
        txt.includes('create') ||
        txt.includes('arrow_forward') ||
        txt.includes('send') ||
        txt.includes('生成') ||
        txt.includes('创建')
      ) {
        return true;
      }
      const nearY = Math.abs(r.top - inputRect.top) < 120;
      return nearY && r.left >= inputRect.left;
    });

    if (btns.length > 0) {
      btns[btns.length - 1].click();
    } else {
      inputEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
    }

    return { ok: true, beforeMedia };
  } catch (err) {
    return { ok: false, reason: String(err) };
  }
}

// 页面内脚本：巡检 Google Flow 最新生成的图片或视频（含限流/点数不足检测）
async function inspectFlowLatestMediaInPage(mediaType, beforeMediaList) {
  try {
    const beforeSet = new Set(Array.isArray(beforeMediaList) ? beforeMediaList : []);
    const bodyText = ((document.body && document.body.innerText) || '').toLowerCase();
    if (
      bodyText.includes('quota exceeded') ||
      bodyText.includes('rate limit') ||
      bodyText.includes('too many requests') ||
      bodyText.includes('not enough credits') ||
      bodyText.includes('insufficient credits') ||
      bodyText.includes('out of credits') ||
      bodyText.includes('limit reached') ||
      bodyText.includes('额度已用完') ||
      bodyText.includes('点数不足') ||
      bodyText.includes('配额已满') ||
      bodyText.includes('请求过多')
    ) {
      return { status: 'error', isQuotaError: true, reason: 'Google Flow 账号点数不足或触发限流' };
    }
    if (
      bodyText.includes('something went wrong') ||
      bodyText.includes('unable to generate') ||
      bodyText.includes('policy violation') ||
      bodyText.includes('生成失败')
    ) {
      return { status: 'error', reason: 'Google Flow 提示生成失败或触发安全策略限制' };
    }

    if (mediaType === 'video') {
      const videos = Array.from(document.querySelectorAll('video')).filter((v) => {
        const src = v.currentSrc || v.src || v.querySelector('source')?.src || '';
        if (!src || beforeSet.has(src)) return false;
        const r = v.getBoundingClientRect();
        return r.width >= 120 && r.height >= 90;
      });
      if (videos.length === 0) {
        return { status: 'pending' };
      }
      const targetVid = videos[videos.length - 1];
      const vidUrl = targetVid.currentSrc || targetVid.src || targetVid.querySelector('source')?.src || '';
      if (vidUrl.startsWith('blob:')) {
        const resp = await fetch(vidUrl);
        const blob = await resp.blob();
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        return { status: 'ready', dataUrl };
      }
      if (vidUrl.startsWith('data:video/')) {
        return { status: 'ready', dataUrl: vidUrl };
      }
      return { status: 'ready', mediaUrl: vidUrl };
    } else {
      const imgs = Array.from(document.querySelectorAll('img')).filter((img) => {
        const src = img.currentSrc || img.src || '';
        if (!src || beforeSet.has(src)) return false;
        if (src.includes('avatar') || src.includes('icon') || src.includes('favicon') || src.includes('googleusercontent.com/a/')) {
          return false;
        }
        if (!img.complete) return false;
        const nw = img.naturalWidth || 0;
        const nh = img.naturalHeight || 0;
        const r = img.getBoundingClientRect();
        return (nw >= 256 && nh >= 256) || (r.width >= 180 && r.height >= 180);
      });
      if (imgs.length === 0) {
        return { status: 'pending' };
      }
      const targetImg = imgs[imgs.length - 1];
      const imgUrl = targetImg.currentSrc || targetImg.src || '';
      if (imgUrl.startsWith('blob:')) {
        const resp = await fetch(imgUrl);
        const blob = await resp.blob();
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        return { status: 'ready', dataUrl };
      }
      if (imgUrl.startsWith('data:image/')) {
        return { status: 'ready', dataUrl: imgUrl };
      }
      return { status: 'ready', mediaUrl: imgUrl };
    }
  } catch (err) {
    return { status: 'error', reason: String(err) };
  }
}

async function executeFlowBridge(account, mediaType, promptText, filename, excludedPoolIds = new Set()) {
  const saveDir = getEffectiveFlowSaveDir();
  if (!saveDir) {
    appendBridgeLog(`⚠️ [${account.name}] Google Flow 未设置本地保存目录，请先在「🎨 生图/Flow桥接」中配置`);
    showToast(`⚠️ [${account.name}] 请先设置本地保存目录`, 4000);
    return false;
  }

  if (excludedPoolIds.size === 0 && flowBusyAccounts.has(account.id)) {
    appendBridgeLog(`⏳ [${account.name}] 当前已有 Google Flow 任务正在生成中，请稍候...`);
    showToast(`⏳ [${account.name}] Google Flow 正在生成上一项，请稍候`);
    return false;
  }

  flowBusyAccounts.add(account.id);
  const fCfg = state.flowBridge || {};

  let selectedFlowPoolAcc = null;
  let runnerKey = account.id;
  let runnerPartition = getFlowPartition(account.id);
  let runnerLabel = account.name;

  const usePool = Boolean(fCfg.useSharedPool) && Array.isArray(fCfg.pool) && fCfg.pool.length > 0;
  if (usePool) {
    selectedFlowPoolAcc = pickAvailableFlowPoolAccount(excludedPoolIds);
    if (!selectedFlowPoolAcc) {
      flowBusyAccounts.delete(account.id);
      const errMsg = 'Google Flow 共享号池暂无可用账号（全部在冷却或需验证），请补充新号或恢复冷却';
      appendBridgeLog(`❌ [${account.name}] ${errMsg}`);
      bumpDailyStat('imgFail');
      triggerSystemAlert(`❌ Flow 号池不可用 [${account.name}]`, errMsg, true);
      showToast(`❌ ${errMsg}`, 4500);
      return false;
    }
    flowPoolBusyIds.add(selectedFlowPoolAcc.id);
    runnerKey = `flow_pool_${selectedFlowPoolAcc.id}`;
    runnerPartition = getFlowPoolPartition(selectedFlowPoolAcc.id);
    runnerLabel = `${account.name}→Flow号池:${selectedFlowPoolAcc.name}`;
  }

  const isVideo = mediaType === 'video';
  const mediaLabel = isVideo ? '视频' : '图片';
  const defaultExt = isVideo ? '.mp4' : '.png';
  let safeFile = (filename || `${account.name}_flow_${Date.now()}${defaultExt}`).trim();
  if (!/\.(png|jpg|jpeg|webp|mp4|webm|mov)$/i.test(safeFile)) {
    safeFile += defaultExt;
  }

  appendBridgeLog(`🌊 [${runnerLabel}] 启动 Google Flow ${mediaLabel}任务：${safeFile}`);
  showToast(`🌊 [${runnerLabel}] 正在后台通过 Google Flow 生成${mediaLabel}...`);

  let needFailoverRetry = false;

  try {
    const entry = ensureFlowWebviewByKey(runnerKey, runnerPartition);
    if (!entry.ready) {
      await new Promise((resolve) => {
        const t = setTimeout(resolve, 7500);
        entry.el.addEventListener(
          'did-finish-load',
          () => {
            clearTimeout(t);
            setTimeout(resolve, 1600);
          },
          { once: true }
        );
      });
    }

    const sendCode = `(${sendFlowPromptInPage.toString()})(${JSON.stringify(promptText)})`;
    const sendRes = await entry.el.executeJavaScript(sendCode, true);
    if (!sendRes || !sendRes.ok) {
      const errMsg = sendRes?.reason || '发送提示词到 Google Flow 失败';
      if (selectedFlowPoolAcc && sendRes?.isAuthError) {
        selectedFlowPoolAcc.status = 'auth_needed';
        await persist();
        renderFlowPoolList();
        excludedPoolIds.add(selectedFlowPoolAcc.id);
        appendBridgeLog(`⚠️ [${runnerLabel}] ${errMsg}，自动尝试切换下一个 Flow 共享号...`);
        needFailoverRetry = true;
        return false;
      }
      appendBridgeLog(`❌ [${runnerLabel}] Flow 发送失败：${errMsg}`);
      bumpDailyStat('imgFail');
      triggerSystemAlert(`❌ Google Flow 失败 [${account.name}]`, errMsg, true);
      showToast(`❌ [${account.name}] ${errMsg}`, 4500);
      return false;
    }

    appendBridgeLog(`⏳ [${runnerLabel}] 已提交到 Google Flow，等待${mediaLabel}渲染完成...`);
    const beforeMedia = sendRes.beforeMedia || [];

    const maxSteps = isVideo ? 80 : 50;
    let foundResult = null;
    for (let step = 0; step < maxSteps; step += 1) {
      await new Promise((r) => setTimeout(r, 3000));
      try {
        const curEntry = flowWebviewMap.get(runnerKey);
        if (!curEntry || !curEntry.el) continue;
        const pollCode = `(${inspectFlowLatestMediaInPage.toString()})(${JSON.stringify(mediaType)}, ${JSON.stringify(beforeMedia)})`;
        const pollRes = await curEntry.el.executeJavaScript(pollCode, true);
        if (pollRes && pollRes.status === 'error') {
          if (selectedFlowPoolAcc && (pollRes.isQuotaError || pollRes.isAuthError)) {
            if (pollRes.isQuotaError) {
              const cdHours = Math.max(0.5, Number(selectedFlowPoolAcc.cooldownHours ?? 24));
              selectedFlowPoolAcc.status = 'cooldown';
              selectedFlowPoolAcc.cooldownUntil = Date.now() + cdHours * 60 * 60 * 1000;
              appendBridgeLog(`🔄 [${runnerLabel}] ${pollRes.reason}，自动进入 ${cdHours} 小时冷却并切换下一个可用 Flow 号重试...`);
            } else {
              selectedFlowPoolAcc.status = 'auth_needed';
              appendBridgeLog(`🔄 [${runnerLabel}] ${pollRes.reason}，标记为需验证并切换下一个可用 Flow 号重试...`);
            }
            await persist();
            renderFlowPoolList();
            excludedPoolIds.add(selectedFlowPoolAcc.id);
            needFailoverRetry = true;
            return false;
          }
          appendBridgeLog(`❌ [${runnerLabel}] ${pollRes.reason}`);
          bumpDailyStat('imgFail');
          triggerSystemAlert(`❌ Google Flow 异常 [${account.name}]`, pollRes.reason, true);
          showToast(`❌ [${account.name}] ${pollRes.reason}`, 4500);
          return false;
        }
        if (pollRes && pollRes.status === 'ready') {
          await new Promise((r) => setTimeout(r, 2500));
          const finalRes = await curEntry.el.executeJavaScript(pollCode, true);
          foundResult = finalRes && finalRes.status === 'ready' ? finalRes : pollRes;
          break;
        }
      } catch (_) {}
    }

    if (!foundResult) {
      appendBridgeLog(`❌ [${runnerLabel}] Google Flow 等待${mediaLabel}超时，可点「🌊 Flow」手动点顶部抓取按钮保存`);
      bumpDailyStat('imgFail');
      triggerSystemAlert(`⏳ Google Flow 超时 [${account.name}]`, `${safeFile} 等待超时`, true);
      showToast(`⏳ [${account.name}] Google Flow 等待超时，可点开 🌊 Flow 手动抓取`, 4500);
      return false;
    }

    const subPath = fCfg.autoSubfolderByDateGroup
      ? `${getTodayKey()}/${getGroupName(account.groupId)}`
      : '';

    const saveRes = await window.deskAPI.saveChatGptImage({
      saveDir,
      subPath,
      filename: safeFile,
      imageUrl: foundResult.mediaUrl || '',
      dataUrl: foundResult.dataUrl || '',
      partitionName: runnerPartition
    });

    if (!saveRes || !saveRes.ok) {
      appendBridgeLog(`❌ [${runnerLabel}] Flow ${mediaLabel}保存失败：${saveRes?.message || '未知错误'}`);
      bumpDailyStat('imgFail');
      showToast(`❌ 保存失败：${saveRes?.message || '未知错误'}`, 4500);
      return false;
    }

    if (selectedFlowPoolAcc) {
      selectedFlowPoolAcc.usedCount = Number(selectedFlowPoolAcc.usedCount || 0) + 1;
      await persist();
      renderFlowPoolList();
    }

    bumpDailyStat('imgSuccess');
    const kb = saveRes.bytes ? ` (${Math.round(saveRes.bytes / 1024)} KB)` : '';
    appendBridgeLog(`✅ [${runnerLabel}] Google Flow ${mediaLabel}已静默保存${kb}：${saveRes.filePath}`);
    showToast(`✅ [${account.name}] Flow ${mediaLabel}已保存：${saveRes.relativePath || saveRes.filename}`, 4200);

    if (fCfg.autoReplyMuse !== false) {
      const delaySec = Math.max(0, Math.min(120, Number(fCfg.syncDelaySeconds ?? 15)));
      if (delaySec > 0) {
        appendBridgeLog(`⏳ [${account.name}] 等待 ${delaySec} 秒让云端同步...`);
        await new Promise((r) => setTimeout(r, delaySec * 1000));
      }
      const baseFolder = getEffectiveFlowDriveLink() || saveDir || 'Google Drive 同步目录';
      const folderInfo = saveRes.subPath ? `${baseFolder} 的子目录「${saveRes.subPath}」` : baseFolder;
      const tpl =
        fCfg.replyTemplate ||
        'Google Flow {mediaType}已生成并同步到云端目录（{folder}），文件名：{filename}，请去该目录核对并继续下一步。';
      const replyMsg = tpl
        .replaceAll('{mediaType}', mediaLabel)
        .replaceAll('{filename}', saveRes.filename)
        .replaceAll('{folder}', folderInfo);
      await sendDirectReplyToAccount(account, replyMsg, null, null, true);
      appendBridgeLog(`📨 [${account.name}] 已自动通知 Muse：${replyMsg}`);
    }
    return true;
  } catch (err) {
    appendBridgeLog(`❌ [${runnerLabel}] Google Flow 桥接异常：${err.message || err}`);
    bumpDailyStat('imgFail');
    return false;
  } finally {
    if (selectedFlowPoolAcc) flowPoolBusyIds.delete(selectedFlowPoolAcc.id);
    flowBusyAccounts.delete(account.id);
    if (needFailoverRetry) {
      setTimeout(() => {
        executeFlowBridge(account, mediaType, promptText, filename, excludedPoolIds);
      }, 1000);
    }
  }
}

async function grabCurrentFlowMediaManually(mediaType) {
  if (!activeFlowRunnerKey || !activeFlowPartition) return;
  const saveDir = getEffectiveFlowSaveDir();
  if (!saveDir) {
    showToast('请先在「🎨 生图/Flow桥接」设置本地保存目录', 3600);
    return;
  }
  const entry = flowWebviewMap.get(activeFlowRunnerKey);
  if (!entry || !entry.el) return;
  const isVideo = mediaType === 'video';
  const mediaLabel = isVideo ? '视频' : '图片';
  const ext = isVideo ? '.mp4' : '.png';

  try {
    const code = `(${inspectFlowLatestMediaInPage.toString()})(${JSON.stringify(mediaType)}, [])`;
    const res = await entry.el.executeJavaScript(code, true);
    if (!res || res.status !== 'ready') {
      showToast(res?.reason || `当前 Google Flow 页面未检测到已生成的${mediaLabel}`);
      return;
    }
    const rawInput = flowTestPromptInput.value.trim();
    const parts = rawInput.split(/[|｜]/);
    const baseName = activeFlowAccount ? activeFlowAccount.name : 'flow_pool';
    let filename = (parts[1] || '').trim() || `${baseName}_flow_${Date.now()}${ext}`;
    if (!/\.(png|jpg|jpeg|webp|mp4|webm|mov)$/i.test(filename)) filename += ext;

    const fCfg = state.flowBridge || {};
    const subPath =
      fCfg.autoSubfolderByDateGroup && activeFlowAccount
        ? `${getTodayKey()}/${getGroupName(activeFlowAccount.groupId)}`
        : fCfg.autoSubfolderByDateGroup
          ? getTodayKey()
          : '';

    const saveRes = await window.deskAPI.saveChatGptImage({
      saveDir,
      subPath,
      filename,
      imageUrl: res.mediaUrl || '',
      dataUrl: res.dataUrl || '',
      partitionName: activeFlowPartition
    });
    if (saveRes && saveRes.ok) {
      appendBridgeLog(`✅ [${activeFlowLabel}] 手动抓取 Flow ${mediaLabel}成功：${saveRes.filePath}`);
      showToast(`✅ 已保存 Flow ${mediaLabel}：${saveRes.relativePath || saveRes.filename}`, 3600);
    } else {
      showToast(saveRes?.message || '保存失败', 4000);
    }
  } catch (err) {
    showToast(`抓取失败：${err.message || err}`, 4000);
  }
}

flowGrabImageBtn.addEventListener('click', () => grabCurrentFlowMediaManually('image'));
flowGrabVideoBtn.addEventListener('click', () => grabCurrentFlowMediaManually('video'));

flowTestRunBtn.addEventListener('click', async () => {
  const targetAcc = activeFlowAccount || state.accounts[0];
  if (!targetAcc) {
    showToast('请先添加至少一个组员');
    return;
  }
  const raw = flowTestPromptInput.value.trim();
  if (!raw) {
    showToast('请输入提示词，格式：提示词 | 文件名(.png 或 .mp4)');
    return;
  }
  const mediaType = flowTestTypeSelect.value || 'image';
  const ext = mediaType === 'video' ? '.mp4' : '.png';
  const parts = raw.split(/[|｜]/);
  const promptText = (parts[0] || '').trim();
  const filename = (parts[1] || '').trim() || `${targetAcc.name}_flow_${Date.now()}${ext}`;
  await executeFlowBridge(targetAcc, mediaType, promptText, filename);
});

flowTestPromptInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    flowTestRunBtn.click();
  }
});

async function evaluateFlowBridgeForAccount(account, incomingMsg) {
  const fCfg = state?.flowBridge;
  if (!fCfg || !fCfg.enabled || !incomingMsg) return;

  const imgTag = (fCfg.imageTriggerTag || '[Flow生图]').trim();
  const vidTag = (fCfg.videoTriggerTag || '[Flow视频]').trim();

  let matchedTag = '';
  let mediaType = 'image';
  if (vidTag && incomingMsg.includes(vidTag)) {
    matchedTag = vidTag;
    mediaType = 'video';
  } else if (imgTag && incomingMsg.includes(imgTag)) {
    matchedTag = imgTag;
    mediaType = 'image';
  } else {
    return;
  }

  const dedupeKey = `flow:${account.id}:${incomingMsg}`;
  if (processedBridgeKeys.has(dedupeKey)) return;
  processedBridgeKeys.add(dedupeKey);

  const idx = incomingMsg.indexOf(matchedTag);
  const body = incomingMsg.slice(idx + matchedTag.length).trim();
  if (!body) return;

  const parts = body.split(/[|｜]/);
  const promptText = (parts[0] || '').trim();
  const ext = mediaType === 'video' ? '.mp4' : '.png';
  const filename = (parts[1] || '').trim() || `${account.name}_flow_${Date.now()}${ext}`;
  if (!promptText) return;

  await executeFlowBridge(account, mediaType, promptText, filename);
}

/* ================= 初始化 ================= */
const autoSleepMinsInput = document.getElementById('autoSleepMinsInput');
const rollingWakeIntervalInput = document.getElementById('rollingWakeIntervalInput');
const rollingWakeStayInput = document.getElementById('rollingWakeStayInput');

function getAutoSleepMinutes() {
  const v = Number(state?.settings?.autoSleepIdleMinutes ?? 15);
  return Math.max(0, Math.min(120, Number.isFinite(v) ? v : 15));
}

function getRollingWakeIntervalMinutes() {
  const v = Number(state?.settings?.rollingWakeIntervalMinutes ?? 15);
  return Math.max(0, Math.min(240, Number.isFinite(v) ? v : 15));
}

function getRollingWakeStaySeconds() {
  const v = Number(state?.settings?.rollingWakeStaySeconds ?? 60);
  return Math.max(15, Math.min(600, Number.isFinite(v) ? v : 60));
}

async function runRollingWakeCycle() {
  const intervalMins = getRollingWakeIntervalMinutes();
  if (intervalMins <= 0) return;
  const allAccounts = state.accounts || [];
  if (allAccounts.length === 0) return;

  // 找出当前处于休眠中的组员，按游标分批唤醒
  const sleepingAccounts = allAccounts.filter((a) => !webviewMap.has(a.id));
  if (sleepingAccounts.length === 0) return;

  const limit = getMaxActiveSessions();
  const freeSlots = Math.max(1, limit - webviewMap.size);
  const batchSize = Math.min(sleepingAccounts.length, freeSlots);

  const batch = [];
  for (let i = 0; i < batchSize; i += 1) {
    const idx = (rollingWakeCursor + i) % sleepingAccounts.length;
    batch.push(sleepingAccounts[idx]);
  }
  rollingWakeCursor = (rollingWakeCursor + batchSize) % sleepingAccounts.length;

  const staySec = getRollingWakeStaySeconds();
  rollingWakeActiveBatchIds = new Set(batch.map((a) => a.id));

  appendApproverLog(`🌙 [定时轮巡唤醒] 唤醒 ${batch.length} 名组员（${batch.map((b) => b.name).join(', ')}），停留抓包 ${staySec} 秒...`);
  batch.forEach((acc) => {
    wakeSession(acc.id, acc.url, false);
  });

  // 在停留期间主动补抓两次消息，确保捕捉到最新 [报告组长] / [生图] / [Flow]
  const midDelay = Math.max(8000, Math.floor((staySec * 1000) / 2));
  setTimeout(() => {
    batch.forEach((acc) => {
      if (webviewMap.has(acc.id)) captureLatestForAccount(acc, true);
    });
  }, midDelay);

  if (rollingWakeReleaseTimer) clearTimeout(rollingWakeReleaseTimer);
  rollingWakeReleaseTimer = setTimeout(() => {
    let sleptCount = 0;
    batch.forEach((acc) => {
      rollingWakeActiveBatchIds.delete(acc.id);
      if (activeAccount && activeAccount.id === acc.id) return;
      if (acc.pinned) return;
      // 若该组员刚触发了 [报告组长] 正在等待组长裁定，或者正在生图/Flow中，则保留唤醒不休眠
      if (waitingLeaderMemberIds.has(acc.id)) return;
      if (bridgeBusyAccounts.has(acc.id) || flowBusyAccounts.has(acc.id)) return;
      if (sleepSessionById(acc.id, true)) {
        sleptCount += 1;
      }
    });
    if (sleptCount > 0) {
      appendApproverLog(`💤 [定时轮巡结束] 停留抓包完毕，已自动休眠 ${sleptCount} 名无异常组员释放内存`);
    }
  }, staySec * 1000);
}

function restartRollingWakeScheduler() {
  if (rollingWakeIntervalTimer) {
    clearInterval(rollingWakeIntervalTimer);
    rollingWakeIntervalTimer = null;
  }
  const mins = getRollingWakeIntervalMinutes();
  if (mins <= 0) return;
  rollingWakeIntervalTimer = setInterval(() => {
    runRollingWakeCycle();
  }, mins * 60 * 1000);
}

autoSleepMinsInput.addEventListener('change', async () => {
  const v = Math.max(0, Math.min(120, parseInt(autoSleepMinsInput.value, 10) || 0));
  autoSleepMinsInput.value = String(v);
  state.settings.autoSleepIdleMinutes = v;
  await persist();
  showToast(v === 0 ? '已设为永不自动休眠（手动休眠或超上限才休眠）' : `空闲 ${v} 分钟无新动态后自动休眠`);
});

rollingWakeIntervalInput.addEventListener('change', async () => {
  const v = Math.max(0, Math.min(240, parseInt(rollingWakeIntervalInput.value, 10) || 0));
  rollingWakeIntervalInput.value = String(v);
  state.settings.rollingWakeIntervalMinutes = v;
  await persist();
  restartRollingWakeScheduler();
  showToast(
    v === 0
      ? '已关闭定时分批轮巡唤醒'
      : `🌙 已设置每 ${v} 分钟自动分批唤醒休眠组员（每次停留抓包 ${getRollingWakeStaySeconds()} 秒）`,
    3600
  );
});

rollingWakeStayInput.addEventListener('change', async () => {
  const v = Math.max(15, Math.min(600, parseInt(rollingWakeStayInput.value, 10) || 60));
  rollingWakeStayInput.value = String(v);
  state.settings.rollingWakeStaySeconds = v;
  await persist();
  showToast(`🌙 每次轮巡唤醒停留抓包时长已设为 ${v} 秒`);
});

function autoWakeConfiguredAccounts() {
  const limit = getMaxActiveSessions();
  // 优先唤醒组长 Muse 与置顶/当前分组组员
  wakeSession(state.leader.id, state.leader.url, true);
  const priorityList = [
    ...state.accounts.filter((a) => a.pinned),
    ...state.accounts.filter((a) => !a.pinned)
  ];
  for (const acc of priorityList) {
    if (webviewMap.size >= limit) break;
    wakeSession(acc.id, acc.url, false);
  }
  updateSummaryCounters();
}

(async function init() {
  state = await window.deskAPI.getState();
  if (state.settings.maxActiveSessions === 5 && state.accounts.length <= 20) {
    // 升级到 v0.10.0 时若仍为旧默认 5，自动提升默认上限为 20 以支持批量自动巡检
    state.settings.maxActiveSessions = 20;
    await persist();
  }
  maxActiveInput.value = String(getMaxActiveSessions());
  autoSleepMinsInput.value = String(getAutoSleepMinutes());
  rollingWakeIntervalInput.value = String(getRollingWakeIntervalMinutes());
  rollingWakeStayInput.value = String(getRollingWakeStaySeconds());
  applyThemeAndDecor();
  applyKeepAwakeState(Boolean(state.settings.keepAwake), true);
  applyCollapsibleLayoutState();
  fullRender();
  renderMiniDashboard();
  restartRollingWakeScheduler();

  // 启动后自动按上限唤醒账号开始后台自动抓消息（不用一会点一下一会点一下）
  setTimeout(() => {
    autoWakeConfiguredAccounts();
  }, 600);

  // 12 秒轮询：自动抓取所有已唤醒账号的最新消息
  setInterval(() => {
    state.accounts.forEach((acc) => {
      const entry = webviewMap.get(acc.id);
      if (entry && entry.ready) captureLatestForAccount(acc, true);
    });
    const leaderEntry = webviewMap.get(state.leader.id);
    if (leaderEntry && leaderEntry.ready) captureLatestForLeader(true);
  }, 12000);

  // 每 60 秒检查一次：超设定空闲分钟且非当前查看/置顶账号自动休眠释放内存
  setInterval(() => {
    const idleMins = getAutoSleepMinutes();
    if (idleMins <= 0) return;
    const thresholdMs = idleMins * 60 * 1000;
    const now = Date.now();
    webviewMap.forEach((entry, id) => {
      if (activeAccount && activeAccount.id === id) return;
      if (currentView === 'leader' && id === state.leader.id) return;
      if (id === state.leader.id && state.leader.pinned) return;
      const acc = state.accounts.find((a) => a.id === id);
      if (acc && acc.pinned) return;
      if (waitingLeaderMemberIds.has(id) || rollingWakeActiveBatchIds.has(id)) return;
      if (now - entry.lastUsed > thresholdMs) {
        sleepSessionById(id, true);
      }
    });
  }, 60000);

  // 4 秒轮询：对所有已唤醒会话运行自动审批引擎
  setInterval(() => {
    if (!state?.approver?.enabled) return;
    webviewMap.forEach((entry) => {
      if (entry.ready) runAutoApproverOnWebview(entry);
    });
  }, 4000);

  // 30 秒轮询：刷新「今日产出与异常」迷你看板（检测超 30 分钟无动静组员）
  setInterval(() => {
    renderMiniDashboard();
  }, 30000);
})();


/* ================= VideoKit 本地剪辑桥接（方案 1 + 2 + 3 · v0.15.8） ================= */
const vkProcessedMsgKeys = new Set();

function getVideoKitConfig() {
  if (!state.videoKit) {
    state.videoKit = {
      sourceDir: '',
      port: 5080,
      bridgeEnabled: false,
      triggerTag: '[VK渲染]',
      outputDir: '',
      syncDir: '',
      autoReply: true,
      replyTemplate: '✅ VideoKit 已完成字幕压制并存入同步目录：{filename}（预设：{preset}），请继续下一步。',
      watchEnabled: false,
      watchRoot: '',
      alignLanguage: 'auto',
      voiceBgVolume: 0,
      chromeExtDir: '',
      chromeSnapSplit: true,
      autoLaunchChrome: false,
      recipes: []
    };
  }
  if (!Array.isArray(state.videoKit.recipes)) state.videoKit.recipes = [];
  if (typeof state.videoKit.chromeExtDir !== 'string') state.videoKit.chromeExtDir = '';
  if (typeof state.videoKit.chromeSnapSplit !== 'boolean') state.videoKit.chromeSnapSplit = true;
  if (typeof state.videoKit.autoLaunchChrome !== 'boolean') state.videoKit.autoLaunchChrome = false;
  if (!state.videoKit.alignLanguage) state.videoKit.alignLanguage = 'auto';
  if (!Number.isFinite(Number(state.videoKit.voiceBgVolume))) state.videoKit.voiceBgVolume = 0;
  return state.videoKit;
}

function extractBalancedJsonFromText(rawText) {
  const start = rawText.indexOf('{');
  if (start === -1) return null;
  let depth = 0;
  let inStr = false;
  let escaped = false;
  for (let i = start; i < rawText.length; i += 1) {
    const ch = rawText[i];
    if (inStr) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inStr = false;
      }
    } else {
      if (ch === '"') inStr = true;
      else if (ch === '{') depth += 1;
      else if (ch === '}') {
        depth -= 1;
        if (depth === 0) {
          return rawText.slice(start, i + 1);
        }
      }
    }
  }
  return rawText.slice(start);
}

async function refreshVideoKitStatusUI() {
  const badge = document.getElementById('vkServerStatusBadge');
  if (!badge) return;
  const cfg = getVideoKitConfig();
  const port = Number(document.getElementById('vkPortInput')?.value || cfg.port || 5080);
  try {
    const res = await window.deskAPI.vkStatus({ port });
    const rt = res?.runtime;
    const srcInput = document.getElementById('vkSourceDirInput');
    if (rt?.sourceDir && srcInput && !srcInput.value.trim()) {
      srcInput.value = rt.sourceDir;
    }
    const rtBadge = rt?.detected ? ' · 📦内置环境就绪' : '';
    if (res && res.running) {
      badge.textContent = `🟢 运行中 (localhost:${port})${rtBadge}`;
      badge.style.background = 'rgba(16,185,129,0.22)';
    } else {
      badge.textContent = `⚪ 未启动 (localhost:${port})${rtBadge}`;
      badge.style.background = 'rgba(148,163,184,0.22)';
    }
  } catch (_) {
    badge.textContent = '⚪ 未连接';
  }
  const chromeBadge = document.getElementById('vkChromeStatusBadge');
  if (chromeBadge && window.deskAPI?.vkChromeStatus) {
    try {
      const cres = await window.deskAPI.vkChromeStatus({});
      if (cres && cres.running) {
        chromeBadge.textContent = '🟢 专属剪辑窗运行中';
        chromeBadge.style.background = 'rgba(16,185,129,0.22)';
      } else {
        chromeBadge.textContent = cres?.detectedChrome ? '⚪ 未启动（已检测到 Chrome）' : '⚠️ 未检测到 Chrome';
        chromeBadge.style.background = 'rgba(148,163,184,0.22)';
      }
    } catch (_) {}
  }
}

async function evaluateVideoKitBridgeForAccount(account, incomingMsg) {
  const cfg = state?.videoKit;
  if (!cfg || !cfg.bridgeEnabled || !incomingMsg) return;
  const tag = (cfg.triggerTag || '[VK渲染]').trim();
  if (!tag || !incomingMsg.includes(tag)) return;

  const dedupeKey = `vk:${account.id}:${incomingMsg.slice(0, 220)}`;
  if (vkProcessedMsgKeys.has(dedupeKey)) return;
  vkProcessedMsgKeys.add(dedupeKey);

  const afterTag = incomingMsg.slice(incomingMsg.indexOf(tag) + tag.length).trim();
  let videoPath = '';
  let audioPath = '';
  let preset = '';
  let srtPath = '';
  let srtText = '';
  let txtPath = '';
  let scriptText = '';
  let alignLanguage = cfg.alignLanguage || 'auto';
  let overrides = {};

  if (afterTag.startsWith('{') || afterTag.startsWith('```')) {
    const cleaned = afterTag.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    const jsonBlock = extractBalancedJsonFromText(cleaned);
    if (!jsonBlock) {
      showToast(`⚠️ [${account.name}] [VK渲染] 未找到完整 JSON 块`, 4000);
      return;
    }
    try {
      const normalizedJson = jsonBlock.replace(/\r?\n/g, ' ');
      const obj = JSON.parse(normalizedJson);
      videoPath = obj.video || obj.videoPath || '';
      audioPath = obj.audio || obj.audioPath || obj.voice || obj.voicePath || '';
      preset = obj.preset || obj.subtitlePreset || '';
      srtPath = obj.srt || obj.srtPath || '';
      srtText = obj.srtText || '';
      txtPath = obj.txt || obj.txtPath || obj.script || obj.scriptPath || '';
      scriptText = obj.scriptText || '';
      if (obj.language || obj.lang) alignLanguage = obj.language || obj.lang;
      const {
        video, videoPath: _vp,
        audio, audioPath: _ap, voice, voicePath: _vo,
        preset: _pr, subtitlePreset: _sp,
        srt, srtPath: _srp, srtText: _st,
        txt, txtPath: _tp, script, scriptPath: _scp, scriptText: _sct,
        language, lang,
        ...rest
      } = obj;
      overrides = rest;
    } catch (e) {
      showToast(`⚠️ [${account.name}] [VK渲染] JSON 解析失败：${e.message}`, 4000);
      return;
    }
  } else {
    const firstLine = afterTag.split(/\r?\n/)[0].trim();
    const parts = firstLine.split('|').map((s) => s.trim());
    videoPath = parts[0] || '';
    preset = parts[1] || '';
    const third = parts[2] || '';
    const fourth = parts[3] || '';
    if (/\.(mp3|wav|m4a|aac|flac|ogg)$/i.test(third)) {
      audioPath = third;
      if (/\.txt$/i.test(fourth)) txtPath = fourth;
      else if (/\.srt$/i.test(fourth)) srtPath = fourth;
    } else if (/\.txt$/i.test(third)) {
      txtPath = third;
    } else {
      srtPath = third;
    }
  }

  if (!videoPath) {
    showToast(`⚠️ [${account.name}] [VK渲染] 缺少视频路径`, 3500);
    return;
  }

  showToast(`🎬 [${account.name}] 已提交 VideoKit 渲染：${preset || '默认预设'}`);
  try {
    const res = await window.deskAPI.vkRenderTask({
      port: cfg.port || 5080,
      videoPath,
      audioPath,
      srtPath,
      srtText,
      txtPath,
      scriptText,
      alignLanguage,
      voiceBgVolume: Number.isFinite(Number(cfg.voiceBgVolume)) ? Number(cfg.voiceBgVolume) : 0,
      preset,
      outputDir: cfg.outputDir || '',
      syncDir: cfg.syncDir || cfg.watchRoot || '',
      watchRoot: cfg.watchRoot || '',
      sourceDir: cfg.sourceDir || '',
      recipes: cfg.recipes || [],
      overrides
    });
    if (res && res.ok) {
      showToast(`✅ [${account.name}] VideoKit 渲染完成：${res.filename || '成品已保存'}`, 4500);
      if (cfg.autoReply !== false) {
        const tpl = cfg.replyTemplate || '✅ VideoKit 已完成字幕压制并存入同步目录：{filename}（预设：{preset}），请继续下一步。';
        const replyMsg = tpl
          .replace(/\{filename\}/g, res.filename || 'output.mp4')
          .replace(/\{preset\}/g, preset || '默认预设')
          .replace(/\{path\}/g, res.filePath || '');
        await sendDirectReplyToAccount(account, replyMsg, null, null, true);
      }
    } else {
      showToast(`❌ [${account.name}] VideoKit 渲染失败：${res?.message || '未知错误'}`, 5000);
    }
  } catch (err) {
    showToast(`❌ [${account.name}] VideoKit 调用异常：${err.message || err}`, 5000);
  }
}

(function initVideoKitUI() {
  const openBtn = document.getElementById('openVideoKitBtn');
  const modal = document.getElementById('videokitModal');
  if (!openBtn || !modal) return;

  const closeBtn = document.getElementById('vkCloseBtn');
  const sourceDirInput = document.getElementById('vkSourceDirInput');
  const portInput = document.getElementById('vkPortInput');
  const bridgeToggle = document.getElementById('vkBridgeEnabledToggle');
  const tagInput = document.getElementById('vkTriggerTagInput');
  const outputDirInput = document.getElementById('vkOutputDirInput');
  const syncDirInput = document.getElementById('vkSyncDirInput');
  const autoReplyToggle = document.getElementById('vkAutoReplyToggle');
  const replyTplInput = document.getElementById('vkReplyTemplateInput');
  const watchToggle = document.getElementById('vkWatchEnabledToggle');
  const watchRootInput = document.getElementById('vkWatchRootInput');
  const alignLangSelect = document.getElementById('vkAlignLangSelect');
  const voiceBgVolumeSelect = document.getElementById('vkVoiceBgVolumeSelect');
  const chromeExtDirInput = document.getElementById('vkChromeExtDirInput');
  const chromeSnapSplitToggle = document.getElementById('vkChromeSnapSplitToggle');
  const autoLaunchChromeToggle = document.getElementById('vkAutoLaunchChromeToggle');
  const presetBox = document.getElementById('vkPresetPreviewBox');
  const recipeNameInput = document.getElementById('vkRecipeNameInput');
  const recipeBaseInput = document.getElementById('vkRecipeBaseInput');
  const recipeStyleInput = document.getElementById('vkRecipeStyleInput');
  const recipeListBox = document.getElementById('vkRecipeListBox');
  const logBox = document.getElementById('vkLogBox');

  let editingRecipes = [];

  function renderVkLogs(entries = []) {
    if (!logBox) return;
    if (!entries || entries.length === 0) {
      logBox.textContent = '暂无日志，点击保存或「立即扫描一次」后将实时显示扫描与压制状态...';
      return;
    }
    logBox.textContent = entries.map((e) => `[${e.time}] ${e.message}`).join('\n');
    logBox.scrollTop = logBox.scrollHeight;
  }

  function appendVkLogLine(entry) {
    if (!logBox || !entry) return;
    if (logBox.textContent.startsWith('暂无日志')) logBox.textContent = '';
    const line = `[${entry.time}] ${entry.message}`;
    logBox.textContent = logBox.textContent ? `${logBox.textContent}\n${line}` : line;
    logBox.scrollTop = logBox.scrollHeight;
  }

  if (window.deskAPI?.onVkLog) {
    window.deskAPI.onVkLog((entry) => appendVkLogLine(entry));
  }

  function renderRecipeList() {
    if (!recipeListBox) return;
    if (!editingRecipes.length) {
      recipeListBox.innerHTML = '<div style="opacity:0.65;">尚未添加自定义配方。如果你在 VideoKit 调过字号/颜色或自建了中文预设，可在此保存，以后方案 2/3 均可 100% 精准复刻。</div>';
      return;
    }
    recipeListBox.innerHTML = '';
    editingRecipes.forEach((r, idx) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:8px; padding:6px 10px; border-radius:8px; background:rgba(148,163,184,0.12);';
      const info = document.createElement('div');
      info.style.cssText = 'flex:1; word-break:break-all;';
      const styleStr = typeof r.styleJson === 'string' && r.styleJson.trim()
        ? r.styleJson.trim()
        : (r.style ? JSON.stringify(r.style) : '{}');
      info.innerHTML = `<b>${escapeHtml(r.name)}</b>${r.basePreset ? ` <span style="opacity:0.75;">(底层: ${escapeHtml(r.basePreset)})</span>` : ''} <code style="opacity:0.85;">${escapeHtml(styleStr)}</code>`;
      const btnWrap = document.createElement('div');
      btnWrap.style.cssText = 'display:flex; gap:6px; flex-shrink:0;';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn-ghost';
      editBtn.style.cssText = 'padding:2px 8px; font-size:11.5px;';
      editBtn.textContent = '编辑';
      editBtn.addEventListener('click', () => {
        recipeNameInput.value = r.name || '';
        recipeBaseInput.value = r.basePreset || '';
        recipeStyleInput.value = styleStr;
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-ghost';
      delBtn.style.cssText = 'padding:2px 8px; font-size:11.5px; color:#f87171;';
      delBtn.textContent = '删除';
      delBtn.addEventListener('click', () => {
        editingRecipes.splice(idx, 1);
        renderRecipeList();
      });

      btnWrap.appendChild(editBtn);
      btnWrap.appendChild(delBtn);
      row.appendChild(info);
      row.appendChild(btnWrap);
      recipeListBox.appendChild(row);
    });
  }

  openBtn.addEventListener('click', async () => {
    const cfg = getVideoKitConfig();
    sourceDirInput.value = cfg.sourceDir || '';
    portInput.value = cfg.port || 5080;
    bridgeToggle.checked = Boolean(cfg.bridgeEnabled);
    tagInput.value = cfg.triggerTag || '[VK渲染]';
    outputDirInput.value = cfg.outputDir || '';
    if (syncDirInput) syncDirInput.value = cfg.syncDir || '';
    autoReplyToggle.checked = cfg.autoReply !== false;
    replyTplInput.value = cfg.replyTemplate || '✅ VideoKit 已完成字幕压制并存入同步目录：{filename}（预设：{preset}），请继续下一步。';
    watchToggle.checked = Boolean(cfg.watchEnabled);
    watchRootInput.value = cfg.watchRoot || '';
    if (alignLangSelect) alignLangSelect.value = cfg.alignLanguage || 'auto';
    if (voiceBgVolumeSelect) voiceBgVolumeSelect.value = String(cfg.voiceBgVolume ?? 0);
    if (chromeExtDirInput) chromeExtDirInput.value = cfg.chromeExtDir || '';
    if (chromeSnapSplitToggle) chromeSnapSplitToggle.checked = cfg.chromeSnapSplit !== false;
    if (autoLaunchChromeToggle) autoLaunchChromeToggle.checked = Boolean(cfg.autoLaunchChrome);
    editingRecipes = Array.isArray(cfg.recipes) ? cfg.recipes.map((x) => ({ ...x })) : [];
    renderRecipeList();
    modal.classList.remove('hidden');
    refreshVideoKitStatusUI();
    try {
      const logRes = await window.deskAPI.vkGetLogs();
      if (logRes?.ok) renderVkLogs(logRes.logs || []);
    } catch (_) {}
  });

  closeBtn?.addEventListener('click', () => modal.classList.add('hidden'));

  document.getElementById('vkSelectSourceDirBtn')?.addEventListener('click', async () => {
    const res = await window.deskAPI.selectFolder();
    if (res && res.ok && res.dirPath) sourceDirInput.value = res.dirPath;
  });
  document.getElementById('vkSelectOutputDirBtn')?.addEventListener('click', async () => {
    const res = await window.deskAPI.selectFolder();
    if (res && res.ok && res.dirPath) outputDirInput.value = res.dirPath;
  });
  document.getElementById('vkSelectSyncDirBtn')?.addEventListener('click', async () => {
    const res = await window.deskAPI.selectFolder();
    if (res && res.ok && res.dirPath && syncDirInput) syncDirInput.value = res.dirPath;
  });
  document.getElementById('vkSelectWatchRootBtn')?.addEventListener('click', async () => {
    const res = await window.deskAPI.selectFolder();
    if (res && res.ok && res.dirPath) watchRootInput.value = res.dirPath;
  });
  document.getElementById('vkSelectChromeExtDirBtn')?.addEventListener('click', async () => {
    const res = await window.deskAPI.selectFolder();
    if (res && res.ok && res.dirPath && chromeExtDirInput) chromeExtDirInput.value = res.dirPath;
  });

  async function launchDedicatedVkChrome(openExtensionsPage = false, fromQuickBar = false) {
    const cfg = getVideoKitConfig();
    const port = fromQuickBar ? (Number(cfg.port) || 5080) : (Number(portInput.value) || 5080);
    const sourceDir = fromQuickBar ? (cfg.sourceDir || '') : sourceDirInput.value.trim();
    const extDir = fromQuickBar ? (cfg.chromeExtDir || '') : (chromeExtDirInput ? chromeExtDirInput.value.trim() : '');
    const snapSplit = fromQuickBar ? (cfg.chromeSnapSplit !== false) : (chromeSnapSplitToggle ? chromeSnapSplitToggle.checked : true);
    showToast(openExtensionsPage ? '🧩 正在打开专属剪辑 Chrome 扩展管理页...' : '🚀 正在启动专属独立剪辑 Chrome...');
    const res = await window.deskAPI.vkLaunchChrome({
      port,
      sourceDir,
      extDir,
      snapSplit,
      openExtensionsPage,
      autoStartServer: !openExtensionsPage
    });
    showToast(res?.ok ? `✅ ${res.message}` : `❌ ${res?.message || '启动失败'}`, 4500);
    refreshVideoKitStatusUI();
  }

  document.getElementById('vkLaunchChromeBtn')?.addEventListener('click', () => launchDedicatedVkChrome(false, false));
  document.getElementById('vkLaunchChromeExtPageBtn')?.addEventListener('click', () => launchDedicatedVkChrome(true, false));
  document.getElementById('quickLaunchVkChromeBtn')?.addEventListener('click', () => launchDedicatedVkChrome(false, true));
  document.getElementById('vkStopChromeBtn')?.addEventListener('click', async () => {
    const res = await window.deskAPI.vkStopChrome();
    showToast(res?.message || '已关闭');
    refreshVideoKitStatusUI();
  });
  document.getElementById('vkOpenChromeProfileBtn')?.addEventListener('click', async () => {
    await window.deskAPI.vkOpenChromeProfileDir({});
  });

  document.getElementById('vkAddRecipeBtn')?.addEventListener('click', () => {
    const name = recipeNameInput.value.trim();
    const basePreset = recipeBaseInput.value.trim();
    const styleRaw = recipeStyleInput.value.trim() || '{}';
    if (!name) {
      showToast('⚠️ 请先输入配方名称（如 思念-01）');
      return;
    }
    let parsedStyle = {};
    try {
      parsedStyle = JSON.parse(styleRaw);
    } catch (err) {
      showToast(`⚠️ 样式 JSON 格式有误：${err.message}`, 4000);
      return;
    }
    const existingIdx = editingRecipes.findIndex((r) => r.name.toLowerCase() === name.toLowerCase());
    const item = { name, basePreset, style: parsedStyle, styleJson: JSON.stringify(parsedStyle) };
    if (existingIdx >= 0) editingRecipes[existingIdx] = item;
    else editingRecipes.push(item);
    recipeNameInput.value = '';
    recipeBaseInput.value = '';
    recipeStyleInput.value = '';
    renderRecipeList();
    showToast(`✅ 已暂存配方「${name}」（别忘了点底部保存）`);
  });

  document.getElementById('vkStartServerBtn')?.addEventListener('click', async () => {
    const port = Number(portInput.value) || 5080;
    showToast('🚀 正在启动本地 VideoKit 网页服务器...');
    const res = await window.deskAPI.vkStartServer({ sourceDir: sourceDirInput.value.trim(), port });
    showToast(res?.ok ? `✅ ${res.message}` : `❌ ${res?.message || '启动失败'}`, 4000);
    refreshVideoKitStatusUI();
  });

  document.getElementById('vkStopServerBtn')?.addEventListener('click', async () => {
    const port = Number(portInput.value) || 5080;
    const res = await window.deskAPI.vkStopServer({ port });
    showToast(res?.message || '已停止');
    refreshVideoKitStatusUI();
  });

  document.getElementById('vkOpenExternalBtn')?.addEventListener('click', () => {
    const port = Number(portInput.value) || 5080;
    window.deskAPI.openExternal(`http://localhost:${port}`);
  });

  document.getElementById('vkOpenViewerBtn')?.addEventListener('click', () => {
    const port = Number(portInput.value) || 5080;
    window.deskAPI.openInViewer({ url: `http://localhost:${port}`, title: `VideoKit 本地剪辑 (localhost:${port})` });
  });

  document.getElementById('vkFetchPresetsBtn')?.addEventListener('click', async () => {
    const port = Number(portInput.value) || 5080;
    const res = await window.deskAPI.vkFetchPresets({ port, sourceDir: sourceDirInput.value.trim() });
    if (res && res.ok && res.presets) {
      const subEntries = Object.entries(res.presets.subtitle_presets || {});
      const scrollEntries = Object.entries(res.presets.scroll_presets || {});
      const overlayEntries = Object.entries(res.presets.overlay_presets || {});
      const allEntries = [
        ...subEntries.map(([id, meta]) => ({ id, kind: '字幕', meta: meta || {} })),
        ...scrollEntries.map(([id, meta]) => ({ id, kind: '滚动', meta: meta || {} })),
        ...overlayEntries.map(([id, meta]) => ({ id, kind: '叠加', meta: meta || {} }))
      ];

      presetBox.innerHTML = '';
      presetBox.style.maxHeight = '210px';

      const summaryEl = document.createElement('div');
      summaryEl.style.marginBottom = '6px';
      const customList = Array.isArray(res.customItems) ? res.customItems : [];
      const customText = customList.length > 0
        ? `｜自定义持久化预设 ${customList.length} 个`
        : '｜网页端浏览器缓存自建预设可在下方「4」登记复刻';
      summaryEl.textContent = `已拉取：字幕 ${subEntries.length} 个 · 滚动 ${scrollEntries.length} 个 · 叠加 ${overlayEntries.length} 个${customText}（点下方编号可预览样式与一键填入配方）`;
      presetBox.appendChild(summaryEl);

      const chipWrap = document.createElement('div');
      chipWrap.style.cssText = 'display:flex; flex-wrap:wrap; gap:5px; margin-bottom:6px;';

      const detailCard = document.createElement('div');
      detailCard.style.cssText = 'display:none; padding:8px 10px; border-radius:8px; background:rgba(15,23,42,0.75); border:1px solid rgba(148,163,184,0.25); font-size:12px;';

      const renderPresetVisualPreview = (entry) => {
        const m = entry.meta || {};
        const st = (m.style && typeof m.style === 'object') ? m.style : m;
        const label = m.name || m.label || m.title || m.displayName || m.cnName || '';
        const bgColor = st.bgColor || st.backgroundColor || st.boxColor || '#111827';
        const textColor = st.color || st.textColor || st.fontColor || '#FFFFFF';
        const fontSize = st.fontSize || m.fontSize || '';
        const fontFamily = st.fontFamily || m.fontFamily || m.font || '';
        const strokeColor = st.strokeColor || st.outlineColor || st.borderColor || '';
        const pos = st.position || st.align || m.position || '';

        const paramSummary = [
          label ? `名称: ${label}` : 'VideoKit 未返回中文名称（仅编号）',
          fontSize ? `字号: ${fontSize}` : '',
          fontFamily ? `字体: ${fontFamily}` : '',
          textColor ? `字色: ${textColor}` : '',
          strokeColor ? `描边: ${strokeColor}` : '',
          pos ? `位置: ${pos}` : ''
        ].filter(Boolean).join(' · ');

        detailCard.style.display = 'block';
        detailCard.innerHTML = `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:10px; flex:1; min-width:220px;">
              <div style="min-width:108px; max-width:180px; padding:6px 10px; border-radius:6px; background:${escapeHtml(String(bgColor))}; color:${escapeHtml(String(textColor))}; border:1px solid ${escapeHtml(String(strokeColor || 'rgba(255,255,255,0.25)'))}; font-weight:600; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                ${escapeHtml(label || entry.id)}
              </div>
              <div style="line-height:1.45; opacity:0.92;">
                <div><strong>${escapeHtml(entry.id)}</strong>（${escapeHtml(entry.kind)}预设）</div>
                <div style="opacity:0.8;">${escapeHtml(paramSummary)}</div>
              </div>
            </div>
            <button type="button" class="btn-secondary vk-apply-preset-btn" style="padding:4px 10px; font-size:12px;">填入下方配方</button>
          </div>
        `;

        detailCard.querySelector('.vk-apply-preset-btn')?.addEventListener('click', () => {
          const nameInput = document.getElementById('vkRecipeNameInput');
          const baseInput = document.getElementById('vkRecipeBaseInput');
          const styleInput = document.getElementById('vkRecipeStyleInput');
          if (baseInput) baseInput.value = entry.id;
          if (nameInput && !nameInput.value.trim()) {
            nameInput.value = label || entry.id;
          }
          if (styleInput) {
            const compactStyle = {};
            if (fontSize) compactStyle.fontSize = fontSize;
            if (textColor) compactStyle.color = textColor;
            if (bgColor && bgColor !== '#111827') compactStyle.backgroundColor = bgColor;
            if (fontFamily) compactStyle.fontFamily = fontFamily;
            styleInput.value = Object.keys(compactStyle).length > 0 ? JSON.stringify(compactStyle) : '';
          }
          showToast(`已将 ${entry.id} 填入下方「4️⃣ 常用字幕配方库」`);
        });
      };

      const maxChips = 60;
      allEntries.slice(0, maxChips).forEach((entry) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'btn-ghost';
        chip.style.cssText = 'padding:2px 7px; font-size:11px; line-height:1.4;';
        const mName = entry.meta?.name || entry.meta?.label || entry.meta?.title || '';
        chip.textContent = mName ? `${entry.id}·${mName}` : entry.id;
        chip.title = `点击查看 ${entry.id} 样式预览与一键填入配方`;
        chip.addEventListener('click', () => {
          chipWrap.querySelectorAll('button').forEach((b) => b.classList.remove('is-active'));
          chip.classList.add('is-active');
          renderPresetVisualPreview(entry);
        });
        chipWrap.appendChild(chip);
      });

      if (allEntries.length > maxChips) {
        const moreSpan = document.createElement('span');
        moreSpan.style.cssText = 'font-size:11px; opacity:0.7; align-self:center;';
        moreSpan.textContent = `等共 ${allEntries.length} 个（在下方「底层预设编号」可直接输任意编号如 se-01 / sc-239）`;
        chipWrap.appendChild(moreSpan);
      }

      if (customList.length > 0) {
        const customHeader = document.createElement('div');
        customHeader.style.cssText = 'font-size:11px; font-weight:600; color:#a5b4fc; margin:4px 0;';
        customHeader.textContent = `✨ 已自动抓取 VideoKit 自建预设 (${customList.length} 个 · 直接拿名字建监控文件夹即可，支持「T字幕+覆层组」用 + 号组合)：`;
        presetBox.appendChild(customHeader);

        const customWrap = document.createElement('div');
        customWrap.style.cssText = 'display:flex; flex-wrap:wrap; gap:5px; margin-bottom:8px;';
        customList.slice(0, 80).forEach((c) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn-secondary';
          btn.style.cssText = 'padding:2px 8px; font-size:11px; line-height:1.4;';
          const badge = c.kind === 'overlay_group' ? `[覆层·${c.layerCount || 1}层]` : (c.kind === 'decor' ? '[装饰]' : '[T字幕]');
          btn.textContent = `${badge} ${c.name}`;
          btn.title = '点击复制预设名（直接用于监控子文件夹名）并预览';
          btn.addEventListener('click', () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(c.name).catch(() => {});
            }
            showToast(`📋 已复制自建预设名「${c.name}」，直接新建同名监控子文件夹即可生效`);
          });
          customWrap.appendChild(btn);
        });
        presetBox.appendChild(customWrap);
      }

      presetBox.appendChild(chipWrap);
      presetBox.appendChild(detailCard);
      showToast(`✅ 已拉取 ${allEntries.length} 个 VideoKit 实时预设`);
    } else {
      presetBox.textContent = `❌ ${res?.message || '拉取失败，请先启动本地服务'}`;
    }
  });

  document.getElementById('vkBroadcastRuleBtn')?.addEventListener('click', async () => {
    if (!state.accounts || state.accounts.length === 0) {
      showToast('当前没有组员账号');
      return;
    }
    const tag = (tagInput.value || '[VK渲染]').trim() || '[VK渲染]';
    const recipeNames = editingRecipes.map((r) => r.name);
    const presetHint = recipeNames.length > 0 ? recipeNames.join(' / ') : 'se-01';
    const ruleMsg = [
      '【VideoKit 全自动对齐与字幕压制协作规范】',
      '1. 请将同名素材上传到团队 Google Drive 待压制目录的对应预设子文件夹（不要只发 /home/hatch 云端路径）：',
      '   • 方式一（推荐·免做SRT）：同名视频 (.mp4) + 人声音频 (.mp3/.wav) + 纯文本文案 (.txt)，系统会自动对齐时间轴并混音出片。',
      '   • 方式二（已有字幕）：同名视频 (.mp4) + 字幕 (.srt)。',
      '2. 若使用自动监控文件夹：上传到位后无需再发指令，后台会自动压制并归档到 _已处理。',
      '3. 若需要指令触发并等待回执，请严格按以下格式单独输出一行（文件名与 Google Drive 一致）：',
      `${tag} {"video":"01.mp4","audio":"01.mp3","txt":"01.txt","preset":"${recipeNames[0] || 'se-01'}"}`,
      `可用配方/预设参考：${presetHint}。输出后请等待系统回复“已完成字幕压制”再继续下一步。`
    ].join('\n');

    showToast(`📢 正在向全部 ${state.accounts.length} 名组员下发 VideoKit 协作规范...`);
    await dispatchToTargets([...state.accounts], ruleMsg, null);
  });

  document.getElementById('vkScanNowBtn')?.addEventListener('click', async () => {
    const watchRoot = watchRootInput.value.trim();
    if (!watchRoot) {
      showToast('⚠️ 请先选择监控根目录');
      return;
    }
    showToast('🔍 正在立即扫描监控文件夹...');
    await window.deskAPI.vkScanWatchNow({
      watchRoot,
      outputDir: outputDirInput.value.trim(),
      port: Number(portInput.value) || 5080,
      sourceDir: sourceDirInput.value.trim(),
      alignLanguage: alignLangSelect ? alignLangSelect.value : 'auto',
      voiceBgVolume: voiceBgVolumeSelect ? Number(voiceBgVolumeSelect.value) : 0,
      recipes: editingRecipes
    });
  });

  document.getElementById('vkClearLogsBtn')?.addEventListener('click', async () => {
    await window.deskAPI.vkClearLogs();
    renderVkLogs([]);
  });

  document.getElementById('vkSaveBtn')?.addEventListener('click', async () => {
    state.videoKit = {
      sourceDir: sourceDirInput.value.trim(),
      port: Number(portInput.value) || 5080,
      bridgeEnabled: bridgeToggle.checked,
      triggerTag: tagInput.value.trim() || '[VK渲染]',
      outputDir: outputDirInput.value.trim(),
      syncDir: syncDirInput ? syncDirInput.value.trim() : '',
      autoReply: autoReplyToggle.checked,
      replyTemplate: replyTplInput.value.trim(),
      watchEnabled: watchToggle.checked,
      watchRoot: watchRootInput.value.trim(),
      alignLanguage: alignLangSelect ? alignLangSelect.value : 'auto',
      voiceBgVolume: voiceBgVolumeSelect ? Number(voiceBgVolumeSelect.value) : 0,
      chromeExtDir: chromeExtDirInput ? chromeExtDirInput.value.trim() : '',
      chromeSnapSplit: chromeSnapSplitToggle ? chromeSnapSplitToggle.checked : true,
      autoLaunchChrome: autoLaunchChromeToggle ? autoLaunchChromeToggle.checked : false,
      recipes: editingRecipes.map((x) => ({ ...x }))
    };
    await persist();
    await window.deskAPI.vkSyncWatchFolders({
      enabled: state.videoKit.watchEnabled,
      watchRoot: state.videoKit.watchRoot,
      outputDir: state.videoKit.outputDir,
      port: state.videoKit.port,
      sourceDir: state.videoKit.sourceDir,
      alignLanguage: state.videoKit.alignLanguage,
      voiceBgVolume: state.videoKit.voiceBgVolume,
      recipes: state.videoKit.recipes
    });
    showToast('💾 VideoKit 配置已保存并生效');
  });

  // 启动后延迟 3 秒自动恢复文件夹监控（方案 3）及可选自动打开专属剪辑 Chrome
  setTimeout(() => {
    const cfg = state?.videoKit;
    if (cfg && cfg.watchEnabled && cfg.watchRoot) {
      window.deskAPI.vkSyncWatchFolders({
        enabled: true,
        watchRoot: cfg.watchRoot,
        outputDir: cfg.outputDir || '',
        port: cfg.port || 5080,
        sourceDir: cfg.sourceDir || '',
        alignLanguage: cfg.alignLanguage || 'auto',
        voiceBgVolume: Number.isFinite(Number(cfg.voiceBgVolume)) ? Number(cfg.voiceBgVolume) : 0,
        recipes: cfg.recipes || []
      });
    }
    if (cfg && cfg.autoLaunchChrome) {
      window.deskAPI.vkLaunchChrome({
        port: cfg.port || 5080,
        sourceDir: cfg.sourceDir || '',
        extDir: cfg.chromeExtDir || '',
        snapSplit: cfg.chromeSnapSplit !== false,
        openExtensionsPage: false,
        autoStartServer: true
      });
    }
  }, 3000);
})();


// ===== v6 增强：顶部审批一键暂停 + 点击通知直达组员 + Flow 登录态一键巡检 =====
(function initV6Enhancements() {
  const quickApproverBtn = document.getElementById('quickToggleApproverBtn');
  const syncQuickApproverBtn = () => {
    if (!quickApproverBtn) return;
    const enabled = Boolean(state?.approver?.enabled);
    quickApproverBtn.textContent = enabled ? '🛡️ 审批: 开' : '⏸️ 审批: 已暂停';
    quickApproverBtn.style.opacity = enabled ? '1' : '0.72';
  };
  if (quickApproverBtn) {
    quickApproverBtn.addEventListener('click', async () => {
      if (!state.approver) state.approver = {};
      state.approver.enabled = !state.approver.enabled;
      await persist();
      syncQuickApproverBtn();
      showToast(state.approver.enabled ? '🛡️ 已恢复全部自动审批' : '⏸️ 已暂停全部自动审批（人工接管模式）');
    });
    setTimeout(syncQuickApproverBtn, 600);
    setInterval(syncQuickApproverBtn, 3000);
  }

  const checkFlowBtn = document.getElementById('flowPoolCheckLoginBtn');
  if (checkFlowBtn && window.deskAPI?.flowCheckProfiles) {
    checkFlowBtn.addEventListener('click', async () => {
      const pool = state?.flowBridge?.pool || [];
      if (pool.length === 0) {
        showToast('号池为空，请先添加 Flow 槽位');
        return;
      }
      const res = await window.deskAPI.flowCheckProfiles({ slotIds: pool.map((p) => p.id) });
      if (res?.ok && res.statuses) {
        let logged = 0;
        pool.forEach((p) => {
          const st = res.statuses[p.id];
          p.chromeLoggedIn = Boolean(st?.loggedIn);
          if (p.chromeLoggedIn) logged += 1;
        });
        await persist();
        renderFlowPoolList();
        showToast(`🔍 巡检完成：${logged}/${pool.length} 个 Flow 槽位已在真实 Chrome 完成登录`, 4000);
      }
    });
  }

  if (window.deskAPI?.onFocusAccount) {
    window.deskAPI.onFocusAccount((accountId) => {
      if (!accountId) return;
      if (state?.leader && accountId === state.leader.id) {
        if (typeof switchToLeaderView === 'function') switchToLeaderView();
        return;
      }
      const acc = (state?.accounts || []).find((a) => a.id === accountId);
      if (acc && typeof selectAccount === 'function') {
        selectAccount(acc.id);
      }
    });
  }
})();
