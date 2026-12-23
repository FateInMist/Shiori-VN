/* ============================================================
   VN 图鉴 — 可交互原型
   数据源：VNDB Kana API（真实数据，只读）
   写操作（收藏/评分）为演示，不会提交到 VNDB
   ============================================================ */
(() => {
  'use strict';

  /* 原生壳在 onApplyWindowInsets 时把状态栏/导航栏高度（dp）传进来 */
  window.__setInsets = function (top, bottom) {
    const s = document.documentElement.style;
    s.setProperty('--inset-top', (Number(top) || 0) + 'px');
    s.setProperty('--inset-bottom', (Number(bottom) || 0) + 'px');
  };

  const API = 'https://api.vndb.org/kana';
  const screen = document.getElementById('screen');
  const tabbar = document.getElementById('tabbar');
  const overlayRoot = document.getElementById('overlayRoot');
  const toastEl = document.getElementById('toast');
  const appEl = document.getElementById('app');

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------------- icons ---------------- */
  const ICONS = {
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="M16 8 13.4 13.4 8 16 10.6 10.6z"/>',
    calendar: '<rect x="3.4" y="5.2" width="17.2" height="15.4" rx="4.2"/><path d="M8 3.3v3.6M16 3.3v3.6M3.4 10.3h17.2"/><path d="M8.3 13.9h2.2M13.5 13.9h2.2M8.3 17.2h2.2M13.5 17.2h2.2"/>',
    bookmark: '<path d="M6.6 4.9a2 2 0 0 1 2-2h6.8a2 2 0 0 1 2 2v15.6l-5.4-3.8-5.4 3.8z"/>',
    user: '<circle cx="12" cy="8.2" r="3.9"/><path d="M4.9 20.5c0-3.6 3.2-5.9 7.1-5.9s7.1 2.3 7.1 5.9"/>',
    search: '<circle cx="11" cy="11" r="6.4"/><path d="m15.8 15.8 4.4 4.4"/>',
    chevL: '<path d="M14.6 4.8 7.4 12l7.2 7.2"/>',
    chevR: '<path d="M9.4 4.8 16.6 12l-7.2 7.2"/>',
    arrowL: '<path d="M19.5 12h-15"/><path d="m11 5.5-6.5 6.5L11 18.5"/>',
    share: '<path d="M12 15.2V3.6"/><path d="m8.2 7.4 3.8-3.8 3.8 3.8"/><path d="M5 13.6v5.2A1.7 1.7 0 0 0 6.7 20.5h10.6a1.7 1.7 0 0 0 1.7-1.7v-5.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m5 12.6 4.6 4.6L19 6.8"/>',
    x: '<path d="M6.4 6.4 17.6 17.6M17.6 6.4 6.4 17.6"/>',
    sliders: '<path d="M4 7.5h8.5M18 7.5h2M4 16.5h4.5M13.5 16.5H20"/><circle cx="15.2" cy="7.5" r="2.1"/><circle cx="11" cy="16.5" r="2.1"/>',
    star: '<path d="m12 3.8 2.55 5.3 5.75.8-4.2 4.05 1.0 5.75L12 16.98l-5.1 2.72 1-5.75L3.7 9.9l5.75-.8z"/>',
    user: '<circle cx="12" cy="8.6" r="3.7"/><path d="M4.8 20.4a7.2 7.2 0 0 1 14.4 0"/>',
    moon: '<path d="M20 14.6A8.4 8.4 0 0 1 9.4 4 8.4 8.4 0 1 0 20 14.6z"/>',
    sun: '<circle cx="12" cy="12" r="3.9"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
    link: '<path d="M10.2 13.8a3.9 3.9 0 0 0 5.5 0l3-3a3.9 3.9 0 0 0-5.5-5.5l-1.6 1.6"/><path d="M13.8 10.2a3.9 3.9 0 0 0-5.5 0l-3 3a3.9 3.9 0 0 0 5.5 5.5l1.6-1.6"/>',
    trash: '<path d="M4.6 7h14.8M9.6 7V5.5A1.5 1.5 0 0 1 11.1 4h1.8a1.5 1.5 0 0 1 1.5 1.5V7M6.6 7l.95 12.4A1.6 1.6 0 0 0 9.15 21h5.7a1.6 1.6 0 0 0 1.6-1.6L17.4 7"/>',
    image: '<rect x="3.5" y="4.6" width="17" height="14.8" rx="3.1"/><circle cx="9" cy="10.1" r="1.55"/><path d="m4.6 17.6 4.6-4.6 3.1 3.1 3.2-3.2 3.4 3.4"/>',
    shield: '<path d="M12 3.4 18.9 6v5.6c0 4.3-2.9 7.4-6.9 8.9-4-1.5-6.9-4.6-6.9-8.9V6z"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.35-5.65"/><path d="M20 4.6V10h-5.4"/>',
    grid: '<rect x="3.6" y="3.6" width="6.8" height="6.8" rx="2.1"/><rect x="13.6" y="3.6" width="6.8" height="6.8" rx="2.1"/><rect x="3.6" y="13.6" width="6.8" height="6.8" rx="2.1"/><rect x="13.6" y="13.6" width="6.8" height="6.8" rx="2.1"/>',
    lock: '<rect x="4.6" y="10.2" width="14.8" height="10.2" rx="3"/><path d="M8.2 10.2V7.6a3.8 3.8 0 0 1 7.6 0v2.6"/>',
    clock: '<circle cx="12" cy="12" r="8.3"/><path d="M12 7.4V12l3.1 1.9"/>',
    tag: '<path d="M11.2 3.8H20v8.8l-8.4 8.4a1.8 1.8 0 0 1-2.5 0l-6.3-6.3a1.8 1.8 0 0 1 0-2.5z"/><circle cx="16.2" cy="7.8" r="1.4"/>',
    play: '<path d="M8.5 5.6 19 12 8.5 18.4z"/>',
    dot: '<circle cx="12" cy="12" r="3.4"/>',
  };

  function icon(name, cls = '') {
    const filled = name === 'star' || name === 'play' || name === 'dot';
    return '<svg class="' + cls + '" viewBox="0 0 24 24" fill="' + (filled ? 'currentColor' : 'none') +
      '" stroke="currentColor" stroke-width="' + (filled ? '0' : '1.85') + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || '') + '</svg>';
  }

  /* ---------------- constants ---------------- */
  const CARD_FIELDS = 'id,title,alttitle,titles{lang,title},released,rating,votecount,image{url,sexual,violence,thumbnail,dims},platforms,developers{id,name}';
  const VN_FIELDS = [
    'id,title,alttitle,titles{lang,title,latin,official,main},aliases,olang,devstatus,released,languages,platforms',
    'length,length_minutes,length_votes,description,rating,average,votecount,popularity',
    'image{url,sexual,violence,dims},screenshots{url,sexual,violence,dims}',
    'tags{id,name,category,rating,spoiler},developers{id,name,original},staff{id,name,role,note}',
    'va{note,staff{id,name},character{id,name,image{url}}},relations{id,relation,title,released,image{url}}',
    'extlinks{url,label,name}',
  ].join(',');

  const PLATFORMS = {
    win: 'Windows', lin: 'Linux', mac: 'Mac', web: 'Web', and: 'Android', ios: 'iOS',
    swi: 'Switch', sw2: 'Switch 2', ps1: 'PS1', ps2: 'PS2', ps3: 'PS3', ps4: 'PS4', ps5: 'PS5',
    psv: 'PS Vita', psp: 'PSP', xbo: 'Xbox One', xb3: 'Xbox 360', xb1: 'Xbox', xxs: 'Xbox X/S',
    nds: 'NDS', n3d: '3DS', wii: 'Wii', wiu: 'Wii U', gba: 'GBA', gbc: 'GBC',
    drc: 'Dreamcast', sat: 'Saturn', smd: 'Mega Drive', scd: 'Mega-CD', pce: 'PC Engine',
    dos: 'DOS', x68: 'X68000', p98: 'PC-98', p88: 'PC-88', fmt: 'FM Towns', fm7: 'FM-7', fm8: 'FM-8',
    msx: 'MSX', pcf: 'PC-FX', tdo: '3DO', bdp: 'BD Player', dvd: 'DVD Player', mob: 'Mobile',
    oth: 'Other', vnd: 'VNDS', x1s: 'Sharp X1', nes: 'Famicom', sfc: 'SFC', gdr: 'GD-ROM',
  };
  const LANGS = {
    ja: 'Japanese', en: 'English', zh: 'Chinese', 'zh-Hans': 'Simplified Chinese', 'zh-Hant': 'Traditional Chinese', ko: 'Korean',
    ru: 'Russian', fr: 'French', de: 'German', es: 'Spanish', it: 'Italian', pt: 'Portuguese',
    'pt-br': 'Portuguese (Brazil)', pl: 'Polish', tr: 'Turkish', vi: 'Vietnamese', th: 'Thai',
    id: 'Indonesian', nl: 'Dutch', sv: 'Swedish', no: 'Norwegian', da: 'Danish', fi: 'Finnish',
    hu: 'Hungarian', cs: 'Czech', uk: 'Ukrainian', ar: 'Arabic', he: 'Hebrew', hi: 'Hindi',
  };
  const LANGS_ZH = {
    ja: '日语', en: '英语', zh: '中文', 'zh-Hans': '简体中文', 'zh-Hant': '繁体中文', ko: '韩语',
    ru: '俄语', fr: '法语', de: '德语', es: '西班牙语', it: '意大利语', pt: '葡萄牙语',
    'pt-br': '巴西葡萄牙语', pl: '波兰语', tr: '土耳其语', vi: '越南语', th: '泰语',
    id: '印尼语', nl: '荷兰语', sv: '瑞典语', no: '挪威语', da: '丹麦语', fi: '芬兰语',
    hu: '匈牙利语', cs: '捷克语', uk: '乌克兰语', ar: '阿拉伯语', he: '希伯来语', hi: '印地语',
  };
  function langName(code) {
    const table = curLang() === 'en' ? LANGS : LANGS_ZH;
    return table[code] || LANGS[code] || code || '';
  }
  const ROLES = {
    scenario: 'Scenario', director: 'Director', chardesign: 'Character design', art: 'Art', music: 'Music',
    songs: 'Vocals', translator: 'Translation', editor: 'Editing', qa: 'QA', staff: 'Other',
  };
  const ROLES_ZH = {
    scenario: '剧本', director: '监督', chardesign: '角色设计', art: '美术', music: '音乐',
    songs: '演唱', translator: '翻译', editor: '剪辑', qa: '测试', staff: '其他',
  };
  function roleName(code) {
    const table = curLang() === 'en' ? ROLES : ROLES_ZH;
    return table[code] || ROLES[code] || code || '';
  }
  const ROLE_ORDER = ['director', 'scenario', 'chardesign', 'art', 'music', 'songs', 'translator', 'editor', 'qa', 'staff'];
  const RELATIONS = {
    seq: 'Sequel', preq: 'Prequel', pre: 'Prequel', alt: 'Alternative', fan: 'Fandisc', ser: 'Same series', side: 'Side story',
    par: 'Parent story', char: 'Same character', set: 'Same setting', tech: 'Same engine', im: 'Fictional', mem: 'Same universe',
  };
  const PLATFORMS_ZH = {
    win: 'Windows', lin: 'Linux', mac: 'Mac', web: '网页', and: 'Android', ios: 'iOS',
    swi: 'Switch', sw2: 'Switch 2', drc: 'Dreamcast', sat: 'Saturn', smd: 'Mega Drive', scd: 'Mega-CD', pce: 'PC Engine',
    dos: 'DOS', x68: 'X68000', p98: 'PC-98', p88: 'PC-88', fmt: 'FM Towns', fm7: 'FM-7', fm8: 'FM-8',
    msx: 'MSX', pcf: 'PC-FX', tdo: '3DO', bdp: '蓝光播放器', dvd: 'DVD 播放器', mob: '手机',
    oth: '其他', vnd: 'VNDS', x1s: 'Sharp X1', nes: '红白机', sfc: 'SFC', gdr: 'GD-ROM',
  };
  function platformName(code) {
    const table = curLang() === 'en' ? PLATFORMS : PLATFORMS_ZH;
    return table[code] || PLATFORMS[code] || code || '';
  }
  const RELATIONS_ZH = {
    seq: '续作', preq: '前作', pre: '前作', alt: '另一个版本', fan: 'Fan disc', ser: '同一系列', side: '外传',
    par: '正传', char: '同一角色', set: '同一设定', tech: '同一引擎', im: '虚构', mem: '同一世界观',
  };
  function relName(code) {
    const table = curLang() === 'en' ? RELATIONS : RELATIONS_ZH;
    return table[code] || RELATIONS[code] || code || '';
  }
  const LIST_STATUS = {
    1: { label: 'lib.stat_playing', cls: 'st-1' },
    2: { label: 'lib.stat_finished', cls: 'st-2' },
    3: { label: 'lib.paused', cls: 'st-3' },
    4: { label: 'lib.dropped', cls: 'st-4' },
    5: { label: 'lib.stat_planned', cls: 'st-5' },
    6: { label: 'lib.blacklist', cls: 'st-4' },
  };
  /* 状态名会随语言变化，统一走 listStatusName() */
  function listStatusName(id) {
    const it = LIST_STATUS[id];
    return it ? t(it.label) : '';
  }
  const LENGTH_KEYS = { 1: 'lvl.1', 2: 'lvl.2', 3: 'lvl.3', 4: 'lvl.4', 5: 'lvl.5' };
  const LENGTH_LABEL = { 1: '', 2: '', 3: '', 4: '', 5: '' };  /* 兼容旧引用，实际用 lengthLabel() */
  function lengthLabel(n) { const k = LENGTH_KEYS[n]; return k ? t(k) : ''; }
  const DEVSTATUS = { 0: 'dev.0', 1: 'dev.1', 2: 'dev.2' };

  const TITLE_LANG_KEYS = {
    auto: 'title.auto', ja: 'title.ja', en: 'title.en', 'zh-Hans': 'title.zhHans', 'zh-Hant': 'title.zhHant',
  };
  function titleLangName(code) { const k = TITLE_LANG_KEYS[code]; return k ? t(k) : (code || ''); }
  const TITLE_LANG = TITLE_LANG_KEYS;  /* 兼容：旧代码按 key 取到的是 i18n key */
  const TITLE_ROWS = [['ja', 'ja'], ['en', 'en'], ['zh-Hans', 'zhs'], ['zh-Hant', 'zht']];
  function titleRowLabel(code) {
    if (code === 'ja') return t('title.row_ja');
    if (code === 'zhs') return t('title.row_zhs');
    if (code === 'zht') return t('title.row_zht');
    return 'EN';
  }
  const TITLE_ROWS_CODES = [['ja', 'ja'], ['en', 'en'], ['zh-Hans', 'zhs'], ['zh-Hant', 'zht']];

  function titleOf(vn) {
    if (!vn) return '';
    const want = state.settings.titleLang || 'auto';
    if (want === 'auto') return vn.title || '';
    const list = vn.titles || [];
    const pick = (code) => list.find(t => t.lang === code && (t.title || t.latin));
    let t = pick(want);
    if (!t && want === 'zh-Hans') t = pick('zh-Hant');
    if (!t && want === 'zh-Hant') t = pick('zh-Hans');
    if (!t && want === 'ja') t = list.find(x => x.main);
    return (t && (t.title || t.latin)) || vn.title || '';
  }

  function titleRows(vn, mainText) {
    const rows = [];
    const seen = new Set([mainText]);
    TITLE_ROWS.forEach(([code]) => {
      const hit = (vn.titles || []).find(x => x.lang === code);
      const text = hit && (hit.title || hit.latin);
      if (!text || seen.has(text)) return;
      seen.add(text);
      rows.push([titleRowLabel(code), text]);
    });
    if (!rows.length && vn.alttitle && !seen.has(vn.alttitle)) rows.push([titleRowLabel('ja'), vn.alttitle]);
    return rows;
  }

  /* label 存 i18n key，渲染时走 t() */
  const HOME_CHIPS = [
    { id: 'top', label: 'chip.top', filters: [['rating', '>=', 76], ['votecount', '>=', 300]], sort: 'rating' },
    { id: 'new', label: 'chip.new', filters: [['released', '>=', monthsAgo(20)]], sort: 'released' },
    { id: 'pop', label: 'chip.pop', filters: [], sort: 'votecount' },
    { id: 'romance', label: 'chip.romance', filters: [['tag', '=', 'g96']], sort: 'rating' },
    { id: 'fantasy', label: 'chip.fantasy', filters: [['tag', '=', 'g2']], sort: 'rating' },
    { id: 'mystery', label: 'chip.mystery', filters: [['tag', '=', 'g19']], sort: 'rating' },
    { id: 'scifi', label: 'chip.scifi', filters: [['tag', '=', 'g105']], sort: 'rating' },
    { id: 'slice', label: 'chip.slice', filters: [['tag', '=', 'g454']], sort: 'rating' },
    { id: 'school', label: 'chip.school', filters: [['tag', '=', 'g47']], sort: 'rating' },
    { id: 'nakige', label: 'chip.nakige', filters: [['tag', '=', 'g596']], sort: 'rating' },
  ];

  const HOT_TAGS = [  /* [i18n key, tag id] */
    ['tag.romance', 'g96'], ['tag.fantasy', 'g2'], ['tag.mystery', 'g19'], ['tag.scifi', 'g105'], ['tag.comedy', 'g104'],
    ['tag.drama', 'g147'], ['tag.horror', 'g7'], ['tag.slice', 'g454'], ['tag.school', 'g47'], ['tag.nakige', 'g596'],
    ['tag.otome', 'g542'], ['tag.action', 'g12'],
  ];

  /* ---------------- state ---------------- */
  /* ---------------- i18n ----------------
     界面文案走 t()；带数字的句子用 {name} 占位。
     UI locale 独立于「标题语言」设置，两者互不影响。
     'system' 表示跟随系统语言。 */
  const DEFAULT_SETTINGS = { theme: 'dark', accent: 'vndb', blurAdult: true, quality: 'high', titleLang: 'auto', locale: 'system' };

  const DICT = {
    zh: {
      'common.no_items': '暂无内容',
      'pro.not_found': '没有找到这个开发商', 'pro.sort_by_rating': '按评分排序',
      'pro.n_vns': '{n} 部作品', 'pro.aliases': '别名：', 'pro.desc': '简介',
      'pro.links': '相关链接', 'pro.type.co': '公司', 'pro.type.ng': '同人社团', 'pro.type.oth': '其他',
      'pro.employee': '职员', 'pro.hq': '所在地',
      'trait.not_found': '没有找到这个属性', 'trait.n_chars': '{n} 个角色',
      'trait.group': '分组', 'trait.parent': '上级属性', 'trait.children': '下级属性 · {n}',
      'trait.chars': '拥有该属性的角色 · {n}', 'trait.sexual': '性内容',
      'trait.applicable': '适用于角色', 'trait.aliases': '别名：',
      'log.title': '游玩记录', 'log.started': '开始日期', 'log.finished': '通关日期',
      'log.not_started': '未记录开始日期', 'log.not_finished': '未记录通关日期',
      'log.set_started': '设置开始日期', 'log.set_finished': '设置通关日期',
      'log.clear_date': '清除日期', 'log.today': '今天', 'log.saved': '日期已保存',
      'log.signin_hint': '连接 VNDB 后会把日期写回你的收藏列表', 'log.local_only': '未登录：日期只保存在这台设备',
      'log.pick': '选择日期', 'log.err_future': '日期不能晚于今天',
      'log.err_order': '通关日期不能早于开始日期',
      'nav.home': '推荐', 'nav.calendar': '发售', 'nav.library': '收藏', 'nav.me': '我的',
      'app.title': 'Shiori · VNDB',
      'common.loading': '加载中', 'common.more_failed': '加载更多失败', 'common.retry': '重试',
      'common.cancel': '取消', 'common.save': '保存', 'common.clear': '清除', 'common.expand': '展开全部',
      'common.collapse': '收起', 'common.unknown': '未知', 'common.tba': '待定', 'common.all': '全部',
      'common.failed': '加载失败', 'common.none_desc': '暂无简介。', 'common.search_failed': '搜索失败',
      'common.processing': '处理中…', 'common.saving': '保存中…', 'common.login_expired': '登录已失效，请重新连接',
      'common.save_failed': '保存失败：{msg}', 'common.failed_detail': '失败：{msg}',
      'home.title': '发现', 'home.search_ph': '搜索作品、标签、角色…', 'home.search': '搜索',
      'home.quote': '每日台词', 'home.more': '+ 部', 'home.reviews': '评价', 'home.chip_rec': '推荐',
      'chip.top': '高分', 'chip.new': '新作', 'chip.pop': '人气', 'chip.romance': '恋爱',
      'chip.fantasy': '奇幻', 'chip.mystery': '悬疑', 'chip.scifi': '科幻', 'chip.slice': '日常',
      'chip.school': '校园', 'chip.nakige': '泣系',
      'tag.romance': '恋爱', 'tag.fantasy': '奇幻', 'tag.mystery': '悬疑', 'tag.scifi': '科幻',
      'tag.comedy': '喜剧', 'tag.drama': '剧情', 'tag.horror': '恐怖', 'tag.slice': '日常',
      'tag.school': '校园', 'tag.nakige': '泣系', 'tag.otome': '乙女', 'tag.action': '动作',
      'cal.title': '发售日历', 'cal.sub': '按发售月份浏览视觉小说', 'cal.this_week': '本周',
      'cal.empty_title': '这一周没有发售', 'cal.empty_body': '{ym} 没有已公布发售日的作品，可以翻到前后几周看看。',
      'cal.week': '{a} 日 – {b} 日', 'cal.week_m': '{mon} {a} 日 – {b} 日', 'cal.n_items': '{n} 部',
'wd.0': '周一', 'wd.1': '周二', 'wd.2': '周三', 'wd.3': '周四', 'wd.4': '周五', 'wd.5': '周六', 'wd.6': '周日',
      'ym.year': '{y} 年', 'ym.year_m': '{y} 年 {m} 月', 'md.month': '{m} 月 {d} 日',
      'len.hm': '{h} 小时 {m} 分', 'len.h': '{h} 小时', 'len.m': '{m} 分',
      'search.title': '搜索', 'search.ph': '搜索作品、别名…', 'search.filters': '筛选',
      'search.hot_tags': '热门标签', 'search.recent': '最近浏览', 'search.clear_recent': '清空',
      'search.empty_title': '找一部想玩的',
      'search.empty_body': '输入标题、别名或英文名；也可以用标签、平台、年份筛选。',
      'search.none_title': '没有找到结果', 'search.none_body': '换个关键词，或者放宽筛选条件试试。',
      'search.loaded': '已加载 <b>{n}</b> 部作品', 'search.more_hint': '，可继续下拉',
      'filters.title': '筛选', 'filters.sub': '组合条件会同时生效',
      'filters.sort': '排序', 'filters.platform': '平台', 'filters.year': '年份',
      'filters.length': '时长', 'filters.rating': '评分下限', 'filters.tags': '标签',
      'filters.no_tags': '还没有选择标签', 'filters.tag_ph': '搜索标签，例如 Romance',
      'filters.reset': '重置', 'filters.apply': '查看结果',
      'sort.relevance': '相关度', 'sort.rating': '评分最高', 'sort.released': '最新发售',
      'sort.votecount': '评价最多', 'sort.title': '标题', 'sort.none': '不限',
      'sort.added': '最近添加', 'sort.lastmod': '最近修改', 'sort.myvote': '我的评分',
      'sort.vnrating': '作品评分', 'sort.reldate': '发售日',
      'lib.sort_title': '排序', 'lib.sort_sub': '收藏列表的排列方式', 'lib.sort_btn': '排序：{name}',
      'lib.stat_playing': '在玩', 'lib.stat_finished': '已完成', 'lib.stat_planned': '想玩', 'lib.stat_voted': '已评分',
      'lib.paused': '搁置', 'lib.dropped': '弃坑', 'lib.blacklist': '黑名单',
      'lib.status.1': '在玩', 'lib.status.2': '已完成', 'lib.status.3': '搁置', 'lib.status.4': '弃坑', 'lib.status.5': '想玩', 'lib.status.6': '黑名单',
      'lib.sync_sub': '与你的 VNDB 列表同步',
      'title.auto': 'VNDB 默认（罗马字）', 'title.ja': '日语原名', 'title.en': '英语',
      'title.long_sub': '详情页主标题、列表用哪种语言', 'title.set': '标题语言：{name}',
      'title.zhHans': '简体中文', 'title.zhHant': '繁体中文',
      'title.row_ja': '日', 'title.row_zhs': '简中', 'title.row_zht': '繁中',
      'login.title': '连接 VNDB 账号',
      'login.desc': '粘贴你的 API Token，即可查看收藏、评分与游玩状态。<br>Token 只保存在本机浏览器。',
      'login.btn': '连接', 'login.connecting': '连接中…', 'login.need_token': '请先填写 Token',
      'login.ok': '已连接：{name}', 'login.invalid': 'Token 无效', 'login.failed': '连接失败：{msg}',
      'login.token_invalid': 'Token 无效或已过期，请重新输入。',
      'login.hint': '在 VNDB「我的资料 → Applications」里创建 Token<br><a href="https://vndb.org/u/tokens" target="_blank" rel="noopener noreferrer">打开 vndb.org/u/tokens</a>',
      'lib.connected': '已连接 VNDB · {id}', 'lib.logout': '退出登录', 'lib.logged_out': '已退出登录',
      'detail.not_found': '没有找到这个条目', 'detail.my_length': '我的时长 {v}', 'detail.log_length': '记录时长',
      'detail.votes': '{n} 评价', 'detail.votes_n': '{n} 人评价', 'detail.add_list': '加入收藏', 'detail.rate': '评分',
      'detail.open_vndb': '在 VNDB 打开',
      'tab.about': '简介', 'tab.chars': '角色', 'tab.staff': '制作', 'tab.release': '发行',
      'tab.shots': '截图', 'tab.rels': '相关',
      'info.orig_title': '原名', 'info.released': '发售日', 'info.developer': '开发商',
      'info.platform': '平台', 'info.languages': '语言', 'info.length': '时长', 'info.rating': '评分',
      'info.people': '{n} 人', 'info.staff': '主要制作', 'info.aliases': '别名',
      'tagblock.cont': '内容标签', 'tagblock.ero': '性内容标签', 'tagblock.tech': '技术标签',
      'tagblock.links': '外部链接',
      'chars.loading': '加载角色', 'chars.empty': '暂无角色资料', 'chars.limit': '仅展示前 60 位角色',
      'staff.empty': '暂无制作人员', 'staff.more': '另有 {n} 位',
      'shots.empty': '暂无截图', 'rels.empty': '没有关联作品',
      'rel.loading': '加载发行版', 'rel.empty': '暂无发行信息',
      'rel.mtl': '（机翻）', 'rel.official': '官方', 'rel.unofficial': '非官方', 'rel.patch': '补丁',
      'rel.free': '免费', 'rel.uncensored': '无修正', 'rel.voiced': '语音', 'rel.allages': '全年龄',
      'rel.langs': '语言：{v}', 'rel.media': '介质：{v}', 'rel.engine': '引擎：{v}',
      'rel.dev': '开发：{v}', 'rel.pub': '发行：{v}',
      'list.marked': '已标记为「{name}」', 'list.removed': '已移出收藏', 'list.scored': '已评分 {n} 分',
      'list.saved': '保存', 'list.saving': '保存中…', 'list.processing': '处理中…', 'list.remove': '移出收藏',
      'list.remove_failed': '失败：{msg}', 'list.save_failed': '保存失败：{msg}', 'list.expired': '登录已失效，请重新连接',
      'needlogin.title': '需要先连接 VNDB 账号',
      'needlogin.desc': '连接后可以同步收藏状态与评分，数据保存在你自己的账号里。',
      'needlogin.only': '需要先连接 VNDB 账号', 'needlogin.go': '去登录',
      'lib.in_list': '已收藏', 'sheet.status': '收藏状态', 'sheet.add_list': '加入收藏', 'sheet.label_status': '状态', 'sheet.remove': '移出收藏',
      'sheet.length_title': '记录我的时长', 'sheet.hours': '小时', 'sheet.minutes': '分钟',
      'sheet.hours_short': '{n} 小时',
      'sheet.length_hint': '只保存在这台设备，不会同步到 VNDB（官方 API 不提供时长写入）。',
      'sheet.rate_title': '给这部作品打分', 'sheet.rate_current': ' · 当前 {n} 分',
      'length.cleared': '已清除时长记录', 'length.saved': '已记录 {v}', 'length.save_failed': '提交失败：{msg}',
      'lvl.1': '很短', 'lvl.2': '短', 'lvl.3': '中等', 'lvl.4': '长', 'lvl.5': '很长',
      'dev.0': '已发售', 'dev.1': '开发中', 'dev.2': '已取消',
      'sex.f': '女', 'sex.m': '男', 'sex.b': '双性', 'sex.n': '未知',
      'role.main': '主角', 'role.primary': '主要', 'role.side': '配角', 'role.appears': '客串',
      'char.not_found': '没有找到这个角色', 'char.other_group': '其他',
      'char.birthday': '生日', 'char.age': '年龄', 'char.height': '身高', 'char.weight': '体重',
      'char.size': '三围', 'char.measure': '三围', 'char.cup': '罩杯', 'char.blood': '血型', 'char.spoiler': '剧透',
      'char.month_suffix': ' 月', 'char.day_suffix': ' 日',
      'char.vns': '出演作品 · {n}', 'char.n_vns': '{n} 部作品', 'char.n_traits': '{n} 个属性',
      'char.traits': '属性 · {n}', 'char.traits_hidden': '还有 {n} 组属性未展示', 'char.aliases': '别名',
      'tag.not_found': '没有找到这个标签', 'tag.sort_by_rating': '按评分排序',
      'tag.n_vns': '{n} 部作品', 'tag.aliases': '别名：',
      'cat.cont': '内容', 'cat.ero': '性内容', 'cat.tech': '技术', 'cat.tag': '标签',
      'me.title': '我的', 'me.sub': '外观、内容与账号',
      'set.language': '界面语言', 'set.language_desc': '切换后整个界面立即更新',
      'set.lang.system': '跟随系统', 'set.lang.zh': '简体中文', 'set.lang.en': 'English',
      'set.lang_sheet_title': '界面语言', 'set.lang_sheet_sub': '只影响界面文字，不改作品标题',
      'set.lang_set': '界面语言：{name}',
      'set.appearance': '外观', 'set.theme': '主题', 'set.theme_desc': '默认是 VNDB 的深蓝配色',
      'set.theme.dark': '深蓝', 'set.theme.light': '浅色', 'set.theme.system': '跟随',
      'set.title_lang': '标题语言', 'set.title_lang_desc': '详情与列表优先显示「{name}」',
      'set.content': '内容', 'set.blur': '成人内容遮罩', 'set.blur_desc': '封面包含露骨内容时默认模糊，点击可显示',
      'set.quality': '图片质量', 'set.quality_desc': '省流模式优先加载缩略图',
      'set.quality.high': '高清', 'set.quality.low': '省流',
      'set.account': '账号', 'set.not_logged_in': '未登录', 'set.connected': 'VNDB 账号已连接',
      'set.login_desc': '登录后可同步收藏与评分', 'set.logout': '退出', 'set.login': '登录',
      'set.data': '数据', 'set.cache': '离线缓存',
      'set.cache_none': '暂无缓存，浏览后自动保存', 'set.cache_fmt': '{n} 条 · {kb} KB',
      'set.clear_local': '清除本地数据', 'set.clear_local_desc': '浏览记录、搜索历史与设置',
      'set.cache_cleared': '离线缓存已清除', 'set.data_cleared': '本地数据已清除',
      'set.about': '关于', 'set.about_desc': '数据来自 VNDB Kana API · 原型仅演示界面与交互',
      'set.val_theme': '',
      'set.vndb_site': 'VNDB 官网', 'set.vndb_site_desc': '非官方应用，数据版权归 VNDB 及贡献者',
      'title_lang_sheet_sub': '详情页主标题、章节列表用哪种语言', 'title_lang_set': '标题语言：{name}',
    },
    en: {
      'common.no_items': 'Nothing here yet',
      'pro.not_found': 'Producer not found', 'pro.sort_by_rating': 'Sorted by rating',
      'pro.n_vns': '{n} titles', 'pro.aliases': 'Aliases: ', 'pro.desc': 'Description',
      'pro.links': 'Links', 'pro.type.co': 'Company', 'pro.type.ng': 'Doujin circle', 'pro.type.oth': 'Other',
      'pro.employee': 'Employees', 'pro.hq': 'Headquarters',
      'trait.not_found': 'Trait not found', 'trait.n_chars': '{n} characters',
      'trait.group': 'Group', 'trait.parent': 'Parent trait', 'trait.children': 'Sub-traits · {n}',
      'trait.chars': 'Characters with this trait · {n}', 'trait.sexual': 'Sexual',
      'trait.applicable': 'Applies to characters', 'trait.aliases': 'Aliases: ',
      'log.title': 'Play log', 'log.started': 'Started', 'log.finished': 'Finished',
      'log.not_started': 'No start date', 'log.not_finished': 'No finish date',
      'log.set_started': 'Set start date', 'log.set_finished': 'Set finish date',
      'log.clear_date': 'Clear date', 'log.today': 'Today', 'log.saved': 'Date saved',
      'log.signin_hint': 'Sign in to VNDB to write dates back', 'log.local_only': 'Saved on this device only',
      'log.pick': 'Pick a date', 'log.err_future': 'Date cannot be in the future',
      'log.err_order': 'Finish date cannot be before start date',
      'nav.home': 'Discover', 'nav.calendar': 'Releases', 'nav.library': 'Library', 'nav.me': 'Me',
      'app.title': 'Shiori · VNDB',
      'common.loading': 'Loading', 'common.more_failed': 'Failed to load more', 'common.retry': 'Retry',
      'common.cancel': 'Cancel', 'common.save': 'Save', 'common.clear': 'Clear', 'common.expand': 'Show all',
      'common.collapse': 'Show less', 'common.unknown': 'Unknown', 'common.tba': 'TBA', 'common.all': 'All',
      'common.failed': 'Failed to load', 'common.none_desc': 'No description yet.', 'common.search_failed': 'Search failed',
      'common.processing': 'Working…', 'common.saving': 'Saving…', 'common.login_expired': 'Session expired, please sign in again',
      'common.save_failed': 'Could not save: {msg}', 'common.failed_detail': 'Failed: {msg}',
      'home.title': 'Discover', 'home.search_ph': 'Search titles, tags, characters…', 'home.search': 'Search',
      'home.quote': 'Daily quote', 'home.more': '+ titles', 'home.reviews': 'ratings', 'home.chip_rec': 'picks',
      'chip.top': 'Top rated', 'chip.new': 'New', 'chip.pop': 'Popular', 'chip.romance': 'Romance',
      'chip.fantasy': 'Fantasy', 'chip.mystery': 'Mystery', 'chip.scifi': 'Sci-fi', 'chip.slice': 'Slice of life',
      'chip.school': 'School', 'chip.nakige': 'Nakige',
      'tag.romance': 'Romance', 'tag.fantasy': 'Fantasy', 'tag.mystery': 'Mystery', 'tag.scifi': 'Sci-fi',
      'tag.comedy': 'Comedy', 'tag.drama': 'Drama', 'tag.horror': 'Horror', 'tag.slice': 'Slice of life',
      'tag.school': 'School', 'tag.nakige': 'Nakige', 'tag.otome': 'Otome', 'tag.action': 'Action',
      'cal.title': 'Release calendar', 'cal.sub': 'Browse visual novels by release month', 'cal.this_week': 'This week',
      'cal.empty_title': 'Nothing this week',
      'cal.empty_body': 'No announced releases in {ym}. Try the weeks before or after.',
      'cal.week': '{a} – {b}', 'cal.week_m': '{mon} {a} – {b}', 'cal.n_items': '{n}',
'wd.0': 'Mon', 'wd.1': 'Tue', 'wd.2': 'Wed', 'wd.3': 'Thu', 'wd.4': 'Fri', 'wd.5': 'Sat', 'wd.6': 'Sun',
      'ym.year': '{y}', 'ym.year_m': '{mon} {y}', 'md.month': '{mon} {d}',
      'len.hm': '{h}h {m}m', 'len.h': '{h}h', 'len.m': '{m}m',
      'search.title': 'Search', 'search.ph': 'Search titles, aliases…', 'search.filters': 'Filters',
      'search.hot_tags': 'Popular tags', 'search.recent': 'Recently viewed', 'search.clear_recent': 'Clear',
      'search.empty_title': 'Find something to play',
      'search.empty_body': 'Enter a title, alias or romanized name — or filter by tag, platform and year.',
      'search.none_title': 'No results', 'search.none_body': 'Try another keyword or loosen the filters.',
      'search.loaded': 'Loaded <b>{n}</b> titles', 'search.more_hint': ', scroll for more',
      'filters.title': 'Filters', 'filters.sub': 'All selected conditions apply together',
      'filters.sort': 'Sort', 'filters.platform': 'Platform', 'filters.year': 'Year',
      'filters.length': 'Length', 'filters.rating': 'Min rating', 'filters.tags': 'Tags',
      'filters.no_tags': 'No tags selected', 'filters.tag_ph': 'Search tags, e.g. Romance',
      'filters.reset': 'Reset', 'filters.apply': 'Show results',
      'sort.relevance': 'Relevance', 'sort.rating': 'Highest rated', 'sort.released': 'Newest release',
      'sort.votecount': 'Most rated', 'sort.title': 'Title', 'sort.none': 'Any',
      'sort.added': 'Recently added', 'sort.lastmod': 'Recently updated', 'sort.myvote': 'My rating',
      'sort.vnrating': 'VN rating', 'sort.reldate': 'Release date',
      'lib.sort_title': 'Sort', 'lib.sort_sub': 'How your library is ordered', 'lib.sort_btn': 'Sort: {name}',
      'lib.stat_playing': 'Playing', 'lib.stat_finished': 'Finished', 'lib.stat_planned': 'Planned', 'lib.stat_voted': 'Rated',
      'lib.paused': 'Stalled', 'lib.dropped': 'Dropped', 'lib.blacklist': 'Blacklisted',
      'lib.status.1': 'Playing', 'lib.status.2': 'Finished', 'lib.status.3': 'Stalled', 'lib.status.4': 'Dropped', 'lib.status.5': 'Planned', 'lib.status.6': 'Blacklisted',
      'lib.sync_sub': 'Synced with your VNDB list',
      'title.auto': 'VNDB default (romaji)', 'title.ja': 'Japanese title', 'title.en': 'English',
      'title.long_sub': 'Language used for main titles and lists', 'title.set': 'Title language: {name}',
      'title.zhHans': 'Simplified Chinese', 'title.zhHant': 'Traditional Chinese',
      'title.row_ja': 'JP', 'title.row_zhs': 'HANS', 'title.row_zht': 'HANT',
      'login.title': 'Connect your VNDB account',
      'login.desc': 'Paste your API token to see your list, ratings and play status.<br>The token is stored only in this browser.',
      'login.btn': 'Connect', 'login.connecting': 'Connecting…', 'login.need_token': 'Enter a token first',
      'login.ok': 'Connected: {name}', 'login.invalid': 'Invalid token', 'login.failed': 'Connection failed: {msg}',
      'login.token_invalid': 'Token is invalid or expired, please enter it again.',
      'login.hint': 'Create a token under VNDB “My profile → Applications”<br><a href="https://vndb.org/u/tokens" target="_blank" rel="noopener noreferrer">Open vndb.org/u/tokens</a>',
      'lib.connected': 'Connected to VNDB · {id}', 'lib.logout': 'Sign out', 'lib.logged_out': 'Signed out',
      'detail.not_found': 'Title not found', 'detail.my_length': 'My playtime {v}', 'detail.log_length': 'Log playtime',
      'detail.votes': '{n} ratings', 'detail.votes_n': '{n} ratings', 'detail.add_list': 'Add to list', 'detail.rate': 'Rate',
      'detail.open_vndb': 'Open on VNDB',
      'tab.about': 'About', 'tab.chars': 'Characters', 'tab.staff': 'Staff', 'tab.release': 'Releases',
      'tab.shots': 'Screenshots', 'tab.rels': 'Relations',
      'info.orig_title': 'Original title', 'info.released': 'Released', 'info.developer': 'Developer',
      'info.platform': 'Platforms', 'info.languages': 'Languages', 'info.length': 'Length', 'info.rating': 'Rating',
      'info.people': '{n} votes', 'info.staff': 'Main staff', 'info.aliases': 'Aliases',
      'tagblock.cont': 'Content tags', 'tagblock.ero': 'Sexual tags', 'tagblock.tech': 'Technical tags',
      'tagblock.links': 'External links',
      'chars.loading': 'Loading characters', 'chars.empty': 'No character data', 'chars.limit': 'Showing the first 60 characters',
      'staff.empty': 'No staff data', 'staff.more': '{n} more',
      'shots.empty': 'No screenshots', 'rels.empty': 'No related titles',
      'rel.loading': 'Loading releases', 'rel.empty': 'No release information',
      'rel.mtl': ' (MTL)', 'rel.official': 'Official', 'rel.unofficial': 'Unofficial', 'rel.patch': 'Patch',
      'rel.free': 'Freeware', 'rel.uncensored': 'Uncensored', 'rel.voiced': 'Voiced', 'rel.allages': 'All ages',
      'rel.langs': 'Languages: {v}', 'rel.media': 'Media: {v}', 'rel.engine': 'Engine: {v}',
      'rel.dev': 'Developed by: {v}', 'rel.pub': 'Published by: {v}',
      'list.marked': 'Marked as “{name}”', 'list.removed': 'Removed from list', 'list.scored': 'Rated {n} / 10',
      'list.saved': 'Save', 'list.saving': 'Saving…', 'list.processing': 'Working…', 'list.remove': 'Remove from list',
      'list.remove_failed': 'Failed: {msg}', 'list.save_failed': 'Save failed: {msg}', 'list.expired': 'Session expired, please reconnect',
      'needlogin.title': 'Connect a VNDB account first',
      'needlogin.desc': 'Once connected, list status and ratings sync to your own account.',
      'needlogin.only': 'Connect a VNDB account first', 'needlogin.go': 'Sign in',
      'lib.in_list': 'In list', 'sheet.status': 'List status', 'sheet.add_list': 'Add to list', 'sheet.label_status': 'Status', 'sheet.remove': 'Remove from list',
      'sheet.length_title': 'Log my playtime', 'sheet.hours': 'Hours', 'sheet.minutes': 'Minutes',
      'sheet.hours_short': '{n}h',
      'sheet.length_hint': 'Stored on this device only — the VNDB API has no playtime write endpoint.',
      'sheet.rate_title': 'Rate this title', 'sheet.rate_current': ' · current {n}',
      'length.cleared': 'Playtime cleared', 'length.saved': 'Logged {v}', 'length.save_failed': 'Submit failed: {msg}',
      'lvl.1': 'Very short', 'lvl.2': 'Short', 'lvl.3': 'Medium', 'lvl.4': 'Long', 'lvl.5': 'Very long',
      'dev.0': 'Finished', 'dev.1': 'In development', 'dev.2': 'Cancelled',
      'sex.f': 'Female', 'sex.m': 'Male', 'sex.b': 'Both', 'sex.n': 'Unknown',
      'role.main': 'Protagonist', 'role.primary': 'Main', 'role.side': 'Side', 'role.appears': 'Cameo',
      'char.not_found': 'Character not found', 'char.other_group': 'Other',
      'char.birthday': 'Birthday', 'char.age': 'Age', 'char.height': 'Height', 'char.weight': 'Weight',
      'char.size': 'Measurements', 'char.measure': 'Measurements', 'char.cup': 'Cup', 'char.blood': 'Blood type', 'char.spoiler': 'spoiler',
      'char.month_suffix': '', 'char.day_suffix': '',
      'char.vns': 'Appears in · {n}', 'char.n_vns': '{n} titles', 'char.n_traits': '{n} traits',
      'char.traits': 'Traits · {n}', 'char.traits_hidden': '{n} more groups hidden', 'char.aliases': 'Aliases',
      'tag.not_found': 'Tag not found', 'tag.sort_by_rating': 'Sorted by rating',
      'tag.n_vns': '{n} titles', 'tag.aliases': 'Aliases: ',
      'cat.cont': 'Content', 'cat.ero': 'Sexual', 'cat.tech': 'Technical', 'cat.tag': 'Tag',
      'me.title': 'Me', 'me.sub': 'Appearance, content and account',
      'set.language': 'Interface language', 'set.language_desc': 'The whole interface updates immediately',
      'set.lang.system': 'System', 'set.lang.zh': '简体中文', 'set.lang.en': 'English',
      'set.lang_sheet_title': 'Interface language', 'set.lang_sheet_sub': 'Affects UI text only, not VN titles',
      'set.lang_set': 'Interface language: {name}',
      'set.appearance': 'Appearance', 'set.theme': 'Theme', 'set.theme_desc': 'VNDB dark navy by default',
      'set.theme.dark': 'Navy', 'set.theme.light': 'Light', 'set.theme.system': 'System',
      'set.title_lang': 'Title language', 'set.title_lang_desc': 'Show “{name}” first in detail and lists',
      'set.content': 'Content', 'set.blur': 'Blur adult content', 'set.blur_desc': 'Covers with explicit content start blurred, tap to reveal',
      'set.quality': 'Image quality', 'set.quality_desc': 'Data saver prefers thumbnails',
      'set.quality.high': 'HD', 'set.quality.low': 'Saver',
      'set.account': 'Account', 'set.not_logged_in': 'Not signed in', 'set.connected': 'VNDB account connected',
      'set.login_desc': 'Sign in to sync your list and ratings', 'set.logout': 'Sign out', 'set.login': 'Sign in',
      'set.data': 'Data', 'set.cache': 'Offline cache',
      'set.cache_none': 'No cache yet — browsing fills it automatically', 'set.cache_fmt': '{n} entries · {kb} KB',
      'set.clear_local': 'Clear local data', 'set.clear_local_desc': 'History, searches and settings',
      'set.cache_cleared': 'Offline cache cleared', 'set.data_cleared': 'Local data cleared',
      'set.about': 'About', 'set.about_desc': 'Data from the VNDB Kana API · prototype for UI and interaction only',
      'set.val_theme': '',
      'set.vndb_site': 'VNDB website', 'set.vndb_site_desc': 'Unofficial app; data copyright VNDB and its contributors',
      'title_lang_sheet_sub': 'Language used for the main title and chapter list', 'title_lang_set': 'Title language: {name}',
    },
  };

  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  try { window.__I18N_MISS = new Set(); } catch (e) {}
  function sysLocale() {
    const l = (navigator.language || 'zh').toLowerCase();
    return l.indexOf('zh') === 0 ? 'zh' : 'en';
  }
  function curLang() {
    const want = state.settings.locale || 'system';
    return want === 'system' ? sysLocale() : (want === 'en' ? 'en' : 'zh');
  }
  function t(key, vars) {
    const lang = curLang();
    const table = DICT[lang] || DICT.zh;
    if (!table[key] && window.__I18N_MISS) window.__I18N_MISS.add(lang + ':' + key);
    let s = table[key];
    if (s == null) s = (DICT.zh[key] != null ? DICT.zh[key] : key);
    if (vars) {
      Object.keys(vars).forEach(k => { s = s.split('{' + k + '}').join(String(vars[k])); });
    }
    return s;
  }
  function monName(m) {
    if (curLang() === 'en') return MONTHS_EN[((m % 12) + 12) % 12];
    return (m + 1) + ' 月';
  }
  /* 数据表按当前语言取文案：tr(LIST_STATUS, 2) -> '已完成' / 'Finished' */
  function tr(map, key) {
    if (map == null || key == null) return '';
    const k = key + '.' + map[key];
    const s = t(k);
    return s === k ? map[key] : s;
  }
  function labelText(item) { return item == null ? '' : (typeof item === 'string' ? t(item) : t(item[0])); }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ }
  }

  const state = {
    token: (() => { try { return localStorage.getItem('vn.token') || ''; } catch (e) { return ''; } })(),
    user: null,
    settings: Object.assign({}, DEFAULT_SETTINGS, loadJSON('vn.settings', {})),
    recent: loadJSON('vn.recent', []),
    lastSearches: loadJSON('vn.searches', []),
  };

  const cache = new Map();

  /* ---------------- 本地缓存（离线 / 秒开） ---------------- */
  const CACHE_PREFIX = 'vnc:';
  const CACHE_INDEX = 'vnc:__index';
  const TTL = { list: 2 * 3600e3, detail: 24 * 3600e3, long: 7 * 24 * 3600e3, ulist: 60e3 };

  function hashCode(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  function cacheId(path, body, token) {
    return hashCode(path + '|' + JSON.stringify(body || null) + '|' + (token ? token.slice(-10) : ''));
  }
  function cacheRead(id) {
    try {
      const raw = localStorage.getItem(CACHE_PREFIX + id);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function cacheWrite(id, path, data, ttl) {
    try {
      localStorage.setItem(CACHE_PREFIX + id, JSON.stringify({ t: Date.now(), ttl, p: path, d: data }));
      const idx = loadJSON(CACHE_INDEX, []);
      const next = idx.filter(x => x.id !== id);
      next.push({ id, t: Date.now() });
      localStorage.setItem(CACHE_INDEX, JSON.stringify(next));
      trimCache(next);
    } catch (e) {
      /* 配额满：清掉一半再试一次 */
      try {
        const idx = loadJSON(CACHE_INDEX, []);
        idx.slice(0, Math.ceil(idx.length / 2)).forEach(x => localStorage.removeItem(CACHE_PREFIX + x.id));
        localStorage.setItem(CACHE_INDEX, JSON.stringify(idx.slice(Math.ceil(idx.length / 2))));
        localStorage.setItem(CACHE_PREFIX + id, JSON.stringify({ t: Date.now(), ttl, p: path, d: data }));
      } catch (e2) { /* 放弃缓存 */ }
    }
  }
  function trimCache(idx) {
    if (idx.length <= 90) return;
    idx.sort((a, b) => a.t - b.t);
    const drop = idx.slice(0, idx.length - 70);
    drop.forEach(x => { try { localStorage.removeItem(CACHE_PREFIX + x.id); } catch (e) {} });
    try { localStorage.setItem(CACHE_INDEX, JSON.stringify(idx.slice(idx.length - 70))); } catch (e) {}
  }
  function cacheStats() {
    let bytes = 0, count = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(CACHE_PREFIX) && k !== CACHE_INDEX) {
          count++;
          bytes += (localStorage.getItem(k) || '').length;
        }
      }
    } catch (e) {}
    return { count, bytes };
  }
  function clearApiCache() {
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(CACHE_PREFIX)) keys.push(k);
      }
      keys.forEach(k => localStorage.removeItem(k));
    } catch (e) {}
  }
  function invalidatePath(prefixPath) {
    try {
      const idx = loadJSON(CACHE_INDEX, []);
      const keep = [];
      idx.forEach(x => {
        const entry = cacheRead(x.id);
        if (entry && entry.p && entry.p.indexOf(prefixPath) === 0) {
          localStorage.removeItem(CACHE_PREFIX + x.id);
        } else {
          keep.push(x);
        }
      });
      localStorage.setItem(CACHE_INDEX, JSON.stringify(keep));
    } catch (e) {}
  }

  const inflight = new Map();
  function backgroundRefresh(id, path, body, opts, ttl) {
    if (inflight.has(id)) return;
    inflight.set(id, true);
    api(path, body, opts)
      .then((data) => cacheWrite(id, path, data, ttl))
      .catch(() => {})
      .finally(() => inflight.delete(id));
  }

  /* 带缓存请求：
     - 有缓存且未过期 → 直接用
     - 有缓存但已过期 → 先返回旧数据，后台静默更新（下次打开就是新的）
     - 无缓存 → 正常请求
  */
  async function apiCached(path, body, opts) {
    opts = opts || {};
    const ttl = opts.ttl || TTL.list;
    const id = cacheId(path, body, opts.token);
    const hit = cacheRead(id);
    const fresh = hit && hit.ttl && (Date.now() - hit.t < hit.ttl);
    if (hit && !opts.force) {
      if (!fresh) backgroundRefresh(id, path, body, opts, ttl);
      return hit.d;
    }
    try {
      const data = await api(path, body, opts);
      cacheWrite(id, path, data, ttl);
      return data;
    } catch (err) {
      if (hit) return hit.d;
      throw err;
    }
  }

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function monthsAgo(n) {
    const d = new Date();
    d.setMonth(d.getMonth() - n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01';
  }
  function ratingOf(v) {
    const r = v && (v.rating != null ? v.rating : v.average);
    return r == null ? null : (r / 10).toFixed(1);
  }
  function votesFmt(n) {
    if (n == null) return '';
    if (n >= 10000) return (n / 1000).toFixed(1) + 'k';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
    return String(n);
  }
  function yearOf(s) {
    if (!s) return '';
    const m = String(s).match(/^(\d{4})/);
    return m ? m[1] : t('common.tba');
  }
  /* 发售日：中文「2026 年 3 月 5 日」/ 英文「5 Mar 2026」 */
  function dateCn(s) {
    if (!s) return t('common.unknown');
    if (s === 'TBA') return t('common.tba');
    const m = String(s).match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/);
    if (!m) return s;
    const y = Number(m[1]), mo = m[2] ? Number(m[2]) : 0, d = m[3] ? Number(m[3]) : 0;
    if (curLang() === 'en') {
      if (d && mo) return t('md.month', { mon: monName(mo - 1), m: mo, d: d }) + ' ' + y;
      if (mo) return t('ym.year_m', { y: y, mon: monName(mo - 1), m: mo });
      return String(y);
    }
    let out = t('ym.year', { y: y });
    if (mo) out = out + ' ' + mo + ' 月';
    if (d) out = out + ' ' + d + ' 日';
    return out;
  }
  /* 游玩日期：登录时写回 VNDB rlist，同时在本机留一份副本供离线显示 */
  function datesKey(id) { return 'vndates:' + id; }
  function getLocalDates(id) {
    try {
      const raw = localStorage.getItem(datesKey(id));
      const o = raw ? JSON.parse(raw) : null;
      return { started: (o && o.started) || null, finished: (o && o.finished) || null };
    } catch (e) { return { started: null, finished: null }; }
  }
  function setLocalDates(id, started, finished) {
    try {
      if (started || finished) localStorage.setItem(datesKey(id), JSON.stringify({ started: started || null, finished: finished || null }));
      else localStorage.removeItem(datesKey(id));
    } catch (e) { /* 忽略 */ }
  }
  /* VNDB 的日期是 YYYY-MM-DD 字符串，也可能只有 YYYY-MM */
  function vndbDateText(s) {
    if (!s) return '';
    const parts = String(s).split('-');
    if (curLang() === 'en') return parts.join('.');
    if (parts.length >= 3) return parts[0] + ' 年 ' + Number(parts[1]) + ' 月 ' + Number(parts[2]) + ' 日';
    if (parts.length === 2) return parts[0] + ' 年 ' + Number(parts[1]) + ' 月';
    return parts[0] + ' 年';
  }
  function todayIso() {
    const d = new Date();
    const p = (n) => (n < 10 ? '0' + n : String(n));
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  /* 我的时长：VNDB 没有写入接口，只存本机 */
  function myLengthKey(id) { return 'vnlen:' + id; }
  function getMyLength(id) {
    try {
      const v = localStorage.getItem(myLengthKey(id));
      return v ? Math.max(0, Number(v) || 0) : 0;
    } catch (e) { return 0; }
  }
  function setMyLength(id, minutes) {
    try {
      if (minutes > 0) localStorage.setItem(myLengthKey(id), String(Math.round(minutes)));
      else localStorage.removeItem(myLengthKey(id));
    } catch (e) { /* 忽略 */ }
  }
  function myLengthText(minutes) {
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    if (h && m) return t('len.hm', { h, m });
    if (h) return t('len.h', { h });
    return t('len.m', { m });
  }

  function lengthShort(v) {
    if (v.length_minutes) {
      const h = Math.round(v.length_minutes / 60);
      return h >= 1 ? t('len.h', { h }) : t('len.m', { m: v.length_minutes });
    }
    return lengthLabel(v.length);
  }
  function lengthText(v) {
    if (v.length_minutes) {
      const h = Math.floor(v.length_minutes / 60);
      const m = v.length_minutes % 60;
      return (h ? t('len.h', { h }) + ' ' : '') + (m ? t('len.m', { m }) : '');
    }
    if (v.length) return lengthLabel(v.length) || t('common.unknown');
    return t('common.unknown');
  }
  function platformText(list) {
    if (!list || !list.length) return t('common.unknown');
    return list.map(p => platformName(p)).join(' / ');
  }
  function langText(list) {
    if (!list || !list.length) return t('common.unknown');
    return list.map(l => langName(l)).join(' · ');
  }

  /* 把 VNDB 描述里的 BBCode 简化成安全 HTML */
  function formatDesc(text) {
    if (!text) return '';
    let out = esc(text);
    out = out.replace(/\[url=([^\]]+)\]([\s\S]*?)\[\/url\]/gi, (m, url, label) => {
      const safe = url.replace(/"/g, '%22');
      return '<a href="' + safe + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
    });
    out = out.replace(/\[spoiler\]([\s\S]*?)\[\/spoiler\]/gi, '<span class="spoiler" data-spoiler>$1</span>');
    out = out.replace(/\[\/?(b|i|u|s|code|quote|center|raw|spoiler|url[^\]]*)\]/gi, '');
    return out;
  }

  /* ---------------- API ---------------- */
  class ApiError extends Error {
    constructor(status, message) { super(message); this.status = status; }
  }
  /* VNDB 的 CORS 只允许 POST/GET，PATCH/DELETE 需要本地服务器代理转发。
     同源下若存在 /kana 代理就用它，否则直连 API（写操作会被浏览器拦下）。 */
  let apiRoot = API;
  let apiRootReady = false;
  async function resolveApiRoot() {
    apiRootReady = true;
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    try {
      const ping = await fetch(location.origin + '/kana/schema', { method: 'GET', cache: 'no-store' });
      if (ping.ok) apiRoot = location.origin + '/kana';
    } catch (e) { /* 没有代理就直连 */ }
  }

  /* 原生 HTTP 桥（只有 APK 壳里有）：不经过浏览器，天然没有 CORS 限制，PATCH/DELETE 可用 */
  const nativePending = new Map();
  let nativeSeq = 0;
  window.__nativeHttp = function (id, res) {
    const cb = nativePending.get(id);
    if (!cb) return;
    nativePending.delete(id);
    cb(res || {});
  };

  function nativeRequest(url, opts) {
    return new Promise((resolve, reject) => {
      const id = 'r' + (++nativeSeq);
      nativePending.set(id, (res) => {
        if (res.error) reject(new ApiError(0, '网络请求失败：' + res.error));
        else resolve({ status: res.status, text: res.body || '' });
      });
      try {
        window.AndroidApp.request(id, opts.method || 'GET', url,
          JSON.stringify(opts.headers || {}), opts.body || null);
      } catch (e) {
        nativePending.delete(id);
        reject(new ApiError(0, '原生请求失败：' + e.message));
      }
    });
  }

  async function httpRaw(url, opts) {
    if (window.AndroidApp && window.AndroidApp.request) {
      return nativeRequest(url, opts);
    }
    let res;
    try {
      res = await fetch(url, {
        method: opts.method || 'GET',
        headers: opts.headers,
        body: opts.body,
        signal: opts.signal,
      });
    } catch (e) {
      throw new ApiError(0, '网络请求失败，请检查网络或代理');
    }
    const text = res.status === 204 ? '' : await res.text();
    return { status: res.status, text };
  }

  async function api(path, body, opts) {
    opts = opts || {};
    if (!apiRootReady) await resolveApiRoot();
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (opts.token) headers['Authorization'] = 'Token ' + opts.token;

    const raw = await httpRaw(apiRoot + path, {
      method: opts.method || (body ? 'POST' : 'GET'),
      headers,
      body: body ? JSON.stringify(body) : null,
      signal: opts.signal,
    });

    if (raw.status === 204) return null;
    if (raw.status < 200 || raw.status >= 300) {
      let msg = raw.text;
      try { const j = JSON.parse(raw.text); msg = j.message || j.error || raw.text; } catch (e) { /* plain */ }
      throw new ApiError(raw.status, String(msg).slice(0, 200));
    }
    return raw.text ? JSON.parse(raw.text) : null;
  }
  function vnList(body, ttl) { return apiCached('/vn', body, { ttl: ttl || TTL.list }); }

  /* ---------------- 打开外部链接（WebView 里走原生） ---------------- */
  function openExternal(url) {
    try {
      if (window.AndroidApp && window.AndroidApp.openExternal) {
        window.AndroidApp.openExternal(url);
        return;
      }
    } catch (e) { /* 忽略 */ }
    window.open(url, '_blank', 'noopener');
  }

  /* ---------------- preference helpers ---------------- */
  function isNsfw(img) {
    return state.settings.blurAdult && img && img.sexual != null && img.sexual >= 1.5;
  }
  /* 横版封面判断：优先用 API 给的 dims，没有则等图片加载后按真实尺寸补判 */
  function isLand(img) {
    const d = img && img.dims;
    return !!(d && d[0] && d[1] && d[0] > d[1] * 1.06);
  }
  function coverHtml(v, opts) {
    opts = opts || {};
    const img = v.image || {};
    const src = img.url || '';
    const land = isLand(img);
    const nsfw = isNsfw(img) ? ' nsfw' : '';
    const classes = 'cover' + (land ? ' land' : '') + nsfw + (opts.cls ? ' ' + opts.cls : '');
    const badge = opts.noBadge ? '' : ratingBadge(v);
    return '<div class="' + classes + '" data-cover>' +
      '<div class="ph sk"></div>' +
      (src ? (land ? '<img class="bgfill" loading="eager" decoding="async" src="' + esc(src) + '" alt="" aria-hidden="true">' : '') +
        '<img class="fade" loading="eager" decoding="async" src="' + esc(src) + '" alt="">' : '') +
      badge +
      '</div>';
  }
  function ratingBadge(v) {
    const r = ratingOf(v);
    if (!r) return '';
    const top = Number(r) >= 8.5 ? ' top' : '';
    return '<span class="badge' + top + '">' + icon('star') + r + '</span>';
  }

  /* ---------------- skeleton / error ---------------- */
  function skeletonGrid(n) {
    let out = '<div class="grid">';
    for (let i = 0; i < n; i++) {
      out += '<div class="card"><div class="sk" style="aspect-ratio:3/4;border-radius:20px"></div>' +
        '<div class="sk" style="height:11px;margin:9px 2px 0;width:86%"></div>' +
        '<div class="sk" style="height:11px;margin:5px 2px 0;width:54%"></div></div>';
    }
    return out + '</div>';
  }
  function errorCard(err, retryLabel) {
    return '<div class="err-card"><h3>' + esc(t('common.failed')) + '</h3><p>' + esc(err && err.message ? err.message : err) +
      '</p><button class="btn" data-act="retry">' + icon('refresh') + esc(retryLabel || t('common.retry')) + '</button></div>';
  }

  /* ---------------- toast / sheet / lightbox ---------------- */
  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2400);
  }

  let activeSheet = null;
  function closeSheet() {
    if (!activeSheet) return;
    const s = activeSheet;
    activeSheet = null;
    screen.style.overflow = '';
    s.scrim.classList.remove('on');
    s.sheet.classList.remove('on');
    setTimeout(() => { s.wrap.remove(); }, 320);
  }
  function openSheet(html, onMount) {
    closeSheet();
    const wrap = document.createElement('div');
    wrap.innerHTML = '<div class="scrim"></div><div class="sheet"><div class="grabber"></div>' + html + '</div>';
    overlayRoot.appendChild(wrap);
    const scrim = wrap.firstElementChild;
    const sheet = wrap.lastElementChild;
    scrim.addEventListener('click', closeSheet);
    screen.style.overflow = 'hidden';
    requestAnimationFrame(() => { scrim.classList.add('on'); sheet.classList.add('on'); });
    activeSheet = { wrap, scrim, sheet };
    if (onMount) onMount(sheet);
    return sheet;
  }

  function openLightbox(urls, start) {
    let idx = start || 0;
    const wrap = document.createElement('div');
    wrap.innerHTML = '<div class="lightbox">' +
      '<div class="lb-bar"><button class="icon-btn" data-lb="close">' + icon('x') + '</button></div>' +
      '<img alt=""><div class="lb-count"></div></div>';
    overlayRoot.appendChild(wrap);
    const lb = wrap.firstElementChild;
    const img = $('img', lb);
    const counter = $('.lb-count', lb);
    function paint() {
      img.src = urls[idx];
      counter.textContent = (idx + 1) + ' / ' + urls.length;
    }
    paint();
    requestAnimationFrame(() => lb.classList.add('on'));
    lb.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-lb]');
      if (btn || ev.target === lb) {
        lb.classList.remove('on');
        setTimeout(() => wrap.remove(), 240);
        return;
      }
      const rect = lb.getBoundingClientRect();
      if (ev.clientX < rect.width * 0.32 && idx > 0) { idx--; paint(); }
      else if (ev.clientX > rect.width * 0.68 && idx < urls.length - 1) { idx++; paint(); }
    });
  }

  /* ---------------- images ---------------- */
  document.addEventListener('load', (e) => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && t.classList.contains('fade')) {
      t.classList.add('in');
      const ph = t.parentElement && t.parentElement.querySelector('.ph');
      if (ph) ph.style.display = 'none';

      /* API 没给 dims 时，用真实尺寸兜底判断横版 */
      const cover = t.closest('[data-cover]');
      if (cover && t.naturalWidth && t.naturalHeight && t.naturalWidth > t.naturalHeight * 1.06) {
        if (!cover.classList.contains('land')) {
          cover.classList.add('land');
          if (!cover.querySelector('.bgfill')) {
            const bg = document.createElement('img');
            bg.className = 'bgfill';
            bg.src = t.currentSrc || t.src;
            bg.alt = '';
            bg.setAttribute('aria-hidden', 'true');
            cover.insertBefore(bg, cover.firstChild);
          }
        }
        if (cover.classList.contains('poster')) {
          cover.style.width = '100%';
          cover.style.aspectRatio = t.naturalWidth + ' / ' + t.naturalHeight;
        }
      }
    }
  }, true);

  /* 缓存命中的图片不会再有 load 事件（complete 早就为 true），
     必须主动补一次，否则 opacity:0 会让封面一直空白 */
  function syncLoadedImages(root) {
    const scope = root || document;
    const imgs = scope.querySelectorAll('img.fade:not(.in)');
    for (let i = 0; i < imgs.length; i++) {
      const t = imgs[i];
      if (t.complete && t.naturalWidth) t.classList.add('in');
    }
    const bgs = scope.querySelectorAll('[data-cover] .ph');
    for (let i = 0; i < bgs.length; i++) {
      const cover = bgs[i].parentElement;
      const img = cover && cover.querySelector('img.fade');
      if (img && img.classList.contains('in')) bgs[i].style.display = 'none';
    }
  }
  window.__syncImages = syncLoadedImages;

  /* 新插入的 DOM 里如果有已缓存的图片，同样补一次；
     用微任务批量处理，避免每张图各跑一遍 */
  let syncQueued = false;
  function queueSync() {
    if (syncQueued) return;
    syncQueued = true;
    queueMicrotask(() => { syncQueued = false; syncLoadedImages(); });
  }
  const imgObserver = new MutationObserver(queueSync);
  imgObserver.observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && t.parentElement) {
      const ph = t.parentElement.querySelector('.ph');
      if (ph) ph.style.display = 'none';
      t.style.display = 'none';
    }
  }, true);

  /* ---------------- cards ---------------- */
  function cardHtml(v, extra) {
    extra = extra || {};
    const sub = extra.sub != null ? extra.sub : (yearOf(v.released) || '');
    return '<article class="card" data-vn="' + esc(v.id) + '">' +
      coverHtml(v, extra) +
      '<h3 class="card-title">' + esc(titleOf(v)) + '</h3>' +
      (sub ? '<div class="card-sub">' + esc(sub) + '</div>' : '') +
      (extra.overlay || '') +
      '</article>';
  }

  /* ---------------- home ---------------- */
  const homeState = { chip: HomeChipDefault(), items: [], page: 1, more: true, loading: false, runId: 0 };
  function HomeChipDefault() { return HOME_CHIPS[0]; }

  function chipHtml(chips, activeId) {
    return chips.map(c =>
      '<button class="chip' + (c.id === activeId ? ' is-on' : '') + '" data-chip="' + c.id + '">' + esc(t(c.label)) + '</button>'
    ).join('');
  }

  /* 发现页：居中的大搜索 + 横向筛选条 + 精选大卡 + 三列网格 */
  function homeHeaderHtml() {
    return '<div class="home-head">' +
      '<div class="home-title-row"><h1 class="home-title">' + esc(t('home.title')) + '</h1>' +
      '<button class="home-icon-btn" data-act="go-search" aria-label="' + esc(t('home.search')) + '">' + icon('search') + '</button></div>' +
      '<button class="home-search" data-act="go-search">' + icon('search') +
      '<span>' + esc(t('home.search_ph')) + '</span></button></div>' +
      '<div class="chips" id="homeChips">' + chipHtml(HOME_CHIPS, homeState.chip.id) + '</div>';
  }

  async function renderHome() {
    const runId = ++navSeq;
    if (homeState.items.length) { paintHome(); return; }
    screen.innerHTML = homeHeaderHtml() + skeletonGrid(9);
    try {
      const chip = homeState.chip;
      const filters = chip.filters.length === 0 ? [] :
        chip.filters.length === 1 ? chip.filters[0] : ['and'].concat(chip.filters);
      const data = await vnList({ filters, sort: chip.sort, reverse: true, results: 24, page: 1, fields: CARD_FIELDS });
      if (runId !== navSeq) return;
      homeState.items = data.results || [];
      homeState.page = 1;
      homeState.more = !!data.more;
      paintHome();
    } catch (err) {
      if (runId !== navSeq) return;
      screen.innerHTML = errorCard(err);
    }
  }

  function paintHome() {
    const items = homeState.items;
    const hero = items[0];
    const rest = items.slice(1);
    screen.innerHTML =
      homeHeaderHtml() +
      '<div id="quoteSlot"></div>' +
      (hero ? heroCardHtml(hero) : '') +
      '<div class="section-head"><div class="section-title"><span class="dot"></span>' +
        esc(t(homeState.chip.label)) + ' ' + esc(t('home.chip_rec')) + '</div>' +
        '<div class="section-more">' + (items.length ? items.length + t('home.more') : '') + '</div></div>' +
      '<div class="grid" id="homeGrid">' + rest.map(v => cardHtml(v, { sub: yearOf(v.released) })).join('') + '</div>' +
      '<div class="loader" id="homeLoader" hidden><span class="spin"></span>' + esc(t('common.loading')) + '</div>' +
      '<div id="sentinel" style="height:1px"></div>';

    $('#homeChips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-chip]');
      if (!btn) return;
      const chip = HOME_CHIPS.find(c => c.id === btn.dataset.chip);
      if (!chip || chip.id === homeState.chip.id) return;
      homeState.chip = chip;
      homeState.items = [];
      homeState.more = true;
      screen.scrollTop = 0;
      renderHome();
    });

    if (homeState.more) observeSentinel(() => loadHomeMore());
    loadDailyQuote();
    syncLoadedImages(screen);
    setTimeout(() => syncLoadedImages(screen), 220);
  }

  /* 精选大卡：宽幅封面 + 标题 + 评分/年份/平台 */
  function heroCardHtml(v) {
    const rating = v.rating ? (v.rating / 10).toFixed(1) : '';
    const n = v.votecount || 0;
    const meta = [];
    if (v.released) meta.push(String(v.released).slice(0, 4));
    if (v.platforms && v.platforms.length) meta.push(platformText(v.platforms.slice(0, 2)));
    return '<article class="hero-card" data-vn="' + esc(v.id) + '">' +
      coverHtml(v, { cls: 'hero-cover', noBadge: true }) +
      '<div class="hero-info">' +
        (rating ? '<span class="hero-score">★ ' + rating + '</span>' : '') +
        '<h2 class="hero-title">' + esc(titleOf(v)) + '</h2>' +
        '<div class="hero-meta">' + meta.map(esc).join(' · ') + (n ? ' · ' + esc(t('detail.votes_n', { n })) : '') + '</div>' +
      '</div></article>';
  }

  /* ---------------- 每日台词 ---------------- */
  function quoteHtml(q) {
    const vn = q.vn || {};
    const ch = q.character;
    const face = ch && ch.image && ch.image.url
      ? '<img src="' + esc(ch.image.url) + '" alt="">'
      : '<span style="width:21px;height:21px;border-radius:50%;background:var(--chip);display:inline-block"></span>';
    const who = (ch ? esc(ch.name) + ' · ' : '') + esc(vn.title || 'VNDB');
    return '<div class="quote-card"' + (vn.id ? ' data-vn="' + esc(vn.id) + '"' : '') + '>' +
      '<p class="q-text">' + esc(q.quote || '') + '</p>' +
      '<div class="q-foot">' + face + '<span class="q-vn">' + who + '</span>' +
      '<span class="q-tag">' + esc(t('home.quote')) + '</span></div></div>';
  }

  async function loadDailyQuote() {
    const slot = $('#quoteSlot');
    if (!slot) return;
    const day = new Date().toISOString().slice(0, 10);
    const key = 'vn.quote.' + day;
    let q = null;
    try { q = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
    if (q) { slot.innerHTML = quoteHtml(q); return; }
    try {
      const data = await api('/quote', {
        filters: ['random', '=', 1],
        results: 1,
        fields: 'id,quote,score,vn{id,title},character{id,name,image{url}}',
      });
      q = (data.results || [])[0];
      if (!q) return;
      try { localStorage.setItem(key, JSON.stringify(q)); } catch (e) {}
      if ($('#quoteSlot')) slot.innerHTML = quoteHtml(q);
    } catch (e) { /* 静默 */ }
  }

  async function loadHomeMore() {
    if (homeState.loading || !homeState.more) return;
    homeState.loading = true;
    const loader = $('#homeLoader');
    if (loader) loader.hidden = false;
    try {
      const chip = homeState.chip;
      const filters = chip.filters.length === 0 ? [] :
        chip.filters.length === 1 ? chip.filters[0] : ['and'].concat(chip.filters);
      const page = homeState.page + 1;
      const data = await vnList({ filters, sort: chip.sort, reverse: true, results: 24, page, fields: CARD_FIELDS });
      homeState.page = page;
      homeState.more = !!data.more;
      const grid = $('#homeGrid');
      if (grid && data.results.length) {
        grid.insertAdjacentHTML('beforeend', data.results.map(v => cardHtml(v)).join(''));
      }
      if (!homeState.more && loader) loader.remove();
    } catch (e) {
      toast(t('common.more_failed'));
    } finally {
      homeState.loading = false;
      const l = $('#homeLoader');
      if (l && homeState.more) l.hidden = true;
    }
  }

  /* ---------------- calendar ---------------- */
  const calState = {
    y: new Date().getFullYear(),
    m: new Date().getMonth(),
    w: -1,            /* 当前周序号，-1 = 自动定位到最后一页（最新一周） */
    weekCache: new Map(),   /* key = "YYYY-MM-DD~YYYY-MM-DD" */
  };

  async function renderCalendar() {
    const runId = ++navSeq;
    const y = calState.y, m = calState.m;
    screen.innerHTML =
      '<div class="page-head" style="padding-bottom:6px"><div><h1 class="page-title">' + esc(t('cal.title')) + '</h1>' +
      '<div class="page-sub">' + esc(t('cal.sub')) + '</div></div></div>' +
      '<div class="month-bar"><button class="icon-btn" data-act="cal-prev">' + icon('chevL') + '</button>' +
      '<div class="month-label">' + esc(monthTitle(y, m)) + '</div>' +
      '<button class="icon-btn" data-act="cal-next">' + icon('chevR') + '</button></div>' +
      '<div class="cal-nav" id="calNav">' +
      '<button class="icon-btn" data-act="cal-week-prev">' + icon('chevL') + '</button>' +
      '<div class="cal-week-label" id="calWeekLabel">' + esc(t('cal.this_week')) + '</div>' +
      '<button class="icon-btn" data-act="cal-week-next">' + icon('chevR') + '</button></div>' +
      '<div id="calBody">' + skeletonGrid(9) + '</div>';

    $('.month-bar').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      if (btn.dataset.act === 'cal-prev') {
        calState.m--; if (calState.m < 0) { calState.m = 11; calState.y--; }
      } else {
        calState.m++; if (calState.m > 11) { calState.m = 0; calState.y++; }
      }
      calState.w = -1;  /* 换月后回到最新一周 */
      screen.scrollTop = 0;
      renderCalendar();   /* 重建整页，月份标题与周导航一起刷新 */
    });

    /* 周翻页：在当月内按周切换，每次只拉这一周的数据 */
    $('#calNav').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const weeks = calWeeks(y, m);
      if (!weeks.length) return;
      const cur = (calState.w < 0 || calState.w >= weeks.length) ? weeks.length - 1 : calState.w;
      const next = btn.dataset.act === 'cal-week-prev' ? cur - 1 : cur + 1;
      if (next < 0 || next >= weeks.length) return;
      calState.w = next;
      screen.scrollTop = 0;
      renderWeekCalendar();
    });

    await renderWeekCalendar();
  }

  /* 按周加载：VNDB 的 released 是字符串，
     "2026" 这类只到年份的条目会排在 "2026-12-01" 之后，
     一次查整月时首页很容易被它们占满、取不到月底的日期。
     改成每次只查一周，范围小就不会被挤掉。 */
  async function renderWeekCalendar() {
    const runId = ++navSeq;
    const body = $('#calBody');
    if (!body) return;
    const y = calState.y, m = calState.m;
    const weeks = calWeeks(y, m);
    const idx = (calState.w < 0 || calState.w >= weeks.length) ? weeks.length - 1 : calState.w;
    calState.w = idx;
    const seg = weeks[idx];
    const pad = (n) => String(n).padStart(2, '0');
    const mm = pad(m + 1);
    const lo = y + '-' + mm + '-' + pad(seg.a);
    const hi = y + '-' + mm + '-' + pad(seg.b);
    const key = lo + '~' + hi;

    const label = $('#calWeekLabel');
    if (label) label.textContent = weekLabelWithMonth(seg, m);
    const prevBtn = $('[data-act="cal-week-prev"]');
    const nextBtn = $('[data-act="cal-week-next"]');
    if (prevBtn) prevBtn.disabled = idx === 0;
    if (nextBtn) nextBtn.disabled = idx === weeks.length - 1;

    if (calState.weekCache.has(key)) {
      paintWeek(calState.weekCache.get(key), y, m, seg);
      return;
    }

    body.innerHTML = skeletonGrid(6);
    try {
      const data = await vnList({
        filters: ['and', ['released', '>=', lo], ['released', '<=', hi]],
        sort: 'released', reverse: false, results: 100,
        fields: CARD_FIELDS,
      });
      if (runId !== navSeq) return;
      const items = (data.results || []).filter(v => /^\d{4}-\d{2}-\d{2}$/.test(String(v.released || '')));
      calState.weekCache.set(key, items);
      paintWeek(items, y, m, seg);
    } catch (err) {
      if (runId !== navSeq) return;
      body.innerHTML = errorCard(err);
    }
  }

  /* 当月按周切块：周一到周日，段内日期升序 */
  function calWeeks(y, m) {
    const days = new Date(y, m + 1, 0).getDate();
    const segs = [];
    let cur = null;
    for (let d = 1; d <= days; d++) {
      const wd = (new Date(y, m, d).getDay() + 6) % 7;  /* 0 = 周一 */
      if (!cur || wd === 0) { cur = { a: d, b: d }; segs.push(cur); } else { cur.b = d; }
    }
    return segs;
  }
  /* 月份标题：中文「2026 年 12 月」/ 英文「Dec 2026」 */
  function monthTitle(y, m) {
    return t('ym.year_m', { y, m: m + 1, mon: monName(m) });
  }
  function weekLabel(seg) {
    return t('cal.week', { a: seg.a, b: seg.b });
  }
  function weekLabelWithMonth(seg, m) {
    return t('cal.week_m', { mon: monName(m), a: seg.a, b: seg.b });
  }

  function paintWeek(weekItems, y, m, seg) {
    const body = $('#calBody');
    if (!body) return;
    if (!weekItems.length) {
      body.innerHTML = '<div class="empty"><div class="big">' + icon('calendar') + '</div>' +
        '<h3>' + esc(t('cal.empty_title')) + '</h3><p>' +
        esc(t('cal.empty_body', { ym: monthTitle(y, m) + ' ' + weekLabel(seg) })) + '</p></div>';
      return;
    }

    const groups = new Map();
    weekItems.forEach(v => {
      const d = String(v.released || '');
      if (!groups.has(d)) groups.set(d, []);
      groups.get(d).push(v);
    });
    const keys = Array.from(groups.keys()).sort();
    let html = '';
    keys.forEach((date) => {
      const list = groups.get(date);
      const full = date.match(/^\d{4}-(\d{2})-(\d{2})$/);
      const head = full ? t('md.month', { mon: monName(Number(full[1]) - 1), m: Number(full[1]), d: Number(full[2]) }) : date;
      const wd = full ? t('wd.' + ((new Date(Number(full[1]) - 1, Number(full[2])).getDay() + 6) % 7)) : '';
      html += '<section><div class="date-head"><span>' + esc(head) + '</span>' +
        (wd ? '<em>' + esc(wd) + '</em>' : '') +
        '<i>' + esc(t('cal.n_items', { n: list.length })) + '</i></div>' +
        '<div class="grid">' + list.map(v => cardHtml(v, { sub: '' })).join('') + '</div></section>';
    });
    body.innerHTML = html;
  }

  /* ---------------- search ---------------- */
  const searchState = {
    q: '',
    sort: 'relevance',
    platforms: [],
    years: [],
    lengths: [],
    rating: 0,
    tags: [],
    items: [],
    page: 1,
    more: true,
    loading: false,
    total: 0,
  };

  function buildSearchFilters() {
    const f = [];
    if (searchState.q) f.push(['search', '=', searchState.q]);
    searchState.tags.forEach(tid => f.push(['tag', '=', tid]));
    searchState.platforms.forEach(p => f.push(['platform', '=', p]));
    if (searchState.years.length) {
      const ors = searchState.years.map(y => ['and',
        ['released', '>=', y + '-01-01'],
        ['released', '<', String(Number(y) + 1) + '-01-01']]);
      f.push(ors.length === 1 ? ors[0] : ['or'].concat(ors));
    }
    searchState.lengths.forEach(l => f.push(['length', '=', Number(l)]));
    if (searchState.rating) f.push(['rating', '>=', searchState.rating]);
    if (!f.length) return [];
    return f.length === 1 ? f[0] : ['and'].concat(f);
  }

  function sortArgs() {
    switch (searchState.sort) {
      case 'rating': return { sort: 'rating', reverse: true };
      case 'released': return { sort: 'released', reverse: true };
      case 'votecount': return { sort: 'votecount', reverse: true };
      case 'title': return { sort: 'title', reverse: false };
      default: return {};
    }
  }

  function renderSearch() {
    screen.innerHTML =
      '<div class="search-wrap"><div class="search-box">' + icon('search') +
        '<input id="q" type="search" enterkeyhint="search" placeholder="' + esc(t('search.ph')) + '" value="' + esc(searchState.q) + '">' +
        '<button class="icon-sq" data-act="open-filters" aria-label="' + esc(t('search.filters')) + '">' + icon('sliders') + '</button>' +
      '</div></div>' +
      '<div id="searchBody"></div>';

    const input = $('#q');
    let timer = null;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const val = input.value.trim();
        if (val === searchState.q) return;
        searchState.q = val;
        runSearch(true);
      }, 320);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { input.blur(); searchState.q = input.value.trim(); runSearch(true); }
    });
    $$('[data-act="open-filters"]').forEach(b => b.addEventListener('click', openFilterSheet));

    if (!searchState.q && !searchState.tags.length && !searchState.platforms.length && !searchState.years.length) {
      paintSearchIdle();
    } else {
      runSearch(true);
    }
  }

  function paintSearchIdle() {
    const body = $('#searchBody');
    const recent = state.recent.slice(0, 6);
    body.innerHTML =
      '<div class="section-head" style="padding-top:8px"><div class="section-title"><span class="dot"></span>' + esc(t('search.hot_tags')) + '</div></div>' +
      '<div class="tags" style="padding:0 16px;gap:8px">' +
        HOT_TAGS.map(x => '<button class="tag" data-hot-tag="' + x[1] + '">' + esc(t(x[0])) + '</button>').join('') +
      '</div>' +
      (recent.length ?
        '<div class="section-head"><div class="section-title"><span class="dot"></span>' + esc(t('search.recent')) + '</div>' +
        '<div class="section-more" data-act="clear-recent">' + esc(t('search.clear_recent')) + '</div></div>' +
        '<div class="hscroll" style="display:flex;gap:11px;overflow-x:auto;padding:0 16px 6px">' +
          recent.map(v => '<div class="mini" data-vn="' + esc(v.id) + '" style="width:88px;flex:none">' +
            '<div class="cover" style="aspect-ratio:3/4;border-radius:16px;overflow:hidden;background:var(--bg-2)">' +
              '<img src="' + esc(v.image || '') + '" alt="" style="width:100%;height:100%;object-fit:cover">' +
            '</div>' +
            '<div class="card-title" style="font-size:11px">' + esc(v.title) + '</div>' +
          '</div>').join('') +
        '</div>' : '') +
      '<div class="empty" style="padding-top:34px"><div class="big">' + icon('search') + '</div>' +
        '<h3>' + esc(t('search.empty_title')) + '</h3><p>' + esc(t('search.empty_body')) + '</p></div>';

    body.addEventListener('click', (e) => {
      const tagBtn = e.target.closest('[data-hot-tag]');
      if (tagBtn) {
        searchState.tags = [tagBtn.dataset.hotTag];
        renderSearch();
        return;
      }
      if (e.target.closest('[data-act="clear-recent"]')) {
        state.recent = [];
        saveJSON('vn.recent', []);
        paintSearchIdle();
      }
    });
  }

  async function runSearch(reset) {
    if (reset) {
      searchState.items = [];
      searchState.page = 1;
      searchState.more = true;
      const body = $('#searchBody');
      if (body) body.innerHTML = skeletonGrid(9);
    }
    if (searchState.loading) return;
    searchState.loading = true;
    try {
      const body = { filters: buildSearchFilters(), results: 30, page: searchState.page, fields: CARD_FIELDS };
      Object.assign(body, sortArgs());
      const data = await vnList(body);
      searchState.items = searchState.items.concat(data.results || []);
      searchState.more = !!data.more;
      paintSearchResults(data.more);
      if (searchState.q && !state.lastSearches.includes(searchState.q)) {
        state.lastSearches.unshift(searchState.q);
        state.lastSearches = state.lastSearches.slice(0, 8);
        saveJSON('vn.searches', state.lastSearches);
      }
    } catch (err) {
      const body = $('#searchBody');
      if (body) body.innerHTML = errorCard(err);
    } finally {
      searchState.loading = false;
    }
  }

  function paintSearchResults(more) {
    const body = $('#searchBody');
    if (!body) return;
    if (!searchState.items.length) {
      body.innerHTML = '<div class="empty"><div class="big">' + icon('search') + '</div>' +
        '<h3>' + esc(t('search.none_title')) + '</h3><p>' + esc(t('search.none_body')) + '</p></div>';
      return;
    }
    body.innerHTML =
      '<div class="result-meta"><span>' + t('search.loaded', { n: searchState.items.length }) +
        (more ? esc(t('search.more_hint')) : '') + '</span><span>' + esc(sortLabel()) + '</span></div>' +
      '<div class="grid" id="searchGrid">' + searchState.items.map(v => cardHtml(v, { sub: yearOf(v.released) })).join('') + '</div>' +
      '<div class="loader" id="searchLoader" hidden><span class="spin"></span>' + esc(t('common.loading')) + '</div>' +
      '<div id="sentinel" style="height:1px"></div>';
    if (more) observeSentinel(loadSearchMore);
  }

  function searchSortKey(id) { return 'sort.' + id; }
  function sortLabel() {
    const k = searchSortKey(searchState.sort);
    const s = t(k);
    return s === k ? '' : s;
  }

  async function loadSearchMore() {
    if (searchState.loading || !searchState.more) return;
    searchState.loading = true;
    const loader = $('#searchLoader');
    if (loader) loader.hidden = false;
    try {
      searchState.page++;
      const body = { filters: buildSearchFilters(), results: 30, page: searchState.page, fields: CARD_FIELDS };
      Object.assign(body, sortArgs());
      const data = await vnList(body);
      searchState.more = !!data.more;
      searchState.items = searchState.items.concat(data.results || []);
      const grid = $('#searchGrid');
      if (grid && data.results.length) {
        grid.insertAdjacentHTML('beforeend', data.results.map(v => cardHtml(v)).join(''));
      }
    } catch (e) {
      searchState.page--;
      toast(t('common.more_failed'));
    } finally {
      searchState.loading = false;
      const l = $('#searchLoader');
      if (l) l.hidden = true;
    }
  }

  const FILTER_PLATFORMS = [['win', 'Windows'], ['swi', 'Switch'], ['ps5', 'PS5'], ['ps4', 'PS4'], ['ps2', 'PS2'], ['and', 'Android'], ['ios', 'iOS'], ['lin', 'Linux'], ['mac', 'Mac'], ['web', 'Web']];
  const FILTER_YEARS = ['2025', '2024', '2023', '2022', '2021', '2020', '2018', '2015', '2010', '2005'];

  function openFilterSheet() {
    const tagsHtml = searchState.tags.length
      ? searchState.tags.map(t => '<button class="opt on" data-del-tag="' + esc(t) + '">' + esc(tagName(t)) + ' ×</button>').join('')
      : '<span class="muted" style="font-size:12px">' + esc(t('filters.no_tags')) + '</span>';

    const sheet = openSheet(
      '<h2>' + esc(t('filters.title')) + '</h2><div class="s-sub">' + esc(t('filters.sub')) + '</div>' +
      '<div class="sheet-section"><h4>' + esc(t('filters.sort')) + '</h4><div class="opt-row" id="sortRow">' +
        ['relevance', 'rating', 'released', 'votecount', 'title']
          .map(o => '<button class="opt' + (searchState.sort === o ? ' on' : '') + '" data-sort="' + o + '">' + esc(t(searchSortKey(o))) + '</button>').join('') +
      '</div></div>' +
      '<div class="sheet-section"><h4>' + esc(t('filters.platform')) + '</h4><div class="opt-row" id="platRow">' +
        FILTER_PLATFORMS.map(p => '<button class="opt' + (searchState.platforms.includes(p[0]) ? ' on' : '') + '" data-plat="' + p[0] + '">' + esc(p[1]) + '</button>').join('') +
      '</div></div>' +
      '<div class="sheet-section"><h4>' + esc(t('filters.year')) + '</h4><div class="opt-row" id="yearRow">' +
        FILTER_YEARS.map(y => '<button class="opt' + (searchState.years.includes(y) ? ' on' : '') + '" data-year="' + y + '">' + y + '</button>').join('') +
      '</div></div>' +
      '<div class="sheet-section"><h4>' + esc(t('filters.length')) + '</h4><div class="opt-row" id="lenRow">' +
        ['1', '2', '3', '4', '5']
          .map(l => '<button class="opt' + (searchState.lengths.includes(l) ? ' on' : '') + '" data-len="' + l + '">' + esc(lengthLabel(l)) + '</button>').join('') +
      '</div></div>' +
      '<div class="sheet-section"><h4>' + esc(t('filters.rating')) + '</h4><div class="opt-row" id="rateRow">' +
        [[0, 'sort.none'], [70, '7.0+'], [75, '7.5+'], [80, '8.0+'], [85, '8.5+']]
          .map(r => '<button class="opt' + (searchState.rating === r[0] ? ' on' : '') + '" data-rate="' + r[0] + '">' + esc(r[1].indexOf('.') > 0 ? t(r[1]) : r[1]) + '</button>').join('') +
      '</div></div>' +
      '<div class="sheet-section"><h4>' + esc(t('filters.tags')) + '</h4><div class="opt-row" id="tagRow">' + tagsHtml + '</div>' +
        '<div class="field" style="margin-top:10px"><input id="tagInput" placeholder="' + esc(t('filters.tag_ph')) + '"></div>' +
        '<div class="opt-row" id="tagResults"></div>' +
      '</div>' +
      '<div class="sheet-foot"><button class="btn" data-act="reset-filters">' + esc(t('filters.reset')) + '</button>' +
      '<button class="btn primary" data-act="apply-filters">' + esc(t('filters.apply')) + '</button></div>',
      (root) => {
        root.addEventListener('click', (e) => {
          const btn = e.target.closest('button');
          if (!btn) return;
          if (btn.dataset.sort) { searchState.sort = btn.dataset.sort; btn.parentElement.querySelectorAll('.opt').forEach(b => b.classList.toggle('on', b === btn)); }
          if (btn.dataset.plat) { toggleIn(searchState.platforms, btn.dataset.plat); btn.classList.toggle('on'); }
          if (btn.dataset.year) { toggleIn(searchState.years, btn.dataset.year); btn.classList.toggle('on'); }
          if (btn.dataset.len) { toggleIn(searchState.lengths, btn.dataset.len); btn.classList.toggle('on'); }
          if (btn.dataset.rate) {
            searchState.rating = Number(btn.dataset.rate);
            btn.parentElement.querySelectorAll('.opt').forEach(b => b.classList.toggle('on', b === btn));
          }
          if (t.dataset.delTag) {
            searchState.tags = searchState.tags.filter(x => x !== t.dataset.delTag);
            t.remove();
          }
          if (t.dataset.addTag) {
            if (!searchState.tags.includes(t.dataset.addTag)) searchState.tags.push(t.dataset.addTag);
            t.classList.add('on');
            t.disabled = true;
          }
          if (t.dataset.act === 'apply-filters') { closeSheet(); runSearch(true); }
          if (t.dataset.act === 'reset-filters') {
            searchState.sort = 'relevance';
            searchState.platforms = [];
            searchState.years = [];
            searchState.lengths = [];
            searchState.rating = 0;
            searchState.tags = [];
            closeSheet();
            renderSearch();
          }
        });

        const tagInput = root.querySelector('#tagInput');
        let tid = null;
        tagInput.addEventListener('input', () => {
          clearTimeout(tid);
          tid = setTimeout(async () => {
            const q = tagInput.value.trim();
            const res = root.querySelector('#tagResults');
            if (!q) { res.innerHTML = ''; return; }
            try {
              const data = await api('/tag', { filters: ['search', '=', q], results: 8, fields: 'id,name,vn_count' });
              res.innerHTML = (data.results || []).map(t =>
                '<button class="opt' + (searchState.tags.includes(t.id) ? ' on' : '') + '" data-add-tag="' + esc(t.id) + '">' +
                esc(t.name) + ' <span style="opacity:.5">' + t.vn_count + '</span></button>').join('');
            } catch (e) { res.innerHTML = '<span class="muted">' + esc(t('common.search_failed')) + '</span>'; }
          }, 300);
        });
      }
    );
    return sheet;
  }

  function tagName(id) {
    const hit = HOT_TAGS.find(x => x[1] === id);
    return hit ? t(hit[0]) : id;
  }
  function toggleIn(arr, val) {
    const i = arr.indexOf(val);
    if (i >= 0) arr.splice(i, 1); else arr.push(val);
  }

  /* ---------------- detail ---------------- */
  async function renderDetail(vnId) {
    const runId = ++navSeq;
    appEl.classList.add('is-detail');
    screen.innerHTML = '<div style="padding:16px">' + skeletonGrid(3) + '</div>' +
      '<div style="padding:0 16px"><div class="sk" style="height:14px;width:70%"></div>' +
      '<div class="sk" style="height:12px;width:45%;margin-top:8px"></div></div>';
    try {
      const data = await apiCached('/vn', { filters: ['id', '=', vnId], results: 1, fields: VN_FIELDS }, { ttl: TTL.detail });
      if (runId !== navSeq) return;
      const vn = (data.results || [])[0];
      if (!vn) { screen.innerHTML = errorCard(new Error('没有找到这个条目')); return; }
      paintDetail(vn);
    } catch (err) {
      if (runId !== navSeq) return;
      screen.innerHTML = errorCard(err);
    }
  }

  function paintDetail(vn) {
    addRecent(vn);
    const rating = ratingOf(vn);
    const bg = vn.image && vn.image.url ? vn.image.url : '';
    const nsfwPoster = isNsfw(vn.image) ? ' nsfw' : '';
    const dims = vn.image && vn.image.dims;
    const landPoster = isLand(vn.image);
    const posterStyle = landPoster && dims ? ' style="width:100%;aspect-ratio:' + dims[0] + ' / ' + dims[1] + '"' : '';
    const mainTitle = titleOf(vn);
    const rows = titleRows(vn, mainTitle);
    const titleAlt = vn.alttitle && vn.alttitle !== mainTitle && !rows.some(r => r[1] === vn.alttitle) ? vn.alttitle : '';
    const lengthPill = (vn.length_minutes || vn.length) ? '<span class="pill ghost">' + esc(lengthShort(vn)) + '</span>' : '';
    const myLen = getMyLength(vn.id);
    const myLenPill = '<button class="pill ghost" id="myLenPill" data-act="my-length">' + icon('clock') +
      esc(myLen ? t('detail.my_length', { v: myLengthText(myLen) }) : t('detail.log_length')) + '</button>';
    /* 开始 / 通关日期：登录后写回 VNDB rlist */
    const logPill = '<button class="pill ghost" id="logPill" data-act="play-log">' + icon('clock') + esc(t('log.title')) + '</button>';

    screen.innerHTML =
      '<div class="detail">' +
        '<div class="d-hero">' +
          (bg ? '<div class="bg" style="background-image:url(&quot;' + esc(bg) + '&quot;)"></div>' : '') +
          '<div class="wash"></div>' +
          '<div class="d-top">' +
            '<button class="icon-btn" data-act="back">' + icon('arrowL') + '</button>' +
          '</div>' +
          '<div class="d-cover">' +
            '<div class="poster' + (landPoster ? ' land' : '') + nsfwPoster + '"' + posterStyle + ' data-cover>' +
              (bg ? '<img src="' + esc(bg) + '" alt="">' : '') +
            '</div>' +
          '</div>' +
          '<div class="d-info">' +
            '<h1 class="d-title">' + esc(mainTitle) + '</h1>' +
            (titleAlt ? '<div class="d-alt">' + esc(titleAlt) + '</div>' : '') +
            (rows.length ? '<div class="d-titles">' + rows.map(r =>
              '<div class="d-title-row"><span class="lang">' + r[0] + '</span><span>' + esc(r[1]) + '</span></div>').join('') + '</div>' : '') +
            '<div class="d-pills">' +
              (rating ? '<span class="pill hi">' + icon('star') + ' ' + rating + '</span>' : '') +
              (vn.votecount ? '<span class="pill ghost">' + esc(t('detail.votes', { n: votesFmt(vn.votecount) })) + '</span>' : '') +
              '<span class="pill ghost">' + esc(yearOf(vn.released)) + '</span>' +
              lengthPill +
              myLenPill +
              logPill +
            '</div>' +
            '<div class="d-actions">' +
              '<button class="btn primary" data-act="list">' + icon('plus') + esc(t('detail.add_list')) + '</button>' +
              '<button class="btn" data-act="vote">' + icon('star') + esc(t('detail.rate')) + '</button>' +
              '<button class="btn ghost" data-act="open-vndb" aria-label="' + esc(t('detail.open_vndb')) + '">' + icon('link') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<nav class="d-tabs" id="dTabs">' +
          ['about', 'chars', 'staff', 'release', 'shots', 'rels'].map((key, i) =>
            '<button class="d-tab' + (i === 0 ? ' is-on' : '') + '" data-dtab="' + key + '">' + esc(t('tab.' + key)) + '</button>'
          ).join('') +
        '</nav>' +
        '<div class="d-body" id="dBody"></div>' +
      '</div>';

    const tabs = $('#dTabs');
    const body = $('#dBody');
    let current = 'about';

    tabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-dtab]');
      if (!btn || btn.dataset.dtab === current) return;
      current = btn.dataset.dtab;
      $$('.d-tab', tabs).forEach(b => b.classList.toggle('is-on', b === btn));
      paintTab(current);
    });

    function paintTab(key) {
      if (key === 'about') { body.innerHTML = aboutHtml(vn); bindAbout(vn); return; }
      if (key === 'chars') { paintChars(vn, body); return; }
      if (key === 'staff') { paintStaff(vn, body); return; }
      if (key === 'release') { paintReleases(vn, body); return; }
      if (key === 'shots') { paintShots(vn, body); return; }
      if (key === 'rels') { paintRels(vn, body); return; }
    }
    paintTab('about');
    refreshFavUi(vn);
    refreshLogUi(vn);

    $('.detail').addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) return;
      if (act.dataset.act === 'back') back();
      if (act.dataset.act === 'fav' || act.dataset.act === 'list') openListSheet(vn);
      if (act.dataset.act === 'vote') openVoteSheet(vn);
      if (act.dataset.act === 'my-length') openMyLengthSheet(vn);
      if (act.dataset.act === 'play-log') openPlayLogSheet(vn);
      if (act.dataset.act === 'open-vndb') openExternal('https://vndb.org/' + vn.id);
    });
  }

  function aboutHtml(vn) {
    const rating = ratingOf(vn);
    const devList = vn.developers || [];
    const devs = devList.map(d => d.name).join(' / ');
    /* 开发商名字做成可点，进入开发商页 */
    const devsHtml = devList.length
      ? devList.map(d => '<button class="link-inline" data-pro="' + esc(d.id) + '">' + esc(d.name) + '</button>').join('<span style="color:var(--ink-3)"> / </span>')
      : '—';
    const tags = (vn.tags || []).filter(t => t.spoiler === 0).sort((a, b) => b.rating - a.rating);
    const contTags = tags.filter(t => t.category === 'cont').slice(0, 14);
    const eroTags = tags.filter(t => t.category === 'ero').slice(0, 8);
    const techTags = tags.filter(t => t.category === 'tech').slice(0, 6);

    const tagBlock = (title, list, cls) => !list.length ? '' :
      '<div class="tag-block"><h4>' + title + '</h4><div class="tags">' +
      list.map(t => '<button class="tag ' + (cls || '') + '" data-tag="' + esc(t.id) + '">' + esc(t.name) +
        '<b>' + Number(t.rating || 0).toFixed(1) + '</b></button>').join('') +
      '</div></div>';

    const links = (vn.extlinks || []).slice(0, 5).map(l =>
      '<a class="pill" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + icon('link') + esc(l.label) + '</a>').join('');

    const staffTop = (vn.staff || []).filter(s => s.role === 'scenario' || s.role === 'chardesign' || s.role === 'art');
    const staffLine = staffTop.slice(0, 3).map(s => s.name).join(' / ');

    return (vn.description ?
      '<div class="desc clamped" id="desc">' + formatDesc(vn.description) + '</div>' +
      '<button class="more-btn" data-act="more-desc">' + esc(t('common.expand')) + '</button>' : '<div class="desc muted">' + esc(t('common.none_desc')) + '</div>') +
      '<div class="info-card">' +
        row(t('info.orig_title'), vn.alttitle || (vn.titles || []).filter(x => x.main).map(x => x.title)[0] || '—') +
        row(t('info.released'), dateCn(vn.released) + (vn.devstatus != null && t(DEVSTATUS[vn.devstatus]) !== DEVSTATUS[vn.devstatus] ? ' · ' + t(DEVSTATUS[vn.devstatus]) : '')) +
        rowHtml(t('info.developer'), devsHtml) +
        row(t('info.platform'), platformText(vn.platforms)) +
        row(t('info.languages'), langText(vn.languages)) +
        row(t('info.length'), lengthText(vn)) +
        row(t('info.rating'), (rating || '—') + (vn.votecount ? ' (' + t('info.people', { n: votesFmt(vn.votecount) }) + ')' : '')) +
        (staffLine ? row(t('info.staff'), staffLine) : '') +
        ((vn.aliases || []).length ? row(t('info.aliases'), vn.aliases.slice(0, 4).join(' / ')) : '') +
      '</div>' +
      tagBlock(t('tagblock.cont'), contTags) +
      tagBlock(t('tagblock.ero'), eroTags, 'ero') +
      tagBlock(t('tagblock.tech'), techTags) +
      (links ? '<div class="tag-block"><h4>' + esc(t('tagblock.links')) + '</h4><div class="tags">' + links + '</div></div>' : '') +
      '<div style="height:10px"></div>';
  }

  function row(k, v) {
    return '<div class="info-row"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + '</div></div>';
  }

  /* 值本身是已转义好的 HTML，不能再 esc 一次 */
  function rowHtml(k, html) {
    return '<div class="info-row"><div class="k">' + esc(k) + '</div><div class="v">' + html + '</div></div>';
  }

  function bindAbout(vn) {
    const desc = $('#desc');
    const btn = $('[data-act="more-desc"]');
    if (btn && desc) {
      btn.addEventListener('click', () => {
        const clamped = desc.classList.toggle('clamped');
        btn.textContent = clamped ? t('common.expand') : t('common.collapse');
      });
    }
    screen.querySelectorAll('[data-spoiler]').forEach(sp => {
      sp.addEventListener('click', () => sp.classList.toggle('open'));
    });
  }

  async function paintChars(vn, body) {
    body.innerHTML = '<div class="loader"><span class="spin"></span>' + esc(t('chars.loading')) + '</div>';
    try {
      const vaMap = new Map();
      (vn.va || []).forEach(va => { if (va.character) vaMap.set(va.character.id, va.staff && va.staff.name); });
      const data = await apiCached('/character', {
        filters: ['vn', '=', ['id', '=', vn.id]],
        results: 60,
        fields: 'id,name,original,image{url,sexual},sex',
      }, { ttl: TTL.detail });
      const list = data.results || [];
      if (!list.length) {
        body.innerHTML = '<div class="empty"><div class="big">' + icon('user') + '</div><h3>' + esc(t('chars.empty')) + '</h3></div>';
        return;
      }
      const sexIcon = (sex) => {
        const s = (sex || [])[0];
        if (s === 'f') return '♀';
        if (s === 'm') return '♂';
        if (s === 'b') return '⚥';
        return '';
      };
      body.innerHTML = '<div class="people">' + list.map(c => {
        const va = vaMap.get(c.id);
        const img = c.image && c.image.url;
        const nsfw = isNsfw(c.image);
        return '<div class="person" data-char="' + esc(c.id) + '">' +
          '<div class="ava' + (nsfw ? ' nsfw' : '') + '" data-cover>' +
            (img ? '<img src="' + esc(img) + '" alt="" loading="eager">' : esc((c.name || '?').slice(0, 2))) +
          '</div>' +
          '<div class="p-main"><div class="p-name">' + esc(c.name) + ' <span style="color:var(--ink-3);font-weight:500">' + sexIcon(c.sex) + '</span></div>' +
          '<div class="p-sub">' + esc(c.original || '') + (va ? (c.original ? ' · ' : '') + 'CV ' + esc(va) : '') + '</div></div>' +
          '<span class="chev">' + icon('chevR') + '</span>' +
          '</div>';
      }).join('') + '</div>' +
      (list.length >= 60 ? '<div class="center muted" style="padding:14px;font-size:11px">仅展示前 60 位角色</div>' : '');
    } catch (err) {
      body.innerHTML = errorCard(err);
    }
  }

  function paintStaff(vn, body) {
    const staff = vn.staff || [];
    if (!staff.length) {
      body.innerHTML = '<div class="empty"><div class="big">' + icon('user') + '</div><h3>' + esc(t('staff.empty')) + '</h3></div>';
      return;
    }
    const byRole = new Map();
    staff.forEach(s => {
      if (!byRole.has(s.role)) byRole.set(s.role, []);
      if (!byRole.get(s.role).some(x => x.id === s.id)) byRole.get(s.role).push(s);
    });
    const roles = Array.from(byRole.keys()).sort((a, b) => {
      const ia = ROLE_ORDER.indexOf(a), ib = ROLE_ORDER.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    body.innerHTML = roles.map(role => {
      const list = byRole.get(role);
      const shown = list.slice(0, 8);
      const rest = list.length - shown.length;
      return '<div class="section-head" style="padding:14px 0 8px"><div class="section-title" style="font-size:13px">' +
        esc(roleName(role)) + '<span class="muted" style="font-weight:600;font-size:11px">' + list.length + '</span></div></div>' +
        '<div class="people">' + shown.map(s =>
          '<div class="person"><div class="ava" style="font-size:13px">' + esc((s.name || '?').slice(0, 1)) + '</div>' +
          '<div class="p-main"><div class="p-name">' + esc(s.name) + '</div>' +
          (s.note ? '<div class="p-sub">' + esc(s.note) + '</div>' : '') + '</div></div>').join('') +
        (rest > 0 ? '<div class="more-note">' + esc(t('staff.more', { n: rest })) + '</div>' : '') +
        '</div>';
    }).join('');
  }

  function paintShots(vn, body) {
    const shots = vn.screenshots || [];
    if (!shots.length) {
      body.innerHTML = '<div class="empty"><div class="big">' + icon('image') + '</div><h3>' + esc(t('shots.empty')) + '</h3></div>';
      return;
    }
    body.innerHTML = '<div class="shots">' + shots.map((s, i) => {
      const nsfw = isNsfw(s) ? ' nsfw' : '';
      return '<div class="shot' + nsfw + '" data-shot="' + i + '" data-cover><img src="' + esc(s.url) + '" loading="eager" alt=""></div>';
    }).join('') + '</div>';
    body.addEventListener('click', (e) => {
      const shot = e.target.closest('[data-shot]');
      if (!shot) return;
      if (shot.classList.contains('nsfw') && !shot.classList.contains('revealed')) { shot.classList.add('revealed'); return; }
      openLightbox(shots.map(s => s.url), Number(shot.dataset.shot));
    });
  }

  function paintRels(vn, body) {
    const rels = vn.relations || [];
    if (!rels.length) {
      body.innerHTML = '<div class="empty"><div class="big">' + icon('grid') + '</div><h3>' + esc(t('rels.empty')) + '</h3></div>';
      return;
    }
    body.innerHTML = '<div class="rel-grid">' + rels.map(r =>
      '<div class="rel" data-vn="' + esc(r.id) + '">' +
        '<img src="' + esc((r.image && r.image.url) || '') + '" loading="eager" alt="">' +
        '<div class="r-main"><div class="r-title">' + esc(r.title) + '</div>' +
        '<div class="r-sub">' + esc(yearOf(r.released)) + '</div></div>' +
        '<span class="rel-tag">' + esc(relName(r.relation)) + '</span>' +
      '</div>').join('') + '</div>';
  }

  const MEDIA = { blr: 'Blu-ray', mrt: 'Cartridge', cas: 'Cassette', cd: 'CD', dc: 'Download card', dvd: 'DVD', flp: 'Floppy', gdr: 'GD-ROM', in: 'Download', mem: 'Memory card', nod: 'Nintendo optical disc', umd: 'UMD', otc: 'Other' };
  const REL_FIELDS = 'id,title,alttitle,released,platforms,languages{lang,latin,main,mtl,title},media{medium,qty},minage,resolution,voiced,uncensored,official,patch,freeware,gtin,catalog,engine,notes,producers{id,name,developer,publisher},images{url,sexual,violence},extlinks{url,label,name}';

  async function paintReleases(vn, body) {
    body.innerHTML = '<div class="loader"><span class="spin"></span>' + esc(t('rel.loading')) + '</div>';
    try {
      const data = await apiCached('/release', {
        filters: ['vn', '=', ['id', '=', vn.id]],
        results: 50,
        fields: REL_FIELDS,
      }, { ttl: TTL.detail });
      const list = data.results || [];
      if (!list.length) {
        body.innerHTML = '<div class="empty"><div class="big">' + icon('calendar') + '</div><h3>' + esc(t('rel.empty')) + '</h3></div>';
        return;
      }
      body.innerHTML = list.map(rel => {
        const img = (rel.images && rel.images[0] && rel.images[0].url) || '';
        const langs = (rel.languages || []).map(l => langName(l.lang) + (l.mtl ? t('rel.mtl') : '')).filter(Boolean);
        const media = (rel.media || []).map(m => MEDIA[m.medium] || m.medium).filter(Boolean);
        const devs = (rel.producers || []).filter(p => p.developer && p.publisher).map(p => p.name);
        const pubs = (rel.producers || []).filter(p => p.publisher && !p.developer).map(p => p.name);
        const flags = [];
        if (rel.official) flags.push('<span class="flag">' + esc(t('rel.official')) + '</span>');
        else flags.push('<span class="flag dim">' + esc(t('rel.unofficial')) + '</span>');
        if (rel.patch) flags.push('<span class="flag dim">' + esc(t('rel.patch')) + '</span>');
        if (rel.freeware) flags.push('<span class="flag dim">' + esc(t('rel.free')) + '</span>');
        if (rel.uncensored) flags.push('<span class="flag">' + esc(t('rel.uncensored')) + '</span>');
        if (rel.voiced) flags.push('<span class="flag">' + esc(t('rel.voiced')) + '</span>');
        if (rel.minage != null) flags.push('<span class="flag ' + (rel.minage >= 18 ? 'warn' : 'dim') + '">' +
          (rel.minage === 0 ? esc(t('rel.allages')) : rel.minage + '+' ) + '</span>');
        const metaBits = [];
        if (langs.length) metaBits.push(t('rel.langs', { v: langs.join(' / ') }));
        if (media.length) metaBits.push(t('rel.media', { v: media.join(' / ') }));
        if (rel.resolution) metaBits.push(rel.resolution);
        if (rel.engine) metaBits.push(t('rel.engine', { v: rel.engine }));
        return '<div class="rel-item">' +
          (img ? '<img class="rel-thumb" src="' + esc(img) + '" alt="" loading="eager">' : '') +
          '<div class="rel-body">' +
            '<div class="rel-title">' + esc(rel.title) + '</div>' +
            '<div class="rel-sub">' + esc(dateCn(rel.released)) + ' · ' + esc(platformText(rel.platforms)) + '</div>' +
            '<div class="rel-flags">' + flags.join('') + '</div>' +
            (metaBits.length ? '<div class="rel-meta">' + metaBits.map(m => '<span>' + esc(m) + '</span>').join('') + '</div>' : '') +
            ((devs.length || pubs.length) ? '<div class="rel-meta"><span>' + esc(t('rel.dev', { v: devs.join(' / ') || '—' })) + '</span>' +
              (pubs.length ? '<span>' + esc(t('rel.pub', { v: pubs.join(' / ') })) + '</span>' : '') + '</div>' : '') +
            (rel.notes ? '<div class="rel-meta" style="color:var(--ink-3);line-height:1.5">' + esc(rel.notes.slice(0, 160)) + '</div>' : '') +
          '</div>' +
        '</div>';
      }).join('');
    } catch (err) {
      body.innerHTML = errorCard(err);
    }
  }

  /* ---- detail sheets ---- */
  const listState = new Map();

  async function ensureListState(vn) {
    if (!state.token) return null;
    if (listState.has(vn.id)) return listState.get(vn.id);
    try {
      if (!state.user) state.user = await api('/authinfo', null, { token: state.token });
      const data = await apiCached('/ulist', {
        user: state.user.id,
        filters: ['id', '=', vn.id],
        results: 1,
        fields: 'id,vote,started,finished,labels{id,label}',
      }, { ttl: TTL.ulist, token: state.token });
      const it = (data.results || [])[0];
      const st = it ? ((it.labels || []).map(l => l.id).find(id => LIST_STATUS[id]) || 0) : 0;
      const obj = { inList: !!it, status: st, vote: it ? it.vote : null, started: it ? it.started : null, finished: it ? it.finished : null };
      listState.set(vn.id, obj);
      return obj;
    } catch (e) { return null; }
  }

  async function refreshFavUi(vn) {
    const btn = $('[data-act="list"]');
    if (!btn) return;
    const st = await ensureListState(vn);
    if (!btn.isConnected) return;
    if (st && st.inList) {
      btn.innerHTML = icon('check') + esc(LIST_STATUS[st.status] ? listStatusName(st.status) : t('lib.in_list'));
      btn.classList.add('primary');
    } else {
      btn.innerHTML = icon('plus') + esc(t('detail.add_list'));
      btn.classList.remove('primary');
    }
  }

  async function saveListStatus(vn, status) {
    await api('/ulist/' + vn.id, {
      labels_set: [status],
      /* 注意：unset 里不能包含目标状态，服务端会先 set 再 unset，导致标签被抹掉 */
      labels_unset: [1, 2, 3, 4, 5].filter(x => x !== status),
    }, { method: 'PATCH', token: state.token });
    const prev = listState.get(vn.id) || {};
    listState.set(vn.id, { inList: true, status, vote: prev.vote || null });
    invalidatePath('/ulist');
    toast(t('list.marked', { name: LIST_STATUS[status] ? listStatusName(status) : status }));
    refreshFavUi(vn);
  }

  async function removeFromList(vn) {
    await api('/ulist/' + vn.id, null, { method: 'DELETE', token: state.token });
    listState.set(vn.id, { inList: false, status: 0, vote: null });
    invalidatePath('/ulist');
    toast(t('list.removed'));
    refreshFavUi(vn);
  }

  async function submitVote(vn, score) {
    await api('/ulist/' + vn.id, { vote: score * 10 }, { method: 'PATCH', token: state.token });
    const prev = listState.get(vn.id) || {};
    listState.set(vn.id, { inList: true, status: prev.status || 0, vote: score * 10 });
    invalidatePath('/ulist');
    toast(t('list.scored', { n: score }));
    refreshFavUi(vn);
  }

  function needLoginSheet(title) {
    openSheet('<h2>' + esc(title) + '</h2><div class="s-sub">' + esc(t('needlogin.only')) + '</div>' +
      '<p class="hint" style="text-align:left;margin-top:0">' + esc(t('needlogin.desc')) + '</p>' +
      '<div class="sheet-foot"><button class="btn" data-act="cancel">' + esc(t('common.cancel')) + '</button>' +
      '<button class="btn primary" data-act="to-login">' + esc(t('needlogin.go')) + '</button></div>', (root) => {
      root.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.act === 'cancel') closeSheet();
        if (b.dataset.act === 'to-login') { closeSheet(); go('library'); }
      });
    });
  }

  function openListSheet(vn) {
    if (!state.token) { needLoginSheet(t('sheet.add_list')); return; }
    const cur = listState.get(vn.id) || { inList: false, status: 0 };
    const statuses = [1, 2, 3, 4, 5];
    let status = cur.status || 1;
    openSheet('<h2>' + esc(cur.inList ? t('sheet.status') : t('sheet.add_list')) + '</h2><div class="s-sub">' + esc(vn.title) + '</div>' +
      '<div class="sheet-section"><h4>' + esc(t('sheet.label_status')) + '</h4><div class="opt-row" id="statusRow">' +
      statuses.map(s => '<button class="opt' + (status === s ? ' on' : '') + '" data-status="' + s + '">' + esc(listStatusName(s)) + '</button>').join('') +
      '</div></div>' +
      '<div class="sheet-foot">' +
        (cur.inList ? '<button class="btn" data-act="remove">' + esc(t('sheet.remove')) + '</button>' : '<button class="btn" data-act="cancel">' + esc(t('common.cancel')) + '</button>') +
        '<button class="btn primary" data-act="save">' + esc(t('common.save')) + '</button></div>', (root) => {
      root.addEventListener('click', async (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.status) {
          status = Number(b.dataset.status);
          root.querySelectorAll('[data-status]').forEach(x => x.classList.toggle('on', x === b));
          return;
        }
        if (b.dataset.act === 'cancel') { closeSheet(); return; }
        if (b.dataset.act === 'remove') {
          b.disabled = true; b.textContent = t('common.processing');
          try { await removeFromList(vn); closeSheet(); }
          catch (err) { b.disabled = false; b.textContent = t('sheet.remove'); toast(t('common.failed_detail', { msg: err.message })); }
          return;
        }
        if (b.dataset.act === 'save') {
          b.disabled = true; b.textContent = t('common.saving');
          try { await saveListStatus(vn, status); closeSheet(); }
          catch (err) {
            b.disabled = false; b.textContent = t('common.save');
            toast(err.status === 401 ? t('common.login_expired') : t('common.save_failed', { msg: err.message }));
          }
        }
      });
    });
  }

  function updateMyLenPill(vn) {
    const el = $('#myLenPill');
    if (!el) return;
    const v = getMyLength(vn.id);
    el.innerHTML = icon('clock') + esc(v ? t('detail.my_length', { v: myLengthText(v) }) : t('detail.log_length'));
  }


  /* ---------------- 游玩记录（开始 / 通关日期） ---------------- */
  async function saveRlistDates(vn, started, finished) {
    const patch = {};
    if (started !== undefined) patch.started = started || null;
    if (finished !== undefined) patch.finished = finished || null;
    if (!Object.keys(patch).length) return;
    await api('/rlist/' + vn.id, patch, { method: 'PATCH', token: state.token });
    const prev = listState.get(vn.id) || { inList: true, status: 0, vote: null };
    listState.set(vn.id, Object.assign({}, prev, {
      started: patch.started !== undefined ? patch.started : prev.started,
      finished: patch.finished !== undefined ? patch.finished : prev.finished,
    }));
    invalidatePath('/ulist');
  }

  function openPlayLogSheet(vn) {
    const local = getLocalDates(vn.id);
    const remote = listState.get(vn.id) || {};
    let started = remote.started || local.started || '';
    let finished = remote.finished || local.finished || '';
    const online = !!state.token;

    const dateRow = (key, value, label) =>
      '<div class="info-row" style="align-items:center">' +
        '<div class="k">' + esc(label) + '</div>' +
        '<div class="v" style="display:flex;align-items:center;gap:8px">' +
          '<input type="date" id="log-' + key + '" value="' + esc(value) + '" max="' + todayIso() + '"' +
            ' style="flex:1;min-width:0;background:var(--bg-2);border:1px solid var(--line);border-radius:10px;padding:9px 10px;color:var(--ink);font-size:13px">' +
          (value ? '<button class="chip" data-clr="' + key + '">' + esc(t('common.clear')) + '</button>' : '') +
        '</div>' +
      '</div>';

    openSheet(
      '<h2>' + esc(t('log.title')) + '</h2><div class="s-sub">' + esc(vn.title) + '</div>' +
      '<div class="info-card" style="margin-top:12px">' +
        dateRow('started', started, t('log.started')) +
        dateRow('finished', finished, t('log.finished')) +
      '</div>' +
      '<div class="hint" style="text-align:left">' +
        esc(online ? t('log.signin_hint') : t('log.local_only')) +
      '</div>' +
      '<div class="opt-row" style="margin-top:10px">' +
        '<button class="opt" data-quick="started">' + esc(t('log.today')) + ' · ' + esc(t('log.started')) + '</button>' +
        '<button class="opt" data-quick="finished">' + esc(t('log.today')) + ' · ' + esc(t('log.finished')) + '</button>' +
      '</div>' +
      '<div class="sheet-foot">' +
        '<button class="btn" data-act="cancel">' + esc(t('common.cancel')) + '</button>' +
        '<button class="btn primary" data-act="log-save">' + esc(t('common.save')) + '</button>' +
      '</div>',
      (root) => {
        const readInputs = () => ({
          started: (root.querySelector('#log-started') || {}).value || '',
          finished: (root.querySelector('#log-finished') || {}).value || '',
        });
        root.addEventListener('click', async (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          if (b.dataset.quick) {
            const el = root.querySelector('#log-' + b.dataset.quick);
            if (el) el.value = todayIso();
            return;
          }
          if (b.dataset.clr) {
            const el = root.querySelector('#log-' + b.dataset.clr);
            if (el) el.value = '';
            return;
          }
          if (b.dataset.act === 'cancel') { closeSheet(); return; }
          if (b.dataset.act !== 'log-save') return;

          const v = readInputs();
          if (v.started && v.started > todayIso()) { toast(t('log.err_future')); return; }
          if (v.finished && v.finished > todayIso()) { toast(t('log.err_future')); return; }
          if (v.started && v.finished && v.finished < v.started) { toast(t('log.err_order')); return; }

          b.disabled = true;
          b.textContent = t('common.saving');
          try {
            setLocalDates(vn.id, v.started || null, v.finished || null);
            if (online) {
              /* 只提交有变化的字段，避免覆盖别人在网站上改的其它日期 */
              const patchStart = (v.started || null) !== (remote.started || null) ? (v.started || null) : undefined;
              const patchFinish = (v.finished || null) !== (remote.finished || null) ? (v.finished || null) : undefined;
              if (patchStart !== undefined || patchFinish !== undefined) {
                await saveRlistDates(vn, patchStart, patchFinish);
              }
            }
            closeSheet();
            refreshLogUi(vn);
            toast(t('log.saved'));
          } catch (err) {
            b.disabled = false;
            b.textContent = t('common.save');
            toast(err.status === 401 ? t('common.login_expired') : t('common.save_failed', { msg: err.message }));
          }
        });
      }
    );
  }

  function refreshLogUi(vn) {
    const el = $('#logPill');
    if (!el) return;
    const local = getLocalDates(vn.id);
    const remote = listState.get(vn.id) || {};
    const s = remote.started || local.started;
    const f = remote.finished || local.finished;
    const label = f ? t('log.finished') + ' ' + vndbDateText(f)
      : s ? t('log.started') + ' ' + vndbDateText(s)
      : t('log.title');
    el.innerHTML = icon('clock') + esc(label);
    el.classList.toggle('is-on', !!(s || f));
  }

  function openMyLengthSheet(vn) {
    const cur = getMyLength(vn.id);
    const h0 = Math.floor(cur / 60);
    const m0 = cur % 60;
    const quick = [1, 2, 5, 10, 20, 30, 50, 80];
    openSheet(
      '<h2>' + esc(t('sheet.length_title')) + '</h2><div class="s-sub">' + esc(vn.title) + '</div>' +
      '<div class="len-inputs">' +
        '<label>' + esc(t('sheet.hours')) + '<input id="lenH" type="number" inputmode="numeric" min="0" max="999" value="' + h0 + '"></label>' +
        '<label>' + esc(t('sheet.minutes')) + '<input id="lenM" type="number" inputmode="numeric" min="0" max="59" value="' + m0 + '"></label>' +
      '</div>' +
      '<div class="opt-row" style="margin-top:14px">' +
        quick.map(q => '<button class="opt" data-quick="' + q + '">' + esc(t('sheet.hours_short', { n: q })) + '</button>').join('') +
      '</div>' +
      '<div class="hint" style="text-align:left">' + esc(t('sheet.length_hint')) + '</div>' +
      '<div class="sheet-foot">' +
        (cur ? '<button class="btn" data-act="len-clear">' + esc(t('common.clear')) + '</button>' : '<button class="btn" data-act="cancel">' + esc(t('common.cancel')) + '</button>') +
        '<button class="btn primary" data-act="len-save">' + esc(t('common.save')) + '</button>' +
      '</div>',
      (root) => {
        root.addEventListener('click', (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          if (b.dataset.quick) {
            root.querySelector('#lenH').value = b.dataset.quick;
            root.querySelector('#lenM').value = 0;
            return;
          }
          if (b.dataset.act === 'cancel') { closeSheet(); return; }
          if (b.dataset.act === 'len-clear') {
            setMyLength(vn.id, 0);
            updateMyLenPill(vn);
            closeSheet();
            toast(t('length.cleared'));
            return;
          }
          if (b.dataset.act === 'len-save') {
            const hh = Math.max(0, Math.min(999, parseInt(root.querySelector('#lenH').value || '0', 10) || 0));
            const mm = Math.max(0, Math.min(59, parseInt(root.querySelector('#lenM').value || '0', 10) || 0));
            const total = hh * 60 + mm;
            setMyLength(vn.id, total);
            updateMyLenPill(vn);
            closeSheet();
            toast(total ? t('length.saved', { v: myLengthText(total) }) : t('length.cleared'));
          }
        });
      }
    );
  }

  function openVoteSheet(vn) {
    if (!state.token) { needLoginSheet(t('sheet.rate_title')); return; }
    const cur = listState.get(vn.id);
    const mine = cur && cur.vote ? cur.vote / 10 : 0;
    openSheet('<h2>' + esc(t('sheet.rate_title')) + '</h2><div class="s-sub">' + esc(vn.title) +
      (mine ? esc(t('sheet.rate_current', { n: mine })) : '') + '</div>' +
      '<div class="opt-row" style="margin-top:8px">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => '<button class="opt' + (mine === n ? ' on' : '') + '" data-score="' + n + '">' + n + '</button>').join('') +
      '</div><div class="sheet-foot"><button class="btn" data-act="cancel">' + esc(t('common.cancel')) + '</button></div>', (root) => {
      root.addEventListener('click', async (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.act === 'cancel') { closeSheet(); return; }
        if (b.dataset.score) {
          const n = Number(b.dataset.score);
          root.querySelectorAll('[data-score]').forEach(x => x.classList.toggle('on', x === b));
          try { await submitVote(vn, n); closeSheet(); }
          catch (err) { toast(err.status === 401 ? t('common.login_expired') : t('length.save_failed', { msg: err.message })); }
        }
      });
    });
  }

  function addRecent(vn) {
    if (!vn || !vn.id) return;
    state.recent = state.recent.filter(v => v.id !== vn.id);
    state.recent.unshift({
      id: vn.id, title: vn.title,
      image: (vn.image && vn.image.url) || '',
    });
    state.recent = state.recent.slice(0, 12);
    saveJSON('vn.recent', state.recent);
  }

  /* ---------------- 角色页 ---------------- */
  const CHAR_FIELDS = 'id,name,original,aliases,birthday,age,height,weight,bust,cup,waist,hips,blood_type,sex,gender,description,image{url,sexual,violence},traits{id,name,group_name,sexual,spoiler,lie},vns{id,title,released,role,spoiler,image{url,sexual}}';
  const SEX_KEYS = { f: 'sex.f', m: 'sex.m', b: 'sex.b', n: 'sex.n' };
  const VN_ROLE_KEYS = { main: 'role.main', primary: 'role.primary', side: 'role.side', appears: 'role.appears' };
  const sexLabel = (k) => (k && SEX_KEYS[k]) ? t(SEX_KEYS[k]) : (k || '');
  const roleLabel = (k) => (k && VN_ROLE_KEYS[k]) ? t(VN_ROLE_KEYS[k]) : (k || '');

  async function renderCharacter(charId) {
    const runId = ++navSeq;
    appEl.classList.add('is-detail');
    screen.innerHTML = '<div style="padding:16px"><div class="sk" style="height:220px;border-radius:26px"></div></div>';
    try {
      const data = await apiCached('/character', {
        filters: ['id', '=', charId],
        results: 1,
        fields: CHAR_FIELDS,
      }, { ttl: TTL.detail });
      if (runId !== navSeq) return;
      const c = (data.results || [])[0];
      if (!c) { screen.innerHTML = errorCard(new Error(t('char.not_found'))); return; }
      paintCharacter(c);
    } catch (err) {
      if (runId !== navSeq) return;
      screen.innerHTML = errorCard(err);
    }
  }

  function paintCharacter(c) {
    const img = c.image && c.image.url ? c.image.url : '';
    const nsfw = isNsfw(c.image);
    const measures = [];
    if (c.age) measures.push([t('char.age'), c.age]);
    if (c.birthday && (c.birthday[0] || c.birthday[1])) {
      const bd = [c.birthday[0] ? c.birthday[0] + t('char.month_suffix') : '', c.birthday[1] ? c.birthday[1] + t('char.day_suffix') : ''].filter(Boolean).join(curLang() === 'en' ? ' ' : '');
      measures.push([t('char.birthday'), bd]);
    }
    if (c.height) measures.push([t('char.height'), c.height + ' cm']);
    if (c.weight) measures.push([t('char.weight'), c.weight + ' kg']);
    if (c.bust || c.waist || c.hips) measures.push([t('char.size'), [c.bust, c.waist, c.hips].map(x => x || '—').join(' / ')]);
    if (c.cup) measures.push([t('char.cup'), c.cup]);
    if (c.blood_type) measures.push([t('char.blood'), String(c.blood_type).toUpperCase()]);
    const sex = (c.sex || [])[0];

    const traits = (c.traits || []).filter(t => !t.lie);
    const groups = new Map();
    traits.forEach(t => {
      const g = t.group_name || t('char.other_group');
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(t);
    });
    const groupsAll = Array.from(groups.keys()).sort();
    const groupsShown = groupsAll.slice(0, 26);
    const groupIdOf = (name) => { const hit = traits.find(x => (x.group_name || '') === name); return hit ? hit.group_id : ''; };
    const traitHtml = groupsShown.map(g => {
      const gid = groupIdOf(g);
      return '<div class="trait-group"><h4' + (gid ? ' class="clickable" data-trait="' + esc(gid) + '"' : '') + '>' + esc(g) + '</h4><div class="tags">' +
      groups.get(g).map(t => '<button class="tag' + (t.sexual ? ' ero' : '') + '" data-trait="' + esc(t.id) + '">' +
        esc(t.name) + (t.spoiler ? '<b>' + esc(t('char.spoiler')) + '</b>' : '') + '</button>').join('') +
      '</div></div>';
    }).join('');

    const vns = (c.vns || []).slice().sort((a, b) => String(b.released || '').localeCompare(String(a.released || '')));
    const vnHtml = vns.length ? '<div class="tag-block"><h4>' + esc(t('char.vns', { n: vns.length })) + '</h4><div class="rel-grid">' +
      vns.map(v => '<div class="rel" data-vn="' + esc(v.id) + '">' +
        '<img src="' + esc((v.image && v.image.url) || '') + '" loading="eager" alt="">' +
        '<div class="r-main"><div class="r-title">' + esc(v.title) + '</div>' +
        '<div class="r-sub">' + esc(yearOf(v.released)) + '</div></div>' +
        (v.role ? '<span class="rel-tag">' + esc(roleLabel(v.role)) + '</span>' : '') +
        '</div>').join('') + '</div></div>' : '';

    screen.innerHTML = '<div class="char-page">' +
      '<div class="char-hero">' +
        '<div class="d-top"><button class="icon-btn" data-act="back">' + icon('arrowL') + '</button>' +
          '<button class="icon-btn" data-act="open-char-vndb">' + icon('link') + '</button></div>' +
        '<div class="d-head" style="align-items:center">' +
          '<div class="char-avatar' + (nsfw ? ' nsfw' : '') + '" data-cover>' +
            (img ? '<img src="' + esc(img) + '" alt="">' : esc((c.name || '?').slice(0, 1))) +
          '</div>' +
          '<div class="d-meta">' +
            '<h1 class="d-title" style="font-size:22px">' + esc(c.name) + '</h1>' +
            (c.original ? '<div class="d-alt">' + esc(c.original) + '</div>' : '') +
            '<div class="d-pills" style="margin-top:9px">' +
              (sex ? '<span class="pill hi">' + esc(sexLabel(sex)) + '</span>' : '') +
              (vns.length ? '<span class="pill ghost">' + esc(t('char.n_vns', { n: vns.length })) + '</span>' : '') +
              (traits.length ? '<span class="pill ghost">' + esc(t('char.n_traits', { n: traits.length })) + '</span>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +
        (measures.length ? '<div class="measure">' + measures.map(m =>
          '<span>' + m[0] + ' <b>' + esc(m[1]) + '</b></span>').join('') + '</div>' : '') +
      '</div>' +
      '<div class="d-body">' +
        (c.description ? '<div class="desc clamped" id="cdesc" style="margin-top:6px">' + formatDesc(c.description) + '</div>' +
          '<button class="more-btn" data-act="more-cdesc">' + esc(t('common.expand')) + '</button>' : '<div class="desc muted" style="margin-top:6px">' + esc(t('common.none_desc')) + '</div>') +
        (traitHtml ? '<div class="tag-block"><h4>' + esc(t('char.traits', { n: traits.length })) + '</h4></div>' + traitHtml +
          (groupsAll.length > groupsShown.length ? '<div class="more-note">' + esc(t('char.traits_hidden', { n: groupsAll.length - groupsShown.length })) + '</div>' : '') : '') +
        vnHtml +
        ((c.aliases || []).length ? '<div class="tag-block"><h4>' + esc(t('char.aliases')) + '</h4><div class="tags">' +
          c.aliases.slice(0, 8).map(a => '<span class="tag">' + esc(a) + '</span>').join('') + '</div></div>' : '') +
      '</div>' +
    '</div>';

    const root = $('.char-page');
    root.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) return;
      if (act.dataset.act === 'back') back();
      if (act.dataset.act === 'open-char-vndb') openExternal('https://vndb.org/' + c.id);
      if (act.dataset.act === 'more-cdesc') {
        const d = $('#cdesc');
        const clamped = d.classList.toggle('clamped');
        act.textContent = clamped ? t('common.expand') : t('common.collapse');
      }
    });
  }


  /* ---------------- 开发商页 ---------------- */
  const PRO_FIELDS = 'id,name,original,aliases,lang,type,description,extlinks{url,label,name}';
  const proState = { id: '', pro: null, items: [], page: 1, more: true, loading: false };
  const PRO_TYPE_KEYS = { co: 'pro.type.co', ng: 'pro.type.ng', oth: 'pro.type.oth' };
  const proTypeLabel = (k) => (k && PRO_TYPE_KEYS[k]) ? t(PRO_TYPE_KEYS[k]) : (k || t('pro.type.oth'));

  async function renderProducer(proId) {
    const runId = ++navSeq;
    appEl.classList.add('is-detail');
    screen.innerHTML = '<div style="padding:16px"><div class="sk" style="height:90px;border-radius:24px"></div></div>' +
      skeletonGrid(6);
    try {
      const data = await apiCached('/producer', {
        filters: ['id', '=', proId], results: 1, fields: PRO_FIELDS,
      }, { ttl: TTL.long });
      if (runId !== navSeq) return;
      const pro = (data.results || [])[0];
      if (!pro) { screen.innerHTML = errorCard(new Error(t('pro.not_found'))); return; }
      proState.id = proId;
      proState.pro = pro;
      proState.items = [];
      proState.page = 1;
      proState.more = true;
      paintProducer();
      await loadProducerItems(runId);
    } catch (err) {
      if (runId !== navSeq) return;
      screen.innerHTML = errorCard(err);
    }
  }

  function paintProducer() {
    const pro = proState.pro;
    const links = (pro.extlinks || []).slice(0, 6).map(l =>
      '<a class="pill" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + icon('link') + esc(l.label || l.name || '') + '</a>').join('');
    screen.innerHTML = '<div class="tag-page">' +
      '<div class="tag-hero"><div class="d-top" style="padding-top:14px">' +
        '<button class="icon-btn" data-act="back">' + icon('arrowL') + '</button>' +
        '<button class="icon-btn" data-act="open-pro-vndb">' + icon('link') + '</button></div>' +
        '<h1 class="tag-title">' + esc(pro.name) + '</h1>' +
        (pro.original ? '<div class="d-alt">' + esc(pro.original) + '</div>' : '') +
        '<div class="d-pills" style="margin-top:8px">' +
          '<span class="pill hi">' + esc(proTypeLabel(pro.type)) + '</span>' +
          (pro.lang ? '<span class="pill ghost">' + esc(langName(pro.lang)) + '</span>' : '') +
        '</div>' +
        (pro.description ? '<div class="tag-desc clamped" id="pdesc" style="margin-top:12px">' + formatDesc(pro.description) + '</div>' +
          '<button class="more-btn" data-act="more-pdesc">' + esc(t('common.expand')) + '</button>' : '') +
        ((pro.aliases || []).length ? '<div style="margin-top:10px;font-size:11.5px;color:var(--ink-3)">' + esc(t('pro.aliases')) + esc(pro.aliases.slice(0, 6).join(' / ')) + '</div>' : '') +
        (links ? '<div class="tag-block" style="margin-top:14px"><h4>' + esc(t('pro.links')) + '</h4><div class="tags">' + links + '</div></div>' : '') +
      '</div>' +
      '<div class="section-head" style="padding-top:10px"><div class="section-title"><span class="dot"></span>' + esc(t('pro.sort_by_rating')) + '</div></div>' +
      '<div class="grid" id="proGrid">' + proState.items.map(v => cardHtml(v)).join('') + '</div>' +
      '<div class="loader" id="proLoader" hidden><span class="spin"></span>' + esc(t('common.loading')) + '</div>' +
      '<div id="proSentinel" style="height:1px"></div>' +
      '</div>';

    $('.tag-page').addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) return;
      if (act.dataset.act === 'back') back();
      if (act.dataset.act === 'open-pro-vndb') openExternal('https://vndb.org/' + proState.pro.id);
      if (act.dataset.act === 'more-pdesc') {
        const d = $('#pdesc');
        const clamped = d.classList.toggle('clamped');
        act.textContent = clamped ? t('common.expand') : t('common.collapse');
      }
    });
    syncLoadedImages();
  }

  /* 注意：vn 的 developer 过滤器必须写成 ['developer','=',['id','=','p8']] 嵌套形式 */
  function producerVnBody(page) {
    return {
      filters: ['developer', '=', ['id', '=', proState.id]],
      sort: 'rating', reverse: true, results: 24, page: page, fields: CARD_FIELDS,
    };
  }

  async function loadProducerItems(runId) {
    try {
      const data = await vnList(producerVnBody(1));
      if (runId !== navSeq) return;
      proState.items = data.results || [];
      proState.more = !!data.more;
      const grid = $('#proGrid');
      if (grid) grid.innerHTML = proState.items.length
        ? proState.items.map(v => cardHtml(v)).join('')
        : '<div class="empty" style="grid-column:1/-1"><h3>' + esc(t('common.none_desc')) + '</h3></div>';
      if (proState.more) observeSentinel(() => loadProducerMore(), '#proSentinel');
      syncLoadedImages();
    } catch (e) {
      const grid = $('#proGrid');
      if (grid) grid.innerHTML = '<div class="empty" style="grid-column:1/-1"><h3>' + esc(t('common.failed')) + '</h3><p>' + esc(e.message) + '</p></div>';
    }
  }

  async function loadProducerMore() {
    if (proState.loading || !proState.more) return;
    proState.loading = true;
    proState.page++;
    try {
      const data = await vnList(producerVnBody(proState.page));
      proState.more = !!data.more;
      proState.items = proState.items.concat(data.results || []);
      const grid = $('#proGrid');
      if (grid) grid.insertAdjacentHTML('beforeend', (data.results || []).map(v => cardHtml(v)).join(''));
      syncLoadedImages();
    } catch (e) {
      proState.page--;
    } finally {
      proState.loading = false;
    }
  }

  /* ---------------- 属性（性征）页 ---------------- */
  const TRAIT_FIELDS = 'id,name,aliases,description,group_id,group_name,applicable,sexual,char_count';
  const traitState = { id: '', trait: null, items: [], page: 1, more: true, loading: false };

  async function renderTrait(traitId) {
    const runId = ++navSeq;
    appEl.classList.add('is-detail');
    screen.innerHTML = '<div style="padding:16px"><div class="sk" style="height:90px;border-radius:24px"></div></div>' +
      '<div class="char-grid" id="traitGrid"></div>';
    try {
      const data = await apiCached('/trait', {
        filters: ['id', '=', traitId], results: 1, fields: TRAIT_FIELDS,
      }, { ttl: TTL.long });
      if (runId !== navSeq) return;
      const tr = (data.results || [])[0];
      if (!tr) { screen.innerHTML = errorCard(new Error(t('trait.not_found'))); return; }
      traitState.id = traitId;
      traitState.trait = tr;
      traitState.items = [];
      traitState.page = 1;
      traitState.more = true;
      paintTrait();
      await loadTraitItems(runId);
    } catch (err) {
      if (runId !== navSeq) return;
      screen.innerHTML = errorCard(err);
    }
  }

  function paintTrait() {
    const tr = traitState.trait;
    const group = tr.group_name ? '<button class="pill ghost" data-trait="' + esc(tr.group_id) + '">' +
      esc(tr.group_name) + '</button>' : '';
    screen.innerHTML = '<div class="tag-page">' +
      '<div class="tag-hero"><div class="d-top" style="padding-top:14px">' +
        '<button class="icon-btn" data-act="back">' + icon('arrowL') + '</button>' +
        '<button class="icon-btn" data-act="open-trait-vndb">' + icon('link') + '</button></div>' +
        '<h1 class="tag-title">' + esc(tr.name) + '</h1>' +
        '<div class="d-pills" style="margin-top:8px">' +
          group +
          (tr.sexual ? '<span class="pill hi">' + esc(t('trait.sexual')) + '</span>' : '') +
          '<span class="pill ghost">' + esc(t('trait.n_chars', { n: tr.char_count || 0 })) + '</span>' +
        '</div>' +
        (tr.description ? '<div class="tag-desc clamped" id="trdesc" style="margin-top:12px">' + formatDesc(tr.description) + '</div>' +
          '<button class="more-btn" data-act="more-trdesc">' + esc(t('common.expand')) + '</button>' : '') +
        ((tr.aliases || []).length ? '<div style="margin-top:10px;font-size:11.5px;color:var(--ink-3)">' + esc(t('trait.aliases')) + esc(tr.aliases.slice(0, 6).join(' / ')) + '</div>' : '') +
      '</div>' +
      '<div class="section-head" style="padding-top:10px"><div class="section-title"><span class="dot"></span>' +
        esc(t('trait.chars', { n: tr.char_count || 0 })) + '</div></div>' +
      '<div class="char-grid" id="traitGrid"></div>' +
      '<div class="loader" id="traitLoader" hidden><span class="spin"></span>' + esc(t('common.loading')) + '</div>' +
      '<div id="traitSentinel" style="height:1px"></div>' +
      '</div>';

    $('.tag-page').addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) return;
      if (act.dataset.act === 'back') back();
      if (act.dataset.act === 'open-trait-vndb') openExternal('https://vndb.org/' + traitState.trait.id);
      if (act.dataset.act === 'more-trdesc') {
        const d = $('#trdesc');
        const clamped = d.classList.toggle('clamped');
        act.textContent = clamped ? t('common.expand') : t('common.collapse');
      }
    });
    syncLoadedImages();
  }

  function traitCharBody(page) {
    return {
      filters: ['trait', '=', traitState.id],
      sort: 'name', reverse: false, results: 36, page: page,
      fields: 'id,name,image{url,sexual},vns{id,title,role}',
    };
  }

  function charTile(c) {
    const img = c.image && c.image.url ? c.image.url : '';
    const nsfw = isNsfw(c.image) ? ' nsfw' : '';
    const role = (c.vns || []).map(v => v.role).find(Boolean);
    return '<div class="char-tile" data-char="' + esc(c.id) + '">' +
      '<div class="char-tile-img' + nsfw + '" data-cover>' +
        (img ? '<img src="' + esc(img) + '" loading="eager" alt="">' : esc((c.name || '?').slice(0, 1))) +
      '</div>' +
      '<div class="char-tile-name">' + esc(c.name) + '</div>' +
      (role ? '<div class="char-tile-sub">' + esc(roleLabel(role)) + '</div>' : '') +
      '</div>';
  }

  async function loadTraitItems(runId) {
    try {
      const data = await apiCached('/character', traitCharBody(1), { ttl: TTL.list });
      if (runId !== navSeq) return;
      traitState.items = data.results || [];
      traitState.more = !!data.more;
      const grid = $('#traitGrid');
      if (grid) grid.innerHTML = traitState.items.length
        ? traitState.items.map(charTile).join('')
        : '<div class="empty" style="grid-column:1/-1"><h3>' + esc(t('common.no_items')) + '</h3></div>';
      if (traitState.more) observeSentinel(() => loadTraitMore(), '#traitSentinel');
      syncLoadedImages();
    } catch (e) {
      const grid = $('#traitGrid');
      if (grid) grid.innerHTML = '<div class="empty" style="grid-column:1/-1"><h3>' + esc(t('common.failed')) + '</h3><p>' + esc(e.message) + '</p></div>';
    }
  }

  async function loadTraitMore() {
    if (traitState.loading || !traitState.more) return;
    traitState.loading = true;
    traitState.page++;
    try {
      const data = await apiCached('/character', traitCharBody(traitState.page), { ttl: TTL.list });
      traitState.more = !!data.more;
      traitState.items = traitState.items.concat(data.results || []);
      const grid = $('#traitGrid');
      if (grid) grid.insertAdjacentHTML('beforeend', (data.results || []).map(charTile).join(''));
      syncLoadedImages();
    } catch (e) {
      traitState.page--;
    } finally {
      traitState.loading = false;
    }
  }


  /* ---------------- 标签页 ---------------- */
  const tagState = { id: '', tag: null, items: [], page: 1, more: true, loading: false };

  async function renderTag(tagId) {
    const runId = ++navSeq;
    appEl.classList.add('is-detail');
    screen.innerHTML = '<div style="padding:16px"><div class="sk" style="height:90px;border-radius:24px"></div></div>' +
      skeletonGrid(6);
    try {
      const data = await apiCached('/tag', { filters: ['id', '=', tagId], results: 1, fields: 'id,name,aliases,description,category,vn_count' }, { ttl: TTL.long });
      if (runId !== navSeq) return;
      const tag = (data.results || [])[0];
      if (!tag) { screen.innerHTML = errorCard(new Error(t('tag.not_found'))); return; }
      tagState.id = tagId;
      tagState.tag = tag;
      tagState.items = [];
      tagState.page = 1;
      tagState.more = true;
      paintTag();
      await loadTagItems(runId, true);
    } catch (err) {
      if (runId !== navSeq) return;
      screen.innerHTML = errorCard(err);
    }
  }

  function paintTag() {
    const tg = tagState.tag;
    const cat = t({ cont: 'cat.cont', ero: 'cat.ero', tech: 'cat.tech' }[tg.category] || 'cat.tag');
    screen.innerHTML = '<div class="tag-page">' +
      '<div class="tag-hero"><div class="d-top" style="padding-top:14px">' +
        '<button class="icon-btn" data-act="back">' + icon('arrowL') + '</button>' +
        '<button class="icon-btn" data-act="open-tag-vndb">' + icon('link') + '</button></div>' +
        '<h1 class="tag-title">' + esc(tg.name) + '</h1>' +
        '<div class="d-pills" style="margin-top:8px"><span class="pill hi">' + esc(cat) + '</span>' +
          '<span class="pill ghost">' + esc(t('tag.n_vns', { n: tg.vn_count || 0 })) + '</span></div>' +
        (tg.description ? '<div class="tag-desc clamped" id="tdesc" style="margin-top:12px">' + formatDesc(tg.description) + '</div>' +
          '<button class="more-btn" data-act="more-tdesc">' + esc(t('common.expand')) + '</button>' : '') +
        (tg.aliases && tg.aliases.length ? '<div style="margin-top:10px;font-size:11.5px;color:var(--ink-3)">' + esc(t('tag.aliases')) + esc(tg.aliases.slice(0, 5).join(' / ')) + '</div>' : '') +
      '</div>' +
      '<div class="section-head" style="padding-top:10px"><div class="section-title"><span class="dot"></span>' + esc(t('tag.sort_by_rating')) + '</div></div>' +
      '<div class="grid" id="tagGrid">' + tagState.items.map(v => cardHtml(v)).join('') + '</div>' +
      '<div class="loader" id="tagLoader" hidden><span class="spin"></span>' + esc(t('common.loading')) + '</div>' +
      '<div id="sentinel" style="height:1px"></div>' +
      '</div>';

    $('.tag-page').addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) return;
      if (act.dataset.act === 'back') back();
      if (act.dataset.act === 'open-tag-vndb') openExternal('https://vndb.org/' + tagState.tag.id);
      if (act.dataset.act === 'more-tdesc') {
        const d = $('#tdesc');
        const clamped = d.classList.toggle('clamped');
        act.textContent = clamped ? t('common.expand') : t('common.collapse');
      }
    });
  }

  async function loadTagItems(runId, reset) {
    try {
      const data = await vnList({
        filters: ['tag', '=', tagState.id],
        sort: 'rating',
        reverse: true,
        results: 24,
        page: 1,
        fields: CARD_FIELDS,
      });
      if (runId !== navSeq) return;
      tagState.items = data.results || [];
      tagState.more = !!data.more;
      const grid = $('#tagGrid');
      if (grid) grid.innerHTML = tagState.items.map(v => cardHtml(v)).join('');
      if (tagState.more) observeSentinel(() => loadTagMore());
    } catch (e) {
      const grid = $('#tagGrid');
      if (grid) grid.innerHTML = '<div class="empty"><h3>' + esc(t('common.failed')) + '</h3><p>' + esc(e.message) + '</p></div>';
    }
  }

  async function loadTagMore() {
    if (tagState.loading || !tagState.more) return;
    tagState.loading = true;
    tagState.page++;
    try {
      const data = await vnList({
        filters: ['tag', '=', tagState.id],
        sort: 'rating', reverse: true, results: 24, page: tagState.page, fields: CARD_FIELDS,
      });
      tagState.more = !!data.more;
      tagState.items = tagState.items.concat(data.results || []);
      const grid = $('#tagGrid');
      if (grid) grid.insertAdjacentHTML('beforeend', (data.results || []).map(v => cardHtml(v)).join(''));
    } catch (e) {
      tagState.page--;
    } finally {
      tagState.loading = false;
    }
  }

  /* ---------------- library ---------------- */
  const libState = { label: 0, items: [], page: 1, more: true, loading: false, labels: [], sort: 'added', reverse: true };
  const LIB_SORTS = [
    ['added', true, 'sort.added'],
    ['lastmod', true, 'sort.lastmod'],
    ['vote', true, 'sort.myvote'],
    ['rating', true, 'sort.rating'],
    ['released', true, 'sort.released'],
    ['title', false, 'sort.title'],
  ];
  const libSortName = () => {
    const hit = LIB_SORTS.find(s => s[0] === libState.sort);
    return t(hit ? hit[2] : 'sort.added');
  };

  function openLibSortSheet() {
    openSheet('<h2>' + esc(t('lib.sort_title')) + '</h2><div class="s-sub">' + esc(t('lib.sort_sub')) + '</div>' +
      '<div class="opt-row" style="margin-top:8px">' +
      LIB_SORTS.map(s => '<button class="opt' + (libState.sort === s[0] ? ' on' : '') +
        '" data-sort-key="' + s[0] + '" data-sort-rev="' + s[1] + '">' + esc(t(s[2])) + '</button>').join('') +
      '</div>', (root) => {
        root.addEventListener('click', (e) => {
          const b = e.target.closest('[data-sort-key]');
          if (!b) return;
          libState.sort = b.dataset.sortKey;
          libState.reverse = b.dataset.sortRev === 'true';
          closeSheet();
          libState.page = 1;
          loadLibraryItems(navSeq, true);
        });
      });
  }

  async function renderLibrary() {
    const runId = ++navSeq;
    appEl.classList.remove('is-detail');
    if (!state.token) { paintLogin(); return; }
    if (libState.items.length && state.user) { paintLibrary(); return; }

    screen.innerHTML = '<div style="padding:16px">' + skeletonGrid(3) + '</div>';
    try {
      if (!state.user) {
        state.user = await api('/authinfo', null, { token: state.token });
      }
      const labels = await apiCached('/ulist_labels?user=' + encodeURIComponent(state.user.id) + '&fields=count', null, { token: state.token, ttl: TTL.ulist });
      if (runId !== navSeq) return;
      libState.labels = (labels && labels.labels) || [];
      await loadLibraryItems(runId, true);
    } catch (err) {
      if (runId !== navSeq) return;
      if (err.status === 401) {
        state.token = '';
        state.user = null;
        try { localStorage.removeItem('vn.token'); } catch (e) {}
        paintLogin(t('login.token_invalid'));
      } else {
        screen.innerHTML = errorCard(err);
      }
    }
  }

  function paintLogin(error) {
    screen.innerHTML =
      '<div class="page-head"><div><h1 class="page-title">' + esc(t('nav.library')) + '</h1><div class="page-sub">' + esc(t('lib.sync_sub')) + '</div></div></div>' +
      '<div class="login-card">' +
        '<div class="lock">' + icon('lock') + '</div>' +
        '<h2>' + esc(t('login.title')) + '</h2>' +
        '<p>' + t('login.desc') + '</p>' +
        (error ? '<p style="color:#C2577B">' + esc(error) + '</p>' : '') +
        '<div class="field">' + icon('shield') +
          '<input id="tokenInput" type="password" autocomplete="off" spellcheck="false" placeholder="xxxx-xxxxx-xxxxx-…">' +
        '</div>' +
        '<button class="btn primary" data-act="login">' + esc(t('login.btn')) + '</button>' +
        '<div class="hint">' + t('login.hint') + '</div>' +
      '</div>';

    const input = $('#tokenInput');
    $('[data-act="login"]').addEventListener('click', async () => {
      const token = input.value.trim();
      if (!token) { toast(t('login.need_token')); return; }
      const btn = $('[data-act="login"]');
      btn.textContent = t('login.connecting');
      btn.disabled = true;
      try {
        const user = await api('/authinfo', null, { token });
        state.token = token;
        state.user = user;
        listState.clear();
        try { localStorage.setItem('vn.token', token); } catch (e) {}
        toast(t('login.ok', { name: user.username }));
        renderLibrary();
      } catch (err) {
        btn.textContent = t('login.btn');
        btn.disabled = false;
        toast(err.status === 401 ? t('login.invalid') : t('login.failed', { msg: err.message }));
      }
    });
    if (input) input.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('[data-act="login"]').click(); });
  }

  async function loadLibraryItems(runId, reset) {
    if (reset) { libState.items = []; libState.page = 1; libState.more = true; }
    const body = {
      user: state.user.id,
      results: 30,
      page: libState.page,
      sort: libState.sort,
      reverse: libState.reverse,
      fields: 'id,vote,started,finished,labels{id,label},vn{' + CARD_FIELDS + '}',
    };
    if (libState.label) body.filters = ['label', '=', libState.label];
    try {
      const data = await apiCached('/ulist', body, { token: state.token, ttl: TTL.ulist });
      if (runId !== navSeq) return;
      libState.items = reset ? (data.results || []) : libState.items.concat(data.results || []);
      libState.more = !!data.more;
      paintLibrary();
      if (!reset) {
        const grid = $('#libGrid');
        if (grid) grid.innerHTML = libraryCards(libState.items);
      }
    } catch (err) {
      if (runId !== navSeq) return;
      const el = $('#libBody');
      if (el) el.innerHTML = errorCard(err);
      else screen.innerHTML = errorCard(err);
    }
  }

  function libraryCards(items) {
    return items.map(it => {
      const v = it.vn || { id: it.id, title: it.id };
      const st = (it.labels || []).map(l => l.id).find(id => LIST_STATUS[id]);
      const stCls = st ? LIST_STATUS[st].cls : '';
      const stName = st ? esc(t(LIST_STATUS[st].label)) : '';
      const vote = it.vote ? (it.vote / 10).toFixed(1) : '';
      const land = isLand(v.image);
      /* 通关日期优先于开始日期，只显示一个，避免卡片太挤 */
      const dateTxt = it.finished ? vndbDateText(it.finished) : (it.started ? vndbDateText(it.started) : '');
      return '<article class="card" data-vn="' + esc(it.id) + '">' +
        '<div class="cover' + (land ? ' land' : '') + '" data-cover>' +
          '<div class="sk ph"></div>' +
          (v.image && v.image.url ? (land ? '<img class="bgfill" loading="eager" src="' + esc(v.image.url) + '" alt="" aria-hidden="true">' : '') +
            '<img class="fade" loading="eager" src="' + esc(v.image.url) + '" alt="">' : '') +
          (st ? '<span class="status-dot ' + stCls + '">' + stName + '</span>' : '') +
          (vote ? '<span class="vote-badge">' + vote + '</span>' : '') +
        '</div>' +
        '<h3 class="card-title">' + esc(titleOf(v)) + '</h3>' +
        (dateTxt ? '<div class="card-sub">' + esc(dateTxt) + '</div>' : '') +
        '</article>';
    }).join('');
  }

  function paintLibrary() {
    const uid = state.user ? state.user.id : '';
    const counts = new Map();
    libState.labels.forEach(l => counts.set(l.id, l.count || 0));
    const statusRow = [[0, t('lib.all')], [1, t('lib.stat_playing')], [2, t('lib.stat_finished')], [3, t('lib.paused')], [4, t('lib.dropped')], [5, t('lib.stat_planned')], [7, t('lib.stat_voted')]];

    screen.innerHTML =
      '<div class="user-head">' +
        '<div class="avatar">' + esc(String(state.user.username || 'U').slice(0, 1).toUpperCase()) + '</div>' +
        '<div><div class="u-name">' + esc(state.user.username) + '</div>' +
        '<div class="u-sub">' + esc(t('lib.connected', { id: uid })) + '</div></div>' +
        '<div class="u-act"><button class="icon-btn" data-act="logout" aria-label="' + esc(t('lib.logout')) + '">' + icon('x') + '</button></div>' +
      '</div>' +
      '<div class="stat-row">' +
        '<div class="stat"><div class="n">' + (counts.get(1) || 0) + '</div><div class="l">' + esc(t('lib.stat_playing')) + '</div></div>' +
        '<div class="stat"><div class="n">' + (counts.get(2) || 0) + '</div><div class="l">' + esc(t('lib.stat_finished')) + '</div></div>' +
        '<div class="stat"><div class="n">' + (counts.get(5) || 0) + '</div><div class="l">' + esc(t('lib.stat_planned')) + '</div></div>' +
        '<div class="stat"><div class="n">' + (counts.get(7) || 0) + '</div><div class="l">' + esc(t('lib.stat_voted')) + '</div></div>' +
      '</div>' +
      '<div class="chips" id="libChips" style="padding-top:14px">' +
        statusRow.map(s => '<button class="chip' + (libState.label === s[0] ? ' is-on' : '') + '" data-label="' + s[0] + '">' + s[1] + '</button>').join('') +
      '</div>' +
      '<div class="sort-row" id="libSort"><button class="sort-btn" data-act="lib-sort">' + icon('sliders') +
        esc(t('lib.sort_btn', { name: libSortName() })) + '</button></div>' +
      '<div id="libGrid" class="grid">' + libraryCards(libState.items) + '</div>' +
      '<div id="libBody"></div>' +
      '<div class="loader" id="libLoader" hidden><span class="spin"></span>' + esc(t('common.loading')) + '</div>' +
      '<div id="sentinel" style="height:1px"></div>';

    $('#libChips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-label]');
      if (!b) return;
      libState.label = Number(b.dataset.label);
      $$('.chip', $('#libChips')).forEach(x => x.classList.toggle('is-on', x === b));
      libState.page = 1;
      loadLibraryItems(navSeq, true);
    });

    $('#libSort').addEventListener('click', (e) => {
      if (e.target.closest('[data-act="lib-sort"]')) openLibSortSheet();
    });

    $('[data-act="logout"]').addEventListener('click', () => {
      state.token = '';
      state.user = null;
      listState.clear();
      try { localStorage.removeItem('vn.token'); } catch (e) {}
      libState.items = [];
      libState.labels = [];
      paintLogin();
      toast(t('lib.logged_out'));
    });

    if (libState.more) observeSentinel(loadLibraryMore);
  }

  async function loadLibraryMore() {
    if (libState.loading || !libState.more) return;
    libState.loading = true;
    libState.page++;
    const loader = $('#libLoader');
    if (loader) loader.hidden = false;
    try {
      const body = {
        user: state.user.id, results: 30, page: libState.page,
        sort: libState.sort, reverse: libState.reverse,
        fields: 'id,vote,started,finished,labels{id,label},vn{' + CARD_FIELDS + '}',
      };
      if (libState.label) body.filters = ['label', '=', libState.label];
      const data = await apiCached('/ulist', body, { token: state.token, ttl: TTL.ulist });
      libState.more = !!data.more;
      libState.items = libState.items.concat(data.results || []);
      const grid = $('#libGrid');
      if (grid) grid.insertAdjacentHTML('beforeend', libraryCards(data.results || []));
    } catch (e) {
      libState.page--;
      toast(t('common.more_failed'));
    } finally {
      libState.loading = false;
      const l = $('#libLoader');
      if (l) l.hidden = true;
    }
  }

  /* ---------------- settings ---------------- */
  function renderSettings() {
    appEl.classList.remove('is-detail');
    const s = state.settings;
    screen.innerHTML = '<div id="setRoot">' +
      '<div class="page-head"><div><h1 class="page-title">' + esc(t('me.title')) + '</h1><div class="page-sub">' + esc(t('me.sub')) + '</div></div></div>' +

      '<div class="set-group"><h3>' + esc(t('set.appearance')) + '</h3><div class="set-card">' +
        '<div class="set-row" data-act="pick-locale"><div class="set-ico">' + icon('grid') + '</div>' +
        '<div class="set-main"><div class="set-name">' + esc(t('set.language')) + '</div>' +
        '<div class="set-desc">' + esc(t('set.language_desc')) + '</div></div>' +
        '<div class="set-right"><span class="set-val">' + esc(t('set.lang.' + localeKey())) + '</span>' + icon('chevR') + '</div></div>' +
        '<div class="set-row"><div class="set-ico">' + icon('moon') + '</div><div class="set-main"><div class="set-name">' + esc(t('set.theme')) + '</div>' +
        '<div class="set-desc">' + esc(t('set.theme_desc')) + '</div></div>' +
        '<div class="seg" id="themeSeg">' +
          ['dark', 'light', 'system'].map(k =>
            '<button class="' + (s.theme === k ? 'on' : '') + '" data-theme="' + k + '">' + esc(t('set.theme.' + k)) + '</button>').join('') +
        '</div></div>' +
        '<div class="set-row" data-act="pick-title-lang"><div class="set-ico">' + icon('tag') + '</div>' +
        '<div class="set-main"><div class="set-name">' + esc(t('set.title_lang')) + '</div>' +
        '<div class="set-desc">' + esc(t('set.title_lang_desc', { name: titleLangName(s.titleLang) })) + '</div></div>' +
        '<div class="set-right">' + icon('chevR') + '</div></div>' +
      '</div></div>' +

      '<div class="set-group"><h3>' + esc(t('set.content')) + '</h3><div class="set-card">' +
        '<div class="set-row"><div class="set-ico">' + icon('shield') + '</div><div class="set-main"><div class="set-name">' + esc(t('set.blur')) + '</div>' +
        '<div class="set-desc">' + esc(t('set.blur_desc')) + '</div></div>' +
        '<button class="switch' + (s.blurAdult ? ' on' : '') + '" id="blurSwitch" aria-label="' + esc(t('set.blur')) + '"></button></div>' +
        '<div class="set-row"><div class="set-ico">' + icon('image') + '</div><div class="set-main"><div class="set-name">' + esc(t('set.quality')) + '</div>' +
        '<div class="set-desc">' + esc(t('set.quality_desc')) + '</div></div>' +
        '<div class="seg" id="qualitySeg">' +
          ['high', 'low'].map(k =>
            '<button class="' + (s.quality === k ? 'on' : '') + '" data-quality="' + k + '">' + esc(t('set.quality.' + k)) + '</button>').join('') +
        '</div></div>' +
      '</div></div>' +

      '<div class="set-group"><h3>' + esc(t('set.account')) + '</h3><div class="set-card">' +
        '<div class="set-row"><div class="set-ico">' + icon('user') + '</div><div class="set-main">' +
          '<div class="set-name">' + (state.user ? esc(state.user.username) : esc(t('set.not_logged_in'))) + '</div>' +
          '<div class="set-desc">' + esc(state.user ? t('set.connected') : t('set.login_desc')) + '</div></div>' +
          '<div class="set-right">' + (state.user
            ? '<button class="pill" data-act="logout">' + esc(t('set.logout')) + '</button>'
            : '<button class="pill" data-act="go-login">' + esc(t('set.login')) + '</button>') + '</div>' +
        '</div>' +
      '</div></div>' +

      '<div class="set-group"><h3>' + esc(t('set.data')) + '</h3><div class="set-card">' +
        '<div class="set-row"><div class="set-ico">' + icon('grid') + '</div><div class="set-main"><div class="set-name">' + esc(t('set.cache')) + '</div>' +
        '<div class="set-desc">' + esc(cacheDesc()) + '</div></div>' +
        '<button class="pill" data-act="clear-cache">' + esc(t('common.clear')) + '</button></div>' +
        '<div class="set-row"><div class="set-ico">' + icon('trash') + '</div><div class="set-main"><div class="set-name">' + esc(t('set.clear_local')) + '</div>' +
        '<div class="set-desc">' + esc(t('set.clear_local_desc')) + '</div></div>' +
        '<button class="pill" data-act="clear-data">' + esc(t('common.clear')) + '</button></div>' +
      '</div></div>' +

      '<div class="set-group"><h3>' + esc(t('set.about')) + '</h3><div class="set-card">' +
        '<div class="set-row"><div class="set-ico">' + icon('tag') + '</div><div class="set-main"><div class="set-name">' + esc(BUILD_TAG) + '</div>' +
        '<div class="set-desc">' + esc(t('set.about_desc')) + '</div></div></div>' +
        '<div class="set-row" data-act="open-vndb"><div class="set-ico">' + icon('link') + '</div><div class="set-main"><div class="set-name">' + esc(t('set.vndb_site')) + '</div>' +
        '<div class="set-desc">' + esc(t('set.vndb_site_desc')) + '</div></div>' +
        '<div class="set-right">' + icon('chevR') + '</div></div>' +
      '</div></div>' +
      '<div style="text-align:center;padding:26px 0 10px;font-size:11px;color:var(--ink-3)">Made for visual novel lovers</div>' +
      '</div>';

    $('#themeSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-theme]');
      if (!b) return;
      state.settings.theme = b.dataset.theme;
      saveJSON('vn.settings', state.settings);
      applyTheme();
      $$('#themeSeg button').forEach(x => x.classList.toggle('on', x === b));
    });
    $('#blurSwitch').addEventListener('click', (e) => {
      state.settings.blurAdult = !state.settings.blurAdult;
      saveJSON('vn.settings', state.settings);
      e.currentTarget.classList.toggle('on', state.settings.blurAdult);
    });
    $('#qualitySeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-quality]');
      if (!b) return;
      state.settings.quality = b.dataset.quality;
      saveJSON('vn.settings', state.settings);
      $$('#qualitySeg button').forEach(x => x.classList.toggle('on', x === b));
    });
    $('#setRoot').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      if (b.dataset.act === 'go-login') go('library');
      if (b.dataset.act === 'pick-locale') openLocaleSheet();
      if (b.dataset.act === 'pick-title-lang') openTitleLangSheet();
      if (b.dataset.act === 'open-vndb') openExternal('https://vndb.org');
      if (b.dataset.act === 'logout') {
        state.token = ''; state.user = null; listState.clear();
        try { localStorage.removeItem('vn.token'); } catch (err) {}
        toast(t('lib.logged_out'));
        renderSettings();
      }
      if (b.dataset.act === 'clear-cache') {
        clearApiCache();
        toast(t('set.cache_cleared'));
        renderSettings();
      }
      if (b.dataset.act === 'clear-data') {
        try {
          localStorage.removeItem('vn.recent');
          localStorage.removeItem('vn.searches');
          localStorage.removeItem('vn.settings');
        } catch (err) {}
        clearApiCache();
        state.recent = [];
        state.lastSearches = [];
        toast(t('set.data_cleared'));
      }
    });
  }

  function openTitleLangSheet() {
    const keys = Object.keys(TITLE_LANG_KEYS);
    openSheet('<h2>' + esc(t('set.title_lang')) + '</h2><div class="s-sub">' + esc(t('title.long_sub')) + '</div>' +
      '<div class="opt-row" style="margin-top:6px">' +
      keys.map(k => '<button class="opt' + (state.settings.titleLang === k ? ' on' : '') +
        '" data-set-lang="' + k + '">' + esc(titleLangName(k)) + '</button>').join('') +
      '</div>', (root) => {
        root.addEventListener('click', (e) => {
          const b = e.target.closest('[data-set-lang]');
          if (!b) return;
          state.settings.titleLang = b.dataset.setLang;
          saveJSON('vn.settings', state.settings);
          closeSheet();
          toast(t('title.set', { name: titleLangName(b.dataset.setLang) }));
          renderSettings();
        });
      });
  }

  const LOCALES = ['system', 'zh', 'en'];
  const localeKey = () => (LOCALES.indexOf(state.settings.locale) >= 0 ? state.settings.locale : 'system');

  function openLocaleSheet() {
    openSheet('<h2>' + esc(t('set.lang_sheet_title')) + '</h2><div class="s-sub">' + esc(t('set.lang_sheet_sub')) + '</div>' +
      '<div class="opt-row" style="margin-top:6px">' +
      LOCALES.map(k => '<button class="opt' + (localeKey() === k ? ' on' : '') +
        '" data-set-locale="' + k + '">' + esc(t('set.lang.' + k)) + '</button>').join('') +
      '</div>', (root) => {
        root.addEventListener('click', (e) => {
          const b = e.target.closest('[data-set-locale]');
          if (!b) return;
          state.settings.locale = b.dataset.setLocale;
          saveJSON('vn.settings', state.settings);
          closeSheet();
          applyI18n();
          renderSettings();
          toast(t('set.lang_set', { name: t('set.lang.' + b.dataset.setLocale) }));
        });
      });
  }

  function cacheDesc() {
    const s = cacheStats();
    if (!s.count) return t('set.cache_none');
    return t('set.cache_fmt', { n: s.count, kb: Math.max(1, Math.round(s.bytes / 1024)) });
  }

  function applyTheme() {
    const mode = state.settings.theme;
    const dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#050D17' : '#EEF3F8');
    try {
      if (window.AndroidApp && window.AndroidApp.setTheme) window.AndroidApp.setTheme(dark);
    } catch (e) { /* 浏览器里没有桥接 */ }
  }

  /* ---------------- routing ---------------- */
  let navSeq = 0;
  let currentRoute = '';
  const scrollPositions = new Map();
  const stack = [];
  let prevHash = null;
  let io = null;

  function observeSentinel(cb, selector) {
    if (io) io.disconnect();
    const target = selector ? document.querySelector(selector) : document.getElementById('sentinel');
    if (!target) return;
    io = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) cb();
    }, { root: screen, rootMargin: '600px 0px' });
    io.observe(target);
  }

  function go(route) {
    const target = '#/' + route;
    if (location.hash === target) {
      screen.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    location.hash = target;
  }
  function back() {
    if (stack.length >= 2) {
      const prev = stack[stack.length - 2];
      history.back();
      // 兼容：若 history 无条目（直接打开），回退到首页
      setTimeout(() => {
        if (location.hash === stack[stack.length - 1]) location.hash = prev;
      }, 250);
    } else {
      location.hash = '#/home';
    }
  }

  function applyI18n() {
    try { document.documentElement.lang = curLang() === 'en' ? 'en' : 'zh-CN'; } catch (e) {}
    const keys = { home: 'nav.home', calendar: 'nav.calendar', library: 'nav.library', settings: 'nav.me' };
    $$('.tab', tabbar).forEach(el => {
      const label = el.querySelector('.tab-label');
      const txt = t(keys[el.dataset.tab] || 'nav.home');
      if (label) label.textContent = txt;
      el.setAttribute('aria-label', txt);
    });
    try { document.title = t('app.title'); } catch (e) {}
  }

  function syncTabbar(name) {
    const isTab = ['home', 'calendar', 'library', 'settings'].includes(name);
    tabbar.hidden = !isTab;
    appEl.classList.toggle('is-detail', !isTab);
    appEl.classList.toggle('is-search', name === 'search');
    $$('.tab', tabbar).forEach(t => t.classList.toggle('is-on', t.dataset.tab === name));
    $$('.tab-ico[data-icon]', tabbar).forEach(el => {
      if (!el.firstChild) el.innerHTML = icon(el.dataset.icon);
    });
  }

  async function route() {
    const raw = (location.hash || '#/home').replace(/^#\/?/, '') || 'home';
    const parts = raw.split('/');
    const name = parts[0] || 'home';
    const param = parts[1] || '';

    if (currentRoute) scrollPositions.set(currentRoute, screen.scrollTop);
    if (io) { io.disconnect(); io = null; }
    currentRoute = raw;
    syncTabbar(name);
    closeSheet();

    const targetName = name === 'vn' ? 'detail' : name;
    screen.innerHTML = '';
    screen.scrollTop = scrollPositions.get(raw) || 0;

    if (name === 'home') await renderHome();
    else if (name === 'calendar') await renderCalendar();
    else if (name === 'library') await renderLibrary();
    else if (name === 'settings') renderSettings();
    else if (name === 'search') renderSearch();
    else if (name === 'vn') await renderDetail(param);
    else if (name === 'character') await renderCharacter(param);
    else if (name === 'tag') await renderTag(param);
    else if (name === 'producer') await renderProducer(param);
    else if (name === 'trait') await renderTrait(param);
    else { location.hash = '#/home'; return; }

    // 恢复滚动位置（在内容渲染后）
    const saved = scrollPositions.get(raw);
    if (saved) requestAnimationFrame(() => { screen.scrollTop = saved; });
    screen.classList.remove('fade-in');
    void screen.offsetWidth;
    screen.classList.add('fade-in');
  }

  window.addEventListener('hashchange', () => {
    const cur = location.hash;
    if (prevHash) {
      if (stack.length >= 2 && stack[stack.length - 2] === cur) stack.pop();
      else stack.push(cur);
    } else {
      stack.push(cur);
    }
    prevHash = cur;
    route();
  });

  /* ---------------- global click ---------------- */
  document.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-tab]');
    if (tab) { go(tab.dataset.tab); return; }

    const chipAct = e.target.closest('[data-act]');
    if (chipAct) {
      const act = chipAct.dataset.act;
      if (act === 'go-search') { go('search'); return; }
      if (act === 'retry') { route(); return; }
    }

    const cover = e.target.closest('[data-cover]');
    if (cover && cover.classList.contains('nsfw') && !cover.classList.contains('revealed')) {
      cover.classList.add('revealed');
      e.stopPropagation();
      return;
    }

    const charEl = e.target.closest('[data-char]');
    if (charEl) { go('character/' + charEl.dataset.char); return; }

    const tagEl = e.target.closest('[data-tag]');
    if (tagEl) { go('tag/' + tagEl.dataset.tag); return; }

    const proEl = e.target.closest('[data-pro]');
    if (proEl) { go('producer/' + proEl.dataset.pro); return; }

    const traitEl = e.target.closest('[data-trait]');
    if (traitEl) { go('trait/' + traitEl.dataset.trait); return; }

    const vnEl = e.target.closest('[data-vn]');
    if (vnEl) { go('vn/' + vnEl.dataset.vn); return; }
  });

  /* ---------------- init ---------------- */
  const BUILD_TAG = 'Shiori v0.1 · b125';
  applyI18n();
  applyTheme();
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (state.settings.theme === 'system') applyTheme();
    });
  }
  window.addEventListener('scroll', () => {}, { passive: true });

  // 静态资源与图片离线缓存
  if (navigator.serviceWorker && location.protocol.indexOf('http') === 0) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  // 首屏
  if (!location.hash) {
    history.replaceState(null, '', '#/home');
  }
  stack.push(location.hash);
  prevHash = location.hash;
  route();
})();
