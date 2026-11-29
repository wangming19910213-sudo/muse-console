const { app, BrowserWindow, ipcMain, session, dialog, shell, powerSaveBlocker, Notification } = require('electron');
const path = require('path');
const fs = require('fs');

const DATA_FILE = path.join(app.getPath('userData'), 'workspace-state.json');
function getChromeUserDataDir() {
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || path.join(app.getPath('home'), 'AppData', 'Local');
    return path.join(localAppData, 'Google', 'Chrome', 'User Data');
  }
  if (process.platform === 'darwin') {
    return path.join(app.getPath('home'), 'Library', 'Application Support', 'Google', 'Chrome');
  }
  return path.join(app.getPath('home'), '.config', 'google-chrome');
}
const CHROME_USER_DATA_DIR = getChromeUserDataDir();

if (process.platform === 'win32') {
  app.setAppUserModelId('com.muse.deskconsole');
}

const DEFAULT_TEMPLATES = [
  { id: 'tpl-1', title: '催进度', content: '请汇报一下今天的任务进度，以及目前有没有遇到卡点或报错。' },
  { id: 'tpl-2', title: '云端归档规范', content: '完成后请按命名规范重命名文件，并上传到对应的 Google Drive 共享目录，同时更新表格状态。' },
  { id: 'tpl-3', title: '异常排查', content: '检测到任务有异常或停滞，请说明具体报错信息，我们需要尽快处理。' }
];

const DEFAULT_APPROVER = {
  enabled: true,
  approveDriveBasic: true,
  approveSheets: true,
  approveAuthLogin: true,
  approveThirdParty: false,
  approveDelete: false,
  notifyMuseOnBlock: false,
  debugLogSkipped: false,
  customButtonKeywords: '允许,同意,批准,确认,确认上传,允许上传,始终允许,继续,allow,approve,confirm,continue',
  scope: 'all', // 'all' | 'group' | 'individual'
  scopeGroupIds: [],
  scopeAccountIds: [],
  whitelist: ['muse.ai', 'google.com', 'docs.google.com', 'drive.google.com', 'openai.com'],
  blacklist: ['tiktok.com', 'douyin.com', 'heygen.com', 'hailuoai.com', 'klingai.com', 'baidu.com', 'qq.com', 'weibo.com', 'bilibili.com']
};

const DEFAULT_FOLLOW_UP = {
  enabled: false,
  maxRepliesPerChat: 3,
  fallbackReply: '',
  scope: 'all', // 'all' | 'group' | 'individual'
  scopeGroupIds: [],
  scopeAccountIds: [],
  rules: [
    { id: 'fu-1', keywords: '是否继续,继续吗,continue?,proceed?', reply: '继续执行，完成后汇报结果。' },
    { id: 'fu-2', keywords: '确认生成,是否确认,confirm?', reply: '确认，请按当前参数继续。' }
  ]
};

const DEFAULT_CLOUD_PROFILES = [
  {
    id: 'cp-default',
    name: '默认总表与公共云端',
    groupId: 'all',
    sheetUrl: '',
    appsScriptUrl: '',
    driveFolderUrl: '',
    lastSyncTime: ''
  }
];

const DEFAULT_THEME = {
  appearanceMode: 'dark', // 'dark' | 'light'
  themeId: 'month-11',
  partialAccent: true,    // 仅局部区域（侧边栏/顶栏/徽章）随主题色，主内容保持干净底色
  customColors: {
    enabled: false,
    bgRoot: '#0b1120',
    bgSidebar: '#0f172a',
    bgCard: '#162036',
    accent: '#6366f1'
  },
  decor: {
    enabled: true,
    position: 'top-right',
    customImageDataUrl: '',
    size: 52,
    snowflakes: true,
    particleMode: 'snow',  // 'snow' | 'stars' | 'bokeh' | 'petals' | 'none'
    particleDensity: 'low',// 'low' | 'medium' | 'high'
    topGarland: true,      // 顶部融合渐变光带
    searchPerch: true,     // 趴在搜索框上的梦幻卡通挂件
    btnCorner: true        // 发送按钮角落小贴图
  }
};

const DEFAULT_CHATGPT_BRIDGE = {
  enabled: false,
  saveDir: '',
  driveFolderLink: '',
  syncDelaySeconds: 15,
  autoPrefixPrompt: true,
  newChatEveryN: 5,
  autoSubfolderByDateGroup: false,
  useSharedPool: false,
  pool: [],
  triggerTag: '[生图]',
  autoReplyMuse: true,
  replyTemplate: '图片已生成并同步到云端目录（{folder}），文件名：{filename}，请去该目录核对并继续下一步。'
};

const DEFAULT_FLOW_BRIDGE = {
  enabled: false,
  flowUrl: 'https://labs.google/fx/tools/flow',
  saveDir: '',
  driveFolderLink: '',
  syncDelaySeconds: 15,
  autoSubfolderByDateGroup: false,
  useSharedPool: false,
  pool: [],
  imageTriggerTag: '[Flow生图]',
  videoTriggerTag: '[Flow视频]',
  autoReplyMuse: true,
  replyTemplate: 'Google Flow {mediaType}已生成并同步到云端目录（{folder}），文件名：{filename}，请去该目录核对并继续下一步。'
};

const DEFAULT_STATE = {
  settings: {
    maxActiveSessions: 20,
    autoSleepIdleMinutes: 15,
    autoSyncToSheet: false,
    autoSortByLatest: true,
    shareLeaderGoogleForViewer: true,
    keepAwake: false,
    soundAlerts: true,
    collapseTopTools: true,
    collapseCommanderDispatch: true
  },
  dailyStats: {
    date: '',
    imgSuccess: 0,
    imgFail: 0,
    approvedCount: 0,
    blockedCount: 0
  },
  theme: DEFAULT_THEME,
  approver: DEFAULT_APPROVER,
  followUp: DEFAULT_FOLLOW_UP,
  chatgptBridge: DEFAULT_CHATGPT_BRIDGE,
  flowBridge: DEFAULT_FLOW_BRIDGE,
  cloudProfiles: DEFAULT_CLOUD_PROFILES,
  groups: [
    { id: 'all', name: '全部组员' },
    { id: 'ops-a', name: 'A组' },
    { id: 'ops-b', name: '运营小组 B' }
  ],
  templates: DEFAULT_TEMPLATES,
  leader: {
    id: 'leader-main',
    name: '组长 Muse',
    url: 'https://muse.ai',
    latestMessage: '等待加载组长 Muse 消息...',
    recentMessages: [],
    latestTime: '--:--',
    lastUpdatedTs: 0,
    pinned: true, // 支持固定置顶
    status: 'sleeping',
    autoForwardAI: false
  },
  accounts: [
    {
      id: 'member-1',
      name: 'A1',
      groupId: 'ops-a',
      url: 'https://muse.ai',
      latestMessage: '等待加载当天最新消息...',
      recentMessages: [],
      latestTime: '--:--',
      latestDate: '',
      lastUpdatedTs: 0,
      pinned: false,
      hasUnread: false,
      status: 'sleeping',
      cloud: { mode: 'auto', profileId: '', sheetUrl: '', appsScriptUrl: '', driveFolderUrl: '', lastSyncTime: '' }
    },
    {
      id: 'member-2',
      name: '组员2',
      groupId: 'ops-a',
      url: 'https://muse.ai',
      latestMessage: '等待加载当天最新消息...',
      recentMessages: [],
      latestTime: '--:--',
      latestDate: '',
      lastUpdatedTs: 0,
      pinned: false,
      hasUnread: false,
      status: 'sleeping',
      cloud: { mode: 'auto', profileId: '', sheetUrl: '', appsScriptUrl: '', driveFolderUrl: '', lastSyncTime: '' }
    },
    {
      id: 'member-3',
      name: '组员3',
      groupId: 'ops-b',
      url: 'https://muse.ai',
      latestMessage: '等待加载当天最新消息...',
      recentMessages: [],
      latestTime: '--:--',
      latestDate: '',
      lastUpdatedTs: 0,
      pinned: false,
      hasUnread: false,
      status: 'sleeping',
      cloud: { mode: 'auto', profileId: '', sheetUrl: '', appsScriptUrl: '', driveFolderUrl: '', lastSyncTime: '' }
    }
  ]
};

function normalizeMemberCloud(c) {
  if (!c) return { mode: 'auto', profileId: '', sheetUrl: '', appsScriptUrl: '', driveFolderUrl: '', lastSyncTime: '' };
  let mode = c.mode;
  if (!mode) mode = c.useGlobal === false ? 'custom' : 'auto';
  return {
    mode,
    profileId: c.profileId || '',
    sheetUrl: c.sheetUrl || '',
    appsScriptUrl: c.appsScriptUrl || '',
    driveFolderUrl: c.driveFolderUrl || '',
    lastSyncTime: c.lastSyncTime || ''
  };
}

function mergeDefaultState(raw) {
  let cloudProfiles = Array.isArray(raw.cloudProfiles) && raw.cloudProfiles.length
    ? raw.cloudProfiles
    : null;
  if (!cloudProfiles) {
    const old = raw.cloudConfig || {};
    cloudProfiles = [
      {
        id: 'cp-default',
        name: '默认总表与公共云端',
        groupId: 'all',
        sheetUrl: old.sheetUrl || '',
        appsScriptUrl: old.appsScriptUrl || '',
        driveFolderUrl: old.driveFolderUrl || '',
        lastSyncTime: old.lastSyncTime || ''
      }
    ];
  }

  return {
    settings: {
      ...DEFAULT_STATE.settings,
      autoSyncToSheet: Boolean(raw.settings?.autoSyncToSheet ?? raw.cloudConfig?.autoSyncToSheet ?? false),
      ...(raw.settings || {})
    },
    theme: {
      ...DEFAULT_THEME,
      ...(raw.theme || {}),
      customColors: { ...DEFAULT_THEME.customColors, ...(raw.theme?.customColors || {}) },
      decor: { ...DEFAULT_THEME.decor, ...(raw.theme?.decor || {}) }
    },
    approver: {
      ...DEFAULT_APPROVER,
      ...(raw.approver || {}),
      approveDriveBasic: raw.approver?.approveDriveBasic ?? raw.approver?.approveBasicCloud ?? true,
      approveSheets: raw.approver?.approveSheets ?? raw.approver?.approveBasicCloud ?? true,
      scopeGroupIds: Array.isArray(raw.approver?.scopeGroupIds) ? raw.approver.scopeGroupIds : [],
      scopeAccountIds: Array.isArray(raw.approver?.scopeAccountIds) ? raw.approver.scopeAccountIds : [],
      whitelist: Array.isArray(raw.approver?.whitelist) ? raw.approver.whitelist : DEFAULT_APPROVER.whitelist,
      blacklist: Array.isArray(raw.approver?.blacklist) ? raw.approver.blacklist : DEFAULT_APPROVER.blacklist
    },
    followUp: {
      ...DEFAULT_FOLLOW_UP,
      ...(raw.followUp || {}),
      scopeGroupIds: Array.isArray(raw.followUp?.scopeGroupIds) ? raw.followUp.scopeGroupIds : [],
      scopeAccountIds: Array.isArray(raw.followUp?.scopeAccountIds) ? raw.followUp.scopeAccountIds : [],
      rules: Array.isArray(raw.followUp?.rules) ? raw.followUp.rules : DEFAULT_FOLLOW_UP.rules
    },
    chatgptBridge: {
      ...DEFAULT_CHATGPT_BRIDGE,
      ...(raw.chatgptBridge || {}),
      pool: Array.isArray(raw.chatgptBridge?.pool)
        ? raw.chatgptBridge.pool.map((p) => ({
            ...p,
            category: p.category || '免费号',
            cooldownHours: Number.isFinite(Number(p.cooldownHours)) && Number(p.cooldownHours) > 0
              ? Number(p.cooldownHours)
              : 24
          }))
        : []
    },
    flowBridge: {
      ...DEFAULT_FLOW_BRIDGE,
      ...(raw.flowBridge || {}),
      pool: Array.isArray(raw.flowBridge?.pool)
        ? raw.flowBridge.pool.map((p) => ({
            ...p,
            category: p.category || '免费号',
            cooldownHours: Number.isFinite(Number(p.cooldownHours)) && Number(p.cooldownHours) > 0
              ? Number(p.cooldownHours)
              : 24
          }))
        : []
    },
    dailyStats: {
      date: raw.dailyStats?.date || '',
      imgSuccess: Number(raw.dailyStats?.imgSuccess || 0),
      imgFail: Number(raw.dailyStats?.imgFail || 0),
      approvedCount: Number(raw.dailyStats?.approvedCount || 0),
      blockedCount: Number(raw.dailyStats?.blockedCount || 0)
    },
    cloudProfiles,
    groups: Array.isArray(raw.groups) && raw.groups.length ? raw.groups : DEFAULT_STATE.groups,
    templates: Array.isArray(raw.templates) && raw.templates.length ? raw.templates : DEFAULT_TEMPLATES,
    leader: {
      ...DEFAULT_STATE.leader,
      ...(raw.leader || {}),
      recentMessages: Array.isArray(raw.leader?.recentMessages) ? raw.leader.recentMessages.slice(-5) : [],
      lastUpdatedTs: Number(raw.leader?.lastUpdatedTs || 0),
      pinned: raw.leader?.pinned !== undefined ? Boolean(raw.leader.pinned) : true,
      status: 'sleeping'
    },
    accounts: Array.isArray(raw.accounts)
      ? raw.accounts.map((a, idx) => ({
          ...a,
          recentMessages: Array.isArray(a.recentMessages) ? a.recentMessages.slice(-5) : [],
          lastUpdatedTs: Number(a.lastUpdatedTs || (raw.accounts.length - idx)),
          pinned: Boolean(a.pinned),
          hasUnread: Boolean(a.hasUnread || (a.unreadCount && a.unreadCount > 0)),
          status: 'sleeping',
          cloud: normalizeMemberCloud(a.cloud)
        }))
      : DEFAULT_STATE.accounts
  };
}

function loadState() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      return mergeDefaultState(raw);
    }
  } catch (err) {
    console.error('读取本地状态失败，使用默认配置:', err);
  }
  return DEFAULT_STATE;
}

function saveState(state) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.error('保存本地状态失败:', err);
  }
}

function listChromeProfiles() {
  try {
    if (!fs.existsSync(CHROME_USER_DATA_DIR)) {
      return { ok: true, exists: false, profiles: [] };
    }
    const entries = fs.readdirSync(CHROME_USER_DATA_DIR, { withFileTypes: true });
    const profiles = entries
      .filter((d) => d.isDirectory() && (d.name === 'Default' || d.name.startsWith('Profile ')))
      .map((d) => {
        const profilePath = path.join(CHROME_USER_DATA_DIR, d.name);
        let displayName = d.name;
        let shortName = d.name;
        const prefsFile = path.join(profilePath, 'Preferences');
        if (fs.existsSync(prefsFile)) {
          try {
            const prefs = JSON.parse(fs.readFileSync(prefsFile, 'utf8'));
            const accName = prefs?.account_info?.[0]?.full_name || '';
            const email = prefs?.account_info?.[0]?.email || '';
            const profName = prefs?.profile?.name || '';
            shortName = profName || accName || d.name;
            const label = email ? `${shortName} · ${email}` : shortName;
            displayName = `${d.name} (${label})`;
          } catch (_) {}
        }
        return { dirName: d.name, shortName, displayName };
      });
    return { ok: true, exists: true, profiles };
  } catch (err) {
    return { ok: false, exists: false, profiles: [], error: String(err) };
  }
}

async function importCookiesJson({ partitionName, cookiesJson }) {
  if (!partitionName || !cookiesJson) {
    return { ok: false, message: '请粘贴有效的 Cookie JSON 内容' };
  }
  let list;
  try {
    list = JSON.parse(cookiesJson);
    if (!Array.isArray(list)) {
      return { ok: false, message: 'Cookie JSON 必须是数组格式（如 Cookie-Editor 导出的 JSON）' };
    }
  } catch (err) {
    return { ok: false, message: `JSON 解析失败: ${err.message}` };
  }

  const ses = session.fromPartition(partitionName);
  let successCount = 0;
  let failCount = 0;

  for (const c of list) {
    if (!c || !c.name) continue;
    try {
      const domain = (c.domain || 'muse.ai').replace(/^\./, '');
      const cookieUrl = c.url || `https://${domain}${c.path || '/'}`;
      const details = {
        url: cookieUrl,
        name: String(c.name),
        value: String(c.value ?? ''),
        path: c.path || '/',
        secure: Boolean(c.secure ?? true),
        httpOnly: Boolean(c.httpOnly ?? false)
      };
      if (c.domain && !c.hostOnly) details.domain = c.domain;
      if (c.expirationDate && Number.isFinite(Number(c.expirationDate))) {
        details.expirationDate = Number(c.expirationDate);
      }
      if (c.sameSite) {
        const s = String(c.sameSite).toLowerCase();
        if (s === 'no_restriction' || s === 'none') details.sameSite = 'no_restriction';
        else if (s === 'lax') details.sameSite = 'lax';
        else if (s === 'strict') details.sameSite = 'strict';
      }
      await ses.cookies.set(details);
      successCount += 1;
    } catch (_) {
      failCount += 1;
    }
  }

  await ses.flushStorageData();
  return {
    ok: successCount > 0,
    successCount,
    failCount,
    message:
      successCount > 0
        ? `成功导入 ${successCount} 条 Cookie（跳过 ${failCount} 条），正在刷新页面免登录...`
        : `未能写入有效 Cookie（失败 ${failCount} 条），请检查 JSON 格式`
  };
}

async function callAppsScriptBridge({ url, action, payload }) {
  let parsedScriptUrl;
  try {
    parsedScriptUrl = new URL(url);
  } catch (_) {
    return { ok: false, message: '请先填写有效的 Google Apps Script Web App URL' };
  }
  const allowedScriptHosts = ['script.google.com', 'script.googleusercontent.com'];
  if (parsedScriptUrl.protocol !== 'https:' || !allowedScriptHosts.includes(parsedScriptUrl.hostname.toLowerCase())) {
    return { ok: false, message: '安全限制：仅允许访问 https://script.google.com 或 script.googleusercontent.com' };
  }
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...(payload || {}) })
    });
    const text = await resp.text();
    try {
      return { ok: resp.ok, status: resp.status, data: JSON.parse(text) };
    } catch (_) {
      return { ok: resp.ok, status: resp.status, raw: text };
    }
  } catch (err) {
    return { ok: false, message: `请求失败: ${err.message}` };
  }
}

async function exportBackupFile(currentState) {
  const res = await dialog.showSaveDialog(mainWindow, {
    title: '导出 Muse 指挥台配置备份',
    defaultPath: `muse-console-backup-${new Date().toISOString().slice(0, 10)}.json`,
    filters: [{ name: 'JSON 备份文件', extensions: ['json'] }]
  });
  if (res.canceled || !res.filePath) return { ok: false, canceled: true };
  fs.writeFileSync(res.filePath, JSON.stringify(currentState, null, 2), 'utf8');
  return { ok: true, filePath: res.filePath };
}

async function importBackupFile() {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: '选择要恢复的 Muse 指挥台配置备份',
    properties: ['openFile'],
    filters: [{ name: 'JSON 备份文件', extensions: ['json'] }]
  });
  if (res.canceled || !res.filePaths || !res.filePaths.length) {
    return { ok: false, canceled: true };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(res.filePaths[0], 'utf8'));
    const merged = mergeDefaultState(raw);
    saveState(merged);
    return { ok: true, state: merged };
  } catch (err) {
    return { ok: false, message: `备份文件解析失败: ${err.message}` };
  }
}

let mainWindow = null;
let sharedViewerWindow = null;
let pendingViewerTabs = [];

function openInSharedViewerWindow(url, partition = 'persist:muse_viewer_shared', title = '') {
  if (!url || !/^https?:\/\//i.test(url)) return;

  if (!sharedViewerWindow || sharedViewerWindow.isDestroyed()) {
    pendingViewerTabs = [{ url, partition, title }];
    sharedViewerWindow = new BrowserWindow({
      width: 1420,
      height: 920,
      minWidth: 980,
      minHeight: 680,
      backgroundColor: '#0d1117',
      title: 'Muse 云端与表格大屏工作窗',
      webPreferences: {
        preload: path.join(__dirname, 'viewer-preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        webviewTag: true
      }
    });

    sharedViewerWindow.loadFile(path.join(__dirname, 'renderer', 'viewer.html'));
    sharedViewerWindow.webContents.once('did-finish-load', () => {
      pendingViewerTabs.forEach((t) => {
        if (sharedViewerWindow && !sharedViewerWindow.isDestroyed()) {
          sharedViewerWindow.webContents.send('viewer:open-tab', t);
        }
      });
      pendingViewerTabs = [];
    });
    sharedViewerWindow.on('closed', () => {
      sharedViewerWindow = null;
      pendingViewerTabs = [];
    });
  } else {
    if (sharedViewerWindow.isMinimized()) sharedViewerWindow.restore();
    sharedViewerWindow.show();
    sharedViewerWindow.focus();
    if (sharedViewerWindow.webContents.isLoading()) {
      pendingViewerTabs.push({ url, partition, title });
    } else {
      sharedViewerWindow.webContents.send('viewer:open-tab', { url, partition, title });
    }
  }
}

function resolvePartitionFromContents(contents) {
  try {
    const sp = contents.session && contents.session.getStoragePath ? contents.session.getStoragePath() : '';
    if (sp && sp.includes('Partitions')) {
      return `persist:${path.basename(sp)}`;
    }
  } catch (_) {}
  return 'persist:muse_viewer_shared';
}

function isGoogleWorkspaceUrl(url) {
  try {
    const h = new URL(url).hostname.toLowerCase();
    return (
      h === 'google.com' ||
      h.endsWith('.google.com') ||
      h === 'googleusercontent.com' ||
      h.endsWith('.googleusercontent.com')
    );
  } catch (_) {
    return false;
  }
}

app.on('web-contents-created', (_event, contents) => {
  contents.on('will-attach-webview', (event, webPreferences, params) => {
    delete webPreferences.preload;
    delete webPreferences.preloadURL;
    webPreferences.nodeIntegration = false;
    webPreferences.contextIsolation = true;
    webPreferences.sandbox = false;
    if (!params.src || !/^https?:\/\//i.test(params.src)) {
      event.preventDefault();
    }
  });
  if (contents.getType() === 'webview') {
    contents.setWindowOpenHandler(({ url }) => {
      if (url && /^https?:\/\//i.test(url)) {
        const curState = loadState();
        const useLeaderGoogle = curState?.settings?.shareLeaderGoogleForViewer !== false;
        const leaderId = curState?.leader?.id || 'leader-main';
        const part =
          useLeaderGoogle && isGoogleWorkspaceUrl(url)
            ? `persist:muse_${leaderId}`
            : resolvePartitionFromContents(contents);
        openInSharedViewerWindow(url, part);
      }
      return { action: 'deny' };
    });
  }
});

async function selectLocalFolder() {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: '选择本地图片保存目录（推荐选 Google Drive 同步文件夹）',
    properties: ['openDirectory', 'createDirectory']
  });
  if (res.canceled || !res.filePaths || !res.filePaths.length) {
    return { ok: false, canceled: true };
  }
  return { ok: true, dirPath: res.filePaths[0] };
}

function sanitizeFilename(name) {
  const cleaned = String(name || '')
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  let base = cleaned || `chatgpt_${Date.now()}.png`;
  const extMatch = base.match(/\.(png|jpg|jpeg|webp|mp4|webm|mov)$/i);
  const ext = extMatch ? extMatch[0].toLowerCase() : '.png';
  let stem = extMatch ? base.slice(0, -ext.length).trim() : base;
  // 防止超长中文文件名触发系统路径长度限制，并去掉 Windows 不允许的末尾点/空格
  stem = stem.replace(/[. ]+$/, '');
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(stem)) {
    stem = `img_${stem}`;
  }
  if (stem.length > 70) {
    stem = stem.slice(0, 70).replace(/[. ]+$/, '').trim();
  }
  return `${stem || `chatgpt_${Date.now()}`}${ext}`;
}

async function saveChatGptImage({ saveDir, subPath, filename, dataUrl, imageUrl, partitionName }) {
  if (!saveDir || !fs.existsSync(saveDir)) {
    return { ok: false, message: '请先在「🎨 生图桥接」中设置有效的本地保存目录' };
  }
  try {
    let buf = null;

    // 优先使用主进程 session.fetch 直接下载原图（完全绕过网页 CORS 与 Canvas 跨域限制，自带该账号 Cookie）
    if (imageUrl && /^https?:\/\//i.test(imageUrl)) {
      const imgParsed = new URL(imageUrl);
      const h = imgParsed.hostname.toLowerCase();
      if (
        h === 'localhost' ||
        h === '::1' ||
        /^127\./.test(h) ||
        /^10\./.test(h) ||
        /^192\.168\./.test(h) ||
        /^169\.254\./.test(h) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(h)
      ) {
        return { ok: false, message: '安全拦截：禁止从内网或本机地址下载图片' };
      }
      const ses = partitionName ? session.fromPartition(partitionName) : session.defaultSession;
      const resp = await ses.fetch(imageUrl, {
        headers: {
          Referer: imageUrl.includes('labs.google') || imageUrl.includes('google') ? 'https://labs.google/' : 'https://chatgpt.com/',
          Accept: 'image/avif,image/webp,image/apng,image/*,video/*,*/*;q=0.8'
        }
      });
      if (!resp.ok) {
        return { ok: false, message: `主进程下载图片失败 (HTTP ${resp.status})` };
      }
      const arrBuf = await resp.arrayBuffer();
      buf = Buffer.from(arrBuf);
    } else if (dataUrl && typeof dataUrl === 'string') {
      const match = dataUrl.match(/^data:(?:image|video)\/[a-zA-Z0-9+.-]+;base64,(.+)$/);
      const b64 = match ? match[1] : dataUrl;
      buf = Buffer.from(b64, 'base64');
    } else {
      return { ok: false, message: '未获取到有效图片链接或数据' };
    }

    if (!buf || buf.length < 1000) {
      return { ok: false, message: `图片数据异常（体积仅 ${buf ? buf.length : 0} 字节）` };
    }

    const safeName = sanitizeFilename(filename);
    let targetDir = saveDir;
    let cleanSubPath = '';
    if (subPath && typeof subPath === 'string') {
      const segs = subPath
        .split(/[\\/]/)
        .map((s) => s.replace(/[\\/:*?"<>|]/g, '_').trim())
        .filter((s) => s && s !== '.' && s !== '..');
      if (segs.length > 0) {
        cleanSubPath = segs.join('/');
        targetDir = path.join(saveDir, ...segs);
        fs.mkdirSync(targetDir, { recursive: true });
      }
    }
    const resolvedBase = path.resolve(saveDir);
    const targetPath = path.resolve(targetDir, safeName);
    const relCheck = path.relative(resolvedBase, targetPath);
    if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) {
      return { ok: false, message: '安全拦截：目标路径超出允许的保存目录' };
    }
    fs.writeFileSync(targetPath, buf);
    const relativePath = cleanSubPath ? `${cleanSubPath}/${safeName}` : safeName;
    return { ok: true, filePath: targetPath, filename: safeName, subPath: cleanSubPath, relativePath, bytes: buf.length };
  } catch (err) {
    return { ok: false, message: `保存图片失败: ${err.message}` };
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 1120,
    minHeight: 700,
    backgroundColor: '#0b1120',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

ipcMain.handle('state:get', () => loadState());
ipcMain.handle('state:save', (_event, nextState) => {
  saveState(nextState);
  return { ok: true };
});
ipcMain.handle('chrome:listProfiles', () => listChromeProfiles());
ipcMain.handle('session:importCookiesJson', async (_event, payload) => {
  return await importCookiesJson(payload || {});
});
ipcMain.handle('cloud:callAppsScript', async (_event, payload) => {
  return await callAppsScriptBridge(payload || {});
});
ipcMain.handle('backup:export', async (_event, currentState) => {
  return await exportBackupFile(currentState);
});
ipcMain.handle('backup:import', async () => {
  return await importBackupFile();
});
ipcMain.handle('dialog:selectFolder', async () => {
  return await selectLocalFolder();
});
ipcMain.handle('chatgpt:saveImage', async (_event, payload) => {
  return await saveChatGptImage(payload || {});
});
ipcMain.handle('shell:openExternal', async (_event, url) => {
  if (url && /^https?:\/\//i.test(url)) await shell.openExternal(url);
  return { ok: true };
});
ipcMain.handle('viewer:openUrl', (_event, payload) => {
  if (payload && payload.url) {
    openInSharedViewerWindow(payload.url, payload.partition, payload.title);
  }
  return { ok: true };
});

let keepAwakeBlockerId = null;
ipcMain.handle('power:setKeepAwake', (_event, enabled) => {
  try {
    if (enabled) {
      if (keepAwakeBlockerId === null || !powerSaveBlocker.isStarted(keepAwakeBlockerId)) {
        keepAwakeBlockerId = powerSaveBlocker.start('prevent-display-sleep');
      }
      return { ok: true, active: true };
    } else {
      if (keepAwakeBlockerId !== null && powerSaveBlocker.isStarted(keepAwakeBlockerId)) {
        powerSaveBlocker.stop(keepAwakeBlockerId);
      }
      keepAwakeBlockerId = null;
      return { ok: true, active: false };
    }
  } catch (err) {
    return { ok: false, message: String(err) };
  }
});

ipcMain.handle('system:notify', (_event, payload) => {
  try {
    const title = String(payload?.title || 'Muse 指挥台提醒');
    const body = String(payload?.body || '');
    const urgent = Boolean(payload?.urgent);
    if (Notification.isSupported()) {
      const n = new Notification({ title, body, silent: false });
      n.on('click', () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.show();
          mainWindow.focus();
        }
      });
      n.show();
    }
    if (urgent) {
      shell.beep();
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, message: String(err) };
  }
});

function getDirSizeBytes(dirPath) {
  let total = 0;
  try {
    if (!fs.existsSync(dirPath)) return 0;
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const ent of entries) {
      const full = path.join(dirPath, ent.name);
      if (ent.isDirectory()) total += getDirSizeBytes(full);
      else if (ent.isFile()) {
        try { total += fs.statSync(full).size; } catch (_) {}
      }
    }
  } catch (_) {}
  return total;
}

function measureCacheFoldersBytes(baseDir) {
  const names = ['Cache', 'Code Cache', 'GPUCache', 'DawnGraphiteCache', 'DawnWebGPUCache'];
  let sum = 0;
  for (const n of names) {
    sum += getDirSizeBytes(path.join(baseDir, n));
  }
  return sum;
}

ipcMain.handle('system:clearWebCache', async (_event, partitions) => {
  try {
    const partSet = new Set(Array.isArray(partitions) ? partitions.filter(Boolean) : []);
    const userDataDir = app.getPath('userData');
    const partitionsDir = path.join(userDataDir, 'Partitions');

    if (fs.existsSync(partitionsDir)) {
      const dirs = fs.readdirSync(partitionsDir, { withFileTypes: true });
      dirs.forEach((d) => {
        if (d.isDirectory()) partSet.add(`persist:${d.name}`);
      });
    }

    let beforeBytes = measureCacheFoldersBytes(userDataDir);
    if (fs.existsSync(partitionsDir)) {
      const dirs = fs.readdirSync(partitionsDir, { withFileTypes: true });
      dirs.forEach((d) => {
        if (d.isDirectory()) beforeBytes += measureCacheFoldersBytes(path.join(partitionsDir, d.name));
      });
    }

    let clearedCount = 0;
    await session.defaultSession.clearCache();
    try { await session.defaultSession.clearCodeCaches({}); } catch (_) {}
    clearedCount += 1;

    for (const pName of partSet) {
      try {
        const ses = session.fromPartition(pName);
        await ses.clearCache();
        try { await ses.clearCodeCaches({}); } catch (_) {}
        clearedCount += 1;
      } catch (_) {}
    }

    let afterBytes = measureCacheFoldersBytes(userDataDir);
    if (fs.existsSync(partitionsDir)) {
      const dirs = fs.readdirSync(partitionsDir, { withFileTypes: true });
      dirs.forEach((d) => {
        if (d.isDirectory()) afterBytes += measureCacheFoldersBytes(path.join(partitionsDir, d.name));
      });
    }

    const freedBytes = Math.max(0, beforeBytes - afterBytes);
    const freedMB = (freedBytes / (1024 * 1024)).toFixed(1);
    return { ok: true, clearedCount, freedBytes, freedMB };
  } catch (err) {
    return { ok: false, message: `清理缓存失败: ${err.message}` };
  }
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
