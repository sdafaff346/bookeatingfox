// 책 먹는 여우 (Book-Eating Fox) — bookmarks, Ridi-style reading notes, chapters, search,
// stats, quote cards and export for SillyTavern chats. Vanilla JS, no dependencies.
// Storage keys keep the old 'st_bookshelf' name so data from v1 carries over.

const MODULE = 'st_bookshelf';
const META_KEY = 'st_bookshelf';

const DEFAULTS = Object.freeze({
    enabled: true,
    colors: ['#ffe066', '#8ce99a', '#74c0fc', '#f7a8c8'],
    showHighlights: true,
    hlSize: 'fit',            // v1.25.2: how tall the chat highlight is (HL_SIZES)
    hlAlpha: 42,              // v1.26: how strong the chat highlight colour is (%)
    colorNames: ['', '', '', ''],   // v1.26: what each highlight colour stands for ('' = the colour's own name)
    showMemoUnderline: true,
    showChapters: true,
    showRibbon: true,
    theme: 'auto',
    charsPerPage: 600,
    cardTheme: 'fox',
    cardLayout: null,     // card design (see CARD_LAYOUTS); null = take over the old cardTheme
    cardTints: {},
    cardRatio: '4:5',
    cardShow: null,
    cardFox: true,
    cardTransFirst: false,
    cardTransMode: 'block',     // 번역 배치: 'block' 한데 모아 · 'inter' 문단마다 번갈아
    cardMasks: '',        // (before v1.18) one list for every character — now only offered as a suggestion
    cardMasksBy: {},      // words hidden under tape, per character / group (comma separated)
    cardMaskTape: 0,      // tape colour (MASK_TAPES)
    cardMaskColor: '',    // v1.23 tape colour of one's own ('' = the tape's own)
    cardMaskStyleBy: {},  // v1.23 per character: { name: { tape, color } } — a different tape for one name
    cardSwapsBy: {},      // v1.24 per character: [{ from, to, on }] — words swapped on the card (조사 맞춤)
    cardStyle: null,      // v1.19 card look: font, size, line gap, align, highlight, background pattern
    cardCustom: null,     // v1.19 "내 색": { bg, fg, accent } — fg '' = picked from the background
    cardTab: 'design',    // v1.19 last open tab of the card editor
    cardPresets: [],      // v1.22 내 프리셋
    cardFavs: [],         // v1.26 starred designs (shown first)
    cardPhoto: null,      // v1.26 own picture behind the card: { url, tone, dim, blur, x, y } — url '' = none
    cardPhotos: [],       // v1.26 pictures added so far (paths on this SillyTavern)
    searchHidden: 'all',      // search: 'all' (hidden + shown) | 'shown' | 'hidden'
    dailyLine: true,      // today's line at the top of the panel
    dailyHidden: {},      // chat id → day it was dismissed
    bmSort: 'story',      // bookmarks: 'story' | 'mine'
    summaryTint: 0,
    resumeRead: true,         // v1.25: opening a chat offers to go back to where you were reading
    readAt: {},               // chat id → { m: message at the top of the view, at: when }
    farReader: true,          // far-away (not yet drawn) messages open in a reading window first
    panel: null,
    sheetH: 0.62,
});

// Original fox mascot (inline SVG, no external assets)
// Mascot: 책을 문 여우 (original art)
const FOX_SVG = `<svg class="stbs-fox" viewBox="0 0 64 64" aria-hidden="true"><path d="M9.8 7.2 Q10 3.8 13.2 5.3 L28.2 18.5 L11.4 28.2 Z" fill="#ec8a52"/><path d="M54.2 7.2 Q54 3.8 50.8 5.3 L35.8 18.5 L52.6 28.2 Z" fill="#ec8a52"/><path d="M13.1 11.6 Q13.2 9.4 15.1 10.4 L23.2 18.6 L14.5 23.7 Z" fill="#fbd9c6"/><path d="M50.9 11.6 Q50.8 9.4 48.9 10.4 L40.8 18.6 L49.5 23.7 Z" fill="#fbd9c6"/><path d="M6.8 29.5 C8.4 13.2 55.6 13.2 57.2 29.5 C58 38.5 49.5 45.8 35 52.4 Q32 54 29 52.4 C14.5 45.8 6 38.5 6.8 29.5 Z" fill="#ec8a52"/><path d="M8 32.2 C15.2 36.5 24.6 37.3 32 49 C39.4 37.3 48.8 36.5 56 32.2 C54.4 41.4 46.2 47.8 35 52.4 Q32 54 29 52.4 C17.8 47.8 9.6 41.4 8 32.2 Z" fill="#fff7ee"/><path d="M20 32.9 Q23.3 29 26.6 32.9" stroke="#3a2a22" stroke-width="2.45" fill="none" stroke-linecap="round"/><path d="M37.400000000000006 32.9 Q40.7 29 44 32.9" stroke="#3a2a22" stroke-width="2.45" fill="none" stroke-linecap="round"/><path d="M29.8 43.6 Q32 42.300000000000004 34.2 43.6 Q33.5 45.800000000000004 32 46.2 Q30.5 45.800000000000004 29.8 43.6 Z" fill="#3a2a22"/><g transform="translate(32 55.4) scale(0.94) translate(-32 -55) rotate(-6 32 55)"><path d="M19 50.5 Q25.5 48.5 32 51 Q38.5 48.5 45 50.5 L45 60 Q38.5 58 32 60.5 Q25.5 58 19 60 Z" fill="#8fb3a6"/><path d="M20.8 51.6 Q26 50.2 31.2 52.2 L31.2 58.6 Q26 57 20.8 58.3 Z" fill="#fffdf8"/><path d="M43.2 51.6 Q38 50.2 32.8 52.2 L32.8 58.6 Q38 57 43.2 58.3 Z" fill="#fffdf8"/></g></svg>`;

const APP_NAME = '책 먹는 여우';
const VERSION = '1.26.0';
const HL_SIZES = { slim: '얇게', fit: '글자에 맞게', full: '줄 사이까지 꽉 차게' };
const PANEL_THEMES = { auto: '자동 (SillyTavern 밝기에 맞춤)', night: '밤의 서재 (어둡게)', day: '아침 서재 (밝게)', st: 'SillyTavern 테마 색 그대로' };

/** 'auto' → pick day/night from SillyTavern's body text brightness. */
function resolvedTheme() {
    const t = settings().theme || 'auto';
    if (t !== 'auto') return t;
    const m = getComputedStyle(document.body).color.match(/\d+(\.\d+)?/g);
    if (!m) return 'night';
    const [r, g, b] = m.map(Number);
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    return lum < 0.5 ? 'day' : 'night';
}

function emptyState(title, sub = '', fox = true) {
    return `<div class="stbs-empty">${fox ? `<div class="stbs-empty-fox">${FOX_SVG}</div>` : ''}<p class="stbs-empty-title">${title}</p>${sub ? `<p class="stbs-empty-sub">${sub}</p>` : ''}</div>`;
}

const COLOR_NAMES = ['노랑', '초록', '파랑', '분홍'];
/** v1.26 the name given to a highlight colour, or the colour's own name. */
const ownColorName = (k) => String(settings().colorNames?.[k] ?? '').trim().slice(0, 12);
const colorName = (k) => ownColorName(k) || COLOR_NAMES[k] || '';
const HL_ALPHA = [15, 90];
const COLOR_EMOJI = ['🟨', '🟩', '🟦', '🟪'];

// Card designs: each is a layout (how the page is built) with a few colour sets (tints).
const CARD_COMMU = {
    light: { name: '밝게', commu: true, bg: ['#eef0f3', '#ffffff'], fg: '#1f2329', sub: '#7b828c', accent: '#ff6b3d', card: '#ffffff', line: '#e4e7eb', box: '#f5f6f8', best: '#fff0e8', up: '#ff6b3d', soft: '#ffe3d6' },
    dark: { name: '어둡게', commu: true, bg: ['#15171b', '#2a2e35'], fg: '#eceef1', sub: '#8d949e', accent: '#ff8a5c', card: '#1f2228', line: '#30343c', box: '#272b32', best: '#3a2a23', up: '#ff8a5c', soft: '#4a3128' },
};
const CARD_LAYOUTS = {
    underline: { name: '밑줄', mark: 'marker', tints: [
        { name: '하양', bg: '#fbfaf7', fg: '#26231f', sub: '#8a8378', line: '#e7e2d8', cover: '#e9e4da' },
        { name: '모래', bg: '#efe8db', fg: '#2b2620', sub: '#82776a', line: '#ddd3c2', cover: '#dcd2c0' },
        { name: '세이지', bg: '#e6ebe1', fg: '#1f2a1f', sub: '#6c7a68', line: '#cfd8c8', cover: '#cdd6c5' },
        { name: '밤', bg: '#1d1c21', fg: '#f1efeb', sub: '#a29fa8', line: '#34333a', cover: '#2e2d33', dark: true },
    ] },
    page: { name: '책 한 쪽', tints: [
        { name: '미색', bg: '#f5efe2', fg: '#2d2820', sub: '#958a76', line: '#e0d6c2' },
        { name: '하양', bg: '#fbfbf8', fg: '#262624', sub: '#96968f', line: '#e6e6e0' },
        { name: '세피아', bg: '#e8d9bd', fg: '#3a2c1a', sub: '#8a7350', line: '#d2bf9a' },
        { name: '밤', bg: '#211f1c', fg: '#ebe4d6', sub: '#958d80', line: '#38342e', dark: true },
    ] },
    minimal: { name: '미니멀', tints: [
        { name: '종이', bg: '#f7f5f0', fg: '#1f1e1c', sub: '#8c887f', mark: '#b9b2a4', line: '#d9d4c9' },
        { name: '그레이지', bg: '#e6e2da', fg: '#262522', sub: '#77736b', mark: '#a59f92', line: '#c9c3b7' },
        { name: '로즈', bg: '#f3e4e1', fg: '#3a2326', sub: '#94706f', mark: '#c98d8a', line: '#e3cbc7' },
        { name: '남색', bg: '#1c2436', fg: '#eef1f7', sub: '#99a3ba', mark: '#d7b46a', line: '#34405a', dark: true },
        { name: '먹', bg: '#141414', fg: '#f2f2f0', sub: '#8f8f8b', mark: '#c9a86a', line: '#2e2e2c', dark: true },
    ] },
    magazine: { name: '잡지', tints: [
        { name: '크림', bg: '#f3eee4', fg: '#161412', sub: '#7d766b', mark: '#c8452c', line: '#d9d1c2' },
        { name: '블루', bg: '#e9eef5', fg: '#121a2e', sub: '#69748a', mark: '#2747b8', line: '#cdd6e4' },
        { name: '올리브', bg: '#e6e4d3', fg: '#22251a', sub: '#717458', mark: '#6b7a2e', line: '#cfccb4' },
        { name: '블랙', bg: '#121212', fg: '#f5f2ea', sub: '#9a968c', mark: '#e9b949', line: '#2c2c2a', dark: true },
    ] },
    cover: { name: '문고본', tints: [
        { name: '오렌지', bg: '#e8743b', paper: '#f6f0e3', fg: '#221c16', sub: '#8a7f6e', mark: '#e8743b', band: '#fff8ee' },
        { name: '초록', bg: '#3c7a4d', paper: '#f4f1e6', fg: '#1d241d', sub: '#7d8574', mark: '#3c7a4d', band: '#f4fff6' },
        { name: '파랑', bg: '#2d5d9f', paper: '#f3f1ea', fg: '#1a1f2a', sub: '#7a8091', mark: '#2d5d9f', band: '#f2f7ff' },
        { name: '보라', bg: '#6b4e9b', paper: '#f5f1f6', fg: '#231d2b', sub: '#857a90', mark: '#6b4e9b', band: '#faf5ff' },
        { name: '빨강', bg: '#b8332d', paper: '#f6f0e6', fg: '#241a17', sub: '#8d7d72', mark: '#b8332d', band: '#fff4f0' },
    ] },
    letter: { name: '편지지', tints: [
        { name: '크림', bg: '#efe6d4', paper: '#fdf9f0', fg: '#2c2a33', sub: '#8a8173', rule: '#cfdcea', margin: '#ef9a9a', stamp: '#e8743b' },
        { name: '하늘', bg: '#d7e3ee', paper: '#f7fbff', fg: '#1f2a3a', sub: '#6f7f93', rule: '#c4d6ea', margin: '#9db8e0', stamp: '#4f7cc7' },
        { name: '분홍', bg: '#f3dbe0', paper: '#fff8f9', fg: '#3a2430', sub: '#9a7584', rule: '#f0cdd6', margin: '#e48aa3', stamp: '#d4587b' },
        { name: '연두', bg: '#dfe8d2', paper: '#fbfdf6', fg: '#26301f', sub: '#7b8a6c', rule: '#d3e3c4', margin: '#a9c98b', stamp: '#5f8f3e' },
    ] },
    diary: { name: '다이어리', mark: 'under', tints: [
        { name: '모눈', bg: '#e9e3d6', paper: '#fbfaf5', grid: '#dde6ee', fg: '#2a2a2e', sub: '#8a8780', ring: '#9aa3ad', tape: 3 },
        { name: '크라프트', bg: '#b99566', paper: '#ecdcbc', grid: '#dcc59c', fg: '#33281a', sub: '#86704f', ring: '#6f5a3c', tape: 0 },
        { name: '라벤더', bg: '#d9d3ea', paper: '#fbfaff', grid: '#e4e0f3', fg: '#2a2638', sub: '#8681a0', ring: '#a39dbb', tape: 1 },
        { name: '밤', bg: '#16181d', paper: '#23262d', grid: '#30343c', fg: '#eceae4', sub: '#9a9aa2', ring: '#5c616b', tape: 2, dark: true },
    ] },
    polaroid: { name: '폴라로이드', tints: [
        { name: '코르크', bg: '#c9a57a', bg2: '#b88f62', frame: '#fbfaf6', fg: '#2a241d', sub: '#8a7f70', ink: '#2a241d', tape: 1 },
        { name: '리넨', bg: '#e9e4da', bg2: '#ddd6c8', frame: '#ffffff', fg: '#2a2722', sub: '#8c8579', ink: '#2a2722', tape: 2 },
        { name: '밤', bg: '#23252b', bg2: '#1a1b20', frame: '#f4f2ec', fg: '#f1efe9', sub: '#a3a1a8', ink: '#2a2722', tape: 3, dark: true },
    ] },
    memo: { name: '메모지', tints: [
        { name: '노랑', bg: '#e7e2d9', note: '#ffe97f', fold: '#f2d65a', fg: '#2f2a14', sub: '#7d7140', tape: 0 },
        { name: '분홍', bg: '#dfe6ea', note: '#ffc6d3', fold: '#f3a9ba', fg: '#3a1f27', sub: '#8d5a67', tape: 2 },
        { name: '하늘', bg: '#efe7da', note: '#cfe4ff', fold: '#aecdf3', fg: '#17283d', sub: '#53698a', tape: 1 },
        { name: '민트', bg: '#2d3238', note: '#bdebd6', fold: '#9bd8bd', fg: '#16362a', sub: '#4d7b69', tape: 3, darkBg: true },
    ] },
    ticket: { name: '영화표', tints: [
        { name: '레드', bg: '#b8332d', paper: '#f6efe1', fg: '#2a201a', sub: '#8b7d6c', mark: '#b8332d' },
        { name: '네이비', bg: '#1d2742', paper: '#f3f0e6', fg: '#1b2033', sub: '#7c7f8c', mark: '#b8913a' },
        { name: '민트', bg: '#2f6f62', paper: '#eef5ef', fg: '#17312a', sub: '#6d8a80', mark: '#2f6f62' },
        { name: '핑크', bg: '#e58fa6', paper: '#fff4f6', fg: '#3a1d27', sub: '#9b7381', mark: '#c2456a' },
    ] },
    receipt: { name: '영수증', tints: [
        { name: '하양', bg: '#d9d4cb', paper: '#fbfaf6', fg: '#2b2b2b', sub: '#7c7a76', mark: '#2b2b2b' },
        { name: '분홍', bg: '#f2c9cf', paper: '#fffafb', fg: '#3a2430', sub: '#97707f', mark: '#d4587b' },
        { name: '하늘', bg: '#c7d9ea', paper: '#fbfdff', fg: '#1d2a3a', sub: '#6d7f93', mark: '#3f6fb5' },
        { name: '밤', bg: '#23262d', paper: '#f4f1e8', fg: '#262626', sub: '#7a776f', mark: '#262626', darkBg: true },
    ] },
    glass: { name: '유리', tints: [
        { name: '노을', g: ['#ff9a8b', '#ff6a88', '#ffd36e', '#f6c1ff'], fg: '#2a1a22', sub: '#6e4b58', panel: 'rgba(255,255,255,.34)', edge: 'rgba(255,255,255,.7)', mark: '#ff6a88' },
        { name: '라벤더', g: ['#c3b1e1', '#f7c5d8', '#a8c0ff', '#fbe3e8'], fg: '#2a2340', sub: '#6d6488', panel: 'rgba(255,255,255,.36)', edge: 'rgba(255,255,255,.75)', mark: '#8a6cd6' },
        { name: '복숭아', g: ['#ffd1b3', '#ffb199', '#ffe5d0', '#f9c5d1'], fg: '#3a2219', sub: '#8a6355', panel: 'rgba(255,255,255,.38)', edge: 'rgba(255,255,255,.75)', mark: '#f08a5d' },
        { name: '바다', g: ['#43cea2', '#185a9d', '#7ad7f0', '#2b7bb9'], fg: '#ffffff', sub: '#dff3ff', panel: 'rgba(255,255,255,.16)', edge: 'rgba(255,255,255,.45)', mark: '#9ff3d9', dark: true },
        { name: '새벽', g: ['#0f2027', '#2c5364', '#7f5a83', '#203a43'], fg: '#f3f1ff', sub: '#b9b5d6', panel: 'rgba(255,255,255,.10)', edge: 'rgba(255,255,255,.32)', mark: '#c9a7ff', dark: true },
    ] },
    lock: { name: '잠금화면', tints: [
        { name: '노을', g: ['#2b3a67', '#b56576', '#e56b6f'], fg: '#ffffff', card: 'rgba(255,255,255,.80)', ink: '#1d1d22', sub: '#5d5d66', dark: true },
        { name: '새벽', g: ['#141e30', '#243b55', '#3d5a80'], fg: '#ffffff', card: 'rgba(255,255,255,.80)', ink: '#1d1d22', sub: '#5d5d66', dark: true },
        { name: '숲', g: ['#134e5e', '#3f8f6b', '#71b280'], fg: '#ffffff', card: 'rgba(255,255,255,.80)', ink: '#1d1d22', sub: '#5d5d66', dark: true },
        { name: '벚꽃', g: ['#ee9ca7', '#f6c1cc', '#ffdde1'], fg: '#ffffff', card: 'rgba(255,255,255,.82)', ink: '#2a1c22', sub: '#7a5c66', dark: true },
        { name: '어둠', g: ['#000000', '#1c1c1e', '#2c2c2e'], fg: '#ffffff', card: 'rgba(44,44,46,.86)', ink: '#f2f2f7', sub: '#a1a1a8', dark: true, darkCard: true },
    ] },
    subtitle: { name: '자막', tints: [
        { name: '검정', veil: '0,0,0', fg: '#ffffff', tr: '#f2d479', sub: '#d6d6d6' },
        { name: '남색', veil: '10,16,38', fg: '#ffffff', tr: '#a9c4ff', sub: '#c3cbe0' },
        { name: '세피아', veil: '38,22,8', fg: '#fff8ee', tr: '#f6c48f', sub: '#e0cdb6' },
    ] },
    chat: { name: '말풍선', tints: [
        { name: '하늘', bg: '#bacee0', bar: '#a9c0d6', bubble: '#ffffff', me: '#fff27a', fg: '#1b1f24', sub: '#55636f', pill: 'rgba(31,35,40,.10)', tr: '#f4f7fa' },
        { name: '복숭아', bg: '#f6e1d6', bar: '#efd2c3', bubble: '#ffffff', me: '#ffd0b5', fg: '#2a1f1a', sub: '#80675a', pill: 'rgba(42,31,26,.09)', tr: '#fcf4ef' },
        { name: '라벤더', bg: '#dcd6f0', bar: '#cec6ea', bubble: '#ffffff', me: '#c9b8ff', fg: '#211d30', sub: '#6b6488', pill: 'rgba(33,29,48,.09)', tr: '#f6f4fd' },
        { name: '밤', bg: '#16191e', bar: '#1f242b', bubble: '#2c3239', me: '#3d5a80', fg: '#eceef1', sub: '#8d949e', pill: 'rgba(255,255,255,.09)', tr: '#232930', dark: true },
    ] },
    poster: { name: '포스터', tints: [
        { name: '여우', bg: '#e8743b', fg: '#2a1408', sub: '#6a3214', mark: '#fff1e4' },
        { name: '숲', bg: '#26332a', fg: '#eef0e6', sub: '#a9b8a2', mark: '#e8913f', dark: true },
        { name: '밤하늘', bg: '#1b2140', fg: '#eef0ff', sub: '#9aa3d4', mark: '#f2cf6c', dark: true },
        { name: '먹', bg: '#161616', fg: '#f4f4f4', sub: '#9a9a9a', mark: '#e5533d', dark: true },
        { name: '장미', bg: '#f4cbd3', fg: '#4b1f2a', sub: '#8c4e61', mark: '#c94a68' },
        { name: '민트', bg: '#cfeee2', fg: '#16392f', sub: '#4a7d6f', mark: '#2b9a77' },
        { name: '레몬', bg: '#f3e27a', fg: '#2c2608', sub: '#6e6324', mark: '#2c2608' },
        { name: '라벤더', bg: '#d9cff5', fg: '#251d45', sub: '#615691', mark: '#5b45c2' },
    ] },
    // v1.21
    manuscript: { name: '원고지', tints: [
        { name: '빨강 칸', bg: '#d8cdb9', paper: '#fcf9f2', grid: '#e8a698', fg: '#2a2520', sub: '#8b8173' },
        { name: '초록 칸', bg: '#cdd5c4', paper: '#fafbf5', grid: '#9fc6a6', fg: '#1f2a22', sub: '#77836f' },
        { name: '파랑 칸', bg: '#c8d1dd', paper: '#f9fbfe', grid: '#a6b9de', fg: '#1d2533', sub: '#76808f' },
        { name: '밤', bg: '#1b1c20', paper: '#f3efe6', grid: '#d99a83', fg: '#2a2520', sub: '#8b8173', darkBg: true },
    ] },
    typewriter: { name: '타자기', tints: [
        { name: '호두나무', bg: '#4a3628', paper: '#f7f1e3', fg: '#2a2622', sub: '#8d8474', mark: '#a8382c', line: '#c9bfae', clip: '#b9bcc2', darkBg: true },
        { name: '리넨', bg: '#cfc6b8', paper: '#fdfbf6', fg: '#24231f', sub: '#8c887f', mark: '#33508a', line: '#d4d0c6', clip: '#9ea3ab' },
        { name: '빛바랜', bg: '#2f2a26', paper: '#eadcbc', fg: '#2f2617', sub: '#86724f', mark: '#7d2f1f', line: '#cdb98d', clip: '#c7a96b', darkBg: true },
        { name: '장밋빛', bg: '#e6cfcf', paper: '#fff8f6', fg: '#3b2a2c', sub: '#9e8285', mark: '#b2475e', line: '#ecd8d6', clip: '#d9b2b8' },
    ] },
    music: { name: '음악 가사', tints: [
        { name: '새벽', g: ['#2b3a67', '#3e2f63', '#1b1d33'], dark: true },
        { name: '노을', g: ['#ee9b6d', '#b9516d', '#4b2b55'], dark: true },
        { name: '숲', g: ['#3f6b58', '#2b4a42', '#162420'], dark: true },
        { name: '라일락', g: ['#a38bd1', '#6c5a9e', '#2e2647'], dark: true },
        { name: '모노', g: ['#4a4a4a', '#2a2a2a', '#111111'], dark: true },
    ] },
    night: { name: '밤하늘', tints: [
        { name: '한밤', g: ['#070b1f', '#131c45', '#2b2f66', '#4a3b72'], fg: '#f6f3ff', sub: '#c3c3e6', moon: '#fbe8b5', hill: '#090b1a', dark: true },
        { name: '보랏빛', g: ['#120a24', '#2f1c55', '#6b3d86', '#b46a95'], fg: '#fff6fb', sub: '#e3c9e6', moon: '#ffe3ef', hill: '#120a1f', dark: true },
        { name: '여명', g: ['#101b3d', '#2f3f78', '#8d6aa8', '#f2a58e'], fg: '#fffaf5', sub: '#f1dcd8', moon: '#fff3d1', hill: '#1d1730', dark: true },
        { name: '오로라', g: ['#030d17', '#0b2a3a', '#14566a', '#3b9a85'], fg: '#f0fffb', sub: '#bde6dc', moon: '#e3fff6', hill: '#02080d', dark: true },
    ] },
    sns: { name: 'SNS 게시물', tints: [
        { name: '하양', bg: '#eef1f5', card: '#ffffff', fg: '#14171a', sub: '#6e7781', mark: '#3b82f6', bloom: '#a78bfa', line: '#e9edf1' },
        { name: '크림', bg: '#f4ece0', card: '#fffdf9', fg: '#2a221a', sub: '#8d8172', mark: '#e0702e', bloom: '#f2b880', line: '#efe7da' },
        { name: '로즈', bg: '#f6e4e8', card: '#fffafb', fg: '#33212a', sub: '#9a7d88', mark: '#e0567f', bloom: '#f6a6c1', line: '#f3e4e9' },
        { name: '다크', bg: '#0b0c0f', card: '#17191e', fg: '#eceef0', sub: '#8e97a1', mark: '#5b9bff', bloom: '#9b7bff', line: '#2a2e35', dark: true },
    ] },
    // v1.23 — palettes picked on harmony templates (analogous / complementary hues in OKLCH, one accent
    // against quiet neutrals) and checked for 4.5:1 text contrast
    arch: { name: '아치', tints: [
        { name: '테라코타', bg: '#c4785c', paper: '#f8efe4', fg: '#2e231d', sub: '#8d7768', mark: '#c4785c', wallInk: '#fff3ea' },
        { name: '세이지', bg: '#8ea48a', paper: '#f4f2ea', fg: '#1f2a20', sub: '#727c6c', mark: '#6c8a67', wallInk: '#f6faf2' },
        { name: '더스티 블루', bg: '#7f94b3', paper: '#f3f3f1', fg: '#1d2533', sub: '#6f7889', mark: '#5c78a3', wallInk: '#f4f7fc' },
        { name: '버건디', bg: '#5e2530', paper: '#f6ebe6', fg: '#2c1a1d', sub: '#8a6c70', mark: '#a54a5a', wallInk: '#f3dfe2', darkBg: true },
        { name: '모래', bg: '#e4d5bd', paper: '#fcf8f1', fg: '#2b251c', sub: '#8a7e6c', mark: '#b98a4e', wallInk: '#6f6250' },
    ] },
    poem: { name: '시집', tints: [
        { name: '아이보리', bg: '#f8f4ea', fg: '#25221d', sub: '#8b8477', mark: '#b5864a' },
        { name: '회색 종이', bg: '#e9e8e4', fg: '#22252a', sub: '#767a80', mark: '#5b6f8c' },
        { name: '연분홍', bg: '#f6e9e6', fg: '#33242a', sub: '#94787f', mark: '#c26f83' },
        { name: '먹', bg: '#17171a', fg: '#efede8', sub: '#9a978f', mark: '#cfae6e', dark: true },
    ] },
    film: { name: '필름', tints: [
        { name: '클래식', bg: '#141210', hole: '#2c2824', paper: '#f3ecdc', fg: '#26201a', sub: '#8a7e6c', mark: '#e09a3c', date: '#e2702f', dark: true },
        { name: '시네마', bg: '#0f1522', hole: '#253048', paper: '#eef0f2', fg: '#1b2230', sub: '#737c8c', mark: '#7aa6e8', date: '#d35b4a', dark: true },
        { name: '세피아', bg: '#2a1d14', hole: '#4a3627', paper: '#ead9bb', fg: '#33261a', sub: '#85704f', mark: '#d6a25a', date: '#b4532a', dark: true },
        { name: '네거티브', bg: '#6b3b1f', hole: '#8e5530', paper: '#faf6ef', fg: '#2a2420', sub: '#857b70', mark: '#ffcf9a', date: '#c9542c', dark: true },
    ] },
    libcard: { name: '대출 카드', tints: [
        { name: '크림', bg: '#b9a07c', paper: '#f7f0df', fg: '#2a2620', sub: '#857c6c', mark: '#3e5e9a', rule: '#c9d3e3', stamp: '#c0392b' },
        { name: '민트', bg: '#5f7f74', paper: '#eef4ee', fg: '#1d2a25', sub: '#6d8079', mark: '#2f7a62', rule: '#c4dccf', stamp: '#b34a3a', darkBg: true },
        { name: '분홍', bg: '#d9b1b4', paper: '#fdf3f2', fg: '#342326', sub: '#957b7f', mark: '#b5485f', rule: '#efd0d4', stamp: '#5a4fa3' },
        { name: '밤', bg: '#1d1f24', paper: '#ece6d6', fg: '#26231d', sub: '#7d7566', mark: '#7a5c2e', rule: '#d6ccb6', stamp: '#b33a3a', darkBg: true },
    ] },
    swiss: { name: '그리드', tints: [
        { name: '빨강', bg: '#f2f0eb', fg: '#141414', sub: '#6d6a64', mark: '#e0412b' },
        { name: '파랑', bg: '#eef0f3', fg: '#10141c', sub: '#646b77', mark: '#2453d6' },
        { name: '노랑', bg: '#121212', fg: '#f4f2ec', sub: '#a09d96', mark: '#f2c230', dark: true },
        { name: '초록', bg: '#e9ece4', fg: '#141a14', sub: '#667060', mark: '#1f8a4c' },
        { name: '분홍', bg: '#fbf1f2', fg: '#24161a', sub: '#8c7479', mark: '#ef5d8a' },
    ] },
    postcard: { name: '엽서', tints: [
        { name: '항공', bg: '#cfd8e2', paper: '#fbf9f3', fg: '#21252c', sub: '#7d838c', mark: '#d0423b', mark2: '#2d5aa8', rule: '#d8dde4' },
        { name: '크라프트', bg: '#8b7154', paper: '#e8d8b9', fg: '#30261a', sub: '#7d6a4e', mark: '#a24a2c', mark2: '#e8d8b9', rule: '#cdb991', darkBg: true },
        { name: '민트', bg: '#d9e9e1', paper: '#fbfdfb', fg: '#1d2c26', sub: '#728a80', mark: '#2f8a6a', mark2: '#f1b24a', rule: '#d6e5dd' },
        { name: '라일락', bg: '#ddd5ec', paper: '#fdfbff', fg: '#272236', sub: '#857e98', mark: '#7a5fc0', mark2: '#f19ab0', rule: '#e4def0' },
    ] },
    commu: { name: '커뮤 반응', tints: [CARD_COMMU.light, CARD_COMMU.dark] },
};
// cards made before v1.14 remember an old theme name
const OLD_CARD_THEMES = { fox: ['poster', 0], forest: ['poster', 1], night: ['poster', 2], ink: ['poster', 3], rose: ['poster', 4], mint: ['poster', 5], paper: ['page', 0], commu: ['commu', 0], commuDark: ['commu', 1] };
const CARD_RATIOS = { '4:5': 1350, '1:1': 1080, '9:16': 1920 };

// Reaction pools for the community card (picked with a seed, so a card looks the same each time)
const COMMU_TITLES = ['이 대사 뭐냐 진짜', '오늘자 명대사 박제함', '와 이 장면 미쳤다', '이거 보고 잠 다 깸', '나만 이 대사에 치였냐',
    '이 대사 몇 번째 보는지 모름', '하 이 장면 진짜…', '명대사 공유함 다들 봐줘', '방금 읽은 거 실화냐', '이 대사 때문에 못 잠'];
const COMMU_COMMENTS = ['ㅁㅊ 이거 실화냐', '아 이 대사 때문에 밤새 정주행함', '소름 돋았어 진짜…', '저장 완료 ㅠㅠ', '{who} 진짜 미쳤다',
    '이 장면 몇 번을 돌려보는 건지', '여기서 울었음 아무도 안 물어봤지만', '캡처해서 배경화면 함', '와 문장 맛집이네', '나만 심장 떨어졌냐',
    '이건 박제해야 됨', '읽다가 소리 지름', 'ㄹㅇ 인생 대사', '이 대사 하나로 3일 버팀', '{who} 이러는 거 반칙 아니냐', '숨 참고 읽음',
    '와 이건 못 참지', '여기서부터 미쳐 돌아감', '이 맛에 롤플 함', '책으로 내주세요 제발'];
const COMMU_NICKS = ['익명의 여우', '책먹는여우', '새벽감성', '정주행러', '명대사수집가', '문장덕후', '롤플중독', '눈물버튼', '야행성 독자', '오늘도과몰입'];

function seeded(seed) {
    let a = (Number(seed) >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function commuDefaults(seed, who) {
    const r = seeded(seed);
    const pick = (arr, used) => { let k; do k = Math.floor(r() * arr.length); while (used.has(k) && used.size < arr.length); used.add(k); return arr[k]; };
    const used = new Set();
    const name = who || '얘';
    const comments = [0, 1, 2].map(() => pick(COMMU_COMMENTS, used).replace('{who}', name));
    return { title: COMMU_TITLES[Math.floor(r() * COMMU_TITLES.length)], comments };
}

const STOPWORDS = new Set(('그리고 그런데 하지만 그래서 그러나 그러면 그렇게 이렇게 저렇게 그냥 정말 너무 조금 아주 다시 지금 이제 여기 거기 저기 ' +
    '그는 그녀 그녀는 그녀의 그의 그가 그녀가 나는 내가 너는 네가 우리 우리는 당신 당신은 당신의 자신 자신의 ' +
    '있는 있다 있었다 없는 없다 했다 하는 하고 하며 했고 했던 되는 된다 것이 것을 것은 것도 그것 이것 저것 ' +
    '수 있 것 등 더 좀 잘 왜 뭐 어떻게 무슨 모든 같은 같이 한번 순간 듯 듯이 채 때 때문에 위해 ' +
    'the and a an to of in on at for is are was were be been it its this that with as by from or but not you your he she his her they them i me my we our').split(/\s+/));

// ---------------------------------------------------------------- helpers

// SillyTavern.getContext() builds a fresh object with hundreds of fields on every call. Loops over a long
// chat call it thousands of times, so keep one for the rest of the current task (cleared right after).
let ctxMemo = null;
const ctx = () => {
    if (!ctxMemo) { ctxMemo = SillyTavern.getContext(); queueMicrotask(() => { ctxMemo = null; }); }
    return ctxMemo;
};
const $id = (id) => document.getElementById(id);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function hash(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36) + str.length.toString(36);
}

/** Raw message markdown -> plain text for snippets/search/stats. Same text → same answer, so remember it. */
const plainMemo = new Map();
function plain(mes) {
    if (typeof mes === 'string' && mes.length > 40) {
        let v = plainMemo.get(mes);
        if (v === undefined) {
            if (plainMemo.size > 6000) plainMemo.clear();
            v = plainNow(mes);
            plainMemo.set(mes, v);
        }
        return v;
    }
    return plainNow(mes);
}
function plainNow(mes) {
    return String(mes ?? '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/^[ \t]*(#{1,6}|>+)[ \t]+/gm, '')
        .replace(/[*_~`]+/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function clip(s, n) {
    s = String(s ?? '');
    return s.length > n ? s.slice(0, n) + '…' : s;
}

function fmtDate(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    if (isNaN(d)) return '';
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

function debounce(fn, ms) {
    let t;
    return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

function download(filename, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const CARD_FAIL_MSG = '카드 그림을 만들지 못했어요. 글이 아주 길면 크기를 4:5나 9:16으로 바꾸거나, 길이 자동에서 여러 장으로 나눠 저장해 보세요.';

/** Canvas → PNG file. Tells the user when the picture could not be made (too big for the phone's memory). */
function saveCanvasPng(canvas, filename) {
    canvas.toBlob((b) => {
        if (b) download(filename, b);
        else toastr.warning(CARD_FAIL_MSG, '', { timeOut: 6000 });
    }, 'image/png');
}

/**
 * Canvas → clipboard image. The copy must start right inside the tap (iPhone Safari refuses it later),
 * so the picture is handed over as a promise that the browser waits for.
 */
function copyCanvasImage(canvas) {
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
        toastr.warning('이 브라우저에서는 이미지 복사가 안 돼요. PNG로 저장을 써 주세요.');
        return;
    }
    const png = new Promise((res, rej) => canvas.toBlob(b => (b ? res(b) : rej(new Error('blob'))), 'image/png'));
    png.catch(() => { });
    let item;
    try { item = new ClipboardItem({ 'image/png': png }); }
    catch { item = null; }
    const write = item
        ? navigator.clipboard.write([item])
        : png.then(b => navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]));   // very old browsers: no promise inside
    write.then(() => toastr.success('이미지를 복사했어요.'), async () => {
        const made = await png.then(() => true, () => false);
        toastr.warning(made ? '이 브라우저에서는 이미지 복사가 안 돼요. PNG로 저장을 써 주세요.' : CARD_FAIL_MSG, '', { timeOut: 6000 });
    });
}

function safeFileName(s) {
    return String(s || 'chat').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80);
}

// ---------------------------------------------------------------- settings

function settings() {
    const { extensionSettings } = ctx();
    if (!extensionSettings[MODULE]) extensionSettings[MODULE] = structuredClone(DEFAULTS);
    const s = extensionSettings[MODULE];
    for (const k of Object.keys(DEFAULTS)) {
        if (!Object.hasOwn(s, k)) s[k] = structuredClone(DEFAULTS[k]);
    }
    return s;
}

function saveSettings() {
    ctx().saveSettingsDebounced();
}

function applyColorVars() {
    const s = settings();
    const root = document.documentElement;
    s.colors.forEach((c, i) => root.style.setProperty(`--stbs-c${i}`, c));
    root.dataset.stbsHl = Object.hasOwn(HL_SIZES, s.hlSize) ? s.hlSize : 'fit';
    s.hlAlpha = Math.max(HL_ALPHA[0], Math.min(HL_ALPHA[1], Math.round(Number(s.hlAlpha) || DEFAULTS.hlAlpha)));
    root.style.setProperty('--stbs-hl-a', `${s.hlAlpha}%`);
}

// ---------------------------------------------------------------- chat data

function hasChat() {
    const c = ctx();
    return !!c.getCurrentChatId?.() && Array.isArray(c.chat);
}

/** Per-chat storage (chatMetadata). Never cache the returned object across chats. */
function data() {
    const meta = ctx().chatMetadata;
    if (!meta) return { bookmarks: [], notes: [], chapters: [], scrapbooks: [], trash: [], review: { rating: 0, text: '' } };
    if (!meta[META_KEY] || typeof meta[META_KEY] !== 'object') {
        meta[META_KEY] = { v: 1, bookmarks: [], notes: [], chapters: [] };
    }
    const d = meta[META_KEY];
    for (const k of ['bookmarks', 'notes', 'chapters', 'scrapbooks', 'trash']) if (!Array.isArray(d[k])) d[k] = [];
    if (!d.review || typeof d.review !== 'object') d.review = { rating: 0, text: '' };
    return d;
}

function persist() {
    const c = ctx();
    if (!hasChat()) return;
    (c.saveMetadata || c.saveMetadataDebounced)?.call(c);
}

const msg = (i) => ctx().chat?.[i];
/** Message the user hid (👁 hide / /hide): is_system without being one of SillyTavern's own notices. */
const isHiddenMes = (m) => !!m?.is_system && !m.extra?.type && !Array.isArray(m.extra?.tool_invocations);
/** Quick Reply / slash-command output: /comment (e.g. QR analysis results) and /sys narrator messages. */
const QR_TYPES = new Set(['comment', 'narrator']);
const isQrMes = (m) => QR_TYPES.has(m?.extra?.type);
/** SillyTavern's own system notices (help, welcome, tool calls…) — never searched. */
const isRealSystem = (m) => !!m?.is_system && !isHiddenMes(m) && !isQrMes(m);

/** Message source → searchable text: no <style>/<script> code, folded <details> bodies included. */
function searchText(src) {
    return plain(String(src ?? '').replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, ' ')).replace(/(^|\s)#{1,6}\s+/g, '$1');
}
/** Text that sits inside folded <details> (summary excluded), for the "접힌 내용" badge. */
function foldedText(src) {
    const out = [];
    String(src ?? '').replace(/<details\b[^>]*>([\s\S]*?)<\/details>/gi, (_, body) => { out.push(body.replace(/<summary\b[\s\S]*?<\/summary>/i, ' ')); return ''; });
    return out.length ? searchText(out.join(' ')).toLowerCase() : '';
}
const sigAt = (i) => hash(String(msg(i)?.mes ?? ''));
/** Where an item sits: its message's fingerprint, plus the one before it (survives a swipe/regenerate of the message itself). */
const anchorOf = (i) => ({ sig: sigAt(i), psig: i > 0 ? sigAt(i - 1) : '' });
/** The swipe a highlight was made on (only for messages that have swipes). */
const swipeOf = (i) => { const m = msg(i); return Array.isArray(m?.swipes) && m.swipes.length > 1 && Number.isInteger(m.swipe_id) ? m.swipe_id : undefined; };
/** False while another swipe of the note's message is shown. */
const onItsSwipe = (n) => n.swipe == null || (msg(n.mesId)?.swipe_id ?? 0) === n.swipe;
const speaker = (i) => {
    const m = msg(i);
    if (!m) return '';
    return m.name || (m.is_user ? ctx().name1 : ctx().name2) || '';
};

/** Re-anchor items whose message moved (e.g. after a deletion). */
function reconcile() {
    if (!hasChat()) return false;
    const d = data();
    const chat = ctx().chat;
    let changed = false;
    const sigCache = new Map();
    const sig = (i) => {
        if (!sigCache.has(i)) sigCache.set(i, sigAt(i));
        return sigCache.get(i);
    };
    const prevSig = (j) => (j > 0 ? sig(j - 1) : '');
    for (const item of [...d.bookmarks, ...d.notes, ...d.chapters]) {
        if (!item.sig) { Object.assign(item, anchorOf(item.mesId)); changed = true; continue; }
        if (item.mesId < chat.length && sig(item.mesId) === item.sig) {
            const ps = prevSig(item.mesId);
            if (item.psig !== ps) { item.psig = ps; changed = true; }
            continue;
        }
        let moved = false;
        for (let dist = 1; dist <= 80 && !moved; dist++) {
            const cand = [item.mesId - dist, item.mesId + dist].find(j => j >= 0 && j < chat.length && sig(j) === item.sig);
            if (cand !== undefined) { item.mesId = cand; moved = true; }
        }
        // The message itself changed (swipe, regenerate, edit we didn't see): find it by the message before it.
        if (!moved && item.psig) {
            const here = item.mesId < chat.length && prevSig(item.mesId) === item.psig;
            for (let dist = 0; dist <= 80 && !moved && !here; dist++) {
                const cand = [item.mesId - dist, item.mesId + dist].find(j => j > 0 && j < chat.length && prevSig(j) === item.psig);
                if (cand !== undefined) { item.mesId = cand; moved = true; }
            }
            if (moved || here) { item.sig = sig(item.mesId); moved = true; }
        }
        if (moved) changed = true;
        if (item.mesId >= chat.length) { item.mesId = Math.max(0, chat.length - 1); changed = true; }
    }
    if (changed) persist();
    return changed;
}

function sortedChapters() {
    return [...data().chapters].sort((a, b) => a.mesId - b.mesId);
}

/** Chapter info for a message index: {num, title, mesId} or prologue. */
function chapterOf(i, chapters = sortedChapters()) {
    let found = null;
    let num = 0;
    chapters.forEach((c, k) => { if (c.mesId <= i) { found = c; num = k + 1; } });
    if (!found) return { num: 0, title: '프롤로그', id: '__prologue', mesId: 0 };
    return { num, title: found.title, id: found.id, mesId: found.mesId };
}

function chapterLabel(ch) {
    return ch.num ? `${ch.num}장. ${ch.title}` : ch.title;
}

function bookmarkAt(i) {
    return data().bookmarks.find(b => b.mesId === i);
}

// ---------------------------------------------------------------- DOM text ranges

function mesTextEl(i) {
    return document.querySelector(`#chat .mes[mesid="${i}"] .mes_text`);
}

function offsetIn(root, node, offset) {
    const r = document.createRange();
    r.setStart(root, 0);
    r.setEnd(node, offset);
    return r.toString().length;
}

const BLOCK_TAGS = /^(P|DIV|LI|UL|OL|DL|DT|DD|BLOCKQUOTE|H[1-6]|PRE|TABLE|TR|DETAILS|SUMMARY|SECTION|ARTICLE|HEADER|FOOTER|FIGURE|FIGCAPTION|HR)$/;
const SKIP_TAGS = /^(STYLE|SCRIPT|TEMPLATE|NOSCRIPT)$/;

/**
 * The text between [start,end) (textContent coordinates) as it *looks* in the chat:
 * <br> becomes a line break, paragraphs/blocks become a blank line, source-code whitespace is collapsed.
 */
function formattedRange(root, start, end) {
    let pos = 0, out = '';
    const inRange = () => pos > start && pos < end;
    const brk = (s) => { if (inRange()) out += s; };
    const walk = (node) => {
        for (let c = node.firstChild; c; c = c.nextSibling) {
            if (c.nodeType === 3) {
                const t = c.data, a = Math.max(start, pos), b = Math.min(end, pos + t.length);
                if (b > a) out += t.slice(a - pos, b - pos).replace(/[\t\r\n\f ]+/g, ' ');
                pos += t.length;
            } else if (c.nodeType === 1) {
                if (SKIP_TAGS.test(c.nodeName)) { pos += c.textContent.length; continue; }
                if (c.nodeName === 'BR') { brk('\n'); continue; }
                const block = BLOCK_TAGS.test(c.nodeName);
                if (block) brk('\n\n');
                walk(c);
                if (block) brk('\n\n');
            }
        }
    };
    walk(root);
    return out
        .replace(/[ \u00a0]*\n[ \u00a0]*/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/ {2,}/g, ' ')
        .trim();
}

/** Message source → readable text that keeps line breaks and paragraphs. */
function plainKeep(mes) {
    return String(mes ?? '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|li|blockquote|h[1-6])>/gi, '\n\n')
        .replace(/<[^>]*>/g, '')
        .replace(/^[ \t]*(#{1,6}|>+)[ \t]+/gm, '')
        .replace(/[*_~`]+/g, '')
        .replace(/[ \t]+/g, ' ')
        .replace(/ *\n */g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

/** What a note shows: the formatted text (keeps the chat's paragraphs) or the raw quote for old notes. */
function noteText(n) {
    if (!n) return '';
    if (n.start == null) return plainKeep(msg(n.mesId)?.mes);
    return n.text || n.quote;
}

function unwrapMarks(root) {
    const marks = root.querySelectorAll('mark.stbs-hl');
    if (!marks.length) return;
    marks.forEach(m => m.replaceWith(...m.childNodes));
    root.normalize();
}

/** Wrap text between [start,end) (textContent coordinates) in <mark> elements. */
function wrapRange(root, start, end, make) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const targets = [];
    let pos = 0;
    let node;
    while ((node = walker.nextNode())) {
        const len = node.data.length;
        const s = Math.max(start, pos);
        const e = Math.min(end, pos + len);
        if (s < e) targets.push([node, s - pos, e - pos]);
        pos += len;
        if (pos >= end) break;
    }
    for (const [n, s, e] of targets) {
        if (!n.data.slice(s, e).trim()) continue;
        let mid = n;
        if (s > 0) mid = n.splitText(s);
        if (e - s < mid.data.length) mid.splitText(e - s);
        const mark = make();
        mid.parentNode.insertBefore(mark, mid);
        mark.appendChild(mid);
    }
}

function findNearest(text, quote, around) {
    if (!quote) return -1;
    let best = -1;
    let bestDist = Infinity;
    let idx = text.indexOf(quote);
    while (idx !== -1) {
        const dist = Math.abs(idx - around);
        if (dist < bestDist) { best = idx; bestDist = dist; }
        idx = text.indexOf(quote, idx + 1);
    }
    return best;
}

const staleNotes = new Set();

// ---------------------------------------------------------------- chat decoration

function decorateMessage(i) {
    const s = settings();
    const mesEl = document.querySelector(`#chat .mes[mesid="${i}"]`);
    if (!mesEl) return;
    ensureMesButtons(mesEl);
    const on = s.enabled && hasChat();
    mesEl.classList.toggle('stbs-bm', on && s.showRibbon && !!bookmarkAt(i));

    const textEl = mesEl.querySelector('.mes_text');
    if (!textEl || mesEl.querySelector('.edit_textarea')) return;
    unwrapMarks(textEl);
    if (!on) return;

    const notes = data().notes.filter(n => n.mesId === i && n.start != null && onItsSwipe(n));
    if (!notes.length) return;
    const text = textEl.textContent;
    let dirty = false;
    for (const n of notes) {
        let start = n.start;
        if (text.slice(n.start, n.end) !== n.quote) {
            start = findNearest(text, n.quote, n.start);
            if (start === -1) { staleNotes.add(n.id); continue; }
            n.start = start;
            n.end = start + n.quote.length;
            dirty = true;
        }
        staleNotes.delete(n.id);
        const fmt = formattedRange(textEl, n.start, n.end);
        if (fmt && fmt !== (n.text || n.quote)) { if (fmt === n.quote) delete n.text; else n.text = fmt; dirty = true; }
        const colored = n.color != null;
        if (colored && !s.showHighlights) continue;
        if (!colored && !s.showMemoUnderline) continue;
        wrapRange(textEl, n.start, n.end, () => {
            const m = document.createElement('mark');
            m.className = 'stbs-hl' + (colored ? ` stbs-c${n.color}` : ' stbs-ul') + (n.memo ? ' stbs-has-memo' : '');
            m.dataset.note = n.id;
            if (n.memo) m.title = n.memo;
            return m;
        });
    }
    if (dirty) persist();
}

function decorateChapters() {
    const s = settings();
    const want = s.enabled && s.showChapters && hasChat() ? sortedChapters() : [];
    const old = document.querySelectorAll('#chat .stbs-chapter-div');
    if (!want.length) { old.forEach(e => e.remove()); return; }
    // one pass over the drawn messages instead of one search per chapter (thousands of messages after a far jump)
    const wanted = new Set(want.map(c => c.mesId));
    const els = new Map();
    for (const el of document.querySelectorAll('#chat .mes[mesid]')) {
        const i = Number(el.getAttribute('mesid'));
        if (wanted.has(i)) els.set(i, el);
    }
    const keep = new Set();
    want.forEach((c, k) => {
        const mesEl = els.get(c.mesId);
        if (!mesEl) return;
        const tag = `${k + 1}|${c.title}`;
        const prev = mesEl.previousElementSibling;
        // already in place and unchanged: leave it (no flicker, no work for other extensions' observers)
        if (prev?.classList.contains('stbs-chapter-div') && prev.dataset.chapter === c.id && prev.dataset.tag === tag && !keep.has(prev)) { keep.add(prev); return; }
        const div = document.createElement('div');
        div.className = 'stbs-chapter-div';
        div.dataset.chapter = c.id;
        div.dataset.tag = tag;
        div.innerHTML = `<span class="stbs-chapter-line"></span><span class="stbs-chapter-title"><span class="stbs-ch-num">${k + 1}장</span>${esc(c.title)}</span><span class="stbs-chapter-line"></span>`;
        mesEl.parentNode.insertBefore(div, mesEl);
        keep.add(div);
    });
    old.forEach(e => { if (!keep.has(e)) e.remove(); });
}

/**
 * Highlights for messages far off screen are drawn when they come near (a far jump can draw thousands
 * of messages at once — painting hundreds of highlights then only made the wait longer).
 */
const DECORATE_NOW_MAX = 40;
let decoObserver = null;
function decorateLater(el) {
    if (!decoObserver) {
        decoObserver = new IntersectionObserver((entries) => {
            for (const en of entries) {
                if (!en.isIntersecting) continue;
                decoObserver.unobserve(en.target);
                if (!en.target.isConnected) continue;
                const i = Number(en.target.getAttribute('mesid'));
                if (!isNaN(i)) decorateMessage(i);
            }
        }, { root: $id('chat'), rootMargin: '1500px 0px' });
    }
    decoObserver.observe(el);
}
function stopDecorateLater() {
    decoObserver?.disconnect();
    decoObserver = null;
}

function decorateAll() {
    decorateChapters();
    // Only messages that have (or had) highlights need the full text pass; the rest just get their
    // buttons and ribbon. Loading hundreds of old messages at once stays light.
    const s = settings();
    const on = s.enabled && hasChat();
    const d = on ? data() : null;
    const withNotes = new Set(on ? d.notes.filter(n => n.start != null).map(n => n.mesId) : []);
    const marked = new Set(on ? d.bookmarks.map(b => b.mesId) : []);
    const todo = [];
    document.querySelectorAll('#chat .mes[mesid]').forEach(el => {
        const i = Number(el.getAttribute('mesid'));
        if (withNotes.has(i) || el.querySelector('mark.stbs-hl')) { todo.push(el); return; }
        ensureMesButtons(el);
        el.classList.toggle('stbs-bm', on && s.showRibbon && marked.has(i));
    });
    if (todo.length <= DECORATE_NOW_MAX) { todo.forEach(el => decorateMessage(Number(el.getAttribute('mesid')))); return; }
    // many: the ones on screen now, the rest as you scroll to them
    // (no measuring here: that would force the browser to lay out thousands of new messages right now)
    stopDecorateLater();
    for (const el of todo) {
        const i = Number(el.getAttribute('mesid'));
        ensureMesButtons(el);
        el.classList.toggle('stbs-bm', on && s.showRibbon && marked.has(i));
        decorateLater(el);
    }
}

const MES_BUTTONS = `
<div class="mes_button stbs-mes-btn fa-solid fa-book-bookmark" data-stbs="bookmark" title="책갈피"></div>
<div class="mes_button stbs-mes-btn fa-solid fa-book-open" data-stbs="chapter" title="여기서 새 챕터"></div>
<div class="mes_button stbs-mes-btn fa-solid fa-note-sticky" data-stbs="memo" title="메시지에 메모"></div>
<div class="mes_button stbs-mes-btn fa-solid fa-quote-left" data-stbs="card" title="명대사 카드"></div>`;

function ensureMesButtons(root) {
    const holder = root.querySelector('.extraMesButtons');
    if (holder && !holder.querySelector('.stbs-mes-btn')) holder.insertAdjacentHTML('afterbegin', MES_BUTTONS);
}

// ---------------------------------------------------------------- navigation

let showMoreFn = null;
let stScript = null;
import('../../../../script.js').then(m => { stScript = m; showMoreFn = m.showMoreMessages ?? null; }).catch(() => { });

/**
 * Make sure message i is drawn. Loads all older messages in one go, but never waits for other
 * extensions: SillyTavern only finishes "show more" after every MORE_MESSAGES_LOADED listener is done,
 * and one slow (or stuck) listener would freeze the jump forever. So we start the load and simply
 * watch for the element to appear, with a hard time limit.
 */
async function ensureRendered(i, { timeout = 60000 } = {}) {
    const sel = () => document.querySelector(`#chat .mes[mesid="${i}"]`);
    if (sel()) return sel();
    const t0 = Date.now();
    const waitFor = async (until) => {
        while (Date.now() < until) {
            const el = sel();
            if (el) return el;
            await sleep(150);
        }
        return sel();
    };
    const first = Number(document.querySelector('#chat .mes[mesid]')?.getAttribute('mesid'));
    if (showMoreFn && Number.isFinite(first) && first > i) {
        await nextFrame();
        let settled = false;
        Promise.resolve().then(() => showMoreFn(first - i + 3)).catch(() => { }).finally(() => { settled = true; });
        // the messages are inserted synchronously at the start of showMoreMessages; listeners run after
        const el = await (async () => {
            while (Date.now() - t0 < timeout) {
                const found = sel();
                if (found) return found;
                if (settled) return null; // finished without drawing it → fall back below
                await sleep(150);
            }
            return null;
        })();
        if (el) return el;
    }
    // fallback: press "Show more" step by step
    while (Date.now() - t0 < timeout) {
        const el = sel();
        if (el) return el;
        const btn = document.getElementById('show_more_messages');
        if (!btn) return null;
        btn.click();
        const got = await waitFor(Date.now() + 1500);
        if (got) return got;
    }
    return null;
}

const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));

let releaseHold = null;
let releaseGuard = null;

/** Last jump, step by step — shown by `/bookfox debug` so a failing jump on someone's own setup can be explained. */
let jumpLog = null;
function logStep(msg) {
    if (!jumpLog) return;
    jumpLog.steps.push(`${String(Date.now() - jumpLog.t0).padStart(6)}ms ${msg}`);
    if (jumpLog.steps.length > 80) jumpLog.steps.splice(40, 1);
}
/** Which code (outside this extension) tried to scroll the chat. */
function callerHint() {
    const lines = String(new Error().stack || '').split('\n').slice(2);
    const skip = /SillyTavern-BookFox|stbs|jquery/i;
    const hit = lines.find(l => /https?:|\.js/.test(l) && !skip.test(l)) || lines.find(l => /https?:|\.js/.test(l)) || '';
    return hit.trim().replace(/^at\s+/, '').replace(/https?:\/\/[^/]+\//, '').slice(0, 120);
}

/**
 * The element to show for a jump, looked up fresh every time: other extensions (Tavern Helper…) may
 * re-render a message after it appears, replacing its contents with a new, closed <details>.
 */
/** Has a box on screen (not display:none, not inside something hidden — e.g. the text Tavern Helper hides
 *  when it draws the whole message as a frontend, or a code block it replaced with a frame). */
function isDrawn(n) {
    if (!n?.isConnected) return false;
    if (typeof n.checkVisibility === 'function' && !n.checkVisibility()) return false;
    const r = n.getBoundingClientRect();
    return n.getClientRects().length > 0 && (r.width > 0 || r.height > 0);
}
/** The nearest element (from n up to the message) that is actually drawn. */
function drawnIn(n, el) {
    for (let x = n; x && x !== el && el.contains(x); x = x.parentElement) if (isDrawn(x)) return x;
    return el;
}

function jumpTarget(i, noteId, q) {
    const el = document.querySelector(`#chat .mes[mesid="${i}"]`);
    if (!el) return null;
    if (noteId) { const mk = el.querySelector(`mark[data-note="${noteId}"]`); return mk ? drawnIn(mk, el) : el; }
    if (!q) return el;
    // search hit inside a folded <details> (QR answers, collapsible replies) → unfold just that one
    const folds = [...el.querySelectorAll('.mes_text details')].filter(d => d.textContent.toLowerCase().includes(q));
    const inner = folds.find(d => !folds.some(o => o !== d && d.contains(o)));
    if (!inner) return el;
    for (let d = inner; d && el.contains(d); d = d.parentElement?.closest('details')) if (!d.open) d.open = true;
    return drawnIn(inner, el);
}

/** The element that actually scrolls the chat (normally #chat; some themes scroll a parent instead). */
function chatScroller(target) {
    const chat = $id('chat');
    const scrolls = (n) => { const o = getComputedStyle(n).overflowY; return (o === 'auto' || o === 'scroll' || o === 'overlay') && n.scrollHeight > n.clientHeight + 4; };
    if (chat && scrolls(chat)) return chat;
    for (let n = (target || chat)?.parentElement; n && n !== document.body; n = n.parentElement) if (scrolls(n)) return n;
    return document.scrollingElement || document.documentElement;
}

const NATIVE_SCROLL_TOP = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');

/**
 * While we are bringing a message into view, the chat's scroll position belongs to us: other code
 * (SillyTavern's "scroll to bottom", theme or Tavern Helper scripts, frontends inside messages…) that
 * tries to move it is ignored. Only the user's own wheel / touch / keys (and new messages) end this.
 * Returns { get, set } that bypass the block, for our own scrolling.
 */
function guardScroller(sc) {
    releaseGuard?.();
    const get = () => NATIVE_SCROLL_TOP.get.call(sc);
    let expect = get();
    const set = (v) => { NATIVE_SCROLL_TOP.set.call(sc, v); expect = get(); };
    const note = (how) => {
        if (!jumpLog) return;
        jumpLog.blocked++;
        if (jumpLog.who.length < 15) jumpLog.who.push(how);
    };
    const block = (how) => () => note(`${how} ← ${callerHint()}`);
    try {
        Object.defineProperty(sc, 'scrollTop', { configurable: true, get, set: block('scrollTop') });
        for (const m of ['scrollTo', 'scroll', 'scrollBy']) Object.defineProperty(sc, m, { configurable: true, writable: true, value: block(m) });
    } catch { /* ignore */ }
    const nativeSiv = Element.prototype.scrollIntoView;
    const blockSiv = block('scrollIntoView');
    const patchedSiv = function (...a) { if (sc.contains(this) && this !== sc) { blockSiv(); return; } return nativeSiv.apply(this, a); };
    Element.prototype.scrollIntoView = patchedSiv;

    // The user's own hand, anywhere in the chat — including inside frontend frames (their events never
    // bubble out of the iframe, so each frame's document is listened to separately).
    const USER_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const hooked = new Map(); // frame window → document
    const hookFrames = () => {
        for (const f of sc.getElementsByTagName('iframe')) {
            let w, d;
            try { w = f.contentWindow; d = f.contentDocument; } catch { continue; }
            if (!w || !d || hooked.get(w) === d) continue;
            hooked.set(w, d);
            for (const ev of USER_EVENTS) d.addEventListener(ev, onUser, { capture: true, passive: true });
        }
    };

    // Anything else that still moves the chat natively (focus() on an input in a frontend, a frame's
    // scrollIntoView, the browser restoring focus when a window closes…) is put right back. A long run
    // of such moves means a hand we can't see (e.g. a video embed from another site) → let go.
    let odd = [];
    // A touch / wheel / key only counts as "the user took over" if the chat then really moves — a stray
    // event (a tap on a message, a synthetic event from another extension) must not make us let go.
    let userUntil = 0, userLogged = false;
    const userActive = () => performance.now() < userUntil;
    const onScroll = () => {
        const cur = get();
        if (Math.abs(cur - expect) <= 2) return;
        if (userActive()) { expect = cur; releaseHold?.('user scroll'); release('user scroll'); return; }
        const maxTop = sc.scrollHeight - sc.clientHeight;
        if (cur < expect && cur >= maxTop - 2) { expect = cur; return; } // content below shrank
        const now = performance.now();
        odd = odd.filter(t => now - t < 800); odd.push(now);
        if (odd.length > 6) { releaseHold?.('user (unseen)'); release('user (unseen)'); return; }
        const ae = document.activeElement;
        note(`native scroll ${Math.round(cur - expect)}px (focus: ${ae ? ae.tagName.toLowerCase() + (ae.id ? '#' + ae.id : '') : '-'})`);
        NATIVE_SCROLL_TOP.set.call(sc, expect);
    };
    sc.addEventListener('scroll', onScroll, { passive: true });

    let done = false;
    const release = (why = '') => {
        if (done) return;
        done = true;
        for (const m of ['scrollTop', 'scrollTo', 'scroll', 'scrollBy']) { try { delete sc[m]; } catch { /* ignore */ } }
        if (Element.prototype.scrollIntoView === patchedSiv) Element.prototype.scrollIntoView = nativeSiv;
        sc.removeEventListener('scroll', onScroll);
        for (const ev of ['wheel', 'touchstart', 'pointerdown']) sc.removeEventListener(ev, onUser);
        window.removeEventListener('keydown', onKey, true);
        for (const d of hooked.values()) for (const ev of USER_EVENTS) { try { d.removeEventListener(ev, onUser, true); } catch { /* frame gone */ } }
        hooked.clear();
        clearTimeout(timer); clearInterval(frameTimer);
        if (releaseGuard === release) releaseGuard = null;
        logStep(`scroll guard released${why ? ` (${why})` : ''}`);
    };
    const onUser = () => {
        userUntil = performance.now() + 1500;
        if (!userLogged) { userLogged = true; logStep('your hand on the chat — letting go as soon as it moves'); }
    };
    const onKey = (e) => { if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) onUser(); };
    for (const ev of ['wheel', 'touchstart', 'pointerdown']) sc.addEventListener(ev, onUser, { passive: true });
    window.addEventListener('keydown', onKey, true);
    hookFrames();
    const frameTimer = setInterval(hookFrames, 400); // frames load lazily as they come into view
    let timer = setTimeout(() => { releaseHold?.('timeout'); release('timeout'); }, 60000);
    const extend = (ms) => { clearTimeout(timer); timer = setTimeout(() => { releaseHold?.('timeout'); release('timeout'); }, ms); };
    releaseGuard = release;
    return { sc, get, set, release, userActive, extend };
}

/**
 * Bring the target into view, then keep it there until the chat has been calm for a while.
 * Old messages that were just loaded keep changing for seconds (frontend iframes resizing, other
 * extensions re-rendering…), which would otherwise pull the view away. If the message disappears
 * (another extension unloading old messages), it is loaded again.
 */
function scrollAndHold(resolve, { reload, guard = null, quiet = 3000, max = 60000 } = {}) {
    releaseHold?.('new jump');
    let target = resolve();
    if (!target) { guard?.release('no target'); return; }
    const sc = chatScroller(target);
    const isDoc = sc === document.scrollingElement || sc === document.documentElement;
    const io = guard && guard.sc === sc && releaseGuard === guard.release ? guard : (guard?.release('other scroller'), guardScroller(sc));
    io.extend(max + 500);
    const top0 = () => isDoc ? 0 : sc.getBoundingClientRect().top;
    const viewH = () => isDoc ? window.innerHeight : sc.clientHeight;
    const offset = (t) => t.getBoundingClientRect().top - top0();
    const anchorFor = (t) => { const h = t.getBoundingClientRect().height, H = viewH(); return h > H * 0.6 ? H * 0.12 : Math.max(8, (H - h) / 2); };
    let anchor = anchorFor(target);
    const prevAnchor = sc.style.overflowAnchor;
    sc.style.overflowAnchor = 'none';
    const prevBehavior = sc.style.scrollBehavior;
    sc.style.scrollBehavior = 'auto'; // a theme's smooth scrolling would turn every correction into a slow glide
    io.set(io.get() + offset(target) - anchor);

    if (jumpLog) jumpLog.scroller = isDoc ? 'document' : (sc.id ? `#${sc.id}` : sc.className.toString().slice(0, 40));
    logStep(`scrolled, target at ${Math.round(offset(target))}px (want ${Math.round(anchor)})`);
    const t0 = Date.now();
    let lastChange = t0, lastHeight = sc.scrollHeight, done = false, raf = 0, lastCheck = 0, corrections = 0, reloads = 0, reloading = false, calm = false;
    const stop = (why) => {
        if (done) return;
        done = true;
        cancelAnimationFrame(raf);
        sc.style.overflowAnchor = prevAnchor;
        sc.style.scrollBehavior = prevBehavior;
        if (releaseHold === stop) releaseHold = null;
        if (jumpLog) {
            const t = resolve();
            const y = t ? Math.round(offset(t)) : null;
            jumpLog.end = why; jumpLog.corrections = corrections;
            jumpLog.final = t ? { y, visible: y > -t.getBoundingClientRect().height && y < viewH() } : 'target gone';
        }
        logStep(`hold ended (${why}), ${corrections} corrections`);
    };
    const tick = () => {
        if (done) return;
        const now = Date.now();
        // busy at first (every 90ms); once calm, a cheap check four times a second until the user takes over
        if (now - lastCheck < (calm ? 250 : 90)) { raf = requestAnimationFrame(tick); return; }
        lastCheck = now;
        if (now - t0 > max) { stop('max time'); releaseGuard?.('max time'); return; }
        // nothing has moved for a good while: the chat has settled, so let go of the scroll for other extensions too
        // (anything still moving keeps resetting lastChange, so a busy chat is still held up to max)
        if (calm && now - lastChange > SETTLED_MS) { stop('settled'); releaseGuard?.('settled'); return; }
        if (!calm && now - lastChange > quiet && now - t0 > 1500) { calm = true; logStep('calm — keeping an eye on it until you scroll'); if (jumpLog) jumpLog.final = { y: Math.round(offset(target || resolve() || sc)), calm: true }; }
        // look the target up again every time: a re-rendered message is a new element, and its folded
        // answer is closed again (resolve() re-opens it)
        const fresh = resolve();
        if (fresh !== target) {
            target = fresh;
            lastChange = now;
            if (target) { anchor = anchorFor(target); logStep('target re-rendered, found again'); }
            else if (reload && !reloading && reloads < 3) {
                reloading = true; reloads++;
                logStep('target was removed from the chat → loading it again');
                reload().then(() => { reloading = false; target = resolve(); lastChange = Date.now(); if (target) anchor = anchorFor(target); });
            }
        }
        if (target && !io.userActive() && isDrawn(target)) {
            const drift = offset(target) - anchor;
            if (Math.abs(drift) > 4) { io.set(io.get() + drift); lastChange = now; corrections++; if (calm) logStep(`moved while calm (${Math.round(drift)}px) → put back`); if (corrections <= 6 || corrections % 20 === 0) logStep(`corrected drift ${Math.round(drift)}px`); }
        }
        if (sc.scrollHeight !== lastHeight) { lastHeight = sc.scrollHeight; lastChange = now; }
        raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    releaseHold = stop;
}

let jumpBusy = false;
/** After a jump, how long the chat must stay still before the hold lets go by itself. */
const SETTLED_MS = 15000;

/** How many not-yet-drawn messages lie between the chat's first drawn message and i (0 = already drawn). */
function missingBefore(i) {
    if (document.querySelector(`#chat .mes[mesid="${i}"]`)) return 0;
    const first = Number(document.querySelector('#chat .mes[mesid]')?.getAttribute('mesid'));
    return Number.isFinite(first) && first > i ? first - i : 0;
}

/** Id of the message at the top of the chat view right now. */
function viewMesId() {
    const chat = $id('chat');
    if (!chat) return null;
    const top = chat.getBoundingClientRect().top;
    const list = chat.querySelectorAll('.mes[mesid]');
    // binary search: messages are in order
    let lo = 0, hi = list.length - 1, found = null;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (list[mid].getBoundingClientRect().bottom > top + 1) { found = list[mid]; hi = mid - 1; } else lo = mid + 1;
    }
    return found ? Number(found.getAttribute('mesid')) : null;
}

/** Far enough from what is on screen that the reading window is the better first step. */
function isFar(i) {
    if (missingBefore(i) >= READER_MIN_MISSING) return true;
    const v = viewMesId();
    return v !== null && Math.abs(v - i) >= READER_MIN_MISSING;
}

async function jumpTo(i, noteId = null, query = '') {
    const nt = noteId ? getNote(noteId) : null;
    if (nt && !onItsSwipe(nt)) toastr.info(`이 노트는 ${nt.swipe + 1}번째 답변에 칠했어요. 그 답변으로 넘기면 형광펜이 보여요.`, '', { timeOut: 3500 });
    if (jumpBusy) { toastr.info('🦊 아직 앞쪽 페이지를 넘기는 중이에요. 조금만 기다려 주세요.', '', { timeOut: 2000, preventDuplicates: true }); return; }
    releaseHold?.('new jump');
    releaseGuard?.('new jump');
    const missing = missingBefore(i);
    jumpLog = { v: VERSION, t0: Date.now(), at: new Date().toISOString(), target: i, missing, view: viewMesId(), rendered: document.querySelectorAll('#chat .mes').length, chatLen: ctx().chat?.length, mobile: isMobile(), ua: navigator.userAgent.slice(0, 120), steps: [], blocked: 0, who: [] };
    let busyToast = null;
    if (missing > 120) busyToast = toastr.info(`메시지 ${missing}개를 불러와서 그 위치로 가는 중이에요. 화면이 잠깐 멈춰도 기다려 주세요.`, '🦊 앞쪽 페이지를 넘기는 중…', { timeOut: 0, extendedTimeOut: 0, tapToDismiss: false });
    jumpBusy = true;
    // From here on the chat's scroll position is ours: closing the panel / reading window, the phone
    // keyboard going away, SillyTavern's own fixes on resize — nothing can move it back while we go.
    // (Not while old messages are loading: the browser keeps the view steady over the inserted messages
    // by itself then, and undoing that would make hundreds of frames start loading on screen.)
    const guard = missing ? null : guardScroller(chatScroller(null));
    // phone: close the panel first so the chat (and the notice) is what you see while it loads
    if (isMobile() && panelOpen()) closePanel();
    if (busyToast) await sleep(80); // let the notice paint before the heavy loading freezes the screen
    let el;
    try { el = await ensureRendered(i); } catch (err) { el = null; logStep(`load error: ${err?.message || err}`); } finally { jumpBusy = false; if (busyToast) toastr.clear(busyToast); }
    logStep(el ? `message drawn (${document.querySelectorAll('#chat .mes').length} on screen)` : 'message could not be drawn');
    if (!el) {
        jumpLog.end = 'not drawn';
        guard?.release('not drawn');
        toastr.warning('옛날 메시지를 끝까지 불러오지 못했어요. 눌러서 미리 읽기 창으로 볼 수 있어요.', '', { timeOut: 7000, onclick: () => openReader(i, { noteId, query }) });
        return;
    }
    decorateMessage(i);
    const q = String(query || '').trim().toLowerCase();
    const resolve = () => jumpTarget(i, noteId, noteId ? '' : q);
    resolve(); // unfold before measuring
    if (isMobile() && panelOpen()) closePanel();
    // something in the chat still holding focus (an input in a frontend, a frame you tapped) would pull
    // the view back to itself when focus returns to it
    try { const ae = document.activeElement; if (ae && ae !== document.body && $id('chat')?.contains(ae)) { logStep(`released focus from ${ae.tagName.toLowerCase()}`); ae.blur(); } } catch { /* ignore */ }
    // let closing windows / the keyboard finish first (the guard keeps everything still meanwhile), then go —
    // without waiting for frames or other extensions; the hold corrects as things settle
    // (only when nothing had to be loaded — after a long load all of that is long over, and waiting for a
    // frame then would mean waiting for Tavern Helper to finish drawing hundreds of frames)
    if (!missing) { await nextFrame(); await sleep(isMobile() ? 300 : 60); }
    scrollAndHold(resolve, { guard, reload: () => ensureRendered(i, { timeout: 20000 }).catch(() => null) });
    setTimeout(() => { try { decorateChapters(); } catch { /* ignore */ } }, 0);
    const flashEl = resolve();
    if (flashEl) {
        flashEl.classList.remove('stbs-flash');
        void flashEl.offsetWidth;
        flashEl.classList.add('stbs-flash');
        setTimeout(() => flashEl.classList.remove('stbs-flash'), 1800);
    }
}

function jumpReport() {
    if (!jumpLog) return '아직 이동한 기록이 없어요. 검색 결과나 책갈피를 눌러 이동한 뒤 다시 열어 주세요.';
    const L = jumpLog;
    return [
        `책 먹는 여우 v${L.v} · 이동 기록 ${L.at}`,
        `목표 #${L.target} · 이동 전 화면 #${L.view} · 그려진 메시지 ${L.rendered}/${L.chatLen} · 안 그려진 앞쪽 ${L.missing}개 · ${L.mobile ? '모바일' : 'PC'}`,
        `스크롤 칸: ${L.scroller || '-'} · 결과: ${L.end || '진행 중'} · 위치 ${JSON.stringify(L.final ?? '-')} · 보정 ${L.corrections ?? 0}번`,
        `막은 다른 스크롤 ${L.blocked}번${L.who.length ? ':\n  ' + L.who.join('\n  ') : ''}`,
        '— 단계 —', ...L.steps,
        `UA: ${L.ua}`,
    ].join('\n');
}

function openJumpReport() {
    const text = jumpReport();
    const body = openModal('🦊 마지막 이동 기록', `
        <div class="stbs-hint">이동이 이상할 때 이 내용을 복사해서 보내 주면 원인을 찾을 수 있어요.</div>
        <textarea class="text_pole stbs-report" readonly rows="14">${esc(text)}</textarea>
        <div class="stbs-row stbs-end stbs-wrap">
            <div class="stbs-btn" data-act="modal-close">닫기</div>
            <div class="stbs-btn stbs-primary" id="stbs-report-copy"><i class="fa-solid fa-copy"></i> 복사</div>
        </div>`, { wide: true });
    body.querySelector('#stbs-report-copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(text); toastr.success('복사했어요.'); }
        catch { const ta = body.querySelector('textarea'); ta.select(); document.execCommand('copy'); toastr.success('복사했어요.'); }
    });
}

// ---------------------------------------------------------------- actions

async function toggleBookmark(i, askLabel = true) {
    if (!hasChat() || !msg(i)) return;
    const d = data();
    const existing = bookmarkAt(i);
    if (existing) {
        d.bookmarks = d.bookmarks.filter(b => b !== existing);
        toTrash('bookmark', existing);
    } else {
        let label = '';
        if (askLabel) {
            const res = await ctx().Popup.show.input('🦊 책갈피', '이름을 붙일 수 있어요. (비워두면 첫 줄이 이름이 돼요)', '');
            if (res === null || res === false || res === undefined) return;
            label = String(res).trim();
        }
        d.bookmarks.push({ id: uid(), mesId: i, label, created: Date.now(), ...anchorOf(i) });
        toastr.success('🦊 책갈피를 꽂았어요.');
    }
    persist();
    decorateMessage(i);
    refreshPanel();
}

async function addChapter(i) {
    if (!hasChat() || !msg(i)) return;
    const d = data();
    const existing = d.chapters.find(c => c.mesId === i);
    const num = sortedChapters().filter(c => c.mesId < i).length + 1;
    const res = await ctx().Popup.show.input(existing ? '챕터 이름 바꾸기' : `${num}장 시작`, '이 메시지부터 새 챕터가 시작돼요. 제목을 입력하세요.', existing?.title ?? '');
    if (res === null || res === false || res === undefined) return;
    const title = String(res).trim() || `${num}장`;
    if (existing) existing.title = title;
    else d.chapters.push({ id: uid(), mesId: i, title, created: Date.now(), ...anchorOf(i) });
    persist();
    decorateChapters();
    refreshPanel();
}

async function renameChapter(id) {
    const c = data().chapters.find(x => x.id === id);
    if (c) await addChapter(c.mesId);
}

async function deleteChapter(id) {
    const d = data();
    const c = d.chapters.find(x => x.id === id);
    if (!c) return;
    d.chapters = d.chapters.filter(x => x !== c);
    toTrash('chapter', c);
    persist();
    decorateChapters();
    refreshPanel();
}

function createNote({ mesId, start = null, end = null, quote = '', text = '', color = null, memo = '' }) {
    const n = { id: uid(), mesId, start, end, quote, color, memo, created: Date.now(), updated: Date.now(), ...anchorOf(mesId) };
    const sw = swipeOf(mesId);
    if (start != null && sw !== undefined) n.swipe = sw;
    if (start != null && text && text !== quote) n.text = text;
    data().notes.push(n);
    persist();
    decorateMessage(mesId);
    refreshPanel();
    return n;
}

function getNote(id) {
    return data().notes.find(n => n.id === id);
}

function updateNote(id, patch) {
    const n = getNote(id);
    if (!n) return;
    Object.assign(n, patch, { updated: Date.now() });
    persist();
    decorateMessage(n.mesId);
    refreshPanel();
}

async function deleteNote(id) {
    const n = getNote(id);
    if (!n) return;
    const d = data();
    d.notes = d.notes.filter(x => x !== n);
    const inScraps = d.scrapbooks.filter(sb => sb.noteIds.includes(id)).map(sb => sb.id);
    for (const sb of d.scrapbooks) sb.noteIds = sb.noteIds.filter(x => x !== id);
    toTrash('note', n, { scraps: inScraps });
    ui.selected.delete(id);
    staleNotes.delete(id);
    persist();
    decorateMessage(n.mesId);
    refreshPanel();
}


// ---------------------------------------------------------------- 여우의 보관함 (trash)
// Deleted bookmarks / notes / chapters / scrapbooks wait here until they are restored or erased for good.

const TRASH_MAX = 300;
const TRASH_KIND = {
    note: { name: '독서노트', obj: '독서노트를', ic: 'fa-highlighter', list: 'notes' },
    bookmark: { name: '책갈피', obj: '책갈피를', ic: 'fa-bookmark', list: 'bookmarks' },
    chapter: { name: '챕터', obj: '챕터를', ic: 'fa-book-open', list: 'chapters' },
    scrap: { name: '스크랩북', obj: '스크랩북을', ic: 'fa-book-bookmark', list: 'scrapbooks' },
};

function toTrash(kind, item, extra = {}) {
    const d = data();
    const t = { id: uid(), kind, item, deleted: Date.now(), ...extra };
    d.trash.unshift(t);
    if (d.trash.length > TRASH_MAX) d.trash.length = TRASH_MAX;
    persist();
    toastr.info(`🦊 ${TRASH_KIND[kind].obj} 여우의 보관함에 넣었어요. <u>눌러서 되돌리기</u>`, '', {
        escapeHtml: false,
        timeOut: 4500,
        onclick: () => restoreTrash(t.id),
    });
    updateTrashBadge();
    return t;
}

/** Put a trashed item back. Returns false when its place is already taken. */
function restoreTrash(id, quiet = false) {
    const d = data();
    const t = d.trash.find(x => x.id === id);
    if (!t) return false;
    const kind = TRASH_KIND[t.kind];
    const list = d[kind.list];
    const it = t.item;
    if (list.some(x => x.id === it.id)) { d.trash = d.trash.filter(x => x !== t); persist(); refreshPanel(); return true; }
    if (t.kind === 'bookmark' && list.some(x => x.mesId === it.mesId && (!it.sig || x.sig === it.sig))) {
        if (!quiet) toastr.warning('그 메시지엔 이미 책갈피가 꽂혀 있어요.');
        return false;
    }
    if (t.kind === 'chapter' && list.some(x => x.mesId === it.mesId)) {
        if (!quiet) toastr.warning('그 메시지에서 이미 다른 챕터가 시작돼요.');
        return false;
    }
    list.push(it);
    if (t.kind === 'note') {
        for (const sbId of t.scraps || []) {
            // the scrapbook may itself be in the trash — put the note back into that copy too
            const sb = getScrap(sbId) || d.trash.find(x => x.kind === 'scrap' && x.item.id === sbId)?.item;
            if (sb && !(sb.noteIds ||= []).includes(it.id)) sb.noteIds.push(it.id);
        }
    }
    if (t.kind === 'scrap') it.noteIds = (it.noteIds || []).filter(nid => d.notes.some(n => n.id === nid) || d.trash.some(x => x.kind === 'note' && x.item.id === nid));
    d.trash = d.trash.filter(x => x !== t);
    reconcile();
    persist();
    if (t.kind === 'chapter') decorateChapters();
    else if (t.kind !== 'scrap') decorateMessage(it.mesId);
    if (!quiet) toastr.success(`🦊 ${kind.obj} 되돌렸어요.`);
    updateTrashBadge();
    refreshPanel();
    return true;
}

async function eraseTrash(id) {
    const d = data();
    const t = d.trash.find(x => x.id === id);
    if (!t) return;
    const ok = await ctx().Popup.show.confirm('영구 삭제', '여우의 보관함에서도 지울까요? 이건 되돌릴 수 없어요.');
    if (!ok) return;
    d.trash = d.trash.filter(x => x !== t);
    if (t.kind === 'note') for (const x of d.trash) if (x.kind === 'scrap') x.item.noteIds = (x.item.noteIds || []).filter(n => n !== t.item.id);
    persist();
    updateTrashBadge();
    refreshPanel();
}

async function emptyTrash() {
    const d = data();
    if (!d.trash.length) return;
    const ok = await ctx().Popup.show.confirm('보관함 비우기', `보관함의 ${d.trash.length}개를 모두 영구 삭제할까요? 이건 되돌릴 수 없어요.`);
    if (!ok) return;
    d.trash = [];
    persist();
    updateTrashBadge();
    refreshPanel();
}

function restoreAllTrash() {
    const d = data();
    // scrapbooks last, so their notes are back first; oldest first keeps the original order
    const order = [...d.trash].reverse().sort((a, b) => (a.kind === 'scrap') - (b.kind === 'scrap'));
    let ok = 0, fail = 0;
    for (const t of order) { if (restoreTrash(t.id, true)) ok++; else fail++; }
    decorateAll();
    toastr.success(`🦊 ${ok}개를 되돌렸어요.${fail ? ` (${fail}개는 자리가 겹쳐서 남겨 뒀어요)` : ''}`);
    refreshPanel();
}

function updateTrashBadge() {
    const b = $id('stbs-trash-count');
    if (!b) return;
    const n = hasChat() ? data().trash.length : 0;
    b.textContent = n > 99 ? '99+' : String(n);
    b.hidden = !n;
}

function trashPreview(t) {
    const it = t.item;
    switch (t.kind) {
        case 'note': {
            const q = it.start != null ? (it.text || it.quote) : plain(msg(it.mesId)?.mes);
            return { title: clip(q, 90), sub: it.memo ? `✎ ${clip(it.memo, 60)}` : '', meta: `#${it.mesId}`, color: it.color };
        }
        case 'bookmark': return { title: it.label || clip(plain(msg(it.mesId)?.mes), 50), sub: it.label ? clip(plain(msg(it.mesId)?.mes), 70) : '', meta: `#${it.mesId}` };
        case 'chapter': return { title: it.title, sub: it.review ? `“${clip(it.review, 50)}”` : '', meta: `#${it.mesId}부터` };
        case 'scrap': return { title: `${it.emoji || '📒'} ${it.name}`, sub: '', meta: `노트 ${(it.noteIds || []).length}개` };
    }
    return { title: '', sub: '', meta: '' };
}

function renderTrash() {
    const d = data();
    const s = settings();
    let html = `
        <div class="stbs-trash-head">
            <div class="stbs-icon-btn fa-solid fa-chevron-left" data-act="trash-back" title="돌아가기"></div>
            <span class="stbs-avatar">${FOX_SVG}</span>
            <div class="stbs-grow"><div class="stbs-scrap-title">여우의 보관함</div><div class="stbs-meta">지운 것들은 영구 삭제 전까지 여기 있어요</div></div>
        </div>`;
    if (!d.trash.length) return html + emptyState('보관함이 텅 비었어요', '책갈피·노트·챕터·스크랩북을 지우면<br>여우가 여기에 고이 넣어 둬요.');
    const f = ui.trashFilter;
    const counts = {};
    for (const t of d.trash) counts[t.kind] = (counts[t.kind] || 0) + 1;
    const chip = (key, label) => `<div class="stbs-chip ${f === key ? 'active' : ''}" data-act="trash-filter" data-f="${key}">${label}</div>`;
    html += `<div class="stbs-row stbs-wrap">${chip('all', `전체 ${d.trash.length}`)}${Object.entries(TRASH_KIND).map(([k, v]) => counts[k] ? chip(k, `${v.name} ${counts[k]}`) : '').join('')}</div>
        <div class="stbs-row stbs-trash-tools">
            <div class="stbs-btn" data-act="trash-restore-all"><i class="fa-solid fa-rotate-left"></i> 모두 되돌리기</div>
            <div class="stbs-btn stbs-danger" data-act="trash-empty"><i class="fa-solid fa-fire"></i> 보관함 비우기</div>
        </div>`;
    const list = d.trash.filter(t => f === 'all' || t.kind === f);
    if (!list.length) return html + emptyState('이 종류는 비어 있어요', '', false);
    html += list.map(t => {
        const k = TRASH_KIND[t.kind];
        const p = trashPreview(t);
        const bar = p.color != null ? `style="--bar:${esc(s.colors[p.color])}"` : '';
        return `
        <div class="stbs-trash-item ${p.color != null ? 'colored' : ''}" ${bar}>
            <span class="stbs-trash-kind"><i class="fa-solid ${k.ic}"></i>${k.name}</span>
            <div class="stbs-trash-title">${esc(p.title)}</div>
            ${p.sub ? `<div class="stbs-snippet">${esc(p.sub)}</div>` : ''}
            <div class="stbs-note-foot">
                <div class="stbs-meta">${esc(p.meta)} · ${fmtDate(t.deleted)} 지움</div>
                <div class="stbs-actions">
                    <div class="stbs-btn stbs-mini-btn" data-act="trash-restore" data-id="${t.id}"><i class="fa-solid fa-rotate-left"></i> 되돌리기</div>
                    <div class="stbs-icon-btn fa-solid fa-trash-can" data-act="trash-erase" data-id="${t.id}" title="영구 삭제"></div>
                </div>
            </div>
        </div>`;
    }).join('');
    return html;
}


// ---------------------------------------------------------------- reader (far-away messages)
// Jumping to a message hundreds of messages up means drawing all of them first, which can take many
// seconds on a phone. For reading, show the message right away in a window instead.
const READER_MIN_MISSING = 60;

function highlightIn(root, phrase) {
    const q = String(phrase || '').trim().toLowerCase();
    if (!q) return null;
    let first = null;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const hits = [];
    let node;
    while ((node = walker.nextNode())) {
        if (node.parentElement?.closest('style, script, mark')) continue;
        const lower = node.data.toLowerCase();
        let at = lower.indexOf(q);
        while (at !== -1) { hits.push([node, at]); at = lower.indexOf(q, at + q.length); }
    }
    for (let k = hits.length - 1; k >= 0; k--) {
        const [n, at] = hits[k];
        const mid = n.splitText(at);
        mid.splitText(q.length);
        const mk = document.createElement('mark');
        mk.className = 'stbs-find';
        mid.replaceWith(mk);
        mk.appendChild(mid);
        first = mk;
    }
    return first;
}

function openReader(i, { noteId = null, query = '' } = {}) {
    const m = msg(i);
    if (!m) { toastr.warning('메시지를 찾을 수 없어요.'); return; }
    const note = noteId ? getNote(noteId) : null;
    const phrase = note ? (noteText(note).split('\n').find(l => l.trim()) || '').slice(0, 60) : query;
    let html = '';
    try {
        html = stScript?.messageFormatting
            ? stScript.messageFormatting(m.mes, m.name, !!m.is_system, !!m.is_user, i)
            : esc(plainKeep(m.mes)).replace(/\n/g, '<br>');
    } catch { html = esc(plainKeep(m.mes)).replace(/\n/g, '<br>'); }
    const ch = sortedChapters().length ? chapterLabel(chapterOf(i)) : '';
    const badges = [isHiddenMes(m) ? '<span class="stbs-badge stbs-hid-badge"><i class="fa-solid fa-eye-slash"></i> 숨김</span>' : '',
        isQrMes(m) ? `<span class="stbs-badge stbs-qr-badge"><i class="fa-solid fa-bolt"></i> ${m.extra.type === 'narrator' ? '내레이터' : 'QR·코멘트'}</span>` : ''].join('');
    const body = openModal('🦊 미리 읽기', `
        <div class="stbs-reader-meta">${badges}<span>${esc(speaker(i) || m.name || '')} · #${i}${ch ? ` · ${esc(ch)}` : ''}</span></div>
        <div class="stbs-reader mes_text">${html}</div>
        <div class="stbs-hint">채팅 앞쪽(#${i})에 있는 메시지라 바로 펼쳐 보여 드려요. 실제 위치로 가려면 아래 버튼을 누르세요.</div>
        <div class="stbs-row stbs-end stbs-wrap">
            <div class="stbs-btn" data-act="modal-close">닫기</div>
            <div class="stbs-btn stbs-primary" id="stbs-reader-go"><i class="fa-solid fa-location-arrow"></i> 채팅에서 그 위치로 가기</div>
        </div>`, { wide: true });
    const box = body.querySelector('.stbs-reader');
    // full-page HTML answers (frontend code blocks) → show them drawn, in a sandboxed frame (scripts run,
    // but it can't touch SillyTavern), like Tavern Helper does in the chat
    box.querySelectorAll('pre > code').forEach(code => {
        const src = code.textContent || '';
        if (!/^\s*(<!doctype html|<html[\s>])/i.test(src)) return;
        const frame = document.createElement('iframe');
        frame.className = 'stbs-reader-frame';
        frame.setAttribute('sandbox', 'allow-scripts');
        frame.setAttribute('loading', 'lazy');
        frame.srcdoc = src;
        code.parentElement.replaceWith(frame);
    });
    const hit = highlightIn(box, phrase);
    if (hit) {
        for (let d = hit.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true;
        setTimeout(() => hit.scrollIntoView({ block: 'center' }), 60);
    }
    body.querySelector('#stbs-reader-go').addEventListener('click', () => {
        closeModal();
        jumpTo(i, noteId, note ? '' : query);
    });
}

// ---------------------------------------------------------------- modal

function openModal(title, bodyHtml, { wide = false } = {}) {
    closeModal();
    const wrap = themed(document.createElement('div'));
    wrap.id = 'stbs-modal';
    wrap.innerHTML = `
        <div class="stbs-modal-box ${wide ? 'wide' : ''} ${wide === 'x' ? 'xwide' : ''}" role="dialog">
            <div class="stbs-modal-head"><b>${title}</b><div class="stbs-icon-btn fa-solid fa-xmark" data-act="modal-close" title="닫기"></div></div>
            <div class="stbs-modal-body">${bodyHtml}</div>
        </div>`;
    wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) closeModal(); });
    wrap.addEventListener('click', (e) => { if (e.target.closest('[data-act="modal-close"]')) closeModal(); });
    // Show inside its own modal <dialog> (browser top layer) so theme popovers — e.g. Blue Lemonade's
    // message ⋯ menu, which is itself a top-layer popover — can never cover it.
    const host = document.createElement('dialog');
    host.id = 'stbs-modal-host';
    themed(host);
    host.appendChild(wrap);
    host.addEventListener('cancel', (e) => { e.preventDefault(); closeModal(); });
    document.body.appendChild(host);
    try { host.showModal(); } catch { host.setAttribute('open', ''); }
    const tc = $id('toast-container');
    if (tc) host.appendChild(tc);
    const body = wrap.querySelector('.stbs-modal-body');
    enhanceCardView(body);
    return body;
}

/**
 * Card editors on a phone: the preview stays on top while you scroll, can be made small with one tap,
 * and shrinks by itself while the keyboard is up so the field you type in stays in sight.
 */
function enhanceCardView(body) {
    const v = body?.querySelector('.stbs-cx-view');
    if (!v) return;
    const s = settings();
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stbs-cx-mini';
    const paint = () => {
        const mini = v.classList.contains('mini');
        btn.innerHTML = `<i class="fa-solid ${mini ? 'fa-up-right-and-down-left-from-center' : 'fa-down-left-and-up-right-to-center'}"></i>`;
        btn.title = mini ? '미리보기 크게' : '미리보기 작게';
        btn.setAttribute('aria-label', btn.title);
    };
    if (s.cardMini) v.classList.add('mini');
    paint();
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        v.classList.toggle('mini');
        s.cardMini = v.classList.contains('mini');
        saveSettings();
        paint();
    });
    v.appendChild(btn);
    // v1.25.1 · a long card fades out at the bottom of the preview while more of it is below
    const stage = v.querySelector('.stbs-cx-stage');
    const more = () => stage && v.classList.toggle('more', stage.scrollHeight - stage.scrollTop - stage.clientHeight > 4);
    stage?.addEventListener('scroll', more, { passive: true });
    body.querySelector('#stbs-card-canvas')?.addEventListener('stbs-drawn', () => requestAnimationFrame(more));
    setTimeout(more, 300);
    const typing = (el) => el?.matches?.('textarea, input:not([type]), input[type="text"], input[type="search"]');
    body.addEventListener('focusin', (e) => { if (isMobile() && typing(e.target)) v.classList.add('kb'); });
    body.addEventListener('focusout', () => setTimeout(() => { if (!typing(document.activeElement) || !body.contains(document.activeElement)) v.classList.remove('kb'); }, 60));
}

/** Work a window must finish before it goes away (e.g. a translation still waiting to be saved). */
let modalCloseHook = null;
function onModalClose(fn) { modalCloseHook = fn; }

function closeModal() {
    const hook = modalCloseHook;
    modalCloseHook = null;
    if (hook) { try { hook(); } catch (err) { console.warn('[BookFox] close hook failed', err); } }
    const host = $id('stbs-modal-host');
    const tc = $id('toast-container');
    if (tc && host?.contains(tc)) (($id('stbs-dialog')?.open && $id('stbs-dialog')) || document.body).appendChild(tc);
    if (host) { try { host.close(); } catch { /* not open */ } host.remove(); }
    $id('stbs-modal')?.remove();
}

/** Close the message ⋯ menu our button lives in (SillyTavern keeps it open; some themes turn it into a top-layer popover). */
function closeMesMenu(btn) {
    const menu = btn.closest('.extraMesButtons');
    if (!menu || document.body.classList.contains('expandMessageActions')) return;
    try { if (menu.matches(':popover-open')) menu.hidePopover(); } catch { /* no popover API */ }
    menu.classList.remove('visible');
    menu.style.display = 'none';
    menu.style.opacity = '';
    const hint = menu.parentElement?.querySelector(':scope > .extraMesButtonsHint');
    if (hint) { hint.style.display = ''; hint.style.opacity = ''; }
}

function openMemoEditor({ note = null, pending = null, mesId = null }) {
    const quote = note ? (note.start != null ? noteText(note) : '') : pending ? (pending.text || pending.quote) : '';
    const i = note ? note.mesId : pending ? pending.mesId : mesId;
    const quoteHtml = quote
        ? `<blockquote class="stbs-quote">${esc(quote)}</blockquote>`
        : `<div class="stbs-muted">메시지 전체 · ${esc(speaker(i))}: ${esc(clip(plain(msg(i)?.mes), 80))}</div>`;
    const body = openModal('독서노트', `
        ${quoteHtml}
        <textarea id="stbs-memo-input" class="text_pole stbs-textarea" rows="6" placeholder="이 문장에 대한 생각을 남겨보세요">${esc(note?.memo ?? '')}</textarea>
        <div class="stbs-hint"><b>#설렘</b>처럼 #을 붙여 쓰면 태그가 돼요. 태그로 노트를 모아 볼 수 있어요.</div>
        ${allTags().length ? `<div class="stbs-row stbs-wrap stbs-tag-row">${allTags().slice(0, 14).map(([t]) => `<span class="stbs-tag" data-addtag="${esc(t)}">#${esc(t)}</span>`).join('')}</div>` : ''}
        <div class="stbs-row stbs-end">
            <div class="stbs-btn" data-act="modal-close">취소</div>
            <div class="stbs-btn stbs-primary" id="stbs-memo-save">저장</div>
        </div>`);
    const ta = body.querySelector('#stbs-memo-input');
    setTimeout(() => ta.focus(), 30);
    body.addEventListener('click', (e) => {
        const t = e.target.closest('[data-addtag]')?.dataset.addtag;
        if (!t) return;
        if (!noteTags({ memo: ta.value }).includes(t)) ta.value = `${ta.value.replace(/\s+$/, '')}${ta.value.trim() ? ' ' : ''}#${t} `;
        ta.focus();
    });
    body.querySelector('#stbs-memo-save').addEventListener('click', () => {
        const memo = ta.value.trim();
        if (note) updateNote(note.id, { memo });
        else if (pending) createNote({ ...pending, color: pending.color ?? null, memo });
        else createNote({ mesId: i, memo });
        closeModal();
        window.getSelection()?.removeAllRanges();
        toastr.success('🦊 여우가 노트를 챙겼어요.');
    });
}

// ---------------------------------------------------------------- selection popup (Ridi style)

let pendingSel = null;

function hideSelPopup() {
    $id('stbs-sel-pop')?.remove();
}

function readSelection() {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return null;
    const range = sel.getRangeAt(0);
    const startNode = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
    const root = startNode?.closest?.('#chat .mes_text');
    if (!root) return null;
    const mesEl = root.closest('.mes');
    if (!mesEl || mesEl.querySelector('.edit_textarea')) return null;
    const mesId = Number(mesEl.getAttribute('mesid'));
    const full = root.textContent;
    let start = offsetIn(root, range.startContainer, range.startOffset);
    let end = root.contains(range.endContainer) ? offsetIn(root, range.endContainer, range.endOffset) : full.length;
    while (start < end && /\s/.test(full[start])) start++;
    while (end > start && /\s/.test(full[end - 1])) end--;
    if (end - start < 1) return null;
    return { mesId, start, end, quote: full.slice(start, end), text: formattedRange(root, start, end), rect: range.getBoundingClientRect() };
}

const repositionPopup = debounce(() => {
    const pop = $id('stbs-sel-pop');
    if (!pop) return;
    let rect = null;
    if (pop.dataset.kind === 'note') rect = document.querySelector(`#chat mark[data-note="${pop.dataset.note}"]`)?.getBoundingClientRect();
    else rect = readSelection()?.rect;
    if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) { hideSelPopup(); return; }
    placePopup(pop, rect);
}, 60);

function placePopup(pop, rect) {
    if (!pop.isConnected) document.body.appendChild(pop);
    const pw = pop.offsetWidth;
    const ph = pop.offsetHeight;
    const mobile = window.matchMedia('(pointer: coarse)').matches;
    let top = mobile ? rect.bottom + 12 : rect.top - ph - 10;
    if (top < 8) top = rect.bottom + 12;
    if (top + ph > window.innerHeight - 8) top = Math.max(8, rect.top - ph - 10);
    let left = rect.left + rect.width / 2 - pw / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - pw - 8));
    pop.style.top = `${top}px`;
    pop.style.left = `${left}px`;
    avoidOtherPopups(pop);
    // Other extensions show their own selection chips a moment later — check again.
    clearTimeout(pop._stbsAvoid1); clearTimeout(pop._stbsAvoid2);
    pop._stbsAvoid1 = setTimeout(() => pop.isConnected && avoidOtherPopups(pop), 150);
    pop._stbsAvoid2 = setTimeout(() => pop.isConnected && avoidOtherPopups(pop), 500);
}

// Floating selection tools from other extensions (e.g. Blue Lemonade "다시 쓰기" quick-ban chip,
// LLM translator selection bar, 로그 발췌(text-to-image-converter) camera chip and its menu).
// Our toolbar moves out of their way instead of covering them.
const OTHER_SELECTION_TOOLS = ['.bwr_quickban', '#llmt-selection-selection', '#cg-select-chip', '#llmt-select-delete', '.tti-selection-float.is-visible', '.tti-selection-float.menu-open .tti-selection-menu'];

function avoidOtherPopups(pop) {
    const mine = () => pop.getBoundingClientRect();
    const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    for (const sel of OTHER_SELECTION_TOOLS) {
        for (const el of document.querySelectorAll(sel)) {
            if (el.hidden || !el.isConnected) continue;
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
            const o = el.getBoundingClientRect();
            if (!o.width || !o.height) continue;
            let r = mine();
            if (!overlaps(r, o)) continue;
            let top = o.bottom + 8;
            if (top + r.height > window.innerHeight - 8) top = o.top - r.height - 8;
            if (top < 8) top = Math.min(window.innerHeight - r.height - 8, o.bottom + 8);
            pop.style.top = `${Math.max(8, top)}px`;
        }
    }
}

function colorDots(active = null, withNone = false) {
    const dots = settings().colors.map((c, k) =>
        `<div class="stbs-dot ${active === k ? 'active' : ''}" data-color="${k}" ${ownColorName(k) ? `data-name="${esc(ownColorName(k))}"` : ''} style="background:${esc(c)}" title="${esc(colorName(k))} 형광펜"></div>`).join('');
    return dots + (withNone ? `<div class="stbs-dot stbs-dot-none ${active == null ? 'active' : ''}" data-color="none" title="형광펜 없이 (메모만)"></div>` : '');
}

function showSelPopup(sel) {
    hideSelPopup();
    pendingSel = sel;
    const pop = themed(document.createElement('div'));
    pop.id = 'stbs-sel-pop';
    pop.dataset.kind = 'sel';
    pop.innerHTML = `
        ${colorDots()}
        <span class="stbs-sep"></span>
        <div class="stbs-pop-btn" data-pop="memo" title="형광펜 없이 메모만"><i class="fa-solid fa-note-sticky"></i><span>메모</span></div>
        <div class="stbs-pop-btn" data-pop="card" title="명대사 카드"><i class="fa-solid fa-quote-left"></i><span>카드</span></div>
        <div class="stbs-pop-btn" data-pop="copy" title="복사"><i class="fa-solid fa-copy"></i><span>복사</span></div>`;
    bindPopup(pop, (act, color) => {
        const p = pendingSel;
        if (!p) return;
        const base = { mesId: p.mesId, start: p.start, end: p.end, quote: p.quote, text: p.text };
        if (act === 'color') {
            const n = createNote({ ...base, color });
            window.getSelection()?.removeAllRanges();
            hideSelPopup();
            const mark = document.querySelector(`mark[data-note="${n.id}"]`);
            if (mark) showNotePopup(n.id, mark.getBoundingClientRect());
        } else if (act === 'memo') {
            hideSelPopup();
            openMemoEditor({ pending: base });
        } else if (act === 'card') {
            hideSelPopup();
            openCard({ text: p.text || p.quote, mesId: p.mesId });
        } else if (act === 'copy') {
            copyText(p.text || p.quote);
            hideSelPopup();
        }
    });
    placePopup(pop, sel.rect);
}

/** Copy text; on plain-http addresses (ST opened from another device) the clipboard API is missing, so fall back. */
function copyText(text) {
    const fallback = () => {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
        document.body.appendChild(ta); ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch { ok = false; }
        ta.remove();
        if (ok) toastr.success('복사했어요.'); else toastr.warning('이 브라우저에서는 복사가 막혀 있어요.');
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => toastr.success('복사했어요.'), fallback);
    else fallback();
}

function showNotePopup(noteId, rect) {
    hideSelPopup();
    const n = getNote(noteId);
    if (!n) return;
    const pop = themed(document.createElement('div'));
    pop.id = 'stbs-sel-pop';
    pop.dataset.kind = 'note';
    pop.dataset.note = n.id;
    pop.innerHTML = `
        ${colorDots(n.color, true)}
        <span class="stbs-sep"></span>
        <div class="stbs-pop-btn" data-pop="memo" title="메모"><i class="fa-solid fa-note-sticky"></i><span>${n.memo ? '메모 수정' : '메모'}</span></div>
        <div class="stbs-pop-btn" data-pop="card" title="명대사 카드"><i class="fa-solid fa-quote-left"></i><span>카드</span></div>
        <div class="stbs-pop-btn" data-pop="delete" title="삭제"><i class="fa-solid fa-trash-can"></i><span>삭제</span></div>
        ${n.memo ? `<div class="stbs-pop-memo">${esc(clip(n.memo, 140))}</div>` : ''}`;
    bindPopup(pop, (act, color) => {
        if (act === 'color') { updateNote(n.id, { color }); hideSelPopup(); }
        else if (act === 'memo') { hideSelPopup(); openMemoEditor({ note: n }); }
        else if (act === 'card') { hideSelPopup(); openCard({ note: n }); }
        else if (act === 'delete') { hideSelPopup(); deleteNote(n.id); }
    });
    placePopup(pop, rect);
}

function bindPopup(pop, handler) {
    // Keep the text selection alive while tapping buttons.
    pop.addEventListener('pointerdown', e => e.preventDefault());
    pop.addEventListener('mousedown', e => e.preventDefault());
    pop.addEventListener('click', (e) => {
        const dot = e.target.closest('[data-color]');
        if (dot) {
            const v = dot.dataset.color;
            handler('color', v === 'none' ? null : Number(v));
            return;
        }
        const b = e.target.closest('[data-pop]');
        if (b) handler(b.dataset.pop);
    });
}

const onSelectionChange = debounce(() => {
    if (!settings().enabled || !hasChat()) return;
    const sel = readSelection();
    if (sel) showSelPopup(sel);
}, 300);

// ---------------------------------------------------------------- quote card (canvas)

/**
 * Width of a piece of text in the current font, remembered per font: wrapping the same words again
 * (every size tried while fitting, every design preview) costs a lookup instead of a measurement.
 */
const widthCache = new Map();
function textWidth(g, s) {
    const fk = g.letterSpacing && g.letterSpacing !== '0px' ? `${g.font}|${g.letterSpacing}` : g.font;
    let m = widthCache.get(fk);
    if (!m) {
        if (widthCache.size > 40) widthCache.clear();
        m = new Map(); widthCache.set(fk, m);
    }
    let w = m.get(s);
    if (w === undefined) {
        if (m.size > 6000) m.clear();
        w = g.measureText(s).width; m.set(s, w);
    }
    return w;
}
/** Wrapped lines of one text: the same text, font and width give the same lines, so keep the last few. */
const wrapCache = new Map();
function clearTextCaches() { widthCache.clear(); wrapCache.clear(); }
try { document.fonts?.addEventListener?.('loadingdone', clearTextCaches); } catch { /* old browsers */ }
function wrapLines(g, text, maxW) {
    const key = `${g.font}\u0001${g.letterSpacing || ''}\u0001${maxW}\u0001${LOOK.balance ? 1 : 0}\u0001${text}`;
    const hit = wrapCache.get(key);
    if (hit) return hit.slice();
    const lines = wrapLinesRaw(g, text, maxW);
    if (wrapCache.size > 400) wrapCache.delete(wrapCache.keys().next().value);
    wrapCache.set(key, lines);
    return lines.slice();
}
/**
 * v1.22 inline styles inside a card's text. In the text box they read **굵게**, ==형광펜==, __밑줄__,
 * [[포인트 색]]; for layout each pair turns into one invisible switch character.
 */
const MK = { b: '', h: '', u: '', c: '' };
const MK_RE = /[-]/;
const MK_ALL = /[-]/g;
function toMarks(t) {
    return String(t ?? '').replace(/\*\*/g, MK.b).replace(/==/g, MK.h).replace(/__/g, MK.u).replace(/\[\[|\]\]/g, MK.c);
}
/** The text without any style marks (markup or switches). */
const stripMarks = (t) => String(t ?? '').replace(/\*\*|==|__|\[\[|\]\]/g, '').replace(MK_ALL, '');
function boldOf(f) {
    const m = String(f).match(/^(italic\s+)?(\d{3}|bold|normal)\s+/);
    if (!m) return `800 ${f}`;
    const w = Number(m[2]) || (m[2] === 'bold' ? 700 : 400);
    return `${m[1] || ''}${w >= 700 ? 900 : 800} ${f.slice(m[0].length)}`;
}
/** A line cut into runs of one style each; st carries the switches on from the line before. */
function styleRuns(l, st) {
    const out = [];
    let cur = '';
    const push = () => { if (cur) out.push({ t: cur, b: st.b, h: st.h, u: st.u, c: st.c }); cur = ''; };
    for (const ch of l) {
        if (ch === MK.b) { push(); st.b = !st.b; } else if (ch === MK.h) { push(); st.h = !st.h; }
        else if (ch === MK.u) { push(); st.u = !st.u; } else if (ch === MK.c) { push(); st.c = !st.c; }
        else cur += ch;
    }
    push();
    return out;
}
/** Width of a piece of text that may hold style switches (bold letters are wider). */
function advanceStyle(l, st) { styleRuns(l, st); }
function styledWidth(g, s, st) {
    if (!MK_RE.test(s)) { if (!st.b) return textWidth(g, s); }
    const base = g.font, bold = boldOf(base);
    let w = 0;
    for (const r of styleRuns(s, st)) { if (r.b) g.font = bold; w += textWidth(g, r.t); g.font = base; }
    return w;
}
/**
 * v1.23.1 line breaking for Korean, English, Japanese and Chinese.
 * - Korean and English break between words (Hangul words stay whole, like CSS word-break: keep-all;
 *   W3C "Requirements for Hangul Text Layout").
 * - Japanese / Chinese have no spaces: a run is cut into words with the browser's own dictionary
 *   (Intl.Segmenter, Unicode UAX #29), hiragana that follow a word (particles, okurigana) stay with it,
 *   so lines break between phrases the way BudouX does, not in the middle of a word.
 * - Kinsoku (W3C JLREQ / CLREQ): no line starts with a closing mark, 。、, a small kana or ー; no line
 *   ends with an opening bracket. A 。、，． at the very end may hang into the margin (burasage).
 */
const CJK_RE = /[぀-ヿ㐀-䶿一-鿿豈-﫿ｦ-ﾟ]/;
const HIRA_ONLY = /^[ぁ-ゟ]+$/;
const NO_START = /^[、。，．,.!?！？:;：；…‥〜~ー々ゝゞヽヾぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ」』）)】〕〉》］\]}｝”’"'%％・]/;
const NO_END = /[「『（(【〔〈《［\[{｛“‘]$/;
const HANG_RE = /[、。，．]$/;
let segmenters = null;
function cjkPieces(word) {
    let parts;
    try {
        segmenters ||= { ja: new Intl.Segmenter('ja', { granularity: 'word' }), zh: new Intl.Segmenter('zh', { granularity: 'word' }) };
        parts = [...segmenters[/[぀-ヿ]/.test(word) ? 'ja' : 'zh'].segment(word)].map(x => x.segment);
    } catch { parts = [...word]; }
    const out = [];
    for (const p of parts) {
        const prev = out[out.length - 1];
        const glue = prev !== undefined && (NO_START.test(p) || NO_END.test(prev)
            // a particle / okurigana goes with the word before it (phrase = 文節), up to a sensible length
            || (HIRA_ONLY.test(p) && !HIRA_ONLY.test(prev) && !/[、。，．」』）]$/.test(prev) && [...prev + p].length <= 8));
        if (glue) out[out.length - 1] += p; else out.push(p);
    }
    return out;
}
const tokenCache = new Map();
/** A paragraph as breakable pieces: words[k] is followed by seps[k] (a space, or '' inside CJK). */
function lineTokens(para) {
    const hit = tokenCache.get(para);
    if (hit) return hit;
    const lead = (para.match(/^\s+/) || [''])[0];
    const parts = para.slice(lead.length).trimEnd().split(/(\s+)/);
    const words = [], seps = [];
    for (let k = 0; k < parts.length; k += 2) {
        const w = parts[k], sep = parts[k + 1] || '';
        if (!w) continue;
        const pieces = CJK_RE.test(w) ? cjkPieces(w) : [w];
        pieces.forEach((pc, j) => { words.push(pc); seps.push(j === pieces.length - 1 ? sep : ''); });
    }
    if (words.length && lead) words[0] = lead + words[0];
    // a lone closing mark after a space ("… 」") still may not start a line
    for (let k = words.length - 1; k > 0; k--) if (NO_START.test(words[k]) && /^[」』）)】〕〉》］\]}｝”’]+$/.test(words[k]) && seps[k - 1]) { words[k - 1] += seps[k - 1] + words[k]; seps[k - 1] = seps[k]; words.splice(k, 1); seps.splice(k, 1); }
    const out = { words, seps };
    if (tokenCache.size > 300) tokenCache.delete(tokenCache.keys().next().value);
    tokenCache.set(para, out);
    return out;
}
/**
 * v1.25.3 the same pieces for a paragraph with style switches in it: cut as if the switches were not there,
 * then put each one back (a closing one stays with the word before it, an opening one goes with the word
 * after it) and measure every piece in its own style. run.st / run.carry go on from paragraph to paragraph.
 */
function styledTokens(g, para, run) {
    const plain = para.replace(MK_ALL, '');
    const base = lineTokens(plain), words = [], ww = [], from = [];
    const KEY = { [MK.b]: 'b', [MK.h]: 'h', [MK.u]: 'u', [MK.c]: 'c' };
    const on = { ...run.st };
    let p = 0, open = run.carry;
    for (const ch of open) on[KEY[ch]] = !on[KEY[ch]];
    const switches = () => {
        for (; p < para.length && KEY[para[p]]; p++) {
            const k = KEY[para[p]];
            if (on[k] && words.length && !open.includes(para[p])) words[words.length - 1] += para[p]; else open += para[p];
            on[k] = !on[k];
        }
    };
    base.words.forEach((w, k) => {
        words.push('');
        for (const ch of w) {
            // before the first letter a closing switch belongs to the word before
            if (!words[k] && k) { const cur = words.pop(); switches(); words.push(cur); } else switches();
            words[k] += open + ch; open = '';
            p += ch.length;
        }
        for (const ch of base.seps[k]) { switches(); p += ch.length; }
    });
    while (p < para.length) { switches(); p++; }
    run.carry = open;
    for (const w of words) { from.push({ ...run.st }); ww.push(styledWidth(g, w, { ...run.st })); advanceStyle(w, run.st); }
    return { words, seps: base.seps, plain: base.words, ww, from };
}
function wrapLinesRaw(g, text, maxW) {
    const run = MK_RE.test(text) ? { st: { b: false, h: false, u: false, c: false }, carry: '' } : null;
    const lines = [];
    const W = (s) => textWidth(g, s);
    const hangOf = (w) => (HANG_RE.test(w) ? W(w.slice(-1)) : 0);
    const paras = String(text).replace(/\n{3,}/g, '\n\n').split('\n');
    for (const para of paras) {
        if (!(run ? para.replace(MK_ALL, '') : para).trim()) {
            if (run) run.carry += para.replace(/\s+/g, '');
            if (lines.length && lines[lines.length - 1] !== '') lines.push('');
            continue;
        }
        const from = lines.length;
        const tok = run ? styledTokens(g, para, run) : lineTokens(para);
        const { words, seps } = tok;
        const wws = tok.ww || words.map(W), hws = (tok.plain || words).map(hangOf);
        let line = '', lw = 0, broke = false;
        const charBreak = (k) => {
            // a word wider than the line (a URL, a long run without breaks): by characters, kinsoku kept
            broke = true;
            const st = tok.from ? { ...tok.from[k] } : null;
            for (const ch of words[k]) {
                if (st && MK_RE.test(ch)) { line += ch; advanceStyle(ch, st); continue; }
                const cw = st ? styledWidth(g, ch, { ...st }) : W(ch);
                if (lw + cw > maxW && line && !(NO_START.test(ch) && lw + cw - maxW < cw * 1.01)) {
                    if (NO_END.test(line) && line.length > 1) { const last = [...line].pop(); line = line.slice(0, -last.length); lines.push(line); line = last + ch; lw = W(line); }
                    else { lines.push(line); line = ch; lw = cw; }
                } else { line += ch; lw += cw; }
            }
        };
        for (let k = 0; k < words.length; k++) {
            const w = words[k], ww = wws[k];
            if (!line) { if (ww - hws[k] > maxW) charBreak(k); else { line = w; lw = ww; } continue; }
            const sep = seps[k - 1], sw = sep ? W(sep) : 0;
            if (lw + sw + ww - hws[k] <= maxW) { line += sep + w; lw += sw + ww; continue; }
            lines.push(line.trimEnd());
            line = ''; lw = 0;
            if (ww - hws[k] > maxW) charBreak(k); else { line = w; lw = ww; }
        }
        if (line.trim()) lines.push(line.trimEnd());
        const made = lines.length - from;
        if (made >= 2 && !broke) {
            const better = balanceLines(words, seps, made, maxW, W, wws, hws);
            if (better) lines.splice(from, made, ...better);
        }
    }
    return lines;
}

/**
 * v1.23 "균형 줄바꿈": the same words in the same number of lines, but broken so the lines are
 * about equally long and the last line is never a lonely word or two. A minimum-raggedness pass in
 * the spirit of Knuth & Plass (1981, "Breaking paragraphs into lines"): the cost of a line is the
 * square of the room left in it; the last line counts less, and a very short last line costs a lot.
 * Returns null when it can't do better than the plain lines (or the words don't fit at all).
 */
function balanceLines(words, seps, maxLines, maxW, W, ww, hw) {
    if (!LOOK.balance) return null;
    const n = words.length;
    if (n < 3 || n > 900) return null;
    const sw = seps.map(s => (s ? W(s) : 0));
    const cost = new Float64Array(n + 1).fill(Infinity), cnt = new Int32Array(n + 1), nxt = new Int32Array(n + 1);
    cost[n] = 0;
    for (let i = n - 1; i >= 0; i--) {
        let w = 0;
        for (let j = i; j < n; j++) {
            w += ww[j] + (j > i ? sw[j - 1] : 0);
            const eff = w - hw[j];
            if (eff > maxW) break;
            const lastLine = j === n - 1;
            const room = Math.max(0, maxW - eff) / maxW;
            let c = lastLine ? room * room * 0.25 : room * room;
            if (lastLine && eff < maxW * 0.34) c += (0.34 - eff / maxW) * 6;     // a runt
            if (lastLine && j === i && i > 0) c += 1.5;                             // one word alone
            const total = c + cost[j + 1];
            if (cnt[j + 1] + 1 <= maxLines && total < cost[i] - 1e-9) { cost[i] = total; cnt[i] = cnt[j + 1] + 1; nxt[i] = j + 1; }
        }
    }
    if (!isFinite(cost[0]) || cnt[0] !== maxLines) return null;
    const out = [];
    for (let i = 0; i < n;) {
        const j = nxt[i];
        let s = '';
        for (let k = i; k < j; k++) s += words[k] + (k < j - 1 ? seps[k] : '');
        out.push(s.trimEnd());
        i = j;
    }
    return out;
}

/** Split text into one sentence per line (keeps existing paragraph breaks). */
function sentencePerLine(text) {
    return String(text).split(/\n{2,}/).map(par => par
        .replace(/\s*\n\s*/g, ' ')
        .replace(/(\S*?)([.!?。！？…~]+["'”’)\]」』]*)\s+(?=\S)/g, (m, w, pn) => (isAbbrev(w + pn) ? m : `${w}${pn}\n`))
        // Chinese / Japanese put no space after 。！？
        .replace(/([。！？]+[」』）”’]*)(?=[^\s」』）”’。！？…])/g, '$1\n')
        .trim()).filter(Boolean).join('\n\n');
}
/**
 * "자동 문단": tidy a text into easy-to-read paragraphs — every line of dialogue on its own, narration
 * gathered two or three sentences at a time (a long paragraph is cut at sentence ends, short ones stay).
 * Blank lines the writer put in stay as paragraph breaks.
 */
/**
 * v1.23.1 "Mr." "Dr." "e.g." or one initial ("J.") does not end an English sentence (the abbreviation
 * cue of Kiss & Strunk 2006, "Unsupervised Multilingual Sentence Boundary Detection").
 */
const ABBREV = /(?:^|[\s("'“‘])(?:Mr|Mrs|Ms|Mx|Dr|Prof|Sr|Jr|St|Mt|vs|approx|dept|est|fig|no|vol|ch|p|pp|e\.g|i\.e|a\.m|p\.m|U\.S|[A-Z])\.$/i;
const isAbbrev = (s) => ABBREV.test(String(s).trim()) && !/[!?。！？…]$/.test(String(s).trim());
/** How wide a text looks: Hangul, kana and Han are a full em, Latin letters and spaces about half. */
const visLen = (s) => { let n = 0; for (const ch of String(s)) n += /[\u1100-\u11ff\u3040-\u30ff\u3130-\u318f\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/.test(ch) ? 1 : 0.55; return n; };
/** Sentences back into one paragraph: a space between them, none between Chinese / Japanese ones. */
const joinUnits = (list) => list.reduce((a, u) => (!a ? u : a + (CJK_RE.test(a.slice(-2)) && CJK_RE.test(u.slice(0, 2)) || /[。！？」』]$/.test(a) && CJK_RE.test(u.slice(0, 2)) ? '' : ' ') + u), '');
const QUOTE_PAIRS = { '"': '"', '“': '”', '「': '」', '『': '』', "'": "'", '‘': '’' };
function splitUnits(par) {
    const t = par.replace(/\s*\n\s*/g, '\n').replace(/[ \t]+/g, ' ').trim();
    const units = [];
    let cur = '', close = '', talk = false;
    const push = () => { const u = cur.trim(); if (u) units.push(u); cur = ''; };
    for (let k = 0; k < t.length; k++) {
        const ch = t[k], next = t[k + 1] ?? '';
        if (close) {
            cur += ch;
            if (ch === close && (ch !== "'" || !/[\p{L}\p{N}]/u.test(next))) {
                close = '';
                // a line of dialogue that ends its sentence ("…했어." 그가 말했다 → two pieces);
                // a quote in the middle of a sentence ("안녕" 하고 웃었다) stays in it
                if ((talk || /^["“「『‘']/.test(cur.trim())) && /[.!?。！？…~]/.test(cur.trim().slice(-2, -1)) && (/\s/.test(next) || next === '' || (/[」』]/.test(ch) && !/[、。，,\u3041-\u309f]/.test(next)))) push();
                talk = false;
            }
            continue;
        }
        if (ch === '\n') {
            // a single line break: keep the line apart only when it is a line of dialogue
            if (/^["“「『‘]/.test(t.slice(k + 1)) || /["”」』’]$/.test(cur.trim())) push(); else cur += CJK_RE.test(t[k - 1] || '') && CJK_RE.test(t[k + 1] || '') ? '' : ' ';
            continue;
        }
        if (QUOTE_PAIRS[ch] && (!cur || /\s$/.test(cur) || /[「『“‘]/.test(ch)) && t.indexOf(QUOTE_PAIRS[ch], k + 1) !== -1) {
            talk = !cur.trim();
            cur += ch; close = QUOTE_PAIRS[ch];
            continue;
        }
        cur += ch;
        if (/[.!?。！？…~]/.test(ch) && !/[.!?。！？…~)\]」』”’"']/.test(next) && (/\s/.test(next) || next === '' || /[。！？]/.test(ch)) && !(ch === '.' && isAbbrev(cur))) push();
    }
    push();
    return units;
}
function tidyParagraphs(text) {
    const PAR_SOFT = 90, PAR_MAX = 180, PAR_SENT = 3;
    const out = [];
    for (const par of String(text ?? '').replace(/\r/g, '').split(/\n[ \t]*\n+/)) {
        let group = [], len = 0;
        const flush = () => { if (group.length) out.push(joinUnits(group)); group = []; len = 0; };
        for (const u of splitUnits(par)) {
            const talk = /^["“「『‘']/.test(u);
            if (talk) { flush(); out.push(u); continue; }
            const ul = visLen(u);
            if (group.length && (len >= PAR_SOFT || len + ul > PAR_MAX || group.length >= PAR_SENT)) flush();
            group.push(u); len += ul;
        }
        flush();
    }
    return out.join('\n\n');
}
/** The 문장 buttons, for either box. */
function reflowText(v, mode) {
    return mode === 'sentence' ? sentencePerLine(v) : mode === 'tidy' ? tidyParagraphs(v) : mode === 'flow' ? oneParagraph(v) : v;
}
/**
 * "원문에 맞추기": cut the translation into as many paragraphs as the original has, at sentence ends,
 * each about as long (in share of the whole) as its original paragraph.
 */
function matchParagraphs(trans, orig) {
    const op = String(orig || '').split(/\n[ \t]*\n+/).map(x => x.trim()).filter(Boolean);
    const units = String(trans || '').replace(/\r/g, '').split(/\n[ \t]*\n+/).flatMap(p => splitUnits(p));
    if (op.length <= 1 || units.length <= 1) return op.length <= 1 ? oneParagraph(trans) : String(trans || '').trim();
    const n = Math.min(op.length, units.length);
    const ow = op.map(x => x.replace(/\s+/g, '').length || 1);
    // n groups: aim each cut at the same share of the translation as the original has reached
    const oTotal = ow.reduce((a, x) => a + x, 0);
    const uw = units.map(x => x.replace(/\s+/g, '').length || 1);
    const uTotal = uw.reduce((a, x) => a + x, 0);
    const cuts = [];
    let acc = 0, reach = 0, u = 0;
    for (let k = 0; k < n - 1; k++) {
        reach += ow[k];
        const target = uTotal * reach / oTotal;
        // at least one sentence per group, and leave enough for the groups still to come
        let best = Math.max(u + 1, cuts.length ? cuts[cuts.length - 1] + 1 : 1);
        let sum = acc + uw.slice(u, best).reduce((a, x) => a + x, 0);
        while (best < units.length - (n - 1 - k) && Math.abs(sum + uw[best] - target) < Math.abs(sum - target)) { sum += uw[best]; best++; }
        cuts.push(best); acc = sum; u = best;
    }
    const out = [];
    let from = 0;
    for (const c of [...cuts, units.length]) { out.push(joinUnits(units.slice(from, c))); from = c; }
    return out.filter(Boolean).join('\n\n');
}
const oneParagraph = (text) => String(text).replace(/\s*\n+\s*/g, (m, k, all) => (CJK_RE.test(all[k - 1] || '') && CJK_RE.test(all[k + m.length] || '') ? '' : ' ')).replace(/ {2,}/g, ' ').trim();

/** Lay out one text block: returns { lines } where '' marks a paragraph gap. */
function layoutBlock(g, text, font, maxW) {
    g.font = font;
    return wrapLines(g, text, maxW);
}

function rrect(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
}

function fitText(g, s, maxW) {
    s = String(s || '');
    if (g.measureText(s).width <= maxW) return s;
    while (s.length && g.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s + '…';
}

const kNum = (n) => n >= 10000 ? `${(n / 10000).toFixed(1).replace(/\.0$/, '')}만` : n.toLocaleString();

/** Community theme: the quote as a hot post on an invented board, with upvotes and reactions. */
function drawCommunity(canvas, { text, trans = '', transFirst = false, who, chapter, commu = {} }, t) {
    text = stripMarks(text); trans = stripMarks(trans);
    const W = canvas.__stbsW || canvas.width, H = canvas.__stbsH || canvas.height;
    const g = canvas.getContext('2d');
    const seen = [text, trans, who, chapter, commu.title, ...[].concat(commu.comments || [])].map(String);
    const read = hanStack(`${pageFonts().readFont}, sans-serif`, seen);
    const ui = hanStack(`${pageFonts().uiFont}, sans-serif`, seen);
    const r = seeded(commu.seed || 1);
    const views = 3000 + Math.floor(r() * 42000), ups = 180 + Math.floor(r() * 2400), downs = Math.floor(r() * 9);
    const cmCount = 24 + Math.floor(r() * 180);

    g.fillStyle = t.bg[0];
    g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    const X = 44, Y = 44, CW = W - 88, CH = H - 88, IN = 56;
    g.fillStyle = t.card;
    rrect(g, X, Y, CW, CH, 34); g.fill();
    g.textBaseline = 'middle';

    // board header
    g.fillStyle = t.accent;
    rrect(g, X + IN, Y + 44, 22, 22, 6); g.fill();
    g.fillStyle = t.fg;
    g.font = `bold 30px ${ui}`;
    g.fillText('여우굴 · 명대사 게시판', X + IN + 36, Y + 56);
    g.font = `bold 24px ${ui}`;
    const hot = '실시간 베스트';
    const hw = g.measureText(hot).width + 36;
    g.fillStyle = t.soft;
    rrect(g, X + CW - IN - hw, Y + 34, hw, 44, 22); g.fill();
    g.fillStyle = t.accent;
    g.fillText(hot, X + CW - IN - hw + 18, Y + 57);
    g.fillStyle = t.line;
    g.fillRect(X + IN, Y + 108, CW - IN * 2, 2);

    // title
    g.fillStyle = t.fg;
    g.font = `bold 46px ${ui}`;
    const title = commu.title || '이 대사 뭐냐 진짜';
    g.fillText(fitText(g, `[명대사] ${title}`, CW - IN * 2), X + IN, Y + 172);

    // author row
    const ay = Y + 252, ax = X + IN + 32;
    g.fillStyle = t.soft;
    g.beginPath(); g.arc(ax, ay, 32, 0, Math.PI * 2); g.fill();
    if (settings().cardFox && foxImage?.complete && foxImage.naturalWidth) g.drawImage(foxImage, ax - 27, ay - 26, 54, 54);
    g.fillStyle = t.fg;
    g.font = `bold 28px ${ui}`;
    g.fillText(commu.nick || '익명의 여우', ax + 50, ay - 15);
    g.fillStyle = t.sub;
    g.font = `24px ${ui}`;
    g.fillText(`조회 ${kNum(views)}  ·  추천 ${kNum(ups)}  ·  댓글 ${cmCount}  ·  방금 전`, ax + 50, ay + 19);

    // comments block (measured first, laid out from the bottom)
    const comments = (commu.comments || []).map(c => String(c).trim()).filter(Boolean).slice(0, 4);
    const cmW = CW - IN * 2 - 10;
    g.font = `30px ${ui}`;
    const nickBase = Math.floor(r() * (COMMU_NICKS.length - 1));
    const cms = comments.map((c, k) => {
        const lines = wrapLines(g, c, cmW).filter(l => l !== '').slice(0, 2);
        return { lines, nick: COMMU_NICKS[1 + (nickBase + k) % (COMMU_NICKS.length - 1)], likes: Math.max(3, Math.floor(ups * (0.5 - k * 0.12) * (0.6 + r() * 0.5))) };
    });
    const main = String(text || '').trim(), sub = String(trans || '').trim();
    const blocks = sub ? (transFirst ? [[sub, 1], [main, 0.76]] : [[main, 1], [sub, 0.76]]) : [[main, 1]];
    const DIV = 44, PARA = 0.55;
    const tx = X + IN + 52, maxW = CW - IN * 2 - 96;
    const footH = (who || chapter) ? 64 : 0;
    const measure = (size) => {
        let total = sub ? DIV : 0;
        const laid = blocks.map(([txt, sc]) => {
            const fs = Math.round(size * sc), lh = fs * 1.55;
            const lines = layoutBlock(g, txt, `${sc < 1 ? '' : '600 '}${fs}px ${read}`, maxW);
            const h = lines.reduce((a, l) => a + (l === '' ? lh * PARA : lh), 0);
            total += h;
            return { lines, fs, lh, h, sc };
        });
        return { laid, total };
    };
    // The quote comes first: comments step aside (fewer of them) until it fits at a readable size.
    const geom = (n) => {
        const cmH = cms.slice(0, n).reduce((a, c) => a + 46 + c.lines.length * 42 + 26, 0);
        const listTop = Y + CH - 40 - (n ? 66 + cmH : 0);
        const rowY = listTop - (n ? 70 : 90);
        const boxTop = ay + 62, boxBottom = rowY - 64;
        const areaTop = boxTop + 44;
        return { listTop, rowY, boxTop, boxBottom, areaTop, avail: boxBottom - 40 - footH - areaTop };
    };
    let nCm = cms.length, G = geom(nCm);
    while (nCm > 0 && measure(34).total > G.avail) G = geom(--nCm);
    cms.length = nCm;
    const { listTop, rowY, boxTop, boxBottom, areaTop, avail } = G;

    // quote box
    g.fillStyle = t.box;
    rrect(g, X + IN, boxTop, CW - IN * 2, boxBottom - boxTop, 26); g.fill();
    g.fillStyle = t.accent;
    rrect(g, X + IN, boxTop + 30, 8, boxBottom - boxTop - 60, 4); g.fill();
    let size = 52, m;
    for (; size >= 22; size -= 2) { m = measure(size); if (m.total <= avail) break; }
    FIT.fs = m.laid[0]?.fs || 0; FIT.cut = m.total > avail; FIT.max = 52;
    if (m.total > avail) {
        const room = avail - (sub ? DIV : 0);
        for (const b of m.laid) {
            const share = room * (b.h / Math.max(1, m.total - (sub ? DIV : 0)));
            let h = 0; const keep = [];
            for (const l of b.lines) { const lh = l === '' ? b.lh * PARA : b.lh; if (h + lh > share && keep.length) break; keep.push(l); h += lh; }
            while (keep.length && keep[keep.length - 1] === '') { keep.pop(); h -= b.lh * PARA; }
            if (keep.length < b.lines.length && keep.length) keep[keep.length - 1] = keep[keep.length - 1].replace(/.?$/, '…');
            b.lines = keep; b.h = h;
        }
        m.total = m.laid.reduce((a, b) => a + b.h, sub ? DIV : 0);
    }
    let y = areaTop + Math.max(0, (avail - m.total) / 2);
    g.textBaseline = 'alphabetic';
    m.laid.forEach((b, k) => {
        g.font = `${b.sc < 1 ? '' : '600 '}${b.fs}px ${read}`;
        g.fillStyle = b.sc < 1 ? t.sub : t.fg;
        for (const l of b.lines) {
            if (l === '') { y += b.lh * PARA; continue; }
            g.fillText(l, tx, y + b.fs);
            y += b.lh;
        }
        if (sub && k === 0) { g.fillStyle = t.line; g.fillRect(tx, y + DIV / 2 - 1, 60, 3); y += DIV; }
    });
    if (footH) {
        g.fillStyle = t.sub;
        g.font = `bold 26px ${ui}`;
        g.fillText(fitText(g, [who && `— ${who}`, chapter].filter(Boolean).join('  ·  '), maxW), tx, boxBottom - 40);
    }

    // up / down
    g.textBaseline = 'middle';
    g.font = `bold 30px ${ui}`;
    const upT = `▲ 추천 ${kNum(ups)}`, dnT = `▼ ${downs}`;
    const uw = g.measureText(upT).width + 64, dw = g.measureText(dnT).width + 56, gap = 18;
    const bx = X + (CW - uw - dw - gap) / 2;
    g.fillStyle = t.up;
    rrect(g, bx, rowY - 38, uw, 76, 38); g.fill();
    g.fillStyle = '#ffffff';
    g.fillText(upT, bx + 32, rowY + 1);
    g.strokeStyle = t.line; g.lineWidth = 3;
    rrect(g, bx + uw + gap, rowY - 36, dw, 72, 36); g.stroke();
    g.fillStyle = t.sub;
    g.fillText(dnT, bx + uw + gap + 28, rowY + 1);

    // comments
    if (cms.length) {
        let cy = listTop;
        g.fillStyle = t.line;
        g.fillRect(X + IN, cy, CW - IN * 2, 2);
        g.fillStyle = t.fg;
        g.font = `bold 28px ${ui}`;
        g.fillText(`댓글 ${cmCount}`, X + IN, cy + 38);
        cy += 66;
        cms.forEach((c, k) => {
            const best = k === 0;
            const h = 46 + c.lines.length * 42 + 10;
            if (best) { g.fillStyle = t.best; rrect(g, X + IN - 16, cy - 6, CW - IN * 2 + 32, h + 6, 18); g.fill(); }
            let nx = X + IN + 4;
            if (best) {
                g.font = `bold 20px ${ui}`;
                const bw = g.measureText('BEST').width + 20;
                g.fillStyle = t.accent;
                rrect(g, nx, cy + 6, bw, 30, 9); g.fill();
                g.fillStyle = '#ffffff';
                g.fillText('BEST', nx + 10, cy + 22);
                nx += bw + 12;
            }
            g.fillStyle = t.sub;
            g.font = `bold 24px ${ui}`;
            g.fillText(c.nick, nx, cy + 22);
            g.font = `24px ${ui}`;
            const lk = `♥ ${kNum(c.likes)}`;
            g.fillStyle = best ? t.accent : t.sub;
            g.fillText(lk, X + CW - IN - g.measureText(lk).width, cy + 22);
            g.fillStyle = t.fg;
            g.font = `30px ${ui}`;
            c.lines.forEach((l, j) => g.fillText(l, X + IN + 4, cy + 46 + 21 + j * 42));
            cy += h + 16;
        });
    }
}

// ---- name masking: chosen words are covered with a strip of tape on every card (v1.16)

const MASK_TAPES = [
    { name: '크래프트', kind: 'washi', base: '#d8bf8e', pat: 'fiber', ink: 'rgba(110,80,35,.16)' },
    { name: '도트', kind: 'washi', base: '#f5c2cc', pat: 'dots', ink: 'rgba(255,255,255,.9)' },
    { name: '줄무늬', kind: 'washi', base: '#b9e0d2', pat: 'stripe', ink: 'rgba(255,255,255,.75)' },
    { name: '체크', kind: 'washi', base: '#f8df93', pat: 'gingham', ink: 'rgba(222,150,40,.26)' },
    { name: '검정 펜', kind: 'marker', base: '#17171a' },
    { name: '수정테이프', kind: 'correction', base: '#fcfcfa', edge: '#d9d9d3' },
    // v1.21/22 — new ones go at the end so the tape people already picked stays the same
    { name: '블러쉬 하트', kind: 'washi', base: '#f3d3d8', pat: 'hearts', ink: 'rgba(255,255,255,.88)', ink2: '#e9a8b4' },
    { name: '별밤', kind: 'washi', base: '#2f3858', pat: 'stars', ink: '#f2dca6' },
    { name: '들꽃', kind: 'washi', base: '#f6f0e4', pat: 'flowers', ink: '#e3a1ab', ink2: '#b6a6d6', leaf: '#a9bd98', dot: '#e8c477' },
    { name: '파스텔', kind: 'washi', base: '#f9d8cf', pat: 'pastel', ink: 'rgba(255,255,255,.5)' },
    { name: '오로라', kind: 'washi', base: '#dfe6ff', pat: 'holo', ink: 'rgba(255,255,255,.75)' },
    { name: '레이스', kind: 'washi', base: '#fdfaf3', pat: 'lace', ink: 'rgba(176,156,128,.6)' },
    { name: '형광펜', kind: 'highlighter', base: '#ffe27a' },
    { name: '모자이크', kind: 'mosaic', base: '#9a9a9a' },
    { name: '비밀 라벨', kind: 'sticker', base: '#fffdf7', ink: '#b9a58a' },
    // v1.23
    { name: '무지 마스킹', kind: 'washi', base: '#e6d6b8', pat: 'plain', ink: 'rgba(120,90,40,.10)' },
    { name: '모눈', kind: 'washi', base: '#f6f3ec', pat: 'grid', ink: 'rgba(84,128,170,.38)' },
    { name: '수채 번짐', kind: 'washi', base: '#d4e4f3', pat: 'water', ink: '#9fc2e6' },
    { name: '스티치', kind: 'washi', base: '#a7bfa6', pat: 'stitch', ink: 'rgba(255,255,255,.92)' },
    { name: '체리', kind: 'washi', base: '#fbf0ee', pat: 'cherry', ink: '#d6475a', leaf: '#6f9a5b' },
    { name: '골드 포일', kind: 'washi', base: '#d9b86c', pat: 'foil', ink: 'rgba(255,255,255,.6)' },
    { name: '타탄', kind: 'washi', base: '#c9cfe6', pat: 'tartan', ink: 'rgba(60,70,120,.28)', ink2: 'rgba(200,60,70,.45)' },
    { name: '리본', kind: 'ribbon', base: '#c84a5c' },
];

/**
 * v1.23 tape colour: the same tape in a colour of one's own. Pattern inks are worked out from the
 * picked colour (a darker or lighter step of the same hue), so the print always goes with the paper.
 */
const TAPE_GRADS = { pastel: ['#f9d3c8', '#f3d6ea', '#d7e4f6', '#d9efe2'], holo: ['#f6d5f0', '#d3e2ff', '#d5f5ec', '#fbefd2', '#e7d7ff'] };
function colorTape(tape, hex) {
    if (!isHex(hex) || tape.kind === 'mosaic') return tape;
    const t = { ...tape, base: hex };
    const light = lumHex(hex) > 0.55;
    const deep = (k, a) => rgba(shadeHex(hex, -k), a);
    switch (tape.pat || tape.kind) {
        case 'dots': case 'stripe': case 'stitch': case 'foil':
            if (light) t.ink = deep(0.3, 0.55); break;
        case 'hearts': t.ink2 = shadeHex(hex, light ? -0.22 : 0.35); if (light) t.ink = 'rgba(255,255,255,.95)'; break;
        case 'gingham': t.ink = deep(0.35, 0.3); break;
        case 'lace': t.ink = deep(0.38, 0.6); break;
        case 'grid': t.ink = deep(0.45, 0.38); break;
        case 'water': t.ink = shadeHex(hex, -0.14); break;
        case 'plain': t.ink = deep(0.4, 0.1); break;
        case 'tartan': t.ink = deep(0.4, 0.28); break;
        case 'pastel': case 'holo': t.grad = TAPE_GRADS[tape.pat].map(c => mixHex(c, hex, 0.55)); break;
        case 'correction': t.edge = shadeHex(hex, -0.14); break;
        case 'sticker': t.base = mixHex(hex, '#ffffff', 0.84); t.ink = shadeHex(hex, -0.18); break;
        case 'fiber': case 'washi': t.ink = deep(0.5, 0.18); break;
    }
    return t;
}
/** Which tape (and colour) covers this word: its own pick, else the card's tape. */
function maskStyles() {
    const s = settings();
    if (!s.cardMaskStyleBy || typeof s.cardMaskStyleBy !== 'object') s.cardMaskStyleBy = {};
    const k = maskKey();
    if (!s.cardMaskStyleBy[k] || typeof s.cardMaskStyleBy[k] !== 'object') s.cardMaskStyleBy[k] = {};
    return s.cardMaskStyleBy[k];
}
function tapePick(word) {
    const s = settings();
    const own = word ? maskStyles()[String(word).toLowerCase()] : null;
    const defIdx = MASK_TAPES[s.cardMaskTape] ? s.cardMaskTape : 0, defColor = isHex(s.cardMaskColor) ? s.cardMaskColor : '';
    if (!own) return { idx: defIdx, color: defColor, own: false };
    const hasTape = Number.isInteger(own.tape) && !!MASK_TAPES[own.tape];
    // a name with its own tape starts from that tape's colour; a name with only a colour keeps the card's tape
    return { idx: hasTape ? own.tape : defIdx, color: isHex(own.color) ? own.color : hasTape ? '' : defColor, own: true };
}
const tapeOfWord = (word) => { const p = tapePick(word); return colorTape(MASK_TAPES[p.idx], p.color); };

/** The words to hide, longest first (so "패트릭 스미스" wins over "패트릭"). */
/** The tape list belongs to the character (or group) whose chat is open. */
const maskKey = () => libraryKey();
function currentMasks() {
    const s = settings();
    if (!s.cardMasksBy || typeof s.cardMasksBy !== 'object') s.cardMasksBy = {};
    // v1.18: the old shared list goes to the first character a card is made for (and stays a suggestion elsewhere)
    if (!s.cardMasksMoved) { if (s.cardMasks && !s.cardMasksBy[maskKey()]) s.cardMasksBy[maskKey()] = s.cardMasks; s.cardMasksMoved = true; saveSettings(); }
    return s.cardMasksBy[maskKey()] ?? '';
}
function setCurrentMasks(v) {
    const s = settings();
    if (!s.cardMasksBy || typeof s.cardMasksBy !== 'object') s.cardMasksBy = {};
    s.cardMasksBy[maskKey()] = v;
    saveSettings();
}
// ---- v1.24 · 이름·단어 바꾸기: swap words on the card, and fit what is attached to them
// Korean particles change with the last sound of the word before them (은/는, 이/가, 을/를, 과/와, 으로/로 …),
// so a swapped name re-picks its particles; English fixes a/an and keeps capitals; 日本語・中文 particles don't change.

const HANGUL = /[가-힣]/;
/** Does the word end in a consonant sound (받침)? 'l' = ends in ㄹ, true / false, or null = can't tell. */
function batchimOf(word) {
    let w = String(word || '').replace(/[\s"'“”‘’「」『』()\[\]{}<>.,!?…~·:;\-]+$/u, '');
    if (!w) return null;
    const ch = w[w.length - 1], code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) { const j = (code - 0xAC00) % 28; return j === 0 ? false : j === 8 ? 'l' : true; }
    if (code >= 0x3131 && code <= 0x314E) return ch === 'ㄹ' ? 'l' : true;          // a bare consonant (ㅋ, ㅎ)
    if (code >= 0x314F && code <= 0x3163) return false;                               // a bare vowel
    if (/[0-9]/.test(ch)) {
        const digits = (w.match(/[0-9]+$/) || [''])[0];
        const zeros = (digits.match(/0+$/) || [''])[0].length;
        if (zeros && zeros < digits.length) return true;                              // 십·백·천·만
        return [true, 'l', false, true, false, false, true, 'l', 'l', false][Number(ch)]; // 영 일 이 삼 사 오 육 칠 팔 구
    }
    if (/[ぁ-ゖァ-ヺー]/.test(ch)) return /[んン]/.test(ch) ? true : /[っッ]/.test(ch) ? true : false;
    if (/[A-Za-z]/.test(ch)) return latinBatchim(w);
    return null;                                                                       // 漢字 etc.: unknown reading
}
/** How a Latin name ends when read in Korean (Kim 김, Jane 제인, Mike 마이크, Bell 벨, Max 맥스). */
function latinBatchim(w) {
    const word = (w.match(/[A-Za-z]+$/) || [''])[0];
    if (!word) return null;
    // an acronym (or one letter) is read letter by letter: 엘 엠 엔 알 end in a consonant
    if (word.length <= 4 && word === word.toUpperCase() && !/[AEIOU]{2}/.test(word) && (word.length === 1 || !/[AEIOUY]/.test(word.slice(1)))) {
        const last = word[word.length - 1];
        return last === 'L' || last === 'R' ? 'l' : last === 'M' || last === 'N' ? true : false;
    }
    const x = word.toLowerCase();
    if (/(ng|m|n)$/.test(x)) return true;
    if (/[^aeiouy]le$/.test(x) && !/lle$/.test(x)) return false;                       // apple 애플, table 테이블
    if (/l{1,2}e?$/.test(x)) return 'l';                                              // Bell 벨, Kyle 카일, Michelle 미셸
    if (/(ne|me)$/.test(x)) return true;                                              // Jane 제인, Anne 앤
    if (/ck$/.test(x)) return true;                                                   // Jack 잭
    if (/[aeiou][kpb]$/.test(x)) return true;                                         // Nick 닉, Bob 밥, Philip 필립
    if (/[aeiou]t{1,2}$/.test(x)) return true;                                        // Matt 맷, Elliot 엘리엇
    return false;                                                                      // Mark 마크, Ted 테드, Max 맥스, Lucy 루시
}

// [batchim form, vowel form] — longest first when matching
const JOSA_PAIRS = [
    ['으로부터', '로부터'], ['으로서', '로서'], ['으로써', '로써'], ['으로', '로'],
    ['이야말로', '야말로'], ['이든지', '든지'], ['이든가', '든가'], ['이나마', '나마'], ['이니까', '니까'],
    ['이라도', '라도'], ['이라고', '라고'], ['이라는', '라는'], ['이라면', '라면'], ['이라서', '라서'], ['이라니', '라니'], ['이란', '란'], ['이라', '라'],
    ['이에요', '예요'], ['이었', '였'], ['이세요', '세요'], ['이시여', '시여'],
    ['이랑', '랑'], ['이나', '나'], ['이든', '든'], ['이며', '며'], ['이고', '고'], ['이다', '다'], ['이지', '지'], ['이네', '네'], ['이니', '니'], ['이면', '면'], ['이요', '요'], ['이여', '여'], ['이야', '야'],
    ['은', '는'], ['을', '를'], ['과', '와'], ['이', '가'], ['아', '야'],
];
// particles that look the same after any word (used to spot the friendly 이 of 민준이가 / 민준이도)
const JOSA_ANY = ['에게서', '에게', '한테서', '한테', '께서', '에서', '까지', '부터', '보다', '처럼', '같이', '하고', '마저', '조차', '밖에', '에', '의', '도', '만', '께', '뿐', '씨'];
const JOSA_VOWEL = [...new Set([...JOSA_PAIRS.map(p => p[1]), ...JOSA_ANY])].sort((a, b) => b.length - a.length);
const JOSA_ALL = JOSA_PAIRS.flatMap(([b, v]) => [{ s: b, b, v, has: true }, { s: v, b, v, has: false }]).sort((a, b) => b.s.length - a.s.length);

/**
 * The particle right after a swapped word, re-picked for the new word.
 * `oldB` / `newB`: batchimOf the old and new word. Returns [how many letters to replace, the new letters] or null.
 */
function refitJosa(rest, oldB, newB) {
    if (newB === null || !HANGUL.test(rest[0] || '')) return null;
    const nb = !!newB;
    // 민준이가 · 민준이도 · 민준이! — the friendly 이 after a name: kept after a consonant, dropped after a vowel
    if (oldB && rest[0] === '이') {
        const after = rest.slice(1);
        const isPair = JOSA_PAIRS.some(([b]) => b.length > 1 && rest.startsWith(b));
        if (!isPair && (JOSA_VOWEL.some(j => after.startsWith(j)) || /^[!?.,~…♡♥)」』"”'’]/.test(after))) return [1, nb ? '이' : ''];
    }
    for (const j of JOSA_ALL) {
        if (!rest.startsWith(j.s)) continue;
        // only the form that fits the old word is a particle (민준은, 철수는); 로 also follows ㄹ (하늘로)
        if (oldB !== null && j.has !== !!oldB && !(j.v === '로' && j.s === '로' && oldB === 'l')) continue;
        // 아/야 call someone (민준아, 철수야!) and end the word: 민준아빠 is not a call.
        // A lone 야 at a sentence end is "it's" (누구야? 철수야.) → 민준이야
        if ((j.s === '아' || j.s === '야') && HANGUL.test(rest[1] || '')) continue;
        if (j.s === '야') return [1, !nb ? '야' : /^야\s*(?:[.?]|$)/.test(rest) ? '이야' : '아'];
        if (j.b === '으로') return [j.s.length, newB === 'l' || !nb ? j.v : j.b];
        return [j.s.length, nb ? j.b : j.v];
    }
    return null;
}

/** The article before a word: "an" for a vowel sound (an hour, an MP, an 8), "a" otherwise (a user, a one). */
function articleFor(word) {
    const w = String(word || '').trim();
    if (!w) return 'a';
    if (/^[0-9]/.test(w)) {
        const n = (w.match(/^[0-9][0-9,]*/) || [''])[0].replace(/,/g, '');
        return n[0] === '8' || (/^1[18]/.test(n) && n.length % 3 === 2) ? 'an' : 'a';   // an 8, an 18, an 11,000
    }
    const first = (w.match(/^[A-Za-z]+/) || [''])[0];
    if (!first) return 'a';
    if ((first.length > 1 || /^[A-Z](?![a-z])/.test(w)) && first === first.toUpperCase()) return /^[AEFHILMNORSX]/.test(first) ? 'an' : 'a';   // an MP, a UFO
    const x = first.toLowerCase();
    if (/^(hour|honest|honou?r|heir|herb)/.test(x)) return 'an';
    if (/^(uni|use|usu|ura|ure|uri|uro|uti|eu|ewe|one|once|ouija)/.test(x) || /^u[bcfhjkqrst][aeiou]/.test(x)) return 'a';
    return /^[aeiou]/.test(x) ? 'an' : 'a';
}
const isLatin = (ch) => /[A-Za-z0-9À-ɏ]/.test(ch || '');
/** Keep the look of what was there: KIM → LEE, Kim → Lee. */
function matchCase(found, from, to) {
    if (found === from || !/[A-Za-z]/.test(found) || !/[A-Za-z]/.test(to)) return to;
    if (found.length > 1 && found === found.toUpperCase() && found !== found.toLowerCase()) return to.toUpperCase();
    if (/^[A-Z]/.test(found) && /^[a-z]/.test(to)) return to[0].toUpperCase() + to.slice(1);
    // the text wrote it all small (kim) while the rule wrote it with a capital (Kim): write the new word small too
    if (found === found.toLowerCase() && from !== from.toLowerCase() && /[A-Z]/.test(to)) return to.toLowerCase();
    return to;
}

/** The swap list of the open character: [{ from, to, on }]. */
function currentSwaps() {
    const s = settings();
    if (!s.cardSwapsBy || typeof s.cardSwapsBy !== 'object') s.cardSwapsBy = {};
    const list = s.cardSwapsBy[maskKey()];
    return Array.isArray(list) ? list : [];
}
function setCurrentSwaps(list) {
    const s = settings();
    if (!s.cardSwapsBy || typeof s.cardSwapsBy !== 'object') s.cardSwapsBy = {};
    s.cardSwapsBy[maskKey()] = list;
    saveSettings();
}
const activeSwaps = (list = currentSwaps()) => list.filter(r => r && r.on !== false && String(r.from || '').trim()).map(r => ({ from: String(r.from).trim(), to: String(r.to ?? '').trim(), read: String(r.read || '').trim(), readFrom: String(r.readFrom || '').trim() }));
/** v1.25 · 漢字 has no sound to pick 은/는 from: the user writes how it is read (林远 → 임원). */
const HANJA_END = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF][\s"'“”‘’」』)]*$/u;
const needsReading = (word) => HANJA_END.test(String(word || '').trim());
const soundOf = (word, read) => batchimOf(read && needsReading(word) ? read : word);

/**
 * Swap words in one text, all rules at once (so 민준↔깡캐 can trade places), and fix what hangs on them.
 * - Korean word: not glued to a Hangul letter before it; the particle after it is re-picked.
 * - Latin word: whole word, any case; capitals kept; a/an before it fixed.
 * - 日本語・中文: anywhere in the text.
 */
function swapText(text, rules = activeSwaps()) {
    const src = String(text ?? '');
    if (!src || !rules.length) return src;
    const list = rules.map(r => ({ ...r, low: r.from.toLowerCase(), latin: /^[A-Za-z0-9À-ɏ]/.test(r.from) && /[A-Za-z0-9À-ɏ]$/.test(r.from), ko: HANGUL.test(r.from[0]) }))
        .sort((a, b) => b.from.length - a.from.length);
    const low = src.toLowerCase();
    let out = '', i = 0;
    while (i < src.length) {
        let hit = null;
        for (const r of list) {
            if (!(r.latin ? low.startsWith(r.low, i) : src.startsWith(r.from, i))) continue;
            const prev = src[i - 1], next = src[i + r.from.length];
            if (r.latin && (isLatin(prev) || isLatin(next))) continue;
            if (r.ko && prev && HANGUL.test(prev)) continue;
            hit = r; break;
        }
        if (!hit) { out += src[i++]; continue; }
        const found = src.slice(i, i + hit.from.length);
        const to = hit.latin ? matchCase(found, hit.from, hit.to) : hit.to;
        // a / an before an English word
        const art = out.match(/(^|[^A-Za-z])(a|an|A|An|AN)(\s+)$/);
        if (art && hit.to && /^[A-Za-z0-9]/.test(to)) {
            const want = articleFor(to);
            const was = art[2];
            const loud = was === 'AN' || (was === 'A' && /^[A-Z]{2,}$/.test(to.replace(/[^A-Za-z]/g, '')));
            const fixed = loud ? want.toUpperCase() : /^[A-Z]/.test(was) ? want[0].toUpperCase() + want.slice(1) : want;
            out = out.slice(0, out.length - art[2].length - art[3].length) + fixed + art[3];
        }
        out += to;
        i += hit.from.length;
        const fit = refitJosa(src.slice(i, i + 6), soundOf(hit.from, hit.readFrom), to ? soundOf(to, hit.read) : null);
        if (fit) { out += fit[1]; i += fit[0]; }
    }
    return out;
}
/** The card's words with the swaps done (the card editor keeps the original text). */
function swapInfo(info, rules = activeSwaps()) {
    if (!rules.length || !info) return info;
    const sw = (v) => typeof v === 'string' ? swapText(v, rules) : v;
    const out = { ...info, text: sw(info.text), trans: sw(info.trans), who: sw(info.who), chapter: sw(info.chapter), title: sw(info.title) };
    if (info.commu) out.commu = { ...info.commu, title: sw(info.commu.title), nick: sw(info.commu.nick), comments: Array.isArray(info.commu.comments) ? info.commu.comments.map(sw) : info.commu.comments };
    return out;
}

function maskWords(raw = currentMasks()) {
    const list = String(raw || '').split(/[,，、\n]/).map(w => w.trim()).filter(Boolean);
    return [...new Set(list)].sort((a, b) => b.length - a.length);
}

/** Where the words sit inside one drawn string: merged [start, end) ranges. */
function maskRanges(text, words) {
    const low = String(text).toLowerCase();
    const hits = [];
    for (const w of words) {
        const lw = w.toLowerCase();
        let i = low.indexOf(lw);
        while (i !== -1) { hits.push([i, i + lw.length, w]); i = low.indexOf(lw, i + lw.length); }
    }
    hits.sort((a, b) => a[0] - b[0]);
    const out = [];
    for (const h of hits) { const l = out[out.length - 1]; if (l && h[0] < l[1]) l[1] = Math.max(l[1], h[1]); else out.push([...h]); }
    return out;
}

/**
 * A strip of tape centred on (cx, cy): washi paper tape with torn ends and a printed pattern,
 * a black marker line, or a strip of correction tape. Also used as decoration on some cards.
 */
function drawStrip(g, cx, cy, TW, TH, angle, tape, seed = 1) {
    const r = seeded(seed);
    g.save();
    g.translate(cx, cy);
    g.rotate(angle);
    g.translate(-TW / 2, -TH / 2);
    if (tape.kind === 'marker') {
        // two quick passes of a felt pen, slightly uneven
        const j = () => (r() - 0.5) * TH * 0.12;
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = tape.base;
        for (const [lw, a] of [[TH * 1.02, 0.96], [TH * 0.86, 1]]) {
            g.globalAlpha = a; g.lineWidth = lw;
            g.beginPath();
            g.moveTo(TH * 0.42, TH / 2 + j());
            g.quadraticCurveTo(TW / 2, TH / 2 + j() * 2, TW - TH * 0.42, TH / 2 + j());
            g.stroke();
        }
        g.restore();
        return;
    }
    if (tape.kind === 'highlighter') {
        // a chisel-tip highlighter: flat, slanted ends, a second pass a little darker at the edges
        const sl = TH * 0.22;
        const shape = (inset) => { g.beginPath(); g.moveTo(sl + inset, inset); g.lineTo(TW - inset, inset); g.lineTo(TW - sl - inset, TH - inset); g.lineTo(inset, TH - inset); g.closePath(); };
        g.fillStyle = tape.base; shape(0); g.fill();
        g.globalAlpha = 0.35; g.fillStyle = mixHex(tape.base, '#e0a800', 0.35);
        g.fillRect(sl * 0.5, 0, TW - sl, TH * 0.12); g.fillRect(sl * 0.5, TH * 0.88, TW - sl, TH * 0.12);
        g.globalAlpha = 0.25; g.fillStyle = '#ffffff'; g.fillRect(sl, TH * 0.3, TW - sl * 2, TH * 0.08);
        g.restore();
        return;
    }
    if (tape.kind === 'mosaic') {
        // real pixelation of what is under it (the word just drawn); a drawn mosaic if the canvas can't be read
        if (pixelate(g, TW, TH)) { g.restore(); return; }
        const fg = LOOK.fg || '#333', bgc = LOOK.dark ? '#2a2a2a' : '#eeeeee';
        const cell = Math.max(4, TH / 3.2);
        const cols = Math.max(2, Math.round(TW / cell)), rows = 3, cw = TW / cols, rh = TH / rows;
        for (let yy = 0; yy < rows; yy++) for (let xx = 0; xx < cols; xx++) {
            g.fillStyle = mixHex(fg, bgc, 0.35 + r() * 0.45);
            g.fillRect(xx * cw, yy * rh, cw + 0.6, rh + 0.6);
        }
        g.restore();
        return;
    }
    if (tape.kind === 'sticker') {
        // a small paper label: rounded, a dotted border, "비밀" in quiet letters
        g.shadowColor = 'rgba(60,40,20,.18)'; g.shadowBlur = TH * 0.12; g.shadowOffsetY = TH * 0.04;
        roundPath(g, 0, 0, TW, TH, TH * 0.18);
        g.fillStyle = tape.base; g.fill();
        g.shadowColor = 'transparent';
        g.setLineDash([TH * 0.05, TH * 0.06]); g.lineWidth = Math.max(1, TH * 0.035); g.strokeStyle = tape.ink;
        roundPath(g, TH * 0.09, TH * 0.09, TW - TH * 0.18, TH * 0.82, TH * 0.12); g.stroke();
        g.setLineDash([]);
        g.fillStyle = tape.ink;
        const word = TW > TH * 1.5 ? '비밀' : '♡';
        g.font = `600 ${Math.round(TH * 0.38)}px sans-serif`;
        g.textBaseline = 'middle';
        if ('letterSpacing' in g) g.letterSpacing = `${Math.round(TH * 0.06)}px`;
        const qw = g.measureText(word).width;
        CanvasRenderingContext2D.prototype.fillText.call(g, word, (TW - qw) / 2, TH * 0.53);
        if ('letterSpacing' in g) g.letterSpacing = '0px';
        g.restore();
        return;
    }
    if (tape.kind === 'ribbon') {
        // grosgrain ribbon: fine ribs across, a satin sheen, swallow-tail cut ends
        const nt = TH * 0.13;
        const p = new Path2D();
        p.moveTo(0, 0); p.lineTo(TW, 0); p.lineTo(TW - nt, TH / 2); p.lineTo(TW, TH); p.lineTo(0, TH); p.lineTo(nt, TH / 2); p.closePath();
        g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = TH * 0.18; g.shadowOffsetY = TH * 0.06;
        g.fillStyle = tape.base; g.fill(p);
        g.shadowColor = 'transparent';
        g.save(); g.clip(p);
        g.fillStyle = rgba(shadeHex(tape.base, -0.35), 0.16);
        for (let x = 0; x < TW; x += Math.max(2, TH * 0.07)) g.fillRect(x, 0, Math.max(1, TH * 0.025), TH);
        const sh = g.createLinearGradient(0, 0, 0, TH);
        sh.addColorStop(0, 'rgba(255,255,255,.28)'); sh.addColorStop(0.35, 'rgba(255,255,255,.06)'); sh.addColorStop(0.5, 'rgba(255,255,255,.22)'); sh.addColorStop(0.65, 'rgba(0,0,0,.04)'); sh.addColorStop(1, 'rgba(0,0,0,.16)');
        g.fillStyle = sh; g.fillRect(0, 0, TW, TH);
        g.fillStyle = rgba(shadeHex(tape.base, 0.5), 0.55);
        g.fillRect(0, TH * 0.1, TW, Math.max(1, TH * 0.03)); g.fillRect(0, TH * 0.87, TW, Math.max(1, TH * 0.03));
        g.restore();
        g.restore();
        return;
    }
    if (tape.kind === 'correction') {
        g.shadowColor = 'rgba(0,0,0,.16)'; g.shadowBlur = TH * 0.16; g.shadowOffsetY = TH * 0.05;
        roundPath(g, 0, 0, TW, TH, TH * 0.16);
        g.fillStyle = tape.base; g.fill();
        g.shadowColor = 'transparent';
        g.save(); roundPath(g, 0, 0, TW, TH, TH * 0.16); g.clip();
        g.fillStyle = 'rgba(0,0,0,.035)';
        for (let x = TH * 0.2; x < TW; x += TH * 0.22) g.fillRect(x + (r() - 0.5) * 3, 0, 1.2, TH);
        const sh = g.createLinearGradient(0, 0, 0, TH);
        sh.addColorStop(0, 'rgba(255,255,255,.9)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.06)');
        g.fillStyle = sh; g.fillRect(0, 0, TW, TH);
        g.restore();
        g.strokeStyle = tape.edge; g.lineWidth = Math.max(1.5, TH * 0.03);
        roundPath(g, 0, 0, TW, TH, TH * 0.16); g.stroke();
        g.restore();
        return;
    }
    // washi: straight long edges, torn short ends
    const st = Math.max(3, TH / 9), d = TH * 0.09;
    const r0 = seeded(Math.floor(r() * 1e9) + 1);
    // draw the outline once into a Path2D so fill, clip and shadow share the exact edge
    const p2 = new Path2D();
    {
        const rr = r0;
        p2.moveTo(rr() * d * 0.5, 0);
        p2.lineTo(TW - rr() * d * 0.5, 0);
        for (let y = st; y < TH; y += st) p2.lineTo(TW - rr() * d, y);
        p2.lineTo(TW - rr() * d * 0.5, TH);
        p2.lineTo(rr() * d * 0.5, TH);
        for (let y = TH - st; y > 0; y -= st) p2.lineTo(rr() * d, y);
        p2.closePath();
    }
    g.shadowColor = 'rgba(0,0,0,.2)'; g.shadowBlur = TH * 0.2; g.shadowOffsetY = TH * 0.07;
    g.fillStyle = tape.base;
    if (tape.pat === 'pastel') {
        const gr = g.createLinearGradient(0, 0, TW, TH * 0.4);
        const st = tape.grad || TAPE_GRADS.pastel;
        st.forEach((c, k) => gr.addColorStop(k / (st.length - 1), c));
        g.fillStyle = gr;
    } else if (tape.pat === 'holo') {
        const gr = g.createLinearGradient(0, 0, TW, TH);
        const st = tape.grad || TAPE_GRADS.holo;
        st.forEach((c, k) => gr.addColorStop(k / (st.length - 1), c));
        g.fillStyle = gr;
    }
    g.fill(p2);
    g.shadowColor = 'transparent';
    g.save(); g.clip(p2);
    g.fillStyle = tape.ink;
    if (tape.pat === 'dots') {
        const sp = TH * 0.34, rad = TH * 0.075;
        for (let row = 0, y = sp * 0.5; y < TH + sp; y += sp * 0.86, row++)
            for (let x = (row % 2 ? sp / 2 : 0); x < TW + sp; x += sp) { g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill(); }
    } else if (tape.pat === 'stripe') {
        const sp = TH * 0.34, bw = TH * 0.13;
        for (let x = -TH; x < TW + TH; x += sp) { g.beginPath(); g.moveTo(x, TH); g.lineTo(x + TH * 0.6, 0); g.lineTo(x + TH * 0.6 + bw, 0); g.lineTo(x + bw, TH); g.closePath(); g.fill(); }
    } else if (tape.pat === 'hearts') {
        // small hearts, white and rose by turns, in a loose half-drop
        const sp = TH * 0.4, hs = TH * 0.085;
        for (let row = 0, y = sp * 0.45; y < TH + sp; y += sp * 0.82, row++)
            for (let x = (row % 2 ? sp / 2 : 0) + sp * 0.3, c = row; x < TW + sp; x += sp, c++) { g.fillStyle = c % 3 ? tape.ink : tape.ink2; heartPath(g, x, y, hs); }
    } else if (tape.pat === 'stars') {
        // a fine scatter of light, a few small four-point sparkles
        for (let k = 0; k < TW / (TH * 0.07); k++) { g.globalAlpha = 0.35 + r() * 0.5; g.beginPath(); g.arc(r() * TW, r() * TH, TH * (0.012 + r() * 0.018), 0, Math.PI * 2); g.fill(); }
        g.globalAlpha = 0.95;
        for (let k = 0; k < TW / (TH * 0.55); k++) sparkle(g, r() * TW, TH * (0.2 + r() * 0.6), TH * (0.05 + r() * 0.04));
        g.globalAlpha = 1;
    } else if (tape.pat === 'flowers') {
        // tiny wildflowers with a leaf, rose and lilac by turns
        const sp = TH * 0.46;
        for (let row = 0, y = TH * 0.28; y < TH + sp; y += sp * 0.78, row++)
            for (let x = (row % 2 ? sp / 2 : 0) + sp * 0.2, c = row; x < TW + sp; x += sp, c++) {
                const fr = TH * 0.055;
                g.fillStyle = tape.leaf; g.beginPath(); g.ellipse(x + fr * 1.6, y + fr * 1.3, fr * 0.9, fr * 0.42, 0.7, 0, Math.PI * 2); g.fill();
                g.fillStyle = c % 2 ? tape.ink : tape.ink2;
                for (let q = 0; q < 5; q++) { const an = q / 5 * Math.PI * 2 + c; g.beginPath(); g.arc(x + Math.cos(an) * fr, y + Math.sin(an) * fr, fr * 0.72, 0, Math.PI * 2); g.fill(); }
                g.fillStyle = tape.dot; g.beginPath(); g.arc(x, y, fr * 0.5, 0, Math.PI * 2); g.fill();
            }
    } else if (tape.pat === 'pastel') {
        // a soft sheen across the middle
        const sh = g.createLinearGradient(0, 0, 0, TH);
        sh.addColorStop(0.25, 'rgba(255,255,255,0)'); sh.addColorStop(0.45, 'rgba(255,255,255,.45)'); sh.addColorStop(0.65, 'rgba(255,255,255,0)');
        g.fillStyle = sh; g.fillRect(0, 0, TW, TH);
    } else if (tape.pat === 'holo') {
        // thin diagonal streaks of light and a few glints
        g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = Math.max(1, TH * 0.02);
        for (let x = -TH; x < TW + TH; x += TH * 0.32) { g.beginPath(); g.moveTo(x, TH); g.lineTo(x + TH * 0.7, 0); g.stroke(); }
        g.fillStyle = tape.ink;
        for (let k = 0; k < TW / (TH * 0.6); k++) sparkle(g, r() * TW, TH * (0.2 + r() * 0.6), TH * (0.04 + r() * 0.04));
    } else if (tape.pat === 'lace') {
        // scalloped lace along both long edges, eyelets down the middle
        g.strokeStyle = tape.ink; g.lineWidth = Math.max(1, TH * 0.022);
        const sc = TH * 0.16;
        for (let x = sc / 2; x < TW + sc; x += sc) {
            g.beginPath(); g.arc(x, TH * 0.16, sc * 0.5, 0, Math.PI); g.stroke();
            g.beginPath(); g.arc(x, TH * 0.84, sc * 0.5, Math.PI, Math.PI * 2); g.stroke();
        }
        for (let x = sc; x < TW; x += sc * 1.4) {
            g.beginPath(); g.ellipse(x, TH / 2, TH * 0.06, TH * 0.09, 0, 0, Math.PI * 2); g.stroke();
            g.fillStyle = tape.ink; g.beginPath(); g.arc(x + sc * 0.7, TH / 2, TH * 0.018, 0, Math.PI * 2); g.fill();
        }
    } else if (tape.pat === 'plain') {
        // matte masking paper: soft crepe lines, nothing printed
        for (let k = 0; k < TW / (TH * 0.05); k++) { g.globalAlpha = 0.4 + r() * 0.6; g.fillRect(r() * TW, 0, Math.max(1, TH * 0.012), TH); }
        g.globalAlpha = 1;
    } else if (tape.pat === 'grid') {
        const sp = TH * 0.2, lw = Math.max(1, TH * 0.02);
        for (let x = sp * 0.5; x < TW; x += sp) g.fillRect(x, 0, lw, TH);
        for (let y = sp * 0.5; y < TH; y += sp) g.fillRect(0, y, TW, lw);
    } else if (tape.pat === 'water') {
        // watercolour: soft blooms of a deeper tone with darker rims
        for (let k = 0; k < Math.max(3, TW / (TH * 0.7)); k++) {
            const cx = r() * TW, cy = TH * (0.2 + r() * 0.6), rr = TH * (0.35 + r() * 0.45);
            const gr = g.createRadialGradient(cx, cy, rr * 0.2, cx, cy, rr);
            gr.addColorStop(0, rgba(tape.ink.startsWith('#') ? tape.ink : '#9fc2e6', 0.35)); gr.addColorStop(0.85, rgba(tape.ink.startsWith('#') ? tape.ink : '#9fc2e6', 0.55)); gr.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rr * 1.3, rr, r() * 3, 0, Math.PI * 2); g.fill();
        }
    } else if (tape.pat === 'stitch') {
        // running stitches along both long edges
        g.strokeStyle = tape.ink; g.lineWidth = Math.max(1, TH * 0.05); g.lineCap = 'round';
        g.setLineDash([TH * 0.14, TH * 0.1]);
        for (const y of [TH * 0.2, TH * 0.8]) { g.beginPath(); g.moveTo(0, y); g.lineTo(TW, y); g.stroke(); }
        g.setLineDash([]);
    } else if (tape.pat === 'cherry') {
        // pairs of cherries on a stem, a leaf on every other
        const sp = TH * 0.62;
        for (let row = 0, y = TH * 0.42; y < TH + sp; y += sp * 0.9, row++)
            for (let x = (row % 2 ? sp / 2 : 0) + sp * 0.25, c = row; x < TW + sp; x += sp, c++) {
                const cr = TH * 0.075;
                g.strokeStyle = tape.leaf; g.lineWidth = Math.max(1, TH * 0.018);
                g.beginPath(); g.moveTo(x - cr, y); g.quadraticCurveTo(x, y - TH * 0.18, x + cr * 0.6, y - TH * 0.22); g.moveTo(x + cr * 1.3, y + cr * 0.3); g.quadraticCurveTo(x + cr * 1.1, y - TH * 0.12, x + cr * 0.6, y - TH * 0.22); g.stroke();
                if (c % 2) { g.fillStyle = tape.leaf; g.beginPath(); g.ellipse(x + cr * 1.6, y - TH * 0.21, cr * 0.9, cr * 0.4, -0.4, 0, Math.PI * 2); g.fill(); }
                g.fillStyle = tape.ink;
                g.beginPath(); g.arc(x - cr, y + cr * 0.2, cr, 0, Math.PI * 2); g.fill();
                g.beginPath(); g.arc(x + cr * 1.3, y + cr * 0.5, cr, 0, Math.PI * 2); g.fill();
                g.fillStyle = 'rgba(255,255,255,.55)';
                g.beginPath(); g.arc(x - cr * 1.3, y - cr * 0.2, cr * 0.28, 0, Math.PI * 2); g.fill();
            }
    } else if (tape.pat === 'foil') {
        // metallic foil: a bright band of light and fine brushed lines
        const gr = g.createLinearGradient(0, 0, TW, TH);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.42, tape.ink); gr.addColorStop(0.5, 'rgba(255,255,255,.85)'); gr.addColorStop(0.58, tape.ink); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, TW, TH);
        g.fillStyle = 'rgba(0,0,0,.06)';
        for (let y = 0; y < TH; y += Math.max(2, TH * 0.06)) g.fillRect(0, y, TW, 1);
    } else if (tape.pat === 'tartan') {
        // a tartan: wide soft bands both ways, a thin bright thread through them
        const sp = TH * 0.5;
        for (let x = 0; x < TW; x += sp) g.fillRect(x, 0, sp * 0.42, TH);
        for (let y = 0; y < TH; y += sp) g.fillRect(0, y, TW, sp * 0.42);
        g.fillStyle = tape.ink2;
        for (let x = sp * 0.2; x < TW; x += sp) g.fillRect(x, 0, Math.max(1, TH * 0.03), TH);
        for (let y = sp * 0.2; y < TH; y += sp) g.fillRect(0, y, TW, Math.max(1, TH * 0.03));
    } else if (tape.pat === 'gingham') {
        const sp = TH * 0.36, bw = TH * 0.18;
        for (let x = 0; x < TW; x += sp) g.fillRect(x, 0, bw, TH);
        for (let y = 0; y < TH; y += sp) g.fillRect(0, y, TW, bw);
    } else {
        // kraft fibres
        for (let k = 0; k < TW / 6; k++) {
            g.globalAlpha = 0.35 + r() * 0.5;
            g.fillRect(r() * TW, r() * TH, 4 + r() * TH * 0.5, 1);
        }
        g.globalAlpha = 1;
    }
    // the light catches the top of the tape; a soft crease runs along it
    const sh = g.createLinearGradient(0, 0, 0, TH);
    sh.addColorStop(0, 'rgba(255,255,255,.32)'); sh.addColorStop(0.42, 'rgba(255,255,255,.04)'); sh.addColorStop(1, 'rgba(0,0,0,.07)');
    g.fillStyle = sh; g.fillRect(0, 0, TW, TH);
    g.fillStyle = 'rgba(255,255,255,.22)';
    g.fillRect(0, TH * (0.55 + (r() - 0.5) * 0.2), TW, Math.max(1, TH * 0.025));
    g.restore();
    g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 1;
    g.stroke(p2);
    g.restore();
}

function sparkle(g, x, y, s) {
    g.beginPath();
    g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s);
    g.closePath(); g.fill();
}
/** Pixelate the box (0,0)-(TW,TH) of the current drawing space in place. False when the canvas can't be read. */
function pixelate(g, TW, TH) {
    try {
        const m = g.getTransform();
        const pts = [[0, 0], [TW, 0], [0, TH], [TW, TH]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
        const x0 = Math.max(0, Math.floor(Math.min(...pts.map(p => p[0])))), y0 = Math.max(0, Math.floor(Math.min(...pts.map(p => p[1]))));
        const x1 = Math.min(g.canvas.width, Math.ceil(Math.max(...pts.map(p => p[0])))), y1 = Math.min(g.canvas.height, Math.ceil(Math.max(...pts.map(p => p[1]))));
        const w = x1 - x0, h = y1 - y0;
        if (w < 2 || h < 2) return true;
        const cell = Math.max(2, Math.round(h / 3.4));
        const img = g.getImageData(x0, y0, w, h), d = img.data;
        for (let by = 0; by < h; by += cell) for (let bx = 0; bx < w; bx += cell) {
            let R = 0, G = 0, B = 0, A = 0, n = 0;
            for (let y = by; y < Math.min(h, by + cell); y++) for (let x = bx; x < Math.min(w, bx + cell); x++) { const k = (y * w + x) * 4; R += d[k]; G += d[k + 1]; B += d[k + 2]; A += d[k + 3]; n++; }
            R /= n; G /= n; B /= n; A /= n;
            for (let y = by; y < Math.min(h, by + cell); y++) for (let x = bx; x < Math.min(w, bx + cell); x++) { const k = (y * w + x) * 4; d[k] = R; d[k + 1] = G; d[k + 2] = B; d[k + 3] = A; }
        }
        g.putImageData(img, x0, y0);
        return true;
    } catch { return false; }
}
function heartPath(g, x, y, s) {
    g.beginPath();
    g.moveTo(x, y + s * 0.9);
    g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.2, x, y - s * 0.35);
    g.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
    g.fill();
}

/** Tape over one masked word: a little longer than the word, never quite straight. */
function drawTape(g, x, top, w, h, seed, tape) {
    const r = seeded(seed);
    const flat = tape.kind === 'correction' || tape.kind === 'mosaic' || tape.kind === 'sticker' || tape.kind === 'highlighter';
    const pad = () => h * (tape.kind === 'ribbon' ? 0.15 : flat ? 0.08 : tape.kind === 'marker' ? 0.02 : 0.1 + r() * 0.04);
    const padL = pad(), padR = pad();
    const TW = w + padL + padR;
    const tilt = tape.kind === 'marker' ? (r() - 0.5) * 0.02 : flat ? 0 : (r() - 0.5) * 0.05;
    drawStrip(g, x - padL + TW / 2, top + h / 2, TW, h, tilt, tape, seed);
}

/** Make every fillText on this card cover the masked words with tape right after drawing them. */
function maskContext(g) {
    if (g.__stbsMask) return;
    g.__stbsMask = true;
    const fill = CanvasRenderingContext2D.prototype.fillText;
    g.fillText = function (text, x, y, maxWidth) {
        if (maxWidth === undefined) fill.call(this, text, x, y); else fill.call(this, text, x, y, maxWidth);
        const words = this.__stbsWords;
        if (!words?.length || text == null) return;
        const str = String(text);
        const ranges = maskRanges(str, words);
        if (!ranges.length) return;
        const fs = Number((this.font.match(/(\d+(?:\.\d+)?)px/) || [])[1]) || 30;
        const total = this.measureText(str).width;
        const scale = maxWidth !== undefined && total > maxWidth ? maxWidth / total : 1;
        const al = this.textAlign;
        const x0 = al === 'center' ? x - total * scale / 2 : (al === 'right' || al === 'end') ? x - total * scale : x;
        const bl = this.textBaseline;
        const top = bl === 'middle' ? y - fs * 0.62 : (bl === 'top' || bl === 'hanging') ? y - fs * 0.08 : y - fs * 0.92;
        this.save();
        this.shadowColor = 'transparent';
        this.globalAlpha = 1;   // a tape never lets the name show through (typewriter ink fades lines)
        for (const [a, b, word] of ranges) {
            const sx = x0 + this.measureText(str.slice(0, a)).width * scale;
            const w = this.measureText(str.slice(a, b)).width * scale;
            drawTape(this, sx, top, w, fs * 1.2, Math.round(sx * 7 + y * 13 + a * 31), this.__stbsTapeOf?.(word) || this.__stbsTape || MASK_TAPES[0]);
        }
        this.restore();
    };
}
/** v1.16.1 changed the tape list; keep the look people picked before. */
function migrateTape(s) {
    if (s.cardMaskTapeV === 2) return;
    s.cardMaskTape = ({ 0: 0, 1: 5, 2: 1, 3: 4 })[s.cardMaskTape] ?? 0;
    s.cardMaskTapeV = 2;
}
function armMasks(g) {
    maskContext(g);
    const s = settings();
    migrateTape(s);
    g.__stbsWords = maskWords();
    const memo = new Map();
    g.__stbsTapeOf = (word) => { const k = String(word || '').toLowerCase(); if (!memo.has(k)) memo.set(k, tapeOfWord(k)); return memo.get(k); };
    g.__stbsTape = tapeOfWord('');
}

/** CSS look of a tape for its button. */
function tapeSwatch(t) {
    if (t.pat === 'dots') return `radial-gradient(circle, ${t.ink} 26%, transparent 28%) 0 0 / 7px 7px, ${t.base}`;
    if (t.pat === 'stripe') return `repeating-linear-gradient(60deg, ${t.ink} 0 2px, transparent 2px 6px), ${t.base}`;
    if (t.pat === 'gingham') return `repeating-linear-gradient(0deg, ${t.ink} 0 3px, transparent 3px 6px), repeating-linear-gradient(90deg, ${t.ink} 0 3px, transparent 3px 6px), ${t.base}`;
    if (t.pat === 'hearts') return `radial-gradient(circle, ${t.ink} 22%, transparent 26%) 0 0 / 7px 7px, ${t.base}`;
    if (t.pat === 'flowers') return `radial-gradient(circle, ${t.ink} 22%, transparent 26%) 0 0 / 8px 8px, radial-gradient(circle, ${t.ink2} 20%, transparent 24%) 4px 4px / 8px 8px, ${t.base}`;
    if (t.pat === 'stars') return `radial-gradient(circle, ${t.ink} 12%, transparent 16%) 1px 2px / 6px 5px, ${t.base}`;
    if (t.pat === 'pastel') return `linear-gradient(100deg, ${(t.grad || TAPE_GRADS.pastel).join(', ')})`;
    if (t.pat === 'holo') return `repeating-linear-gradient(120deg, rgba(255,255,255,.5) 0 1px, transparent 1px 5px), linear-gradient(120deg, ${(t.grad || TAPE_GRADS.holo).join(', ')})`;
    if (t.pat === 'plain') return `repeating-linear-gradient(90deg, ${t.ink} 0 1px, transparent 1px 4px), ${t.base}`;
    if (t.pat === 'grid') return `repeating-linear-gradient(0deg, ${t.ink} 0 1px, transparent 1px 5px), repeating-linear-gradient(90deg, ${t.ink} 0 1px, transparent 1px 5px), ${t.base}`;
    if (t.pat === 'water') return `radial-gradient(circle at 30% 40%, ${t.ink} 0 30%, transparent 55%), radial-gradient(circle at 75% 65%, ${t.ink} 0 25%, transparent 50%), ${t.base}`;
    if (t.pat === 'stitch') return `linear-gradient(90deg, ${t.ink} 50%, transparent 50%) 0 22% / 6px 2px repeat-x, linear-gradient(90deg, ${t.ink} 50%, transparent 50%) 0 78% / 6px 2px repeat-x, ${t.base}`;
    if (t.pat === 'cherry') return `radial-gradient(circle, ${t.ink} 30%, transparent 34%) 0 0 / 9px 9px, ${t.base}`;
    if (t.pat === 'foil') return `linear-gradient(120deg, ${t.base} 20%, #fff8e0 50%, ${t.base} 80%)`;
    if (t.pat === 'tartan') return `repeating-linear-gradient(0deg, ${t.ink} 0 4px, transparent 4px 9px), repeating-linear-gradient(90deg, ${t.ink} 0 4px, transparent 4px 9px), ${t.base}`;
    if (t.kind === 'ribbon') return `repeating-linear-gradient(90deg, rgba(0,0,0,.12) 0 1px, transparent 1px 3px), linear-gradient(180deg, rgba(255,255,255,.3), transparent 45%, rgba(0,0,0,.15)), ${t.base}`;
    if (t.pat === 'lace') return `radial-gradient(circle at 50% 0, transparent 2px, ${t.ink} 2.5px, transparent 3.2px) 0 0 / 6px 6px, ${t.base}`;
    if (t.kind === 'highlighter') return t.base;
    if (t.kind === 'mosaic') return 'conic-gradient(#8a8a8a 25%, #c4c4c4 0 50%, #a2a2a2 0 75%, #d6d6d6 0) 0 0 / 8px 8px';
    if (t.kind === 'sticker') return t.base;
    return t.base;
}

/** The "이름 가리기" box for every card editor. */
const TAPE_COLORS = ['#e8a0ad', '#f2c48d', '#efe08a', '#a9d1a0', '#9cc7e6', '#b7a6e0', '#d9c3a5', '#8b8f99', '#2f3858', '#c84a5c'];
let maskTarget = '';      // '' = the card's tape (every name); a word = that name's own tape
function maskSectionHtml() {
    const s = settings();
    migrateTape(s);
    const c = ctx();
    const have = maskWords();
    // names of this chat, plus words from the old shared list (before every character had its own)
    const names = [...new Set([c.name2, c.name1, ...maskWords(s.cardMasks)].filter(Boolean))].filter(n => !have.includes(n)).slice(0, 8);
    const who = c.groupId ? '이 그룹' : (c.name2 ? `${c.name2}` : '이 캐릭터');
    return swapSectionHtml(who) + `<section class="stbs-cx-sec stbs-mask-box">
        <div class="stbs-cx-h">이름 가리기 <span class="stbs-dim">테이프 · ${esc(who)} 전용</span></div>
        <input id="stbs-card-mask" class="text_pole" placeholder="가릴 이름 (쉼표로 여러 개)" value="${esc(currentMasks())}">
        ${names.length ? `<div class="stbs-mask-sugg">${names.map(n => `<button type="button" class="stbs-chip" data-mask-add="${esc(n)}"><i class="fa-solid fa-plus"></i> ${esc(n)}</button>`).join('')}</div>` : ''}
        <div class="stbs-mask-tapes">${maskTapesHtml()}</div>
        <div class="stbs-hint">적은 단어만 테이프로 덮고, 뒤에 붙은 은·는·이·가는 그대로 둬요. 이름을 골라 그 이름만 다른 테이프·색을 줄 수 있어요. 목록은 캐릭터마다 따로 기억해요.</div>
    </section>`;
}
/** v1.24 "이름·단어 바꾸기": rows of 원래 말 → 바꿀 말. */
function swapSectionHtml(who) {
    return `<section class="stbs-cx-sec stbs-swap-box">
        <div class="stbs-cx-h">이름·단어 바꾸기 <span class="stbs-dim">${esc(who)} 전용</span></div>
        <div class="stbs-swap-list">${swapRowsHtml()}</div>
        <div class="stbs-hint">카드에만 바뀌고 채팅과 적은 글은 그대로예요. 한국어는 뒤에 붙은 은/는·이/가·을/를·와/과·으로/로·아/야도 새 말에 맞춰 고치고, 영어는 단어째로 바꾸며 a/an도 맞춰요. 일본어·중국어는 조사가 안 바뀌어서 글자 그대로 바꿔요.</div>
    </section>`;
}
/** 민준은 · 민준이 · 민준을 → 깡캐는 · 깡캐가 · 깡캐를 */
function swapExample(from, to, read = '', readFrom = '') {
    from = String(from || '').trim(); to = String(to || '').trim();
    if (!from) return '';
    if (!to) return '카드에서 이 말을 지워요.';
    const b = soundOf(from, readFrom), nb = soundOf(to, read);
    if (/^[A-Za-z0-9]/.test(from) && /^[A-Za-z0-9]/.test(to)) { const en = `${articleFor(from)} ${from}`; return `${esc(en)} <i class="fa-solid fa-arrow-right"></i> <b>${esc(swapText(en, [{ from, to }]))}</b>`; }
    if (b === null || nb === null) return nb === null && HANGUL.test(from) ? '뒤에 붙은 조사는 그대로 둬요. 아래 "읽는 법"에 한글로 적으면 조사도 맞춰요.' : '';
    const pick = (x, y) => b ? x : y;
    const one = `${from}${pick('은', '는')} · ${from}${pick('이', '가')} · ${from}${pick('을', '를')} · ${from}${b === 'l' || !b ? '로' : '으로'}`;
    return `${esc(one)} <i class="fa-solid fa-arrow-right"></i> <b>${esc(swapText(one, [{ from, to, read, readFrom }]))}</b>`;
}
/** 林远 읽는 법 [임원] — only for a side that ends in 漢字. */
function swapReadHtml(r) {
    const box = (word, key, val) => `<label class="stbs-swap-read"><span>${esc(word)} 읽는 법</span><input class="text_pole" data-swap-${key} value="${esc(val || '')}" placeholder="한글로 (예: 임원)" aria-label="${esc(word)} 읽는 법"></label>`;
    return (needsReading(r.from) ? box(String(r.from).trim(), 'readfrom', r.readFrom) : '') + (needsReading(r.to) ? box(String(r.to).trim(), 'read', r.read) : '');
}
function swapRowsHtml() {
    const list = currentSwaps();
    const c = ctx();
    const used = list.map(r => String(r.from || '').trim());
    const names = [...new Set([c.name2, c.name1].filter(Boolean))].filter(n => !used.includes(n));
    const rows = list.map((r, k) => `<div class="stbs-swap-row ${r.on === false ? 'off' : ''}" data-swap-i="${k}">
            <button type="button" class="stbs-swap-on" data-swap-on title="${r.on === false ? '켜기' : '잠깐 끄기'}" aria-pressed="${r.on !== false}"><i class="fa-solid ${r.on === false ? 'fa-toggle-off' : 'fa-toggle-on'}"></i></button>
            <input class="text_pole" data-swap-from value="${esc(r.from || '')}" placeholder="원래 말" aria-label="원래 말">
            <i class="fa-solid fa-arrow-right stbs-swap-arrow"></i>
            <input class="text_pole" data-swap-to value="${esc(r.to || '')}" placeholder="바꿀 말" aria-label="바꿀 말">
            <button type="button" class="stbs-swap-del" data-swap-del title="지우기"><i class="fa-solid fa-xmark"></i></button>
            <div class="stbs-swap-reads">${swapReadHtml(r)}</div>
            <div class="stbs-swap-eg">${swapExample(r.from, r.to, r.read, r.readFrom)}</div>
        </div>`).join('');
    return `${rows}<div class="stbs-mask-sugg stbs-swap-add">
            <button type="button" class="stbs-chip" data-swap-new><i class="fa-solid fa-plus"></i> 바꿀 말 추가</button>
            ${names.map(n => `<button type="button" class="stbs-chip" data-swap-name="${esc(n)}"><i class="fa-solid fa-plus"></i> ${esc(n)}</button>`).join('')}
        </div>`;
}
function bindSwapSection(body, redraw) {
    const box = body.querySelector('.stbs-swap-list');
    if (!box) return;
    const repaint = (focus) => {
        box.innerHTML = swapRowsHtml();
        if (focus != null) box.querySelector(`[data-swap-i="${focus.i}"] [data-swap-${focus.f}]`)?.focus();
    };
    const later = debounce(redraw, 160);
    const rowOf = (el) => Number(el.closest('[data-swap-i]')?.dataset.swapI);
    box.addEventListener('click', (e) => {
        const list = currentSwaps().slice();
        if (e.target.closest('[data-swap-new]') || e.target.closest('[data-swap-name]')) {
            e.stopPropagation();
            const from = e.target.closest('[data-swap-name]')?.dataset.swapName || '';
            list.push({ from, to: '', on: true });
            setCurrentSwaps(list);
            repaint({ i: list.length - 1, f: from ? 'to' : 'from' });
            return;
        }
        const k = rowOf(e.target);
        if (!Number.isInteger(k) || !list[k]) return;
        if (e.target.closest('[data-swap-del]')) { e.stopPropagation(); list.splice(k, 1); setCurrentSwaps(list); repaint(); redraw(); return; }
        if (e.target.closest('[data-swap-on]')) { e.stopPropagation(); list[k] = { ...list[k], on: list[k].on === false }; setCurrentSwaps(list); repaint(); redraw(); }
    });
    box.addEventListener('input', (e) => {
        const inp = e.target.closest('[data-swap-from], [data-swap-to], [data-swap-read], [data-swap-readfrom]');
        if (!inp) return;
        e.stopPropagation();
        const k = rowOf(inp), list = currentSwaps().slice();
        if (!list[k]) return;
        const key = inp.hasAttribute('data-swap-from') ? 'from' : inp.hasAttribute('data-swap-to') ? 'to' : inp.hasAttribute('data-swap-read') ? 'read' : 'readFrom';
        list[k] = { ...list[k], [key]: key.startsWith('read') ? inp.value.replace(/[^가-힣\s]/g, '') : inp.value };
        setCurrentSwaps(list);
        const row = inp.closest('[data-swap-i]');
        // the 읽는 법 boxes come and go as a word gains or loses its 漢字 ending
        const reads = row?.querySelector('.stbs-swap-reads');
        if (reads && (key === 'from' || key === 'to')) {
            const want = swapReadHtml(list[k]);
            const have = [...reads.querySelectorAll('input')].map(x => x.dataset.swapRead !== undefined ? 'read' : 'readfrom').join();
            const tmp = document.createElement('div'); tmp.innerHTML = want;
            const next = [...tmp.querySelectorAll('input')].map(x => x.dataset.swapRead !== undefined ? 'read' : 'readfrom').join();
            if (have !== next) reads.innerHTML = want;
            else reads.querySelectorAll('.stbs-swap-read span').forEach((sp, n) => { sp.textContent = `${tmp.querySelectorAll('.stbs-swap-read span')[n]?.textContent || ''}`; });
        }
        const eg = row?.querySelector('.stbs-swap-eg');
        if (eg) eg.innerHTML = swapExample(list[k].from, list[k].to, list[k].read, list[k].readFrom);
        later();
    });
    // typing in the boxes must not reach SillyTavern's own shortcuts
    box.addEventListener('keydown', (e) => { if (e.target.closest('input')) e.stopPropagation(); });
}
/** Who the tape below is for, the tapes, and the colour row. */
function maskTapesHtml() {
    const words = maskWords();
    if (maskTarget && !words.some(w => w.toLowerCase() === maskTarget)) maskTarget = '';
    const cur = tapePick(maskTarget);
    const sw = (word) => { const p = tapePick(word); return tapeSwatch(colorTape(MASK_TAPES[p.idx], p.color)); };
    const targets = words.length ? `<div class="stbs-cx-h">어느 이름에? <span class="stbs-dim">이름마다 테이프를 따로 쓸 수 있어요</span></div>
        <div class="stbs-mask-targets">
            <button type="button" class="stbs-mask-target ${maskTarget ? '' : 'active'}" data-mask-target=""><i class="stbs-tape-sw" style="background:${sw('')}"></i><b>모든 이름</b></button>
            ${words.slice(0, 12).map(w => { const k = w.toLowerCase(); const own = tapePick(k).own; return `<button type="button" class="stbs-mask-target ${maskTarget === k ? 'active' : ''} ${own ? 'own' : ''}" data-mask-target="${esc(k)}"><i class="stbs-tape-sw" style="background:${sw(k)}"></i><b>${esc(w)}</b>${own ? '<small>따로</small>' : ''}</button>`; }).join('')}
        </div>` : '';
    const grid = `<div class="stbs-tape-grid">${MASK_TAPES.map((t, k) => `<button type="button" class="stbs-cx-tint ${k === cur.idx ? 'active' : ''}" data-tape="${k}"><span class="stbs-tape-sw" style="background:${tapeSwatch(colorTape(t, k === cur.idx ? cur.color : ''))}" data-kind="${t.kind}"></span><b>${t.name}</b></button>`).join('')}</div>`;
    const noColor = MASK_TAPES[cur.idx].kind === 'mosaic';
    const color = `<div class="stbs-cx-h">테이프 색 <span class="stbs-dim">${noColor ? '모자이크는 색이 없어요' : cur.color ? '내가 고른 색' : '테이프 원래 색'}</span></div>
        <div class="stbs-tape-colors ${noColor ? 'off' : ''}">
            <button type="button" class="stbs-tape-color ${cur.color ? '' : 'active'}" data-tape-color="" title="원래 색"><i class="fa-solid fa-rotate-left"></i></button>
            ${TAPE_COLORS.map(c => `<button type="button" class="stbs-tape-color ${cur.color === c ? 'active' : ''}" data-tape-color="${c}" style="background:${c}" title="${c}"></button>`).join('')}
            <label class="stbs-tape-color stbs-tape-pick ${cur.color && !TAPE_COLORS.includes(cur.color) ? 'active' : ''}" title="직접 고르기"><input type="color" value="${cur.color || '#e8a0ad'}" data-tape-pick><i class="fa-solid fa-eye-dropper"></i></label>
        </div>
        ${maskTarget && cur.own ? '<div class="stbs-cx-reset"><button type="button" class="stbs-chip" data-mask-unown><i class="fa-solid fa-link"></i> 이 이름도 "모든 이름" 테이프 쓰기</button></div>' : ''}`;
    return targets + color + grid;
}
function bindMaskSection(body, redraw) {
    bindSwapSection(body, redraw);
    const s = settings();
    const inp = body.querySelector('#stbs-card-mask');
    if (!inp) return;
    const box = body.querySelector('.stbs-mask-tapes');
    const repaint = () => { if (box) box.innerHTML = maskTapesHtml(); };
    const later = debounce(() => { repaint(); redraw(); }, 150);
    inp.addEventListener('input', (e) => { e.stopPropagation(); setCurrentMasks(inp.value); later(); });
    body.querySelectorAll('[data-mask-add]').forEach(b => b.addEventListener('click', (e) => {
        e.stopPropagation();
        const w = b.dataset.maskAdd;
        if (!maskWords(inp.value).includes(w)) inp.value = inp.value.trim() ? `${inp.value.replace(/[,\s]+$/, '')}, ${w}` : w;
        setCurrentMasks(inp.value);
        b.remove(); repaint(); redraw();
    }));
    // set the tape / colour of the chosen target (every name, or one name)
    const setPick = (patch) => {
        if (!maskTarget) {
            if ('tape' in patch) s.cardMaskTape = patch.tape;
            if ('color' in patch) s.cardMaskColor = patch.color;
        } else {
            const map = maskStyles();
            const was = map[maskTarget] || {};
            const now = { ...was, ...patch };
            // picking a new tape for one name starts from that tape's own colour
            if ('tape' in patch && !('color' in patch)) now.color = was.tape === undefined && isHex(was.color) ? was.color : '';
            map[maskTarget] = now;
        }
        saveSettings(); repaint(); redraw();
    };
    box?.addEventListener('click', (e) => {
        const tg = e.target.closest('[data-mask-target]');
        if (tg) { e.stopPropagation(); maskTarget = tg.dataset.maskTarget; repaint(); return; }
        const tp = e.target.closest('[data-tape]');
        if (tp) { e.stopPropagation(); setPick({ tape: Number(tp.dataset.tape) }); return; }
        const tc = e.target.closest('[data-tape-color]');
        if (tc) { e.stopPropagation(); setPick({ color: tc.dataset.tapeColor }); return; }
        if (e.target.closest('[data-mask-unown]')) { e.stopPropagation(); delete maskStyles()[maskTarget]; saveSettings(); repaint(); redraw(); }
    });
    const pickLater = debounce((v) => setPick({ color: v }), 120);
    box?.addEventListener('input', (e) => {
        const pk = e.target.closest('[data-tape-pick]');
        if (pk) { e.stopPropagation(); if (isHex(pk.value)) pickLater(pk.value); }
    });
}

// ---- shared pieces for every card design

/** Fit the quote (and its translation) into a box: the first block is the big one. */
/**
 * Cut a long text into pieces that each fit one card: paragraph ends first, then sentence ends,
 * then plain word breaks for one endless sentence. `fits(text)` draws a trial card.
 */
function splitForCards(text, fits) {
    const sentences = (p) => p.match(/[^.!?。！？…"”」』]+[.!?。！？…"”」』]*\s*/g) || [p];
    // units: paragraphs; a paragraph that can't fit alone is broken into sentences, then into words
    let units = String(text || '').trim().split(/\n{2,}/).filter(p => p.trim()).map(t => ({ t: t.trim(), para: true }));
    const join = (list) => list.map((u, k) => (k === 0 ? '' : u.para ? '\n\n' : ' ') + u.t).join('');
    const out = [];
    let i = 0, guard = 0;
    while (i < units.length && guard++ < 2000) {
        if (!fits(units[i].t)) {
            const u = units[i];
            let pieces = sentences(u.t).map(x => x.trim()).filter(Boolean);
            if (pieces.length <= 1) {
                // one endless sentence: halve it on a space until the halves fit
                const words = u.t.split(/\s+/);
                const mid = Math.max(1, Math.floor(words.length / 2));
                pieces = words.length > 1 ? [words.slice(0, mid).join(' '), words.slice(mid).join(' ')] : [u.t.slice(0, u.t.length >> 1), u.t.slice(u.t.length >> 1)];
            }
            units.splice(i, 1, ...pieces.map((t, k) => ({ t, para: k === 0 && u.para })));
            continue;
        }
        // the most units from i that still fit one card: gallop, then binary search
        let ok = 1, step = 1;
        while (i + ok + step <= units.length && fits(join(units.slice(i, i + ok + step)))) { ok += step; step *= 2; }
        let lo = ok, hi = Math.min(units.length - i, ok + step) ;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (fits(join(units.slice(i, i + m)))) lo = m; else hi = m; }
        if (hi > lo && i + hi <= units.length && hi !== ok + step && fits(join(units.slice(i, i + hi)))) lo = hi;
        out.push(join(units.slice(i, i + lo)));
        i += lo;
    }
    return out.length ? out : [String(text || '')];
}

/**
 * Cut a quote and its translation into cards together: paragraph pairs (the translation first
 * matched to the original's paragraphs) are packed into as few cards as fit. A pair too long for
 * one card is cut on its own, translation left out of that piece.
 */
function splitPairsForCards(text, trans, fits) {
    const paras = (v) => String(v || '').split(/\n[ \t]*\n+/).map(x => x.trim()).filter(Boolean);
    let po = paras(text), pt = paras(trans);
    if (po.length !== pt.length) pt = paras(matchParagraphs(trans, text));
    const n = Math.min(po.length, pt.length);
    if (po.length > n) po = [...po.slice(0, n - 1), po.slice(n - 1).join('\n\n')];
    if (pt.length > n) pt = [...pt.slice(0, n - 1), pt.slice(n - 1).join('\n\n')];
    const pairs = po.map((o, k) => ({ o, t: pt[k] || '' }));
    const take = (a, b) => ({ text: pairs.slice(a, b).map(p => p.o).join('\n\n'), trans: pairs.slice(a, b).map(p => p.t).filter(Boolean).join('\n\n') });
    const ok = (a, b) => { const x = take(a, b); return fits(x.text, x.trans); };
    const out = [];
    let i = 0;
    while (i < pairs.length) {
        if (!ok(i, i + 1)) {
            // one pair alone is too long: its original is cut like a plain long text
            const one = (t) => fits(t, '');
            splitForCards(pairs[i].o, one).forEach(t => out.push({ text: t, trans: '' }));
            i++; continue;
        }
        let good = 1, step = 1;
        while (i + good + step <= pairs.length && ok(i, i + good + step)) { good += step; step *= 2; }
        let lo = good, hi = Math.min(pairs.length - i, good + step - 1);
        while (hi > lo) { const m = (lo + hi + 1) >> 1; if (ok(i, i + m)) lo = m; else hi = m - 1; }
        out.push(take(i, i + lo));
        i += lo;
    }
    return out.length ? out : [{ text, trans }];
}

/** What the last card layout did with the text: smallest size used and whether it had to cut the end off. */
const FIT = { fs: 0, cut: false, max: 0 };

/**
 * The text blocks of a card, in drawing order. Normally the quote, then its translation. With
 * "문단마다 번역" (LOOK.inter) each paragraph of the quote is followed by the same paragraph of the
 * translation; extra paragraphs on either side go with the last pair.
 * Each block: { txt, small, pair } — small = drawn smaller (the second of a pair).
 */
function quoteBlocks(main, sub, transFirst) {
    if (!sub) return [{ txt: main, small: false, pair: 0 }];
    const [A, B] = transFirst ? [sub, main] : [main, sub];
    if (!LOOK.inter) return [{ txt: A, small: false, pair: 0 }, { txt: B, small: true, pair: 0 }];
    const pa = A.split(/\n[ \t]*\n+/).map(x => x.trim()).filter(Boolean);
    const pb = B.split(/\n[ \t]*\n+/).map(x => x.trim()).filter(Boolean);
    const n = Math.max(1, Math.min(pa.length, pb.length));
    if (pa.length > n) pa.splice(n - 1, pa.length, pa.slice(n - 1).join('\n\n'));
    if (pb.length > n) pb.splice(n - 1, pb.length, pb.slice(n - 1).join('\n\n'));
    const out = [];
    for (let k = 0; k < n; k++) {
        if (pa[k]) out.push({ txt: pa[k], small: false, pair: k });
        if (pb[k]) out.push({ txt: pb[k], small: true, pair: k });
    }
    return out;
}

/**
 * v1.23: leading that follows the measure. Big display lines (few letters per line) read better a
 * little tighter, long lines need a little more air to find the next line (Dyson 2004; Rello et al.
 * 2016; common display-type practice). 1 when 글 다듬기 is off.
 */
function leadFor(cpl) {
    if (!LOOK.balance || !isFinite(cpl)) return 1;
    if (cpl <= 9) return 0.93;
    if (cpl <= 20) return 0.93 + (cpl - 9) / 11 * 0.07;
    return Math.min(1.05, 1 + (cpl - 20) / 14 * 0.05);
}

function fitQuote(g, { main, sub, transFirst = false, font, maxW, avail, max = 60, min = 22, lh = 1.6, subScale = 0.72, gap = 56, para = 0.55, prep = (s) => s }) {
    main = toMarks(String(main || '').trim()); sub = toMarks(String(sub || '').trim());
    // the size / line gap picked under 꾸미기
    if (LOOK.scale !== 1) { max = Math.round(max * LOOK.scale); min = Math.max(16, Math.round(min * Math.min(1, LOOK.scale))); }
    lh *= LOOK.lh;
    // short lines may grow: a one-liner should fill the card, not float in it
    if (max > min) { const n = stripMarks(main + sub).replace(/\s+/g, '').length; max = Math.round(max * (n <= 24 ? 1.38 : n <= 48 ? 1.24 : n <= 80 ? 1.1 : 1)); }
    const blocks = quoteBlocks(main, sub, transFirst);
    const inter = blocks.length > 2 || (LOOK.inter && blocks.length === 2);
    // space after each block: one divider gap between quote and translation, or (paragraph by
    // paragraph) a hairline inside a pair and a paragraph gap between pairs
    const gapsFor = (laid) => laid.map((b, k) => {
        if (k === laid.length - 1) return 0;
        if (!inter) return gap;
        return laid[k + 1].pair === b.pair ? Math.round(b.lh * 0.18) : Math.round(Math.max(b.lh, laid[k + 1].lh) * Math.max(0.5, para) + 6);
    });
    const measure = (size) => {
        const laid = blocks.map((bk) => {
            const small = bk.small;
            const fs = Math.round(size * (small ? subScale : 1)), l = fs * lh * leadFor(maxW / fs);
            g.font = font(fs, small);
            const lines = wrapLines(g, prep(bk.txt), maxW);
            const h = lines.reduce((a, x) => a + (x === '' ? l * para : l), 0);
            return { lines, fs, lh: l, h, small, pair: bk.pair };
        });
        const gaps = gapsFor(laid);
        const gapSum = gaps.reduce((a, x) => a + x, 0);
        return { laid, gaps, gapSum, total: laid.reduce((a, b) => a + b.h, 0) + gapSum };
    };
    // the biggest size (max, max-2, max-4 … min) that fits: binary search instead of trying every step
    let m = measure(max);
    if (m.total > avail) {
        const hi = Math.max(0, Math.floor((max - min) / 2));      // step of the smallest size
        const mHi = measure(max - hi * 2);
        if (mHi.total <= avail) {
            let a = 0, b = hi, best = mHi;            // step a is too big, step b fits
            while (b - a > 1) { const k = (a + b) >> 1; const t = measure(max - k * 2); if (t.total <= avail) { b = k; best = t; } else a = k; }
            m = best;
        } else m = mHi;
    }
    FIT.fs = m.laid[0]?.fs || 0; FIT.cut = m.total > avail; FIT.max = max;
    if (m.total > avail) {
        if (inter) {
            // paragraph by paragraph: keep whole blocks from the top, cut the first one that doesn't fit
            let used = 0, k = 0;
            for (; k < m.laid.length; k++) {
                const b = m.laid[k], gapB = m.gaps[k];
                if (used + b.h <= avail) { used += b.h + gapB; continue; }
                let h = 0; const keep = [];
                for (const l of b.lines) { const x = l === '' ? b.lh * para : b.lh; if (used + h + x > avail) break; keep.push(l); h += x; }
                while (keep.length && keep[keep.length - 1] === '') { keep.pop(); h -= b.lh * para; }
                if (keep.length) { keep[keep.length - 1] = keep[keep.length - 1].replace(/.?$/, '…'); b.lines = keep; b.h = h; k++; }
                break;
            }
            m.laid = m.laid.slice(0, Math.max(1, k));
            m.gaps = gapsFor(m.laid);
        } else {
            const room = avail - m.gapSum;
            for (const b of m.laid) {
                const share = room * (b.h / Math.max(1, m.total - m.gapSum));
                let h = 0; const keep = [];
                for (const l of b.lines) { const x = l === '' ? b.lh * para : b.lh; if (h + x > share && keep.length) break; keep.push(l); h += x; }
                while (keep.length && keep[keep.length - 1] === '') { keep.pop(); h -= b.lh * para; }
                if (keep.length < b.lines.length && keep.length) keep[keep.length - 1] = keep[keep.length - 1].replace(/.?$/, '…');
                b.lines = keep; b.h = h;
            }
        }
        m.gapSum = m.gaps.reduce((a, x) => a + x, 0);
        m.total = m.laid.reduce((a, b) => a + b.h, 0) + m.gapSum;
    }
    m.gap = sub && !inter ? gap : 0; m.para = para; m.inter = inter;
    return m;
}

/** Draw fitted blocks from y. onLine(b, x, top, width, baseline) runs before each line (markers…). */
function drawLaid(g, m, opts) {
    if (!LOOK.ghost) return drawLaidAt(g, m, opts);
    // the sample line of a blank card: faint, no markers or dividers
    g.save(); g.globalAlpha *= 0.42;
    const end = drawLaidAt(g, m, { ...opts, justify: false, onLine: null, divider: null });
    g.restore();
    return end;
}
function drawLaidAt(g, m, { x, y, w, align = 'left', color, subColor, font, justify = false, justifyMax = 0.9, onLine, divider, only }) {
    if (LOOK.align !== 'auto') { align = LOOK.align; if (align === 'center') justify = false; }
    m.laid.forEach((b, k) => {
        if (only !== undefined && only !== k) return;
        g.font = font(b.fs, b.small);
        const st = { b: false, h: false, u: false, c: false };
        b.lines.forEach((l, j) => {
            if (l === '') { y += b.lh * m.para; return; }
            if (MK_RE.test(l) || st.b || st.h || st.u || st.c) { y = drawStyledLine(g, l, st, b, { x, y, w, align, color, subColor, font, onLine }); return; }
            const last = j === b.lines.length - 1 || b.lines[j + 1] === '';
            const lw = g.measureText(l).width;
            // v1.23 hanging punctuation: an opening quote sits in the margin, so the letters line up (optical margin)
            const hang = LOOK.balance && align === 'left' && /^[“"「『‘'(]/.test(l) ? g.measureText(l[0]).width * 0.85 : 0;
            const lx = (align === 'center' ? x + (w - lw) / 2 : align === 'right' ? x + w - lw : x) - hang;
            const base = y + b.lh / 2 + b.fs * 0.36;
            onLine?.(b, lx, y, lw, base);
            g.font = font(b.fs, b.small);
            g.fillStyle = b.small ? subColor : color;
            const words = l.split(' ');
            const plain = justify ? words.reduce((a, s) => a + g.measureText(s).width, 0) : 0;
            const sp = justify && words.length > 1 ? (w - plain) / (words.length - 1) : 0;
            const spread = justify && !last && words.length > 1 && sp < b.fs * justifyMax;
            if (!b.small && LOOK.mark !== 'none') { paintMark(g, LOOK.mark, spread ? x : lx, spread ? w : lw, base, b.fs); g.font = font(b.fs, b.small); g.fillStyle = color; }
            // justify like a book, but never with holes wider than about one letter
            if (spread) {
                let cx = x - hang;
                for (const s of words) { g.fillText(s, cx, base); cx += g.measureText(s).width + sp; }
            } else g.fillText(l, lx, base);
            y += b.lh;
        });
        if (m.inter) { if (m.gaps?.[k]) y += m.gaps[k]; }
        else if (m.gap && k === 0) { divider?.(y + m.gap / 2); y += m.gap; }
    });
    return y;
}

/** One line with bold / highlighter / underline / point-colour runs. */
function drawStyledLine(g, l, st, b, { x, y, w, align, color, subColor, font, onLine }) {
    const base0 = font(b.fs, b.small), bold = boldOf(base0);
    const runs = styleRuns(l, st);
    let lw = 0;
    for (const r of runs) { g.font = r.b ? bold : base0; r.w = textWidth(g, r.t); lw += r.w; }
    const lx = align === 'center' ? x + (w - lw) / 2 : align === 'right' ? x + w - lw : x;
    const base = y + b.lh / 2 + b.fs * 0.36;
    onLine?.(b, lx, y, lw, base);
    if (!b.small && LOOK.mark !== 'none') paintMark(g, LOOK.mark, lx, lw, base, b.fs);
    // marks first (under the letters), then the letters, then the underlines
    let cx = lx;
    for (const r of runs) {
        const tw = r.t.trimEnd(), lead = r.t.length - r.t.trimStart().length;
        if (r.h && tw.trim()) { g.font = r.b ? bold : base0; const off = lead ? textWidth(g, r.t.slice(0, lead)) : 0; paintMark(g, 'marker', cx + off, textWidth(g, tw.trimStart()), base, b.fs); }
        cx += r.w;
    }
    cx = lx;
    for (const r of runs) {
        g.font = r.b ? bold : base0;
        g.fillStyle = r.c ? (LOOK.accent || color) : b.small ? subColor : color;
        g.fillText(r.t, cx, base);
        if (r.u && r.t.trim()) { const lead = r.t.length - r.t.trimStart().length; const off = lead ? textWidth(g, r.t.slice(0, lead)) : 0; paintMark(g, 'under', cx + off, textWidth(g, r.t.trim()), base, b.fs); }
        cx += r.w;
    }
    g.font = base0;
    return y + b.lh;
}

function coverImage(g, img, x, y, w, h) {
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    // faces sit in the upper part of portraits
    g.drawImage(img, x + (w - iw) / 2, y + (h - ih) * 0.22, iw, ih);
}

function foxStamp(g, cx, cy, r, ring) {
    if (!(foxImage?.complete && foxImage.naturalWidth)) return;
    g.save();
    g.fillStyle = '#fff5e8';
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    if (ring) { g.strokeStyle = ring; g.lineWidth = Math.max(2, r * 0.07); g.stroke(); }
    g.drawImage(foxImage, cx - r * 0.78, cy - r * 0.74, r * 1.56, r * 1.56);
    g.restore();
}

/** Quotation mark drawn as a shape (the font's “ glyph is often missing or tiny). */
function quoteMark(g, x, y, s, color) {
    g.save();
    g.fillStyle = color;
    for (let k = 0; k < 2; k++) {
        const r = s * 0.27, cx = x + r + k * s * 0.72, cy = y + s - r;
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.moveTo(cx - r, cy - r * 0.05);
        g.quadraticCurveTo(cx - r * 1.05, cy - r * 2.1, cx + r * 0.85, cy - r * 2.75);
        g.lineTo(cx + r * 1.05, cy - r * 2.35);
        g.quadraticCurveTo(cx - r * 0.05, cy - r * 1.85, cx + r * 0.1, cy - r * 0.8);
        g.closePath();
        g.fill();
    }
    g.restore();
}

function roundPath(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else rrect(g, x, y, w, h, Array.isArray(r) ? r[1] : r);
}

// ---- the designs

/** Title row + footer shared by the quiet designs. */
function cardFooterRow(g, I, t, { x, y, w, whoFont, whoColor }) {
    if (I.show.who && I.who) { g.fillStyle = whoColor || t.fg; g.font = whoFont || `600 30px ${I.ui}`; g.fillText(fitText(g, I.who, w * 0.6), x, y); }
    let rx = x + w;
    if (I.show.page && I.page) { g.fillStyle = t.sub; g.font = `26px ${I.ui}`; const p = `p. ${I.page}`; const pw = g.measureText(p).width; g.fillText(p, rx - pw, y); rx -= pw + 24; }
    if (I.show.fox) foxStamp(g, rx - 24, y - 10, 26);
}

function cardUnderline(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H);
    const M = 96, ui = I.ui, maxW = W - M * 2;
    const hasCover = I.show.avatar && A.thumb;
    const hasHead = hasCover || I.title || (I.show.chapter && I.chapter);
    const rowH = hasCover ? 124 : 80;
    let tx = M;
    g.textBaseline = 'alphabetic';
    if (hasCover) {
        g.save();
        g.shadowColor = 'rgba(0,0,0,.2)'; g.shadowBlur = 18; g.shadowOffsetY = 6;
        g.fillStyle = t.cover; roundPath(g, M, M, 90, rowH, 8); g.fill();
        g.restore();
        g.save(); roundPath(g, M, M, 90, rowH, 8); g.clip(); coverImage(g, A.thumb, M, M, 90, rowH); g.restore();
        tx = M + 90 + 30;
    }
    const midY = M + rowH / 2;
    const two = I.title && I.show.chapter && I.chapter;
    if (I.title) { g.fillStyle = t.fg; g.font = `700 36px ${ui}`; g.fillText(fitText(g, I.title, W - tx - M), tx, two ? midY - 6 : midY + 12); }
    if (I.show.chapter && I.chapter) { g.fillStyle = t.sub; g.font = `28px ${ui}`; g.fillText(fitText(g, I.chapter, W - tx - M), tx, I.title ? midY + 38 : midY + 10); }
    const headBottom = hasHead ? M + rowH + 40 : M;
    if (hasHead) { g.fillStyle = t.line; g.fillRect(M, headBottom, maxW, 2); }
    const fy = H - M;
    const footTop = fy - 62;
    g.fillStyle = t.line; g.fillRect(M, footTop, maxW, 2);
    const top = headBottom + 70, bottom = footTop - 70;
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top, max: 66, min: 26, lh: 1.78, subScale: 0.68, gap: 60 });
    const y0 = top + Math.max(0, bottom - top - m.total) * 0.46;
    drawLaid(g, m, {
        x: M, y: y0, w: maxW, color: t.fg, subColor: t.sub, font,
        divider: (dy) => { g.fillStyle = t.sub; g.globalAlpha = 0.5; g.fillRect(M, dy - 1, 48, 3); g.globalAlpha = 1; },
    });
    cardFooterRow(g, I, t, { x: M, y: fy, w: maxW });
}

function cardPage(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H);
    // the bound edge of a book page and a little wear on the outer edge
    const sp = g.createLinearGradient(0, 0, 110, 0);
    sp.addColorStop(0, t.dark ? 'rgba(0,0,0,.5)' : 'rgba(60,40,10,.16)');
    sp.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sp; g.fillRect(0, 0, 110, H);
    const ed = g.createLinearGradient(W - 40, 0, W, 0);
    ed.addColorStop(0, 'rgba(0,0,0,0)'); ed.addColorStop(1, t.dark ? 'rgba(0,0,0,.25)' : 'rgba(60,40,10,.06)');
    g.fillStyle = ed; g.fillRect(W - 40, 0, 40, H);
    const M = 120, ui = I.ui, maxW = W - M * 2;
    g.textBaseline = 'alphabetic';
    // running head: book on the left page, chapter on the right
    g.fillStyle = t.sub; g.font = `24px ${ui}`;
    const head = I.title ? fitText(g, I.title, maxW / 2 - 20) : '';
    if (head) g.fillText(head, M, 104);
    if (I.show.chapter && I.chapter) { const c = fitText(g, I.chapter, maxW / 2 - 20); g.fillText(c, W - M - g.measureText(c).width, 104); }
    if (head || (I.show.chapter && I.chapter)) { g.fillStyle = t.line; g.fillRect(M, 126, maxW, 2); }
    const top = 200, bottom = H - 210;
    const font = (fs) => `${fs}px ${I.read}`;
    const indent = (s) => String(s).split('\n').map(l => l.trim() ? '　' + l.trim() : l).join('\n');
    const whoH = I.show.who && I.who ? 80 : 0;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top - whoH, max: 56, min: 24, lh: 1.9, subScale: 0.8, gap: 56, prep: indent });
    let y = top + Math.max(0, bottom - top - whoH - m.total) * 0.45;
    y = drawLaid(g, m, { x: M, y, w: maxW, color: t.fg, subColor: t.sub, font, justify: true, justifyMax: 0.3,
        divider: (dy) => { g.fillStyle = t.sub; g.font = `26px ${I.read}`; const s = '·  ·  ·'; g.fillText(s, (W - g.measureText(s).width) / 2, dy + 10); } });
    if (whoH) { g.fillStyle = t.sub; g.font = `italic 30px ${I.read}`; const s = `— ${I.who}`; g.fillText(fitText(g, s, maxW), W - M - Math.min(maxW, g.measureText(s).width), y + 56); }
    if (I.show.page && I.page) { g.fillStyle = t.sub; g.font = `26px ${ui}`; const p = `— ${I.page} —`; g.fillText(p, (W - g.measureText(p).width) / 2, H - 96); }
    if (I.show.fox) foxStamp(g, W - M + 10, H - 106, 24);
}

function cardMinimal(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H);
    const F = 46;
    g.strokeStyle = t.line; g.lineWidth = 2;
    g.strokeRect(F, F, W - F * 2, H - F * 2);
    const M = 130, ui = I.ui, maxW = W - M * 2;
    g.textBaseline = 'alphabetic';
    if (I.title) {
        g.fillStyle = t.sub; g.font = `600 22px ${ui}`;
        if ('letterSpacing' in g) g.letterSpacing = '6px';
        const s = fitText(g, I.title.toUpperCase(), maxW);
        g.fillText(s, (W - g.measureText(s).width) / 2, F + 74);
        if ('letterSpacing' in g) g.letterSpacing = '0px';
    }
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const hasWho = I.show.who && I.who, hasCh = I.show.chapter && I.chapter;
    const signH = (hasWho || hasCh) ? 50 + (hasWho ? 44 : 0) + (hasCh ? 38 : 0) : 0;
    const markH = 96;
    const top = F + 140, bottom = H - F - 120;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top - markH - signH, max: 62, min: 24, lh: 1.72, subScale: 0.66, gap: 48 });
    const block = markH + m.total + signH;
    let y = top + Math.max(0, bottom - top - block) * 0.48;
    quoteMark(g, (W - 64 * 1.27) / 2, y, 64, t.mark);
    y += markH;
    y = drawLaid(g, m, { x: M, y, w: maxW, align: 'center', color: t.fg, subColor: t.sub, font,
        divider: (dy) => { g.fillStyle = t.mark; g.fillRect((W - 36) / 2, dy - 1, 36, 2); } });
    if (signH) {
        y += 34;
        g.fillStyle = t.mark; g.fillRect((W - 44) / 2, y, 44, 3);
        y += 16;
        if (hasWho) { y += 40; g.fillStyle = t.fg; g.font = `600 30px ${ui}`; const s = fitText(g, I.who, maxW); g.fillText(s, (W - g.measureText(s).width) / 2, y); }
        if (hasCh) { y += 38; g.fillStyle = t.sub; g.font = `24px ${ui}`; const s = fitText(g, I.chapter, maxW); g.fillText(s, (W - g.measureText(s).width) / 2, y); }
    }
    const by = H - F - 44;
    if (I.show.page && I.page) { g.fillStyle = t.sub; g.font = `24px ${ui}`; g.fillText(`p. ${I.page}`, F + 40, by); }
    if (I.show.fox) foxStamp(g, W - F - 64, by - 10, 24);
}

/** A postage stamp with a perforated edge; the fox looks out of it. */
function postStamp(g, x, y, w, h, color, withFox, seed) {
    const r = seeded(seed);
    g.save();
    g.translate(x + w / 2, y + h / 2); g.rotate(0.05 + (r() - 0.5) * 0.03); g.translate(-w / 2, -h / 2);
    g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 10; g.shadowOffsetY = 3;
    g.fillStyle = '#fffdf7'; g.fillRect(0, 0, w, h);
    g.shadowColor = 'transparent';
    // perforation: little bites along every edge
    g.globalCompositeOperation = 'destination-out';
    const bite = 7, step = 18;
    for (let px = step / 2; px < w; px += step) { g.beginPath(); g.arc(px, 0, bite, 0, Math.PI * 2); g.arc(px, h, bite, 0, Math.PI * 2); g.fill(); }
    for (let py = step / 2; py < h; py += step) { g.beginPath(); g.arc(0, py, bite, 0, Math.PI * 2); g.arc(w, py, bite, 0, Math.PI * 2); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = color; g.fillRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#fff6ea'; g.fillRect(20, 20, w - 40, h - 40);
    if (withFox && foxImage?.complete && foxImage.naturalWidth) { const s = Math.min(w, h) - 58; g.drawImage(foxImage, (w - s) / 2, (h - s) / 2 - 4, s, s); }
    g.restore();
    // postmark rings over the corner
    g.save();
    g.strokeStyle = 'rgba(60,60,70,.35)'; g.lineWidth = 2.5;
    const cx = x - 6, cy = y + h * 0.72;
    for (const rr of [44, 34]) { g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.stroke(); }
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(cx + 54, cy - 18 + k * 12); g.bezierCurveTo(cx + 80, cy - 30 + k * 12, cx + 100, cy - 6 + k * 12, cx + 130, cy - 18 + k * 12); g.stroke(); }
    g.restore();
}

function cardLetter(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    const P = { x: 64, y: 64, w: W - 128, h: H - 128 };
    g.save();
    g.shadowColor = 'rgba(0,0,0,.16)'; g.shadowBlur = 30; g.shadowOffsetY = 10;
    g.fillStyle = t.paper; g.fillRect(P.x, P.y, P.w, P.h);
    g.restore();
    bgTex(g, P.x, P.y, P.w, P.h, lumHex(t.paper) < 0.2);
    const ui = I.ui, mx = P.x + 120, tx = mx + 34, maxW = P.x + P.w - 74 - tx;
    g.fillStyle = t.margin; g.fillRect(mx, P.y, 2.5, P.h);
    g.textBaseline = 'alphabetic';
    const stampW = 132, stampH = 160;
    postStamp(g, P.x + P.w - stampW - 50, P.y + 46, stampW, stampH, t.stamp, I.show.fox, I.seed);
    let hy = P.y + 92;
    if (I.title) { g.fillStyle = t.fg; g.font = `600 32px ${ui}`; g.fillText(fitText(g, `To. ${I.title}`, P.w - stampW - 240), tx, hy); hy += 44; }
    if (I.show.chapter && I.chapter) { g.fillStyle = t.sub; g.font = `24px ${ui}`; g.fillText(fitText(g, I.chapter, P.w - stampW - 240), tx, hy); }
    const font = (fs) => `${fs}px ${I.read}`;
    const top = P.y + 250, bottom = P.y + P.h - 150;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top, max: 50, min: 24, lh: 2.0, subScale: 0.82, gap: 0, para: 1 });
    const L = m.laid[0].lh, fs0 = m.laid[0].fs;
    // ruled lines, set so the writing sits on them
    const off = L / 2 + fs0 * 0.36 + fs0 * 0.24;
    g.fillStyle = t.rule;
    for (let ry = top + off; ry < P.y + P.h - 40; ry += L) g.fillRect(P.x + 30, ry, P.w - 60, 2);
    for (let ry = top + off - L; ry > P.y + 210; ry -= L) g.fillRect(P.x + 30, ry, P.w - 60, 2);
    const y = drawLaid(g, m, { x: tx, y: top, w: maxW, color: t.fg, subColor: t.sub, font });
    if (I.show.who && I.who) {
        g.fillStyle = t.fg; g.font = `600 ${Math.max(28, Math.round(fs0 * 0.8))}px ${I.read}`;
        const s = `from. ${I.who}`;
        const fx = P.x + P.w - 74 - g.measureText(s).width;
        g.fillText(fitText(g, s, maxW), Math.max(tx, fx), y + L - (L - fs0) / 2 - fs0 * 0.14 + 0);
    }
    if (I.show.page && I.page) { g.fillStyle = t.sub; g.font = `22px ${ui}`; g.fillText(`p. ${I.page}`, tx, P.y + P.h - 44); }
}

function cardPolaroid(g, W, H, I, t, A) {
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, t.bg); bg.addColorStop(1, t.bg2);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H);
    const r = seeded(I.seed);
    if (!t.dark) { g.fillStyle = 'rgba(80,50,20,.08)'; for (let k = 0; k < 900; k++) g.fillRect(r() * W, r() * H, 2 + r() * 3, 2 + r() * 2); }
    const pad = 34, strip = 120;
    const M = 110, maxW = W - M * 2;
    const font = (fs, small) => `${small ? 400 : 600} ${fs}px ${I.read}`;
    const py = H >= 1800 ? 200 : 96;
    // the photo gives way when the line is long, so the words stay readable
    let PW, photo, PH, top, bottom, m;
    for (const k of [0.62, 0.54, 0.46, 0.4]) {
        PW = Math.round(Math.min(W * k, H * (k - 0.06) - 120 + pad));
        photo = PW - pad * 2; PH = pad + photo + strip;
        top = py + PH + 90; bottom = H - 140;
        m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top, max: 52, min: 22, lh: 1.6, subScale: 0.7, gap: 34 });
        if (m.laid[0].fs >= 36) break;
    }
    const px = (W - PW) / 2;
    const ang = -0.045 + (r() - 0.5) * 0.02;
    g.save();
    g.translate(px + PW / 2, py + PH / 2); g.rotate(ang); g.translate(-PW / 2, -PH / 2);
    g.shadowColor = 'rgba(0,0,0,.32)'; g.shadowBlur = 34; g.shadowOffsetY = 16;
    g.fillStyle = t.frame; g.fillRect(0, 0, PW, PH);
    g.shadowColor = 'transparent';
    const img = I.show.avatar ? (A.full || A.thumb) : null;
    g.save(); g.beginPath(); g.rect(pad, pad, photo, photo); g.clip();
    if (img) coverImage(g, img, pad, pad, photo, photo);
    else {
        const pg = g.createLinearGradient(pad, pad, pad + photo, pad + photo);
        pg.addColorStop(0, '#f2c7a8'); pg.addColorStop(1, '#9fb7c9');
        g.fillStyle = pg; g.fillRect(pad, pad, photo, photo);
        if (I.show.fox) foxStamp(g, pad + photo / 2, pad + photo / 2, photo * 0.2);
    }
    // a little film fade
    const fd = g.createLinearGradient(0, pad, 0, pad + photo);
    fd.addColorStop(0, 'rgba(255,240,220,.10)'); fd.addColorStop(1, 'rgba(60,30,10,.12)');
    g.fillStyle = fd; g.fillRect(pad, pad, photo, photo);
    g.restore();
    g.textBaseline = 'alphabetic';
    const cap = [I.show.who && I.who, I.show.chapter && I.chapter].filter(Boolean);
    if (cap.length) {
        g.fillStyle = t.ink; g.font = `600 34px ${I.read}`;
        g.fillText(fitText(g, cap[0], photo), pad + 4, pad + photo + 62);
        if (cap[1]) { g.fillStyle = '#8b8478'; g.font = `24px ${I.ui}`; g.fillText(fitText(g, cap[1], photo), pad + 4, pad + photo + 100); }
    }
    g.restore();
    // tape holding the photo
    const tape = MASK_TAPES[t.tape] || MASK_TAPES[1];
    drawStrip(g, px + 40, py + 12, 170, 50, -0.65, tape, I.seed + 3);
    drawStrip(g, px + PW - 40, py + 12, 170, 50, 0.65, tape, I.seed + 5);
    // the line, under the photo
    drawLaid(g, m, { x: M, y: top + Math.max(0, bottom - top - m.total) * 0.4, w: maxW, align: 'center', color: t.fg, subColor: t.sub, font });
    g.fillStyle = t.sub; g.font = `24px ${I.ui}`;
    const foot = [I.title, I.show.page && I.page ? `p. ${I.page}` : ''].filter(Boolean).join('  ·  ');
    if (foot) g.fillText(fitText(g, foot, maxW), M, H - 72);
    if (I.show.fox && img) foxStamp(g, W - M + 20, H - 82, 26);
}

function cardMemo(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    const r = seeded(I.seed);
    // faint desk grain
    g.fillStyle = t.darkBg ? 'rgba(255,255,255,.018)' : 'rgba(0,0,0,.018)';
    for (let k = 0; k < 14; k++) g.fillRect(0, r() * H, W, 2 + r() * 6);
    const NW = W - 220, NH = Math.round(H > 1400 ? H - 330 : Math.min(H - 330, NW * 1.12));
    const nx = (W - NW) / 2, ny = (H - NH) / 2 - 20;
    const ang = 0.022 + (r() - 0.5) * 0.02;
    g.save();
    g.translate(nx + NW / 2, ny + NH / 2); g.rotate(ang); g.translate(-NW / 2, -NH / 2);
    // shadow lifts at the bottom corners, like a note that curls a little
    g.save();
    g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 36; g.shadowOffsetY = 22;
    g.beginPath(); g.moveTo(14, 40); g.lineTo(NW - 14, 40); g.lineTo(NW - 24, NH - 8); g.quadraticCurveTo(NW / 2, NH - 30, 24, NH - 8); g.closePath();
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fill();
    g.restore();
    const fold = 70;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(NW, 0); g.lineTo(NW, NH - fold); g.lineTo(NW - fold, NH); g.lineTo(0, NH); g.closePath();
    g.fillStyle = t.note; g.fill();
    g.save(); g.clip(); bgTex(g, 0, 0, NW, NH, lumHex(t.note) < 0.2); g.restore();
    const sh = g.createLinearGradient(0, 0, 0, NH);
    sh.addColorStop(0, 'rgba(0,0,0,.05)'); sh.addColorStop(0.12, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(255,255,255,.12)');
    g.fillStyle = sh; g.fill();
    g.beginPath(); g.moveTo(NW, NH - fold); g.lineTo(NW - fold, NH); g.lineTo(NW - fold + 8, NH - fold + 8); g.closePath();
    g.fillStyle = t.fold; g.fill();
    // writing
    const IN = 74, maxW = NW - IN * 2;
    g.textBaseline = 'alphabetic';
    let hy = 112;
    if (I.show.chapter && I.chapter) { g.fillStyle = t.sub; g.font = `600 26px ${I.ui}`; g.fillText(fitText(g, I.chapter, maxW), IN, hy); hy += 26; }
    const whoH = I.show.who && I.who ? 70 : 0;
    const top = hy + 40, bottom = NH - 70 - whoH;
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top, max: 58, min: 22, lh: 1.62, subScale: 0.72, gap: 40 });
    const y = drawLaid(g, m, { x: IN, y: top + Math.max(0, bottom - top - m.total) * 0.35, w: maxW, color: t.fg, subColor: t.sub, font,
        divider: (dy) => { g.fillStyle = t.sub; g.globalAlpha = 0.4; g.fillRect(IN, dy - 1, 44, 3); g.globalAlpha = 1; } });
    if (whoH) { g.fillStyle = t.fg; g.font = `600 32px ${I.read}`; const s = `— ${I.who}`; g.fillText(fitText(g, s, maxW), NW - IN - Math.min(maxW, g.measureText(s).width), Math.min(NH - 60, y + 58)); }
    g.restore();
    drawStrip(g, nx + NW / 2, ny + 6, 230, 62, -0.05 + (r() - 0.5) * 0.06, MASK_TAPES[t.tape] || MASK_TAPES[0], I.seed + 9);
    const outC = t.darkBg ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.45)';
    g.fillStyle = outC; g.font = `24px ${I.ui}`;
    const foot = [I.title, I.show.page && I.page ? `p. ${I.page}` : ''].filter(Boolean).join('  ·  ');
    if (foot) g.fillText(fitText(g, foot, W - 300), 110, H - 70);
    if (I.show.fox) foxStamp(g, W - 130, H - 80, 28);
}

function cardSubtitle(g, W, H, I, t, A) {
    const bar = Math.min(130, Math.round(H * 0.075));
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const img = I.show.avatar ? (A.full || A.thumb) : null;
    if (photoBg(g, W, H)) { /* the photo is the scene */ }
    else if (img) { g.save(); g.beginPath(); g.rect(0, bar, W, H - bar * 2); g.clip(); coverImage(g, img, 0, bar, W, H - bar * 2); g.restore(); }
    else { const rg = g.createRadialGradient(W * 0.5, H * 0.35, 40, W * 0.5, H * 0.45, H * 0.75); rg.addColorStop(0, '#3a3f4a'); rg.addColorStop(1, `rgb(${t.veil})`); g.fillStyle = rg; g.fillRect(0, bar, W, H - bar * 2); }
    const vg = g.createLinearGradient(0, bar, 0, H - bar);
    vg.addColorStop(0, `rgba(${t.veil},.15)`); vg.addColorStop(0.42, `rgba(${t.veil},.28)`); vg.addColorStop(1, `rgba(${t.veil},.92)`);
    g.fillStyle = vg; g.fillRect(0, bar, W, H - bar * 2);
    g.fillStyle = '#000'; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);
    const ui = I.ui;
    g.textBaseline = 'alphabetic';
    const headL = [I.title, I.show.chapter && I.chapter].filter(Boolean).join('  ·  ');
    if (headL) { g.fillStyle = '#a8a8a8'; g.font = `24px ${ui}`; g.fillText(fitText(g, headL, W - 260), 64, bar * 0.62); }
    if (I.show.fox) foxStamp(g, W - 70, bar * 0.5, bar * 0.3);
    const maxW = W - 180;
    const font = (fs, small) => `${small ? 500 : 600} ${fs}px ${ui}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: H > 1950 ? H - bar * 2 - 420 : H * 0.42, max: 56, min: 26, lh: 1.5, subScale: 0.72, gap: 26 });
    const y = H - bar - 100 - m.total;
    g.save();
    g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 16; g.shadowOffsetY = 2;
    if (I.show.who && I.who) {
        g.font = `600 28px ${ui}`;
        const s = fitText(g, I.who, maxW), sw = g.measureText(s).width;
        g.fillStyle = t.tr; g.fillRect((W - 36) / 2, y - 76, 36, 3);
        g.fillStyle = t.sub; g.fillText(s, (W - sw) / 2, y - 30);
    }
    drawLaid(g, m, { x: 90, y, w: maxW, align: 'center', color: t.fg, subColor: t.tr, font });
    g.restore();
}

/**
 * v1.26 a conversation in the text box reads like a script — "이름: 말", one speaker after another.
 * talk.names: the people in it ({ name, me, thumb, full }); a line that starts with one of them opens a new bubble.
 */
function parseTalk(text, talk) {
    const names = [...talk.names].sort((a, b) => b.name.length - a.name.length), out = [];
    for (const line of String(text ?? '').split('\n')) {
        const l = line.trimStart();
        const n = names.find(x => l.startsWith(x.name) && /^\s*[:：]/.test(l.slice(x.name.length)));
        if (n) out.push({ key: n.name, name: n.name, me: !!n.me, text: l.slice(n.name.length).replace(/^\s*[:：]\s*/, '') });
        else if (out.length) out[out.length - 1].text += `\n${line}`;
        else if (line.trim()) out.push({ key: '', name: '', me: false, text: line });
    }
    return out.map(b => ({ ...b, text: b.text.trim() })).filter(b => b.text);
}
const talkText = (list) => list.map(b => (b.name ? `${b.name}: ${b.text}` : b.text)).join('\n\n');

/** The bubbles of a conversation: others on the left with picture and name, one's own on the right. */
function drawTalk(g, W, I, t, A, top, bottom) {
    const M = 48, d = 84, pad = 28, showAv = I.show.avatar && I.turns.some(b => !b.me && A.talk?.[b.key]);
    const bx = M + (showAv ? d + 20 : 0), bubbleMax = W - bx - M - 90;
    const font = (fs) => `${fs}px ${I.read}`;
    const wall = t.wallInk || t.sub;
    const measure = (fs) => {
        const lh = fs * 1.5 * LOOK.lh, para = 0.55;
        g.font = font(fs);
        let y = 0;
        const rows = I.turns.map((b, k) => {
            const prev = I.turns[k - 1], first = !prev || prev.key !== b.key || prev.me !== b.me;
            const head = first && !b.me && b.name && I.show.who ? 42 : 0;
            const lines = wrapLines(g, toMarks(b.text), bubbleMax - pad * 2);
            const st = { b: false, h: false, u: false, c: false };
            const w = Math.max(...lines.map(l => (l ? styledWidth(g, l, { ...st }) + (advanceStyle(l, st), 0) : 0)), 36);
            const th = lines.reduce((a, l) => a + (l === '' ? lh * para : lh), 0);
            const gap = k ? (first ? 30 : 12) : 0;
            const r = { ...b, first, head, y: y + gap, w: Math.min(bubbleMax, w + pad * 2), h: th + pad * 2 - (lh - fs * 1.25), laid: { lines, fs, lh, h: th, small: false } };
            y = r.y + head + r.h;
            return r;
        });
        return { rows, total: Math.max(y, showAv ? d : 0), fs, lh, para };
    };
    const max = Math.round(44 * LOOK.scale), min = Math.max(16, Math.round(24 * Math.min(1, LOOK.scale))), avail = bottom - top;
    let m = measure(max), lo = min, hi = max;
    if (m.total > avail) {
        m = measure(min);
        while (hi - lo > 1) { const k = (lo + hi) >> 1, x = measure(k); if (x.total <= avail) { lo = k; m = x; } else hi = k; }
    }
    FIT.fs = m.fs; FIT.max = max; FIT.cut = m.total > avail;
    let rows = m.rows;
    if (FIT.cut) {
        // keep the messages from the top; the first one that doesn't fit is cut
        const keep = [];
        for (const r of rows) {
            if (r.y + r.head + r.h <= avail) { keep.push(r); continue; }
            const over = r.y + r.head + r.h - avail, ls = r.laid.lines;
            let cut = 0;
            while (ls.length && cut < over) cut += ls.pop() === '' ? m.lh * m.para : m.lh;
            if (ls.length) { ls.push(ls.pop().replace(/.?$/, '…')); r.h -= cut; keep.push(r); }
            break;
        }
        rows = keep;
    }
    const last = rows[rows.length - 1], y0 = top + Math.max(0, (avail - (last ? last.y + last.head + last.h : 0)) / 2);
    const inkOn = (bg) => (!isHex(bg) || contrastHex(t.fg, bg) >= 4.5 ? t.fg : pushContrast(t.fg, bg, 4.5));
    const accent = LOOK.accent, hl = LOOK.hl;
    LOOK.balance = false;     // the lines are made: no quote mark hanging out of a bubble
    for (const r of rows) {
        let y = y0 + r.y;
        const im = A.talk?.[r.key];
        if (r.first && !r.me && showAv && im) { g.save(); g.beginPath(); g.arc(M + d / 2, y + d / 2, d / 2, 0, Math.PI * 2); g.clip(); coverImage(g, im, M, y, d, d); g.restore(); }
        if (r.head) { g.fillStyle = wall; g.font = `600 25px ${I.ui}`; g.fillText(fitText(g, r.name, bubbleMax), bx + 6, y + 25); y += r.head; }
        const x = r.me ? W - M - r.w : bx, bg = r.me ? t.me : t.bubble;
        g.fillStyle = bg; roundPath(g, x, y, r.w, r.h, !r.first ? 30 : r.me ? [30, 8, 30, 30] : [8, 30, 30, 30]); g.fill();
        if (r.me && isHex(bg)) { LOOK.accent = pushContrast(accent, bg, 3); if (isHex(hl) && contrastHex(hl, bg) < 1.2) LOOK.hl = '#ffffff'; }
        drawLaid(g, { laid: [r.laid], gaps: [0], gap: 0, para: m.para, inter: false }, { x: x + pad, y: y + pad - (m.lh - m.fs * 1.25) / 2, w: r.w - pad * 2, color: inkOn(bg), subColor: t.sub, font });
        LOOK.accent = accent; LOOK.hl = hl;
    }
}

/** The chapter on a small pill at the top of the messages. */
function chatPill(g, W, I, t, y, h, M) {
    g.font = `500 24px ${I.ui}`;
    const s = fitText(g, I.chapter, W - M * 2 - 60), pw = g.measureText(s).width + 48;
    g.fillStyle = t.pill; roundPath(g, (W - pw) / 2, y, pw, h, h / 2); g.fill();
    g.fillStyle = t.wallInk || t.sub; g.fillText(s, (W - pw) / 2 + 24, y + h / 2 + 9);
}

/** Like a messenger screen: top bar, the speaker's messages, the input bar at the bottom. */
function cardChat(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H);
    const ui = I.ui;
    g.textBaseline = 'alphabetic';
    // top bar
    const TB = 132;
    g.fillStyle = t.bar; g.fillRect(0, 0, W, TB);
    g.strokeStyle = t.sub; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(74, TB / 2 - 22); g.lineTo(52, TB / 2); g.lineTo(74, TB / 2 + 22); g.stroke();
    const headName = (I.show.who && I.who) || I.title || '대화';
    let hx = 108;
    if (I.show.avatar && A.thumb) { g.save(); g.beginPath(); g.arc(hx + 34, TB / 2, 34, 0, Math.PI * 2); g.clip(); coverImage(g, A.thumb, hx, TB / 2 - 34, 68, 68); g.restore(); hx += 86; }
    g.fillStyle = t.fg; g.font = `700 34px ${ui}`; g.fillText(fitText(g, headName, W - hx - 140), hx, TB / 2 + (I.title && headName !== I.title ? -2 : 12));
    if (I.title && headName !== I.title) { g.fillStyle = t.sub; g.font = `22px ${ui}`; g.fillText(fitText(g, I.title, W - hx - 140), hx, TB / 2 + 32); }
    for (let k = 0; k < 3; k++) { g.fillStyle = t.sub; g.beginPath(); g.arc(W - 64, TB / 2 - 16 + k * 16, 4, 0, Math.PI * 2); g.fill(); }
    // input bar
    const IB = 120;
    g.fillStyle = t.bar; g.fillRect(0, H - IB, W, IB);
    g.fillStyle = t.dark ? '#2a2f36' : '#ffffff'; roundPath(g, 40, H - IB + 26, W - 170, IB - 52, (IB - 52) / 2); g.fill();
    g.fillStyle = t.sub; g.font = `26px ${ui}`; g.fillText('메시지 입력', 78, H - IB / 2 + 9);
    g.fillStyle = t.me; g.beginPath(); g.arc(W - 74, H - IB / 2, 34, 0, Math.PI * 2); g.fill();
    g.fillStyle = t.dark ? '#fff' : '#3a3200'; g.beginPath(); g.moveTo(W - 86, H - IB / 2 - 14); g.lineTo(W - 58, H - IB / 2); g.lineTo(W - 86, H - IB / 2 + 14); g.closePath(); g.fill();
    // messages
    const M = 56, d = 96, pad = 34;
    const showAv = I.show.avatar && A.thumb;
    const bx = M + (showAv ? d + 22 : 0), bubbleMax = W - bx - M - 110;
    const font = (fs) => `${fs}px ${I.read}`;
    const pillH = I.show.chapter && I.chapter ? 52 : 0;
    const areaTop = TB + 50, areaBottom = H - IB - 50;
    if (I.turns?.length) {
        let top = areaTop;
        if (pillH) { chatPill(g, W, I, t, top, pillH, M); top += pillH + 36; }
        drawTalk(g, W, I, t, A, top, areaBottom);
        if (I.show.fox) foxStamp(g, W - 70, H - IB - 34, 24);
        return;
    }
    const nb = quoteBlocks(String(I.text || '').trim(), String(I.trans || '').trim(), I.transFirst).length;
    const avail = areaBottom - areaTop - (pillH ? pillH + 44 : 0) - pad * 2 * nb - (nb - 1) * 18 - 20;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW: bubbleMax - pad * 2, avail, max: 50, min: 22, lh: 1.55, subScale: 0.86, gap: 0 });
    const sizes = m.laid.map(b => {
        g.font = font(b.fs);
        const st = { b: false, h: false, u: false, c: false };
        const w = Math.max(...b.lines.map(l => (l ? styledWidth(g, l, { ...st }) + (advanceStyle(l, st), 0) : 0)), 40);
        return { w: Math.min(bubbleMax, w + pad * 2), h: b.h + pad * 2 - (b.lh - b.fs * 1.25) };
    });
    const groupH = sizes.reduce((a, s) => a + s.h, 0) + (sizes.length - 1) * 16;
    const total = (pillH ? pillH + 44 : 0) + Math.max(showAv ? d : 0, groupH);
    let y = areaTop + Math.max(0, (areaBottom - areaTop - total) / 2);
    if (pillH) {
        chatPill(g, W, I, t, y, pillH, M);
        y += pillH + 44;
    }
    if (showAv) { g.save(); g.beginPath(); g.arc(M + d / 2, y + d / 2, d / 2, 0, Math.PI * 2); g.clip(); coverImage(g, A.thumb, M, y, d, d); g.restore(); }
    let by = y;
    m.laid.forEach((b, k) => {
        const s = sizes[k];
        g.fillStyle = b.small ? t.tr : t.bubble;
        roundPath(g, bx, by, s.w, s.h, k === 0 ? [8, 34, 34, 34] : 34); g.fill();
        drawLaid(g, { ...m, laid: [b], gap: 0 }, { x: bx + pad, y: by + pad - (b.lh - b.fs * 1.25) / 2, w: s.w - pad * 2, color: t.fg, subColor: t.sub, font });
        if (k === m.laid.length - 1 && I.time) {
            g.fillStyle = t.wallInk || t.sub; g.font = `22px ${ui}`;
            const tw = g.measureText(I.time).width;
            if (bx + s.w + 14 + tw < W - 20) g.fillText(I.time, bx + s.w + 14, by + s.h - 6);
            else g.fillText(I.time, bx + s.w - tw, by + s.h + 34);
        }
        by += s.h + 16;
    });
    if (I.show.fox) foxStamp(g, W - 70, H - IB - 50, 24);
}

function cardPoster(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H);
    const M = 100, ui = I.ui, maxW = W - M * 2;
    quoteMark(g, M, M, 120, t.mark);
    if (I.title) { g.fillStyle = t.sub; g.font = `600 24px ${ui}`; const s = fitText(g, I.title, maxW - 260); g.fillText(s, W - M - g.measureText(s).width, M + 40); }
    const footH = (I.show.who && I.who ? 50 : 0) + (I.show.chapter && I.chapter ? 40 : 0);
    const top = M + 190, bottom = H - M - footH - 70;
    const font = (fs, small) => `${small ? 500 : 800} ${fs}px ${ui}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top, max: 96, min: 34, lh: 1.3, subScale: 0.44, gap: 48 });
    g.textBaseline = 'alphabetic';
    const y = top + Math.max(0, bottom - top - m.total) * 0.45;
    drawLaid(g, m, { x: M, y, w: maxW, color: t.fg, subColor: t.sub, font,
        divider: (dy) => { g.fillStyle = t.mark; g.fillRect(M, dy - 2, 64, 5); } });
    let fy = H - M;
    if (I.show.chapter && I.chapter) { g.fillStyle = t.sub; g.font = `28px ${ui}`; g.fillText(fitText(g, I.chapter, maxW - 140), M, fy); fy -= 46; }
    if (I.show.who && I.who) { g.fillStyle = t.fg; g.font = `700 38px ${ui}`; g.fillText(fitText(g, I.who, maxW - 140), M, fy); }
    if (I.show.fox) foxStamp(g, W - M - 44, H - M - 30, 46, t.mark);
}

// ---- v1.26 · 내 사진 배경: a picture of one's own behind any design

const PHOTO_DEFAULT = Object.freeze({ url: '', tone: 'dark', dim: 45, blur: 0, x: 50, y: 40 });
const PHOTO_TONES = { dark: ['어둡게', '#14110e'], light: ['밝게', '#fffaf2'] };
const PHOTO_MAX = 12;
/** Only pictures kept on this SillyTavern (a shared preset can't point the card at some other address). */
const isPhotoUrl = (u) => typeof u === 'string' && /^\/user\/images\/[^?#]+\.(jpe?g|png|webp)$/i.test(u) && !u.includes('..');
function photoOf(p) {
    const n = (v, d, a, z) => Math.max(a, Math.min(z, Number.isFinite(Number(v)) ? Number(v) : d));
    const q = { ...PHOTO_DEFAULT, ...(p && typeof p === 'object' ? p : {}) };
    return { url: isPhotoUrl(q.url) ? q.url : '', tone: PHOTO_TONES[q.tone] ? q.tone : 'dark', dim: n(q.dim, 45, 0, 90), blur: n(q.blur, 0, 0, 20), x: n(q.x, 50, 0, 100), y: n(q.y, 40, 0, 100) };
}
const photoImgs = new Map();     // url → the loaded picture (null: it is gone)
async function loadPhoto(url) {
    if (!url) return null;
    if (!photoImgs.has(url)) photoImgs.set(url, await loadCardImage(url));
    return photoImgs.get(url);
}
/**
 * The picture made softer. Safari has no canvas filter, so: a small copy, three box blurs over its
 * pixels (close to a Gaussian), then stretched. Kept per picture and strength.
 */
const softCache = new Map();
function softPhoto(url, img, blur) {
    if (!blur) return img;
    const key = `${url}|${blur}`;
    if (softCache.has(key)) return softCache.get(key);
    const k = Math.min(1, 800 / Math.min(img.naturalWidth, img.naturalHeight)) * Math.min(1, 2 / blur);
    const w = Math.max(8, Math.round(img.naturalWidth * k)), h = Math.max(8, Math.round(img.naturalHeight * k));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h);
    const r = blur < 2 ? 2 : 4;
    let a = d.data, b = new Uint8ClampedArray(a.length);
    const pass = (src, dst, len, lines, step, jump) => {
        for (let q = 0; q < lines; q++) for (let ch = 0; ch < 3; ch++) {
            const o = q * jump + ch, at = (i) => src[o + Math.max(0, Math.min(len - 1, i)) * step];
            let sum = 0;
            for (let i = -r; i <= r; i++) sum += at(i);
            for (let i = 0; i < len; i++) { dst[o + i * step] = sum / (r * 2 + 1); sum += at(i + r + 1) - at(i - r); }
        }
    };
    b.fill(255);
    for (let n = 0; n < 3; n++) { pass(a, b, w, h, 4, w * 4); pass(b, a, h, w, w * 4, 4); }
    g.putImageData(d, 0, 0);
    if (softCache.size > 5) softCache.delete(softCache.keys().next().value);
    softCache.set(key, cv);
    return cv;
}
/** Paint the photo (and its veil) over the whole card. False when the card has none. */
function photoBg(g, W, H) {
    const p = LOOK.photo;
    if (!p) return false;
    const im = softPhoto(p.url, p.img, p.blur), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    let k = Math.max(W / iw, H / ih);
    g.save();
    g.beginPath(); g.rect(0, 0, W, H); g.clip();
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (H > W * 2.6 && ih * k > Math.max(W / iw, W * 1.5 / ih) * ih) {
        // a very tall card: the photo again and again, every other one upside down, so no seam and no huge zoom
        k = Math.max(W / iw, W * 1.5 / ih);
        const w = iw * k, h = ih * k, x = (W - w) * p.x / 100;
        for (let y = 0, n = 0; y < H; y += h, n++) {
            g.save(); g.translate(x, n % 2 ? y + h : y); if (n % 2) g.scale(1, -1);
            g.drawImage(im, 0, 0, w, h + 1); g.restore();
        }
    } else g.drawImage(im, (W - iw * k) * p.x / 100, (H - ih * k) * p.y / 100, iw * k, ih * k);
    g.globalAlpha = p.dim / 100; g.fillStyle = PHOTO_TONES[p.tone][1]; g.fillRect(0, 0, W, H);
    g.restore();
    return true;
}
/** Designs whose letters are white whatever happens: the veil stays dark there. */
const PHOTO_DARK_ONLY = new Set(['lock', 'subtitle', 'music', 'night']);
/** The design's colours, changed only where letters sit right on the photo. */
function photoTint(key, t, tone) {
    const dark = tone === 'dark', veil = PHOTO_TONES[tone][1], ink = dark ? '#ffffff' : '#1f1b17';
    if (PHOTO_DARK_ONLY.has(key) || t.commu) return t;
    if (key === 'chat') return { ...t, wallInk: dark ? '#f1efec' : '#3a342e', pill: dark ? 'rgba(0,0,0,.42)' : 'rgba(255,255,255,.7)' };
    if (key === 'glass' || TEXT_SURFACE[key] === 'bg') {
        const c = customTint(key, t, { bg: veil, fg: ink, accent: isHex(t.mark) ? pushContrast(t.mark, veil, 3) : t.hl || '#e8913f' });
        c.sub = dark ? '#dedad5' : '#4b443d'; c.line = dark ? '#a39d96' : '#9c9288';
        c.name = t.name; c.custom = t.custom; c.hl = t.hl;
        if (t.mark === undefined) delete c.mark;
        return c;
    }
    return { ...t, darkBg: dark, wallInk: ink, band: ink };
}
/** How strong the veil has to be for the letters (4.5 : 1 against the photo's brightest / darkest parts). */
function photoDim(img, tone) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 24;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, 24, 24);
    const d = g.getImageData(0, 0, 24, 24).data, px = [];
    for (let i = 0; i < d.length; i += 4) px.push(rgbHex(d[i], d[i + 1], d[i + 2]));
    px.sort((a, b) => lumHex(a) - lumHex(b));
    const worst = px[Math.floor(px.length * (tone === 'dark' ? 0.92 : 0.08))];
    const ink = tone === 'dark' ? '#ffffff' : '#1f1b17';
    let k = 20;
    while (k < 75 && contrastHex(ink, mixHex(worst, PHOTO_TONES[tone][1], k / 100)) < 4.5) k += 5;
    return k;
}
/** Take a picture file into this SillyTavern (made smaller first) and give back its address. */
async function savePhoto(file) {
    const url = URL.createObjectURL(file);
    let img;
    try {
        img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('read')); im.src = url; });
        const k = Math.min(1, 1920 / Math.max(img.naturalWidth, img.naturalHeight));
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
        const g = cv.getContext('2d');
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);     // see-through pictures get paper behind them
        g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, cv.width, cv.height);
        const image = cv.toDataURL('image/jpeg', 0.88).split(',')[1];
        const res = await fetch('/api/images/upload', { method: 'POST', headers: ctx().getRequestHeaders(), body: JSON.stringify({ image, format: 'jpg', ch_name: 'BookFox', filename: `card_${Date.now()}_${uid().slice(-4)}` }) });
        if (!res.ok) throw new Error(`upload ${res.status}`);
        const path = String((await res.json()).path || '').replace(/\\/g, '/').replace(/^\/?/, '/');
        if (!isPhotoUrl(path)) throw new Error(`path ${path}`);
        return path;
    } finally { URL.revokeObjectURL(url); }
}
function photoPaneHtml(s) {
    const p = photoOf(s.cardPhoto), list = photosOf(s);
    const range = (k, name, max, unit = '%') => `<label class="stbs-photo-r"><span>${name}</span><input type="range" class="stbs-range" min="0" max="${max}" step="1" value="${p[k]}" data-photo-r="${k}" data-unit="${unit}"><b>${p[k]}${unit}</b></label>`;
    return `<div class="stbs-cx-h stbs-between"><span>내 사진 배경</span><button type="button" class="stbs-chip" data-photo-add><i class="fa-solid fa-image"></i> 사진 고르기</button></div>
        <input type="file" accept="image/*" data-photo-file hidden>
        ${list.length ? `<div class="stbs-photo-list"><button type="button" class="stbs-photo-none ${p.url ? '' : 'active'}" data-photo-use="" aria-label="사진 없이"><i class="fa-solid fa-ban"></i></button>${list.map((u, k) => `<span class="stbs-photo-it"><button type="button" class="${u === p.url ? 'active' : ''}" data-photo-use="${esc(u)}" aria-label="사진 ${k + 1}"><img src="${esc(u)}" alt="" loading="lazy"></button><button type="button" class="stbs-photo-del" data-photo-del="${esc(u)}" aria-label="사진 ${k + 1} 지우기" title="지우기"><i class="fa-solid fa-xmark"></i></button></span>`).join('')}</div>` : ''}
        ${p.url ? `<div class="stbs-seg stbs-seg-fill" data-photo-tone>${Object.entries(PHOTO_TONES).map(([k, v]) => `<button type="button" data-v="${k}" class="${p.tone === k ? 'active' : ''}">${v[0]}</button>`).join('')}</div>
        ${range('dim', '덮는 정도', 90)}${range('blur', '흐리게', 20, '')}${range('x', '좌우 위치', 100)}${range('y', '위아래 위치', 100)}
        <div class="stbs-hint">사진을 고르면 글자가 잘 읽힐 만큼 자동으로 덮어요. 종이가 있는 디자인은 종이 뒤에 사진이 깔려요.</div>`
        : '<div class="stbs-hint">사진은 이 실리태번 안에만 저장돼요.</div>'}`;
}
function photosOf(s) { return s.cardPhotos = (Array.isArray(s.cardPhotos) ? s.cardPhotos : []).filter(isPhotoUrl).slice(0, PHOTO_MAX); }
function bindPhoto(body, s, redraw) {
    const sec = body.querySelector('[data-photo]');
    if (!sec) return;
    const paint = () => { sec.innerHTML = photoPaneHtml(s); };
    const set = (part) => { s.cardPhoto = { ...photoOf(s.cardPhoto), ...part }; saveSettings(); };
    const use = async (url) => {
        const img = await loadPhoto(url);
        if (url && !img) { photoImgs.delete(url); cardImages.delete(url); toastr.warning('사진을 찾을 수 없어요. 지우고 다시 골라 주세요.'); return; }
        const tone = photoOf(s.cardPhoto).tone;
        set(url ? { url, x: 50, y: 40, dim: photoDim(img, tone) } : { url: '' });
        if (!sec.isConnected) return;
        paint(); redraw();
    };
    sec.addEventListener('click', async (e) => {
        if (e.target.closest('[data-photo-add]')) {
            if (photosOf(s).length >= PHOTO_MAX) { toastr.info(`사진은 ${PHOTO_MAX}장까지예요. 안 쓰는 걸 지워 주세요.`); return; }
            sec.querySelector('[data-photo-file]').click(); return;
        }
        const del = e.target.closest('[data-photo-del]');
        if (del) {
            // first tap asks, second tap deletes
            if (!del.classList.contains('sure')) {
                sec.querySelectorAll('.sure').forEach(x => x.classList.remove('sure'));
                del.classList.add('sure'); toastr.info('한 번 더 누르면 사진을 지워요. 되돌릴 수 없어요.'); return;
            }
            const url = del.dataset.photoDel;
            s.cardPhotos = photosOf(s).filter(u => u !== url);
            if (photoOf(s.cardPhoto).url === url) set({ url: '' });
            photoImgs.delete(url); cardImages.delete(url);
            saveSettings(); paint(); redraw();
            fetch('/api/images/delete', { method: 'POST', headers: ctx().getRequestHeaders(), body: JSON.stringify({ path: url }) }).catch(err => console.warn('[BookFox] photo delete', err));
            return;
        }
        const u = e.target.closest('[data-photo-use]');
        if (u) { use(u.dataset.photoUse); return; }
        const tn = e.target.closest('[data-photo-tone] [data-v]');
        if (tn) { const img = await loadPhoto(photoOf(s.cardPhoto).url); set({ tone: tn.dataset.v, ...(img ? { dim: photoDim(img, tn.dataset.v) } : {}) }); paint(); redraw(); }
    });
    sec.addEventListener('input', (e) => {
        const k = e.target.dataset?.photoR;
        if (!k) return;
        e.stopPropagation();
        set({ [k]: Number(e.target.value) });
        e.target.parentElement.querySelector('b').textContent = e.target.value + e.target.dataset.unit;
        redraw(true);
    });
    sec.addEventListener('change', async (e) => {
        if (!e.target.matches('[data-photo-file]')) return;
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        const busy = toastr.info('사진을 넣는 중이에요…', '', { timeOut: 0, extendedTimeOut: 0 });
        try {
            const url = await savePhoto(file);
            s.cardPhotos = [url, ...photosOf(s)]; saveSettings();
            await use(url);
        } catch (err) {
            console.warn('[BookFox] photo', err);
            toastr.error(err?.message === 'read' ? '열 수 없는 사진이에요. JPG나 PNG로 골라 주세요.' : '사진을 저장하지 못했어요. 실리태번 연결을 확인해 주세요.');
        } finally { toastr.clear(busy); }
    });
    // the picture of last time: draw again once it is here
    const cur = photoOf(s.cardPhoto).url;
    if (cur && !photoImgs.get(cur)) loadPhoto(cur).then(img => { if (img && sec.isConnected) redraw(); });
}

// ---- v1.19 · the look of a card: font, size, line gap, alignment, highlight style, background pattern, own colours

const CARD_STYLE_DEFAULT = Object.freeze({ font: 'theme', size: 100, gap: 'normal', align: 'auto', mark: 'auto', tex: 'none', tune: 'on' });
/** v1.23 "글 다듬기": balanced line breaks, leading that follows the line length, hanging quotes, readable colours. */
const CARD_TUNES = { on: '다듬기', off: '그대로' };
/** Fonts already on the device (no web fonts are downloaded): the first one found is used. */
const CARD_FONTS = {
    sans: { name: '고딕', generic: 'sans-serif', list: ['Pretendard', 'Pretendard Variable', 'Apple SD Gothic Neo', 'Noto Sans KR', 'Noto Sans CJK KR', 'Malgun Gothic', 'NanumGothic', 'Nanum Gothic'] },
    serif: { name: '명조', generic: 'serif', list: ['Noto Serif KR', 'Noto Serif CJK KR', 'AppleMyungjo', 'Nanum Myeongjo', 'NanumMyeongjo', 'RIDIBatang', 'KoPubWorldBatang', 'Batang'] },
    round: { name: '둥근', list: ['NanumSquareRound', 'NanumSquareRoundOTF', 'Gowun Dodum', 'Jua', 'BM JUA_OTF', 'Cafe24 Ssurround', 'Cafe24Ssurround'] },
    hand: { name: '손글씨', list: ['Nanum Pen Script', 'NanumPen', 'Gaegu', 'Nanum Brush Script', 'NanumBrush', 'Hi Melody', 'Gamja Flower', 'Cute Font'] },
};
const CARD_GAPS = { tight: ['좁게', 0.86], normal: ['보통', 1], wide: ['넓게', 1.18] };
const CARD_ALIGNS = { auto: '디자인대로', left: '왼쪽', center: '가운데' };
const CARD_MARKS = { auto: '디자인대로', none: '없음', marker: '형광펜', under: '밑줄', wave: '물결', box: '색 띠' };
const CARD_TEXES = { none: '없음', paper: '종이결', grid: '모눈', lines: '줄노트', dots: '도트', glow: '빛 번짐' };

/** Options of the card being drawn right now (set by drawCardAt; read by fitQuote, drawLaid and bgTex). */
const LOOK = { scale: 1, lh: 1, align: 'auto', mark: 'none', tex: 'none', hl: '#ffe066', fg: '#222', dark: false, inter: false, balance: false, rnd: Math.random };
/** The colour for [[포인트 색]] words: the design's own accent, kept readable on its background. */
function accentOf(t) {
    let c = t.mark || t.stamp || t.margin || t.moon || (t.dark ? '#ffcf7a' : '#d9622b');
    if (!/^#[0-9a-f]{6}$/i.test(c)) return t.dark ? '#ffcf7a' : '#d9622b';
    const surf = t.bubble || t.card || t.paper || t.note || t.bg || '';
    const bg = /^#[0-9a-f]{6}$/i.test(surf) ? surf : null;
    if (bg) {
        const L1 = lumHex(c), L2 = lumHex(bg);
        const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
        if (ratio < 2.6) c = L2 > 0.4 ? mixHex(c, '#000000', 0.45) : mixHex(c, '#ffffff', 0.5);
    }
    return c;
}
function resetLook() { Object.assign(LOOK, { scale: 1, lh: 1, align: 'auto', mark: 'none', tex: 'none', hl: '#ffe066', fg: '#222', dark: false, inter: false, balance: false, ghost: false, accent: '', photo: null, rnd: seeded(5) }); }

function cardStyleOf(s) {
    const st = { ...CARD_STYLE_DEFAULT, ...(s.cardStyle && typeof s.cardStyle === 'object' ? s.cardStyle : {}) };
    st.size = Math.max(70, Math.min(140, Math.round(Number(st.size) || 100)));
    if (!CARD_GAPS[st.gap]) st.gap = 'normal';
    if (!CARD_ALIGNS[st.align]) st.align = 'auto';
    if (!CARD_MARKS[st.mark]) st.mark = 'auto';
    if (!CARD_TEXES[st.tex]) st.tex = 'none';
    if (!CARD_TUNES[st.tune]) st.tune = 'on';
    if (typeof st.font !== 'string' || !(st.font === 'theme' || CARD_FONTS[st.font] || st.font.startsWith('page:'))) st.font = 'theme';
    s.cardStyle = st;
    return st;
}
function cardCustomOf(s) {
    const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(String(v || '')) ? v : d);
    const c = s.cardCustom && typeof s.cardCustom === 'object' ? s.cardCustom : {};
    s.cardCustom = { bg: hex(c.bg, '#f4efe6'), fg: hex(c.fg, ''), accent: hex(c.accent, '#e8743b') };
    return s.cardCustom;
}

let fontProbe = null;
const fontSeen = new Map();
/** Is this font family on the device? (its text is drawn wider or narrower than the fallback) */
function fontInstalled(fam) {
    if (fontSeen.has(fam)) return fontSeen.get(fam);
    fontProbe ||= document.createElement('canvas').getContext('2d');
    const txt = '여우가 책을 먹어요 Aa1!';
    let ok = false;
    for (const base of ['monospace', 'serif', 'sans-serif']) {
        fontProbe.font = `40px ${base}`;
        const w0 = fontProbe.measureText(txt).width;
        fontProbe.font = `40px "${fam}", ${base}`;
        if (Math.abs(fontProbe.measureText(txt).width - w0) > 0.5) { ok = true; break; }
    }
    fontSeen.set(fam, ok);
    return ok;
}
/** Fonts the page itself loads (theme / theme extensions) — canvas can use them too. Icon fonts are left out. */
function pageFontFamilies() {
    const out = new Set();
    try {
        for (const f of document.fonts) {
            const fam = String(f.family || '').replace(/^["']|["']$/g, '').trim();
            if (fam && !/awesome|fontello|icon|glyph|symbol|emoji|material|codicon|^fa[-\s]/i.test(fam)) out.add(fam);
        }
    } catch { /* no FontFaceSet */ }
    return [...out].slice(0, 16);
}
/** The choices for the font row: the ones that exist on this device, then the page's own fonts. */
function cardFontChoices() {
    const list = [['theme', '테마 글꼴']];
    for (const [k, f] of Object.entries(CARD_FONTS)) if (f.generic || f.list.some(fontInstalled)) list.push([k, f.name]);
    for (const fam of pageFontFamilies()) list.push([`page:${fam}`, fam]);
    return list;
}
function cardFontFamily(key) {
    if (!key || key === 'theme') return '';
    if (key.startsWith('page:')) return `"${key.slice(5).replace(/["\\]/g, '')}"`;
    const f = CARD_FONTS[key];
    if (!f) return '';
    const have = f.list.filter(fontInstalled).map(x => `"${x}"`);
    return [...have, f.generic].filter(Boolean).join(', ');
}
/**
 * v1.25.3 Korean fonts miss many Chinese letters (时 伞 还), and the browser then borrows any font it finds,
 * often a thin serif one. With Han letters on the card, name fitting fonts just before the generic one.
 */
const HAN_RE = /[㐀-䶿一-鿿豈-﫿]/;
const HAN_FONTS = {
    'sans-serif': { zh: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC"', ja: '"Hiragino Sans", "Yu Gothic", "Noto Sans JP"' },
    serif: { zh: '"Songti SC", "Noto Serif SC", "Noto Serif CJK SC", "SimSun"', ja: '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP"' },
};
function hanStack(stack, texts) {
    if (!texts.some(t => HAN_RE.test(t))) return stack;
    const order = texts.some(t => /[ぁ-ヿ]/.test(t)) ? ['ja', 'zh'] : ['zh', 'ja'];   // the same letter is drawn differently in the two
    return stack.replace(/(^|,\s*)(sans-serif|serif|system-ui)(?=\s*(,|$))/, (m, pre, gen) => {
        const f = HAN_FONTS[gen] || HAN_FONTS['sans-serif'];
        return `${pre}${f[order[0]]}, ${f[order[1]]}, ${gen}`;
    });
}
/** A page font that was never used yet is not loaded: ask for it, then draw again. */
function ensureCardFont(key, then) {
    if (!key?.startsWith?.('page:') || !document.fonts?.load) return;
    const fam = key.slice(5).replace(/["\\]/g, '');
    document.fonts.load(`40px "${fam}"`, '여우 Aa').then(() => { clearTextCaches(); then?.(); }).catch(() => { });
}

// ---- colours
function hexRgb(h) {
    h = String(h || '').replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const rgbHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
function mixHex(a, b, k) { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k); }
function lumHex(h) {
    const [r, g, b] = hexRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const shadeHex = (h, k) => (k < 0 ? mixHex(h, '#000000', -k) : mixHex(h, '#ffffff', k));
const rgba = (h, a) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; };

/** "내 색": one background, one text colour (or picked from the background) and one point colour, fitted to a design. */
function customTint(key, base, c) {
    const bg = c.bg, dark = lumHex(bg) < 0.2;
    const fg = c.fg || (dark ? '#f4f1ea' : '#22201c');
    const acc = c.accent;
    const sub = mixHex(fg, bg, 0.45), line = mixHex(fg, bg, 0.84);
    const deeper = shadeHex(bg, dark ? 0.1 : -0.1);
    const t = { ...base, name: '내 색', custom: true, dark, darkBg: dark, bg, fg, sub, line, mark: acc, cover: line, hl: acc };
    switch (key) {
        case 'letter': Object.assign(t, { paper: bg, bg: deeper, rule: mixHex(acc, bg, 0.7), margin: acc, stamp: acc }); break;
        case 'cover': Object.assign(t, { bg: acc, paper: bg, band: lumHex(acc) > 0.45 ? '#1d1a16' : '#fffaf2' }); break;
        case 'diary': Object.assign(t, { paper: bg, bg: deeper, grid: mixHex(fg, bg, 0.88), ring: mixHex(fg, bg, 0.5) }); break;
        case 'polaroid': Object.assign(t, { bg2: deeper, ink: '#2a2722' }); break;
        case 'memo': Object.assign(t, { note: bg, fold: shadeHex(bg, -0.12), bg: base.bg, darkBg: base.darkBg, dark: false }); break;
        case 'ticket': Object.assign(t, { bg: acc, paper: bg, dark: false }); break;
        case 'receipt': Object.assign(t, { paper: bg, bg: deeper, darkBg: dark, mark: acc }); break;
        case 'glass': Object.assign(t, { g: [bg, acc, shadeHex(bg, dark ? 0.18 : -0.12), mixHex(bg, acc, 0.5)], panel: dark ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.36)', edge: dark ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.72)' }); break;
        case 'lock': Object.assign(t, { g: [shadeHex(bg, -0.45), bg, acc], fg: '#ffffff', card: 'rgba(255,255,255,.82)', ink: '#1d1d22', sub: '#5d5d66', dark: true, darkCard: false }); break;
        case 'subtitle': Object.assign(t, { veil: hexRgb(bg).join(','), fg: c.fg || '#ffffff', tr: acc, sub: '#d6d6d6' }); break;
        case 'chat': Object.assign(t, { bar: shadeHex(bg, dark ? 0.06 : -0.05), bubble: dark ? mixHex(bg, '#ffffff', 0.12) : '#ffffff', me: acc, pill: dark ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.08)', tr: dark ? mixHex(bg, '#ffffff', 0.06) : mixHex(bg, '#ffffff', 0.7), fg: c.fg || (dark ? '#f4f1ea' : '#1b1f24') }); break;
        case 'poster': if (lumHex(acc) > 0.6 === lumHex(bg) > 0.6) t.mark = dark ? '#ffffff' : fg; break;
        case 'manuscript': Object.assign(t, { paper: bg, bg: deeper, grid: acc, darkBg: dark }); break;
        case 'typewriter': Object.assign(t, { paper: bg, bg: shadeHex(bg, -0.55), darkBg: true, line: mixHex(fg, bg, 0.75), clip: '#b9bcc2' }); break;
        case 'music': Object.assign(t, { g: [mixHex(bg, acc, 0.35), shadeHex(bg, -0.35), shadeHex(bg, -0.7)], dark: true }); break;
        case 'night': Object.assign(t, { g: [shadeHex(bg, -0.6), shadeHex(bg, -0.3), bg, mixHex(bg, acc, 0.5)], fg: c.fg || '#ffffff', sub: mixHex(c.fg || '#ffffff', bg, 0.3), moon: acc, hill: shadeHex(bg, -0.7), dark: true }); break;
        case 'arch': Object.assign(t, { paper: bg, bg: acc, mark: acc, wallInk: lumHex(acc) > 0.45 ? '#2a241d' : '#fff6ee', darkBg: lumHex(acc) < 0.2 }); break;
        case 'film': Object.assign(t, { paper: bg, bg: '#141210', hole: '#2c2824', mark: acc, date: acc, dark: true }); break;
        case 'libcard': Object.assign(t, { paper: bg, bg: deeper, rule: mixHex(acc, bg, 0.75), stamp: acc, darkBg: dark }); break;
        case 'postcard': Object.assign(t, { paper: bg, bg: deeper, mark2: mixHex(acc, bg, 0.5), rule: mixHex(fg, bg, 0.85), darkBg: dark }); break;
        case 'sns': Object.assign(t, { card: dark ? mixHex(bg, '#ffffff', 0.08) : '#ffffff', bg: deeper, darkBg: dark, bloom: acc, dark }); break;
    }
    return t;
}
/**
 * v1.23 readable colours: the quote needs about 4.5 : 1 against the paper it sits on and the small
 * print about 3 : 1 (WCAG 2 contrast). A colour that falls short is pushed toward black or white,
 * keeping its hue, only as far as needed. Designs drawn on pictures/gradients are left alone.
 */
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(String(c || ''));
function contrastHex(a, b) { const L1 = lumHex(a), L2 = lumHex(b); return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); }
function pushContrast(c, bg, min) {
    if (!isHex(c) || !isHex(bg) || contrastHex(c, bg) >= min) return c;
    const toward = contrastHex('#000000', bg) >= contrastHex('#ffffff', bg) ? '#000000' : '#ffffff';
    for (let k = 0.06; k < 1; k += 0.06) { const d = mixHex(c, toward, k); if (contrastHex(d, bg) >= min) return d; }
    return toward;
}
const TEXT_SURFACE = { letter: 'paper', cover: 'paper', diary: 'paper', memo: 'note', ticket: 'paper', receipt: 'paper', chat: 'bubble', manuscript: 'paper', typewriter: 'paper', sns: 'card', underline: 'bg', page: 'bg', minimal: 'bg', magazine: 'bg', polaroid: 'bg', poster: 'bg', arch: 'paper', poem: 'bg', film: 'paper', libcard: 'paper', swiss: 'bg', postcard: 'paper' };
function readableTint(layoutKey, t) {
    const surf = t[TEXT_SURFACE[layoutKey]];
    if (!isHex(surf)) return t;
    const fg = pushContrast(t.fg, surf, 4.5), sub = pushContrast(t.sub, surf, 3);
    return fg === t.fg && sub === t.sub ? t : { ...t, fg, sub };
}
/** The colour set to draw with: a design's own, or "내 색" (index -1). */
function tintOf(layoutKey, idx, custom) {
    const L = CARD_LAYOUTS[layoutKey] || CARD_LAYOUTS.underline;
    if (idx === -1 && custom && layoutKey !== 'commu') return customTint(layoutKey, L.tints[0], custom);
    return L.tints[idx] || L.tints[0];
}

// ---- highlight under each line of the quote
function paintMark(g, kind, x, w, base, fs) {
    const c = LOOK.hl, r = LOOK.rnd;
    g.save();
    if (kind === 'marker') {
        // a marker stroke: a little uneven, under the lower part of the letters
        g.globalAlpha = LOOK.dark ? 0.42 : 0.62;
        g.fillStyle = c;
        const j1 = (r() - 0.5) * fs * 0.1, j2 = (r() - 0.5) * fs * 0.1;
        g.beginPath();
        g.moveTo(x - 8, base - fs * 0.48 + j1);
        g.quadraticCurveTo(x + w / 2, base - fs * 0.52 + (j1 + j2) / 2, x + w + 10, base - fs * 0.5 + j2);
        g.lineTo(x + w + 6, base + fs * 0.2 + j2);
        g.quadraticCurveTo(x + w / 2, base + fs * 0.26, x - 6, base + fs * 0.22 + j1);
        g.closePath(); g.fill();
    } else if (kind === 'under' || kind === 'wave') {
        // pale highlight colours vanish as a thin line on paper: darken them a little there
        const ink = !LOOK.dark && lumHex(c) > 0.55 ? mixHex(c, LOOK.fg, 0.28) : c;
        g.strokeStyle = ink; g.fillStyle = ink;
        g.globalAlpha = 0.9;
        const yb = base + fs * 0.2, th = Math.max(3, fs * 0.075);
        if (kind === 'under') { roundPath(g, x - 2, yb, w + 4, th, th / 2); g.fill(); }
        else {
            g.lineWidth = th; g.lineCap = 'round';
            const amp = fs * 0.07, per = fs * 0.55;
            g.beginPath();
            for (let d = 0; d <= w; d += 3) { const yy = yb + Math.sin((d / per) * Math.PI * 2) * amp; if (d) g.lineTo(x + d, yy); else g.moveTo(x, yy); }
            g.stroke();
        }
    } else if (kind === 'box') {
        g.globalAlpha = LOOK.dark ? 0.34 : 0.5;
        g.fillStyle = c;
        roundPath(g, x - fs * 0.2, base - fs * 0.92, w + fs * 0.4, fs * 1.24, fs * 0.2); g.fill();
    }
    g.restore();
}

// ---- background patterns, laid under the writing
function bgTex(g, x, y, w, h, dark = LOOK.dark) {
    const k = LOOK.tex;
    if (!k || k === 'none') return;
    const ink = dark ? '255,255,255' : '40,30,20';
    const r = seeded(97);
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (k === 'paper') {
        const n = Math.min(26000, (w * h) / 700);
        for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${ink},${(0.025 + r() * 0.045).toFixed(3)})`; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2.4, 1 + r() * 2.4); }
        g.strokeStyle = `rgba(${ink},${dark ? 0.05 : 0.045})`; g.lineWidth = 1.2;
        for (let i = 0; i < (w * h) / 16000; i++) {
            const sx = x + r() * w, sy = y + r() * h;
            g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + (r() - 0.5) * 40, sy + (r() - 0.5) * 40, sx + (r() - 0.5) * 80, sy + (r() - 0.5) * 80); g.stroke();
        }
    } else if (k === 'grid' || k === 'lines') {
        const step = k === 'grid' ? 54 : 68;
        g.strokeStyle = `rgba(${ink},${dark ? 0.09 : 0.08})`; g.lineWidth = k === 'grid' ? 1.5 : 2;
        g.beginPath();
        for (let yy = y + step; yy < y + h; yy += step) { g.moveTo(x, yy); g.lineTo(x + w, yy); }
        if (k === 'grid') for (let xx = x + ((w % step) / 2 || step); xx < x + w; xx += step) { g.moveTo(xx, y); g.lineTo(xx, y + h); }
        g.stroke();
    } else if (k === 'dots') {
        g.fillStyle = `rgba(${ink},${dark ? 0.16 : 0.13})`;
        for (let yy = y + 22; yy < y + h; yy += 42) for (let xx = x + ((w % 42) / 2 || 21); xx < x + w; xx += 42) { g.beginPath(); g.arc(xx, yy, 2.6, 0, Math.PI * 2); g.fill(); }
    } else if (k === 'glow') {
        const R = Math.max(w, h);
        const lg = g.createRadialGradient(x + w * 0.18, y + h * 0.08, 10, x + w * 0.18, y + h * 0.08, R * 0.75);
        lg.addColorStop(0, `rgba(255,255,255,${dark ? 0.13 : 0.5})`); lg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = lg; g.fillRect(x, y, w, h);
        const vg = g.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.35, x + w / 2, y + h / 2, R * 0.78);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${dark ? 0.38 : 0.12})`);
        g.fillStyle = vg; g.fillRect(x, y, w, h);
    }
    g.restore();
}

/** A barcode of seeded bars (receipts, tickets). */
function barcode(g, x, y, w, h, color, seed) {
    const r = seeded(seed);
    g.save(); g.fillStyle = color;
    let cx = x;
    while (cx < x + w) { const bw = 2 + Math.floor(r() * 4) * 2; if (r() > 0.32 && cx + bw <= x + w) g.fillRect(cx, y, bw, h); cx += bw + 2 + Math.floor(r() * 3) * 2; }
    g.restore();
}
const WEEK = '일월화수목금토';
function cardDate(I) { const d = new Date(I.date || Date.now()); return isNaN(d) ? new Date() : d; }

// ---- v1.19 designs

function cardMagazine(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H);
    const M = 92, ui = I.ui, maxW = W - M * 2;
    g.textBaseline = 'alphabetic';
    // masthead: a heavy rule, a thin rule, the name of the "magazine"
    g.fillStyle = t.fg; g.fillRect(M, M, maxW, 9); g.fillRect(M, M + 17, maxW, 2);
    g.font = `800 26px ${ui}`;
    if ('letterSpacing' in g) g.letterSpacing = '6px';
    g.fillText('BOOK · FOX', M, M + 66);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    const right = [I.title, I.show.chapter && I.chapter].filter(Boolean).join('  ·  ');
    if (right) { g.fillStyle = t.sub; g.font = `500 24px ${ui}`; const s = fitText(g, right, maxW - 270); g.fillText(s, W - M - g.measureText(s).width, M + 64); }
    const kickY = M + 168;
    g.fillStyle = t.mark; g.fillRect(M, kickY - 22, 18, 18);
    g.font = `800 28px ${ui}`; g.fillText(I.show.page && I.page ? `명대사  No.${I.page}` : '명대사', M + 32, kickY - 3);
    const av = I.show.avatar && A.thumb;
    if (av) {
        const d = 112, cx = W - M - d / 2, cy = kickY - 6;
        g.save(); g.beginPath(); g.arc(cx, cy, d / 2, 0, Math.PI * 2); g.clip(); coverImage(g, A.thumb, cx - d / 2, cy - d / 2, d, d); g.restore();
        g.strokeStyle = t.mark; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, d / 2 + 6, 0, Math.PI * 2); g.stroke();
    } else quoteMark(g, W - M - 132, kickY - 70, 104, t.line);
    const footH = 150;
    const top = kickY + 84, bottom = H - M - footH;
    const tx = M + 46, tw = maxW - 46;
    const font = (fs, small) => `${small ? 400 : 700} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW: tw, avail: bottom - top, max: 74, min: 26, lh: 1.52, subScale: 0.6, gap: 50 });
    const y0 = top + Math.max(0, bottom - top - m.total) * 0.38;
    g.fillStyle = t.mark; g.fillRect(M, y0 + 8, 9, Math.max(40, (m.inter ? m.total : m.laid[0]?.h || m.total) - 16));
    drawLaid(g, m, { x: tx, y: y0, w: tw, color: t.fg, subColor: t.sub, font, divider: (dy) => { g.fillStyle = t.line; g.fillRect(tx, dy - 1, tw * 0.3, 2); } });
    const fy = H - M;
    g.fillStyle = t.fg; g.fillRect(M, fy - 98, maxW, 2);
    let rx = W - M;
    if (I.show.fox) { foxStamp(g, rx - 28, fy - 40, 28, t.mark); rx -= 76; }
    if (I.show.page && I.page) { g.fillStyle = t.sub; g.font = `500 24px ${ui}`; const p = `p. ${I.page}`; const pw = g.measureText(p).width; g.fillText(p, rx - pw, fy - 30); rx -= pw + 30; }
    if (I.show.who && I.who) { g.fillStyle = t.fg; g.font = `800 34px ${ui}`; g.fillText(fitText(g, `— ${I.who}`, rx - M - 10), M, fy - 28); }
}

function cardCover(g, W, H, I, t, A) {
    const bandT = Math.round(Math.max(250, Math.min(340, H * 0.24))), bandB = Math.round(Math.max(170, Math.min(230, H * 0.16)));
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    g.fillStyle = t.paper; g.fillRect(0, bandT, W, H - bandT - bandB);
    bgTex(g, 0, bandT, W, H - bandT - bandB, false);
    g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, bandT, W, 3); g.fillRect(0, H - bandB - 3, W, 3);
    const ui = I.ui;
    g.textBaseline = 'alphabetic';
    // top band: the series line and the "book" title
    g.fillStyle = t.band; g.globalAlpha = 0.78; g.font = `600 22px ${ui}`;
    if ('letterSpacing' in g) g.letterSpacing = '8px';
    const pub = '책 먹는 여우 문고';
    g.fillText(pub, (W - g.measureText(pub).width) / 2 + 4, bandT * 0.3);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.globalAlpha = 1;
    const head = I.title || '오늘의 문장';
    g.font = `800 58px ${I.read}`;
    const hs = fitText(g, head, W - 200);
    g.fillText(hs, (W - g.measureText(hs).width) / 2, bandT * 0.64);
    if (I.show.chapter && I.chapter) { g.globalAlpha = 0.82; g.font = `500 26px ${ui}`; const c = fitText(g, I.chapter, W - 240); g.fillText(c, (W - g.measureText(c).width) / 2, bandT * 0.64 + 52); g.globalAlpha = 1; }
    // middle: the line
    const M = 130, maxW = W - M * 2;
    const whoH = I.show.who && I.who ? 70 : 0;
    const top = bandT + 96, bottom = H - bandB - 90;
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top - whoH, max: 60, min: 24, lh: 1.74, subScale: 0.7, gap: 50 });
    let y = top + Math.max(0, bottom - top - whoH - m.total) * 0.45;
    g.fillStyle = t.mark; g.fillRect((W - 60) / 2, y - 40, 60, 4);
    y = drawLaid(g, m, { x: M, y, w: maxW, align: 'center', color: t.fg, subColor: t.sub, font, divider: (dy) => { g.fillStyle = t.sub; g.font = `26px ${I.read}`; const s = '·  ·  ·'; g.fillText(s, (W - g.measureText(s).width) / 2, dy + 10); } });
    if (whoH) { g.fillStyle = t.sub; g.font = `600 30px ${ui}`; const s = fitText(g, `— ${I.who}`, maxW); g.fillText(s, (W - g.measureText(s).width) / 2, y + 58); }
    // bottom band: the fox in an oval, like a publisher's mark
    const by = H - bandB / 2;
    if (I.show.fox) { g.fillStyle = t.band; g.beginPath(); g.ellipse(W / 2, by, 86, 58, 0, 0, Math.PI * 2); g.fill(); foxStamp(g, W / 2, by, 40); }
    g.fillStyle = t.band; g.font = `600 24px ${ui}`;
    if (I.show.page && I.page) g.fillText(`p. ${I.page}`, 90, by + 9);
    if (I.show.avatar && A.thumb) { const d = 84; g.save(); g.beginPath(); g.arc(W - 90 - d / 2, by, d / 2, 0, Math.PI * 2); g.clip(); coverImage(g, A.thumb, W - 90 - d, by - d / 2, d, d); g.restore(); g.strokeStyle = t.band; g.lineWidth = 4; g.beginPath(); g.arc(W - 90 - d / 2, by, d / 2 + 2, 0, Math.PI * 2); g.stroke(); }
}

function cardDiary(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H, t.dark || lumHex(t.bg) < 0.3);
    const P = { x: 72, y: 96, w: W - 144, h: H - 160 };
    g.save();
    g.shadowColor = 'rgba(0,0,0,.2)'; g.shadowBlur = 30; g.shadowOffsetY = 12;
    g.fillStyle = t.paper; roundPath(g, P.x, P.y, P.w, P.h, 20); g.fill();
    g.restore();
    // squared paper
    g.save(); roundPath(g, P.x, P.y, P.w, P.h, 20); g.clip();
    g.strokeStyle = t.grid; g.lineWidth = 2; g.beginPath();
    for (let x = P.x + 44; x < P.x + P.w; x += 44) { g.moveTo(x, P.y); g.lineTo(x, P.y + P.h); }
    for (let y = P.y + 44; y < P.y + P.h; y += 44) { g.moveTo(P.x, y); g.lineTo(P.x + P.w, y); }
    g.stroke();
    g.restore();
    // spiral rings along the top
    for (let x = P.x + 62; x < P.x + P.w - 40; x += 74) {
        g.fillStyle = t.bg; g.beginPath(); g.arc(x, P.y + 30, 10, 0, Math.PI * 2); g.fill();
        g.strokeStyle = t.ring; g.lineWidth = 7; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, P.y + 30); g.bezierCurveTo(x, P.y - 22, x + 22, P.y - 22, x + 20, P.y + 4); g.stroke();
    }
    const ui = I.ui, IN = 70, x0 = P.x + IN, maxW = P.w - IN * 2;
    g.textBaseline = 'alphabetic';
    const d = cardDate(I);
    g.fillStyle = t.fg; g.font = `700 32px ${I.read}`;
    g.fillText(`${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. ${WEEK[d.getDay()]}요일`, x0, P.y + 128);
    // weather: a little sun peeking behind a cloud
    const wx = P.x + P.w - IN - 60, wy = P.y + 112;
    g.fillStyle = LOOK.hl; g.beginPath(); g.arc(wx + 10, wy - 8, 20, 0, Math.PI * 2); g.fill();
    g.fillStyle = t.dark ? '#cfd3da' : '#ffffff'; g.strokeStyle = t.sub; g.lineWidth = 2.5;
    g.beginPath(); g.arc(wx - 8, wy + 10, 16, Math.PI * 0.5, Math.PI * 1.5); g.arc(wx + 12, wy - 2, 20, Math.PI, Math.PI * 1.9); g.arc(wx + 34, wy + 10, 16, Math.PI * 1.5, Math.PI * 0.5); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = t.sub; g.globalAlpha = 0.6; g.lineWidth = 2; g.setLineDash([10, 8]);
    g.beginPath(); g.moveTo(x0, P.y + 158); g.lineTo(x0 + maxW, P.y + 158); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    let top = P.y + 220;
    const head = [I.title, I.show.chapter && I.chapter].filter(Boolean).join('  ·  ');
    if (head) { g.fillStyle = t.sub; g.font = `600 25px ${ui}`; g.fillText(fitText(g, head, maxW), x0, P.y + 204); top += 30; }
    drawStrip(g, P.x + P.w - 70, P.y + 70, 200, 56, 0.55, MASK_TAPES[t.tape] || MASK_TAPES[0], I.seed + 13);
    const whoH = I.show.who && I.who ? 70 : 0;
    const bottom = P.y + P.h - 110 - whoH;
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top, max: 54, min: 22, lh: 1.75, subScale: 0.74, gap: 44 });
    let y = drawLaid(g, m, { x: x0, y: top + Math.max(0, bottom - top - m.total) * 0.3, w: maxW, color: t.fg, subColor: t.sub, font });
    if (whoH) { g.fillStyle = t.fg; g.font = `600 30px ${I.read}`; const s = fitText(g, `— ${I.who}`, maxW); g.fillText(s, x0 + maxW - g.measureText(s).width, Math.min(P.y + P.h - 90, y + 56)); }
    g.fillStyle = t.sub; g.font = `22px ${ui}`;
    if (I.show.page && I.page) g.fillText(`p. ${I.page}`, x0, P.y + P.h - 44);
    if (I.show.avatar && A.thumb) { const s = 76, ax = x0 + (I.show.page && I.page ? 110 : 0), ay = P.y + P.h - 44 - s + 14; g.save(); g.translate(ax + s / 2, ay + s / 2); g.rotate(-0.06); g.fillStyle = '#fff'; g.fillRect(-s / 2 - 6, -s / 2 - 6, s + 12, s + 12); roundPath(g, -s / 2, -s / 2, s, s, 4); g.clip(); coverImage(g, A.thumb, -s / 2, -s / 2, s, s); g.restore(); }
    if (I.show.fox) foxStamp(g, P.x + P.w - IN + 8, P.y + P.h - 56, 26);
}

/** The ticket outline: rounded corners and a half-circle bite on both sides at the tear line. */
function ticketPath(g, x, y, w, h, r, ny, nr) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
    g.lineTo(x + w, ny - nr); g.arc(x + w, ny, nr, -Math.PI / 2, Math.PI / 2, true);
    g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
    g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
    g.lineTo(x, ny + nr); g.arc(x, ny, nr, Math.PI / 2, -Math.PI / 2, true);
    g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r);
    g.closePath();
}

function cardTicket(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    const gl = g.createRadialGradient(W * 0.3, H * 0.15, 20, W * 0.3, H * 0.15, Math.max(W, H));
    gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(1, 'rgba(0,0,0,.18)');
    g.fillStyle = gl; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    const P = { x: 100, y: 110, w: W - 200, h: H - 220 };
    const stubH = Math.round(Math.max(230, Math.min(290, H * 0.2))), ny = P.y + P.h - stubH;
    g.save();
    g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 36; g.shadowOffsetY = 16;
    g.fillStyle = t.paper; ticketPath(g, P.x, P.y, P.w, P.h, 26, ny, 34); g.fill();
    g.restore();
    g.save(); ticketPath(g, P.x, P.y, P.w, P.h, 26, ny, 34); g.clip(); bgTex(g, P.x, P.y, P.w, P.h, false); g.restore();
    g.strokeStyle = t.sub; g.globalAlpha = 0.55; g.lineWidth = 3; g.setLineDash([14, 12]);
    g.beginPath(); g.moveTo(P.x + 52, ny); g.lineTo(P.x + P.w - 52, ny); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    const ui = I.ui, IN = 68, x0 = P.x + IN, maxW = P.w - IN * 2;
    g.textBaseline = 'alphabetic';
    g.fillStyle = t.mark; g.font = `800 24px ${ui}`;
    if ('letterSpacing' in g) g.letterSpacing = '7px';
    g.fillText('ADMIT ONE', x0, P.y + 78);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    const no = `No. ${String(Math.floor(seeded(I.seed)() * 900000) + 100000)}`;
    g.fillStyle = t.sub; g.font = `500 22px ${ui}`; g.fillText(no, x0 + maxW - g.measureText(no).width, P.y + 78);
    g.fillStyle = t.fg; g.font = `800 46px ${I.read}`;
    g.fillText(fitText(g, I.title || '오늘의 상영작', maxW - (I.show.avatar && A.thumb ? 120 : 0)), x0, P.y + 150);
    if (I.show.avatar && A.thumb) { const d = 76, ax = x0 + maxW - d, ay = P.y + 98; g.save(); roundPath(g, ax, ay, d, d, 14); g.clip(); coverImage(g, A.thumb, ax, ay, d, d); g.restore(); }
    g.fillStyle = t.mark; g.fillRect(x0, P.y + 186, maxW, 4); g.fillRect(x0, P.y + 196, maxW, 1.5);
    const whoH = I.show.who && I.who ? 66 : 0;
    const top = P.y + 250, bottom = ny - 60;
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top - whoH, max: 56, min: 22, lh: 1.66, subScale: 0.72, gap: 44 });
    const y = drawLaid(g, m, { x: x0, y: top + Math.max(0, bottom - top - whoH - m.total) * 0.42, w: maxW, color: t.fg, subColor: t.sub, font });
    if (whoH) { g.fillStyle = t.sub; g.font = `600 30px ${ui}`; const s = fitText(g, `— ${I.who}`, maxW); g.fillText(s, x0 + maxW - g.measureText(s).width, y + 52); }
    // the stub: three little fields and a barcode
    const d = cardDate(I);
    const cols = [['CHAPTER', I.show.chapter && I.chapter ? I.chapter : '—'], ['PAGE', I.show.page && I.page ? `p. ${I.page}` : '—'], ['DATE', `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`]];
    const cw = maxW / 3;
    cols.forEach(([k, v], i) => {
        const cx = x0 + cw * i;
        g.fillStyle = t.sub; g.font = `700 19px ${ui}`;
        if ('letterSpacing' in g) g.letterSpacing = '4px';
        g.fillText(k, cx, ny + 60);
        if ('letterSpacing' in g) g.letterSpacing = '0px';
        g.fillStyle = t.fg; g.font = `700 30px ${ui}`; g.fillText(fitText(g, v, cw - 20), cx, ny + 102);
    });
    const bh = Math.min(64, stubH - 150);
    barcode(g, x0, ny + stubH - bh - 40, maxW - (I.show.fox ? 90 : 0), bh, t.fg, I.seed + 21);
    if (I.show.fox) foxStamp(g, x0 + maxW - 34, ny + stubH - 40 - bh / 2, 32, t.mark);
}

function cardReceipt(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H, !!t.darkBg);
    const PW = 780, px = (W - PW) / 2, py = 80, ph = H - 160;
    const tooth = 26, depth = 13;
    const path = () => {
        g.beginPath(); g.moveTo(px, py + depth);
        for (let x = px; x < px + PW; x += tooth) { g.lineTo(x + tooth / 2, py); g.lineTo(Math.min(px + PW, x + tooth), py + depth); }
        g.lineTo(px + PW, py + ph - depth);
        for (let x = px + PW; x > px; x -= tooth) { g.lineTo(x - tooth / 2, py + ph); g.lineTo(Math.max(px, x - tooth), py + ph - depth); }
        g.closePath();
    };
    g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 26; g.shadowOffsetY = 10; g.fillStyle = t.paper; path(); g.fill(); g.restore();
    g.save(); path(); g.clip(); bgTex(g, px, py, PW, ph, false);
    // thermal paper fades a little toward the edges
    const fd = g.createLinearGradient(px, 0, px + PW, 0);
    fd.addColorStop(0, 'rgba(0,0,0,.035)'); fd.addColorStop(0.1, 'rgba(0,0,0,0)'); fd.addColorStop(0.9, 'rgba(0,0,0,0)'); fd.addColorStop(1, 'rgba(0,0,0,.035)');
    g.fillStyle = fd; g.fillRect(px, py, PW, ph);
    g.restore();
    const ui = I.ui, mono = `ui-monospace, "SF Mono", Menlo, Consolas, ${ui}`;
    const x0 = px + 62, w = PW - 124;
    g.textBaseline = 'alphabetic';
    const center = (s, y) => g.fillText(s, x0 + (w - g.measureText(s).width) / 2, y);
    const dash = (y) => { g.save(); g.strokeStyle = t.sub; g.lineWidth = 2.5; g.setLineDash([10, 9]); g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke(); g.restore(); };
    const row = (k, v, y, bold) => { g.fillStyle = bold ? t.fg : t.sub; g.font = `${bold ? 800 : 500} ${bold ? 32 : 26}px ${ui}`; g.fillText(k, x0, y); g.fillStyle = t.fg; g.font = `${bold ? 800 : 600} ${bold ? 32 : 26}px ${ui}`; const s = fitText(g, v, w - g.measureText(k).width - 60); g.fillText(s, x0 + w - g.measureText(s).width, y); };
    const d = cardDate(I);
    let rows = [['책', I.title], ['챕터', I.show.chapter && I.chapter], ['쪽', I.show.page && I.page ? `p. ${I.page}` : ''], ['화자', I.show.who && I.who]].filter(r => r[1]);
    const headH = 186, sumH = 150;
    let barH = 170;
    const fixedOf = () => 70 + headH + (rows.length ? rows.length * 46 + 44 : 0) + 70 + sumH + 60;
    if (ph - fixedOf() - barH < 220) barH = 0;          // short cards drop the barcode first
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const fit = () => fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW: w, avail: ph - fixedOf() - barH - 40, max: 46, min: 22, lh: 1.62, subScale: 0.76, gap: 34 });
    let m = fit();
    // a long line needs the room more than the receipt's little extras do
    if (m.laid[0]?.fs < 30 || FIT.cut) { barH = 0; rows = rows.filter(r => r[0] === '화자'); m = fit(); }
    let y = py + 96;
    g.fillStyle = t.fg; g.font = `800 40px ${ui}`; center('책 먹는 여우 서점', y);
    g.fillStyle = t.sub; g.font = `600 20px ${mono}`;
    if ('letterSpacing' in g) g.letterSpacing = '5px';
    center('BOOK-EATING FOX', y + 40);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.font = `500 22px ${mono}`;
    center(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${I.time || ''}  #${String(I.seed % 100000).padStart(5, '0')}`, y + 80);
    y += 120; dash(y);
    if (rows.length) { y += 22; rows.forEach(([k, v]) => { y += 46; row(k, String(v), y); }); y += 22; dash(y); }
    y += 56;
    g.fillStyle = t.fg; g.font = `800 26px ${ui}`; g.fillText('명대사 × 1', x0, y);
    y = drawLaid(g, m, { x: x0, y: y + 24, w, color: t.fg, subColor: t.sub, font, divider: (dy) => { g.fillStyle = t.sub; g.fillRect(x0, dy - 1, 40, 2); } });
    y += 36; dash(y);
    y += 64; row('합계', '마음 한 조각', y, true);
    y += 44; row('받은 여운', '∞', y);
    if (barH) {
        y += 42; dash(y);
        barcode(g, x0 + 40, y + 34, w - 80, 76, t.fg, I.seed + 7);
        g.fillStyle = t.sub; g.font = `500 20px ${mono}`;
        if ('letterSpacing' in g) g.letterSpacing = '6px';
        center(String(I.seed).padStart(10, '0').slice(-10), y + 140);
        if ('letterSpacing' in g) g.letterSpacing = '0px';
    }
    g.fillStyle = t.sub; g.font = `600 24px ${ui}`;
    const bye = '또 읽으러 오세요';
    const by = py + ph - 52;
    if (I.show.fox) { const bw = g.measureText(bye).width; g.fillText(bye, x0 + (w - bw - 56) / 2 + 56, by); foxStamp(g, x0 + (w - bw - 56) / 2 + 22, by - 9, 22); }
    else center(bye, by);
}

function cardGlass(g, W, H, I, t, A) {
    const cs = t.g;
    g.fillStyle = cs[0]; g.fillRect(0, 0, W, H);
    const spots = [[0.12, 0.08, 0.9], [0.95, 0.3, 0.8], [0.15, 0.78, 0.85], [0.85, 0.95, 0.9]];
    spots.forEach(([px, py, rr], k) => {
        const R = Math.max(W, H) * rr * (H > W * 1.6 ? 0.6 : 1);
        const rg = g.createRadialGradient(px * W, py * H, 0, px * W, py * H, R);
        rg.addColorStop(0, rgba(cs[k % cs.length], 1)); rg.addColorStop(1, rgba(cs[k % cs.length], 0));
        g.fillStyle = rg; g.fillRect(0, 0, W, H);
    });
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H, !!t.dark);
    const ui = I.ui, PX = 86, PW = W - PX * 2, IN = 70, maxW = PW - IN * 2;
    const av = I.show.avatar && A.thumb;
    const head = [I.title, I.show.chapter && I.chapter].filter(Boolean).join('  ·  ');
    const headH = head || av ? 110 : 30, footH = (I.show.who && I.who) || I.show.fox || (I.show.page && I.page) ? 120 : 40;
    const font = (fs, small) => `${small ? 400 : 600} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: H - 220 - headH - footH - 90, max: 58, min: 22, lh: 1.62, subScale: 0.7, gap: 44 });
    const PH = Math.max(Math.min(H - 220, 640), headH + m.total + footH + 90);
    const PY = (H - PH) / 2;
    g.save();
    g.shadowColor = t.dark ? 'rgba(0,0,0,.35)' : 'rgba(60,20,40,.16)'; g.shadowBlur = 50; g.shadowOffsetY = 20;
    g.fillStyle = t.panel; roundPath(g, PX, PY, PW, PH, 44); g.fill();
    g.restore();
    const sh = g.createLinearGradient(0, PY, 0, PY + PH);
    sh.addColorStop(0, 'rgba(255,255,255,.28)'); sh.addColorStop(0.35, 'rgba(255,255,255,0)');
    g.fillStyle = sh; roundPath(g, PX, PY, PW, PH, 44); g.fill();
    g.strokeStyle = t.edge; g.lineWidth = 2.5; roundPath(g, PX + 1, PY + 1, PW - 2, PH - 2, 43); g.stroke();
    g.textBaseline = 'alphabetic';
    let hx = PX + IN;
    if (av) { const d = 64; g.save(); g.beginPath(); g.arc(hx + d / 2, PY + 70, d / 2, 0, Math.PI * 2); g.clip(); coverImage(g, A.thumb, hx, PY + 70 - d / 2, d, d); g.restore(); g.strokeStyle = t.edge; g.lineWidth = 3; g.beginPath(); g.arc(hx + d / 2, PY + 70, d / 2 + 1, 0, Math.PI * 2); g.stroke(); hx += d + 20; }
    if (head) { g.fillStyle = t.sub; g.font = `600 25px ${ui}`; g.fillText(fitText(g, head, PX + PW - IN - hx), hx, PY + 79); }
    const top = PY + headH + 40, bottom = PY + PH - footH - 40;
    drawLaid(g, m, { x: PX + IN, y: top + Math.max(0, bottom - top - m.total) / 2, w: maxW, align: 'center', color: t.fg, subColor: t.sub, font, divider: (dy) => { g.fillStyle = t.edge; g.fillRect(PX + (PW - 50) / 2, dy - 1, 50, 3); } });
    const fy = PY + PH - 62;
    if (I.show.who && I.who) {
        g.font = `700 27px ${ui}`;
        const s = fitText(g, I.who, maxW - 200), sw = g.measureText(s).width + 48;
        g.fillStyle = t.dark ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.55)'; roundPath(g, PX + (PW - sw) / 2, fy - 38, sw, 54, 27); g.fill();
        g.fillStyle = t.fg; g.fillText(s, PX + (PW - sw) / 2 + 24, fy - 2);
    }
    if (I.show.page && I.page) { g.fillStyle = t.sub; g.font = `500 22px ${ui}`; g.fillText(`p. ${I.page}`, PX + IN, fy - 4); }
    if (I.show.fox) foxStamp(g, PX + PW - IN + 4, fy - 12, 24);
}

function cardLock(g, W, H, I, t, A) {
    const img = I.show.avatar ? (A.full || A.thumb) : null;
    if (img || LOOK.photo) {
        if (!photoBg(g, W, H)) coverImage(g, img, 0, 0, W, H);
        const ov = g.createLinearGradient(0, 0, 0, H);
        ov.addColorStop(0, 'rgba(0,0,0,.28)'); ov.addColorStop(0.5, 'rgba(0,0,0,.12)'); ov.addColorStop(1, 'rgba(0,0,0,.45)');
        g.fillStyle = ov; g.fillRect(0, 0, W, H);
    } else {
        const lg = g.createLinearGradient(0, 0, W * 0.4, H);
        t.g.forEach((c, k) => lg.addColorStop(k / (t.g.length - 1), c));
        g.fillStyle = lg; g.fillRect(0, 0, W, H);
        bgTex(g, 0, 0, W, H, true);
    }
    const ui = I.ui;
    g.textBaseline = 'alphabetic';
    const d = cardDate(I);
    const tm = String(I.time || '').match(/(\d{1,2}):(\d{2})/);
    const clock = tm ? `${tm[1]}:${tm[2]}` : `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
    const big = H < 1200 ? 150 : 188;
    const cy = H < 1200 ? 150 : 210;
    g.save(); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 20;
    g.fillStyle = t.fg; g.font = `600 30px ${ui}`;
    const ds = `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK[d.getDay()]}요일`;
    g.fillText(ds, (W - g.measureText(ds).width) / 2, cy);
    g.font = `300 ${big}px ${ui}`;
    if ('letterSpacing' in g) g.letterSpacing = '-4px';
    g.fillText(clock, (W - g.measureText(clock).width) / 2, cy + big * 0.98);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.restore();
    // the notification
    const NX = 54, NW = W - NX * 2, IN = 40, maxW = NW - IN * 2;
    const ny = cy + big + 70;
    const title = (I.show.who && I.who) || I.title || '';
    const headH = 78, titleH = title ? 50 : 0;
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const bottomLimit = H - 200;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottomLimit - ny - headH - titleH - 70, max: 42, min: 22, lh: 1.5, subScale: 0.84, gap: 26 });
    const NH = headH + titleH + m.total + 60;
    g.save();
    g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 40; g.shadowOffsetY = 12;
    g.fillStyle = t.card; roundPath(g, NX, ny, NW, NH, 40); g.fill();
    g.restore();
    // app icon + name + "now"
    const ix = NX + IN, iy = ny + 30;
    g.fillStyle = '#fff1e4'; roundPath(g, ix, iy, 46, 46, 12); g.fill();
    if (foxImage?.complete && foxImage.naturalWidth) g.drawImage(foxImage, ix + 3, iy + 3, 40, 40);
    g.fillStyle = t.sub; g.font = `600 24px ${ui}`;
    const app = [APP_NAME, I.show.chapter && I.chapter].filter(Boolean).join(' · ');
    g.fillText(fitText(g, app.toUpperCase(), maxW - 150), ix + 62, iy + 32);
    const now = '지금';
    g.font = `500 22px ${ui}`; g.fillText(now, NX + NW - IN - g.measureText(now).width, iy + 32);
    let y = ny + headH + 30;
    if (title) { g.fillStyle = t.ink; g.font = `700 32px ${ui}`; g.fillText(fitText(g, title, maxW), NX + IN, y + 4); y += titleH - 22; }
    LOOK.dark = !!t.darkCard;
    drawLaid(g, m, { x: NX + IN, y, w: maxW, color: t.ink, subColor: t.sub, font });
    // the bottom of a lock screen: two round buttons and the home bar
    const by = H - 110;
    for (const bx of [130, W - 130]) { g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.arc(bx, by, 48, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#ffffff';
    roundPath(g, 130 - 9, by - 22, 18, 44, 5); g.fill();
    roundPath(g, W - 130 - 24, by - 16, 48, 34, 8); g.fill();
    g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(W - 130, by + 1, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; roundPath(g, W / 2 - 80, H - 30, 160, 10, 5); g.fill();
    if (I.show.page && I.page) { g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `500 22px ${ui}`; const p = `p. ${I.page}`; g.fillText(p, (W - g.measureText(p).width) / 2, by + 8); }
}

// ---- v1.21 designs: 원고지 · 타자기 · 신문 · 밤하늘 · SNS 게시물

function cardManuscript(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H, !!t.darkBg);
    const PX = 64, PY = 70, PW = W - PX * 2, PH = H - PY * 2;
    g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 30; g.shadowOffsetY = 10;
    g.fillStyle = t.paper; g.fillRect(PX, PY, PW, PH); g.restore();
    bgTex(g, PX, PY, PW, PH, false);
    const ui = I.ui;
    g.textBaseline = 'alphabetic';
    const head = [I.title, I.show.chapter && I.chapter].filter(Boolean).join('  ·  ');
    if (head) { g.fillStyle = t.sub; g.font = `600 24px ${ui}`; g.fillText(fitText(g, head, PW - 260), PX + 50, PY + 62); }
    const foot = (I.show.who && I.who) || (I.show.page && I.page) || I.show.fox;
    const gx = PX + 50, gw = PW - 100;
    const top = PY + (head ? 96 : 60), bottom = PY + PH - (foot ? 96 : 50);
    // the translation sits under the grid in plain small letters
    const tr = stripMarks(I.trans).trim();
    const trFont = (fs) => `400 ${fs}px ${I.read}`;
    let trLines = [], trFs = 26, trH = 0;
    if (tr) {
        for (trFs = 28; trFs >= 18; trFs -= 2) {
            g.font = trFont(trFs);
            trLines = wrapLines(g, tr, gw);
            trH = trLines.reduce((a, l) => a + (l === '' ? trFs * 0.8 : trFs * 1.55), 0) + 40;
            if (trH <= (bottom - top) * 0.42) break;
        }
        if (trH > (bottom - top) * 0.42) { trH = Math.floor((bottom - top) * 0.42); }
    }
    const room = bottom - top - trH;
    // one letter per square; a space takes a square; every paragraph starts one square in
    const chars = (txt) => [...txt.replace(/\r/g, '').replace(/[ \t]+/g, ' ')];
    const text = stripMarks(I.text).trim();
    const paras = text.split(/\n/).map(p => p.trim());
    const layout = (cols) => {
        const rows = [];
        for (const p of paras) {
            if (!p) { if (rows.length && rows[rows.length - 1].length) rows.push([]); continue; }
            let row = [' '];
            for (const ch of chars(p)) {
                if (row.length >= cols) { rows.push(row); row = []; if (ch === ' ') continue; }
                // closing marks never start a row: they hang in the last square
                if (!row.length && /[.,!?。、」』"'”’)]/.test(ch) && rows.length) { rows[rows.length - 1].push(ch); continue; }
                row.push(ch);
            }
            rows.push(row);
        }
        while (rows.length && !rows[rows.length - 1].length) rows.pop();
        return rows;
    };
    let maxC = Math.round(86 * LOOK.scale), minC = 34;
    let cell = maxC, rows = layout(Math.floor(gw / cell));
    const rowH = (c) => c * 1.3 * LOOK.lh;
    const fits = (c) => { const r = layout(Math.floor(gw / c)); return { r, ok: r.length * rowH(c) <= room }; };
    if (!fits(maxC).ok) {
        let lo = minC, hi = maxC;
        if (fits(minC).ok) { while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (fits(mid).ok) lo = mid; else hi = mid; } cell = lo; }
        else cell = minC;
        rows = layout(Math.floor(gw / cell));
    } else rows = fits(maxC).r;
    const cols = Math.floor(gw / cell), RH = rowH(cell);
    const maxRows = Math.max(1, Math.floor(room / RH));
    FIT.fs = Math.round(cell * 0.62); FIT.max = Math.round(maxC * 0.62); FIT.cut = rows.length > maxRows;
    if (FIT.cut) { rows = rows.slice(0, maxRows); const last = rows[rows.length - 1]; if (last.length) last[last.length - 1] = '…'; }
    // the grid: every row of squares, as far down as the paper goes
    const gridW = cols * cell, x0 = gx + (gw - gridW) / 2;
    const allRows = Math.max(rows.length, Math.floor((bottom - top - trH) / RH));
    g.strokeStyle = t.grid; g.lineWidth = 1.3;
    // the heavier outer frame of real manuscript paper
    g.save(); g.lineWidth = 3; g.strokeRect(x0 - 10, top + (RH - cell) / 2 - 10, gridW + 20, (allRows - 1) * RH + cell + 20); g.restore();
    for (let r = 0; r < allRows; r++) {
        const y = top + r * RH + (RH - cell) / 2;
        g.strokeRect(x0, y, gridW, cell);
        for (let k = 1; k < cols; k++) { g.beginPath(); g.moveTo(x0 + k * cell, y); g.lineTo(x0 + k * cell, y + cell); g.stroke(); }
    }
    const fs = Math.round(cell * 0.62);
    g.font = `500 ${fs}px ${I.read}`;
    g.fillStyle = t.fg;
    const plain = CanvasRenderingContext2D.prototype.fillText;
    const words = g.__stbsWords || [];
    const ga = g.globalAlpha;
    if (LOOK.ghost) g.globalAlpha = ga * 0.42;
    rows.forEach((row, r) => {
        const y = top + r * RH + (RH - cell) / 2;
        row.forEach((ch, k) => {
            if (ch === ' ') return;
            const w = g.measureText(ch).width;
            const hang = k >= cols;           // a hanging mark goes in the corner of the last square
            const cx = hang ? x0 + cols * cell - cell * 0.18 : x0 + k * cell + (cell - w) / 2;
            const cy = /[.,。、]/.test(ch) ? y + cell * 0.42 : y + cell / 2 + fs * 0.36;
            plain.call(g, ch, /[.,。、]/.test(ch) ? x0 + Math.min(k, cols - 1) * cell + cell * 0.12 : cx, cy);
        });
        // names under tape, square by square
        if (words.length) {
            const str = row.join('');
            for (const [a, b, word] of maskRanges(str, words)) {
                const ax = x0 + Math.min(a, cols - 1) * cell, bx = x0 + Math.min(b, cols) * cell;
                drawTape(g, ax + cell * 0.08, y + cell * 0.12, bx - ax - cell * 0.16, cell * 0.76, Math.round(ax * 7 + y * 13), g.__stbsTapeOf?.(word) || g.__stbsTape || MASK_TAPES[0]);
            }
        }
    });
    g.globalAlpha = ga;
    if (tr) {
        let y = top + allRows * RH + 30;
        const tm = { laid: [{ lines: trLines, fs: trFs, lh: trFs * 1.55, h: trH, small: true }], gap: 0, para: 0.5 };
        let h = 0; const keep = [];
        for (const l of trLines) { const x = l === '' ? trFs * 0.8 : trFs * 1.55; if (y + h + x > bottom) break; keep.push(l); h += x; }
        tm.laid[0].lines = keep;
        drawLaid(g, tm, { x: gx, y, w: gw, color: t.fg, subColor: t.sub, font: (f) => trFont(f) });
    }
    if (foot) {
        const fy = PY + PH - 42;
        if (I.show.who && I.who) { g.fillStyle = t.fg; g.font = `600 28px ${ui}`; g.fillText(fitText(g, I.who, PW * 0.5), PX + 50, fy); }
        let rx = PX + PW - 50;
        if (I.show.fox) { foxStamp(g, rx - 24, fy - 10, 24, t.grid); rx -= 70; }
        if (I.show.page && I.page) { g.fillStyle = t.sub; g.font = `24px ${ui}`; const p = `${I.page}쪽`; g.fillText(p, rx - g.measureText(p).width, fy); }
    }
    // the little label printed on manuscript paper
    g.fillStyle = t.grid; g.font = `500 20px ${ui}`;
    const lab = '200자 원고지';
    g.fillText(lab, PX + PW - 50 - g.measureText(lab).width, PY + 40);
}

function cardTypewriter(g, W, H, I, t, A) {
    // a walnut desk, a sheet of typed paper held by a clip
    const desk = g.createLinearGradient(0, 0, W, H);
    desk.addColorStop(0, t.bg); desk.addColorStop(1, shadeHex(t.bg, -0.25));
    g.fillStyle = desk; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H, !!t.darkBg);
    const r = seeded(I.seed + 3);
    const PX = 96, PY = 92, PW = W - PX * 2, PH = H - PY * 2;
    g.save(); g.translate(W / 2, H / 2); g.rotate(-0.008 + (r() - 0.5) * 0.006); g.translate(-W / 2, -H / 2);
    g.save(); g.shadowColor = 'rgba(0,0,0,.32)'; g.shadowBlur = 40; g.shadowOffsetY = 18;
    g.fillStyle = t.paper; g.fillRect(PX, PY, PW, PH); g.restore();
    // paper: a soft warm edge and faint fibres
    const edge = g.createRadialGradient(W / 2, H / 2, Math.min(PW, PH) * 0.35, W / 2, H / 2, Math.max(PW, PH) * 0.75);
    edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(120,90,40,.10)');
    g.fillStyle = edge; g.fillRect(PX, PY, PW, PH);
    bgTex(g, PX, PY, PW, PH, false);
    g.fillStyle = 'rgba(120,90,40,.05)';
    for (let k = 0; k < 260; k++) g.fillRect(PX + r() * PW, PY + r() * PH, 1 + r() * 14, 1);
    // a paper clip over the top edge
    const cx0 = PX + 80, cy0 = PY - 26;
    g.save(); g.lineWidth = 5; g.strokeStyle = t.clip; g.lineCap = 'round';
    roundPath(g, cx0, cy0, 34, 104, 17); g.stroke();
    roundPath(g, cx0 + 8, cy0 + 12, 18, 70, 9); g.stroke();
    g.restore();
    const mono = `"Courier Prime", "Courier New", Courier, "Nanum Gothic Coding", "D2Coding", monospace`;
    const ui = I.ui;
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${mono}, ${I.read}`;
    const IN = 92, maxW = PW - IN * 2;
    g.textBaseline = 'alphabetic';
    const d = new Date(I.date || Date.now());
    const stamp = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    g.fillStyle = t.sub; g.font = `400 24px ${mono}, ${ui}`;
    g.fillText(stamp, PX + PW - IN - g.measureText(stamp).width, PY + 104);
    const head = [I.title, I.show.chapter && I.chapter].filter(Boolean).join('  /  ');
    if (head) { g.fillStyle = t.mark; g.font = `700 25px ${mono}, ${ui}`; g.fillText(fitText(g, head, maxW * 0.62), PX + IN, PY + 104); }
    // a typed rule of dashes
    g.fillStyle = t.line; g.font = `400 24px ${mono}`;
    let dash = ''; while (g.measureText(dash + '- ').width < maxW) dash += '- ';
    g.fillText(dash, PX + IN, PY + 140);
    const whoH = I.show.who && I.who ? 96 : 0;
    const top = PY + 190, bottom = PY + PH - 120 - whoH;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top, max: 48, min: 20, lh: 1.75, subScale: 0.72, gap: 54 });
    // keys never strike quite the same: each line a touch lighter or darker, a hair off the line
    const y = drawLaid(g, m, { x: PX + IN, y: top, w: maxW, color: t.fg, subColor: t.sub, font,
        onLine: () => { g.globalAlpha = 0.84 + r() * 0.16; },
        divider: (dy) => { g.globalAlpha = 1; g.fillStyle = t.sub; g.font = `400 24px ${mono}`; g.fillText('* * *', PX + IN, dy + 8); } });
    g.globalAlpha = 1;
    if (whoH) { g.fillStyle = t.mark; g.font = `700 28px ${mono}, ${ui}`; const s = fitText(g, `— ${I.who}`, maxW); g.fillText(s, PX + PW - IN - g.measureText(s).width, Math.min(PY + PH - 124, y + 70)); }
    const fy = PY + PH - 60;
    if (I.show.page && I.page) { g.fillStyle = t.sub; g.font = `400 22px ${mono}, ${ui}`; const p = `- ${I.page} -`; g.fillText(p, PX + (PW - g.measureText(p).width) / 2, fy); }
    if (I.show.fox) foxStamp(g, PX + PW - IN - 20, fy - 8, 22, t.mark);
    g.restore();
}

/** Lyrics view of a music player: the quote is the song, the speaker the singer. */
function cardMusic(g, W, H, I, t, A) {
    const cs = t.g;
    const bg = g.createLinearGradient(0, 0, W * 0.4, H);
    cs.forEach((c, k) => bg.addColorStop(k / (cs.length - 1), c));
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // the album art, blurred into the background (drawn tiny, then stretched: a blur that works everywhere)
    const art = I.show.avatar && A.thumb;
    if (photoBg(g, W, H)) { /* own photo instead of the blurred art */ }
    else if (art) {
        const tiny = document.createElement('canvas'); tiny.width = 10; tiny.height = 14;
        const tg = tiny.getContext('2d'); coverImage(tg, A.thumb, 0, 0, 10, 14);
        g.save(); g.globalAlpha = 0.55; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(tiny, -60, -60, W + 120, H + 120); g.restore();
    }
    const veil = g.createLinearGradient(0, 0, 0, H);
    veil.addColorStop(0, 'rgba(0,0,0,.18)'); veil.addColorStop(0.55, 'rgba(0,0,0,.28)'); veil.addColorStop(1, 'rgba(0,0,0,.5)');
    g.fillStyle = veil; g.fillRect(0, 0, W, H);
    bgTex(g, 0, 0, W, H, true);
    const r = seeded(I.seed + 21);
    const M = 92, ui = I.ui, maxW = W - M * 2;
    g.textBaseline = 'alphabetic';
    // now playing: small cover, song and singer
    const S = 132, ay = 96;
    g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
    g.fillStyle = cs[1] || cs[0]; roundPath(g, M, ay, S, S, 18); g.fill(); g.restore();
    g.save(); roundPath(g, M, ay, S, S, 18); g.clip();
    if (art) coverImage(g, A.thumb, M, ay, S, S);
    else { const gg = g.createLinearGradient(M, ay, M + S, ay + S); gg.addColorStop(0, cs[0]); gg.addColorStop(1, cs[cs.length - 1]); g.fillStyle = gg; g.fillRect(M, ay, S, S); if (I.show.fox) foxStamp(g, M + S / 2, ay + S / 2, 40); }
    g.restore();
    const song = (I.show.who && I.who) || I.title || '오늘의 한 문장';
    const singer = [I.title && song !== I.title ? I.title : '', I.show.chapter && I.chapter].filter(Boolean).join(' · ') || '책 먹는 여우';
    const tx = M + S + 32, tw = W - M - tx - 60;
    g.fillStyle = '#ffffff'; g.font = `700 38px ${ui}`; g.fillText(fitText(g, song, tw), tx, ay + 58);
    g.fillStyle = 'rgba(255,255,255,.68)'; g.font = `500 27px ${ui}`; g.fillText(fitText(g, singer, tw), tx, ay + 100);
    g.fillStyle = 'rgba(255,255,255,.85)'; heartPath(g, W - M - 18, ay + 48, 15);
    // lyrics
    const footH = 230;
    const top = ay + S + 90, bottom = H - footH - 40;
    const font = (fs, small) => `${small ? 500 : 700} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top, max: 62, min: 24, lh: 1.5, subScale: 0.7, gap: 44 });
    let y = top + Math.max(0, (bottom - top - m.total) * 0.35);
    drawLaid(g, m, { x: M, y, w: maxW, color: '#ffffff', subColor: 'rgba(255,255,255,.62)', font });
    // progress and buttons
    const py = H - footH + 40, pct = 0.28 + r() * 0.4;
    g.fillStyle = 'rgba(255,255,255,.25)'; roundPath(g, M, py, maxW, 7, 4); g.fill();
    g.fillStyle = '#ffffff'; roundPath(g, M, py, maxW * pct, 7, 4); g.fill();
    g.beginPath(); g.arc(M + maxW * pct, py + 3.5, 11, 0, Math.PI * 2); g.fill();
    const total = 150 + Math.floor(r() * 120), now = Math.floor(total * pct);
    const mmss = (v) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
    g.fillStyle = 'rgba(255,255,255,.62)'; g.font = `500 22px ${ui}`;
    g.fillText(mmss(now), M, py + 44);
    const rest = `-${mmss(total - now)}`; g.fillText(rest, W - M - g.measureText(rest).width, py + 44);
    const by = py + 120, cx = W / 2;
    g.fillStyle = '#ffffff';
    // ⏮ ⏸ ⏭
    const tri = (x, y, s, dir) => { g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + dir * s * 1.2, y); g.lineTo(x, y + s); g.closePath(); g.fill(); };
    tri(cx - 170, by, 18, -1); tri(cx - 150, by, 18, -1); g.fillRect(cx - 196, by - 18, 5, 36);
    tri(cx + 170, by, 18, 1); tri(cx + 150, by, 18, 1); g.fillRect(cx + 191, by - 18, 5, 36);
    g.beginPath(); g.arc(cx, by, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = cs[1] || '#333'; roundPath(g, cx - 15, by - 18, 10, 36, 3); g.fill(); roundPath(g, cx + 5, by - 18, 10, 36, 3); g.fill();
    if (I.show.page && I.page) { g.fillStyle = 'rgba(255,255,255,.5)'; g.font = `500 20px ${ui}`; g.fillText(`p. ${I.page}`, M, H - 44); }
    if (I.show.fox && art) foxStamp(g, W - M + 10, H - 54, 20);
}

function cardNight(g, W, H, I, t, A) {
    const cs = t.g;
    const sky = g.createLinearGradient(0, 0, 0, H);
    cs.forEach((c, k) => sky.addColorStop(k / (cs.length - 1), c));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    const r = seeded(I.seed + 9);
    // a faint band of the milky way, then stars of many sizes
    g.save(); g.translate(W / 2, H * 0.4); g.rotate(-0.5);
    for (let k = 0; k < 14; k++) {
        const x = (r() - 0.5) * W * 1.6, y = (r() - 0.5) * 120, R = 120 + r() * 220;
        const rg = g.createRadialGradient(x, y, 0, x, y, R);
        rg.addColorStop(0, 'rgba(255,255,255,.06)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rg; g.fillRect(x - R, y - R, R * 2, R * 2);
    }
    g.restore();
    const starN = Math.round(W * H / 9000);
    for (let k = 0; k < starN; k++) {
        const x = r() * W, y = r() * H * 0.86, s = Math.pow(r(), 3);
        g.fillStyle = `rgba(255,255,255,${0.25 + s * 0.7})`;
        g.beginPath(); g.arc(x, y, 0.7 + s * 2.2, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.9)';
    for (let k = 0; k < 5; k++) sparkle(g, r() * W, r() * H * 0.6, 7 + r() * 7);
    // the crescent: cut on its own small canvas, so the sky shows through the dark part
    const mx = W - 200, my = 210, mr = 58;
    const glow = g.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 3.4);
    glow.addColorStop(0, rgba(t.moon, 0.28)); glow.addColorStop(1, rgba(t.moon, 0));
    g.fillStyle = glow; g.fillRect(mx - mr * 3.4, my - mr * 3.4, mr * 6.8, mr * 6.8);
    const mc = document.createElement('canvas'); mc.width = mc.height = Math.ceil(mr * 2 + 4);
    const mg = mc.getContext('2d');
    mg.fillStyle = t.moon; mg.beginPath(); mg.arc(mr + 2, mr + 2, mr, 0, Math.PI * 2); mg.fill();
    mg.globalCompositeOperation = 'destination-out';
    mg.beginPath(); mg.arc(mr + 2 + mr * 0.46, mr + 2 - mr * 0.2, mr * 0.88, 0, Math.PI * 2); mg.fill();
    g.drawImage(mc, mx - mr - 2, my - mr - 2);
    // layered hills, the far one lighter
    const hill = (base, amp, col, ph) => {
        g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 12) g.lineTo(x, base + Math.sin(x / 210 + ph) * amp + Math.sin(x / 77 + ph * 2) * amp * 0.25);
        g.lineTo(W, H); g.closePath(); g.fill();
    };
    hill(H - 150, 26, rgba(t.hill, 0.55), I.seed % 7);
    hill(H - 96, 18, t.hill, (I.seed % 5) + 2);
    bgTex(g, 0, 0, W, H, true);
    const ui = I.ui, M = 112, maxW = W - M * 2;
    g.textBaseline = 'alphabetic';
    if (I.title) { g.fillStyle = t.sub; g.font = `600 22px ${ui}`; if ('letterSpacing' in g) g.letterSpacing = '6px'; g.fillText(fitText(g, I.title, maxW - 280), M, 150); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
    if (I.show.chapter && I.chapter) { g.fillStyle = t.sub; g.font = `22px ${ui}`; g.fillText(fitText(g, I.chapter, maxW - 280), M, 188); }
    const whoH = I.show.who && I.who ? 90 : 0;
    const top = 330, bottom = H - 210 - whoH;
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top, max: 56, min: 22, lh: 1.72, subScale: 0.7, gap: 56 });
    let y = top + Math.max(0, (bottom - top - m.total) * 0.42);
    g.save(); g.shadowColor = 'rgba(0,0,20,.45)'; g.shadowBlur = 16;
    y = drawLaid(g, m, { x: M, y, w: maxW, align: 'center', color: t.fg, subColor: t.sub, font,
        divider: (dy) => { g.fillStyle = t.moon; sparkle(g, W / 2, dy, 10); g.fillRect(W / 2 - 70, dy - 0.75, 44, 1.5); g.fillRect(W / 2 + 26, dy - 0.75, 44, 1.5); } });
    g.restore();
    if (whoH) { g.fillStyle = t.moon; g.font = `600 28px ${ui}`; if ('letterSpacing' in g) g.letterSpacing = '2px'; const s = fitText(g, I.who, maxW); g.fillText(s, (W - g.measureText(s).width) / 2, y + 64); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
    if (I.show.page && I.page) { g.fillStyle = 'rgba(255,255,255,.6)'; g.font = `22px ${ui}`; g.fillText(`p. ${I.page}`, M, H - 46); }
    if (I.show.fox) foxStamp(g, W - M + 30, H - 56, 22);
}

/** A tidy social post: avatar and name, the words, the time, a row of quiet icons. */
function cardSns(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    // two soft colour blooms behind the card
    for (const [px, py, c] of [[0.1, 0.12, t.mark], [0.95, 0.9, t.bloom || t.mark]]) {
        const R = Math.max(W, H) * 0.55, rg = g.createRadialGradient(px * W, py * H, 0, px * W, py * H, R);
        rg.addColorStop(0, rgba(c, t.dark ? 0.22 : 0.16)); rg.addColorStop(1, rgba(c, 0));
        g.fillStyle = rg; g.fillRect(0, 0, W, H);
    }
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H, !!t.dark);
    const r = seeded(I.seed + 13);
    const ui = I.ui, PX = 64, PW = W - PX * 2, IN = 60, maxW = PW - IN * 2;
    const name = (I.show.who && I.who) || I.title || '책 먹는 여우';
    const handle = '@' + (String(name).replace(/\s+/g, '_').toLowerCase().replace(/[^\p{L}\p{N}_]/gu, '').slice(0, 15) || 'bookfox');
    const headH = 170, chap = I.show.chapter && I.chapter, tagH = chap ? 60 : 0, metaH = 70, actH = 110;
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: H - 140 - headH - tagH - metaH - actH - 30, max: 52, min: 22, lh: 1.6, subScale: 0.8, gap: 36 });
    const PH = Math.min(H - 120, headH + m.total + tagH + metaH + actH + 30);
    const PY = Math.round((H - PH) / 2);
    g.save(); g.shadowColor = t.dark ? 'rgba(0,0,0,.5)' : 'rgba(40,50,70,.14)'; g.shadowBlur = 50; g.shadowOffsetY = 18;
    g.fillStyle = t.card; roundPath(g, PX, PY, PW, PH, 40); g.fill(); g.restore();
    if (!t.dark) { g.strokeStyle = 'rgba(0,0,0,.05)'; g.lineWidth = 1.5; roundPath(g, PX, PY, PW, PH, 40); g.stroke(); }
    g.textBaseline = 'alphabetic';
    const d = 92, ax = PX + IN, ay = PY + 56;
    g.save(); g.beginPath(); g.arc(ax + d / 2, ay + d / 2, d / 2, 0, Math.PI * 2); g.clip();
    if (I.show.avatar && A.thumb) coverImage(g, A.thumb, ax, ay, d, d);
    else { const gg = g.createLinearGradient(ax, ay, ax + d, ay + d); gg.addColorStop(0, t.mark); gg.addColorStop(1, t.bloom || t.mark); g.fillStyle = gg; g.fillRect(ax, ay, d, d); if (foxImage?.complete && foxImage.naturalWidth) g.drawImage(foxImage, ax + 14, ay + 14, d - 28, d - 28); }
    g.restore();
    const nx = ax + d + 26;
    g.fillStyle = t.fg; g.font = `800 32px ${ui}`;
    const ns = fitText(g, name, PX + PW - IN - nx - 110);
    g.fillText(ns, nx, ay + 40);
    // verified badge: a scalloped seal with a check
    const bx = nx + g.measureText(ns).width + 22, by = ay + 29;
    g.fillStyle = t.mark; g.beginPath();
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, rr = k % 2 ? 12 : 14.5; g.lineTo(bx + Math.cos(a) * rr, by + Math.sin(a) * rr); }
    g.closePath(); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(bx - 5.5, by + 0.5); g.lineTo(bx - 1.5, by + 4.5); g.lineTo(bx + 6, by - 4); g.stroke();
    g.fillStyle = t.sub; g.font = `500 26px ${ui}`;
    const ago = `${1 + Math.floor(r() * 11)}시간`;
    g.fillText(fitText(g, `${handle} · ${ago}`, PX + PW - IN - nx - 40), nx, ay + 78);
    g.fillStyle = t.sub; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(PX + PW - IN - 4 - k * 12, ay + 30, 3.2, 0, Math.PI * 2); g.fill(); }
    let y = PY + headH;
    y = drawLaid(g, m, { x: PX + IN, y, w: maxW, color: t.fg, subColor: t.sub, font, divider: (dy) => { g.fillStyle = t.line; g.fillRect(PX + IN, dy - 1, 56, 2); } });
    if (chap) { g.fillStyle = t.mark; g.font = `600 26px ${ui}`; g.fillText(fitText(g, `#${String(I.chapter).replace(/\s+/g, '_')}`, maxW), PX + IN, y + 44); y += tagH; }
    const dt = new Date(I.date || Date.now());
    const meta = `${I.time ? `${I.time} · ` : ''}${dt.getFullYear()}년 ${dt.getMonth() + 1}월 ${dt.getDate()}일${I.show.page && I.page ? ` · ${I.page}쪽` : ''}`;
    g.fillStyle = t.sub; g.font = `500 24px ${ui}`; g.fillText(fitText(g, meta, maxW), PX + IN, y + 48);
    y += metaH;
    g.fillStyle = t.line; g.fillRect(PX + IN, y, maxW, 2);
    const fmt = (n) => (n >= 10000 ? `${(n / 10000).toFixed(1).replace(/\.0$/, '')}만` : n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}천` : String(n));
    const counts = [12 + Math.floor(r() * 300), 200 + Math.floor(r() * 4000), 1500 + Math.floor(r() * 40000), 80 + Math.floor(r() * 3000)];
    const iy = y + 62, cw = maxW / 4;
    const ink = t.sub, like = '#f0466e';
    g.lineWidth = 2.8; g.lineCap = 'round'; g.lineJoin = 'round';
    counts.forEach((v, i) => {
        const sx = PX + IN + i * cw, cy = iy - 10;
        g.strokeStyle = i === 2 ? like : ink; g.fillStyle = i === 2 ? like : ink;
        if (i === 0) { roundPath(g, sx, cy - 13, 30, 23, 10); g.stroke(); g.beginPath(); g.moveTo(sx + 8, cy + 10); g.lineTo(sx + 4, cy + 17); g.lineTo(sx + 14, cy + 10); g.stroke(); }
        else if (i === 1) { g.beginPath(); g.moveTo(sx + 2, cy + 2); g.lineTo(sx + 2, cy - 8); g.lineTo(sx + 24, cy - 8); g.stroke(); g.beginPath(); g.moveTo(sx + 19, cy - 13); g.lineTo(sx + 24, cy - 8); g.lineTo(sx + 19, cy - 3); g.stroke();
            g.beginPath(); g.moveTo(sx + 30, cy - 2); g.lineTo(sx + 30, cy + 8); g.lineTo(sx + 8, cy + 8); g.stroke(); g.beginPath(); g.moveTo(sx + 13, cy + 3); g.lineTo(sx + 8, cy + 8); g.lineTo(sx + 13, cy + 13); g.stroke(); }
        else if (i === 2) heartPath(g, sx + 15, cy, 15);
        else { g.beginPath(); g.moveTo(sx + 5, cy - 14); g.lineTo(sx + 25, cy - 14); g.lineTo(sx + 25, cy + 15); g.lineTo(sx + 15, cy + 7); g.lineTo(sx + 5, cy + 15); g.closePath(); g.stroke(); }
        g.font = `600 24px ${ui}`; g.fillStyle = i === 2 ? like : ink;
        g.fillText(fmt(v), sx + 44, iy);
    });
    if (I.show.fox) foxStamp(g, W - 70, H - 64, 22);
}

// ---- v1.23 designs. Built on the findings in the v1.23 notes: generous margins (about a tenth of the
// width or more), one accent colour against quiet neutrals, a modular type scale (≈1.25 steps) so the
// quote clearly leads and the small print follows, text placed a little above the middle (optical
// centre), and every element hung on the same few grid lines.

/** Small spaced-out label (title, chapter …), left / centre / right. */
function capsLabel(g, s, x, y, { align = 'left', size = 22, color, font, spacing = 5, maxW = 900, weight = 600 }) {
    if (!s) return 0;
    g.save();
    g.fillStyle = color; g.font = `${weight} ${size}px ${font}`;
    if ('letterSpacing' in g) g.letterSpacing = `${spacing}px`;
    const str = fitText(g, String(s), maxW);
    const w = g.measureText(str).width;
    g.fillText(str, align === 'center' ? x - w / 2 : align === 'right' ? x - w : x, y);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.restore();
    return w;
}
/** A small four-point star / diamond ornament. */
function ornament(g, cx, cy, s, color) { g.save(); g.fillStyle = color; sparkle(g, cx, cy, s); g.restore(); }

/** 아치: a paper arch window on a coloured wall — calm, centred, lots of air. */
function cardArch(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H, !!t.darkBg);
    const ui = I.ui, AX = 116, AW = W - AX * 2, R = AW / 2;
    const foot = 150, AY = Math.max(96, Math.round(H * 0.075)), AH = H - AY - foot;
    const arch = () => { g.beginPath(); g.moveTo(AX, AY + AH); g.lineTo(AX, AY + R); g.arc(AX + R, AY + R, R, Math.PI, 0); g.lineTo(AX + AW, AY + AH); g.closePath(); };
    g.save(); g.shadowColor = 'rgba(0,0,0,.16)'; g.shadowBlur = 40; g.shadowOffsetY = 14; g.fillStyle = t.paper; arch(); g.fill(); g.restore();
    g.save(); arch(); g.clip(); bgTex(g, AX, AY, AW, AH, false); g.restore();
    // a hairline inside the arch, the way a window frame has a reveal
    const ins = 22;
    g.strokeStyle = rgba(t.mark, 0.45); g.lineWidth = 2;
    g.beginPath(); g.moveTo(AX + ins, AY + AH - ins); g.lineTo(AX + ins, AY + R); g.arc(AX + R, AY + R, R - ins, Math.PI, 0); g.lineTo(AX + AW - ins, AY + AH - ins); g.closePath(); g.stroke();
    g.textBaseline = 'alphabetic';
    const M = AX + 84, maxW = W - M * 2;
    ornament(g, W / 2, AY + Math.min(R * 0.55, 170), 18, t.mark);
    const top = AY + Math.min(R * 0.55, 170) + 70;
    const hasWho = I.show.who && I.who;
    const signH = hasWho ? 96 : 0;
    const bottom = AY + AH - 70;
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top - signH, max: 58, min: 22, lh: 1.75, subScale: 0.7, gap: 46 });
    let y = top + Math.max(0, bottom - top - signH - m.total) * 0.44;
    y = drawLaid(g, m, { x: M, y, w: maxW, align: 'center', color: t.fg, subColor: t.sub, font,
        divider: (dy) => ornament(g, W / 2, dy, 7, t.mark) });
    if (hasWho) { g.fillStyle = t.mark; g.fillRect(W / 2 - 18, y + 30, 36, 2); capsLabel(g, I.who, W / 2, y + 80, { align: 'center', size: 26, color: t.fg, font: ui, spacing: 3, maxW }); }
    // the wall below: title on the left, chapter / page on the right
    const fy = H - foot / 2 + 10;
    capsLabel(g, I.title, AX, fy, { size: 22, color: t.wallInk, font: ui, spacing: 5, maxW: AW / 2 - 20 });
    const right = [I.show.chapter && I.chapter, I.show.page && I.page ? `p. ${I.page}` : ''].filter(Boolean).join('  ·  ');
    capsLabel(g, right, AX + AW - (I.show.fox ? 56 : 0), fy, { align: 'right', size: 22, color: t.wallInk, font: ui, spacing: 2, maxW: AW / 2 - 70, weight: 500 });
    if (I.show.fox) foxStamp(g, AX + AW - 20, fy - 8, 22);
}

/** 시집: a poetry book page — a narrow measure, a wide left margin, a single ornament. */
function cardPoem(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H, !!t.dark);
    const ui = I.ui;
    // golden-section margins: inner 1/φ² of the width, the text measure about 62 % of the page
    const M = Math.round(W * 0.2), maxW = Math.round(W * 0.62);
    g.textBaseline = 'alphabetic';
    const headY = Math.max(120, Math.round(H * 0.1));
    capsLabel(g, I.title, M, headY, { size: 22, color: t.sub, font: ui, spacing: 6, maxW });
    if (I.show.chapter && I.chapter) { g.fillStyle = t.fg; g.font = `600 34px ${I.read}`; g.fillText(fitText(g, I.chapter, maxW), M, headY + 64); }
    const top = headY + (I.show.chapter && I.chapter ? 150 : 90), bottom = H - Math.max(150, Math.round(H * 0.12));
    const hasWho = I.show.who && I.who, whoH = hasWho ? 80 : 0;
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top - whoH, max: 50, min: 22, lh: 1.95, subScale: 0.78, gap: 54, para: 0.9 });
    let y = top + Math.max(0, bottom - top - whoH - m.total) * 0.4;
    // a thin accent rule alongside the stanza
    const y0 = y;
    y = drawLaid(g, m, { x: M, y, w: maxW, color: t.fg, subColor: t.sub, font,
        divider: (dy) => { ornament(g, M + 8, dy, 6, t.mark); } });
    g.fillStyle = t.mark; g.fillRect(M - 46, y0 + 14, 3, Math.max(40, Math.min(y - y0 - 28, 220)));
    if (hasWho) { g.fillStyle = t.sub; g.font = `italic 28px ${I.read}`; const s = `— ${I.who}`; g.fillText(fitText(g, s, maxW), M + maxW - Math.min(maxW, g.measureText(s).width), y + 54); }
    const fy = H - Math.max(84, Math.round(H * 0.06));
    if (I.show.page && I.page) { g.fillStyle = t.sub; g.font = `24px ${ui}`; const p = String(I.page); g.fillText(p, (W - g.measureText(p).width) / 2, fy); }
    if (I.show.fox) foxStamp(g, W - M * 0.6, fy - 8, 22);
}

/** 필름: one printed frame of a film strip — sprocket holes, frame numbers, a matte print inside. */
function cardFilm(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    // the film base: a faint vertical grain
    const r = seeded(I.seed + 5);
    g.fillStyle = 'rgba(255,255,255,.025)';
    for (let k = 0; k < 90; k++) g.fillRect(r() * W, 0, 1, H);
    const SP = 96, hole = { w: 34, h: 50 };
    g.fillStyle = t.hole;
    for (const sx of [30, W - 30 - hole.w]) for (let y = 30; y < H - 30; y += 86) { roundPath(g, sx, y, hole.w, hole.h, 7); g.fill(); }
    // edge print: frame numbers and little arrows in the strip colour
    g.save(); g.fillStyle = t.mark; g.font = `700 20px ${I.ui}`; g.textBaseline = 'middle';
    const fr = 10 + Math.floor(r() * 25);
    for (let y = 120, k = 0; y < H - 60; y += 300, k++) {
        g.save(); g.translate(W - 74, y); g.rotate(Math.PI / 2); g.fillText(`${fr + k}  ▸  ${fr + k}A`, 0, 0); g.restore();
    }
    g.restore();
    // the print
    const FX = SP, FW = W - SP * 2, FY = Math.max(110, Math.round(H * 0.08)), FH = H - FY * 2;
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 24; g.fillStyle = t.paper; roundPath(g, FX, FY, FW, FH, 10); g.fill(); g.restore();
    g.save(); roundPath(g, FX, FY, FW, FH, 10); g.clip(); bgTex(g, FX, FY, FW, FH, false);
    // a soft vignette, like an old print
    const vg = g.createRadialGradient(W / 2, FY + FH / 2, Math.min(FW, FH) * 0.35, W / 2, FY + FH / 2, Math.max(FW, FH) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(60,40,20,.14)');
    g.fillStyle = vg; g.fillRect(FX, FY, FW, FH);
    g.restore();
    g.textBaseline = 'alphabetic';
    const IN = 74, M = FX + IN, maxW = FW - IN * 2;
    capsLabel(g, I.title, M, FY + 82, { size: 22, color: t.sub, font: I.ui, spacing: 5, maxW: maxW * 0.62 });
    const d = cardDate(I);
    capsLabel(g, `${String(d.getFullYear()).slice(2)}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`, M + maxW, FY + 82, { align: 'right', size: 24, color: t.date, font: 'ui-monospace, Menlo, monospace', spacing: 2, maxW: 260, weight: 700 });
    const hasWho = I.show.who && I.who;
    const top = FY + 150, bottom = FY + FH - (hasWho ? 150 : 100);
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top, max: 56, min: 22, lh: 1.72, subScale: 0.72, gap: 48 });
    drawLaid(g, m, { x: M, y: top + Math.max(0, bottom - top - m.total) * 0.44, w: maxW, color: t.fg, subColor: t.sub, font,
        divider: (dy) => { g.fillStyle = t.date; g.fillRect(M, dy - 1, 40, 3); } });
    const fy = FY + FH - 62;
    if (hasWho) { g.fillStyle = t.fg; g.font = `600 30px ${I.ui}`; g.fillText(fitText(g, I.who, maxW * 0.6), M, fy); }
    const right = [I.show.chapter && I.chapter, I.show.page && I.page ? `p. ${I.page}` : ''].filter(Boolean).join(' · ');
    if (right) { g.fillStyle = t.sub; g.font = `24px ${I.ui}`; const s = fitText(g, right, maxW * (hasWho ? 0.38 : 0.9) - (I.show.fox ? 60 : 0)); g.fillText(s, M + maxW - (I.show.fox ? 60 : 0) - g.measureText(s).width, fy); }
    if (I.show.fox) foxStamp(g, M + maxW - 22, fy - 9, 22);
}

/** 도서 대출 카드: the card from a library book pocket — ruled rows, a date column, an ink stamp. */
function cardLibcard(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H, !!t.darkBg);
    const P = { x: 80, y: Math.max(80, Math.round(H * 0.06)) }; P.w = W - 160; P.h = H - P.y * 2;
    g.save(); g.translate(W / 2, H / 2); g.rotate(-0.008); g.translate(-W / 2, -H / 2);
    g.save(); g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 26; g.shadowOffsetY = 10; g.fillStyle = t.paper; g.fillRect(P.x, P.y, P.w, P.h); g.restore();
    bgTex(g, P.x, P.y, P.w, P.h, false);
    const ui = I.ui, IN = 56, X = P.x + IN, RW = P.w - IN * 2;
    g.textBaseline = 'alphabetic';
    // head: the card's own title in the accent ink, the book (title) and borrower (who)
    capsLabel(g, '도서 대출 카드', X, P.y + 78, { size: 24, color: t.mark, font: ui, spacing: 8, maxW: RW / 2, weight: 700 });
    capsLabel(g, `No. ${String(I.page || (I.seed % 900) + 100).padStart(4, '0')}`, X + RW, P.y + 78, { align: 'right', size: 22, color: t.sub, font: ui, spacing: 2, maxW: RW / 2, weight: 500 });
    g.fillStyle = t.mark; g.fillRect(X, P.y + 100, RW, 3); g.fillRect(X, P.y + 108, RW, 1.5);
    let hy = P.y + 160;
    const field = (label, val) => {
        g.fillStyle = t.sub; g.font = `600 22px ${ui}`; g.fillText(label, X, hy);
        const lw = g.measureText(label).width + 18;
        g.fillStyle = t.fg; g.font = `500 30px ${I.read}`; g.fillText(fitText(g, val || ' ', RW - lw), X + lw, hy);
        g.fillStyle = t.rule; g.fillRect(X + lw - 6, hy + 12, RW - lw + 6, 2);
        hy += 58;
    };
    field('서명', I.title || '이 책');
    if (I.show.who && I.who) field('대출자', I.who);
    if (I.show.chapter && I.chapter) field('장', I.chapter);
    // table: a narrow date column and the writing column, rows ruled to the text
    const TY = hy + 10, DW = 150, tx = X + DW + 26, maxW = RW - DW - 26 - 10;
    g.fillStyle = t.sub; g.font = `700 20px ${ui}`; g.fillText('날짜', X + 10, TY + 30); g.fillText('한 줄', tx, TY + 30);
    const top = TY + 64, bottom = P.y + P.h - 80;
    const font = (fs) => `${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top, max: 44, min: 22, lh: 1.9, subScale: 0.84, gap: 0, para: 1 });
    const L = m.laid[0].lh, fs0 = m.laid[0].fs;
    g.fillStyle = t.mark; g.fillRect(X, TY + 44, RW, 2.5);
    g.fillStyle = t.rule;
    for (let ry = top + L; ry < P.y + P.h - 40; ry += L) g.fillRect(X, ry - L * 0.04, RW, 1.6);
    g.fillRect(X + DW, TY, 2, P.y + P.h - 40 - TY);
    drawLaid(g, m, { x: tx, y: top, w: maxW, color: t.fg, subColor: t.sub, font });
    // the date, stamped into the first row in the accent ink, a little crooked
    const d = cardDate(I);
    g.save(); g.translate(X + DW / 2, top + L * 0.5); g.rotate(-0.06);
    g.fillStyle = rgba(t.stamp, 0.85); g.font = `700 ${Math.min(26, Math.round(fs0 * 0.7))}px ui-monospace, Menlo, monospace`; g.textBaseline = 'middle';
    const ds = `${String(d.getFullYear()).slice(2)}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    g.fillText(ds, -g.measureText(ds).width / 2, 0);
    g.restore();
    g.restore();
    // a round "반납" ink stamp over the corner
    g.save(); g.translate(W - 210, P.y + P.h - 170); g.rotate(-0.22);
    g.strokeStyle = rgba(t.stamp, 0.7); g.fillStyle = rgba(t.stamp, 0.7); g.lineWidth = 4;
    g.beginPath(); g.arc(0, 0, 74, 0, Math.PI * 2); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 62, 0, Math.PI * 2); g.stroke();
    g.font = `800 34px ${ui}`; g.textBaseline = 'middle'; const st = '명대사'; g.fillText(st, -g.measureText(st).width / 2, -6);
    g.font = `700 16px ${ui}`; const st2 = 'BOOK FOX'; g.fillText(st2, -g.measureText(st2).width / 2, 28);
    g.restore();
    if (I.show.fox) foxStamp(g, P.x + 40, P.y + P.h + Math.min(40, P.y / 2), 24);
}

/** 그리드: Swiss-style — a bold colour block, a big quote mark, everything on a strict grid. */
function cardSwiss(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H, !!t.dark);
    const ui = I.ui, M = 96, col = (W - M * 2) / 12;
    // the colour block: a tall bar on the first column and a disc that bleeds off the corner
    g.fillStyle = t.mark;
    g.fillRect(M, M, col * 1.2, Math.max(180, H * 0.2));
    g.beginPath(); g.arc(W - M * 0.2, M * 0.2, Math.min(W, H) * 0.22, 0, Math.PI * 2); g.fill();
    g.textBaseline = 'alphabetic';
    const X = M + col * 2, maxW = W - M - X;
    capsLabel(g, I.title, X, M + 30, { size: 22, color: t.fg, font: ui, spacing: 4, maxW: maxW * 0.6, weight: 700 });
    if (I.show.chapter && I.chapter) capsLabel(g, I.chapter, X, M + 66, { size: 22, color: t.sub, font: ui, spacing: 1, maxW: maxW * 0.6, weight: 500 });
    quoteMark(g, X - 6, M + 130, 110, t.mark);
    const top = M + 290, bottom = H - M - 140;
    const font = (fs, small) => `${small ? 400 : 700} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW, avail: bottom - top, max: 64, min: 22, lh: 1.5, subScale: 0.62, gap: 52 });
    drawLaid(g, m, { x: X, y: top + Math.max(0, bottom - top - m.total) * 0.3, w: maxW, color: t.fg, subColor: t.sub, font,
        divider: (dy) => { g.fillStyle = t.mark; g.fillRect(X, dy - 2, col, 4); } });
    // foot: a full-width rule and three cells on the grid
    const fy = H - M - 40;
    g.fillStyle = t.fg; g.fillRect(M, fy - 50, W - M * 2, 3);
    if (I.show.who && I.who) { g.fillStyle = t.fg; g.font = `700 28px ${ui}`; g.fillText(fitText(g, I.who, col * 6), X, fy); }
    if (I.show.page && I.page) { g.fillStyle = t.sub; g.font = `600 24px ${ui}`; g.fillText(`P. ${I.page}`, M, fy); }
    if (I.show.fox) foxStamp(g, W - M - 24, fy - 9, 24);
}

/** 엽서: a postcard — the message on the left, the address side with stamp and postmark on the right. */
function cardPostcard(g, W, H, I, t, A) {
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    photoBg(g, W, H);
    bgTex(g, 0, 0, W, H, !!t.darkBg);
    const P = { x: 70, y: Math.max(70, Math.round(H * 0.05)) }; P.w = W - 140; P.h = H - P.y * 2;
    g.save(); g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 28; g.shadowOffsetY = 10; g.fillStyle = t.paper; g.fillRect(P.x, P.y, P.w, P.h); g.restore();
    bgTex(g, P.x, P.y, P.w, P.h, false);
    // airmail border
    const bw = 14;
    g.save(); g.beginPath(); g.rect(P.x, P.y, P.w, P.h); g.rect(P.x + bw, P.y + bw, P.w - bw * 2, P.h - bw * 2); g.clip('evenodd');
    for (let k = -P.h, i = 0; k < P.w + P.h; k += 56, i++) { g.fillStyle = i % 2 ? t.mark : t.mark2; g.beginPath(); g.moveTo(P.x + k, P.y); g.lineTo(P.x + k + 28, P.y); g.lineTo(P.x + k + 28 - P.h, P.y + P.h); g.lineTo(P.x + k - P.h, P.y + P.h); g.closePath(); g.fill(); }
    g.restore();
    const ui = I.ui, IN = 64, X = P.x + IN, RW = P.w - IN * 2;
    g.textBaseline = 'alphabetic';
    // address strip at the top: "POST CARD", stamp, the To / From lines
    capsLabel(g, 'POST CARD', X, P.y + 92, { size: 30, color: t.fg, font: ui, spacing: 10, maxW: RW * 0.5, weight: 700 });
    const sw = 120, sh = 146;
    postStamp(g, P.x + P.w - IN - sw, P.y + 52, sw, sh, t.mark, I.show.fox, I.seed);
    let ay = P.y + 160;
    g.font = `500 28px ${I.read}`;
    const addr = (lab, v) => { g.fillStyle = t.sub; g.font = `600 22px ${ui}`; g.fillText(lab, X, ay); g.fillStyle = t.fg; g.font = `500 28px ${I.read}`; g.fillText(fitText(g, v, RW - sw - 140), X + 80, ay); g.fillStyle = t.rule; g.fillRect(X + 70, ay + 12, RW - sw - 110, 2); ay += 54; };
    if (I.title) addr('To.', I.title);
    if (I.show.who && I.who) addr('From.', I.who);
    const top = Math.max(ay + 40, P.y + sh + 110), bottom = P.y + P.h - 110;
    g.fillStyle = t.rule; g.fillRect(X, top - 36, RW, 2);
    const font = (fs, small) => `${small ? 400 : 500} ${fs}px ${I.read}`;
    const m = fitQuote(g, { main: I.text, sub: I.trans, transFirst: I.transFirst, font, maxW: RW, avail: bottom - top, max: 52, min: 22, lh: 1.8, subScale: 0.76, gap: 44 });
    drawLaid(g, m, { x: X, y: top + Math.max(0, bottom - top - m.total) * 0.42, w: RW, color: t.fg, subColor: t.sub, font,
        divider: (dy) => { g.fillStyle = t.mark; g.fillRect(X, dy - 1, 40, 3); } });
    const fy = P.y + P.h - 52;
    const d = cardDate(I);
    const foot = [`${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`, I.show.chapter && I.chapter, I.show.page && I.page ? `p. ${I.page}` : ''].filter(Boolean).join('  ·  ');
    g.fillStyle = t.sub; g.font = `24px ${ui}`; g.fillText(fitText(g, foot, RW), X, fy);
}

const CARD_DRAW = { underline: cardUnderline, page: cardPage, minimal: cardMinimal, magazine: cardMagazine, cover: cardCover, letter: cardLetter, diary: cardDiary, polaroid: cardPolaroid, memo: cardMemo, ticket: cardTicket, receipt: cardReceipt, glass: cardGlass, lock: cardLock, subtitle: cardSubtitle, chat: cardChat, poster: cardPoster, manuscript: cardManuscript, typewriter: cardTypewriter, music: cardMusic, night: cardNight, sns: cardSns, arch: cardArch, poem: cardPoem, film: cardFilm, libcard: cardLibcard, swiss: cardSwiss, postcard: cardPostcard };

/** Draw a card. info: text, trans, transFirst, who, chapter, title, page, time, hl, show, commu, seed; assets: thumb/full images. */
/**
 * "길이 자동": the card is as tall as the text needs. Width stays 1080; the height grows until every
 * line fits at a comfortable size (or until AUTO_MAX — phones refuse bigger pictures).
 */
const AUTO_MIN = 1350, AUTO_MAX = 14400, AUTO_FS = 38;
function drawCard(canvas, info, layoutKey = 'underline', tintIdx = 0, ratio = '4:5', assets = {}, scale = 1) {
    if (ratio !== 'auto') return drawCardAt(canvas, info, layoutKey, tintIdx, CARD_RATIOS[ratio] || 1350, assets, scale);
    // try heights on a tiny copy (same layout, a few pixels to paint), then draw the real one once
    const probe = drawCard.probe || (drawCard.probe = document.createElement('canvas'));
    const ok = (h) => { drawCardAt(probe, info, layoutKey, tintIdx, h, assets, 0.04); return !FIT.cut && FIT.fs >= Math.min(AUTO_FS, FIT.max); };
    const final = (h) => { canvas._autoH = h; drawCardAt(canvas, info, layoutKey, tintIdx, h, assets, scale); };
    // v1.25.1 · while typing the height barely moves: start from this canvas's last height (2 tries instead of ~10)
    const h0 = canvas._autoH;
    if (h0 > AUTO_MIN && h0 < AUTO_MAX) {
        if (ok(h0)) { if (!ok(Math.max(AUTO_MIN, h0 - 60))) return final(h0); }
        else if (ok(h0 + 60)) return final(h0 + 60);
    }
    if (ok(AUTO_MIN)) return final(AUTO_MIN);
    let lo = AUTO_MIN, hi = AUTO_MAX;
    if (!ok(hi)) return final(hi);          // too long even for the tallest card: drawn (cut), FIT.cut tells the editor
    while (hi - lo > 60) { const mid = Math.round((lo + hi) / 2 / 10) * 10; if (ok(mid)) hi = mid; else lo = mid; }
    final(hi);
}

const CARD_GHOST = '여기에 마음에 남은 문장을 적어 주세요.\n\n글 탭에 쓰면 바로 카드에 들어가요.';
const st0 = (info) => ({ ...CARD_STYLE_DEFAULT, ...(info.style || {}) });
function drawCardAt(canvas, info, layoutKey, tintIdx, height, assets = {}, scale = 1) {
    if (!CARD_LAYOUTS[layoutKey]) layoutKey = 'underline';
    const L = CARD_LAYOUTS[layoutKey];
    let t = tintOf(layoutKey, tintIdx, info.custom);
    if (st0(info).tune !== 'off') t = readableTint(layoutKey, t);
    FIT.fs = 0; FIT.cut = false; FIT.max = 0;
    const ph = photoOf(info.photo), phImg = ph.url ? photoImgs.get(ph.url) : null;
    if (PHOTO_DARK_ONLY.has(layoutKey)) ph.tone = 'dark';
    if (phImg) t = photoTint(layoutKey, t, ph.tone);
    const st = { ...CARD_STYLE_DEFAULT, ...(info.style || {}) };
    // v1.26 a conversation: split by speaker before names are swapped, so nobody loses their side
    const turns = info.talk && layoutKey === 'chat' ? parseTalk(info.text, info.talk).map(b => ({ ...b, name: swapText(b.name), text: swapText(b.text) })) : [];
    info = swapInfo(info);   // v1.24 이름·단어 바꾸기 (the editor keeps the original words)
    resetLook();
    Object.assign(LOOK, {
        scale: Math.max(0.7, Math.min(1.4, (Number(st.size) || 100) / 100)),
        lh: (CARD_GAPS[st.gap] || CARD_GAPS.normal)[1],
        align: t.commu ? 'auto' : (CARD_ALIGNS[st.align] ? st.align : 'auto'),
        mark: t.commu ? 'none' : (st.mark === 'auto' || !CARD_MARKS[st.mark] ? (L.mark || 'none') : st.mark),
        tex: CARD_TEXES[st.tex] ? st.tex : 'none',
        balance: st.tune !== 'off',
        hl: t.custom ? t.hl : (info.hl || '#ffe066'),
        fg: t.fg || '#222',
        dark: !!t.dark,
        inter: info.transMode === 'inter',
        photo: phImg ? { ...ph, img: phImg } : null,
        accent: accentOf(t),
        rnd: seeded((Number(info.seed) || 7) + 11),
    });
    // a small preview draws the very same card, only scaled down (no full-size drawing to shrink afterwards)
    canvas.width = Math.round(1080 * scale);
    canvas.height = Math.round(height * scale);
    canvas.__stbsW = 1080; canvas.__stbsH = height;
    const g = canvas.getContext('2d');
    g.setTransform(scale, 0, 0, scale, 0, 0);
    scaleShadows(g, scale);
    armMasks(g);
    const show = { who: true, chapter: true, avatar: true, page: true, fox: true, title: true, ...(info.show || {}) };
    // v1.23.1 a blank card shows a faint sample line instead of an empty frame (stray bars, empty bubbles)
    if (!String(info.text || '').trim() && !String(info.trans || '').trim()) { info = { ...info, text: CARD_GHOST, trans: '' }; LOOK.ghost = true; }
    if (t.commu) return drawCommunity(canvas, { ...info, who: show.who ? info.who : '', chapter: show.chapter ? info.chapter : '' }, t);
    const f = pageFonts();
    const pick = cardFontFamily(st.font);
    const I = { ...info, ui: pick ? `${pick}, ${f.uiFont}, sans-serif` : `${f.uiFont}, sans-serif`, read: pick ? `${pick}, ${f.readFont}, sans-serif` : `${f.readFont}, sans-serif` };
    const seen = [I.text, I.trans, I.who, I.chapter, I.title].map(x => String(x || ''));
    I.ui = hanStack(I.ui, seen); I.read = hanStack(I.read, seen);
    I.show = show;
    I.turns = turns;
    if (!show.title) I.title = '';
    (CARD_DRAW[layoutKey] || cardUnderline)(g, 1080, height, I, t, assets);
    if (info.series) drawSeriesMark(g, 1080, height, layoutKey, t, info.series.k, info.series.n);
}

/** Shadows ignore the canvas scale: shrink them with it, so a small preview looks like the card. */
function scaleShadows(g, scale) {
    g.__stbsScale = scale;
    if (g.__stbsShadows) return;
    g.__stbsShadows = true;
    const P = CanvasRenderingContext2D.prototype;
    for (const k of ['shadowBlur', 'shadowOffsetX', 'shadowOffsetY']) {
        const d = Object.getOwnPropertyDescriptor(P, k);
        if (!d?.set) continue;
        Object.defineProperty(g, k, { configurable: true, get() { return d.get.call(this) / (this.__stbsScale || 1); }, set(v) { d.set.call(this, v * (this.__stbsScale || 1)); } });
    }
}

// ---- pictures for the cards: the speaker's avatar, as SillyTavern shows it
const cardImages = new Map();
function loadCardImage(url) {
    if (!url) return Promise.resolve(null);
    if (!cardImages.has(url)) cardImages.set(url, new Promise((res) => {
        const im = new Image();
        im.onload = () => res(im.naturalWidth ? im : null);
        im.onerror = () => res(null);
        im.src = url;
    }));
    return cardImages.get(url);
}
function avatarUrls(mesId) {
    let thumb = document.querySelector(`#chat .mes[mesid="${mesId}"] .avatar img`)?.getAttribute('src') || '';
    const m = msg(mesId), c = ctx();
    if (!thumb && !m?.is_user) { const ch = c.characters?.[c.characterId]; if (ch?.avatar) thumb = `/thumbnail?type=avatar&file=${encodeURIComponent(ch.avatar)}`; }
    if (!thumb) return { thumb: '', full: '' };
    let full = '';
    const q = thumb.match(/[?&]type=(avatar|persona)&file=([^&]+)/);
    if (q) full = q[1] === 'avatar' ? `/characters/${q[2]}` : `/User%20Avatars/${q[2]}`;
    return { thumb, full };
}
/** Which page of the "book" this message is on (same rule as the statistics: 1 page = N characters). */
function pageOf(mesId) {
    const chat = ctx().chat || [];
    const per = Math.max(100, Number(settings().charsPerPage) || 600);
    let n = 0;
    for (let k = 0; k <= mesId && k < chat.length; k++) if (!isRealSystem(chat[k])) n += String(chat[k].mes || '').length;
    return Math.max(1, Math.ceil(n / per));
}
function mesDate(mesId) {
    const d = new Date(msg(mesId)?.send_date ?? NaN);
    return isNaN(d) ? Date.now() : d.getTime();
}
function mesTime(mesId) {
    const d = new Date(msg(mesId)?.send_date ?? NaN);
    return isNaN(d) ? '' : d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
}

let foxImage = null;
function loadFoxImage() {
    if (foxImage) return Promise.resolve(foxImage);
    return new Promise((res) => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = () => res(img);
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(FOX_SVG.replace('<svg class="stbs-fox"', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"'));
        foxImage = img;
    });
}

function cardLayoutOf(s) {
    if (!CARD_LAYOUTS[s.cardLayout]) {
        const old = OLD_CARD_THEMES[s.cardTheme];
        s.cardLayout = old ? old[0] : 'underline';
        s.cardTints = { ...(s.cardTints || {}), [s.cardLayout]: old ? old[1] : 0 };
    }
    s.cardTints = { ...(s.cardTints || {}) };
    s.cardShow = { who: true, chapter: true, avatar: true, page: true, fox: s.cardFox !== false, title: true, ...(s.cardShow || {}) };
    if (!CARD_RATIOS[s.cardRatio] && s.cardRatio !== 'auto') s.cardRatio = '4:5';
    return s.cardLayout;
}

// ---- v1.19 · card editor pieces shared by the one-card and many-cards editors

const CX_TABS = {
    design: ['디자인', 'fa-palette'],
    text: ['글', 'fa-pen'],
    look: ['꾸미기', 'fa-wand-magic-sparkles'],
    show: ['넣을 것', 'fa-list-check'],
    notes: ['노트', 'fa-layer-group'],
    mask: ['이름', 'fa-user-pen'],
};
function cxTabsHtml(keys, cur) {
    if (!keys.includes(cur)) cur = keys[0];
    return `<div class="stbs-cx-tabs" role="tablist">${keys.map(k => `<button type="button" role="tab" class="stbs-cx-tab ${k === cur ? 'on' : ''}" data-cxtab="${k}" aria-selected="${k === cur}"><i class="fa-solid ${CX_TABS[k][1]}"></i><span>${CX_TABS[k][0]}</span></button>`).join('')}</div>`;
}
const cxPane = (key, cur, html) => `<div class="stbs-cx-pane ${key === cur ? 'on' : ''}" data-pane="${key}" role="tabpanel">${html}</div>`;
/** Size a text box to whole lines: as tall as its words (min 3 / 5 lines, max 8), never a half line at the bottom. */
function fitTextBox(el) {
    if (!el?.isConnected || !el.offsetParent) return;
    if (el.style.height && el.style.height !== el._fitH) { fadeTextBox(el); return; }   // pulled by hand: keep that size
    const cs = getComputedStyle(el);
    const lh = parseFloat(cs.lineHeight) || 22;
    const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const edge = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
    const min = el.classList.contains('stbs-trans') ? 3 : 5;
    el.style.height = '0px';
    const lines = Math.max(min, Math.min(8, Math.ceil((el.scrollHeight - pad - 1) / lh)));
    el.style.height = el._fitH = `${Math.round(lines * lh + pad + edge)}px`;
    fadeTextBox(el);
}
/** More words below than the box shows: fade the bottom edge instead of showing half a line. */
function fadeTextBox(el) { el.classList.toggle('stbs-more', el.scrollHeight - el.scrollTop - el.clientHeight > 4); }

function bindCxTabs(body) {
    const s = settings();
    const panes = body.querySelector('.stbs-cx-panes');
    const open = (k) => {
        if (!body.querySelector(`[data-pane="${k}"]`)) return;
        body.querySelectorAll('[data-cxtab]').forEach(b => { const on = b.dataset.cxtab === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
        body.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('on', p.dataset.pane === k));
        if (panes) panes.scrollTop = 0;
        s.cardTab = k; saveSettings();
        body.dispatchEvent(new CustomEvent('stbs-cxtab', { detail: k }));
    };
    body.querySelector('.stbs-cx-tabs')?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-cxtab]');
        if (b) { e.stopPropagation(); open(b.dataset.cxtab); b.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }
    });
    // v1.25.1 · a soft shadow under the tabs while the options are scrolled, so cut rows read as "scrolls"
    const side = panes?.closest('.stbs-cx-side');
    const shade = () => side?.classList.toggle('scrolled', panes.scrollTop > 2);
    panes?.addEventListener('scroll', shade, { passive: true });
    body.addEventListener('stbs-cxtab', shade);
    // text boxes in the editor show whole lines and grow with the words (up to 8 lines, then they scroll)
    const fitAll = () => body.querySelectorAll('.stbs-cx textarea.stbs-textarea').forEach(fitTextBox);
    body.addEventListener('input', (e) => { if (e.target.matches?.('textarea.stbs-textarea')) fitTextBox(e.target); });
    body.addEventListener('scroll', (e) => { if (e.target.matches?.('textarea.stbs-textarea')) fadeTextBox(e.target); }, true);
    body.addEventListener('stbs-cxtab', () => requestAnimationFrame(fitAll));
    body.addEventListener('toggle', (e) => { if (e.target.matches?.('details')) requestAnimationFrame(fitAll); }, true);
    requestAnimationFrame(fitAll);
    // a tab that does not exist in this editor (e.g. "글" in the many-cards one) → the first tab
    if (!body.querySelector('.stbs-cx-pane.on')) open(body.querySelector('[data-cxtab]')?.dataset.cxtab);
    return open;
}

/**
 * The little design previews: drawn straight at their own size, a few per frame (typing and taps
 * never wait for them), the picked design first, and only while the 디자인 tab is open.
 */
function thumbPainter(body, prepare) {
    let gen = 0, dirty = true, timer = 0;
    const visible = () => { const p = body.querySelector('[data-pane="design"]'); return !p || p.classList.contains('on'); };
    const run = () => {
        clearTimeout(timer);
        gen++;
        if (!body.isConnected) return;
        if (!visible()) { dirty = true; return; }
        dirty = false;
        const my = gen;
        const list = [...body.querySelectorAll('canvas[data-thumb]')];
        list.sort((a, b) => (b.closest('.active') ? 1 : 0) - (a.closest('.active') ? 1 : 0));
        const paint = prepare();
        let k = 0;
        const step = () => {
            if (my !== gen || !body.isConnected) return;
            const t0 = performance.now();
            while (k < list.length && (k === 0 || performance.now() - t0 < 14)) {
                try { paint(list[k]); } catch (err) { console.warn('[BookFox] preview', err); }
                k++;
            }
            if (k < list.length) timer = setTimeout(step, 16);
        };
        timer = setTimeout(step, 0);
    };
    const later = debounce(run, 500);
    body.addEventListener('stbs-cxtab', (e) => { if (e.detail === 'design' && dirty) run(); });
    return { now: run, soon: () => { dirty = true; later(); } };
}

/** v1.26 the designs with the starred ones first (in the order they were starred). */
function favsOf(s) { return (Array.isArray(s.cardFavs) ? s.cardFavs : []).filter(k => CARD_LAYOUTS[k]); }
function favFirst(s, layouts) {
    const favs = favsOf(s);
    return [...favs.map(k => layouts.find(l => l[0] === k)).filter(Boolean), ...layouts.filter(l => !favs.includes(l[0]))];
}
function bindFavs(body, s, layouts) {
    const grid = body.querySelector('.stbs-cx-lays');
    grid?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-fav]');
        if (!b) return;
        e.stopPropagation();
        const k = b.dataset.fav, favs = favsOf(s), on = !favs.includes(k);
        s.cardFavs = on ? [...favs, k] : favs.filter(x => x !== k);
        saveSettings();
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
        b.querySelector('i').className = `fa-${on ? 'solid' : 'regular'} fa-star`;
        // move the tiles, the drawn previews stay in them
        for (const [key] of favFirst(s, layouts)) grid.append(grid.querySelector(`[data-fav="${key}"]`).parentElement);
    });
}
/** Design tiles, colour chips (+ "내 색") and size: the first tab of both card editors. */
function designPaneHtml(s, layout, layouts, ratioId = '') {
    const c = cardCustomOf(s);
    return `<section class="stbs-cx-sec">
            <div class="stbs-cx-lays">${favFirst(s, layouts).map(([k, L]) => { const fav = favsOf(s).includes(k); return `<div class="stbs-cx-layw"><button type="button" class="stbs-cx-lay ${k === layout ? 'active' : ''}" data-layout="${k}" title="${L.name}"><canvas class="stbs-cx-thumb" data-thumb="${k}" width="216" height="270"></canvas><span>${L.name}</span></button><button type="button" class="stbs-cx-star ${fav ? 'on' : ''}" data-fav="${k}" aria-pressed="${fav}" aria-label="${L.name} 맨 앞에 두기" title="별표하면 맨 앞에 보여요"><i class="fa-${fav ? 'solid' : 'regular'} fa-star"></i></button></div>`; }).join('')}</div>
            <div class="stbs-hint">별표를 누르면 그 디자인이 맨 앞에 와요.</div>
        </section>
        <section class="stbs-cx-sec">
            <div class="stbs-cx-h">색</div>
            <div class="stbs-cx-tints" id="stbs-cx-tints"></div>
            <div class="stbs-custom" id="stbs-cx-custom" hidden>
                <label><input type="color" data-custom="bg" value="${c.bg}"><span>배경</span></label>
                <label><input type="color" data-custom="fg" value="${c.fg || (lumHex(c.bg) < 0.2 ? '#f4f1ea' : '#22201c')}"><span>글자</span></label>
                <label><input type="color" data-custom="accent" value="${c.accent}"><span>포인트</span></label>
                <button type="button" class="stbs-chip ${c.fg ? '' : 'on'}" data-custom-auto title="배경에 맞춰 글자색을 골라요">글자색 자동</button>
            </div>
        </section>
        <section class="stbs-cx-sec">
            <div class="stbs-cx-h">크기</div>
            <div class="stbs-seg stbs-seg-wrap stbs-seg-fill" ${ratioId ? `id="${ratioId}"` : ''}>${CARD_RATIO_KEYS.map(r => `<button type="button" data-ratio="${r}" class="${r === s.cardRatio ? 'active' : ''}">${RATIO_NAMES[r]}</button>`).join('')}</div>
        </section>
        <section class="stbs-cx-sec stbs-photo" data-photo>${photoPaneHtml(s)}</section>`;
}
function tintChipsHtml(layout, cur) {
    const chips = CARD_LAYOUTS[layout].tints.map((t, k) => {
        const sw = t.commu ? t.card : t.g ? `linear-gradient(135deg, ${t.g.join(', ')})` : t.paper && layout !== 'letter' && layout !== 'receipt' ? t.paper : t.bg || t.note || `rgb(${t.veil})`;
        const dot = t.commu ? t.accent : t.mark || t.stamp || t.me || t.tr || t.fg;
        return `<button type="button" class="stbs-cx-tint ${k === cur ? 'active' : ''}" data-tint="${k}" title="${t.name}"><span style="background:${sw}"><i style="background:${dot}"></i></span>${t.name}</button>`;
    });
    if (layout !== 'commu') chips.push(`<button type="button" class="stbs-cx-tint stbs-cx-own ${cur === -1 ? 'active' : ''}" data-tint="-1" title="배경·글자·포인트 색을 직접 골라요"><span></span>내 색</button>`);
    return chips.join('');
}
function bindCustomColors(body, s, layoutNow, redraw) {
    const c = cardCustomOf(s);
    const box = body.querySelector('#stbs-cx-custom');
    const fgIn = box?.querySelector('[data-custom="fg"]');
    const autoBtn = box?.querySelector('[data-custom-auto]');
    const autoFg = () => (lumHex(c.bg) < 0.2 ? '#f4f1ea' : '#22201c');
    box?.addEventListener('input', (e) => {
        const k = e.target.dataset?.custom;
        if (!k) return;
        e.stopPropagation();
        c[k] = e.target.value;
        if (k === 'bg' && !c.fg && fgIn) fgIn.value = autoFg();
        autoBtn?.classList.toggle('on', !c.fg);
        s.cardCustom = c; saveSettings(); redraw();
    });
    autoBtn?.addEventListener('click', (e) => { e.stopPropagation(); c.fg = ''; if (fgIn) fgIn.value = autoFg(); autoBtn.classList.add('on'); saveSettings(); redraw(); });
    return () => { if (box) box.hidden = !(s.cardTints[layoutNow()] === -1 && layoutNow() !== 'commu'); };
}

/** "꾸미기": font, size, line gap, alignment, highlight style and background pattern. */
function lookPaneHtml(s) {
    const st = cardStyleOf(s);
    const seg = (key, map, cur) => `<div class="stbs-seg stbs-seg-wrap stbs-seg-fill" data-look="${key}">${Object.entries(map).map(([k, v]) => `<button type="button" data-v="${k}" class="${k === cur ? 'active' : ''}">${Array.isArray(v) ? v[0] : v}</button>`).join('')}</div>`;
    const fonts = cardFontChoices();
    if (!fonts.some(([k]) => k === st.font)) st.font = 'theme';
    return `<section class="stbs-cx-sec">
            <div class="stbs-cx-h">글꼴 <span class="stbs-dim">이 기기·테마에 있는 글꼴만 보여요</span></div>
            <div class="stbs-font-list" data-look="font">${fonts.map(([k, n]) => `<button type="button" data-v="${esc(k)}" class="stbs-font ${k === st.font ? 'active' : ''}"><b style="font-family:${esc(cardFontFamily(k) || 'var(--stbs-read-font, inherit)')}">가나다 Aa</b><span>${esc(n)}</span></button>`).join('')}</div>
        </section>
        <section class="stbs-cx-sec">
            <div class="stbs-cx-h stbs-between"><span>글자 크기</span><b class="stbs-look-val" id="stbs-look-size">${st.size}%</b></div>
            <input type="range" class="stbs-range" min="70" max="140" step="5" value="${st.size}" data-look-range="size" aria-label="글자 크기">
            <div class="stbs-hint">글이 길면 카드에 맞게 알아서 줄어들어요.</div>
            <div class="stbs-cx-h">줄 간격</div>${seg('gap', CARD_GAPS, st.gap)}
            <div class="stbs-cx-h">정렬</div>${seg('align', CARD_ALIGNS, st.align)}
        </section>
        <section class="stbs-cx-sec">
            <div class="stbs-cx-h">강조 <span class="stbs-dim">줄마다 칠하기 · 색은 형광펜 색(내 색이면 포인트 색)</span></div>${seg('mark', CARD_MARKS, st.mark)}
            <div class="stbs-cx-h">배경 무늬</div>${seg('tex', CARD_TEXES, st.tex)}
        </section>
        <section class="stbs-cx-sec">
            <div class="stbs-cx-h">글 다듬기 <span class="stbs-dim">줄 길이 고르게 · 외톨이 단어 막기 · 따옴표 내어쓰기 · 글자 대비</span></div>${seg('tune', CARD_TUNES, st.tune)}
        </section>
        <div class="stbs-cx-reset"><button type="button" class="stbs-chip" data-look-reset><i class="fa-solid fa-rotate-left"></i> 꾸미기 처음으로</button></div>`;
}
function bindLookPane(body, s, redraw) {
    const st = s.cardStyle;
    const pane = body.querySelector('[data-pane="look"]');
    if (!pane) return;
    const sizeLbl = pane.querySelector('#stbs-look-size');
    const range = pane.querySelector('[data-look-range="size"]');
    const paint = () => {
        pane.querySelectorAll('[data-look]').forEach(g => g.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('active', b.dataset.v === String(st[g.dataset.look]))));
        if (range) range.value = st.size;
        if (sizeLbl) sizeLbl.textContent = `${st.size}%`;
    };
    pane.addEventListener('click', (e) => {
        const b = e.target.closest('[data-look] [data-v]');
        if (b) {
            const key = b.closest('[data-look]').dataset.look;
            st[key] = b.dataset.v;
            saveSettings(); paint();
            if (key === 'font') ensureCardFont(st.font, redraw);
            redraw();
            return;
        }
        if (e.target.closest('[data-look-reset]')) { Object.assign(st, CARD_STYLE_DEFAULT); saveSettings(); paint(); redraw(); }
    });
    range?.addEventListener('input', (e) => { e.stopPropagation(); st.size = Number(range.value) || 100; if (sizeLbl) sizeLbl.textContent = `${st.size}%`; saveSettings(); redraw(true); });
    ensureCardFont(st.font, redraw);
}

/** v1.22 "내 프리셋": a whole card look (design, colour, size, 꾸미기, what to show, tape, translation layout) under a name. */
const PRESET_MAX = 12;
function presetsOf(s) {
    if (!Array.isArray(s.cardPresets)) s.cardPresets = [];
    s.cardPresets = s.cardPresets.filter(p => p && typeof p === 'object' && CARD_LAYOUTS[p.layout]).slice(0, PRESET_MAX);
    return s.cardPresets;
}
function presetsHtml(s) {
    const list = presetsOf(s);
    return `<section class="stbs-cx-sec stbs-presets">
        <div class="stbs-cx-h stbs-between"><span>내 프리셋 <span class="stbs-dim">${list.length ? '누르면 그대로 적용' : '지금 꾸밈을 이름 붙여 저장해요'}</span></span>
            <button type="button" class="stbs-chip" data-preset-new><i class="fa-solid fa-plus"></i> 지금 꾸밈 저장</button></div>
        <div class="stbs-preset-new" hidden><input class="text_pole" maxlength="20" placeholder="프리셋 이름 (예: 새벽 감성)"><button type="button" class="stbs-btn stbs-primary" data-preset-save>저장</button></div>
        ${list.length ? `<div class="stbs-preset-list">${list.map(p => `<span class="stbs-preset" data-preset="${esc(p.id)}" role="button" tabindex="0"><i class="stbs-preset-sw" style="background:${esc(presetSwatch(p))}"></i><b>${esc(p.name)}</b><small>${esc(CARD_LAYOUTS[p.layout].name)}</small><i class="fa-solid fa-xmark stbs-preset-del" data-preset-del="${esc(p.id)}" title="지우기"></i></span>`).join('')}</div>` : ''}
    </section>`;
}
function presetSwatch(p) {
    const t = tintOf(p.layout, p.tint, p.custom);
    const a = t.g ? t.g[0] : t.bg || '#eee', b = t.g ? t.g[t.g.length - 1] : t.paper || t.card || t.note || t.bubble || t.mark || a;
    return /^#|^rgb/.test(a) && /^#|^rgb/.test(b) ? `linear-gradient(135deg, ${a} 50%, ${b} 50%)` : '#ddd';
}
function snapshotPreset(s, layout, name) {
    return {
        id: uid(), name: String(name || '').trim().slice(0, 20) || `프리셋 ${presetsOf(s).length + 1}`,
        layout, tint: s.cardTints[layout] ?? 0, ratio: s.cardRatio,
        style: { ...cardStyleOf(s) }, custom: { ...cardCustomOf(s) }, show: { ...s.cardShow }, photo: photoOf(s.cardPhoto),
        tape: s.cardMaskTape || 0, tapeColor: isHex(s.cardMaskColor) ? s.cardMaskColor : '', transMode: s.cardTransMode === 'inter' ? 'inter' : 'block', transFirst: !!s.cardTransFirst,
    };
}
function applyPreset(s, p) {
    s.cardLayout = p.layout;
    s.cardTints[p.layout] = Number.isInteger(p.tint) ? p.tint : 0;
    if (CARD_RATIO_KEYS.includes(p.ratio)) s.cardRatio = p.ratio;
    if (p.style) s.cardStyle = { ...CARD_STYLE_DEFAULT, ...p.style };
    if (p.custom) s.cardCustom = { ...p.custom };
    s.cardPhoto = photoOf(p.photo);
    if (p.show) s.cardShow = { ...s.cardShow, ...p.show };
    if (Number.isInteger(p.tape) && MASK_TAPES[p.tape]) s.cardMaskTape = p.tape;
    if ('tapeColor' in p) s.cardMaskColor = isHex(p.tapeColor) ? p.tapeColor : '';
    s.cardTransMode = p.transMode === 'inter' ? 'inter' : 'block';
    s.cardTransFirst = !!p.transFirst;
    s.cardFox = s.cardShow.fox;
    saveSettings();
}

const CARD_SHOW = [['who', '화자 이름'], ['title', '캐릭터 이름(제목)'], ['chapter', '챕터'], ['avatar', '프로필 사진'], ['page', '쪽수'], ['fox', '여우 도장']];
const RATIO_NAMES = { '4:5': '4:5 피드', '1:1': '1:1 정사각', '9:16': '9:16 스토리', auto: '길이 자동' };
const CARD_RATIO_KEYS = [...Object.keys(CARD_RATIOS), 'auto'];

/** v1.25 · the card settings one undo step remembers (everything that changes how the card looks). */
const CARD_HIST_SKIP = new Set(['cardTab', 'cardPresets', 'cardMini', 'cardFavs', 'cardPhotos']);
function cardSettingsSnap(s) {
    const out = {};
    for (const k of Object.keys(s)) if (k.startsWith('card') && !CARD_HIST_SKIP.has(k)) out[k] = structuredClone(s[k]);
    return out;
}
/** Can this browser hand picture files to the share sheet (phones: 사진에 저장 · 메시지 …)? */
let shareFilesOk = null;
function canShareFiles() {
    if (shareFilesOk !== null) return shareFilesOk;
    try { shareFilesOk = !!navigator.canShare?.({ files: [new File([new Uint8Array([137, 80, 78, 71])], 'a.png', { type: 'image/png' })] }); }
    catch { shareFilesOk = false; }
    return shareFilesOk;
}

function openCard({ text, trans = '', mesId, who, note = null, chapter = null, talk = null, _hist = null, _restored = false }) {
    const s = settings();
    if (note) { mesId = note.mesId; text = text || noteText(note); trans = trans || note.trans || ''; }
    const m = msg(mesId);
    // Whole message + SillyTavern's own translation (extra.display_text) → prefill both languages.
    if (!text) {
        text = plainKeep(m?.mes);
        if (!trans && m?.extra?.display_text && plainKeep(m.extra.display_text) !== text) trans = plainKeep(m.extra.display_text);
    }
    const original = text;
    // The other language of this message, so the translation box can be filled in one tap.
    let alt = '';
    if (m?.extra?.display_text) {
        const shown = plainKeep(m.extra.display_text), src = plainKeep(m.mes);
        const probe = oneParagraph(text).slice(0, 12);
        alt = probe && oneParagraph(shown).includes(probe) ? src : shown;
        if (alt === text || talk) alt = '';
    }
    let layout = cardLayoutOf(s);
    const c = ctx();
    const base = {
        title: c.groupId ? (c.groups?.find?.(x => x.id === c.groupId)?.name || c.name2 || '') : (c.name2 || ''),
        page: mesId != null ? pageOf(mesId) : '',
        time: mesId != null ? mesTime(mesId) : '',
        date: mesDate(mesId),
        hl: s.colors[note?.color ?? 0] || s.colors[0] || '#ffe066',
    };
    const chapter0 = chapter ?? (mesId != null && sortedChapters().length ? chapterLabel(chapterOf(mesId)) : '');
    const who0 = who ?? speaker(mesId);
    const urls = talk ? { thumb: (talk.names.find(n => !n.me && n.thumb) || talk.names[0])?.thumb || '', full: talk.names.find(n => !n.me && n.full)?.full || '' } : avatarUrls(mesId);
    const assets = { talk: {} };
    cardStyleOf(s); cardCustomOf(s);
    const tab0 = ['design', 'text', 'look', 'show', 'mask'].includes(s.cardTab) ? s.cardTab : 'design';
    const body = openModal('명대사 카드', `
        <div class="stbs-cx">
            <div class="stbs-cx-view"><div class="stbs-cx-stage"><canvas id="stbs-card-canvas"></canvas></div></div>
            <div class="stbs-cx-side has-tabs">
                ${cxTabsHtml(['design', 'text', 'look', 'show', 'mask'], tab0)}
                <div class="stbs-cx-panes">
                ${cxPane('design', tab0, presetsHtml(s) + designPaneHtml(s, layout, Object.entries(CARD_LAYOUTS), 'stbs-cx-ratio'))}
                ${cxPane('text', tab0, `<section class="stbs-cx-sec">
                    <div class="stbs-cx-h">문장</div>
                    <div class="stbs-seg stbs-seg-fill">
                        <button type="button" data-break="keep" title="채팅에서 보이던 그대로">원문 줄바꿈</button>
                        <button type="button" data-break="sentence" title="문장마다 줄을 바꿔요">문장마다</button>
                        <button type="button" data-break="flow" title="줄바꿈 없이 한 덩어리로">한 문단</button>
                        <button type="button" data-break="tidy" title="읽기 편하게 문단을 나눠요: 대사는 한 줄씩 따로, 서술은 두세 문장씩">자동 문단</button>
                    </div>
                    <textarea id="stbs-card-text" class="text_pole stbs-textarea" rows="6" placeholder="카드에 넣을 문장을 적어 주세요">${esc(text)}</textarea>
                    <div class="stbs-fmt" role="toolbar" aria-label="글자 꾸미기">
                        <button type="button" data-fmt="b" title="굵게"><b>가</b><span>굵게</span></button>
                        <button type="button" data-fmt="c" title="포인트 색"><i class="stbs-fmt-c">가</i><span>색</span></button>
                        <button type="button" data-fmt="h" title="형광펜"><i class="stbs-fmt-h">가</i><span>형광펜</span></button>
                        <button type="button" data-fmt="u" title="밑줄"><i class="stbs-fmt-u">가</i><span>밑줄</span></button>
                        <button type="button" data-fmt="x" title="고른 부분의 꾸밈 지우기 (안 고르면 전부)"><i class="fa-solid fa-eraser"></i><span>지우기</span></button>
                    </div>
                    ${talk ? '<div class="stbs-hint"><b>이름: 말</b> 처럼 적으면 그 사람의 말풍선이 돼요. 줄을 지우거나 고쳐도 돼요.</div>' : ''}
                    <div class="stbs-hint">글자를 드래그해 고른 뒤 누르면 그 부분만 꾸며져요(번역 칸도 돼요). 칸에는 **굵게** · [[색]] · ==형광펜== · __밑줄__ 로 보여요. 빈 줄을 넣으면 문단이 나뉘어요.</div>
                </section>
                <details class="stbs-cx-sec stbs-cx-fold" ${talk ? 'style="display:none"' : ''} ${trans ? 'open' : ''}>
                    <summary class="stbs-cx-h">번역 함께 넣기 <span class="stbs-dim">선택</span></summary>
                    <div class="stbs-cx-row"><span class="stbs-cx-k">순서</span><div class="stbs-seg stbs-seg-sm">
                        <button type="button" data-order="orig" class="${s.cardTransFirst ? '' : 'active'}">원문이 위</button>
                        <button type="button" data-order="trans" class="${s.cardTransFirst ? 'active' : ''}">번역이 위</button>
                    </div></div>
                    <div class="stbs-cx-row"><span class="stbs-cx-k">배치</span><div class="stbs-seg stbs-seg-sm">
                        <button type="button" data-tmode="block" class="${s.cardTransMode === 'inter' ? '' : 'active'}" title="원문을 다 쓴 다음 번역을 한데 모아서">한데 모아</button>
                        <button type="button" data-tmode="inter" class="${s.cardTransMode === 'inter' ? 'active' : ''}" title="원문 문단마다 바로 아래에 그 문단의 번역">문단마다 번갈아</button>
                    </div></div>
                    <textarea id="stbs-card-trans" class="text_pole stbs-textarea stbs-trans" rows="3" placeholder="여기 적은 문장이 작은 글씨로 함께 들어가요">${esc(trans)}</textarea>
                    <div class="stbs-cx-h stbs-cx-h2">번역 문단</div>
                    <div class="stbs-seg stbs-seg-fill stbs-seg-wrap stbs-seg-tb">
                        <button type="button" data-tbreak="keep" title="처음 불러온 그대로">처음대로</button>
                        <button type="button" data-tbreak="sentence" title="문장마다 줄을 바꿔요">문장마다</button>
                        <button type="button" data-tbreak="flow" title="줄바꿈 없이 한 덩어리로">한 문단</button>
                        <button type="button" data-tbreak="tidy" title="대사는 한 줄씩 따로, 서술은 두세 문장씩">자동 문단</button>
                        <button type="button" data-tbreak="match" title="원문 문단 수에 맞춰 번역을 나눠요 (문단마다 번갈아 넣을 때 좋아요)">원문에 맞추기</button>
                    </div>
                    <div class="stbs-hint" id="stbs-trans-count"></div>
                    ${alt ? '<button type="button" class="stbs-chip" data-alt title="이 메시지의 다른 언어 전체를 넣어요. 필요한 부분만 남기세요."><i class="fa-solid fa-language"></i> 메시지의 다른 언어 불러오기</button>' : ''}
                </details>
                <section class="stbs-cx-sec stbs-commu-box" id="stbs-commu-box" hidden>
                    <div class="stbs-cx-h stbs-between"><span>게시판 반응</span><button type="button" class="stbs-chip" data-reroll title="제목·댓글·숫자를 새로 뽑아요"><i class="fa-solid fa-dice"></i> 다시 뽑기</button></div>
                    <input id="stbs-commu-title" class="text_pole" maxlength="40" placeholder="글 제목">
                    <textarea id="stbs-commu-cm" class="text_pole stbs-textarea" rows="3" placeholder="댓글을 한 줄에 하나씩 (4개까지)"></textarea>
                </section>`)}
                ${cxPane('look', tab0, lookPaneHtml(s))}
                ${cxPane('show', tab0, `<section class="stbs-cx-sec">
                    <div class="stbs-cx-h">카드에 넣을 것</div>
                    <div class="stbs-cx-checks">${CARD_SHOW.map(([k, n]) => `<button type="button" class="stbs-cx-check ${s.cardShow[k] ? 'on' : ''}" data-show="${k}" aria-pressed="${!!s.cardShow[k]}"><i class="fa-solid fa-check"></i>${n}</button>`).join('')}</div>
                </section>
                <section class="stbs-cx-sec">
                    <div class="stbs-cx-row2">
                        <label><span>화자</span><input id="stbs-card-who" class="text_pole" value="${esc(who0)}"></label>
                        <label><span>챕터 · 출처</span><input id="stbs-card-ch" class="text_pole" value="${esc(chapter0)}"></label>
                    </div>
                </section>`)}
                ${cxPane('mask', tab0, maskSectionHtml())}
                </div>
            </div>
            <div class="stbs-cx-foot">
                <div class="stbs-btn" id="stbs-card-copy"><i class="fa-solid fa-copy"></i> 이미지 복사</div>
                ${canShareFiles() ? '<div class="stbs-btn" id="stbs-card-share" title="공유 창에서 사진에 저장하거나 메신저로 보내요"><i class="fa-solid fa-share-nodes"></i> 공유</div>' : ''}
                <div class="stbs-btn stbs-primary" id="stbs-card-save"><i class="fa-solid fa-download"></i> PNG로 저장</div>
            </div>
        </div>`, { wide: 'x' });
    const canvas = body.querySelector('#stbs-card-canvas');
    const ta = body.querySelector('#stbs-card-text');
    let bindTab = null;
    const tr = body.querySelector('#stbs-card-trans');
    const cTitle = body.querySelector('#stbs-commu-title');
    const cCm = body.querySelector('#stbs-commu-cm');
    const whoIn = body.querySelector('#stbs-card-who');
    const chIn = body.querySelector('#stbs-card-ch');
    let seed = parseInt(hash(String(text || '')).slice(0, 6), 36) || 7;
    const fillCommu = () => {
        const dflt = commuDefaults(seed, s.cardShow.who ? whoIn.value.trim() : '');
        cTitle.value = dflt.title;
        cCm.value = dflt.comments.join('\n');
    };
    const info = () => ({
        ...base,
        text: ta.value,
        trans: tr.value,
        transFirst: !!s.cardTransFirst,
        transMode: s.cardTransMode === 'inter' ? 'inter' : 'block',
        who: whoIn.value.trim(),
        chapter: chIn.value.trim(),
        show: s.cardShow,
        style: s.cardStyle,
        custom: s.cardCustom,
        photo: s.cardPhoto,
        talk,
        seed,
        commu: { seed, title: cTitle.value.trim(), comments: cCm.value.split('\n') },
    });
    const tint = (k) => s.cardTints[k] ?? 0;
    let customBox = () => { };
    const renderTints = () => {
        body.querySelector('#stbs-cx-tints').innerHTML = tintChipsHtml(layout, tint(layout));
        body.querySelector('#stbs-commu-box').hidden = layout !== 'commu';
        customBox();
    };
    const view = body.querySelector('.stbs-cx-view');
    const stage = body.querySelector('.stbs-cx-stage');
    const warn = document.createElement('div');
    warn.className = 'stbs-cx-warn';
    warn.hidden = true;
    view.appendChild(warn);
    const ratioCss = () => { canvas.style.setProperty('aspect-ratio', `${canvas.width} / ${canvas.height}`); view.classList.toggle('tall', canvas.height > 2000); };
    // what the big preview's layout did (the little design previews draw after it and overwrite FIT)
    let lastFit = { ...FIT };
    const showFit = () => {
        lastFit = { ...FIT };
        // "길이 자동" at the tallest card and the letters still had to shrink: as good as cut — offer the split
        const tooLong = s.cardRatio === 'auto' && (FIT.cut || (FIT.fs && FIT.fs < Math.min(AUTO_FS, FIT.max)));
        lastFit.split = tooLong;
        if (!FIT.cut && s.cardRatio !== 'auto' && FIT.fs && FIT.fs < 26) {
            warn.hidden = false;
            warn.innerHTML = `<i class="fa-solid fa-text-height"></i><span>글자가 작아졌어요.</span><button type="button" class="stbs-chip" data-ratio="auto"><i class="fa-solid fa-arrows-up-down"></i> 길이 자동으로</button>`;
            return;
        }
        if (!FIT.cut && !tooLong) { warn.hidden = true; return; }
        warn.hidden = false;
        warn.innerHTML = s.cardRatio === 'auto'
            ? `<i class="fa-solid fa-scissors"></i><span>${FIT.cut ? '한 장엔 너무 길어서 끝이 잘렸어요.' : '한 장엔 너무 길어서 글자가 작아졌어요.'}</span><button type="button" class="stbs-chip" data-split><i class="fa-solid fa-layer-group"></i> 여러 장으로 나눠 저장</button>`
            : `<i class="fa-solid fa-scissors"></i><span>끝이 잘렸어요.</span><button type="button" class="stbs-chip" data-ratio="auto"><i class="fa-solid fa-arrows-up-down"></i> 길이 자동으로</button>`;
    };
    let drawPending = false;   // a drawing is waiting for the fingers to pause (save · copy draw it first)
    const redraw = () => { drawPending = false; drawCard(canvas, info(), layout, tint(layout), s.cardRatio, assets); ratioCss(); showFit(); if (s.cardRatio !== 'auto' && stage) stage.scrollTop = 0; canvas.dispatchEvent(new Event('stbs-drawn')); };
    // little live previews of every design, with this very text
    const thumbs = thumbPainter(body, () => {
        const inf = info();
        return (tc) => { const k = tc.dataset.thumb; drawCard(tc, inf, k, tint(k), '4:5', assets, 0.2); };
    });
    const drawThumbs = thumbs.now;
    const redrawLater = debounce(() => { if (drawPending) redraw(); }, 120);
    const redrawSoon = () => { drawPending = true; redrawLater(); };
    const flushDraw = () => { if (drawPending) redraw(); };
    const thumbsSoon = thumbs.soon;
    // the note keeps its translation — but saving rewrites the whole chat file, so not on every key:
    // once typing pauses, and only if it really changed
    // The words go into the note at once (so nothing typed is lost if the window closes or the chat changes);
    // only writing the file waits. Closing the window, switching apps or leaving the page writes it right away.
    const openedChat = ctx().getCurrentChatId?.();
    let transTimer = null, transDirty = false;
    const keepTrans = () => {
        if (!note) return;
        const v = tr.value.trim();
        if ((note.trans || '') !== v) { if (v) note.trans = v; else delete note.trans; transDirty = true; }
    };
    const saveTransNow = () => {
        clearTimeout(transTimer); transTimer = null;
        keepTrans();
        if (!transDirty) return;
        // the chat already changed under us: the note lives in the old chat, don't write it into this one —
        // keep the words aside and put them in the note when that chat is opened again
        if (ctx().getCurrentChatId?.() !== openedChat) { transDirty = false; keepPendingTrans(openedChat, note.id, note.trans || ''); return; }
        if (!getNote(note.id)) return;
        transDirty = false;
        persist(); refreshPanel();
    };
    const saveTrans = () => { keepTrans(); clearTimeout(transTimer); transTimer = setTimeout(saveTransNow, 1500); };
    const onHide = () => { if (document.visibilityState === 'hidden') saveTransNow(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', saveTransNow);
    onModalClose(() => {
        saveTransNow();
        document.removeEventListener('visibilitychange', onHide);
        window.removeEventListener('pagehide', saveTransNow);
    });
    body.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest?.('.stbs-preset-new')) { e.preventDefault(); body.querySelector('[data-preset-save]')?.click(); } });
    // 글자 꾸미기: wrap the chosen part of the last text box used in a pair of marks
    let fmtBox = ta;
    [ta, tr].forEach(el => el.addEventListener('focus', () => { fmtBox = el; }));
    const fmtBar = body.querySelector('.stbs-fmt');
    fmtBar?.addEventListener('pointerdown', (e) => e.preventDefault());
    fmtBar?.addEventListener('mousedown', (e) => e.preventDefault());
    fmtBar?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-fmt]');
        if (!btn) return;
        e.stopPropagation();
        const el = fmtBox, v = el.value;
        let a = el.selectionStart ?? 0, z = el.selectionEnd ?? 0;
        const k = btn.dataset.fmt;
        if (k === 'x') {
            if (a === z) { a = 0; z = v.length; }
            const mid = stripMarks(v.slice(a, z));
            el.value = v.slice(0, a) + mid + v.slice(z);
            el.setSelectionRange(a, a + mid.length);
        } else {
            if (a === z) { toastr.info('꾸밀 글자를 드래그해서 먼저 골라 주세요.'); return; }
            // leave spaces at the edges outside the marks
            while (a < z && /\s/.test(v[a])) a++;
            while (z > a && /\s/.test(v[z - 1])) z--;
            const [o, c] = { b: ['**', '**'], h: ['==', '=='], u: ['__', '__'], c: ['[[', ']]'] }[k];
            if (v.slice(a - o.length, a) === o && v.slice(z, z + c.length) === c) {
                el.value = v.slice(0, a - o.length) + v.slice(a, z) + v.slice(z + c.length);
                el.setSelectionRange(a - o.length, z - o.length);
            } else {
                el.value = v.slice(0, a) + o + v.slice(a, z) + c + v.slice(z);
                el.setSelectionRange(a + o.length, z + o.length);
            }
        }
        el.focus();
        el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    // how the two texts pair up, so "문단마다 번갈아" never surprises
    let trans0 = trans;
    const countEl = body.querySelector('#stbs-trans-count');
    const transCount = () => {
        if (!countEl) return;
        const n = (v) => v.split(/\n[ \t]*\n+/).filter(x => x.trim()).length;
        const a = n(ta.value), b = n(tr.value);
        if (!tr.value.trim()) { countEl.textContent = ''; return; }
        countEl.textContent = a === b ? `원문 ${a}문단 · 번역 ${b}문단 — 딱 맞아요.`
            : `원문 ${a}문단 · 번역 ${b}문단${s.cardTransMode === 'inter' ? ' — 남는 문단은 마지막 짝에 붙어요. 「원문에 맞추기」로 맞출 수 있어요.' : ''}`;
    };
    const transCountSoon = debounce(transCount, 300);
    // typing: draw once the fingers pause (a long card on a phone can't keep up with every key)
    const typeLater = debounce(() => { if (drawPending) redraw(); }, 300);
    const typeSoon = () => { drawPending = true; typeLater(); };
    body.addEventListener('input', (e) => { (e.target.matches?.('textarea, input:not([type]), input[type="text"]') ? typeSoon : redrawSoon)(); thumbsSoon(); if (e.target === tr) saveTrans(); if (e.target === tr || e.target === ta) transCountSoon(); });
    // reopen the editor with the same words after a preset changed everything at once
    const reopen = () => { commit(); openCard({ text: ta.value, trans: tr.value, mesId, who: whoIn.value, chapter: chIn.value, note, talk, _hist: hist }); };
    body.addEventListener('click', (e) => {
        const pdel = e.target.closest('[data-preset-del]');
        if (pdel) { e.stopPropagation(); s.cardPresets = presetsOf(s).filter(p => p.id !== pdel.dataset.presetDel); saveSettings(); pdel.closest('.stbs-preset')?.remove(); toastr.info('프리셋을 지웠어요.'); return; }
        const pr = e.target.closest('[data-preset]');
        if (pr) { const p = presetsOf(s).find(x => x.id === pr.dataset.preset); if (p) { applyPreset(s, p); reopen(); toastr.success(`「${p.name}」 적용했어요.`); } return; }
        if (e.target.closest('[data-preset-new]')) { const box = body.querySelector('.stbs-preset-new'); box.hidden = !box.hidden; if (!box.hidden) box.querySelector('input').focus(); return; }
        if (e.target.closest('[data-preset-save]')) {
            const name = body.querySelector('.stbs-preset-new input').value;
            const list = presetsOf(s);
            if (list.length >= PRESET_MAX) { toastr.warning(`프리셋은 ${PRESET_MAX}개까지예요. 안 쓰는 걸 지워 주세요.`); return; }
            list.push(snapshotPreset(s, layout, name)); saveSettings();
            const sec = body.querySelector('.stbs-presets');
            sec.outerHTML = presetsHtml(s);
            toastr.success('지금 꾸밈을 프리셋으로 저장했어요.');
            return;
        }
        const lay = e.target.closest('[data-layout]');
        if (lay) {
            layout = lay.dataset.layout;
            s.cardLayout = layout; saveSettings();
            body.querySelectorAll('[data-layout]').forEach(x => x.classList.toggle('active', x === lay));
            renderTints(); redraw();
            return;
        }
        const tn = e.target.closest('[data-tint]');
        if (tn) {
            s.cardTints[layout] = Number(tn.dataset.tint); saveSettings();
            renderTints(); redraw(); drawThumbs();
            return;
        }
        const ra = e.target.closest('[data-ratio]');
        if (ra) {
            if (ra.closest('.stbs-cx-warn')) bindTab('design');
            s.cardRatio = ra.dataset.ratio; saveSettings();
            body.querySelectorAll('#stbs-cx-ratio [data-ratio]').forEach(x => x.classList.toggle('active', x.dataset.ratio === s.cardRatio));
            redraw();
            return;
        }
        if (e.target.closest('[data-split]')) { saveSplit(); return; }
        const sh = e.target.closest('[data-show]');
        if (sh) {
            const k = sh.dataset.show;
            s.cardShow[k] = !s.cardShow[k];
            if (k === 'fox') s.cardFox = s.cardShow.fox;
            saveSettings();
            sh.classList.toggle('on', s.cardShow[k]); sh.setAttribute('aria-pressed', String(s.cardShow[k]));
            redraw(); drawThumbs();
            return;
        }
        if (e.target.closest('[data-reroll]')) { seed = Math.floor(Math.random() * 1e9); fillCommu(); redraw(); return; }
        const br = e.target.closest('[data-break]');
        if (br) {
            const mode = br.dataset.break;
            ta.value = mode === 'keep' ? original : talk ? talkText(parseTalk(ta.value, talk).map(b => ({ ...b, text: reflowText(b.text, mode) }))) : reflowText(ta.value, mode);
            body.querySelectorAll('[data-break]').forEach(x => x.classList.toggle('active', x === br));
            transCount(); redraw(); thumbsSoon();
            return;
        }
        const tb = e.target.closest('[data-tbreak]');
        if (tb) {
            const mode = tb.dataset.tbreak;
            if (!tr.value.trim() && mode !== 'keep') { toastr.info('번역 칸이 비어 있어요.'); return; }
            tr.value = mode === 'keep' ? trans0 : mode === 'match' ? matchParagraphs(tr.value, ta.value) : reflowText(tr.value, mode);
            body.querySelectorAll('[data-tbreak]').forEach(x => x.classList.toggle('active', x === tb));
            saveTrans(); transCount(); redraw(); thumbsSoon();
            return;
        }
        const tm = e.target.closest('[data-tmode]');
        if (tm) {
            s.cardTransMode = tm.dataset.tmode === 'inter' ? 'inter' : 'block'; saveSettings();
            body.querySelectorAll('[data-tmode]').forEach(x => x.classList.toggle('active', x === tm));
            transCount(); redraw(); thumbsSoon();
            return;
        }
        if (e.target.closest('[data-alt]')) { tr.value = alt; trans0 = alt; saveTrans(); transCount(); redraw(); thumbsSoon(); return; }
        const ord = e.target.closest('[data-order]');
        if (ord) {
            s.cardTransFirst = ord.dataset.order === 'trans'; saveSettings();
            body.querySelectorAll('[data-order]').forEach(x => x.classList.toggle('active', x === ord));
            redraw();
        }
    });
    const needText = () => {
        if (ta.value.trim() || tr.value.trim()) return false;
        toastr.info('카드에 넣을 문장을 먼저 적어 주세요.');
        bindTab?.('text'); setTimeout(() => ta.focus(), 50);
        return true;
    };
    body.querySelector('#stbs-card-save').addEventListener('click', () => {
        if (needText()) return;
        flushDraw();
        if (lastFit.cut && s.cardRatio === 'auto') { saveSplit(); return; }
        saveCanvasPng(canvas, `명대사_${fmtDate(Date.now())}_${uid().slice(-4)}.png`);
    });
    // Too long for one picture: cut at paragraph (then sentence) ends into cards that each fit, and save them in order.
    const saveSplit = async () => {
        const inf = info();
        const cv = document.createElement('canvas');
        // one trial drawing per check: the tallest card, at a readable size
        const fitsOne = (txt) => { drawCardAt(cv, { ...inf, text: txt, trans: '', series: { k: 99, n: 99 } }, layout, tint(layout), AUTO_MAX, assets, 0.04); return !FIT.cut && FIT.fs >= Math.min(AUTO_FS, FIT.max); };
        const busy = toastr.info('긴 글을 카드 여러 장으로 나누는 중이에요…', '', { timeOut: 0, extendedTimeOut: 0 });
        await sleep(30);
        let parts;
        try {
            if (inf.trans.trim()) {
                // with a translation: cut both at the same paragraph ends, so every card keeps its own translation
                const fitsBoth = (o, t) => { drawCardAt(cv, { ...inf, text: o, trans: t, series: { k: 99, n: 99 } }, layout, tint(layout), AUTO_MAX, assets, 0.04); return !FIT.cut && FIT.fs >= Math.min(AUTO_FS, FIT.max); };
                parts = splitPairsForCards(inf.text, inf.trans, fitsBoth);
            } else parts = splitForCards(inf.text, fitsOne).map(t => ({ text: t, trans: '' }));
        } finally { toastr.clear(busy); }
        if (talk) {
            // a message cut in two keeps its speaker on the next card
            let last = '';
            for (const p of parts) {
                const bs = parseTalk(p.text, talk);
                if (bs.length && !bs[0].name && last) p.text = `${last}: ${p.text}`;
                last = bs.filter(b => b.name).pop()?.name || last;
            }
        }
        const stem = `명대사_${fmtDate(Date.now())}_${uid().slice(-4)}`;
        let failed = 0;
        for (let k = 0; k < parts.length; k++) {
            drawCard(cv, { ...inf, text: parts[k].text, trans: parts[k].trans, series: s.cardShow.count !== false ? { k: k + 1, n: parts.length } : null }, layout, tint(layout), 'auto', assets);
            const b = await new Promise(r => cv.toBlob(r, 'image/png'));
            if (b) download(`${stem}_${String(k + 1).padStart(2, '0')}.png`, b); else failed++;
            await sleep(350);
        }
        cv.width = cv.height = 0;   // let the phone have that memory back
        if (failed) toastr.warning(`${parts.length}장 중 ${failed}장은 그림을 만들지 못했어요. 크기를 4:5나 9:16으로 바꿔 다시 저장해 보세요.`, '', { timeOut: 6000 });
        else toastr.success(`${parts.length}장으로 나눠 저장했어요.`);
        redraw();
    };
    body.querySelector('#stbs-card-copy').addEventListener('click', () => {
        if (needText()) return;
        flushDraw();
        copyCanvasImage(canvas);
    });
    bindMaskSection(body, () => { redraw(); thumbsSoon(); });
    bindTab = bindCxTabs(body);
    if (!ta.value.trim()) { bindTab('text'); setTimeout(() => ta.focus({ preventScroll: true }), 120); }
    customBox = bindCustomColors(body, s, () => layout, () => { redrawSoon(); thumbsSoon(); });
    bindLookPane(body, s, (fast) => { if (fast) redrawSoon(); else redraw(); thumbsSoon(); });
    bindPhoto(body, s, (fast) => { if (fast) redrawSoon(); else redraw(); thumbsSoon(); commitSoon(); });
    bindFavs(body, s, Object.entries(CARD_LAYOUTS));
    fillCommu();
    renderTints();
    transCount();
    redraw();
    Promise.all([
        loadFoxImage(),
        loadCardImage(urls.thumb).then(im => { assets.thumb = im; }),
        loadCardImage(urls.full).then(im => { assets.full = im; }),
        ...(talk?.names || []).map(n => loadCardImage(n.thumb).then(im => { assets.talk[n.name] = im; })),
        document.fonts?.ready?.catch?.(() => { }),
    ]).then(() => { if (canvas.isConnected) { clearTextCaches(); redraw(); drawThumbs(); } });
    setTimeout(drawThumbs, 60);

    // ---- v1.25 · 되돌리기 / 다시 하기: every change is one step (40 steps), across preset reopens too
    const hist = _hist || { undo: [], redo: [], cur: null, curJ: '' };
    const snap = () => ({ card: cardSettingsSnap(s), text: ta.value, trans: tr.value, who: whoIn.value, chapter: chIn.value });
    const head = body.closest('.stbs-modal-box')?.querySelector('.stbs-modal-head');
    const histBar = document.createElement('div');
    histBar.className = 'stbs-hist';
    histBar.innerHTML = '<button type="button" class="stbs-icon-btn" data-undo title="되돌리기 (Ctrl+Z)" aria-label="되돌리기"><i class="fa-solid fa-reply"></i></button><button type="button" class="stbs-icon-btn" data-redo title="다시 하기 (Ctrl+Y)" aria-label="다시 하기"><i class="fa-solid fa-reply fa-flip-horizontal"></i></button>';
    head?.insertBefore(histBar, head.querySelector('[data-act="modal-close"]'));
    const paintHist = () => {
        histBar.querySelector('[data-undo]').disabled = !hist.undo.length;
        histBar.querySelector('[data-redo]').disabled = !hist.redo.length;
    };
    function commit() {
        if (!canvas.isConnected) return;
        const n = snap(), j = JSON.stringify(n);
        if (hist.cur && j === hist.curJ) return;
        if (hist.cur) { hist.undo.push(hist.cur); if (hist.undo.length > 40) hist.undo.shift(); hist.redo.length = 0; }
        hist.cur = n; hist.curJ = j;
        paintHist();
    }
    const commitSoon = debounce(commit, 600);
    ['input', 'click', 'change'].forEach(ev => body.addEventListener(ev, () => commitSoon(), true));
    const restore = (state) => {
        for (const k of Object.keys(s)) if (k.startsWith('card') && !CARD_HIST_SKIP.has(k) && !(k in state.card)) delete s[k];
        Object.assign(s, structuredClone(state.card));
        saveSettings();
        hist.cur = state; hist.curJ = JSON.stringify(state);
        openCard({ text: state.text, trans: state.trans, mesId, who: state.who, chapter: state.chapter, note, talk, _hist: hist, _restored: true });
    };
    const step = (back) => {
        commit();   // a change still waiting to be counted is a step of its own
        const from = back ? hist.undo : hist.redo, to = back ? hist.redo : hist.undo;
        if (!from.length) { toastr.info(back ? '더 되돌릴 게 없어요.' : '다시 할 게 없어요.'); return; }
        to.push(hist.cur);
        restore(from.pop());
    };
    histBar.addEventListener('click', (e) => {
        if (e.target.closest('[data-undo]')) { e.stopPropagation(); step(true); }
        else if (e.target.closest('[data-redo]')) { e.stopPropagation(); step(false); }
    });
    // Ctrl/⌘+Z outside the text boxes (inside them it undoes typing, as always)
    body.closest('#stbs-modal')?.addEventListener('keydown', (e) => {
        if (!(e.ctrlKey || e.metaKey) || e.altKey || e.target.closest?.('textarea, input')) return;
        const k = e.key.toLowerCase();
        if (k === 'z' || k === 'y') { e.preventDefault(); e.stopPropagation(); step(k === 'z' && !e.shiftKey); }
    });
    if (_restored) { hist.cur = snap(); hist.curJ = JSON.stringify(hist.cur); if (note) saveTrans(); }
    else commit();
    paintHist();

    // ---- v1.25 · 공유 (한 장): the picture is made ahead, so the share sheet opens inside the tap (iPhone)
    const shareBtn = body.querySelector('#stbs-card-share');
    if (!shareBtn) return;
    let shareReady = null, drawGen = 0;
    const prepShare = () => {
        if (!canvas.isConnected || lastFit.cut) return Promise.resolve(null);
        const gen = drawGen;
        return new Promise(r => canvas.toBlob(r, 'image/png')).then(b => {
            if (b && gen === drawGen) shareReady = { gen, file: new File([b], `명대사_${fmtDate(Date.now())}_${uid().slice(-4)}.png`, { type: 'image/png' }) };
            return b;
        });
    };
    const readySoon = debounce(prepShare, 900);
    // every drawing makes the prepared picture old
    canvas.addEventListener('stbs-drawn', () => { drawGen++; shareReady = null; readySoon(); });
    shareBtn.addEventListener('click', async () => {
        if (needText()) return;
        flushDraw();
        if (lastFit.cut && s.cardRatio === 'auto') { toastr.info('한 장엔 너무 길어요. 여러 장으로 나눠 저장해 주세요.'); return; }
        const go = (file) => navigator.share({ files: [file] }).catch(err => {
            if (err?.name === 'AbortError') return;
            if (err?.name === 'NotAllowedError') toastr.info('카드 준비가 끝났어요. 공유를 한 번 더 눌러 주세요.');
            else toastr.warning('이 브라우저에서는 공유가 안 돼요. PNG로 저장을 써 주세요.');
        });
        if (shareReady?.gen === drawGen) { go(shareReady.file); return; }
        const busy = toastr.info('공유할 카드를 준비하는 중이에요…', '', { timeOut: 0, extendedTimeOut: 0 });
        const b = await prepShare();
        toastr.clear(busy);
        if (!b || !shareReady) { toastr.warning(CARD_FAIL_MSG); return; }
        go(shareReady.file);
    });
    readySoon();
}

// ---------------------------------------------------------------- panel


const TABS = [
    ['toc', 'fa-list-ol', '목차'],
    ['bookmarks', 'fa-book-bookmark', '책갈피'],
    ['notes', 'fa-highlighter', '독서노트'],
    ['search', 'fa-magnifying-glass', '검색'],
    ['stats', 'fa-chart-simple', '통계'],
    ['library', 'fa-book-open-reader', '서재'],
];

const ui = {
    tab: 'notes',
    noteFilter: 'all',
    noteSort: 'story',
    q: '',
    scope: 'all',
    chapterScope: 'all',
    scrap: null,          // open scrapbook id in the notes tab
    selecting: false,     // multi-select mode in the notes tab
    selected: new Set(),
    trashFilter: 'all',
    prevTab: 'notes',
    dailyShift: 0,
    noteTag: '',
    libQ: '', libKind: 'all', libTag: '', libOpen: null,
    bmFold: new Set(),
};

// ---------------------------------------------------------------- rating & one-line review

const SCRAP_EMOJI = ['📒', '📕', '📗', '📘', '💌', '☔', '🌸', '🌙', '🔥', '🍂'];

function starsHtml(r, size = '') {
    const n = Math.max(0, Math.min(5, Math.round(Number(r) || 0)));
    return `<span class="stbs-stars ${size}">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
}

function reviewTarget(target) {
    const d = data();
    if (target === 'book') return { obj: d.review, title: '이 책(채팅)의 별점', sub: ctx().getCurrentChatId?.() || '' };
    const c = d.chapters.find(x => x.id === target);
    if (!c) return null;
    const num = sortedChapters().indexOf(c) + 1;
    return { obj: c, title: `${num}장의 별점`, sub: c.title };
}

function reviewStrip(target, compact = false) {
    const t = reviewTarget(target);
    if (!t) return '';
    const r = Number(t.obj.rating) || 0;
    const text = t.obj.review ?? t.obj.text ?? '';
    if (!r && !text) {
        return `<div class="stbs-review empty" data-act="rate" data-target="${target}">
            <span class="stbs-review-lab">${target === 'book' ? '이 책의 별점' : '별점'}</span>${starsHtml(0)}<span class="stbs-review-hint">눌러서 별점과 한줄평 남기기</span></div>`;
    }
    return `<div class="stbs-review ${compact ? 'compact' : ''}" data-act="rate" data-target="${target}">
        <div class="stbs-review-top"><span class="stbs-review-lab">${target === 'book' ? '이 책의 별점' : '별점'}</span>${starsHtml(r)}<b class="stbs-review-num">${r ? r.toFixed(1) : '–'}</b></div>
        ${text ? `<p class="stbs-review-text">“${esc(text)}”</p>` : ''}
    </div>`;
}

function openRatingEditor(target) {
    const t = reviewTarget(target);
    if (!t) return;
    const isBook = target === 'book';
    let rating = Number(t.obj.rating) || 0;
    const text = isBook ? (t.obj.text || '') : (t.obj.review || '');
    const body = openModal(esc(t.title), `
        <div class="stbs-muted">${esc(clip(t.sub, 60))}</div>
        <div class="stbs-star-pick" role="radiogroup" aria-label="별점">
            ${[1, 2, 3, 4, 5].map(k => `<button type="button" class="stbs-star-btn" data-star="${k}" aria-label="${k}점">★</button>`).join('')}
        </div>
        <div class="stbs-star-caption" id="stbs-star-cap"></div>
        <input id="stbs-oneline" class="text_pole" maxlength="80" placeholder="한줄평을 남겨 보세요 (80자까지)" value="${esc(text)}">
        <div class="stbs-row stbs-end">
            <div class="stbs-btn" id="stbs-rate-clear">지우기</div>
            <div class="stbs-btn stbs-primary" id="stbs-rate-save">저장</div>
        </div>`);
    const CAPS = ['', '별로였어요', '그저 그래요', '괜찮았어요', '좋았어요', '인생 채팅이에요'];
    const paint = () => {
        body.querySelectorAll('.stbs-star-btn').forEach(b => b.classList.toggle('on', Number(b.dataset.star) <= rating));
        body.querySelector('#stbs-star-cap').textContent = rating ? `${rating}점 · ${CAPS[rating]}` : '별을 눌러 주세요';
    };
    body.querySelector('.stbs-star-pick').addEventListener('click', (e) => {
        const b = e.target.closest('[data-star]');
        if (!b) return;
        const k = Number(b.dataset.star);
        rating = rating === k ? 0 : k;
        paint();
    });
    const save = (r, tx) => {
        t.obj.rating = r;
        if (isBook) t.obj.text = tx; else t.obj.review = tx;
        t.obj.reviewed = Date.now();
        persist();
        closeModal();
        refreshPanel();
    };
    body.querySelector('#stbs-rate-save').addEventListener('click', () => { save(rating, body.querySelector('#stbs-oneline').value.trim()); toastr.success('🦊 별점을 남겼어요.'); });
    body.querySelector('#stbs-rate-clear').addEventListener('click', () => save(0, ''));
    body.querySelector('#stbs-oneline').addEventListener('keydown', (e) => { if (e.key === 'Enter') body.querySelector('#stbs-rate-save').click(); });
    paint();
}

// ---------------------------------------------------------------- scrapbooks (bundles of notes)

function getScrap(id) {
    return data().scrapbooks.find(x => x.id === id);
}

function scrapNotes(sb) {
    const byId = new Map(data().notes.map(n => [n.id, n]));
    return sb.noteIds.map(id => byId.get(id)).filter(Boolean);
}

function addToScrap(sbId, noteIds) {
    const sb = getScrap(sbId);
    if (!sb) return 0;
    let added = 0;
    for (const id of noteIds) if (!sb.noteIds.includes(id)) { sb.noteIds.push(id); added++; }
    sb.updated = Date.now();
    persist();
    return added;
}

function openScrapEditor({ scrap = null, noteIds = [] } = {}) {
    let emoji = scrap?.emoji || SCRAP_EMOJI[data().scrapbooks.length % SCRAP_EMOJI.length];
    const body = openModal(scrap ? '스크랩북 이름 바꾸기' : '새 스크랩북', `
        <div class="stbs-emoji-pick">${SCRAP_EMOJI.map(e => `<button type="button" class="stbs-emoji ${e === emoji ? 'on' : ''}" data-emoji="${e}">${e}</button>`).join('')}</div>
        <input id="stbs-scrap-name" class="text_pole" maxlength="30" placeholder="예: 고백 장면 모음" value="${esc(scrap?.name || '')}">
        ${noteIds.length ? `<div class="stbs-muted">고른 노트 ${noteIds.length}개를 담아요.</div>` : ''}
        <div class="stbs-row stbs-end">
            <div class="stbs-btn" data-act="modal-close">취소</div>
            <div class="stbs-btn stbs-primary" id="stbs-scrap-save">${scrap ? '저장' : '만들기'}</div>
        </div>`);
    const input = body.querySelector('#stbs-scrap-name');
    setTimeout(() => input.focus(), 30);
    body.querySelector('.stbs-emoji-pick').addEventListener('click', (e) => {
        const b = e.target.closest('[data-emoji]');
        if (!b) return;
        emoji = b.dataset.emoji;
        body.querySelectorAll('.stbs-emoji').forEach(x => x.classList.toggle('on', x === b));
    });
    const save = () => {
        const name = input.value.trim() || '이름 없는 스크랩북';
        if (scrap) { scrap.name = name; scrap.emoji = emoji; scrap.updated = Date.now(); persist(); }
        else {
            const sb = { id: uid(), name, emoji, noteIds: [], created: Date.now(), updated: Date.now() };
            data().scrapbooks.push(sb);
            if (noteIds.length) addToScrap(sb.id, noteIds); else persist();
            toastr.success(`🦊 "${name}" 스크랩북을 만들었어요.`);
            if (noteIds.length) endSelecting();
        }
        closeModal();
        refreshPanel();
    };
    body.querySelector('#stbs-scrap-save').addEventListener('click', save);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
}

function openScrapPicker(noteIds) {
    const list = data().scrapbooks;
    if (!list.length) { openScrapEditor({ noteIds }); return; }
    const body = openModal('스크랩북에 담기', `
        <div class="stbs-muted">고른 노트 ${noteIds.length}개를 어디에 담을까요?</div>
        <div class="stbs-scrap-pick">
            ${list.map(sb => `<div class="stbs-item stbs-scrap-row" data-pick="${sb.id}"><span class="stbs-scrap-emoji">${esc(sb.emoji || '📒')}</span><div class="stbs-grow"><div class="stbs-item-title">${esc(sb.name)}</div><div class="stbs-meta">노트 ${scrapNotes(sb).length}개</div></div><i class="fa-solid fa-plus"></i></div>`).join('')}
            <div class="stbs-btn stbs-wide-btn stbs-ghost" data-pick="__new"><i class="fa-solid fa-plus"></i> 새 스크랩북 만들어 담기</div>
        </div>`);
    body.addEventListener('click', (e) => {
        const pick = e.target.closest('[data-pick]')?.dataset.pick;
        if (!pick) return;
        if (pick === '__new') { openScrapEditor({ noteIds }); return; }
        const added = addToScrap(pick, noteIds);
        closeModal();
        toastr.success(added ? `🦊 ${added}개를 담았어요.` : '이미 다 들어 있어요.');
        endSelecting();
        refreshPanel();
    });
}

async function deleteScrap(id) {
    const sb = getScrap(id);
    if (!sb) return;
    const d = data();
    d.scrapbooks = d.scrapbooks.filter(x => x !== sb);
    toTrash('scrap', sb);
    ui.scrap = null;
    persist();
    refreshPanel();
}

function cardFromNotes(notes) {
    if (!notes.length) return;
    const text = notes.map(noteText).join('\n\n');
    const trans = notes.some(n => n.trans) ? notes.map(n => n.trans || '').filter(Boolean).join('\n\n') : '';
    const speakers = [...new Set(notes.map(n => speaker(n.mesId)))];
    openCard({ text, trans, mesId: notes[0].mesId, who: speakers.length === 1 ? speakers[0] : '' });
}

function endSelecting() {
    ui.selecting = false;
    ui.selected.clear();
}

function panelOpen() {
    return $id('stbs-panel')?.classList.contains('open');
}

function isMobile() {
    return window.matchMedia('(max-width: 800px)').matches;
}

/** Fonts of the live page, so our UI follows whatever theme (ST theme, Blue Lemonade, …) is active. */
function pageFonts() {
    const chatText = document.querySelector('#chat .mes:not(.smallSysMes) .mes_text') || document.querySelector('#chat') || document.body;
    const read = getComputedStyle(chatText);
    const body = getComputedStyle(document.body);
    return { uiFont: body.fontFamily, uiSize: body.fontSize, readFont: read.fontFamily, readSize: read.fontSize };
}

function themed(el) {
    el.dataset.stbsTheme = resolvedTheme();
    const f = pageFonts();
    el.style.setProperty('--stbs-ui-font', f.uiFont);
    el.style.setProperty('--stbs-fs', f.uiSize);
    el.style.setProperty('--stbs-read-font', f.readFont);
    el.style.setProperty('--stbs-read-size', f.readSize);
    return el;
}

function applyThemeEverywhere() {
    for (const id of ['stbs-panel', 'stbs-modal', 'stbs-sel-pop']) {
        const el = $id(id);
        if (el) themed(el);
    }
}

function buildPanel() {
    if ($id('stbs-panel')) return;
    const p = themed(document.createElement('div'));
    p.id = 'stbs-panel';
    p.innerHTML = `
        <div class="stbs-grab" data-drag="sheet"><span></span></div>
        <div class="stbs-head" data-drag="move">
            <div class="stbs-icon-btn stbs-back fa-solid fa-chevron-left" data-act="close" title="채팅으로 돌아가기"></div>
            <div class="stbs-title"><span class="stbs-avatar">${FOX_SVG}</span><div class="stbs-title-text"><b>${APP_NAME}</b><span class="stbs-sub" id="stbs-chatname"></span></div></div>
            <div class="stbs-icon-btn stbs-trash-btn fa-solid fa-box-archive" data-act="trash" title="여우의 보관함 (지운 것들)"><span id="stbs-trash-count" class="stbs-count-badge" hidden></span></div>
            <div class="stbs-icon-btn fa-solid fa-file-export" data-act="export" title="내보내기 / 불러오기"></div>
            <div class="stbs-icon-btn stbs-x fa-solid fa-xmark" data-act="close" title="닫기"></div>
        </div>
        <div class="stbs-tabs">${TABS.map(([k, ic, name]) => `<div class="stbs-tab" data-tab="${k}"><i class="fa-solid ${ic}"></i><span>${name}</span></div>`).join('')}</div>
        <div class="stbs-body" id="stbs-body"></div>
        <div class="stbs-resize" data-drag="resize" title="크기 조절"></div>`;
    document.body.appendChild(p);
    p.addEventListener('click', onPanelClick);
    p.addEventListener('input', onPanelInput);
    p.addEventListener('change', onPanelInput);
    p.addEventListener('pointerdown', onPanelPointerDown);
    p.querySelector('.stbs-head').addEventListener('dblclick', (e) => {
        if (e.target.closest('[data-act]') || isMobile()) return;
        settings().panel = null;
        saveSettings();
        applyGeometry();
    });
}

function setSheetHeight(p, h) {
    p.style.height = `${Math.round(h)}px`;
    p.style.top = `${Math.round(window.innerHeight - h)}px`;
}

/** Desktop: floating window at saved x/y/w/h. Mobile: bottom sheet with saved height. */
function applyGeometry() {
    const p = $id('stbs-panel');
    if (!p) return;
    const s = settings();
    const vw = window.innerWidth, vh = window.innerHeight;
    if (isMobile()) {
        p.classList.add('page');
        p.classList.remove('float', 'sheet');
        p.removeAttribute('style');
        return;
    }
    p.classList.add('float');
    p.classList.remove('sheet', 'page');
    const g = s.panel || { w: 400, h: Math.min(720, vh - 90), x: vw - 400 - 20, y: 60 };
    const w = Math.min(Math.max(300, g.w), vw - 16);
    const h = Math.min(Math.max(320, g.h), vh - 16);
    const x = Math.min(Math.max(8 - w + 120, g.x), vw - 120);
    const y = Math.min(Math.max(0, g.y), vh - 48);
    Object.assign(p.style, { left: `${x}px`, top: `${y}px`, right: 'auto', bottom: 'auto', width: `${w}px`, height: `${h}px` });
}

function onPanelPointerDown(e) {
    const grip = e.target.closest('[data-bmgrip]');
    if (grip && e.button <= 0) { startBmDrag(e, grip); return; }
    const handle = e.target.closest('[data-drag]');
    if (!handle || e.target.closest('[data-act]') || e.button > 0) return;
    const p = $id('stbs-panel');
    const mode = handle.dataset.drag;
    const mobile = isMobile();
    if (mobile) return;
    if (mode === 'sheet') return;
    e.preventDefault();
    const rect = p.getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY;
    p.classList.add('dragging');
    handle.setPointerCapture?.(e.pointerId);

    const move = (ev) => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (mobile) {
            const h = Math.min(window.innerHeight * 0.95, Math.max(80, rect.height - dy));
            setSheetHeight(p, h);
        } else if (mode === 'move') {
            p.style.left = `${Math.min(Math.max(8 - rect.width + 120, rect.left + dx), window.innerWidth - 120)}px`;
            p.style.top = `${Math.min(Math.max(0, rect.top + dy), window.innerHeight - 48)}px`;
        } else {
            p.style.width = `${Math.min(Math.max(300, rect.width + dx), window.innerWidth - rect.left - 8)}px`;
            p.style.height = `${Math.min(Math.max(320, rect.height + dy), window.innerHeight - rect.top - 8)}px`;
        }
    };
    const up = () => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
        handle.removeEventListener('pointercancel', up);
        p.classList.remove('dragging');
        const r = p.getBoundingClientRect();
        const s = settings();
        if (mobile) {
            const frac = r.height / window.innerHeight;
            if (frac < 0.25) { closePanel(); applyGeometry(); return; }
            s.sheetH = Math.min(0.95, Math.max(0.3, frac));
        } else {
            s.panel = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
        }
        saveSettings();
        applyGeometry();
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
}

function openPanel(tab) {
    if (!settings().enabled) { toastr.info(`${APP_NAME} 확장이 꺼져 있어요. 확장 설정에서 켜주세요.`); return; }
    buildPanel();
    if (tab && (TABS.some(t => t[0] === tab) || tab === 'trash')) ui.tab = tab;
    const p = $id('stbs-panel');
    placePanel();
    applyGeometry();
    if (isMobile()) {
        const dlg = $id('stbs-dialog');
        if (!dlg.open) { try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); } }
        const tc = $id('toast-container');
        if (tc) dlg.appendChild(tc);
    }
    if (!p.classList.contains('open')) {
        p.classList.add('anim');
        p.addEventListener('animationend', () => p.classList.remove('anim'), { once: true });
    }
    themed(p); // pick up the theme's current fonts/colours every time the panel opens
    p.style.zIndex = '';
    p.classList.add('open');
    document.body.classList.add('stbs-panel-open');
    renderPanel();
}

function closePanel() {
    $id('stbs-panel')?.classList.remove('open');
    document.body.classList.remove('stbs-panel-open');
    const dlg = $id('stbs-dialog');
    if (dlg?.open) dlg.close();
    const tc = $id('toast-container');
    if (tc && tc.parentElement !== document.body) document.body.appendChild(tc);
}

/** Where popups (memo, card, export) are attached: inside the mobile window when it is open. */
function overlayHost() {
    const dlg = $id('stbs-dialog');
    return dlg?.open ? dlg : document.body;
}

/**
 * Mobile: the panel lives inside a full-screen <dialog> (browser top layer), so no SillyTavern
 * layout, transform or z-index can hide it. Desktop: floating, movable window on <body>.
 */
function placePanel() {
    const p = $id('stbs-panel');
    if (!p) return;
    if (isMobile()) {
        let dlg = $id('stbs-dialog');
        if (!dlg) {
            dlg = document.createElement('dialog');
            dlg.id = 'stbs-dialog';
            dlg.addEventListener('close', () => {
                $id('stbs-panel')?.classList.remove('open');
                document.body.classList.remove('stbs-panel-open');
                const tc = $id('toast-container');
                if (tc && tc.parentElement !== document.body) document.body.appendChild(tc);
            });
            document.body.appendChild(dlg);
        }
        themed(dlg);
        if (p.parentElement !== dlg) dlg.appendChild(p);
    } else {
        const dlg = $id('stbs-dialog');
        if (dlg?.open) dlg.close();
        if (p.parentElement !== document.body) document.body.appendChild(p);
    }
}

/**
 * Desktop: the window you touched last comes to the front. Another extension's floating window
 * (e.g. 봇 테스터) sits just under ours by z-index, so tapping it would never bring it forward —
 * we step back below it instead, and come forward again when our panel is touched or reopened.
 */
function raiseOrLowerPanel(target) {
    const p = $id('stbs-panel');
    if (!p || !p.classList.contains('open') || isMobile() || !target?.closest) return;
    if (target.closest('#stbs-panel, #stbs-modal, #stbs-sel-pop')) { if (p.style.zIndex) p.style.zIndex = ''; return; }
    const ours = Number(getComputedStyle(p).zIndex) || 3010;
    for (let el = target; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
        const cs = getComputedStyle(el);
        if (cs.position !== 'fixed') continue;
        const z = Number(cs.zIndex);
        if (Number.isFinite(z) && z >= 1000 && z <= ours) p.style.zIndex = String(Math.max(1, z - 1));
        return;
    }
}

function togglePanel(tab) {
    if (panelOpen() && (!tab || tab === ui.tab)) closePanel(); else openPanel(tab);
}

window.addEventListener('resize', debounce(() => {
    const wasOpen = panelOpen();
    const before = $id('stbs-panel')?.parentElement?.id;
    placePanel();
    applyGeometry();
    const after = $id('stbs-panel')?.parentElement?.id;
    if (wasOpen && before !== after) openPanel();
}, 150));

function refreshPanel() {
    if (panelOpen()) renderPanel();
}

function renderPanel() {
    const body = $id('stbs-body');
    if (!body) return;
    document.querySelectorAll('#stbs-panel .stbs-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === ui.tab));
    // who you're reading with and how long the book is — the raw chat file name is hard to read
    $id('stbs-chatname').textContent = hasChat() ? (() => {
        const c = ctx();
        const who = c.groupId ? (c.groups?.find?.(x => x.id === c.groupId)?.name || '그룹 채팅') : (c.name2 || '');
        return clip([who, `메시지 ${(c.chat?.length || 0).toLocaleString()}개`].filter(Boolean).join(' · '), 40);
    })() : '오늘의 책을 펼쳐 주세요';
    $id('stbs-chatname').title = hasChat() ? ctx().getCurrentChatId() : '';
    if (!hasChat()) { body.innerHTML = emptyState('아직 펼친 책이 없어요', '채팅을 열면 여우가 함께 읽기 시작해요.'); return; }
    const scroll = body.scrollTop;
    const keepFocus = document.activeElement?.id === 'stbs-q';
    const keepLib = document.activeElement?.id === 'stbs-lib-q' ? document.activeElement.selectionStart : null;
    updateTrashBadge();
    $id('stbs-panel')?.classList.toggle('in-trash', ui.tab === 'trash');
    const daily = ['notes', 'toc', 'bookmarks', 'stats'].includes(ui.tab) && !(ui.tab === 'notes' && ui.scrap) ? dailyHtml() : '';
    // one wrapper (display: contents) → SillyTavern's own page observers check one new element, not hundreds
    body.innerHTML = '<div class="stbs-flow">' + daily + ({ toc: renderToc, bookmarks: renderBookmarks, notes: renderNotes, search: renderSearch, stats: renderStats, trash: renderTrash, library: renderLibrary }[ui.tab] || renderNotes)() + '</div>';
    if (scroll) body.scrollTop = scroll; // (setting 0 on a fresh list would only force an early layout)
    if (keepLib !== null) { const lq = $id('stbs-lib-q'); if (lq) { lq.focus(); lq.setSelectionRange(keepLib, keepLib); } }
    if (ui.tab === 'search') {
        const q = $id('stbs-q');
        if (keepFocus || !ui.q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    }
}

function metaLine(i, extra = '') {
    return `<div class="stbs-meta">${esc(speaker(i))} · #${i}${extra ? ' · ' + extra : ''}</div>`;
}

function groupByChapter(items, render) {
    const chapters = sortedChapters();
    let html = '';
    let last = null;
    for (const it of items) {
        const ch = chapterOf(it.mesId, chapters);
        if (chapters.length && ch.id !== last) {
            html += `<div class="stbs-group-head">${esc(chapterLabel(ch))}</div>`;
            last = ch.id;
        }
        html += render(it);
    }
    return html;
}

function renderToc() {
    const chat = ctx().chat;
    const chapters = sortedChapters();
    const d = data();
    const cpp = Math.max(100, Number(settings().charsPerPage) || 600);
    const entries = [];
    if (!chapters.length || chapters[0].mesId > 0) entries.push({ id: '__prologue', title: chapters.length ? '프롤로그' : '처음부터', mesId: 0, num: 0 });
    chapters.forEach((c, k) => entries.push({ ...c, num: k + 1 }));
    let html = reviewStrip('book') + `
        <div class="stbs-hint">메시지 <i class="fa-solid fa-ellipsis"></i> 메뉴의 <i class="fa-solid fa-book-open"></i> 버튼으로 원하는 위치에서 챕터를 시작할 수 있어요.</div>
        <div class="stbs-btn stbs-wide-btn stbs-ghost" data-act="chapter-last"><i class="fa-solid fa-plus"></i> 마지막 메시지에서 새 챕터</div>`;
    entries.forEach((e, k) => {
        const endId = (entries[k + 1]?.mesId ?? chat.length) - 1;
        let chars = 0;
        for (let j = e.mesId; j <= endId; j++) chars += plain(chat[j]?.mes).length;
        const bm = d.bookmarks.filter(b => b.mesId >= e.mesId && b.mesId <= endId).length;
        const nt = d.notes.filter(n => n.mesId >= e.mesId && n.mesId <= endId).length;
        const isReal = e.id !== '__prologue';
        html += `
        <div class="stbs-item stbs-toc" data-jump="${e.mesId}">
            <div class="stbs-toc-num">${e.num || '–'}</div>
            <div class="stbs-grow">
                <div class="stbs-item-title">${esc(e.title)}${e.rating ? ` ${starsHtml(e.rating, 'sm')}` : ''}</div>
                ${e.review ? `<div class="stbs-snippet stbs-ch-review">“${esc(e.review)}”</div>` : ''}
                <div class="stbs-meta">#${e.mesId}–#${Math.max(e.mesId, endId)} · 약 ${Math.max(1, Math.round(chars / cpp))}쪽${bm ? ` · 책갈피 ${bm}` : ''}${nt ? ` · 노트 ${nt}` : ''}</div>
            </div>
            ${isReal ? `<div class="stbs-actions">
                <div class="stbs-icon-btn fa-regular fa-image" data-act="chapter-card" data-id="${e.id}" title="챕터 요약 카드"></div>
                <div class="stbs-icon-btn fa-regular fa-star" data-act="rate" data-target="${e.id}" title="별점 · 한줄평"></div>
                <div class="stbs-icon-btn fa-solid fa-pen" data-act="chapter-rename" data-id="${e.id}" title="이름 바꾸기"></div>
                <div class="stbs-icon-btn fa-solid fa-trash-can" data-act="chapter-del" data-id="${e.id}" title="삭제"></div>
            </div>` : `<div class="stbs-actions"><div class="stbs-icon-btn fa-regular fa-image" data-act="chapter-card" data-id="__prologue" title="요약 카드"></div></div>`}
        </div>`;
    });
    return html;
}

function renderBookmarks() {
    const all = data().bookmarks;
    if (!all.length) return emptyState('아직 꽂아 둔 책갈피가 없어요', '메시지 <i class="fa-solid fa-ellipsis"></i> 메뉴의 <i class="fa-solid fa-book-bookmark"></i> 버튼으로 꽂을 수 있어요.');
    const mine = settings().bmSort === 'mine';
    if (mine) ensureBmOrder();
    const sorter = mine ? (a, b) => (a.order ?? 0) - (b.order ?? 0) : (a, b) => a.mesId - b.mesId;
    const item = (b) => {
        const text = plain(msg(b.mesId)?.mes);
        return `
        <div class="stbs-item stbs-bm-item ${mine ? 'can-drag' : ''}" data-jump="${b.mesId}" data-bm="${b.id}">
            ${mine ? '<span class="stbs-grip" data-bmgrip title="끌어서 순서 바꾸기"><i class="fa-solid fa-grip-vertical"></i></span>' : '<i class="fa-solid fa-bookmark stbs-bm-ico"></i>'}
            <div class="stbs-grow">
                <div class="stbs-item-title">${esc(b.label || clip(text, 40))}</div>
                ${b.label ? `<div class="stbs-snippet">${esc(clip(text, 120))}</div>` : ''}
                ${metaLine(b.mesId, fmtDate(b.created))}
            </div>
            <div class="stbs-actions">
                <div class="stbs-icon-btn fa-regular fa-folder" data-act="bm-folder" data-id="${b.id}" title="폴더에 넣기"></div>
                <div class="stbs-icon-btn fa-solid fa-pen" data-act="bm-rename" data-id="${b.id}" title="이름 바꾸기"></div>
                <div class="stbs-icon-btn fa-solid fa-trash-can" data-act="bm-del" data-id="${b.id}" title="삭제"></div>
            </div>
        </div>`;
    };
    const folders = bmFolders(all);
    let html = `<div class="stbs-row stbs-between stbs-wrap">
        <span class="stbs-count">책갈피 ${all.length}개${folders.length ? ` · 폴더 ${folders.length}개` : ''}</span>
        <div class="stbs-seg stbs-seg-sm"><button type="button" data-act="bm-sort" data-v="story" class="${mine ? '' : 'active'}">이야기 순</button><button type="button" data-act="bm-sort" data-v="mine" class="${mine ? 'active' : ''}">내 순서</button></div>
    </div>`;
    if (mine) html += '<div class="stbs-hint"><i class="fa-solid fa-grip-vertical"></i> 손잡이를 끌어 순서를 바꾸거나 다른 폴더로 옮겨요.</div>';
    if (!folders.length && !mine) return html + groupByChapter([...all].sort(sorter), item);
    const group = (name, list) => {
        const shut = name && ui.bmFold.has(name);
        return `<div class="stbs-bm-group ${shut ? 'shut' : ''}">
            ${name ? `<div class="stbs-bm-group-head" data-act="bm-fold" data-f="${esc(name)}"><i class="fa-solid ${shut ? 'fa-folder' : 'fa-folder-open'}"></i><b>${esc(name)}</b><span class="stbs-dim">${list.length}</span><i class="fa-solid fa-chevron-down stbs-fold-caret"></i></div>` : (folders.length ? '<div class="stbs-bm-group-head is-loose"><i class="fa-regular fa-file"></i><b>폴더 없음</b></div>' : '')}
            <div class="stbs-bm-list" data-folder="${esc(name)}">${shut ? '' : list.map(item).join('')}</div>
        </div>`;
    };
    for (const f of folders) html += group(f, all.filter(b => b.folder === f).sort(sorter));
    const loose = all.filter(b => !b.folder).sort(sorter);
    if (loose.length || mine) html += group('', loose);
    return html;
}

function noteCard(n, { inScrap = null } = {}) {
    const s = settings();
    const colorCss = n.color != null ? `style="--bar:${esc(s.colors[n.color])}"` : '';
    const other = !onItsSwipe(n);
    const stale = other ? `<span class="stbs-badge" title="이 메시지에서 지금 보이는 답변과 다른 답변에 칠했어요"><i class="fa-solid fa-shuffle"></i> ${n.swipe + 1}번째 답변</span>`
        : staleNotes.has(n.id) ? '<span class="stbs-badge">원문 변경됨</span>' : '';
    const quote = n.start != null
        ? `<div class="stbs-note-quote">${esc(noteText(n))}</div>${n.trans ? `<div class="stbs-note-trans">${esc(stripMarks(n.trans))}</div>` : ''}`
        : `<div class="stbs-note-quote stbs-whole"><span class="stbs-badge">메시지 전체</span> ${esc(clip(plain(msg(n.mesId)?.mes), 120))}</div>`;
    const sel = ui.selecting;
    const on = ui.selected.has(n.id);
    const inBooks = data().scrapbooks.filter(sb => sb.noteIds.includes(n.id));
    return `
    <div class="stbs-note ${n.color == null ? 'no-color' : ''} ${sel ? 'selecting' : ''} ${on ? 'picked' : ''}" ${colorCss} data-jump="${n.mesId}" data-note="${n.id}">
        ${sel ? `<span class="stbs-check ${on ? 'on' : ''}"><i class="fa-solid fa-check"></i></span>` : ''}
        ${quote}
        ${n.memo ? `<div class="stbs-note-memo">${memoHtml(n.memo)}</div>` : ''}
        <div class="stbs-note-foot">
            <div class="stbs-meta">${n.color != null && ownColorName(n.color) ? `<b class="stbs-color-name">${esc(ownColorName(n.color))}</b> · ` : ''}${esc(speaker(n.mesId))} · #${n.mesId} · ${fmtDate(n.updated)} ${stale}${!inScrap && inBooks.length ? ` <span class="stbs-badge">${esc(inBooks[0].emoji || '📒')} ${inBooks.length > 1 ? inBooks.length : esc(clip(inBooks[0].name, 8))}</span>` : ''}</div>
            ${sel ? '' : `<div class="stbs-actions">
                <div class="stbs-icon-btn fa-solid fa-pen" data-act="note-edit" data-id="${n.id}" title="메모 쓰기/수정"></div>
                <div class="stbs-icon-btn fa-solid fa-quote-left" data-act="note-card" data-id="${n.id}" title="명대사 카드"></div>
                ${inScrap
                    ? `<div class="stbs-icon-btn fa-solid fa-folder-minus" data-act="scrap-remove" data-id="${n.id}" title="스크랩북에서 빼기"></div>`
                    : `<div class="stbs-icon-btn fa-solid fa-trash-can" data-act="note-del" data-id="${n.id}" title="삭제"></div>`}
            </div>`}
        </div>
    </div>`;
}

function selectionBar() {
    if (!ui.selecting) return '';
    const n = ui.selected.size;
    return `<div class="stbs-selbar">
        <span class="stbs-selbar-count">${n ? `${n}개 골랐어요` : '노트를 눌러 골라요'}</span>
        <div class="stbs-btn ${n ? '' : 'disabled'}" data-act="sel-scrap"><i class="fa-solid fa-book-bookmark"></i> 스크랩북에 담기</div>
        <div class="stbs-btn stbs-primary ${n ? '' : 'disabled'}" data-act="sel-card"><i class="fa-solid fa-quote-left"></i> 카드 만들기</div>
        <div class="stbs-icon-btn fa-solid fa-xmark" data-act="sel-cancel" title="그만 고르기"></div>
    </div>`;
}

function renderScrapView(sb) {
    const notes = scrapNotes(sb);
    let html = `
        <div class="stbs-scrap-head">
            <div class="stbs-icon-btn fa-solid fa-chevron-left" data-act="scrap-back" title="모든 노트"></div>
            <span class="stbs-scrap-emoji big">${esc(sb.emoji || '📒')}</span>
            <div class="stbs-grow"><div class="stbs-scrap-title">${esc(sb.name)}</div><div class="stbs-meta">노트 ${notes.length}개 · ${fmtDate(sb.updated || sb.created)}</div></div>
            <div class="stbs-icon-btn fa-solid fa-pen" data-act="scrap-rename" data-id="${sb.id}" title="이름 바꾸기"></div>
            <div class="stbs-icon-btn fa-solid fa-trash-can" data-act="scrap-del" data-id="${sb.id}" title="스크랩북 삭제"></div>
        </div>`;
    if (!notes.length) return html + emptyState('아직 빈 스크랩북이에요', '모든 노트에서 <b>고르기</b>를 눌러 노트를 담아 보세요.');
    html += `<div class="stbs-btn stbs-wide-btn" data-act="scrap-card" data-id="${sb.id}"><i class="fa-solid fa-quote-left"></i> 이 스크랩북을 카드로</div>`;
    return html + notes.map(n => noteCard(n, { inScrap: sb })).join('');
}

function renderNotes() {
    const s = settings();
    const d = data();
    const all = d.notes;
    if (ui.scrap) {
        const sb = getScrap(ui.scrap);
        if (sb) return renderScrapView(sb);
        ui.scrap = null;
    }
    const counts = { all: all.length, none: all.filter(n => n.color == null).length, memo: all.filter(n => n.memo).length };
    s.colors.forEach((_, k) => { counts[k] = all.filter(n => n.color === k).length; });
    const f = ui.noteFilter;
    let list = all.filter(n => f === 'all' ? true : f === 'none' ? n.color == null : f === 'memo' ? !!n.memo : n.color === Number(f));
    if (ui.noteTag) list = list.filter(n => noteTags(n).includes(ui.noteTag));
    const tags = allTags(all);
    list = ui.noteSort === 'story'
        ? list.sort((a, b) => a.mesId - b.mesId || (a.start ?? -1) - (b.start ?? -1))
        : list.sort((a, b) => b.updated - a.updated);

    let html = reviewStrip('book', true);
    html += `<div class="stbs-shelf-head"><b>스크랩북</b>${d.scrapbooks.length ? `<span class="stbs-meta">${d.scrapbooks.length}권</span>` : ''}</div>
        <div class="stbs-shelf">
            ${d.scrapbooks.map(sb => `<div class="stbs-scrap-tile" data-act="scrap-open" data-id="${sb.id}"><span class="stbs-scrap-emoji">${esc(sb.emoji || '📒')}</span><b>${esc(sb.name)}</b><span class="stbs-meta">노트 ${scrapNotes(sb).length}</span></div>`).join('')}
            <div class="stbs-scrap-tile add" data-act="scrap-new"><i class="fa-solid fa-plus"></i><b>새 스크랩북</b></div>
        </div>`;

    const chip = (key, label) => `<div class="stbs-chip ${String(f) === String(key) ? 'active' : ''}" data-act="note-filter" data-f="${key}">${label}</div>`;
    html += `
        <div class="stbs-row stbs-wrap">
            ${chip('all', `전체 ${counts.all}`)}
            ${s.colors.map((c, k) => counts[k] ? chip(k, `<span class="stbs-swatch" style="background:${esc(c)}"></span>${ownColorName(k) ? `${esc(ownColorName(k))} ` : ''}${counts[k]}`) : '').join('')}
            ${counts.none ? chip('none', `메모만 ${counts.none}`) : ''}
            ${counts.memo ? chip('memo', `메모 있는 것 ${counts.memo}`) : ''}
            <div class="stbs-chip stbs-sort" data-act="note-sort"><i class="fa-solid fa-arrow-down-wide-short"></i> ${ui.noteSort === 'story' ? '이야기 순' : '최근 순'}</div>
            ${all.length ? `<div class="stbs-chip ${ui.selecting ? 'active' : ''}" data-act="sel-mode"><i class="fa-regular fa-square-check"></i> 고르기</div>` : ''}
        </div>
        ${tags.length ? `<div class="stbs-row stbs-wrap stbs-tag-row">${tags.slice(0, 24).map(([t, c]) => `<span class="stbs-tag ${ui.noteTag === t ? 'on' : ''}" data-act="note-tag" data-tag="${esc(t)}">#${esc(t)} <span class="stbs-dim">${c}</span></span>`).join('')}</div>` : ''}`;
    if (!all.length) {
        return html + emptyState('여우가 맛있는 문장을 기다려요', '채팅에서 문장이나 문단을 드래그해 보세요.<br>형광펜을 칠하거나, 형광펜 없이 메모만 남길 수도 있어요.');
    }
    if (!list.length) return html + emptyState('조건에 맞는 노트가 없어요', '', false) + selectionBar();
    return html + (ui.noteSort === 'story' ? groupByChapter(list, n => noteCard(n)) : list.map(n => noteCard(n)).join('')) + selectionBar();
}

function renderSearch() {
    const chapters = sortedChapters();
    let html = `
        <div class="stbs-search-bar">
            <i class="fa-solid fa-magnifying-glass stbs-search-ico"></i>
            <input id="stbs-q" type="search" placeholder="채팅에서 찾기…" value="${esc(ui.q)}" autocomplete="off">
        </div>
        <div class="stbs-row">
            <select id="stbs-scope" class="stbs-sel">
                <option value="all" ${ui.scope === 'all' ? 'selected' : ''}>모두</option>
                <option value="user" ${ui.scope === 'user' ? 'selected' : ''}>나</option>
                <option value="char" ${ui.scope === 'char' ? 'selected' : ''}>캐릭터</option>
                <option value="qr" ${ui.scope === 'qr' ? 'selected' : ''}>QR·코멘트</option>
            </select>
            <select id="stbs-hidscope" class="stbs-sel" title="숨김 표시한 메시지도 찾을지 골라요">
                <option value="all" ${hidScope() === 'all' ? 'selected' : ''}>숨김 포함</option>
                <option value="shown" ${hidScope() === 'shown' ? 'selected' : ''}>숨김 빼고</option>
                <option value="hidden" ${hidScope() === 'hidden' ? 'selected' : ''}>숨김만</option>
            </select>
            ${chapters.length ? `<select id="stbs-chscope" class="stbs-sel">
                <option value="all">모든 챕터</option>
                ${(chapters[0].mesId > 0 ? [{ id: '__prologue', title: '프롤로그' }] : []).concat(chapters.map((c, k) => ({ id: c.id, title: `${k + 1}장. ${c.title}` })))
                .map(c => `<option value="${c.id}" ${ui.chapterScope === c.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}
            </select>` : ''}
        </div>
        <div id="stbs-results"><div class="stbs-flow">${searchResults()}</div></div>`;
    return html;
}

function hidScope() {
    const v = settings().searchHidden;
    return v === 'shown' || v === 'hidden' ? v : 'all';
}

function searchResults() {
    const q = ui.q.trim().toLowerCase();
    const hs = hidScope();
    if (!q) {
        const nHidden = ctx().chat.filter(isHiddenMes).length;
        const sub = hs === 'hidden' ? '숨김 표시한 메시지에서만 찾아요.' : hs === 'shown' ? '숨김 표시한 메시지는 빼고 찾아요.' : '숨김 표시한 메시지까지 모두 찾아요.';
        return emptyState('무엇을 찾아볼까요?', `여우가 킁킁, 이 채팅 전체에서 찾아줄게요.<br>${sub}${nHidden ? ` <span class="stbs-dim">(숨긴 메시지 ${nHidden}개)</span>` : ''}`);
    }
    if (/^#[\p{L}\p{N}_]+$/u.test(q)) {
        // #tag: the notes carrying that tag
        const tag = q.slice(1);
        const hits = data().notes.filter(n => noteTags(n).some(t => t.toLowerCase() === tag)).sort((a, b) => a.mesId - b.mesId);
        if (!hits.length) return emptyState(`#${esc(tag)} 태그를 단 노트가 없어요`, '노트 메모에 #태그를 적으면 여기서 모아 볼 수 있어요.', false);
        return `<div class="stbs-count">#${esc(tag)} 태그 노트 ${hits.length}개</div>` + hits.map(n => noteCard(n)).join('');
    }
    const chat = ctx().chat;
    const chapters = sortedChapters();
    const LIMIT = 300;
    const out = [];
    let total = 0, hiddenHits = 0, qrHits = 0;
    for (let i = 0; i < chat.length; i++) {
        const m = chat[i];
        if (!m || isRealSystem(m)) continue;
        const hidden = isHiddenMes(m);
        if (hs === 'shown' && hidden) continue;
        if (hs === 'hidden' && !hidden) continue;
        const qr = isQrMes(m);
        if (ui.scope === 'user' && (!m.is_user || qr)) continue;
        if (ui.scope === 'char' && (m.is_user || qr)) continue;
        if (ui.scope === 'qr' && !qr) continue;
        if (ui.chapterScope !== 'all' && chapterOf(i, chapters).id !== ui.chapterScope) continue;
        const text = searchText(m.mes);
        const lower = text.toLowerCase();
        const idx = lower.indexOf(q);
        if (idx === -1) continue;
        const folded = foldedText(m.mes).includes(q);
        let hits = 0;
        for (let p = idx; p !== -1; p = lower.indexOf(q, p + q.length)) hits++;
        total += hits;
        if (hidden) hiddenHits++;
        if (qr) qrHits++;
        if (out.length >= LIMIT) continue;
        // up to three places in the message, each with a little text around it (nearby hits share one line)
        const spots = [];
        for (let p = idx; p !== -1 && spots.length < 3; p = lower.indexOf(q, p + q.length)) {
            const last = spots[spots.length - 1];
            if (last && p - last.to < 30) { last.hits.push(p); last.to = Math.min(text.length, p + q.length + 60); continue; }
            spots.push({ from: Math.max(0, p - 40), to: Math.min(text.length, p + q.length + 60), hits: [p] });
        }
        const snippet = (sp) => {
            let html = sp.from > 0 ? '…' : '', at = sp.from;
            for (const h of sp.hits) { html += esc(text.slice(at, h)) + `<mark class="stbs-find">${esc(text.slice(h, h + q.length))}</mark>`; at = h + q.length; }
            return html + esc(text.slice(at, sp.to)) + (sp.to < text.length ? '…' : '');
        };
        const shown = spots.reduce((a, sp) => a + sp.hits.length, 0);
        out.push(`
        <div class="stbs-item stbs-result ${hidden ? 'is-hidden' : ''}" data-jump="${i}">
            <div class="stbs-grow">
                ${hidden || qr || folded ? `<div class="stbs-badges">${hidden ? '<span class="stbs-badge stbs-hid-badge"><i class="fa-solid fa-eye-slash"></i> 숨김</span>' : ''}${qr ? `<span class="stbs-badge stbs-qr-badge"><i class="fa-solid fa-bolt"></i> ${m.extra.type === 'narrator' ? '내레이터' : 'QR·코멘트'}</span>` : ''}${folded ? '<span class="stbs-badge stbs-fold-badge"><i class="fa-solid fa-caret-down"></i> 접힌 내용</span>' : ''}</div>` : ''}
                ${spots.map(sp => `<div class="stbs-snippet">${snippet(sp)}</div>`).join('')}${hits > shown ? `<div class="stbs-dim stbs-more-hits">이 메시지에 ${hits - shown}번 더 있어요</div>` : ''}
                ${metaLine(i, `${chapters.length ? esc(chapterLabel(chapterOf(i, chapters))) : ''}${hits > 1 ? ` · ${hits}번` : ''}`)}
            </div>
        </div>`);
    }
    if (!out.length) {
        const tip = hs === 'hidden' ? '숨긴 메시지에는 없어요. 범위를 <b>숨김 포함</b>으로 바꿔 볼까요?'
            : hs === 'shown' ? '숨긴 메시지에 있을 수도 있어요. 범위를 <b>숨김 포함</b>으로 바꿔 볼까요?' : '다른 단어로 찾아볼까요?';
        return emptyState(`"${esc(ui.q)}" 결과가 없어요`, tip, false);
    }
    return `<div class="stbs-count">메시지 ${out.length}${out.length >= LIMIT ? '+' : ''}개${[hs === 'all' && hiddenHits ? `숨김 ${hiddenHits}` : '', ui.scope !== 'qr' && qrHits ? `QR ${qrHits}` : ''].filter(Boolean).map(t => ` <span class="stbs-dim">(${t})</span>`).join('')} · ${total}번 등장${out.length >= LIMIT ? ` <span class="stbs-dim">(처음 ${LIMIT}개만 표시)</span>` : ''}</div>` + out.join('');
}

/** Counting a long chat takes a moment: keep the result until the chat changes. */
let chatRev = 0;
const statsCache = { key: '', val: null };
function computeStats() {
    const c = ctx(), chat = c.chat || [];
    const key = `${c.getCurrentChatId?.()}|${chat.length}|${chatRev}|${settings().charsPerPage}|${sigAt(chat.length - 1)}|${data().chapters.map(x => x.mesId).join(',')}`;
    if (statsCache.key !== key) { statsCache.val = computeStatsNow(); statsCache.key = key; }
    return statsCache.val;
}
function computeStatsNow() {
    const chat = ctx().chat;
    const s = settings();
    const cpp = Math.max(100, Number(s.charsPerPage) || 600);
    const bySpeaker = new Map();
    const words = new Map();
    let chars = 0, count = 0, userChars = 0, longest = { i: -1, len: 0 };
    let first = null, last = null;
    chat.forEach((m, i) => {
        if (!m || m.is_system) return;
        const text = plain(m.mes);
        const len = text.length;
        count++;
        chars += len;
        if (m.is_user) userChars += len;
        const name = speaker(i) || (m.is_user ? '나' : '캐릭터');
        const sp = bySpeaker.get(name) || { name, chars: 0, msgs: 0, user: !!m.is_user };
        sp.chars += len; sp.msgs++;
        bySpeaker.set(name, sp);
        if (len > longest.len) longest = { i, len };
        const t = Date.parse(m.send_date);
        if (!isNaN(t)) { if (first === null || t < first) first = t; if (last === null || t > last) last = t; }
        for (const w of text.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []) {
            if (STOPWORDS.has(w) || /^\d+$/.test(w)) continue;
            words.set(w, (words.get(w) || 0) + 1);
        }
    });
    const topWords = [...words.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
    const chapters = sortedChapters();
    const chapterBars = [];
    if (chapters.length) {
        const entries = (chapters[0].mesId > 0 ? [{ title: '프롤로그', mesId: 0 }] : []).concat(chapters.map((c, k) => ({ title: `${k + 1}장. ${c.title}`, mesId: c.mesId })));
        entries.forEach((e, k) => {
            const end = entries[k + 1]?.mesId ?? chat.length;
            let c = 0;
            for (let j = e.mesId; j < end; j++) if (chat[j] && !chat[j].is_system) c += plain(chat[j].mes).length;
            chapterBars.push({ title: e.title, pages: c / cpp, mesId: e.mesId });
        });
    }
    return { count, chars, pages: chars / cpp, userChars, speakers: [...bySpeaker.values()].sort((a, b) => b.chars - a.chars), topWords, chapterBars, longest, first, last };
}

function renderStats() {
    const st = computeStats();
    const d = data();
    const hl = d.notes.filter(n => n.color != null).length;
    const fmt = (n) => Math.round(n).toLocaleString();
    const days = st.first && st.last ? Math.max(1, Math.round((st.last - st.first) / 86400000) + 1) : null;
    const tile = (v, l) => `<div class="stbs-tile"><b>${v}</b><span>${l}</span></div>`;
    const userPct = st.chars ? Math.round(st.userChars / st.chars * 100) : 0;
    const maxSp = st.speakers[0]?.chars || 1;
    const maxPg = Math.max(...st.chapterBars.map(c => c.pages), 0.01);
    let html = `
        <div class="stbs-hero">
            <div class="stbs-hero-text">
                <span class="stbs-eyebrow">여우가 냠냠 먹어치운 분량</span>
                <div class="stbs-book-pages">${fmt(Math.max(1, st.pages))}<span class="stbs-unit">쪽</span></div>
                <span class="stbs-meta">1쪽 = ${settings().charsPerPage}자 기준</span>
                ${d.review?.rating ? `<span class="stbs-hero-stars" data-act="rate" data-target="book">${starsHtml(d.review.rating)} ${d.review.text ? `<em>“${esc(clip(d.review.text, 26))}”</em>` : ''}</span>` : ''}
            </div>
            <span class="stbs-avatar lg">${FOX_SVG}</span>
        </div>
        <div class="stbs-btn stbs-wide-btn stbs-ghost" data-act="stats-card"><i class="fa-regular fa-image"></i> 이 기록을 카드로 만들기</div>
        <div class="stbs-tiles">
            ${tile(fmt(st.count), '메시지')}
            ${tile(fmt(st.chars), '글자')}
            ${tile(days ? `${days}일` : '–', '함께한 기간')}
            ${tile(d.chapters.length, '챕터')}
            ${tile(d.bookmarks.length, '책갈피')}
            ${tile(`${hl}<span class="stbs-dim"> / ${d.notes.length - hl}</span>`, '형광펜 / 메모')}
        </div>
        <div class="stbs-section">대사 비율</div>
        <div class="stbs-ratio"><div style="width:${userPct}%"></div></div>
        <div class="stbs-row stbs-between stbs-meta"><span>나 ${userPct}%</span><span>캐릭터 ${100 - userPct}%</span></div>`;
    if (st.speakers.length > 2 || st.speakers.length && !st.speakers.some(s => s.user)) {
        html += `<div class="stbs-section">화자별 분량</div>` + st.speakers.slice(0, 8).map(sp => `
            <div class="stbs-bar-row"><span class="stbs-bar-label">${esc(clip(sp.name, 12))}</span>
            <div class="stbs-bar"><div style="width:${sp.chars / maxSp * 100}%"></div></div><span class="stbs-bar-val">${sp.msgs}</span></div>`).join('');
    }
    if (st.chapterBars.length) {
        html += `<div class="stbs-section">챕터별 분량 (쪽)</div>` + st.chapterBars.map(c => `
            <div class="stbs-bar-row stbs-click" data-jump="${c.mesId}"><span class="stbs-bar-label">${esc(clip(c.title, 12))}</span>
            <div class="stbs-bar"><div style="width:${c.pages / maxPg * 100}%"></div></div><span class="stbs-bar-val">${c.pages < 1 ? c.pages.toFixed(1) : Math.round(c.pages)}</span></div>`).join('');
    }
    if (st.topWords.length) {
        html += `<div class="stbs-section">자주 나온 단어</div><div class="stbs-row stbs-wrap">` +
            st.topWords.map(([w, n], k) => `<div class="stbs-chip stbs-word" data-act="search-word" data-w="${esc(w)}"><b>${k + 1}</b> ${esc(w)} <span class="stbs-dim">${n}</span></div>`).join('') + '</div>';
    }
    if (st.longest.i >= 0) {
        html += `<div class="stbs-section">가장 긴 메시지</div>
            <div class="stbs-item" data-jump="${st.longest.i}"><div class="stbs-grow">
                <div class="stbs-snippet">${esc(clip(plain(msg(st.longest.i)?.mes), 100))}</div>
                ${metaLine(st.longest.i, `${fmt(st.longest.len)}자`)}
            </div></div>`;
    }
    return html;
}

const runSearch = debounce(() => {
    const r = $id('stbs-results');
    if (r) r.innerHTML = '<div class="stbs-flow">' + searchResults() + '</div>';
}, 250);

const runLibSearch = debounce(() => { if (ui.tab === 'library') renderPanel(); }, 250);

function onPanelInput(e) {
    const t = e.target;
    if (t.id === 'stbs-q') { ui.q = t.value; runSearch(); }
    else if (t.id === 'stbs-lib-q') { ui.libQ = t.value; runLibSearch(); }
    else if (t.id === 'stbs-scope' && e.type === 'change') { ui.scope = t.value; runSearch(); }
    else if (t.id === 'stbs-chscope' && e.type === 'change') { ui.chapterScope = t.value; runSearch(); }
    else if (t.id === 'stbs-hidscope' && e.type === 'change') { settings().searchHidden = t.value; saveSettings(); runSearch(); }
}

async function onPanelClick(e) {
    const tab = e.target.closest('[data-tab]');
    if (tab) { ui.tab = tab.dataset.tab; if (tab.dataset.tab !== 'notes') endSelecting(); $id('stbs-body').scrollTop = 0; renderPanel(); return; }
    // multi-select mode: tapping a note card toggles it
    if (ui.selecting && !e.target.closest('[data-act]')) {
        const card = e.target.closest('.stbs-note[data-note]');
        if (card) {
            const id = card.dataset.note;
            if (ui.selected.has(id)) ui.selected.delete(id); else ui.selected.add(id);
            renderPanel();
            return;
        }
    }
    const act = e.target.closest('[data-act]');
    if (act) {
        e.stopPropagation();
        const id = act.dataset.id;
        const d = data();
        switch (act.dataset.act) {
            case 'close': closePanel(); break;
            case 'export': openExport(); break;
            case 'trash': if (ui.tab !== 'trash') { ui.prevTab = ui.tab; ui.tab = 'trash'; endSelecting(); } else ui.tab = ui.prevTab || 'notes'; $id('stbs-body').scrollTop = 0; renderPanel(); break;
            case 'trash-back': ui.tab = ui.prevTab || 'notes'; renderPanel(); break;
            case 'trash-filter': ui.trashFilter = act.dataset.f; renderPanel(); break;
            case 'trash-restore': restoreTrash(id); break;
            case 'trash-erase': await eraseTrash(id); break;
            case 'trash-empty': await emptyTrash(); break;
            case 'trash-restore-all': restoreAllTrash(); break;
            case 'chapter-last': {
                const len = ctx().chat.length;
                if (len) await addChapter(len - 1);
                break;
            }
            case 'chapter-rename': await renameChapter(id); break;
            case 'chapter-del': await deleteChapter(id); break;
            case 'bm-rename': {
                const b = d.bookmarks.find(x => x.id === id);
                if (!b) break;
                const res = await ctx().Popup.show.input('🦊 책갈피 이름', '', b.label || '');
                if (res === null || res === false || res === undefined) break;
                b.label = String(res).trim();
                persist(); refreshPanel();
                break;
            }
            case 'bm-del': {
                const b = d.bookmarks.find(x => x.id === id);
                if (b) await toggleBookmark(b.mesId, false);
                break;
            }
            case 'note-filter': ui.noteFilter = act.dataset.f; renderPanel(); break;
            case 'note-tag': {
                const t = act.dataset.tag;
                if (ui.tab === 'library') { ui.libTag = ui.libTag === t ? '' : t; renderPanel(); break; }
                ui.noteTag = ui.tab === 'notes' && ui.noteTag === t ? '' : t;
                ui.tab = 'notes'; ui.scrap = null; renderPanel();
                break;
            }
            case 'daily-next': ui.dailyShift = (ui.dailyShift || 0) + 1; renderPanel(); break;
            case 'daily-hide': { const s2 = settings(); s2.dailyHidden = { ...(s2.dailyHidden || {}), [ctx().getCurrentChatId()]: todayKey() }; saveSettings(); renderPanel(); toastr.info('오늘의 문장은 내일 다시 보여 드릴게요.', '', { timeOut: 2200 }); break; }
            case 'chapter-card': openSummaryCard('chapter', id); break;
            case 'stats-card': openSummaryCard('stats'); break;
            case 'bm-sort': settings().bmSort = act.dataset.v; saveSettings(); renderPanel(); break;
            case 'bm-folder': { const b = d.bookmarks.find(x => x.id === id); if (b) await setBmFolder(b); break; }
            case 'bm-fold': { const f2 = act.dataset.f; if (ui.bmFold.has(f2)) ui.bmFold.delete(f2); else ui.bmFold.add(f2); renderPanel(); break; }
            case 'lib-refresh': loadLibrary(true); renderPanel(); break;
            case 'lib-kind': ui.libKind = act.dataset.k; renderPanel(); break;
            case 'lib-tag': ui.libTag = ui.libTag === act.dataset.tag ? '' : act.dataset.tag; renderPanel(); break;
            case 'lib-toggle': {
                ui.libOpen ||= new Map();
                const el = act.closest('.stbs-lib-chat');
                ui.libOpen.set(act.dataset.chat, !el?.classList.contains('open'));
                renderPanel();
                break;
            }
            case 'lib-open': openChatAndJump(act.dataset.chat, Number(act.dataset.mes), act.dataset.nid || null); break;
            case 'note-sort': ui.noteSort = ui.noteSort === 'story' ? 'recent' : 'story'; renderPanel(); break;
            case 'note-edit': { const n = getNote(id); if (n) openMemoEditor({ note: n }); break; }
            case 'note-card': { const n = getNote(id); if (n) openCard({ note: n }); break; }
            case 'note-del': await deleteNote(id); break;
            case 'search-word': ui.q = act.dataset.w; ui.tab = 'search'; renderPanel(); break;
            case 'rate': openRatingEditor(act.dataset.target); break;
            case 'scrap-open': ui.scrap = id; endSelecting(); $id('stbs-body').scrollTop = 0; renderPanel(); break;
            case 'scrap-back': ui.scrap = null; renderPanel(); break;
            case 'scrap-new': openScrapEditor(); break;
            case 'scrap-rename': { const sb = getScrap(id); if (sb) openScrapEditor({ scrap: sb }); break; }
            case 'scrap-del': await deleteScrap(id); break;
            case 'scrap-card': { const sb = getScrap(id); if (sb) openCardChoice(scrapNotes(sb), sb.name); break; }
            case 'scrap-remove': {
                const sb = getScrap(ui.scrap);
                if (sb) { sb.noteIds = sb.noteIds.filter(x => x !== id); sb.updated = Date.now(); persist(); renderPanel(); }
                break;
            }
            case 'sel-mode': if (ui.selecting) endSelecting(); else ui.selecting = true; renderPanel(); break;
            case 'sel-cancel': endSelecting(); renderPanel(); break;
            case 'sel-scrap': if (ui.selected.size) openScrapPicker([...ui.selected]); break;
            case 'sel-card': {
                if (!ui.selected.size) break;
                const order = new Map(d.notes.map((n, k) => [n.id, k]));
                const picked = d.notes.filter(n => ui.selected.has(n.id)).sort((a, b) => a.mesId - b.mesId || (a.start ?? -1) - (b.start ?? -1) || order.get(a.id) - order.get(b.id));
                openCardChoice(picked);
                break;
            }
        }
        return;
    }
    if (e.target.closest('[data-bmgrip]')) return; // end of a drag, not a tap on the bookmark
    const jump = e.target.closest('[data-jump]');
    if (jump) {
        const i = Number(jump.dataset.jump), noteId = jump.dataset.note || null, q = ui.tab === 'search' ? ui.q : '';
        if (settings().farReader && isFar(i)) openReader(i, { noteId, query: q });
        else jumpTo(i, noteId, q);
    }
}

// ---------------------------------------------------------------- many cards at once (v1.15)

/** Everything a card needs to know about one message (and the note on it, if any). */
function cardBase(mesId, note = null) {
    const s = settings(), c = ctx();
    return {
        title: c.groupId ? (c.groups?.find?.(x => x.id === c.groupId)?.name || c.name2 || '') : (c.name2 || ''),
        page: mesId != null ? pageOf(mesId) : '',
        time: mesId != null ? mesTime(mesId) : '',
        date: mesDate(mesId),
        hl: s.colors[note?.color ?? 0] || s.colors[0] || '#ffe066',
        who: speaker(mesId),
        chapter: sortedChapters().length ? chapterLabel(chapterOf(mesId)) : '',
    };
}
async function cardAssets(mesId) {
    const u = avatarUrls(mesId);
    const [thumb, full] = await Promise.all([loadCardImage(u.thumb), loadCardImage(u.full)]);
    return { thumb, full };
}

/** "1 / 5" on cards saved as a set, where each design has room for it. */
function drawSeriesMark(g, W, H, layout, t, k, n) {
    const s = `${k} / ${n}`;
    g.save();
    g.font = `600 24px ${pageFonts().uiFont}, sans-serif`;
    g.textBaseline = 'middle';
    const w = g.measureText(s).width + 30, h = 42;
    let x = W - 64 - w, y = 64;
    if (layout === 'page') { x = 120; y = H - 96 - h / 2 - 8; }
    if (layout === 'letter') { x = W - 64 - 74 - w; y = H - 64 - 44 - h + 12; }
    if (layout === 'minimal') { x = W - 46 - 40 - w; y = 46 + 40; }
    if (layout === 'chat') { x = W - 110 - w; y = 132 / 2 - h / 2; }
    if (layout === 'subtitle') { x = W - 120 - w; y = Math.round(H * 0.075) / 2 - h / 2; }
    if (layout === 'receipt') { x = (W - w) / 2; y = 18; }
    if (layout === 'ticket') { y = 34; }
    const onColour = ['subtitle', 'cover', 'ticket', 'lock', 'glass'].includes(layout);
    const dark = t.dark || t.darkBg || onColour;
    g.fillStyle = dark ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.07)';
    roundPath(g, x, y, w, h, h / 2); g.fill();
    g.fillStyle = onColour ? '#f2f2f2' : (t.sub || '#888');
    g.fillText(s, x + 15, y + h / 2 + 1);
    g.restore();
}

/** Picked notes / a scrapbook: one card with everything, or one card per note. */
function openCardChoice(notes, name = '') {
    if (!notes.length) return;
    if (notes.length === 1) { openCard({ note: notes[0] }); return; }
    const body = openModal('카드로 만들기', `
        <div class="stbs-choice">
            <button type="button" class="stbs-choice-btn" data-pick="one"><i class="fa-regular fa-square"></i><b>한 장에 모으기</b><span>노트 ${notes.length}개를 카드 한 장에 이어서 담아요</span></button>
            <button type="button" class="stbs-choice-btn" data-pick="many"><i class="fa-regular fa-clone"></i><b>여러 장으로</b><span>노트마다 한 장씩, 같은 디자인으로 ${notes.length}장을 만들어요</span></button>
        </div>`);
    body.addEventListener('click', (e) => {
        const b = e.target.closest('[data-pick]');
        if (!b) return;
        closeModal();
        if (b.dataset.pick === 'one') cardFromNotes(notes); else openCardSeries(notes, name);
    });
}

function openCardSeries(notes, name = '') {
    const s = settings();
    let layout = cardLayoutOf(s);
    if (layout === 'commu') layout = 'underline';
    const items = notes.map(n => ({ n, info: { ...cardBase(n.mesId, n), text: noteText(n), trans: n.trans || '', seed: parseInt(hash(noteText(n)).slice(0, 6), 36) || 7 }, assets: {} }));
    let cur = 0;
    const layouts = Object.entries(CARD_LAYOUTS).filter(([k]) => k !== 'commu');
    cardStyleOf(s); cardCustomOf(s);
    const tabs = ['design', 'look', 'show', 'notes', 'mask'];
    const tab0 = tabs.includes(s.cardTab) ? s.cardTab : 'design';
    const body = openModal(`카드 ${notes.length}장`, `
        <div class="stbs-cx">
            <div class="stbs-cx-view stbs-cx-series">
                <div class="stbs-cx-stage"><canvas id="stbs-card-canvas"></canvas></div>
                <div class="stbs-series-nav">
                    <button type="button" data-step="-1" title="앞 장" aria-label="앞 장"><i class="fa-solid fa-chevron-left"></i></button>
                    <span id="stbs-series-at">1 / ${notes.length}</span>
                    <button type="button" data-step="1" title="다음 장" aria-label="다음 장"><i class="fa-solid fa-chevron-right"></i></button>
                </div>
            </div>
            <div class="stbs-cx-side has-tabs">
                ${cxTabsHtml(tabs, tab0)}
                <div class="stbs-cx-panes">
                ${cxPane('design', tab0, `<div class="stbs-hint stbs-cx-note">디자인은 모든 장에 똑같이 들어가요.</div>${designPaneHtml(s, layout, layouts)}`)}
                ${cxPane('look', tab0, lookPaneHtml(s))}
                ${cxPane('show', tab0, `<section class="stbs-cx-sec">
                    <div class="stbs-cx-h">카드에 넣을 것</div>
                    <div class="stbs-cx-checks">${[...CARD_SHOW, ['count', `장 번호 (1 / ${notes.length})`]].map(([k, n]) => `<button type="button" class="stbs-cx-check ${(k === 'count' ? s.cardShow.count !== false : s.cardShow[k]) ? 'on' : ''}" data-show="${k}"><i class="fa-solid fa-check"></i>${n}</button>`).join('')}</div>
                </section>`)}
                ${cxPane('notes', tab0, `<section class="stbs-cx-sec">
                    <div class="stbs-cx-h">들어갈 노트 <span class="stbs-dim">누르면 그 장을 보여줘요</span></div>
                    <ol class="stbs-series-list">${items.map((it, k) => `<li data-goto="${k}" class="${k === 0 ? 'on' : ''}"><span>${esc(clip(it.info.text.replace(/\s+/g, ' '), 46))}</span></li>`).join('')}</ol>
                    <div class="stbs-hint">문장을 고치려면 카드를 한 장씩 만들어 주세요. 여기서는 디자인만 맞춰요.</div>
                </section>`)}
                ${cxPane('mask', tab0, maskSectionHtml())}
                </div>
            </div>
            <div class="stbs-cx-foot">
                ${navigator.canShare ? '<div class="stbs-btn" id="stbs-series-share"><i class="fa-solid fa-share-nodes"></i> 공유</div>' : ''}
                <div class="stbs-btn stbs-primary" id="stbs-series-save"><i class="fa-solid fa-download"></i> ${notes.length}장 모두 저장</div>
            </div>
        </div>`, { wide: 'x' });
    const canvas = body.querySelector('#stbs-card-canvas');
    const tint = (k) => s.cardTints[k] ?? 0;
    const infoAt = (k) => ({ ...items[k].info, transMode: s.cardTransMode === 'inter' ? 'inter' : 'block', show: s.cardShow, style: s.cardStyle, custom: s.cardCustom, photo: s.cardPhoto, series: s.cardShow.count !== false ? { k: k + 1, n: items.length } : null });
    const draw = (cv, k, lay = layout, ratio = s.cardRatio) => drawCard(cv, infoAt(k), lay, tint(lay), ratio, items[k].assets);
    const redraw = () => {
        draw(canvas, cur);
        canvas.style.setProperty('aspect-ratio', `${canvas.width} / ${canvas.height}`);
        body.querySelector('.stbs-cx-view')?.classList.toggle('tall', canvas.height > 2000);
        body.querySelector('#stbs-series-at').textContent = `${cur + 1} / ${items.length}`;
        body.querySelectorAll('[data-goto]').forEach(li => li.classList.toggle('on', Number(li.dataset.goto) === cur));
        prepSoon();
    };
    let assetsVer = 0;
    const thumbs = thumbPainter(body, () => (tc) => { const k = tc.dataset.thumb; drawCard(tc, infoAt(cur), k, tint(k), '4:5', items[cur].assets, 0.2); });
    const drawThumbs = thumbs.now;
    let customBox = () => { };
    const renderTints = () => { body.querySelector('#stbs-cx-tints').innerHTML = tintChipsHtml(layout, tint(layout)); customBox(); };
    body.addEventListener('click', (e) => {
        const st = e.target.closest('[data-step]');
        if (st) { cur = (cur + Number(st.dataset.step) + items.length) % items.length; redraw(); return; }
        const go = e.target.closest('[data-goto]');
        if (go) { cur = Number(go.dataset.goto); redraw(); return; }
        const lay = e.target.closest('[data-layout]');
        if (lay) { layout = lay.dataset.layout; s.cardLayout = layout; saveSettings(); body.querySelectorAll('[data-layout]').forEach(x => x.classList.toggle('active', x === lay)); renderTints(); redraw(); return; }
        const tn = e.target.closest('[data-tint]');
        if (tn) { s.cardTints[layout] = Number(tn.dataset.tint); saveSettings(); renderTints(); redraw(); drawThumbs(); return; }
        const ra = e.target.closest('[data-ratio]');
        if (ra) { s.cardRatio = ra.dataset.ratio; saveSettings(); body.querySelectorAll('[data-ratio]').forEach(x => x.classList.toggle('active', x === ra)); redraw(); return; }
        const sh = e.target.closest('[data-show]');
        if (sh) {
            const k = sh.dataset.show;
            s.cardShow[k] = k === 'count' ? s.cardShow.count === false : !s.cardShow[k];
            if (k === 'fox') s.cardFox = s.cardShow.fox;
            saveSettings(); sh.classList.toggle('on', k === 'count' ? s.cardShow.count !== false : !!s.cardShow[k]);
            redraw(); drawThumbs();
        }
    });
    const blobs = async () => {
        const out = [];
        const cv = document.createElement('canvas');
        for (let k = 0; k < items.length; k++) {
            draw(cv, k);
            out.push(await new Promise(r => cv.toBlob(r, 'image/png')));
        }
        return out;
    };
    const base = safeFileName(name || `명대사_${fmtDate(Date.now())}`);
    const fileName = (k) => `${base}_${String(k + 1).padStart(2, '0')}.png`;
    body.querySelector('#stbs-series-save').addEventListener('click', async () => {
        const list = await blobs();
        // one download after another — browsers drop downloads that start in the same moment
        for (let k = 0; k < list.length; k++) { if (list[k]) download(fileName(k), list[k]); await sleep(350); }
        const failed = list.filter(b => !b).length;
        if (failed) toastr.warning(`카드 ${list.length}장 중 ${failed}장은 그림을 만들지 못했어요. 글이 아주 긴 카드는 크기를 바꿔 다시 저장해 보세요.`, '', { timeOut: 6000 });
        else toastr.success(`🦊 카드 ${list.length}장을 저장했어요.`);
    });
    // 공유: iPhone Safari only opens the share sheet right inside the tap. Drawing every card takes longer
    // than that, so the cards are made ahead (quietly, once the design stops changing) and the tap only hands them over.
    let ready = null, prepGen = 0;
    const cardsKey = () => JSON.stringify([layout, tint(layout), s.cardRatio, s.cardShow, s.cardStyle, s.cardCustom, s.cardTransMode,
        currentMasks(), maskStyles(), s.cardMaskTape, s.cardMaskColor, currentSwaps(), assetsVer]);
    const prepare = async () => {
        const key = cardsKey();
        if (ready?.key === key) return ready.list;
        const gen = ++prepGen;
        const list = await blobs();
        if (gen === prepGen && key === cardsKey()) ready = { key, list };
        return list;
    };
    const prepSoon = debounce(() => { if (canvas.isConnected && body.querySelector('#stbs-series-share')) prepare(); }, 1200);
    const shareNow = (list) => {
        const files = list.map((b, k) => b && new File([b], fileName(k), { type: 'image/png' })).filter(Boolean);
        if (files.length < list.length) toastr.warning(`카드 ${list.length - files.length}장은 그림을 만들지 못해서 빼고 보낼게요.`);
        if (!files.length) return Promise.resolve();
        if (!navigator.canShare?.({ files })) return Promise.reject(Object.assign(new Error('no'), { name: 'NotSupported' }));
        return navigator.share({ files });
    };
    const shareFail = (err) => {
        if (err?.name === 'AbortError') return;                                   // the user closed the share sheet
        if (err?.name === 'NotAllowedError') toastr.info('카드 준비가 끝났어요. 공유를 한 번 더 눌러 주세요.', '', { timeOut: 5000 });
        else toastr.warning('이 브라우저에서는 여러 장 공유가 안 돼요. 모두 저장을 써 주세요.');
    };
    body.querySelector('#stbs-series-share')?.addEventListener('click', async () => {
        if (ready?.key === cardsKey()) { shareNow(ready.list).catch(shareFail); return; }   // ready: straight to the share sheet
        const busy = toastr.info('공유할 카드를 준비하는 중이에요…', '', { timeOut: 0, extendedTimeOut: 0 });
        let list;
        try { list = await prepare(); } finally { toastr.clear(busy); }
        shareNow(list).catch(shareFail);
    });
    bindMaskSection(body, () => { redraw(); drawThumbs(); });
    bindCxTabs(body);
    const thumbsSoon = thumbs.soon;
    const redrawSoon = debounce(redraw, 100);
    customBox = bindCustomColors(body, s, () => layout, () => { redrawSoon(); thumbsSoon(); });
    bindLookPane(body, s, (fast) => { if (fast) redrawSoon(); else redraw(); thumbsSoon(); });
    bindPhoto(body, s, (fast) => { if (fast) redrawSoon(); else redraw(); thumbsSoon(); });
    bindFavs(body, s, layouts);
    renderTints();
    redraw();
    Promise.all([loadFoxImage(), document.fonts?.ready?.catch?.(() => { }), ...items.map(it => cardAssets(it.n.mesId).then(a => { it.assets = a; }))])
        .then(() => { if (canvas.isConnected) { assetsVer++; clearTextCaches(); redraw(); drawThumbs(); } });
    setTimeout(drawThumbs, 60);
}

// ---------------------------------------------------------------- chapter summary card & reading record card (v1.15)

const SUMMARY_TINTS = [
    { name: '미색', bg: '#f4eee1', fg: '#2f2a22', sub: '#857a68', box: '#fbf7ee', line: '#e2d8c5', star: '#e8a33d', accent: '#c8642e' },
    { name: '여우', bg: '#e8743b', fg: '#2a1408', sub: '#5e2a10', box: '#f08a55', line: '#f3a072', star: '#fff1e4', accent: '#fff1e4' },
    { name: '밤', bg: '#1d1f26', fg: '#eceef3', sub: '#9097a6', box: '#262934', line: '#333746', star: '#f2cf6c', accent: '#f29a66', dark: true },
];

function starShape(g, cx, cy, r) {
    g.beginPath();
    for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r;
        g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.closePath();
}
function drawStars(g, x, cy, r, n, on, off) {
    for (let k = 0; k < 5; k++) { g.fillStyle = k < n ? on : off; starShape(g, x + r + k * r * 2.3, cy, r); g.fill(); }
    return x + 5 * r * 2.3;
}

function drawSummary(canvas, S, tintIdx = 0, ratio = '4:5', A = {}) {
    const rules = activeSwaps();
    if (rules.length) {
        const sw = (v) => typeof v === 'string' ? swapText(v, rules) : v;
        S = { ...S, title: sw(S.title), heading: sw(S.heading), kicker: sw(S.kicker), review: sw(S.review), opening: sw(S.opening), openingWho: sw(S.openingWho),
            lines: Array.isArray(S.lines) ? S.lines.map(x => ({ ...x, text: sw(x.text), who: sw(x.who) })) : S.lines };
    }
    const t = SUMMARY_TINTS[tintIdx] || SUMMARY_TINTS[0];
    const W = canvas.width = 1080, H = canvas.height = CARD_RATIOS[ratio] || 1350;
    const g = canvas.getContext('2d');
    armMasks(g);
    const seen = [JSON.stringify(S)];
    const f = pageFonts(), ui = hanStack(`${f.uiFont}, sans-serif`, seen), read = hanStack(`${f.readFont}, sans-serif`, seen);
    const M = 92, maxW = W - M * 2;
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    g.textBaseline = 'alphabetic';
    const off = t.dark ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.12)';
    // who this book is with
    let y = M;
    const showAv = S.show.avatar && A.thumb;
    if (showAv) {
        g.save(); g.beginPath(); g.arc(M + 36, y + 36, 36, 0, Math.PI * 2); g.clip(); coverImage(g, A.thumb, M, y, 72, 72); g.restore();
    }
    const hx = showAv ? M + 92 : M;
    g.fillStyle = t.fg; g.font = `700 32px ${ui}`; if (S.show.title !== false) g.fillText(fitText(g, S.title || '', W - hx - M), hx, y + 32);
    g.fillStyle = t.sub; g.font = `26px ${ui}`; g.fillText(fitText(g, S.kicker, W - hx - M), hx, y + 68);
    y += 72 + 70;

    if (S.kind === 'chapter') {
        g.fillStyle = t.fg; g.font = `800 64px ${ui}`;
        const tl = wrapLines(g, S.heading, maxW).filter(Boolean).slice(0, 2);
        tl.forEach((l, k) => g.fillText(k === 1 && wrapLines(g, S.heading, maxW).filter(Boolean).length > 2 ? fitText(g, l + '…', maxW) : l, M, y + 56 + k * 78));
        y += 56 + (tl.length - 1) * 78 + 40;
        if (S.rating) { drawStars(g, M, y + 20, 20, S.rating, t.star, off); y += 64; }
        if (S.review) {
            g.fillStyle = t.fg; g.font = `500 34px ${read}`;
            const rl = wrapLines(g, `“${S.review}”`, maxW).filter(Boolean).slice(0, 2);
            rl.forEach((l, k) => g.fillText(l, M, y + 34 + k * 52));
            y += 34 + (rl.length - 1) * 52 + 40;
        }
        // the chapter's best lines — one text size for all of them, each box as tall as its text
        const foot = 120;
        const lines = S.lines.slice(0, 3);
        const quotes = lines.length ? lines : (S.opening ? [{ text: S.opening, who: S.openingWho, color: null }] : []);
        if (quotes.length) {
            g.fillStyle = t.sub; g.font = `600 26px ${ui}`; g.fillText(lines.length ? '이 장의 문장' : '이 장은 이렇게 시작해요', M, y + 30); y += 56;
            const avail = H - M - foot - y - (quotes.length - 1) * 18;
            const font = (fs) => `${fs}px ${read}`;
            const PADV = 26, WHO = 40, inner = maxW - 70;
            let size = 34, laid;
            for (; size >= 20; size -= 2) {
                laid = quotes.map(q => fitQuote(g, { main: q.text, font, maxW: inner, avail: 1e6, max: size, min: size, lh: 1.55 }));
                if (laid.reduce((a, m) => a + m.total + PADV * 2 + WHO, 0) <= avail) break;
            }
            // still too tall at the smallest size: cut each quote to its share
            const share = avail / quotes.length;
            quotes.forEach((q, k) => {
                let m = laid[k];
                if (m.total + PADV * 2 + WHO > share && laid.reduce((a, x) => a + x.total + PADV * 2 + WHO, 0) > avail) m = fitQuote(g, { main: q.text, font, maxW: inner, avail: share - PADV * 2 - WHO, max: size, min: size, lh: 1.55 });
                const box = m.total + PADV * 2 + WHO;
                g.fillStyle = t.box; roundPath(g, M, y, maxW, box, 20); g.fill();
                g.fillStyle = q.color || t.accent; roundPath(g, M, y + 18, 7, box - 36, 4); g.fill();
                drawLaid(g, m, { x: M + 36, y: y + PADV, w: inner, color: t.fg, subColor: t.sub, font });
                g.fillStyle = t.sub; g.font = `22px ${ui}`; if (S.show.who !== false) g.fillText(fitText(g, q.who || '', inner), M + 36, y + box - PADV + 2);
                y += box + 18;
            });
        }
    } else {
        // reading record: the pages the fox ate, big
        g.fillStyle = t.sub; g.font = `600 28px ${ui}`; g.fillText('여우가 냠냠 먹어치운 분량', M, y + 28);
        g.fillStyle = t.fg; g.font = `800 168px ${ui}`;
        const num = Math.max(1, Math.round(S.pages)).toLocaleString();
        g.fillText(num, M - 6, y + 200);
        const nw = g.measureText(num).width;
        g.font = `700 52px ${ui}`; g.fillText('쪽', M + nw + 12, y + 200);
        y += 250;
        const tiles = S.tiles;
        const tw = (maxW - 18) / 2, th = 128;
        tiles.forEach(([v, l], k) => {
            const tx = M + (k % 2) * (tw + 18), ty = y + Math.floor(k / 2) * (th + 18);
            g.fillStyle = t.box; roundPath(g, tx, ty, tw, th, 22); g.fill();
            g.fillStyle = t.fg; g.font = `800 48px ${ui}`; g.fillText(fitText(g, v, tw - 52), tx + 28, ty + 64);
            g.fillStyle = t.sub; g.font = `26px ${ui}`; g.fillText(l, tx + 28, ty + 104);
        });
        y += Math.ceil(tiles.length / 2) * (th + 18) + 36;
        if (S.words.length && y < H - 380) {
            g.fillStyle = t.sub; g.font = `600 26px ${ui}`; g.fillText('자주 나온 단어', M, y + 26); y += 50;
            let wx = M;
            g.font = `600 30px ${ui}`;
            for (const w of S.words) {
                const ww = g.measureText(w).width + 44;
                if (wx + ww > W - M) break;
                g.fillStyle = t.box; roundPath(g, wx, y, ww, 58, 29); g.fill();
                g.fillStyle = t.fg; g.fillText(w, wx + 22, y + 40);
                wx += ww + 12;
            }
            y += 58 + 40;
        }
        if ((S.rating || S.review) && y < H - 220) {
            if (S.rating) { drawStars(g, M, y + 20, 18, S.rating, t.star, off); y += 56; }
            if (S.review) { g.fillStyle = t.fg; g.font = `500 32px ${read}`; g.fillText(fitText(g, `“${S.review}”`, maxW), M, y + 30); }
        }
    }
    // footer
    g.fillStyle = t.sub; g.font = `24px ${ui}`;
    g.fillText(fitText(g, S.footer || '', maxW - 100), M, H - M + 6);
    if (S.show.fox) foxStamp(g, W - M - 30, H - M - 4, 34, t.dark ? null : t.accent);
}

/** Which lines stand for a chapter: ones with a memo first, then the rest in story order. */
function chapterLines(from, to) {
    const s = settings();
    const notes = data().notes.filter(n => n.mesId >= from && n.mesId <= to && n.start != null);
    const scored = notes.map((n, k) => ({ n, k, score: (n.memo ? 2 : 0) + (n.color != null ? 1 : 0) }));
    scored.sort((a, b) => b.score - a.score || a.n.mesId - b.n.mesId || a.k - b.k);
    return scored.map(({ n }) => ({ id: n.id, text: noteText(n), who: speaker(n.mesId), color: n.color != null ? s.colors[n.color] : null, mesId: n.mesId }));
}

function chapterRange(id) {
    const chat = ctx().chat || [];
    const chapters = sortedChapters();
    if (id === '__prologue') return { title: chapters.length ? '프롤로그' : '처음부터', num: 0, from: 0, to: (chapters[0]?.mesId ?? chat.length) - 1, ch: null };
    const k = chapters.findIndex(c => c.id === id);
    if (k < 0) return null;
    return { title: chapters[k].title, num: k + 1, from: chapters[k].mesId, to: (chapters[k + 1]?.mesId ?? chat.length) - 1, ch: chapters[k] };
}

function openSummaryCard(kind, chapterId = null) {
    const s = settings();
    s.summaryTint ??= 0;
    let ratio = CARD_RATIOS[s.cardRatio] ? s.cardRatio : '4:5';   // 요약 카드는 고정 크기만
    const show = { avatar: s.cardShow?.avatar !== false, fox: s.cardFox !== false, title: s.cardShow?.title !== false, who: s.cardShow?.who !== false };
    const c = ctx();
    const title = c.groupId ? (c.groups?.find?.(x => x.id === c.groupId)?.name || '') : (c.name2 || '');
    const cpp = Math.max(100, Number(s.charsPerPage) || 600);
    let S, picks = [], all = [];
    if (kind === 'chapter') {
        const r = chapterRange(chapterId);
        if (!r) return;
        all = chapterLines(r.from, r.to);
        picks = all.slice(0, 3).map(x => x.id);
        let chars = 0; for (let j = r.from; j <= r.to; j++) chars += plain(c.chat[j]?.mes).length;
        const p0 = pageOf(r.from), p1 = pageOf(Math.max(r.from, r.to));
        S = { kind, title, kicker: r.num ? `${r.num}장` : r.title, heading: r.num ? r.title : r.title, rating: Number(r.ch?.rating) || 0, review: r.ch?.review || '',
            footer: `p. ${Math.max(1, p0)}–${Math.max(1, p1)} · 약 ${Math.max(1, Math.round(chars / cpp))}쪽 · #${r.from}–#${Math.max(r.from, r.to)}`, show, lines: [] };
        // no highlighted lines in this chapter: show how it begins instead
        const first = (() => { for (let j = r.from; j <= r.to; j++) { const m = c.chat[j]; if (m && !m.is_system && plain(m.mes).trim()) return j; } return -1; })();
        if (first >= 0) { S.opening = clip(plainKeep(c.chat[first].mes), 220); S.openingWho = speaker(first); }
    } else {
        const st = computeStats(), d = data();
        const days = st.first && st.last ? Math.max(1, Math.round((st.last - st.first) / 86400000) + 1) : null;
        S = { kind, title, kicker: '함께 읽은 기록', pages: st.pages, rating: Number(d.review?.rating) || 0, review: d.review?.text || '',
            tiles: [[st.count.toLocaleString(), '메시지'], [days ? `${days}일` : '–', '함께한 날'], [String(d.notes.filter(n => n.color != null).length), '형광펜'], [String(d.bookmarks.length), '책갈피']],
            words: st.topWords.slice(0, 6).map(([w]) => w), footer: `${fmtDate(Date.now())} · 1쪽 = ${cpp}자`, show };
    }
    const body = openModal(kind === 'chapter' ? '챕터 요약 카드' : '독서 기록 카드', `
        <div class="stbs-cx">
            <div class="stbs-cx-view"><div class="stbs-cx-stage"><canvas id="stbs-card-canvas"></canvas></div></div>
            <div class="stbs-cx-side">
                <section class="stbs-cx-sec">
                    <div class="stbs-cx-row"><span class="stbs-cx-k">색</span><div class="stbs-cx-tints">${SUMMARY_TINTS.map((t, k) => `<button type="button" class="stbs-cx-tint ${k === s.summaryTint ? 'active' : ''}" data-tint="${k}"><span style="background:${t.bg}"><i style="background:${t.accent}"></i></span>${t.name}</button>`).join('')}</div></div>
                    <div class="stbs-cx-row"><span class="stbs-cx-k">크기</span><div class="stbs-seg">${Object.keys(CARD_RATIOS).map(r => `<button type="button" data-ratio="${r}" class="${r === ratio ? 'active' : ''}">${RATIO_NAMES[r]}</button>`).join('')}</div></div>
                    <div class="stbs-cx-checks">${[['title', '캐릭터 이름'], ...(kind === 'chapter' ? [['who', '화자 이름']] : []), ['avatar', '프로필 사진'], ['fox', '여우 도장']].map(([k, n]) => `<button type="button" class="stbs-cx-check ${show[k] ? 'on' : ''}" data-show="${k}"><i class="fa-solid fa-check"></i>${n}</button>`).join('')}</div>
                </section>
                ${kind === 'chapter' ? `<section class="stbs-cx-sec">
                    <div class="stbs-cx-h">카드에 넣을 문장 <span class="stbs-dim">3개까지</span></div>
                    ${all.length ? `<div class="stbs-pick-list">${all.slice(0, 30).map(x => `<button type="button" class="stbs-pick ${picks.includes(x.id) ? 'on' : ''}" data-pickline="${x.id}"><i class="fa-solid fa-check"></i><span>${esc(clip(x.text.replace(/\s+/g, ' '), 70))}</span></button>`).join('')}</div>`
                        : '<div class="stbs-hint">이 장에 칠한 문장이 없어요. 형광펜을 칠하면 여기에 골라 넣을 수 있어요.</div>'}
                    <div class="stbs-hint">별점과 한줄평은 목차의 <i class="fa-regular fa-star"></i> 버튼으로 바꿔요.</div>
                </section>` : `<section class="stbs-cx-sec"><div class="stbs-hint">숫자는 통계 탭과 같아요. 별점과 한줄평은 "이 책의 별점"에서 바꿔요.</div></section>`}
                ${maskSectionHtml()}
            </div>
            <div class="stbs-cx-foot">
                <div class="stbs-btn" id="stbs-card-copy"><i class="fa-solid fa-copy"></i> 이미지 복사</div>
                <div class="stbs-btn stbs-primary" id="stbs-card-save"><i class="fa-solid fa-download"></i> PNG로 저장</div>
            </div>
        </div>`, { wide: 'x' });
    const canvas = body.querySelector('#stbs-card-canvas');
    const A = {};
    const redraw = () => {
        if (kind === 'chapter') S.lines = picks.map(id => all.find(x => x.id === id)).filter(Boolean);
        drawSummary(canvas, S, s.summaryTint, ratio, A);
        canvas.style.setProperty('aspect-ratio', `1080 / ${CARD_RATIOS[ratio]}`);
    };
    body.addEventListener('click', (e) => {
        const tn = e.target.closest('[data-tint]');
        if (tn) { s.summaryTint = Number(tn.dataset.tint); saveSettings(); body.querySelectorAll('[data-tint]').forEach(x => x.classList.toggle('active', x === tn)); redraw(); return; }
        const ra = e.target.closest('[data-ratio]');
        if (ra) { ratio = s.cardRatio = ra.dataset.ratio; saveSettings(); body.querySelectorAll('[data-ratio]').forEach(x => x.classList.toggle('active', x === ra)); redraw(); return; }
        const sh = e.target.closest('[data-show]');
        if (sh) { const k = sh.dataset.show; show[k] = !show[k]; sh.classList.toggle('on', show[k]); if (s.cardShow && (k === 'title' || k === 'who')) { s.cardShow[k] = show[k]; saveSettings(); } redraw(); return; }
        const pl = e.target.closest('[data-pickline]');
        if (pl) {
            const id = pl.dataset.pickline;
            if (picks.includes(id)) picks = picks.filter(x => x !== id);
            else if (picks.length < 3) picks.push(id);
            else { toastr.info('문장은 3개까지 넣을 수 있어요. 하나를 먼저 빼 주세요.', '', { timeOut: 2200, preventDuplicates: true }); return; }
            body.querySelectorAll('[data-pickline]').forEach(x => x.classList.toggle('on', picks.includes(x.dataset.pickline)));
            redraw();
        }
    });
    const name = kind === 'chapter' ? `챕터요약_${S.kicker}_${S.heading}` : `독서기록_${title}`;
    body.querySelector('#stbs-card-save').addEventListener('click', () => saveCanvasPng(canvas, `${safeFileName(name)}.png`));
    body.querySelector('#stbs-card-copy').addEventListener('click', () => copyCanvasImage(canvas));
    bindMaskSection(body, redraw);
    redraw();
    const lastChar = [...(c.chat || [])].map((m, i) => [m, i]).reverse().find(([m]) => m && !m.is_user && !m.is_system)?.[1] ?? 0;
    Promise.all([loadFoxImage(), document.fonts?.ready?.catch?.(() => { }), cardAssets(lastChar).then(a => Object.assign(A, a))])
        .then(() => { if (canvas.isConnected) redraw(); });
}

// ---------------------------------------------------------------- today's line (v1.15)

const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/** One highlighted line from this book, the same one all day (↻ picks another). */
function dailyPick() {
    const notes = data().notes.filter(n => n.start != null && noteText(n).trim());
    if (notes.length < 2) return null;
    const seed = parseInt(hash(`${todayKey()}|${ctx().getCurrentChatId?.() || ''}`).slice(0, 7), 36) || 1;
    return notes[(seed + (ui.dailyShift || 0)) % notes.length];
}
function dailyHtml() {
    const s = settings();
    if (!s.dailyLine || !hasChat()) return '';
    if (s.dailyHidden?.[ctx().getCurrentChatId?.()] === todayKey()) return '';
    const n = dailyPick();
    if (!n) return '';
    const days = Math.max(0, Math.floor((Date.now() - (n.created || Date.now())) / 86400000));
    const when = days >= 1 ? `${days}일 전에 칠한 문장` : '오늘 칠한 문장';
    const color = n.color != null ? `style="--bar:${esc(s.colors[n.color])}"` : '';
    return `<div class="stbs-daily" ${color} data-jump="${n.mesId}" data-note="${n.id}">
        <div class="stbs-daily-head"><span><i class="fa-solid fa-sun"></i> 오늘의 문장</span><span class="stbs-dim">${when}</span>
            <span class="stbs-daily-acts">
                <span class="stbs-icon-btn fa-solid fa-rotate" data-act="daily-next" title="다른 문장"></span>
                <span class="stbs-icon-btn fa-solid fa-quote-left" data-act="note-card" data-id="${n.id}" title="명대사 카드"></span>
                <span class="stbs-icon-btn fa-solid fa-xmark" data-act="daily-hide" title="오늘은 그만 보기"></span>
            </span></div>
        <div class="stbs-daily-text">${esc(noteText(n))}</div>
        <div class="stbs-meta">${esc(speaker(n.mesId))} · #${n.mesId}</div>
    </div>`;
}

// ---------------------------------------------------------------- note tags (v1.15)
// A tag is simply #word inside the memo: "#설렘 #복선 우산 장면에서 처음으로…"

const TAG_RE = /#([\p{L}\p{N}_]+)/gu;
function noteTags(n) {
    return [...new Set([...String(n?.memo || '').matchAll(TAG_RE)].map(m => m[1]))];
}
function allTags(notes = data().notes) {
    const m = new Map();
    for (const n of notes) for (const t of noteTags(n)) m.set(t, (m.get(t) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
/** Memo text with its #tags as tappable chips. */
function memoHtml(memo) {
    return esc(memo).replace(/#([\p{L}\p{N}_]+)/gu, (all, t) => `<span class="stbs-tag" data-act="note-tag" data-tag="${t}">#${t}</span>`);
}

// ---------------------------------------------------------------- bookmark folders & own order (v1.15)

function bmFolders(list = data().bookmarks) {
    const seen = new Map();
    for (const b of list) if (b.folder && !seen.has(b.folder)) seen.set(b.folder, Math.min(...list.filter(x => x.folder === b.folder).map(x => x.order ?? x.mesId)));
    return [...seen.entries()].sort((a, b) => a[1] - b[1]).map(([f]) => f);
}
/** Give every bookmark an order the first time "my order" is used (story order to start with). */
function ensureBmOrder() {
    const list = data().bookmarks;
    if (list.every(b => Number.isFinite(b.order))) return;
    [...list].sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.mesId - b.mesId).forEach((b, k) => { b.order = k; });
    persist();
}

async function setBmFolder(b) {
    const have = bmFolders();
    const res = await ctx().Popup.show.input('📁 책갈피 폴더', have.length ? `있는 폴더: ${have.join(', ')}<br>비워 두면 폴더에서 빼요.` : '새 폴더 이름을 적어요. 비워 두면 폴더에서 빼요.', b.folder || '');
    if (res === null || res === false || res === undefined) return;
    const v = String(res).trim().slice(0, 30);
    if (v) b.folder = v; else delete b.folder;
    persist(); refreshPanel();
}

/** Drag a bookmark by its handle (mouse or finger) to reorder it, or drop it into another folder. */
function startBmDrag(e, handle) {
    const item = handle.closest('.stbs-bm-item');
    const body = $id('stbs-body');
    if (!item || !body) return;
    e.preventDefault();
    const pid = e.pointerId;
    item.classList.add('dragging');
    const startY = e.clientY;
    const r0 = item.getBoundingClientRect();
    let lastY = e.clientY;
    // where the item is in the list follows the finger right away (no frame delay: a quick flick must not lose moves)
    const place = () => {
        const others = [...body.querySelectorAll('.stbs-bm-item:not(.dragging), .stbs-bm-group-head')];
        const over = others.find(o => { const r = o.getBoundingClientRect(); return lastY >= r.top && lastY <= r.bottom; });
        if (over) {
            if (over.classList.contains('stbs-bm-group-head')) {
                const list = over.parentElement.querySelector('.stbs-bm-list');
                if (list && list.firstElementChild !== item) list.prepend(item);
            } else {
                const r = over.getBoundingClientRect();
                const ref = lastY < r.top + r.height / 2 ? over : over.nextElementSibling;
                if (ref !== item && item.nextElementSibling !== ref) over.parentElement.insertBefore(item, ref);
            }
        }
        item.style.transform = '';
        const nr = item.getBoundingClientRect();
        item.style.transform = `translateY(${lastY - (nr.top + (startY - r0.top))}px)`;
    };
    // listen on the window: moving the item inside the list makes the browser drop pointer capture
    const move = (ev) => {
        if (ev.pointerId !== pid) return;
        ev.preventDefault();
        lastY = ev.clientY;
        // auto-scroll near the panel's edges
        const br = body.getBoundingClientRect();
        if (lastY < br.top + 40) body.scrollTop -= 12; else if (lastY > br.bottom - 40) body.scrollTop += 12;
        place();
    };
    const up = (ev) => {
        if (ev && ev.pointerId !== pid) return;
        window.removeEventListener('pointermove', move, true);
        window.removeEventListener('pointerup', up, true);
        window.removeEventListener('pointercancel', up, true);
        item.classList.remove('dragging');
        item.style.transform = '';
        const d = data();
        let k = 0;
        body.querySelectorAll('.stbs-bm-list').forEach(listEl => {
            const folder = listEl.dataset.folder || '';
            listEl.querySelectorAll('.stbs-bm-item').forEach(el => {
                const b = d.bookmarks.find(x => x.id === el.dataset.bm);
                if (!b) return;
                b.order = k++;
                if (folder) b.folder = folder; else delete b.folder;
            });
        });
        persist();
        refreshPanel();
    };
    window.addEventListener('pointermove', move, { capture: true, passive: false });
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
}

// ---------------------------------------------------------------- library: this character's other chats (v1.15)

const library = { key: '', at: 0, loading: false, chats: [], error: '', cache: new Map(), reading: new Set() };

function libraryKey() {
    const c = ctx();
    return c.groupId ? `g:${c.groupId}` : `c:${c.characters?.[c.characterId]?.avatar || ''}`;
}
function chatLabel(fileId) {
    // "Seraphina - 2026-10-04@04h55m21s" → "2026-10-04 04:55"
    const m = String(fileId).match(/(\d{4})-(\d{1,2})-(\d{1,2})\s*@\s*(\d{1,2})h\s*(\d{1,2})m/);
    return m ? `${m[1]}.${m[2].padStart(2, '0')}.${m[3].padStart(2, '0')} ${m[4].padStart(2, '0')}:${m[5].padStart(2, '0')}` : String(fileId);
}

/** Read one other chat file (the whole thing — SillyTavern has no lighter way). */
async function readChatFile(id) {
    const c = ctx();
    const res = c.groupId
        ? await fetch('/api/chats/group/get', { method: 'POST', headers: c.getRequestHeaders(), body: JSON.stringify({ id }) })
        : await fetch('/api/chats/get', { method: 'POST', headers: c.getRequestHeaders(), body: JSON.stringify({ ch_name: c.characters[c.characterId].name, file_name: id, avatar_url: c.characters[c.characterId].avatar }) });
    const arr = await res.json();
    if (!Array.isArray(arr)) return { meta: {}, messages: [] };
    const head = arr.length && Object.hasOwn(arr[0] || {}, 'chat_metadata');
    const meta = head ? arr[0].chat_metadata || {} : {};
    return { meta, messages: slimMessages(meta, head ? arr.slice(1) : arr) };
}

/**
 * The library only shows a few lines of another chat (the messages a whole-message note or a nameless
 * bookmark points at) and when it was last written. Keep just those, not the whole chat: a phone
 * holding every chat of a long story in memory slows down or closes the page.
 */
function slimMessages(meta, messages) {
    const d = cleanData(meta?.[META_KEY]);
    const need = new Set([...d.notes.filter(n => n.start == null).map(n => n.mesId), ...d.bookmarks.filter(b => !b.label).map(b => b.mesId)]);
    const out = new Array(messages.length);                  // same length and numbers, empty where nothing is needed
    for (const i of need) if (messages[i]) out[i] = { mes: String(messages[i].mes ?? '').slice(0, 20000) };
    const lastAt = messages.length - 1;
    if (lastAt >= 0) out[lastAt] = { ...(out[lastAt] || {}), send_date: messages[lastAt]?.send_date };
    return out;
}
const LIBRARY_CACHE_MAX = 200;
function libraryRemember(k, v) {
    library.cache.delete(k);
    library.cache.set(k, v);
    while (library.cache.size > LIBRARY_CACHE_MAX) library.cache.delete(library.cache.keys().next().value);
}

async function loadLibrary(force = false) {
    const key = libraryKey();
    if (library.loading || (!force && library.key === key && Date.now() - library.at < 60000)) return;
    const c = ctx();
    library.loading = true; library.error = '';
    try {
        let list;
        if (c.groupId) {
            const group = c.groups?.find?.(x => x.id === c.groupId);
            list = (group?.chats || []).map(id => ({ file_name: String(id) }));
        } else {
            const avatar = c.characters?.[c.characterId]?.avatar;
            if (!avatar) throw new Error('none');
            const res = await fetch('/api/characters/chats', { method: 'POST', headers: c.getRequestHeaders(), body: JSON.stringify({ avatar_url: avatar, metadata: true }) });
            list = Object.values(await res.json() || {}).filter(x => x?.file_name);
        }
        const current = c.getCurrentChatId?.();
        // Chats whose saved data didn't come with the list: read the file — once, until it changes.
        const need = list.filter(x => !x.chat_metadata && String(x.file_name).replace(/\.jsonl$/, '') !== current);
        for (let k = 0; k < need.length; k += 4) {
            await Promise.all(need.slice(k, k + 4).map(async (x) => {
                const id = String(x.file_name).replace(/\.jsonl$/, '');
                const stamp = `${x.last_mes ?? ''}|${x.chat_items ?? ''}|${x.file_size ?? ''}`;
                const hit = library.cache.get(`${key}|${id}`);
                if (hit && hit.stamp === stamp && !(c.groupId && force)) { x.chat_metadata = hit.meta; x.__messages = hit.messages; return; }
                try {
                    const f = await readChatFile(id);
                    x.chat_metadata = f.meta; x.__messages = f.messages;
                    libraryRemember(`${key}|${id}`, { stamp, meta: f.meta, messages: f.messages });
                } catch { x.chat_metadata = {}; }
            }));
        }
        library.chats = list.map(x => {
            const id = String(x.file_name).replace(/\.jsonl$/, '');
            const isCur = id === current;
            const d = isCur ? data() : cleanData(x.chat_metadata?.[META_KEY]);
            const msgs = isCur ? null : x.__messages || library.cache.get(`${key}|${id}`)?.messages || null;
            const lastMsg = msgs?.[msgs.length - 1];
            const last = Number(x.last_mes) || Date.parse(x.last_mes) || Date.parse(lastMsg?.send_date) || 0;
            return { id, label: chatLabel(id), isCur, last, items: Number(x.chat_items) || msgs?.length || 0, notes: d.notes || [], bookmarks: d.bookmarks || [], review: d.review || null, messages: msgs };
        }).filter(x => x.notes.length || x.bookmarks.length || x.isCur).sort((a, b) => (b.isCur - a.isCur) || b.last - a.last);
        library.key = key; library.at = Date.now();
    } catch (err) {
        library.chats = []; library.key = key; library.at = Date.now();
        library.error = 'fail';
    } finally {
        library.loading = false;
        if (ui.tab === 'library') refreshPanel();
    }
}

/** An open chat block shows "메시지 전체" notes and nameless bookmarks: fetch that chat's text once, on demand. */
function needTexts(ch) {
    if (ch.isCur || ch.messages || library.reading.has(ch.id)) return;
    if (!ch.notes.some(n => n.start == null) && !ch.bookmarks.some(b => !b.label)) return;
    library.reading.add(ch.id);
    const key = libraryKey();
    readChatFile(ch.id).then(f => {
        ch.messages = f.messages;
        libraryRemember(`${key}|${ch.id}`, { stamp: library.cache.get(`${key}|${ch.id}`)?.stamp ?? '', meta: f.meta, messages: f.messages });
    }).catch(() => { ch.messages = []; }).finally(() => {
        library.reading.delete(ch.id);
        if (ui.tab === 'library') refreshPanel();
    });
}

function renderLibrary() {
    const key = libraryKey();
    if (library.key !== key || Date.now() - library.at > 60000) loadLibrary();
    if (library.loading && library.key !== key) return emptyState('서재를 살펴보는 중이에요…', '이 캐릭터와 나눈 다른 채팅들을 열어 보고 있어요.');
    if (library.error) return emptyState('다른 채팅을 읽지 못했어요', '<span class="stbs-btn" data-act="lib-refresh"><i class="fa-solid fa-rotate"></i> 다시 시도</span>', false);
    const q = (ui.libQ || '').trim().toLowerCase();
    const kind = ui.libKind || 'all';
    const tag = ui.libTag || '';
    const s = settings();
    const chats = library.chats.map(ch => ({ ...ch, notes: ch.isCur ? data().notes : ch.notes, bookmarks: ch.isCur ? data().bookmarks : ch.bookmarks }));
    const tags = allTags(chats.flatMap(ch => ch.notes));
    let total = 0;
    const blocks = chats.map(ch => {
        const rows = [];
        if (kind !== 'bookmark') for (const n of ch.notes) {
            const text = n.start == null ? (ch.isCur ? plainKeep(msg(n.mesId)?.mes) : ch.messages ? plainKeep(ch.messages[n.mesId]?.mes) : '') : (n.text || n.quote || '');
            if (tag && !noteTags(n).includes(tag)) continue;
            if (q && !`${text}\n${n.memo || ''}`.toLowerCase().includes(q)) continue;
            rows.push({ t: n.mesId, html: `<div class="stbs-note stbs-lib-row ${n.color == null ? 'no-color' : ''}" ${n.color != null ? `style="--bar:${esc(s.colors[n.color])}"` : ''} data-act="lib-open" data-chat="${esc(ch.id)}" data-mes="${n.mesId}" data-nid="${n.id}">
                <div class="stbs-note-quote">${n.start == null ? '<span class="stbs-badge">메시지 전체</span> ' : ''}${text ? esc(n.start == null ? clip(text, 160) : text) : library.reading.has(ch.id) ? '<span class="stbs-dim">불러오는 중…</span>' : `#${n.mesId}`}</div>
                ${n.memo ? `<div class="stbs-note-memo">${memoHtml(n.memo)}</div>` : ''}
                <div class="stbs-meta">#${n.mesId} · ${fmtDate(n.updated || n.created)}</div></div>` });
        }
        if (kind !== 'note' && !tag) for (const b of ch.bookmarks) {
            const text = ch.isCur ? plain(msg(b.mesId)?.mes) : (ch.messages ? plain(ch.messages[b.mesId]?.mes) : '');
            if (q && !`${b.label || ''}\n${text}`.toLowerCase().includes(q)) continue;
            rows.push({ t: b.mesId, html: `<div class="stbs-item stbs-bm-item stbs-lib-row" data-act="lib-open" data-chat="${esc(ch.id)}" data-mes="${b.mesId}">
                <i class="fa-solid fa-bookmark stbs-bm-ico"></i>
                <div class="stbs-grow"><div class="stbs-item-title">${esc(b.label || (text ? clip(text, 40) : `#${b.mesId}`))}</div>
                ${b.folder ? `<div class="stbs-meta"><i class="fa-regular fa-folder"></i> ${esc(b.folder)}</div>` : ''}<div class="stbs-meta">#${b.mesId} · ${fmtDate(b.created)}</div></div></div>` });
        }
        if (!rows.length) return '';
        total += rows.length;
        rows.sort((a, b) => a.t - b.t);
        const open = ui.libOpen?.get(ch.id) ?? (ch.isCur || !!q || !!tag);
        if (open) needTexts(library.chats.find(x => x.id === ch.id) || ch);
        return `<div class="stbs-lib-chat ${open ? 'open' : ''}">
            <div class="stbs-lib-head" data-act="lib-toggle" data-chat="${esc(ch.id)}">
                <i class="fa-solid fa-chevron-right stbs-lib-caret"></i>
                <div class="stbs-grow"><b>${esc(ch.label)}</b>${ch.isCur ? ' <span class="stbs-badge">지금 채팅</span>' : ''}
                <div class="stbs-meta">${[ch.notes.length && `노트 ${ch.notes.length}`, ch.bookmarks.length && `책갈피 ${ch.bookmarks.length}`, ch.items && `메시지 ${ch.items}`].filter(Boolean).join(' · ')}${ch.review?.rating ? ` · ${'★'.repeat(ch.review.rating)}` : ''}</div></div>
                <span class="stbs-count-pill">${rows.length}</span>
            </div>
            ${open ? `<div class="stbs-lib-rows">${rows.map(r => r.html).join('')}</div>` : ''}
        </div>`;
    }).join('');
    const chip = (v, label) => `<div class="stbs-chip ${kind === v ? 'active' : ''}" data-act="lib-kind" data-k="${v}">${label}</div>`;
    return `
        <div class="stbs-search-bar"><i class="fa-solid fa-magnifying-glass stbs-search-ico"></i>
            <input id="stbs-lib-q" type="search" placeholder="노트·책갈피 찾기…" value="${esc(ui.libQ || '')}" autocomplete="off"></div>
        <div class="stbs-row stbs-wrap">${chip('all', '전체')}${chip('note', '노트')}${chip('bookmark', '책갈피')}
            <div class="stbs-chip stbs-sort" data-act="lib-refresh" title="다시 읽어 오기"><i class="fa-solid fa-rotate ${library.loading ? 'fa-spin' : ''}"></i></div></div>
        ${tags.length ? `<div class="stbs-row stbs-wrap stbs-tag-row">${tags.slice(0, 20).map(([t, n]) => `<span class="stbs-tag ${tag === t ? 'on' : ''}" data-act="lib-tag" data-tag="${esc(t)}">#${esc(t)} <span class="stbs-dim">${n}</span></span>`).join('')}</div>` : ''}
        <div class="stbs-count">채팅 ${library.chats.length}개${total ? ` · ${total}개 찾음` : ''}</div>
        ${blocks || emptyState(q || tag ? '찾는 노트가 없어요' : '아직 다른 채팅에 남긴 기록이 없어요', q || tag ? '다른 단어로 찾아볼까요?' : '이 캐릭터와의 다른 채팅에서 칠한 문장과 책갈피가 여기에 모여요.', false)}`;
}

let pendingJump = null;
/** Open another chat of this character, then go to the message (and note) there. */
async function openChatAndJump(chatId, mesId, noteId) {
    const c = ctx();
    if (chatId === c.getCurrentChatId?.()) { jumpTo(mesId, noteId); return; }
    pendingJump = { chatId, mesId, noteId, at: Date.now() };
    toastr.info('🦊 그 채팅을 펼치는 중이에요…', '', { timeOut: 2000 });
    try { if (c.groupId) await c.openGroupChat(c.groupId, chatId); else await c.openCharacterChat(chatId); }
    catch { pendingJump = null; toastr.warning('그 채팅을 열지 못했어요.'); }
}
function runPendingJump() {
    const p = pendingJump;
    if (!p || Date.now() - p.at > 30000) { pendingJump = null; return; }
    if (ctx().getCurrentChatId?.() !== p.chatId) return;
    pendingJump = null;
    setTimeout(() => { if (settings().farReader && isFar(p.mesId)) openReader(p.mesId, { noteId: p.noteId }); else jumpTo(p.mesId, p.noteId); }, 700);
}

// ---------------------------------------------------------------- export / import

/**
 * Data that comes from outside (a backup file, another chat's metadata) is only taken in this shape:
 * known fields, right types, ids that are safe to put in the page. Anything else is dropped.
 */
const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
const str = (v, n = 4000) => (typeof v === 'string' ? v.slice(0, n) : '');
const int = (v, lo = 0, hi = 1e7) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
const num = (v) => (typeof v === 'number' && isFinite(v) ? v : undefined);
function cleanItem(kind, x) {
    if (!x || typeof x !== 'object') return null;
    const id = typeof x.id === 'string' && ID_RE.test(x.id) ? x.id : uid();
    const base = { id, created: num(x.created) ?? Date.now() };
    if (kind === 'scrapbooks' || kind === 'scrap') {
        if (!Array.isArray(x.noteIds)) return null;
        return { ...base, name: str(x.name, 60) || '스크랩북', emoji: str(x.emoji, 8) || '📒', noteIds: x.noteIds.filter(v => typeof v === 'string' && ID_RE.test(v)), updated: num(x.updated) ?? Date.now() };
    }
    const mesId = int(x.mesId);
    if (mesId === null) return null;
    const anchor = { mesId, sig: str(x.sig, 40), psig: str(x.psig, 40) };
    if (!anchor.sig) delete anchor.sig;
    if (!anchor.psig) delete anchor.psig;
    if (kind === 'bookmarks' || kind === 'bookmark') {
        const b = { ...base, ...anchor, label: str(x.label, 200) };
        if (str(x.folder, 60)) b.folder = str(x.folder, 60);
        if (num(x.order) !== undefined) b.order = x.order;
        return b;
    }
    if (kind === 'chapters' || kind === 'chapter') {
        const c = { ...base, ...anchor, title: str(x.title, 120) || '챕터' };
        const r = int(x.rating, 0, 5);
        if (r) c.rating = r;
        if (str(x.review, 300)) c.review = str(x.review, 300);
        return c;
    }
    if (kind === 'notes' || kind === 'note') {
        const start = int(x.start), end = int(x.end);
        const ranged = start !== null && end !== null && end > start;
        const n = { ...base, ...anchor, start: ranged ? start : null, end: ranged ? end : null, quote: str(x.quote), color: int(x.color, 0, 3), memo: str(x.memo, 2000), updated: num(x.updated) ?? Date.now() };
        if (ranged && str(x.text)) n.text = str(x.text);
        if (str(x.trans)) n.trans = str(x.trans);
        if (int(x.swipe, 0, 9999) !== null) n.swipe = x.swipe;
        if (ranged && !n.quote) return null;
        return n;
    }
    return null;
}
function cleanTrash(t) {
    if (!t || typeof t !== 'object' || !TRASH_KIND[t.kind]) return null;
    const item = cleanItem(t.kind, t.item);
    if (!item) return null;
    const out = { id: typeof t.id === 'string' && ID_RE.test(t.id) ? t.id : uid(), kind: t.kind, item, deleted: num(t.deleted) ?? Date.now() };
    if (Array.isArray(t.scraps)) out.scraps = t.scraps.filter(v => typeof v === 'string' && ID_RE.test(v));
    return out;
}
/** Another chat's saved data (서재): the same rules, without touching the original. */
function cleanData(d) {
    const out = { notes: [], bookmarks: [], review: null };
    if (!d || typeof d !== 'object') return out;
    out.notes = (Array.isArray(d.notes) ? d.notes : []).map(x => cleanItem('notes', x)).filter(Boolean);
    out.bookmarks = (Array.isArray(d.bookmarks) ? d.bookmarks : []).map(x => cleanItem('bookmarks', x)).filter(Boolean);
    const r = int(d.review?.rating, 0, 5);
    if (r) out.review = { rating: r, text: str(d.review?.text, 300) };
    return out;
}

function buildMarkdown() {
    const c = ctx();
    const d = data();
    const chapters = sortedChapters();
    const st = computeStats();
    const colors = settings().colors;
    const lines = [];
    const title = c.getCurrentChatId();
    lines.push(`# 📖 ${title}`, '');
    lines.push(`> ${c.groupId ? '그룹 채팅' : `캐릭터: ${c.name2}`} · 내보낸 날짜: ${fmtDate(Date.now())}`);
    lines.push(`> 메시지 ${st.count}개 · ${st.chars.toLocaleString()}자 · 약 ${Math.round(st.pages)}쪽 · 책갈피 ${d.bookmarks.length} · 노트 ${d.notes.length}`, '');
    const starTxt = (r) => '★'.repeat(r) + '☆'.repeat(5 - r);
    if (d.review?.rating || d.review?.text) {
        lines.push(`**별점** ${starTxt(Number(d.review.rating) || 0)}${d.review.text ? `  \n**한줄평** “${d.review.text}”` : ''}`, '');
    }

    if (chapters.length) {
        lines.push('## 목차', '');
        if (chapters[0].mesId > 0) lines.push(`- 프롤로그 (#0)`);
        chapters.forEach((ch, k) => lines.push(`${k + 1}. ${ch.title} (#${ch.mesId})${ch.rating ? ` ${starTxt(ch.rating)}` : ''}${ch.review ? ` — “${ch.review}”` : ''}`));
        lines.push('');
    }

    const section = (items, heading, render) => {
        if (!items.length) return;
        lines.push(`## ${heading}`, '');
        let last = null;
        for (const it of items) {
            const ch = chapterOf(it.mesId, chapters);
            if (chapters.length && ch.id !== last) { lines.push(`### ${chapterLabel(ch)}`, ''); last = ch.id; }
            render(it);
        }
    };

    section([...d.bookmarks].sort((a, b) => a.mesId - b.mesId), '🦊 책갈피', (b) => {
        const text = plain(msg(b.mesId)?.mes);
        lines.push(`- **${b.label || clip(text, 40)}** — ${speaker(b.mesId)} (#${b.mesId})${b.folder ? ` 📁 ${b.folder}` : ''}`);
        if (b.label) lines.push(`  > ${clip(text, 200)}`);
    });
    if (d.bookmarks.length) lines.push('');

    section([...d.notes].sort((a, b) => a.mesId - b.mesId || (a.start ?? -1) - (b.start ?? -1)), '🖍️ 독서노트', (n) => {
        const q = n.start != null ? noteText(n) : `(메시지 전체) ${clip(plain(msg(n.mesId)?.mes), 200)}`;
        for (const l of q.split('\n')) lines.push(`> ${l}`);
        if (n.trans) { lines.push('>'); for (const l of stripMarks(n.trans).split('\n')) lines.push(l.trim() ? `> *${l.trim()}*` : '>'); }
        const tag = n.color != null ? `${COLOR_EMOJI[n.color]} ${colorName(n.color)}` : '📝 메모';
        lines.push('>', `> — ${speaker(n.mesId)} · #${n.mesId} · ${fmtDate(n.updated)} · ${tag}`, '');
        if (n.memo) { lines.push(...n.memo.split('\n').map(l => `📝 ${l}`), ''); }
        lines.push('---', '');
    });
    if (d.scrapbooks.length) {
        lines.push('## 📚 스크랩북', '');
        for (const sb of d.scrapbooks) {
            const ns = scrapNotes(sb);
            lines.push(`### ${sb.emoji || '📒'} ${sb.name} (${ns.length})`, '');
            for (const n of ns) {
                const q = n.start != null ? noteText(n) : clip(plain(msg(n.mesId)?.mes), 200);
                lines.push(...q.split('\n').map(l => `> ${l}`), `> — ${speaker(n.mesId)} · #${n.mesId}`, '');
                if (n.memo) lines.push(`📝 ${n.memo.replace(/\n/g, ' ')}`, '');
            }
        }
    }
    void colors;
    return lines.join('\n');
}

function openExport() {
    if (!hasChat()) return;
    const body = openModal('내보내기 · 불러오기', `
        <div class="stbs-muted">지금 열린 채팅의 기록만 대상이에요.</div>
        <div class="stbs-btn stbs-wide-btn" data-x="md"><i class="fa-solid fa-file-lines"></i> 마크다운(.md)으로 내보내기</div>
        <div class="stbs-muted">목차, 별점·한줄평, 책갈피, 형광펜, 메모, 스크랩북을 읽기 좋게 정리한 문서예요.</div>
        <div class="stbs-btn stbs-wide-btn" data-x="json"><i class="fa-solid fa-floppy-disk"></i> 백업 파일(.json) 저장</div>
        <div class="stbs-btn stbs-wide-btn" data-x="import"><i class="fa-solid fa-file-import"></i> 백업 불러오기</div>
        <div class="stbs-muted">불러오면 지금 데이터에 합쳐져요. (같은 항목은 건너뜀)</div>
        <input type="file" id="stbs-import-file" accept=".json,application/json" hidden>
        <div class="stbs-x-sec">명대사 카드 꾸밈 <span class="stbs-dim">모든 캐릭터</span></div>
        <div class="stbs-btn stbs-wide-btn" data-x="card-out"><i class="fa-solid fa-palette"></i> 카드 꾸밈 저장(.json)</div>
        <div class="stbs-btn stbs-wide-btn" data-x="card-in"><i class="fa-solid fa-file-import"></i> 카드 꾸밈 불러오기</div>
        <div class="stbs-muted">내 프리셋, 이름 바꾸기·가리기 목록, 이름별 테이프, 지금 디자인·색·꾸미기를 한 파일로 옮겨요. 다른 기기나 새로 설치한 실리태번에서 불러오면 그대로 이어 써요.</div>
        <input type="file" id="stbs-card-file" accept=".json,application/json" hidden>`);
    const name = safeFileName(ctx().getCurrentChatId());
    body.addEventListener('click', (e) => {
        const x = e.target.closest('[data-x]')?.dataset.x;
        if (x === 'md') download(`${name}_독서노트.md`, new Blob([buildMarkdown()], { type: 'text/markdown;charset=utf-8' }));
        if (x === 'json') {
            const payload = { format: 'st-bookshelf', version: 1, chat: ctx().getCurrentChatId(), exportedAt: new Date().toISOString(), data: data() };
            download(`${name}_책먹는여우백업.json`, new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
        }
        if (x === 'import') body.querySelector('#stbs-import-file').click();
        if (x === 'card-out') download(`책먹는여우_카드꾸밈_${fmtDate(Date.now())}.json`, new Blob([JSON.stringify(cardLookExport(), null, 2)], { type: 'application/json' }));
        if (x === 'card-in') body.querySelector('#stbs-card-file').click();
    });
    body.querySelector('#stbs-card-file').addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        let json;
        try {
            if (file.size > 4e6) throw new Error('big');
            json = JSON.parse(await file.text());
            if (json?.format !== 'st-bookshelf-card' || !json.settings || typeof json.settings !== 'object') throw new Error('format');
        } catch { toastr.error('책 먹는 여우 카드 꾸밈 파일이 아니에요.'); return; }
        const look = await ctx().Popup.show.confirm('🦊 카드 꾸밈 불러오기',
            '프리셋·이름 바꾸기·가리기 목록은 지금 것에 <b>합쳐요</b>(같은 건 건너뜀).<br><br>지금 쓰는 <b>디자인·색·크기·꾸미기</b>도 파일에 저장된 것으로 바꿀까요?<br><small>「아니요」를 누르면 목록만 합쳐요.</small>');
        const r = cardLookImport(json.settings, !!look);
        closeModal();
        toastr.success(`카드 꾸밈을 불러왔어요. 프리셋 ${r.presets}개 · 바꾸기 ${r.swaps}줄 · 가릴 이름 ${r.masks}개를 더했어요.${r.full ? ' 프리셋이 꽉 차서 일부는 못 넣었어요.' : ''}`, '', { timeOut: 6000 });
    });
    body.querySelector('#stbs-import-file').addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const json = JSON.parse(await file.text());
            if (json?.format !== 'st-bookshelf' || !json.data || typeof json.data !== 'object') throw new Error('format');
            const here = ctx().getCurrentChatId();
            if (json.chat && json.chat !== here) {
                e.target.value = '';
                const ok = await ctx().Popup.show.confirm('🦊 다른 채팅의 백업이에요',
                    `이 파일은 <b>${esc(json.chat)}</b> 채팅의 백업이에요.<br>지금 채팅(<b>${esc(here)}</b>)에 불러오면 책갈피·노트가 같은 번호의 다른 메시지에 붙을 수 있어요.<br><br>그래도 불러올까요?`);
                if (!ok) return;
            }
            const d = data();
            let added = 0, skipped = 0;
            const r = int(json.data.review?.rating, 0, 5);
            if ((r || str(json.data.review?.text, 300)) && !(d.review.rating || d.review.text)) d.review = { rating: r || 0, text: str(json.data.review?.text, 300) };
            for (const k of ['bookmarks', 'notes', 'chapters', 'scrapbooks', 'trash']) {
                const have = new Set(d[k].map(x => x.id));
                for (const raw of Array.isArray(json.data[k]) ? json.data[k] : []) {
                    const item = k === 'trash' ? cleanTrash(raw) : cleanItem(k, raw);
                    if (!item) { skipped++; continue; }
                    if (have.has(item.id)) continue;
                    if (k !== 'trash' && k !== 'scrapbooks' && item.mesId >= (ctx().chat?.length ?? 0)) { skipped++; continue; }
                    have.add(item.id);
                    d[k].push(item);
                    added++;
                }
            }
            reconcile();
            persist();
            decorateAll();
            refreshPanel();
            closeModal();
            toastr.success(`${added}개 항목을 불러왔어요.${skipped ? ` (알아볼 수 없거나 이 채팅에 없는 메시지를 가리키는 ${skipped}개는 건너뛰었어요)` : ''}`);
        } catch {
            toastr.error('책 먹는 여우 백업 파일이 아니에요.');
        }
    });
}

/** v1.25 · 카드 꾸밈을 파일로: every card setting (all characters), so it moves to another device in one go. */
const CARD_LOOK_SKIP = new Set(['cardPhoto', 'cardPhotos', 'cardTab', 'cardMini', 'cardMaskTapeV', 'cardMasksMoved', 'cardMasks', 'cardTheme']);   // screen state and one-time move marks stay on each device
const CARD_LOOK_MERGE = new Set(['cardPresets', 'cardSwapsBy', 'cardMasksBy', 'cardMaskStyleBy']);
function cardLookExport() {
    const s = settings(), out = {};
    for (const k of Object.keys(s)) if (k.startsWith('card') && !CARD_LOOK_SKIP.has(k)) out[k] = structuredClone(s[k]);
    return { format: 'st-bookshelf-card', version: 1, app: VERSION, exportedAt: new Date().toISOString(), settings: out };
}
function cardLookImport(src, look) {
    const s = settings();
    const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
    const r = { presets: 0, swaps: 0, masks: 0, full: false };
    // 내 프리셋: new ones go at the end, up to the limit
    const have = presetsOf(s), ids = new Set(have.map(p => p.id));
    for (const p of Array.isArray(src.cardPresets) ? src.cardPresets : []) {
        if (!isObj(p) || !CARD_LAYOUTS[p.layout] || ids.has(p.id)) continue;
        if (have.length >= PRESET_MAX) { r.full = true; break; }
        const copy = structuredClone(p);
        copy.id = typeof p.id === 'string' && ID_RE.test(p.id) ? p.id : uid();
        copy.name = str(p.name, 40) || '프리셋';
        have.push(copy); ids.add(copy.id); r.presets++;
    }
    // 이름 바꾸기: per character, rows whose 원래 말 isn't there yet
    if (isObj(src.cardSwapsBy)) {
        if (!isObj(s.cardSwapsBy)) s.cardSwapsBy = {};
        for (const [key, rows] of Object.entries(src.cardSwapsBy)) {
            if (!Array.isArray(rows)) continue;
            const mine = Array.isArray(s.cardSwapsBy[key]) ? s.cardSwapsBy[key] : [];
            const seen = new Set(mine.map(x => String(x?.from || '').trim()));
            for (const x of rows) {
                const from = str(x?.from, 60).trim();
                if (!from || seen.has(from)) continue;
                const row = { from, to: str(x.to, 60), on: x.on !== false };
                if (str(x.read, 30)) row.read = str(x.read, 30);
                if (str(x.readFrom, 30)) row.readFrom = str(x.readFrom, 30);
                mine.push(row); seen.add(from); r.swaps++;
            }
            if (mine.length) s.cardSwapsBy[key] = mine.slice(0, 40);
        }
    }
    // 이름 가리기: per character, words not listed yet
    if (isObj(src.cardMasksBy)) {
        if (!isObj(s.cardMasksBy)) s.cardMasksBy = {};
        for (const [key, raw] of Object.entries(src.cardMasksBy)) {
            if (typeof raw !== 'string') continue;
            const mine = maskWords(s.cardMasksBy[key] || '');
            const add = maskWords(raw).filter(w => !mine.includes(w));
            if (!add.length) continue;
            s.cardMasksBy[key] = [...mine, ...add].join(', ');
            r.masks += add.length;
        }
    }
    // 이름별 테이프: names that have no tape of their own here
    if (isObj(src.cardMaskStyleBy)) {
        if (!isObj(s.cardMaskStyleBy)) s.cardMaskStyleBy = {};
        for (const [key, names] of Object.entries(src.cardMaskStyleBy)) {
            if (!isObj(names)) continue;
            const mine = isObj(s.cardMaskStyleBy[key]) ? s.cardMaskStyleBy[key] : (s.cardMaskStyleBy[key] = {});
            for (const [name, v] of Object.entries(names)) {
                if (name in mine || !isObj(v)) continue;
                const tape = int(v.tape, 0, MASK_TAPES.length - 1);
                if (tape === null) continue;
                mine[name] = { tape, color: /^#[0-9a-f]{6}$/i.test(v.color || '') ? v.color : '' };
            }
        }
    }
    // the look itself: only on request, and only values shaped like what is here
    if (look) {
        for (const [k, v] of Object.entries(src)) {
            if (!k.startsWith('card') || CARD_LOOK_SKIP.has(k) || CARD_LOOK_MERGE.has(k)) continue;
            const cur = s[k];
            if (cur !== undefined && (typeof cur !== typeof v || Array.isArray(cur) !== Array.isArray(v))) continue;
            s[k] = structuredClone(v);
        }
        if (!CARD_LAYOUTS[s.cardLayout]) delete s.cardLayout;
        cardStyleOf(s); cardCustomOf(s);
    }
    saveSettings();
    return r;
}

// ---------------------------------------------------------------- settings UI

function buildSettingsUI() {
    if ($id('stbs-settings')) return;
    const s = settings();
    const html = `
    <div id="stbs-settings" class="extension_settings">
        <div class="inline-drawer">
            <div class="inline-drawer-toggle inline-drawer-header">
                <b class="stbs-set-title">${FOX_SVG} ${APP_NAME} <small class="stbs-ver">v${VERSION}</small></b>
                <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
            </div>
            <div class="inline-drawer-content">
                <label class="checkbox_label"><input type="checkbox" data-set="enabled"> <span>사용하기</span></label>
                <div class="menu_button stbs-wide-btn" id="stbs-open-from-settings"><i class="fa-solid fa-book-open"></i> 독서 패널 열기</div>
                <hr>
                <label class="checkbox_label"><input type="checkbox" data-set="showHighlights"> <span>채팅에 형광펜 보이기</span></label>
                <label class="checkbox_label"><input type="checkbox" data-set="showMemoUnderline"> <span>메모만 단 문장에 점선 밑줄</span></label>
                <label class="checkbox_label"><input type="checkbox" data-set="showChapters"> <span>채팅에 챕터 구분선 보이기</span></label>
                <label class="checkbox_label"><input type="checkbox" data-set="showRibbon"> <span>책갈피 꽂은 메시지에 리본 표시</span></label>
                <label class="checkbox_label"><input type="checkbox" data-set="farReader"> <span>멀리 있는 옛날 메시지는 미리 읽기 창으로 먼저 보기</span></label>
                <label class="checkbox_label"><input type="checkbox" data-set="dailyLine"> <span>패널 맨 위에 오늘의 문장 보이기</span></label>
                <label class="checkbox_label"><input type="checkbox" data-set="resumeRead"> <span>채팅을 열면 지난번 읽던 자리로 이어 읽기 알려 주기</span></label>
                <div class="stbs-set-row"><span>패널 테마</span>
                    <select class="text_pole stbs-select" data-set-theme>${Object.entries(PANEL_THEMES).map(([k, v]) => `<option value="${k}" ${s.theme === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
                </div>
                <div class="menu_button stbs-wide-btn" id="stbs-reset-pos"><i class="fa-solid fa-arrows-to-dot"></i> 패널 위치·크기 초기화</div>
                <div class="menu_button stbs-wide-btn" id="stbs-jump-report"><i class="fa-solid fa-clipboard-list"></i> 마지막 이동 기록 보기</div>
                <div class="stbs-set-row"><span>형광펜 색상</span>
                    ${s.colors.map((c, k) => `<input type="color" data-color-set="${k}" value="${esc(c)}" title="${COLOR_NAMES[k]}">`).join('')}
                    <div class="menu_button stbs-mini" id="stbs-color-reset" title="기본 색으로">↺</div>
                </div>
                <div class="stbs-set-row stbs-color-names" title="정해 두면 독서노트에서 이름으로 골라 볼 수 있어요">
                    ${s.colors.map((c, k) => `<label><i style="background:${esc(c)}"></i><input type="text" class="text_pole" data-color-name="${k}" maxlength="12" placeholder="${COLOR_NAMES[k]} 이름" value="${esc(ownColorName(k))}"></label>`).join('')}
                </div>
                <div class="stbs-set-row"><span>형광펜 진하기</span>
                    <input type="range" class="stbs-hl-range" data-set-alpha min="${HL_ALPHA[0]}" max="${HL_ALPHA[1]}" step="1" value="${s.hlAlpha}" aria-label="형광펜 진하기"><b class="stbs-alpha-val">${s.hlAlpha}%</b>
                </div>
                <div class="stbs-hl-sample">${s.colors.map((c, k) => `<span style="--c:var(--stbs-c${k})">비가 그치면</span>`).join(' ')}</div>
                <div class="stbs-set-row"><span>형광펜 크기</span>
                    <select class="text_pole stbs-select" data-set-hl>${Object.entries(HL_SIZES).map(([k, v]) => `<option value="${k}" ${document.documentElement.dataset.stbsHl === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
                </div>
                <div class="stbs-set-row"><span>1쪽 = </span><input type="number" class="text_pole stbs-num" data-set="charsPerPage" min="100" max="5000" step="50"><span>자</span></div>
                <div class="stbs-set-note">마법봉 메뉴 → <b>책 먹는 여우</b>로 패널을 열어요. 패널 윗부분을 끌어 옮기고, 오른쪽 아래 모서리로 크기를 바꿔요. 모바일에서는 손잡이를 위아래로 끌어요.<br><code>/bookfox</code> 패널 열기 · <code>/bm</code> 마지막 메시지에 책갈피</div>
            </div>
        </div>
    </div>`;
    const host = $id('extensions_settings2') || $id('extensions_settings');
    host?.insertAdjacentHTML('beforeend', html);
    const root = $id('stbs-settings');
    if (!root) return;
    root.querySelectorAll('[data-set]').forEach(inp => {
        const k = inp.dataset.set;
        if (inp.type === 'checkbox') inp.checked = !!s[k]; else inp.value = s[k];
        inp.addEventListener('change', () => {
            s[k] = inp.type === 'checkbox' ? inp.checked : Math.max(100, Number(inp.value) || DEFAULTS[k]);
            saveSettings();
            if (k === 'enabled' && !s.enabled) { closePanel(); hideSelPopup(); }
            decorateAll();
            refreshPanel();
        });
    });
    const paintNameDots = () => root.querySelectorAll('.stbs-color-names i').forEach((i, k) => { i.style.background = s.colors[k]; });
    root.querySelectorAll('[data-color-name]').forEach(inp => {
        inp.addEventListener('input', () => {
            const names = COLOR_NAMES.map((_, k) => ownColorName(k));
            names[Number(inp.dataset.colorName)] = inp.value.trim().slice(0, 12);
            s.colorNames = names;
            saveSettings();
        });
        inp.addEventListener('change', () => refreshPanel());
    });
    root.querySelector('[data-set-alpha]').addEventListener('input', (e) => {
        s.hlAlpha = Number(e.target.value);
        applyColorVars();
        root.querySelector('.stbs-alpha-val').textContent = `${s.hlAlpha}%`;
        saveSettings();
    });
    root.querySelectorAll('[data-color-set]').forEach(inp => {
        inp.addEventListener('input', () => {
            s.colors[Number(inp.dataset.colorSet)] = inp.value;
            paintNameDots();
            applyColorVars();
            saveSettings();
        });
    });
    root.querySelector('[data-set-hl]').addEventListener('change', (e) => {
        s.hlSize = e.target.value;
        applyColorVars();
        saveSettings();
    });
    root.querySelector('#stbs-color-reset').addEventListener('click', () => {
        s.colors = [...DEFAULTS.colors];
        root.querySelectorAll('[data-color-set]').forEach((inp, k) => { inp.value = s.colors[k]; });
        paintNameDots();
        applyColorVars();
        saveSettings();
    });
    root.querySelector('#stbs-open-from-settings').addEventListener('click', () => openPanel());
    root.querySelector('#stbs-jump-report').addEventListener('click', () => openJumpReport());
    root.querySelector('[data-set-theme]').addEventListener('change', (e) => {
        s.theme = e.target.value;
        saveSettings();
        applyThemeEverywhere();
    });
    root.querySelector('#stbs-reset-pos').addEventListener('click', () => {
        s.panel = null; s.sheetH = DEFAULTS.sheetH;
        saveSettings();
        applyGeometry();
        toastr.success('위치를 처음대로 돌렸어요.');
    });
}

function buildWandItem() {
    const menu = $id('extensionsMenu');
    if (!menu || $id('stbs-wand')) return;
    const item = document.createElement('div');
    item.id = 'stbs-wand';
    item.className = 'list-group-item flex-container flexGap5 interactable';
    item.tabIndex = 0;
    item.innerHTML = `<div class="extensionsMenuExtensionButton stbs-wand-fox">${FOX_SVG}</div><span>${APP_NAME}</span>`;
    item.addEventListener('click', () => openPanel());
    menu.appendChild(item);
    // v1.21: straight to the quote cards, without the reading panel
    const card = document.createElement('div');
    card.id = 'stbs-wand-card';
    card.className = 'list-group-item flex-container flexGap5 interactable';
    card.tabIndex = 0;
    card.innerHTML = '<div class="extensionsMenuExtensionButton fa-solid fa-quote-left stbs-wand-card"></div><span>명대사 카드</span>';
    card.addEventListener('click', () => openCardPicker());
    menu.appendChild(card);
}

/**
 * "명대사 카드" from the menu: pick what goes on the card — a recent message, a highlighted line,
 * or nothing (write it yourself) — and the card editor opens right away.
 */
function openCardPicker() {
    if (!settings().enabled) { toastr.info(`${APP_NAME} 확장이 꺼져 있어요. 확장 설정에서 켜주세요.`); return; }
    if (!hasChat()) { toastr.info('채팅을 먼저 열어 주세요. 빈 카드로 시작할게요.'); openCard({ text: '' }); return; }
    const chat = ctx().chat || [];
    const rows = [];
    for (let i = chat.length - 1; i >= 0 && rows.length < 40; i--) {
        const m = chat[i];
        if (!m || isRealSystem(m)) continue;
        const t = plainKeep(m.mes);
        if (!t) continue;
        rows.push(i);
    }
    const hl = data().notes.filter(n => n.start != null && noteText(n)).slice(-30).reverse();
    const snip = (t) => esc(oneParagraph(t).slice(0, 140));
    const body = openModal('명대사 카드 만들기', `
        <div class="stbs-cpick">
            <button type="button" class="stbs-btn stbs-primary stbs-cpick-blank" data-cpick="blank"><i class="fa-solid fa-pen"></i> 빈 카드에 직접 쓰기</button>
            <button type="button" class="stbs-btn stbs-cpick-blank" data-cpick="talk" aria-pressed="false"><i class="fa-solid fa-comments"></i> <span>메시지 여러 개를 대화 카드로</span></button>
            <div class="stbs-hint stbs-talk-only">담을 메시지를 차례로 누르세요. 처음과 끝만 고르고 「사이도 고르기」를 눌러도 돼요.</div>
            <input type="search" class="text_pole stbs-cpick-q" placeholder="메시지에서 찾기…">
            ${hl.length ? `<div class="stbs-cx-h stbs-talk-hide">칠한 문장 <span class="stbs-dim">${hl.length}</span></div>
            <div class="stbs-cpick-list stbs-talk-hide">${hl.map(n => `<button type="button" class="stbs-cpick-row" data-cpick-note="${esc(n.id)}"><span class="stbs-cpick-who"><i class="fa-solid fa-highlighter" style="color:${esc(settings().colors[n.color ?? 0] || '#ffe066')}"></i> ${esc(speaker(n.mesId))} · #${n.mesId}</span><span class="stbs-cpick-txt">${snip(noteText(n))}</span></button>`).join('')}</div>` : ''}
            <div class="stbs-cx-h" style="white-space:nowrap">메시지 <span class="stbs-dim stbs-talk-hide">전체로 · 번역도 함께</span></div>
            <div class="stbs-cpick-list" data-cpick-msgs>${rows.map(i => `<button type="button" class="stbs-cpick-row" data-cpick-mes="${i}"><span class="stbs-cpick-who">${esc(speaker(i))} · #${i}${chat[i]?.extra?.display_text ? ' · <i class="fa-solid fa-language"></i>' : ''}</span><span class="stbs-cpick-txt">${snip(plainKeep(chat[i].mes))}</span></button>`).join('')}</div>
            <div class="stbs-talk-bar stbs-talk-only">
                <div class="stbs-row stbs-wrap"><b data-talk-n></b><button type="button" class="stbs-chip" data-talk-fill hidden>사이도 고르기</button><button type="button" class="stbs-chip" data-talk-opt="say" title="따옴표 안의 말만 담아요">대사만</button>${chat.some(m => m?.extra?.display_text) ? '<button type="button" class="stbs-chip active" data-talk-opt="tr" title="채팅에 보이는 번역문을 담아요">번역문으로</button>' : ''}</div>
                <button type="button" class="stbs-btn stbs-primary" data-talk-go><i class="fa-solid fa-comments"></i> 대화 카드 만들기</button>
            </div>
        </div>`);
    // v1.26 several messages → one conversation card
    const box = body.querySelector('.stbs-cpick'), picked = new Set(), opt = { say: false, tr: chat.some(m => m?.extra?.display_text) };
    let multi = false;
    const between = () => { const a = [...picked].sort((x, y) => x - y), out = []; for (let i = a[0] + 1; i < a[a.length - 1]; i++) if (!picked.has(i) && chat[i] && !isRealSystem(chat[i]) && plainKeep(chat[i].mes)) out.push(i); return out; };
    const paintPick = () => {
        box.classList.toggle('multi', multi);
        const tb = body.querySelector('[data-cpick="talk"]');
        tb.setAttribute('aria-pressed', String(multi)); tb.querySelector('span').textContent = multi ? '한 개만 고르기로 돌아가기' : '메시지 여러 개를 대화 카드로';
        body.querySelectorAll('[data-cpick-mes]').forEach(b => { const on = multi && picked.has(Number(b.dataset.cpickMes)); b.classList.toggle('on', on); if (multi) b.setAttribute('aria-pressed', String(on)); else b.removeAttribute('aria-pressed'); });
        body.querySelector('[data-talk-n]').textContent = picked.size ? `${picked.size}개 골랐어요` : '아직 안 골랐어요';
        body.querySelector('[data-talk-fill]').hidden = picked.size < 2 || !between().length;
        body.querySelector('[data-talk-go]').classList.toggle('disabled', !picked.size);
    };
    paintPick();
    const q = body.querySelector('.stbs-cpick-q');
    q?.addEventListener('input', debounce(() => {
        const v = q.value.trim().toLowerCase();
        const list = body.querySelector('[data-cpick-msgs]');
        const row = (i) => `<button type="button" class="stbs-cpick-row" data-cpick-mes="${i}"><span class="stbs-cpick-who">${esc(speaker(i))} · #${i}</span><span class="stbs-cpick-txt">${snip(plainKeep(chat[i].mes))}</span></button>`;
        if (!v) { list.innerHTML = rows.map(row).join(''); paintPick(); return; }
        // search the whole chat, not only the recent ones
        const hits = [];
        for (let i = chat.length - 1; i >= 0 && hits.length < 60; i--) { const m = chat[i]; if (m && !isRealSystem(m) && plainKeep(m.mes).toLowerCase().includes(v)) hits.push(i); }
        list.innerHTML = hits.length ? hits.map(row).join('') : '<div class="stbs-hint">찾는 말이 있는 메시지가 없어요.</div>';
        paintPick();
    }, 200));
    body.addEventListener('click', (e) => {
        if (e.target.closest('[data-cpick="blank"]')) { openCard({ text: '' }); return; }
        const n = e.target.closest('[data-cpick-note]');
        if (n) { const note = getNote(n.dataset.cpickNote); if (note) openCard({ note }); return; }
        if (e.target.closest('[data-cpick="talk"]')) { multi = !multi; paintPick(); return; }
        const op = e.target.closest('[data-talk-opt]');
        if (op) { const k = op.dataset.talkOpt; opt[k] = !opt[k]; op.classList.toggle('active', opt[k]); return; }
        const add = (list) => { for (const i of list) { if (picked.size >= TALK_MAX) { toastr.info(`한 장에 ${TALK_MAX}개까지 담을 수 있어요.`); break; } picked.add(i); } paintPick(); };
        if (e.target.closest('[data-talk-fill]')) { add(between()); return; }
        if (e.target.closest('[data-talk-go]')) { if (picked.size) openTalkCard([...picked].sort((a, b) => a - b), opt); return; }
        const m = e.target.closest('[data-cpick-mes]');
        if (m && multi) { const i = Number(m.dataset.cpickMes); if (picked.delete(i)) paintPick(); else add([i]); return; }
        if (m) openCard({ mesId: Number(m.dataset.cpickMes) });
    });
}

const TALK_MAX = 30;
/** v1.26 the picked messages as one conversation. say: only what is said (inside quotes); tr: the translation shown in the chat. */
function openTalkCard(ids, { say = false, tr = false } = {}) {
    const s = settings(), chat = ctx().chat || [], names = new Map(), list = [];
    const others = new Set(ids.filter(i => !chat[i]?.is_user).map(speaker));
    for (const i of ids) {
        const m = chat[i];
        if (!m) continue;
        const me = !!m.is_user, who = oneParagraph(speaker(i)) || (me ? '나' : '상대');
        const name = me && others.has(who) ? `${who}(나)` : who;
        if (!names.has(name)) names.set(name, { name, me, ...avatarUrls(i) });
        let text = plainKeep(tr && m.extra?.display_text ? m.extra.display_text : m.mes);
        if (say) {
            const said = (text.match(/“[^”]+”|"[^"\n]+"|「[^」]+」|『[^』]+』/g) || []).map(x => x.slice(1, -1).trim()).filter(Boolean);
            if (!said.length) continue;
            text = said.join('\n');
        }
        if (text) list.push({ name, text });
    }
    if (!list.length) { toastr.info(say ? '고른 메시지에 따옴표로 된 대사가 없어요. 「대사만」을 끄고 만들어 보세요.' : '담을 글이 없어요.'); return; }
    s.cardLayout = 'chat'; saveSettings();
    const used = [...names.values()].filter(n => list.some(b => b.name === n.name));
    openCard({ text: talkText(list), mesId: ids[0], who: used.map(n => n.name).join(' · '), talk: { names: used } });
}

// ---------------------------------------------------------------- slash commands

function registerCommands() {
    const { SlashCommandParser, SlashCommand, SlashCommandArgument, SlashCommandNamedArgument, ARGUMENT_TYPE } = ctx();
    if (!SlashCommandParser || !SlashCommand) return;
    try {
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'bookfox',
            aliases: ['bookshelf'],
            callback: (_args, value) => { const v = String(value ?? '').trim(); if (v === 'debug') openJumpReport(); else openPanel(v || undefined); return ''; },
            returns: 'nothing',
            unnamedArgumentList: [SlashCommandArgument.fromProps({
                description: 'tab: toc | bookmarks | notes | search | stats | trash (debug = last jump log)',
                typeList: [ARGUMENT_TYPE.STRING],
                isRequired: false,
                enumList: [...TABS.map(t => t[0]), 'trash', 'debug'],
            })],
            helpString: '<div>책 먹는 여우 독서 패널을 엽니다. 예: <code>/bookfox notes</code></div>',
        }));
        // at=N (message number, negative counts from the end; default: the last message)
        const atArg = () => SlashCommandNamedArgument?.fromProps
            ? SlashCommandNamedArgument.fromProps({ name: 'at', description: '메시지 번호 (비우면 마지막 메시지, -2는 끝에서 두 번째)', typeList: [ARGUMENT_TYPE.NUMBER], isRequired: false })
            : null;
        const named = () => [atArg()].filter(Boolean);
        const target = (args) => {
            if (!settings().enabled) { toastr.info(`${APP_NAME} 확장이 꺼져 있어요. 확장 설정에서 켜주세요.`); return null; }
            const len = ctx().chat?.length ?? 0;
            if (!len || !hasChat()) { toastr.info('채팅을 먼저 열어 주세요.'); return null; }
            let i = args?.at === undefined || args.at === '' ? len - 1 : Number(args.at);
            if (!Number.isInteger(i)) { toastr.warning('at= 에는 메시지 번호를 적어 주세요.'); return null; }
            if (i < 0) i = len + i;
            if (i < 0 || i >= len) { toastr.warning(`${args.at}번 메시지가 없어요.`); return null; }
            return i;
        };
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'bm',
            callback: async (args, value) => {
                const i = target(args);
                if (i === null) return '';
                if (bookmarkAt(i)) { await toggleBookmark(i, false); return ''; }
                data().bookmarks.push({ id: uid(), mesId: i, label: String(value ?? '').trim(), created: Date.now(), ...anchorOf(i) });
                persist(); decorateMessage(i); refreshPanel();
                toastr.success('🦊 책갈피를 꽂았어요.');
                return String(i);
            },
            returns: '책갈피를 꽂은 메시지 번호',
            namedArgumentList: named(),
            unnamedArgumentList: [SlashCommandArgument.fromProps({ description: '책갈피 이름 (선택)', typeList: [ARGUMENT_TYPE.STRING], isRequired: false })],
            helpString: '<div>메시지에 책갈피를 꽂습니다(이미 있으면 뺍니다). 예: <code>/bm 고백 장면</code>, <code>/bm at=12 첫 만남</code></div>',
        }));
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'chapter',
            callback: async (args, value) => {
                const i = target(args);
                if (i === null) return '';
                const d = data();
                const num = sortedChapters().filter(c => c.mesId < i).length + 1;
                const title = String(value ?? '').trim() || `${num}장`;
                const existing = d.chapters.find(c => c.mesId === i);
                if (existing) existing.title = title;
                else d.chapters.push({ id: uid(), mesId: i, title, created: Date.now(), ...anchorOf(i) });
                persist(); decorateChapters(); refreshPanel();
                toastr.success(`🦊 ${existing ? '챕터 이름을 바꿨어요' : '새 챕터를 열었어요'}: ${title}`);
                return String(i);
            },
            returns: '챕터가 시작하는 메시지 번호',
            namedArgumentList: named(),
            unnamedArgumentList: [SlashCommandArgument.fromProps({ description: '챕터 제목', typeList: [ARGUMENT_TYPE.STRING], isRequired: false })],
            helpString: '<div>이 메시지부터 새 챕터를 엽니다(이미 챕터면 이름만 바꿉니다). 예: <code>/chapter 비 오는 서점</code>, <code>/chapter at=40 재회</code></div>',
        }));
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'memo',
            callback: async (args, value) => {
                const i = target(args);
                if (i === null) return '';
                const text = String(value ?? '').trim();
                if (!text) { openMemoEditor({ mesId: i }); return ''; }
                createNote({ mesId: i, memo: text });
                toastr.success('🦊 메모를 남겼어요.');
                return String(i);
            },
            returns: '메모를 단 메시지 번호',
            namedArgumentList: named(),
            unnamedArgumentList: [SlashCommandArgument.fromProps({ description: '메모 내용 (#태그 가능, 비우면 메모 창이 열려요)', typeList: [ARGUMENT_TYPE.STRING], isRequired: false })],
            helpString: '<div>메시지 전체에 메모를 남깁니다. 예: <code>/memo 여기서 복선 #떡밥</code>, <code>/memo at=-2 다시 읽기</code></div>',
        }));
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'quotecard',
            aliases: ['bfcard'],
            callback: async (args) => {
                const i = target(args);
                if (i === null) return '';
                openCard({ mesId: i });
                return '';
            },
            returns: 'nothing',
            namedArgumentList: named(),
            helpString: '<div>메시지로 명대사 카드 편집 창을 엽니다. 예: <code>/quotecard</code>, <code>/quotecard at=12</code></div>',
        }));
    } catch (err) {
        console.warn('[BookFox] slash command registration failed', err);
    }
}

// ---------------------------------------------------------------- wiring

/** A translation typed while the chat was swapped away: waits in the settings until its chat is open again. */
function keepPendingTrans(chat, id, trans) {
    if (!chat || !id) return;
    const s = settings();
    const list = (Array.isArray(s.pendingTrans) ? s.pendingTrans : []).filter(p => !(p.chat === chat && p.id === id));
    list.push({ chat, id, trans: String(trans).slice(0, 20000), at: Date.now() });
    s.pendingTrans = list.slice(-20);
    saveSettings();
}
function applyPendingTrans() {
    const s = settings();
    if (!Array.isArray(s.pendingTrans) || !s.pendingTrans.length || !hasChat()) return;
    const here = ctx().getCurrentChatId?.();
    const week = Date.now() - 7 * 864e5;
    let used = 0;
    s.pendingTrans = s.pendingTrans.filter(p => {
        if (!p || p.at < week) return false;                       // too old: forget it
        if (p.chat !== here) return true;
        const n = getNote(p.id);
        if (n) { if (p.trans) n.trans = p.trans; else delete n.trans; used++; }
        return false;
    });
    saveSettings();
    if (used) { persist(); refreshPanel(); toastr.info(`🦊 저장이 덜 된 번역 ${used}개를 노트에 넣어 뒀어요.`); }
}

// ---- v1.25 · 이어 읽기: remember the message you were reading (your own scrolling only), offer it on the next visit
let lastReadInput = 0, ownScroll = false, resumeToast = null;
function noteReadPlace() {
    // SillyTavern scrolling by itself is not reading; a flick that glides on after the finger is gone still is
    if (!settings().enabled || !hasChat() || !ownScroll) return;
    ownScroll = false;
    const id = ctx().getCurrentChatId?.(), m = viewMesId();
    if (!id || m == null) return;
    rememberReadAt(id, m);
}
function rememberReadAt(id, m) {
    const s = settings();
    if (!s.readAt || typeof s.readAt !== 'object' || Array.isArray(s.readAt)) s.readAt = {};
    if (s.readAt[id]?.m === m) return;
    delete s.readAt[id];
    s.readAt[id] = { m, at: Date.now() };
    const keys = Object.keys(s.readAt);
    for (const k of keys.slice(0, Math.max(0, keys.length - 150))) delete s.readAt[k];
    saveSettings();
}
function offerResume() {
    ownScroll = false;
    if (resumeToast) { toastr.clear(resumeToast); resumeToast = null; }
    const s = settings(), id = ctx().getCurrentChatId?.();
    if (!s.enabled || !s.resumeRead || !id || pendingJump?.chatId === id) return;
    const m = s.readAt?.[id]?.m, n = ctx().chat?.length ?? 0;
    if (!Number.isInteger(m) || m >= n - 2) return;                 // you had read to the end
    setTimeout(() => {
        if (ctx().getCurrentChatId?.() !== id || pendingJump || jumpBusy) return;
        const el = document.querySelector(`#chat .mes[mesid="${m}"]`), r = el?.getBoundingClientRect();
        if (r && r.bottom > 0 && r.top < innerHeight) return;            // already in sight
        resumeToast = toastr.info(`#${m}번 메시지까지 읽었어요. 여기를 누르면 이어서 읽어요.`, '🦊 이어 읽기', {
            timeOut: 9000, extendedTimeOut: 4000, closeButton: true,
            onclick: () => { resumeToast = null; lastReadInput = Date.now(); jumpTo(m); },
        });
    }, 900);
}

function onChatChanged() {
    offerResume();
    hideSelPopup();
    closeModal();
    staleNotes.clear();
    ui.q = ''; ui.chapterScope = 'all'; ui.noteFilter = 'all'; ui.scrap = null; endSelecting();
    ui.noteTag = ''; ui.dailyShift = 0;
    library.at = 0;
    stopDecorateLater();
    reconcile();
    applyPendingTrans();
    setTimeout(decorateAll, 50);
    refreshPanel();
    runPendingJump();
}

function bindGlobal() {
    const { event_types: E } = ctx();
    // every SillyTavern event starts from fresh state (it may have just swapped the chat)
    const eventSource = { on: (ev, fn) => ctx().eventSource.on(ev, (...a) => { ctxMemo = null; return fn(...a); }) };
    eventSource.on(E.CHAT_CHANGED, onChatChanged);
    // 이어 읽기: only scrolling you do counts; sending a message means you are at the end
    const chatEl = $id('chat');
    const markInput = () => { lastReadInput = Date.now(); };
    ['wheel', 'touchmove', 'pointerdown', 'keydown'].forEach(ev => (ev === 'keydown' ? document : chatEl)?.addEventListener(ev, markInput, { passive: true }));
    const placeSoon = debounce(noteReadPlace, 1200);
    chatEl?.addEventListener('scroll', () => { if (Date.now() - lastReadInput < 2500) ownScroll = true; placeSoon(); }, { passive: true });
    if (E.MESSAGE_SENT) eventSource.on(E.MESSAGE_SENT, () => { const id = ctx().getCurrentChatId?.(); const n = ctx().chat?.length ?? 0; if (id && n) rememberReadAt(id, n - 1); });
    // the user is writing / a reply is coming: stop holding the old position so the chat can follow
    for (const ev of [E.CHAT_CHANGED, E.MESSAGE_SENT, E.GENERATION_STARTED]) if (ev) eventSource.on(ev, () => { releaseHold?.('chat activity'); releaseGuard?.('chat activity'); });
    const one = (id) => { const i = Number(id); if (!isNaN(i)) { decorateMessage(i); if (data().chapters.some(c => c.mesId === i)) decorateChapters(); } };
    eventSource.on(E.CHARACTER_MESSAGE_RENDERED, one);
    eventSource.on(E.USER_MESSAGE_RENDERED, one);
    if (E.MESSAGE_UPDATED) eventSource.on(E.MESSAGE_UPDATED, one);
    eventSource.on(E.MESSAGE_SWIPED, (id) => setTimeout(() => one(id), 0));
    // The text of message i changed in place (edit, swipe, regenerate, continue): its items stay put, keep their fingerprints fresh.
    const refreshAnchors = (id) => {
        const i = Number(id);
        if (!hasChat() || isNaN(i)) return;
        const d = data();
        let changed = false;
        const own = sigAt(i);
        for (const item of [...d.bookmarks, ...d.chapters, ...d.notes]) {
            if (item.mesId === i && item.sig !== own) { item.sig = own; changed = true; }
            if (item.mesId === i + 1 && item.psig !== own) { item.psig = own; changed = true; }
        }
        chatRev++;
        if (changed) { persist(); refreshPanel(); }
    };
    eventSource.on(E.MESSAGE_EDITED, refreshAnchors);
    eventSource.on(E.MESSAGE_SWIPED, refreshAnchors);
    if (E.MESSAGE_UPDATED) eventSource.on(E.MESSAGE_UPDATED, refreshAnchors);
    eventSource.on(E.MESSAGE_RECEIVED, refreshAnchors);
    eventSource.on(E.MESSAGE_DELETED, () => { chatRev++; reconcile(); setTimeout(decorateAll, 30); refreshPanel(); });
    if (E.MORE_MESSAGES_LOADED) eventSource.on(E.MORE_MESSAGES_LOADED, () => decorateAll());

    // message buttons (delegated)
    $(document).on('click', '.stbs-mes-btn', function (e) {
        e.stopPropagation();
        if (!settings().enabled) { toastr.info(`${APP_NAME} 확장이 꺼져 있어요.`); return; }
        if (!hasChat()) { toastr.info('채팅을 먼저 열어 주세요.'); return; }
        const i = Number($(this).closest('.mes').attr('mesid'));
        if (isNaN(i)) return;
        const act = this.dataset.stbs;
        closeMesMenu(this);
        if (act === 'bookmark') toggleBookmark(i);
        else if (act === 'chapter') addChapter(i);
        else if (act === 'memo') openMemoEditor({ mesId: i });
        else if (act === 'card') openCard({ mesId: i });
    });

    // chapter divider click -> TOC
    $(document).on('click', '#chat .stbs-chapter-div', () => openPanel('toc'));

    // highlight click -> note popup
    $(document).on('click', '#chat mark.stbs-hl', function (e) {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed) return;
        e.stopPropagation();
        showNotePopup(this.dataset.note, this.getBoundingClientRect());
    });

    document.addEventListener('selectionchange', onSelectionChange);
    document.addEventListener('pointerdown', (e) => {
        if (!e.target.closest?.('#stbs-sel-pop')) hideSelPopup();
        raiseOrLowerPanel(e.target);
    }, true);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            hideSelPopup();
            // Close only our top-most window; stop the browser from also closing the panel window underneath.
            if ($id('stbs-modal')) { e.preventDefault(); e.stopPropagation(); closeModal(); }
        }
    });
    $id('chat')?.addEventListener('scroll', repositionPopup, { passive: true });
}

function injectTemplateButtons() {
    const tpl = document.querySelector('#message_template .mes');
    if (tpl) ensureMesButtons(tpl);
    document.querySelectorAll('#chat .mes').forEach(ensureMesButtons);
}

(function init() {
    const s0 = settings();
    if (!s0.v12) { s0.theme = 'auto'; s0.cardTheme = s0.cardTheme === 'paper' ? 'fox' : s0.cardTheme; s0.v12 = true; delete s0.showFab; delete s0.showSendButton; delete s0.fab; saveSettings(); }
    applyColorVars();
    injectTemplateButtons();
    bindGlobal();
    registerCommands();
    const { eventSource, event_types } = ctx();
    eventSource.on(event_types.APP_READY, () => {
        ctxMemo = null;
        buildSettingsUI();
        buildWandItem();
        document.getElementById('stbs-font')?.remove();
        document.getElementById('stbs-font-sans')?.remove();
        $id('stbs-send-btn')?.remove();
        $id('stbs-fab')?.remove();
        injectTemplateButtons();
        reconcile();
        decorateAll();
    });
    console.log('[BookFox] loaded');
})();
