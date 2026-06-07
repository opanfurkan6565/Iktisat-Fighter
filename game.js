// İKTİSAT FIGHTER - Main Game
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.style.cursor = 'pointer';
initMouse(canvas);

// Resize
function resize() {
    const r = W / H, ww = window.innerWidth, wh = window.innerHeight;
    let cw, ch;
    if (ww / wh > r) { ch = wh; cw = ch * r; } else { cw = ww; ch = cw / r; }
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
}
window.addEventListener('resize', resize); resize();

// Game state
let gameState = 'auth', menuSel = 0, charSel1 = 0, charSel2 = 1;
let settingsSel = 0, draggingSlider = -1;
let p1Ready = false, p2Ready = false, isStory = false;
let fighter1, fighter2, ai, storyIdx = 0, storyChar = 0;
let vsTimer = 0, roundResult = '', resultTimer = 0;
let typewriterText = '', typewriterIdx = 0, typewriterTimer = 0;
let screenShake = 0, tick = 0;
let bubbles = [];
let isBossFight = false;
let isSurvival = false, survivalWave = 0, survivalEnemies = [], survivalAIs = [], survivalChar = 0;
let freezeTimer = 0, buhranTextTimer = 0;
let survivalLeaderboard = [];

// ── AUTH SYSTEM ──
let currentUser = null;
let isAdmin = false;
const ADMIN_EMAIL = 'opanfurkan1365@gmail.com';
const ADMIN_PASS = '6565';
let authState = 'choose'; // 'choose', 'register', 'login'
let authFields = { email: '', password: '', nickname: '', loginId: '', loginPass: '' };
let authFocusIdx = 0;
let authError = '';
let authCursorBlink = 0;
let lbDeleteHover = -1; // which leaderboard entry is hovered for deletion

function loadUsers() {
    try { return JSON.parse(localStorage.getItem('iktisatUsers') || '[]'); }
    catch (e) { return []; }
}
function saveUser(email, password, nickname) {
    const users = loadUsers();
    if (users.find(u => u.email === email)) return 'Bu e-posta zaten kayıtlı!';
    if (users.find(u => u.nickname.toLowerCase() === nickname.toLowerCase())) return 'Bu nickname zaten kullanılıyor!';
    users.push({ email, password, nickname });
    localStorage.setItem('iktisatUsers', JSON.stringify(users));
    return null;
}
function loginUser(identifier, password) {
    const users = loadUsers();
    const user = users.find(u =>
        (u.nickname.toLowerCase() === identifier.toLowerCase() || u.email.toLowerCase() === identifier.toLowerCase())
        && u.password === password
    );
    return user || null;
}
function checkAdmin(user) {
    return user && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}
function logoutUser() {
    currentUser = null;
    isAdmin = false;
    localStorage.removeItem('iktisatSession');
    authState = 'choose';
    authFields = { email: '', password: '', nickname: '', loginId: '', loginPass: '' };
    authFocusIdx = 0;
    authError = '';
    gameState = 'auth';
}
// Session persistence
function loadSession() {
    try {
        const s = JSON.parse(localStorage.getItem('iktisatSession'));
        if (s && s.nickname) {
            const users = loadUsers();
            const u = users.find(u => u.nickname === s.nickname && u.email === s.email);
            if (u) { currentUser = u; isAdmin = checkAdmin(u); return true; }
        }
    } catch (e) {}
    return false;
}
function saveSession() {
    if (currentUser) localStorage.setItem('iktisatSession', JSON.stringify({ nickname: currentUser.nickname, email: currentUser.email }));
}
// Auto-login if session exists
if (loadSession()) gameState = 'menu';

function loadLeaderboard() { try { survivalLeaderboard = JSON.parse(localStorage.getItem('iktisatLB') || '[]'); } catch (e) { survivalLeaderboard = []; } }
function saveLeaderboard(wave) {
    loadLeaderboard();
    const name = currentUser ? currentUser.nickname : 'Oyuncu';
    survivalLeaderboard.push({ name, wave, date: Date.now() });
    survivalLeaderboard.sort((a, b) => b.wave - a.wave);
    if (survivalLeaderboard.length > 10) survivalLeaderboard.length = 10;
    localStorage.setItem('iktisatLB', JSON.stringify(survivalLeaderboard));
}
loadLeaderboard();
const storyText = "Uzun yıllar önce fakültede herkes\nRecep'in önderliğinde mutlu mesut\nyaşıyorlardı...\n\nAma bir gün bir fitne çıktı,\no gün nifak tohumları ekildi.\n\nO günden beri fakültede bilgi yerine\nyumruklar ve tekmeler konuşuyor.\nFakültenin kaderi senin ellerinde!\n\nKarakterini seç ve savaşmaya başla!\nBaşarmak zorundasın,\nöğrencilerin umudusun!";
const victoryText = "TEBRİKLER!\n\nArtık İktisat Fakültesi'nin\nDekanı SİZSİNİZ!";
const bossIntroText1 = "TEBRİK EDERİM YENİ DEKAN!";
const bossIntroText2 = "AA bu o... hayır olamaz...\nsenlede mi dövüşmek zorundayım?!";
const bossVictoryText = "Biliyoruz yoruldun ama kazandın\ntebrikler artık Siyasal Bilgiler\nFakültesi dekanı sensin!";

// Stars for menu bg
const stars = [];
for (let i = 0; i < 80; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 2 + 1, sp: Math.random() * 0.5 + 0.1 });

// ── DRAW HELPERS ──
function drawText(txt, x, y, size, col, align) {
    ctx.font = size + 'px "Press Start 2P",monospace';
    ctx.fillStyle = col || '#fff';
    ctx.textAlign = align || 'center';
    ctx.fillText(txt, x, y);
}
function drawTextGlow(txt, x, y, size, col, glow, align) {
    ctx.shadowColor = glow; ctx.shadowBlur = 8;
    drawText(txt, x, y, size, col, align);
    ctx.shadowBlur = 0;
}
function drawBar(x, y, w, h, val, max, col1, col2) {
    ctx.fillStyle = '#111'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#333'; ctx.fillRect(x, y, w, h);
    const pct = val / max;
    const grd = ctx.createLinearGradient(x, y, x + w * pct, y);
    grd.addColorStop(0, col1); grd.addColorStop(1, col2);
    ctx.fillStyle = grd; ctx.fillRect(x, y, w * pct, h);
}

function drawSpeechBubble(x, y, text, facing) {
    if (!text) return;
    ctx.save();
    ctx.font = '6px "Press Start 2P",monospace';
    const words = text.split(' ');
    let lines = [], cur = '';
    words.forEach(w => {
        if ((cur + w).length > 20) { lines.push(cur); cur = w + ' '; }
        else cur += w + ' ';
    });
    if (cur) lines.push(cur);
    const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 16;
    const h = lines.length * 8 + 12;
    const bx = x + (facing === 1 ? w / 2 - 5 : -w / 2 + 5);
    const by = y - h - 18;

    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fillRect(bx - w / 2, by, w, h);
    ctx.strokeStyle = '#222'; ctx.lineWidth = 1;
    ctx.strokeRect(bx - w / 2, by, w, h);

    ctx.beginPath();
    ctx.moveTo(bx + (facing === 1 ? -w / 4 : w / 4), by + h);
    ctx.lineTo(x, y - 5);
    ctx.lineTo(bx + (facing === 1 ? -w / 4 + 6 : w / 4 - 6), by + h);
    ctx.fill(); ctx.stroke();

    lines.forEach((l, i) => drawText(l.trim(), bx, by + 10 + i * 8, 6, '#111'));
    ctx.restore();
}
function drawBg() {
    // Sky gradient
    const grd = ctx.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#0a0a2e'); grd.addColorStop(0.6, '#1a1a4e'); grd.addColorStop(1, '#2a1a1a');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
}
function drawArenaBg() {
    const grd = ctx.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#1a0a2e'); grd.addColorStop(0.5, '#0a1a3e'); grd.addColorStop(1, '#1a2a1a');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
    // Buildings
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(20, 120, 60, 100); ctx.fillRect(100, 140, 40, 80);
    ctx.fillRect(340, 130, 50, 90); ctx.fillRect(410, 145, 55, 75);
    // Windows
    ctx.fillStyle = '#ffdd44';
    for (let bx of [25, 35, 45, 55, 65]) for (let by of [130, 145, 160, 175]) { if (Math.random() > 0.3) ctx.fillRect(bx, by, 4, 5); }
    for (let bx of [345, 355, 365]) for (let by of [140, 155, 170]) { if (Math.random() > 0.3) ctx.fillRect(bx, by, 4, 5); }
    // Ground
    ctx.fillStyle = '#2a2a1a'; ctx.fillRect(0, GROUND + 2, W, H - GROUND);
    ctx.fillStyle = '#3a3a2a'; ctx.fillRect(0, GROUND + 2, W, 3);
    // Columns
    ctx.fillStyle = '#3a3a4a';
    ctx.fillRect(180, 160, 8, 62); ctx.fillRect(220, 170, 8, 52);
    ctx.fillRect(260, 165, 8, 57); ctx.fillRect(300, 160, 8, 62);
    // Roof
    ctx.fillStyle = '#2a2a3a';
    ctx.fillRect(175, 155, 140, 8);
}
function drawStars() {
    stars.forEach(s => {
        s.y += s.sp; if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
        ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.sin(tick * 0.05 + s.x) * 0.3})`;
        ctx.fillRect(s.x | 0, s.y | 0, s.s | 0, s.s | 0);
    });
}
function drawCharPortrait(ch, x, y, w, h, selected) {
    ctx.fillStyle = selected ? ch.colors.accent : '#1a1a2a';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = selected ? ch.colors.accent : '#333';
    ctx.lineWidth = selected ? 2 : 1;
    ctx.strokeRect(x, y, w, h);
    // Mini character
    const cx = x + w / 2, cy = y + h / 2 + 4;
    ctx.fillStyle = ch.colors.shirt; ctx.fillRect(cx - 5, cy - 8, 10, 10);
    ctx.fillStyle = ch.colors.skin; ctx.fillRect(cx - 4, cy - 15, 8, 8);
    ctx.fillStyle = ch.colors.hair; ctx.fillRect(cx - 4, cy - 17, 9, 3);
    ctx.fillStyle = ch.colors.pants; ctx.fillRect(cx - 4, cy + 2, 4, 6); ctx.fillRect(cx + 1, cy + 2, 4, 6);
    // Name
    drawText(ch.name, x + w / 2, y + h - 2, 6, '#fff');
}

// ── DRAW BUTTON HELPER ──
function drawButton(txt, x, y, w, h, selected, hovered) {
    const active = selected || hovered;
    ctx.fillStyle = active ? 'rgba(255,107,43,0.2)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = active ? '#ff6b2b' : '#333';
    ctx.lineWidth = active ? 2 : 1;
    ctx.strokeRect(x, y, w, h);
    if (selected) drawText('►', x + 8, y + h / 2 + 3, 7, '#ff6b2b', 'left');
    drawText(txt, x + w / 2, y + h / 2 + 3, 7, active ? '#ff6b2b' : '#888');
}

function drawSlider(label, x, y, w, val, col) {
    drawText(label, x, y, 5, '#ccc', 'left');
    const sx = x + 120, sw = w - 120, sh = 8;
    ctx.fillStyle = '#222'; ctx.fillRect(sx, y - 6, sw, sh);
    ctx.fillStyle = '#444'; ctx.fillRect(sx, y - 6, sw, sh);
    const fillW = sw * val;
    const grd = ctx.createLinearGradient(sx, 0, sx + fillW, 0);
    grd.addColorStop(0, col); grd.addColorStop(1, col + '88');
    ctx.fillStyle = grd; ctx.fillRect(sx, y - 6, fillW, sh);
    // Knob
    ctx.fillStyle = '#fff';
    ctx.fillRect(sx + fillW - 3, y - 8, 6, 12);
    drawText(Math.round(val * 100) + '%', sx + sw + 15, y, 4, '#aaa', 'left');
    return { x: sx, y: y - 8, w: sw, h: 14 };
}

// ── SCREENS ──

// Auth input field drawing helper
function drawInputField(label, x, y, w, value, isFocused, isPassword) {
    // Label
    drawText(label, x + w / 2, y - 4, 5, '#ccc');
    // Field box
    ctx.fillStyle = isFocused ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(x, y, w, 18);
    ctx.strokeStyle = isFocused ? '#ff6b2b' : '#555';
    ctx.lineWidth = isFocused ? 2 : 1;
    ctx.strokeRect(x, y, w, 18);
    // Text
    const displayText = isPassword ? '•'.repeat(value.length) : value;
    ctx.save();
    ctx.font = '9px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.fillText(displayText, x + 6, y + 12);
    // Cursor blink
    if (isFocused && Math.floor(authCursorBlink / 30) % 2 === 0) {
        const textW = ctx.measureText(displayText).width;
        ctx.fillStyle = '#ff6b2b';
        ctx.fillRect(x + 6 + textW, y + 4, 1, 10);
    }
    ctx.restore();
}

function drawAuth() {
    drawBg(); drawStars();
    const ty = 50 + Math.sin(tick * 0.03) * 3;
    drawTextGlow('İKTİSAT', W / 2, ty, 20, '#ff6b2b', '#ff4400');
    drawTextGlow('FIGHTER', W / 2, ty + 28, 20, '#00d4ff', '#0088ff');
    drawText('Hoş geldiniz!', W / 2, ty + 52, 5, '#aaa');

    const items = ['KAYIT OL', 'GİRİŞ YAP'];
    items.forEach((item, i) => {
        const bx = W / 2 - 80, by = 150 + i * 28, bw = 160, bh = 22;
        const hovered = mouseInRect(bx, by, bw, bh);
        drawButton(item, bx, by, bw, bh, authFocusIdx === i, hovered);
    });
    drawText('↑↓ Seç  ENTER/Tıkla Onayla', W / 2, H - 10, 4, '#444');
}

function drawRegister() {
    drawBg(); drawStars();
    drawTextGlow('KAYIT OL', W / 2, 28, 12, '#ff6b2b', '#ff4400');
    if (authError) drawText(authError, W / 2, 48, 4, '#ff4444');

    const fx = W / 2 - 100, fw = 200;
    drawInputField('E-POSTA', fx, 65, fw, authFields.email, authFocusIdx === 0, false);
    drawInputField('ŞİFRE', fx, 105, fw, authFields.password, authFocusIdx === 1, true);
    drawInputField('NICKNAME', fx, 145, fw, authFields.nickname, authFocusIdx === 2, false);

    // Submit button
    const bx = W / 2 - 70, by = 185, bw = 140, bh = 22;
    const bHover = mouseInRect(bx, by, bw, bh);
    drawButton('KAYIT OL', bx, by, bw, bh, authFocusIdx === 3, bHover);
    // Back
    const bbx = W / 2 - 40, bby = 215, bbw = 80, bbh = 18;
    const bbHover = mouseInRect(bbx, bby, bbw, bbh);
    drawButton('◄ GERİ', bbx, bby, bbw, bbh, authFocusIdx === 4, bbHover);
    drawText('TAB: Sonraki alan', W / 2, H - 10, 4, '#444');
}

function drawLogin() {
    drawBg(); drawStars();
    drawTextGlow('GİRİŞ YAP', W / 2, 35, 12, '#00d4ff', '#0088ff');
    if (authError) drawText(authError, W / 2, 55, 4, '#ff4444');

    const fx = W / 2 - 100, fw = 200;
    drawInputField('NİCKNAME veya E-POSTA', fx, 75, fw, authFields.loginId, authFocusIdx === 0, false);
    drawInputField('ŞİFRE', fx, 120, fw, authFields.loginPass, authFocusIdx === 1, true);

    // Submit button
    const bx = W / 2 - 70, by = 165, bw = 140, bh = 22;
    const bHover = mouseInRect(bx, by, bw, bh);
    drawButton('GİRİŞ YAP', bx, by, bw, bh, authFocusIdx === 2, bHover);
    // Back
    const bbx = W / 2 - 40, bby = 200, bbw = 80, bbh = 18;
    const bbHover = mouseInRect(bbx, bby, bbw, bbh);
    drawButton('◄ GERİ', bbx, bby, bbw, bbh, authFocusIdx === 3, bbHover);
    drawText('TAB: Sonraki alan', W / 2, H - 10, 4, '#444');
}

function drawMenu() {
    drawBg(); drawStars();
    const ty = 60 + Math.sin(tick * 0.03) * 3;
    drawTextGlow('İKTİSAT', W / 2, ty, 20, '#ff6b2b', '#ff4400');
    drawTextGlow('FIGHTER', W / 2, ty + 28, 20, '#00d4ff', '#0088ff');
    drawText('⚔ Siyasal Bilgiler Dövüş Arenası ⚔', W / 2, ty + 48, 5, '#aaa');
    const items = ['HİKAYE MODU', '2 KİŞİLİK MOD', 'HAYATTA KALMA', 'AYARLAR'];
    items.forEach((item, i) => {
        const bx = W / 2 - 90, by = 142 + i * 24, bw = 180, bh = 20;
        const hovered = mouseInRect(bx, by, bw, bh);
        if (hovered) menuSel = i;
        drawButton(item, bx, by, bw, bh, menuSel === i, hovered);
    });
    // EN İYİLER button
    const lbx = 10, lby = H - 36, lbw = 120, lbh = 26;
    const lbHover = mouseInRect(lbx, lby, lbw, lbh);
    ctx.fillStyle = lbHover ? 'rgba(255,215,0,0.25)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(lbx, lby, lbw, lbh);
    ctx.strokeStyle = lbHover ? '#ffd700' : '#555'; ctx.lineWidth = lbHover ? 2 : 1; ctx.strokeRect(lbx, lby, lbw, lbh);
    drawTextGlow('🏆 EN İYİLER', lbx + lbw / 2, lby + 17, 7, lbHover ? '#ffd700' : '#ccc', lbHover ? '#ff8800' : '#555');
    drawMenu._lbBtn = { x: lbx, y: lby, w: lbw, h: lbh };
    // User info & logout
    if (currentUser) {
        const nameText = isAdmin ? '🔒 ' + currentUser.nickname : '👤 ' + currentUser.nickname;
        const nameCol = isAdmin ? '#ff4444' : '#88ccff';
        drawText(nameText, W - 14, H - 26, 5, nameCol, 'right');
        const logx = W - 75, logy = H - 16, logw = 65, logh = 14;
        const logHover = mouseInRect(logx, logy, logw, logh);
        ctx.fillStyle = logHover ? 'rgba(255,68,68,0.3)' : 'rgba(255,255,255,0.05)';
        ctx.fillRect(logx, logy, logw, logh);
        ctx.strokeStyle = logHover ? '#ff4444' : '#555'; ctx.lineWidth = 1; ctx.strokeRect(logx, logy, logw, logh);
        drawText('ÇIKIŞ', logx + logw / 2, logy + 10, 4, logHover ? '#ff4444' : '#888');
        drawMenu._logoutBtn = { x: logx, y: logy, w: logw, h: logh };
    }
    drawText('↑↓ Seç  ENTER/Tıkla Onayla', W / 2, H - 6, 4, '#444');
}

function drawSettings() {
    drawBg(); drawStars();
    drawTextGlow('AYARLAR', W / 2, 30, 12, '#ff6b2b', '#ff4400');

    // Volume sliders
    const panel = { x: 80, y: 55, w: 320, h: 170 };
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
    ctx.strokeStyle = '#333'; ctx.lineWidth = 1; ctx.strokeRect(panel.x, panel.y, panel.w, panel.h);

    const s1 = drawSlider('ANA SES', panel.x + 15, panel.y + 30, 280, masterVolume, '#ff6b2b');
    const s2 = drawSlider('EFEKT SESİ', panel.x + 15, panel.y + 60, 280, sfxVolume, '#00d4ff');

    // Fullscreen button
    const fsx = panel.x + 15, fsy = panel.y + 90, fsw = 280, fsh = 22;
    const fsHover = mouseInRect(fsx, fsy, fsw, fsh);
    const fsSel = settingsSel === 2;
    ctx.fillStyle = (fsHover || fsSel) ? 'rgba(255,107,43,0.2)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(fsx, fsy, fsw, fsh);
    ctx.strokeStyle = (fsHover || fsSel) ? '#ff6b2b' : '#444'; ctx.lineWidth = 1;
    ctx.strokeRect(fsx, fsy, fsw, fsh);
    drawText('TAM EKRAN', fsx + 10, fsy + 14, 5, '#ccc', 'left');
    drawText(isFullscreen ? '[ AÇIK ]' : '[ KAPALI ]', fsx + fsw - 10, fsy + 14, 5, isFullscreen ? '#44ff44' : '#ff4444', 'right');

    // Back button
    const bx = panel.x + 15, bby = panel.y + 130, bw = 280, bbh = 22;
    const backHover = mouseInRect(bx, bby, bw, bbh);
    const backSel = settingsSel === 3;
    ctx.fillStyle = (backHover || backSel) ? 'rgba(255,45,123,0.2)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(bx, bby, bw, bbh);
    ctx.strokeStyle = (backHover || backSel) ? '#ff2d7b' : '#444'; ctx.lineWidth = 1;
    ctx.strokeRect(bx, bby, bw, bbh);
    drawText('◄ GERİ DÖN', bx + bw / 2, bby + 14, 6, (backHover || backSel) ? '#ff2d7b' : '#888');

    // Store rects for click detection
    drawSettings._rects = { s1, s2, fs: { x: fsx, y: fsy, w: fsw, h: fsh }, back: { x: bx, y: bby, w: bw, h: bbh } };
}

function drawStoryIntro() {
    drawBg(); drawStars();
    const shown = storyText.substring(0, typewriterIdx);
    const lines = shown.split('\n');
    lines.forEach((line, i) => drawText(line, W / 2, 20 + i * 14, 6, '#ddd'));
    if (typewriterIdx >= storyText.length) {
        drawText('Devam etmek için ENTER\'a bas', W / 2, H - 20, 5, tick % 40 < 20 ? '#ff6b2b' : '#662200');
    }
}

function drawCharSelect() {
    drawBg();
    const singlePlayer = isStory || isSurvival;
    drawText(singlePlayer ? 'KARAKTERİNİ SEÇ' : 'KARAKTER SEÇİMİ', W / 2, 18, 7, isSurvival ? '#44ff44' : '#ff6b2b');
    // Grid 3x3 centered
    const gx = 165, gy = 35, cw = 46, ch2 = 42, gap = 4;
    drawCharSelect._rects = [];
    CHARACTERS.forEach((c, i) => {
        const col = i % 3, row = (i / 3) | 0;
        const x = gx + col * (cw + gap), y = gy + row * (ch2 + gap);
        drawCharSelect._rects.push({ i, x, y, w: cw, h: ch2 });
        const sel1 = charSel1 === i, sel2 = !singlePlayer && charSel2 === i;
        drawCharPortrait(c, x, y, cw, ch2, sel1 || sel2);
        if (sel1) { ctx.fillStyle = '#00d4ff'; ctx.fillRect(x, y, cw, 2); ctx.fillRect(x, y + ch2 - 2, cw, 2); drawText('P1', x + 6, y + 10, 4, '#00d4ff', 'left'); }
        if (sel2) { ctx.fillStyle = '#ff2d7b'; ctx.fillRect(x, y, cw, 2); ctx.fillRect(x, y + ch2 - 2, cw, 2); drawText('P2', x + cw - 6, y + 10, 4, '#ff2d7b', 'right'); }
    });

    // Stats panel P1 (Left)
    const sc = CHARACTERS[charSel1];
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(10, 35, 145, 110);
    drawText(sc.name, 82, 50, 6, sc.colors.accent);
    drawTextGlow('"' + sc.nickname + '"', 82, 64, 5, '#fff', '#555');
    const stats = [['GÜÇ', sc.power], ['DAYANIK', sc.durability], ['HIZ', sc.speed]];
    stats.forEach((s, i) => {
        const sy = 80 + i * 16;
        drawText(s[0], 15, sy, 4, '#888', 'left');
        for (let j = 0; j < 5; j++) {
            ctx.fillStyle = j < s[1] ? sc.colors.accent : '#333';
            ctx.fillRect(80 + j * 11, sy - 6, 9, 7);
        }
    });
    drawText('Özel: ' + sc.specialName, 82, 132, 4, sc.colors.accent);

    // Stats panel P2 (Right)
    if (!singlePlayer) {
        const sc2 = CHARACTERS[charSel2];
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(325, 35, 145, 110);
        drawText(sc2.name, 397, 50, 6, sc2.colors.accent);
        drawTextGlow('"' + sc2.nickname + '"', 397, 64, 5, '#fff', '#555');
        const stats2 = [['GÜÇ', sc2.power], ['DAYANIK', sc2.durability], ['HIZ', sc2.speed]];
        stats2.forEach((s, i) => {
            const sy = 80 + i * 16;
            drawText(s[0], 330, sy, 4, '#888', 'left');
            for (let j = 0; j < 5; j++) {
                ctx.fillStyle = j < s[1] ? sc2.colors.accent : '#333';
                ctx.fillRect(395 + j * 11, sy - 6, 9, 7);
            }
        });
        drawText('Özel: ' + sc2.specialName, 397, 132, 4, sc2.colors.accent);
    }

    // Controls
    if (singlePlayer) {
        drawText('WASD/Oklar/Mouse: Seç  ENTER/Tıkla: Onayla', W / 2, H - 10, 4, '#444');
    } else {
        drawText('P1:WASD P2:Oklar Mouse:Tıkla', W / 2, H - 10, 4, '#444');
    }
    // Ready indicators
    if (p1Ready) drawText('P1 HAZIR!', 82, 160, 5, '#00d4ff');
    if (p2Ready) drawText('P2 HAZIR!', 397, 160, 5, '#ff2d7b');

    // Start button
    const allReady = singlePlayer ? p1Ready : (p1Ready && p2Ready);
    if (allReady) {
        const sx = W / 2 - 40, sy = 220, sw = 80, sh = 25;
        const sHover = mouseInRect(sx, sy, sw, sh);
        ctx.fillStyle = sHover ? 'rgba(0,212,255,0.4)' : 'rgba(0,212,255,0.2)';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeStyle = '#00d4ff'; ctx.lineWidth = 2; ctx.strokeRect(sx, sy, sw, sh);
        drawTextGlow('BAŞLA!', sx + sw / 2, sy + 16, 8, '#fff', '#00d4ff');
        drawCharSelect._startBtn = { x: sx, y: sy, w: sw, h: sh };
    } else {
        drawCharSelect._startBtn = null;
    }

    // Back button
    const bx = 10, by = 10, bw = 60, bh = 15;
    const backHover = mouseInRect(bx, by, bw, bh);
    ctx.fillStyle = backHover ? 'rgba(255,45,123,0.2)' : 'rgba(0,0,0,0.5)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = backHover ? '#ff2d7b' : '#444'; ctx.strokeRect(bx, by, bw, bh);
    drawText('◄ GERİ', bx + bw / 2, by + 11, 5, backHover ? '#ff2d7b' : '#aaa');
    drawCharSelect._backBtn = { x: bx, y: by, w: bw, h: bh };
}

function drawVS() {
    drawBg(); drawStars();
    const c1 = fighter1.char, c2 = fighter2.char;
    // P1 side
    ctx.fillStyle = c1.colors.accent; ctx.globalAlpha = 0.15;
    ctx.fillRect(0, 0, W / 2, H); ctx.globalAlpha = 1;
    drawText(c1.name, W / 4, 80, 10, c1.colors.accent);
    drawTextGlow('"' + c1.nickname + '"', W / 4, 104, 7, '#fff', '#555');
    // P2 side
    ctx.fillStyle = c2.colors.accent; ctx.globalAlpha = 0.15;
    ctx.fillRect(W / 2, 0, W / 2, H); ctx.globalAlpha = 1;
    drawText(c2.name, 3 * W / 4, 80, 10, c2.colors.accent);
    drawTextGlow('"' + c2.nickname + '"', 3 * W / 4, 104, 7, '#fff', '#555');
    // VS
    const vsScale = 14 + Math.sin(tick * 0.1) * 2;
    drawTextGlow('VS', W / 2, 100, vsScale | 0, '#ff2d7b', '#ff0055');
    if (isSurvival) {
        drawTextGlow('DALGA ' + survivalWave, W / 2, 140, 7, '#44ff44', '#00aa00');
        drawText(survivalEnemies.length + ' Rakip', W / 2, 158, 5, '#aaa');
    } else if (isStory) {
        if (isBossFight) drawTextGlow('FİNAL BOSS!', W / 2, 140, 6, '#ff4444', '#ff0000');
        else drawText('Maç ' + (storyIdx + 1) + '/8', W / 2, 140, 6, '#aaa');
    }
}

function drawFight() {
    const sx = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
    const sy = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
    ctx.save(); ctx.translate(sx, sy);
    drawArenaBg();
    fighter1.draw(ctx); fighter2.draw(ctx);
    drawParticles(ctx);
    drawFlames(ctx);

    if (tick <= 396 || window.introBubblesVisible) {
        drawSpeechBubble(fighter1.x, fighter1.y - 35, fighter1.char.quote, 1);
        drawSpeechBubble(fighter2.x, fighter2.y - 35, fighter2.char.quote, -1);
    }

    if (tick <= 396) {
        let count = Math.ceil((396 - tick) / 132);
        if (count > 0) drawTextGlow(count.toString(), W / 2, H / 2, 28 + Math.sin(tick * 0.15) * 5, '#ffd700', '#ff8800');
    } else if (tick > 396 && tick < 456) {
        drawTextGlow('FIGHT!', W / 2, H / 2, 34, '#ff2222', '#ff0000');
    }

    // Bubbles
    bubbles.forEach(b => {
        const isLikidite = b.type === 'likidite';
        ctx.fillStyle = isLikidite ? 'rgba(0, 212, 255, 0.4)' : 'rgba(68, 255, 68, 0.4)';
        ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = isLikidite ? '#00d4ff' : '#44ff44';
        ctx.lineWidth = 1.5; ctx.stroke();
        drawTextGlow(isLikidite ? 'LİKİDİTE' : 'MARJİNAL F.', b.x, b.y - 12, 3, isLikidite ? '#00d4ff' : '#44ff44', '#111');
    });

    // HUD
    const c1 = fighter1.char, c2 = fighter2.char;
    // P1 HP
    drawBar(10, 10, 180, 10, fighter1.hp, fighter1.maxHp, '#44ff44', '#ff4444');
    drawText(c1.name, 14, 8, 6, '#fff', 'left');
    // P2 HP
    drawBar(W - 190, 10, 180, 10, fighter2.hp, fighter2.maxHp, '#44ff44', '#ff4444');
    drawText(c2.name, W - 14, 8, 6, '#fff', 'right');
    // Special bars
    drawBar(10, 24, 100, 5, fighter1.special, 100, '#ffaa00', '#ffdd00');
    drawBar(W - 110, 24, 100, 5, fighter2.special, 100, '#ffaa00', '#ffdd00');
    if (fighter1.special >= 100) drawText('ÖZEL!', 60, 36, 4, tick % 20 < 10 ? '#ffdd00' : '#ff8800');
    if (fighter2.special >= 100) drawText('ÖZEL!', W - 60, 36, 4, tick % 20 < 10 ? '#ffdd00' : '#ff8800');
    // Nicknames
    drawTextGlow('"' + c1.nickname + '"', 14, 40, 5, c1.colors.accent, '#222', 'left');
    drawTextGlow('"' + c2.nickname + '"', W - 14, 40, 5, c2.colors.accent, '#222', 'right');
    // Special move texts
    if (fighter1.specialTextTimer > 0) {
        ctx.globalAlpha = Math.min(1, fighter1.specialTextTimer / 10);
        drawTextGlow(c1.specialName.toUpperCase(), 14, 65, 8, '#ffd700', '#ff8800', 'left');
        ctx.globalAlpha = 1;
    }
    if (fighter2.specialTextTimer > 0) {
        ctx.globalAlpha = Math.min(1, fighter2.specialTextTimer / 10);
        drawTextGlow(c2.specialName.toUpperCase(), W - 14, 65, 8, '#ffd700', '#ff8800', 'right');
        ctx.globalAlpha = 1;
    }
    // Controls hint
    if (tick < 396) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, H - 22, W, 22);
        if (isStory) drawText('WASD/Oklar:Hareket F:Yumruk G:Tekme H:Özel W/Ok:Zıpla', W / 2, H - 8, 3, '#666');
        else drawText('P1:WASD/Ok+FGH P2:Oklar+JKL W/Ok:Zıpla', W / 2, H - 8, 4, '#666');
    }

    // Pause button
    const px = W / 2 - 15, py = 5, pw = 30, ph = 15;
    const pHover = mouseInRect(px, py, pw, ph);
    ctx.fillStyle = pHover ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.5)';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#666'; ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = '#fff'; ctx.fillRect(px + 10, py + 3, 3, 9); ctx.fillRect(px + 17, py + 3, 3, 9);
    drawFight._pauseBtn = { x: px, y: py, w: pw, h: ph };

    ctx.restore();
    if (screenShake > 0) screenShake -= 0.5;
}

function drawPause() {
    drawFight(); // Draw background and characters
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, W, H);
    drawTextGlow('DURAKLATILDI', W / 2, 80, 12, '#ff6b2b', '#ff4400');

    const items = ['DEVAM ET', 'ÇIK'];
    items.forEach((item, i) => {
        const bx = W / 2 - 70, by = 130 + i * 35, bw = 140, bh = 22;
        const hovered = mouseInRect(bx, by, bw, bh);
        if (hovered) menuSel = i;
        drawButton(item, bx, by, bw, bh, menuSel === i, hovered);
    });
}

function drawRoundEnd() {
    // Make winner bounce
    const winner = roundResult === 'p1' ? fighter1 : fighter2;
    const origY = winner.y;
    winner.y = GROUND - Math.abs(Math.sin(tick * 0.1)) * 30;
    if (isSurvival) drawSurvivalFight(); else drawFight();
    winner.y = origY;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, H / 2 - 30, W, 60);
    if (roundResult === 'p1') {
        drawTextGlow(fighter1.char.name + ' KAZANDI!', W / 2, H / 2, 10, '#00d4ff', '#0088ff');
    } else {
        drawTextGlow(fighter2.char.name + ' KAZANDI!', W / 2, H / 2, 10, '#ff2d7b', '#ff0055');
    }
    drawText('Devam: ENTER', W / 2, H / 2 + 20, 5, tick % 30 < 15 ? '#fff' : '#888');
}

function drawVictory() {
    drawBg(); drawStars();
    // Bouncing winner
    if (fighter1) {
        const origY = fighter1.y; const origX = fighter1.x;
        fighter1.x = W / 2; fighter1.y = GROUND - Math.abs(Math.sin(tick * 0.1)) * 30;
        fighter1.draw(ctx);
        fighter1.x = origX; fighter1.y = origY;
    }
    const lines = victoryText.split('\n');
    lines.forEach((line, i) => {
        drawTextGlow(line, W / 2, 70 + i * 22, line.startsWith('TEB') ? 12 : 6, '#ffd700', '#ff8800');
    });
    drawText(CHARACTERS[storyChar].name + ' "' + CHARACTERS[storyChar].nickname + '"', W / 2, 170, 7, CHARACTERS[storyChar].colors.accent);
    drawText('Ana Menü: ENTER', W / 2, H - 20, 5, tick % 30 < 15 ? '#fff' : '#888');
}

function drawBossIntro() {
    drawBg(); drawStars();
    // Tebrik yazısı
    drawTextGlow('TEBRİK EDERİM', W / 2, 45, 10, '#ffd700', '#ff8800');
    drawTextGlow('YENİ DEKAN!', W / 2, 68, 10, '#ffd700', '#ff8800');
    // Sürpriz panel
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(30, 90, W - 60, 80);
    ctx.strokeStyle = '#ff4444'; ctx.lineWidth = 2;
    ctx.strokeRect(30, 90, W - 60, 80);
    // Şok yazısı
    const shakeX = Math.sin(tick * 0.2) * 2;
    drawTextGlow('AA bu o... hayır olamaz...', W / 2 + shakeX, 115, 6, '#ff4444', '#ff0000');
    drawText('senlede mi dövüşmek zorundayım?!', W / 2 + shakeX, 135, 5, '#ff8888');
    // Abdulkadir ismi
    drawTextGlow('ABDULKADİR', W / 2, 160, 7, '#ff2222', '#880000');
    // Devam
    drawText('Devam: ENTER', W / 2, H - 18, 5, tick % 30 < 15 ? '#fff' : '#888');
}

function drawBossVictory() {
    drawBg(); drawStars();
    // Bouncing winner
    if (fighter1) {
        const origY = fighter1.y; const origX = fighter1.x;
        fighter1.x = W / 2; fighter1.y = GROUND - Math.abs(Math.sin(tick * 0.1)) * 30;
        fighter1.draw(ctx);
        fighter1.x = origX; fighter1.y = origY;
    }
    // Konfeti efekti
    const confettiColors = ['#ffd700', '#ff4444', '#44ff44', '#4488ff', '#ff44ff', '#44ffff'];
    for (let i = 0; i < 20; i++) {
        const cx = (tick * 2 + i * 73) % W;
        const cy = (tick * 1.5 + i * 47 + Math.sin(tick * 0.05 + i) * 20) % H;
        ctx.fillStyle = confettiColors[i % confettiColors.length];
        ctx.globalAlpha = 0.7;
        ctx.fillRect(cx, cy, 4, 4);
    }
    ctx.globalAlpha = 1;
    const lines = bossVictoryText.split('\n');
    lines.forEach((line, i) => {
        drawTextGlow(line, W / 2, 60 + i * 24, 6, '#ffd700', '#ff8800');
    });
    drawText(CHARACTERS[storyChar].name + ' "' + CHARACTERS[storyChar].nickname + '"', W / 2, 155, 7, CHARACTERS[storyChar].colors.accent);
    drawTextGlow('★ DEKAN ★', W / 2, 180, 8, '#ffd700', '#ffaa00');
    drawText('Ana Menü: ENTER', W / 2, H - 18, 5, tick % 30 < 15 ? '#fff' : '#888');
}

function drawDefeat() {
    drawBg();
    drawTextGlow('YENİLDİN!', W / 2, 80, 14, '#ff2222', '#ff0000');
    if (isBossFight) {
        drawText('Abdulkadir seni yendi!', W / 2, 110, 5, '#ff8888');
    }
    drawText('Tekrar Dene: ENTER', W / 2, 135, 6, '#aaa');
    drawText('Ana Menü: ESC', W / 2, 155, 5, '#666');
}

// ── COLLISION ──
function checkHit(attacker, defender) {
    if (!attacker.hitbox || attacker.attackHit) return;
    const hb = attacker.hitbox, db = defender.getHitbox();
    if (hb.x < db.x + db.w && hb.x + hb.w > db.x && hb.y < db.y + db.h && hb.y + hb.h > db.y) {
        attacker.attackHit = true;
        let dmg;
        if (attacker.state === 'punch') dmg = attacker.punchDmg;
        else if (attacker.state === 'kick') dmg = attacker.kickDmg;
        else dmg = attacker.specialDmg;
        defender.takeDamage(dmg | 0, attacker.x);
        attacker.special = Math.min(100, attacker.special + 8);
        screenShake = attacker.state === 'special' ? 6 : 3;
        // Flame effect on special hit
        if (attacker.state === 'special') {
            addFlame(attacker.x, attacker.y, defender.x, defender.y, attacker.char.colors.accent);
        }
    }
}

// ── UPDATE ──
function update() {
    tick++;
    inputUpdate();
    switch (gameState) {
        case 'auth':
            authCursorBlink++;
            if (jp('ArrowUp') || jp('w') || jp('W')) { authFocusIdx = (authFocusIdx + 1) % 2; sfxSelect(); }
            if (jp('ArrowDown') || jp('s') || jp('S')) { authFocusIdx = (authFocusIdx + 1) % 2; sfxSelect(); }
            if (jp('Enter') || jp(' ') || mouseClicked) {
                if (mouseClicked) {
                    for (let i = 0; i < 2; i++) {
                        if (mouseInRect(W / 2 - 80, 150 + i * 28, 160, 22)) { authFocusIdx = i; break; }
                    }
                }
                if (!audioCtx) initAudio();
                sfxConfirm();
                if (authFocusIdx === 0) { authState = 'register'; gameState = 'register'; authFocusIdx = 0; authError = ''; }
                else { authState = 'login'; gameState = 'login'; authFocusIdx = 0; authError = ''; }
            }
            break;
        case 'register': {
            authCursorBlink++;
            const chars = consumeTypedChars();
            const maxFields = 5; // 0=email,1=pass,2=nick,3=submit,4=back
            for (const ch of chars) {
                if (ch === 'Tab') { authFocusIdx = (authFocusIdx + 1) % maxFields; sfxSelect(); }
                else if (ch === 'Escape') { gameState = 'auth'; authFocusIdx = 0; authError = ''; break; }
                else if (ch === 'Enter') {
                    if (authFocusIdx === 4) { gameState = 'auth'; authFocusIdx = 0; authError = ''; break; }
                    // Submit
                    if (!authFields.email || !authFields.password || !authFields.nickname) {
                        authError = 'Tüm alanları doldurun!';
                    } else if (!authFields.email.includes('@')) {
                        authError = 'Geçerli bir e-posta girin!';
                    } else if (authFields.password.length < 3) {
                        authError = 'Şifre en az 3 karakter olmalı!';
                    } else if (authFields.nickname.length < 2) {
                        authError = 'Nickname en az 2 karakter olmalı!';
                    } else {
                        const err = saveUser(authFields.email, authFields.password, authFields.nickname);
                        if (err) { authError = err; }
                        else {
                            currentUser = { email: authFields.email, password: authFields.password, nickname: authFields.nickname };
                            isAdmin = checkAdmin(currentUser);
                            saveSession();
                            sfxConfirm();
                            gameState = 'menu';
                            authError = '';
                        }
                    }
                } else if (ch === 'Backspace') {
                    if (authFocusIdx === 0) authFields.email = authFields.email.slice(0, -1);
                    else if (authFocusIdx === 1) authFields.password = authFields.password.slice(0, -1);
                    else if (authFocusIdx === 2) authFields.nickname = authFields.nickname.slice(0, -1);
                } else if (ch.length === 1 && authFocusIdx <= 2) {
                    if (authFocusIdx === 0 && authFields.email.length < 40) authFields.email += ch;
                    else if (authFocusIdx === 1 && authFields.password.length < 20) authFields.password += ch;
                    else if (authFocusIdx === 2 && authFields.nickname.length < 15) authFields.nickname += ch;
                }
            }
            // Mouse clicks on fields
            if (mouseClicked) {
                const fx = W / 2 - 100, fw = 200;
                if (mouseInRect(fx, 65, fw, 18)) authFocusIdx = 0;
                else if (mouseInRect(fx, 105, fw, 18)) authFocusIdx = 1;
                else if (mouseInRect(fx, 145, fw, 18)) authFocusIdx = 2;
                else if (mouseInRect(W / 2 - 70, 185, 140, 22)) {
                    authFocusIdx = 3;
                    // Trigger submit via fake Enter
                    typedChars.push('Enter');
                }
                else if (mouseInRect(W / 2 - 40, 215, 80, 18)) {
                    gameState = 'auth'; authFocusIdx = 0; authError = '';
                }
            }
            break;
        }
        case 'login': {
            authCursorBlink++;
            const chars = consumeTypedChars();
            const maxFields = 4; // 0=loginId,1=loginPass,2=submit,3=back
            for (const ch of chars) {
                if (ch === 'Tab') { authFocusIdx = (authFocusIdx + 1) % maxFields; sfxSelect(); }
                else if (ch === 'Escape') { gameState = 'auth'; authFocusIdx = 0; authError = ''; break; }
                else if (ch === 'Enter') {
                    if (authFocusIdx === 3) { gameState = 'auth'; authFocusIdx = 0; authError = ''; break; }
                    // Submit
                    if (!authFields.loginId || !authFields.loginPass) {
                        authError = 'Tüm alanları doldurun!';
                    } else {
                        const user = loginUser(authFields.loginId, authFields.loginPass);
                        if (!user) { authError = 'Kullanıcı bulunamadı veya şifre yanlış!'; }
                        else {
                            currentUser = user;
                            isAdmin = checkAdmin(user);
                            saveSession();
                            sfxConfirm();
                            gameState = 'menu';
                            authError = '';
                        }
                    }
                } else if (ch === 'Backspace') {
                    if (authFocusIdx === 0) authFields.loginId = authFields.loginId.slice(0, -1);
                    else if (authFocusIdx === 1) authFields.loginPass = authFields.loginPass.slice(0, -1);
                } else if (ch.length === 1 && authFocusIdx <= 1) {
                    if (authFocusIdx === 0 && authFields.loginId.length < 40) authFields.loginId += ch;
                    else if (authFocusIdx === 1 && authFields.loginPass.length < 20) authFields.loginPass += ch;
                }
            }
            // Mouse clicks on fields
            if (mouseClicked) {
                const fx = W / 2 - 100, fw = 200;
                if (mouseInRect(fx, 75, fw, 18)) authFocusIdx = 0;
                else if (mouseInRect(fx, 120, fw, 18)) authFocusIdx = 1;
                else if (mouseInRect(W / 2 - 70, 165, 140, 22)) {
                    authFocusIdx = 2;
                    typedChars.push('Enter');
                }
                else if (mouseInRect(W / 2 - 40, 200, 80, 18)) {
                    gameState = 'auth'; authFocusIdx = 0; authError = '';
                }
            }
            break;
        }
        case 'menu':
            if (jp('ArrowUp') || jp('w') || jp('W')) { menuSel = (menuSel + 3) % 4; sfxSelect(); }
            if (jp('ArrowDown') || jp('s') || jp('S')) { menuSel = (menuSel + 1) % 4; sfxSelect(); }
            // Logout click
            if (mouseClicked && drawMenu._logoutBtn && mouseInRect(drawMenu._logoutBtn.x, drawMenu._logoutBtn.y, drawMenu._logoutBtn.w, drawMenu._logoutBtn.h)) {
                logoutUser(); break;
            }
            // Leaderboard click
            if (mouseClicked && drawMenu._lbBtn && mouseInRect(drawMenu._lbBtn.x, drawMenu._lbBtn.y, drawMenu._lbBtn.w, drawMenu._lbBtn.h)) {
                if (!audioCtx) initAudio(); sfxConfirm(); loadLeaderboard(); gameState = 'leaderboard'; break;
            }
            if (jp('Enter') || jp(' ') || mouseClicked) {
                if (mouseClicked) {
                    let clicked = -1;
                    for (let i = 0; i < 4; i++) {
                        if (mouseInRect(W / 2 - 90, 142 + i * 24, 180, 20)) { clicked = i; break; }
                    }
                    if (clicked === -1) break;
                    menuSel = clicked;
                }
                if (!audioCtx) initAudio();
                sfxConfirm();
                if (menuSel === 0) { isStory = true; isSurvival = false; gameState = 'storyIntro'; typewriterIdx = 0; typewriterTimer = 0; }
                else if (menuSel === 1) { isStory = false; isSurvival = false; gameState = 'charSelect'; p1Ready = false; p2Ready = false; }
                else if (menuSel === 2) { isSurvival = true; isStory = false; gameState = 'charSelect'; p1Ready = false; p2Ready = false; }
                else if (menuSel === 3) { gameState = 'settings'; settingsSel = 0; }
            }
            break;
        case 'settings':
            if (jp('ArrowUp') || jp('w') || jp('W')) { settingsSel = (settingsSel + 3) % 4; sfxSelect(); }
            if (jp('ArrowDown') || jp('s') || jp('S')) { settingsSel = (settingsSel + 1) % 4; sfxSelect(); }
            // Keyboard volume control
            if (settingsSel === 0) {
                if (kd('ArrowRight') || kd('d') || kd('D')) masterVolume = Math.min(1, masterVolume + 0.01);
                if (kd('ArrowLeft') || kd('a') || kd('A')) masterVolume = Math.max(0, masterVolume - 0.01);
            }
            if (settingsSel === 1) {
                if (kd('ArrowRight') || kd('d') || kd('D')) sfxVolume = Math.min(1, sfxVolume + 0.01);
                if (kd('ArrowLeft') || kd('a') || kd('A')) sfxVolume = Math.max(0, sfxVolume - 0.01);
            }
            // Mouse slider drag
            if (drawSettings._rects) {
                const rr = drawSettings._rects;
                if (mouseClicked || mouseDown) {
                    if (mouseInRect(rr.s1.x, rr.s1.y, rr.s1.w, rr.s1.h) || draggingSlider === 0) {
                        draggingSlider = 0;
                        masterVolume = Math.max(0, Math.min(1, (mouseX - rr.s1.x) / rr.s1.w));
                    } else if (mouseInRect(rr.s2.x, rr.s2.y, rr.s2.w, rr.s2.h) || draggingSlider === 1) {
                        draggingSlider = 1;
                        sfxVolume = Math.max(0, Math.min(1, (mouseX - rr.s2.x) / rr.s2.w));
                    }
                }
                if (!mouseDown) draggingSlider = -1;
                // Mouse click fullscreen
                if (mouseClicked && mouseInRect(rr.fs.x, rr.fs.y, rr.fs.w, rr.fs.h)) toggleFullscreen();
                // Mouse click back
                if (mouseClicked && mouseInRect(rr.back.x, rr.back.y, rr.back.w, rr.back.h)) { gameState = 'menu'; sfxConfirm(); }
            }
            // Keyboard enter
            if (jp('Enter') || jp(' ')) {
                if (settingsSel === 2) toggleFullscreen();
                if (settingsSel === 3) { gameState = 'menu'; sfxConfirm(); }
            }
            if (jp('Escape')) { gameState = 'menu'; sfxConfirm(); }
            break;
        case 'storyIntro':
            typewriterTimer++;
            if (typewriterTimer % 3 === 0 && typewriterIdx < storyText.length) typewriterIdx++;
            if (jp('Enter') || jp(' ') || mouseClicked) {
                if (typewriterIdx < storyText.length) typewriterIdx = storyText.length;
                else { gameState = 'charSelect'; sfxConfirm(); }
            }
            break;
        case 'charSelect':
            if (drawCharSelect._backBtn && mouseClicked && mouseInRect(drawCharSelect._backBtn.x, drawCharSelect._backBtn.y, drawCharSelect._backBtn.w, drawCharSelect._backBtn.h)) {
                gameState = 'menu'; sfxConfirm(); resetAll(); break;
            }
            if (jp('Escape')) { gameState = 'menu'; sfxConfirm(); resetAll(); break; }

            const singlePlayer = isStory || isSurvival;
            // Mouse hover / click selection
            if (drawCharSelect._rects) {
                let hoveredIdx = -1;
                drawCharSelect._rects.forEach(r => {
                    if (mouseInRect(r.x, r.y, r.w, r.h)) hoveredIdx = r.i;
                });

                if (hoveredIdx !== -1) {
                    if (mouseMoved) {
                        if (!p1Ready && charSel1 !== hoveredIdx) { charSel1 = hoveredIdx; sfxSelect(); }
                        else if (!singlePlayer && p1Ready && !p2Ready && charSel2 !== hoveredIdx) { charSel2 = hoveredIdx; sfxSelect(); }
                    }
                    if (mouseClicked) {
                        if (!p1Ready) { charSel1 = hoveredIdx; p1Ready = true; sfxConfirm(); }
                        else if (!singlePlayer && !p2Ready) { charSel2 = hoveredIdx; p2Ready = true; sfxConfirm(); }
                    }
                }
            }

            // P1 controls
            if (!p1Ready) {
                if (jp('a') || jp('A') || (singlePlayer && jp('ArrowLeft'))) { charSel1 = (charSel1 + 8) % 9; sfxSelect(); }
                if (jp('d') || jp('D') || (singlePlayer && jp('ArrowRight'))) { charSel1 = (charSel1 + 1) % 9; sfxSelect(); }
                if (jp('w') || jp('W') || (singlePlayer && jp('ArrowUp'))) { charSel1 = (charSel1 + 6) % 9; sfxSelect(); }
                if (jp('s') || jp('S') || (singlePlayer && jp('ArrowDown'))) { charSel1 = (charSel1 + 3) % 9; sfxSelect(); }
                if (jp(' ') || jp('Enter')) { p1Ready = true; sfxConfirm(); }
            }
            // P2 controls (2P mode only)
            if (!singlePlayer && !p2Ready) {
                if (jp('ArrowLeft')) { charSel2 = (charSel2 + 8) % 9; sfxSelect(); }
                if (jp('ArrowRight')) { charSel2 = (charSel2 + 1) % 9; sfxSelect(); }
                if (jp('ArrowUp')) { charSel2 = (charSel2 + 6) % 9; sfxSelect(); }
                if (jp('ArrowDown')) { charSel2 = (charSel2 + 3) % 9; sfxSelect(); }
                if (jp('Enter')) { p2Ready = true; sfxConfirm(); }
            }
            // Start fight
            const allReady = singlePlayer ? p1Ready : (p1Ready && p2Ready);
            if (allReady) {
                if (!window._wasReady) { window._wasReady = true; }
                else if ((mouseClicked && drawCharSelect._startBtn && mouseInRect(drawCharSelect._startBtn.x, drawCharSelect._startBtn.y, drawCharSelect._startBtn.w, drawCharSelect._startBtn.h)) || jp('Enter') || jp(' ')) {
                    sfxConfirm();
                    window._wasReady = false;
                    if (isSurvival) {
                        survivalChar = charSel1; survivalWave = 0;
                        startSurvivalWave();
                    } else if (isStory) {
                        storyChar = charSel1; storyIdx = 0;
                        startFight(charSel1, getStoryOpponent());
                    } else {
                        startFight(charSel1, charSel2);
                    }
                }
            } else {
                window._wasReady = false;
            }
            break;
        case 'vs':
            vsTimer++;
            if (vsTimer > 120) { gameState = 'fight'; tick = 0; }
            break;
        case 'fight':
            if (jp('Escape') || (mouseClicked && drawFight._pauseBtn && mouseInRect(drawFight._pauseBtn.x, drawFight._pauseBtn.y, drawFight._pauseBtn.w, drawFight._pauseBtn.h))) {
                gameState = 'pause'; menuSel = 0; sfxSelect(); break;
            }
            if (isSurvival) updateSurvivalFight();
            else updateFight();
            break;
        case 'pause':
            if (jp('ArrowUp') || jp('w') || jp('W')) { menuSel = (menuSel + 1) % 2; sfxSelect(); }
            if (jp('ArrowDown') || jp('s') || jp('S')) { menuSel = (menuSel + 1) % 2; sfxSelect(); }
            if (jp('Enter') || jp(' ') || mouseClicked) {
                if (mouseClicked) {
                    let clicked = -1;
                    for (let i = 0; i < 2; i++) {
                        if (mouseInRect(W / 2 - 70, 130 + i * 35, 140, 22)) { clicked = i; break; }
                    }
                    if (clicked === -1) break;
                    menuSel = clicked;
                }
                sfxConfirm();
                if (menuSel === 0) { gameState = 'fight'; }
                else if (menuSel === 1) { gameState = 'menu'; resetAll(); }
            }
            if (jp('Escape')) { gameState = 'fight'; sfxConfirm(); }
            break;
        case 'roundEnd':
            if (jp('Enter') || jp(' ')) {
                if (isStory) {
                    if (roundResult === 'p1') {
                        if (isBossFight) {
                            gameState = 'bossVictory'; playVictoryMusic();
                        } else {
                            storyIdx++;
                            if (storyIdx >= 8) { gameState = 'bossIntro'; }
                            else startFight(storyChar, getStoryOpponent());
                        }
                    } else { gameState = 'defeat'; }
                } else { gameState = 'menu'; resetAll(); }
            }
            break;
        case 'bossIntro':
            if (jp('Enter') || jp(' ') || mouseClicked) { sfxConfirm(); startBossFight(); }
            break;
        case 'victory':
            if (jp('Enter')) { gameState = 'menu'; resetAll(); }
            break;
        case 'bossVictory':
            if (jp('Enter')) { gameState = 'menu'; resetAll(); }
            break;
        case 'defeat':
            if (jp('Enter')) {
                if (isBossFight) { startBossFight(); }
                else { storyIdx = 0; startFight(storyChar, getStoryOpponent()); }
            }
            if (jp('Escape')) { gameState = 'menu'; resetAll(); }
            break;
        case 'survivalWaveEnd':
            if (jp('Enter') || jp(' ') || mouseClicked) { sfxConfirm(); startSurvivalWave(); }
            break;
        case 'survivalGameOver':
            if (jp('Enter') || jp(' ') || mouseClicked) { gameState = 'menu'; resetAll(); }
            break;
        case 'leaderboard':
            // Admin delete click
            if (isAdmin && mouseClicked && drawLeaderboard._deleteRects) {
                let deleted = false;
                for (const r of drawLeaderboard._deleteRects) {
                    if (mouseInRect(r.x, r.y, r.w, r.h)) {
                        survivalLeaderboard.splice(r.idx, 1);
                        localStorage.setItem('iktisatLB', JSON.stringify(survivalLeaderboard));
                        sfxConfirm();
                        deleted = true;
                        break;
                    }
                }
                if (deleted) break;
            }
            if (jp('Escape') || jp('Enter') || mouseClicked) { gameState = 'menu'; sfxConfirm(); }
            break;
    }
}

function getStoryOpponent() {
    let opponents = [];
    for (let i = 0; i < 9; i++) { if (i !== storyChar) opponents.push(i); }
    return opponents[storyIdx % opponents.length];
}

function startFight(c1, c2) {
    const p1x = isStory ? 120 : 40;
    const p2x = isStory ? 360 : W - 40;
    fighter1 = new Fighter(CHARACTERS[c1], p1x, 1);
    fighter2 = new Fighter(CHARACTERS[c2], p2x, -1);
    if (isStory) ai = new FighterAI(fighter2, fighter1, 0.4 + storyIdx * 0.08);
    // Special character quotes
    const n1 = fighter1.char.name, n2 = fighter2.char.name;
    if (n1 === 'Recep' && n2 === 'Yusuf') {
        fighter1.char = { ...fighter1.char, quote: 'Eski dostum, senle savaşmak zorunda kalmak istemezdim...' };
        fighter2.char = { ...fighter2.char, quote: 'Evet biz eskiden dostuk ama o koltuk benim olacak!' };
    } else if (n1 === 'Yusuf' && n2 === 'Recep') {
        fighter1.char = { ...fighter1.char, quote: 'Evet biz eskiden dostuk ama o koltuk benim olacak!' };
        fighter2.char = { ...fighter2.char, quote: 'Eski dostum, senle savaşmak zorunda kalmak istemezdim...' };
    }
    if (n1 === 'Rıdvan' && n2 === 'Ali Rıza') {
        fighter1.char = { ...fighter1.char, quote: 'Sen benim eski oda arkadaşımdın şimdiyse rakibim böyle olsun istemezdim' };
        fighter2.char = { ...fighter2.char, quote: 'Bırak eskilerden bahsetmeyi seni yeneceğim!' };
    } else if (n1 === 'Ali Rıza' && n2 === 'Rıdvan') {
        fighter1.char = { ...fighter1.char, quote: 'Bırak eskilerden bahsetmeyi seni yeneceğim!' };
        fighter2.char = { ...fighter2.char, quote: 'Sen benim eski oda arkadaşımdın şimdiyse rakibim böyle olsun istemezdim' };
    }
    if (n1 === 'Ferhat' && n2 === 'Şevket') {
        fighter1.char = { ...fighter1.char, quote: 'En iyi mikrocu olduğunu söylüyormuşsun hahaha gelde kim daha iyi göstereyim sana' };
        fighter2.char = { ...fighter2.char, quote: 'Göreceğizz!!' };
    } else if (n1 === 'Şevket' && n2 === 'Ferhat') {
        fighter1.char = { ...fighter1.char, quote: 'Göreceğizz!!' };
        fighter2.char = { ...fighter2.char, quote: 'En iyi mikrocu olduğunu söylüyormuşsun hahaha gelde kim daha iyi göstereyim sana' };
    }
    isBossFight = false; window.introBubblesVisible = true;
    gameState = 'vs'; vsTimer = 0; particles = []; flames = []; screenShake = 0; bubbles = [];
}

function startBossFight() {
    fighter1 = new Fighter(CHARACTERS[storyChar], 100, 1);
    fighter2 = new Fighter(ABDULKADIR, 360, -1);
    ai = new FighterAI(fighter2, fighter1, 0.65);
    isBossFight = true; window.introBubblesVisible = true;
    gameState = 'vs'; vsTimer = 0; particles = []; flames = []; screenShake = 0; bubbles = [];
}

function resetAll() {
    p1Ready = false; p2Ready = false; storyIdx = 0;
    charSel1 = 0; charSel2 = 1; menuSel = 0;
    isBossFight = false; isSurvival = false;
    survivalWave = 0; survivalEnemies = []; survivalAIs = [];
}

function startSurvivalWave() {
    survivalWave++;
    const numEnemies = survivalWave;
    survivalEnemies = []; survivalAIs = [];
    // Only create player on wave 1
    if (survivalWave === 1) {
        fighter1 = new Fighter(CHARACTERS[survivalChar], 80, 1);
    } else {
        // Reset player position to left side each wave
        fighter1.x = 80;
        fighter1.y = GROUND;
        fighter1.vy = 0;
        fighter1.facing = 1;
        fighter1.state = 'idle';
    }
    // Create enemies spread across right side
    for (let i = 0; i < numEnemies; i++) {
        let idx = (survivalChar + 1 + Math.floor(Math.random() * 8)) % 9;
        const ex = Math.min(W - 30, W - 50 - i * 40);
        const enemy = new Fighter(CHARACTERS[idx], ex, -1);
        survivalEnemies.push(enemy);
        const diff = Math.min(0.9, 0.3 + survivalWave * 0.06);
        survivalAIs.push(new FighterAI(enemy, fighter1, diff));
    }
    // Set fighter2 to first enemy for VS screen
    fighter2 = survivalEnemies[0]; window.introBubblesVisible = true;
    gameState = 'vs'; vsTimer = 0; particles = []; flames = []; screenShake = 0; bubbles = []; freezeTimer = 0; buhranTextTimer = 0;
}

function updateFight() {
    if (tick <= 396) return; // Wait for countdown

    if (window.introBubblesVisible) {
        for (let k in keys) { if (keys[k]) window.introBubblesVisible = false; }
    }

    // P1 input
    if (fighter1.state === 'idle' || fighter1.state === 'walk') {
        fighter1.state = 'idle'; fighter1.blocking = false;

        let p1Up = jp('w') || jp('W');
        let p1Down = kd('s') || kd('S');
        let p1Left = kd('a') || kd('A');
        let p1Right = kd('d') || kd('D');

        if (isStory) {
            p1Up = p1Up || jp('ArrowUp');
            p1Down = p1Down || kd('ArrowDown');
            p1Left = p1Left || kd('ArrowLeft');
            p1Right = p1Right || kd('ArrowRight');
        }

        if (p1Left) { fighter1.x -= fighter1.speed; fighter1.state = 'walk'; if (fighter1.facing === 1) fighter1.blocking = true; }
        if (p1Right) { fighter1.x += fighter1.speed; fighter1.state = 'walk'; if (fighter1.facing === -1) fighter1.blocking = true; }
        if (p1Up && fighter1.y >= GROUND) fighter1.vy = -8;
        if (p1Down) { fighter1.crouching = true; } else { fighter1.crouching = false; }

        if (jp('f') || jp('F')) fighter1.startAttack('punch');
        if (jp('g') || jp('G')) fighter1.startAttack('kick');
        if (jp('h') || jp('H')) fighter1.startAttack('special');
    }
    // P2 input or AI
    if (isStory) {
        ai.update();
    } else {
        if (fighter2.state === 'idle' || fighter2.state === 'walk') {
            fighter2.state = 'idle'; fighter2.blocking = false;
            if (kd('ArrowLeft')) { fighter2.x -= fighter2.speed; fighter2.state = 'walk'; if (fighter2.facing === 1) fighter2.blocking = true; }
            if (kd('ArrowRight')) { fighter2.x += fighter2.speed; fighter2.state = 'walk'; if (fighter2.facing === -1) fighter2.blocking = true; }
            if (jp('ArrowUp') && fighter2.y >= GROUND) fighter2.vy = -8;
            if (kd('ArrowDown')) fighter2.crouching = true; else fighter2.crouching = false;
            if (jp('j') || jp('J')) fighter2.startAttack('punch');
            if (jp('k') || jp('K')) fighter2.startAttack('kick');
            if (jp('l') || jp('L')) fighter2.startAttack('special');
        }
    }
    fighter1.update(fighter2); fighter2.update(fighter1);
    checkHit(fighter1, fighter2); checkHit(fighter2, fighter1);
    updateParticles();
    updateFlames();

    // Bubble Spawn & Update (Story mode)
    if (isStory) {
        if (Math.random() < 0.001) { // Reduced from 0.003
            bubbles.push({
                x: 50 + Math.random() * (W - 100),
                y: -20,
                vy: 0.4 + Math.random() * 0.4, // Reduced from 1 + Math.random()
                type: Math.random() < 0.5 ? 'likidite' : 'marjinal'
            });
        }
    }

    for (let i = bubbles.length - 1; i >= 0; i--) {
        let b = bubbles[i];
        b.y += b.vy;

        let hit = null;
        [fighter1, fighter2].forEach(f => {
            if (b.x > f.x - 15 && b.x < f.x + 15 && b.y > f.y - 48 && b.y < f.y) hit = f;
        });

        if (hit) {
            if (b.type === 'likidite') {
                hit.special = Math.min(100, hit.special + 40);
                addParticle(hit.x, hit.y - 24, '#00d4ff', 10);
            } else {
                hit.hp = Math.min(hit.maxHp, hit.hp + 30);
                addParticle(hit.x, hit.y - 24, '#44ff44', 10);
            }
            sfxConfirm(); // Simple sound for pickup
            bubbles.splice(i, 1);
        } else if (b.y > GROUND + 10) {
            bubbles.splice(i, 1);
        }
    }

    // Check KO
    if (fighter1.hp <= 0) { roundResult = 'p2'; gameState = 'roundEnd'; sfxKO(); screenShake = 8; playVictoryMusic(); }
    if (fighter2.hp <= 0) { roundResult = 'p1'; gameState = 'roundEnd'; sfxKO(); screenShake = 8; playVictoryMusic(); }
}

// ── SURVIVAL FIGHT ──
function updateSurvivalFight() {
    if (tick <= 396) return; // Wait for countdown

    if (window.introBubblesVisible) {
        for (let k in keys) { if (keys[k]) window.introBubblesVisible = false; }
    }

    // P1 input
    if (fighter1.state === 'idle' || fighter1.state === 'walk') {
        fighter1.state = 'idle'; fighter1.blocking = false;
        let p1Up = jp('w') || jp('W') || jp('ArrowUp');
        let p1Down = kd('s') || kd('S') || kd('ArrowDown');
        let p1Left = kd('a') || kd('A') || kd('ArrowLeft');
        let p1Right = kd('d') || kd('D') || kd('ArrowRight');
        if (p1Left) { fighter1.x -= fighter1.speed; fighter1.state = 'walk'; if (fighter1.facing === 1) fighter1.blocking = true; }
        if (p1Right) { fighter1.x += fighter1.speed; fighter1.state = 'walk'; if (fighter1.facing === -1) fighter1.blocking = true; }
        if (p1Up && fighter1.y >= GROUND) fighter1.vy = -8;
        if (p1Down) { fighter1.crouching = true; } else { fighter1.crouching = false; }
        if (jp('f') || jp('F')) fighter1.startAttack('punch');
        if (jp('g') || jp('G')) fighter1.startAttack('kick');
        if (jp('h') || jp('H')) fighter1.startAttack('special');
    }
    // Freeze timer countdown
    if (freezeTimer > 0) freezeTimer--;
    if (buhranTextTimer > 0) buhranTextTimer--;

    // Update AIs (skip if frozen)
    if (freezeTimer <= 0) {
        for (let i = 0; i < survivalAIs.length; i++) {
            if (survivalEnemies[i].hp > 0) survivalAIs[i].update();
        }
    }
    // Find nearest alive enemy for player facing
    let nearest = null, nearDist = 9999;
    for (const e of survivalEnemies) {
        if (e.hp > 0) { const d = Math.abs(e.x - fighter1.x); if (d < nearDist) { nearDist = d; nearest = e; } }
    }
    fighter1.update(nearest || survivalEnemies[0]);
    // Update enemies (skip if frozen)
    if (freezeTimer <= 0) {
        for (const e of survivalEnemies) {
            if (e.hp > 0) e.update(fighter1);
        }
    }
    // Check hits
    for (const e of survivalEnemies) {
        if (e.hp > 0) { checkHit(fighter1, e); checkHit(e, fighter1); }
    }
    updateParticles();
    updateFlames();

    // Bubble Spawn & Update (Survival mode)
    if (Math.random() < 0.0028) { // ~1 bubble every 6 seconds
        const roll = Math.random();
        let btype;
        if (roll < 0.35) btype = 'likidite';        // 35%
        else if (roll < 0.70) btype = 'marjinal';    // 35%
        else if (roll < 0.85) btype = 'dusukfaiz';   // 15%
        else btype = 'buyukbuhran';                   // 15%
        bubbles.push({
            x: 50 + Math.random() * (W - 100),
            y: -20,
            vy: 0.4 + Math.random() * 0.4,
            type: btype
        });
    }
    for (let i = bubbles.length - 1; i >= 0; i--) {
        let b = bubbles[i];
        b.y += b.vy;
        let hit = null;
        // Check player only
        if (b.x > fighter1.x - 15 && b.x < fighter1.x + 15 && b.y > fighter1.y - 48 && b.y < fighter1.y) hit = fighter1;
        if (hit) {
            if (b.type === 'buyukbuhran') {
                freezeTimer = 330; // 5.5 seconds at 60fps
                buhranTextTimer = 330; // 5.5 seconds at 60fps
                addParticle(hit.x, hit.y - 24, '#88ccff', 15);
                // Reset all enemy states to idle so they stop mid-action
                for (const e of survivalEnemies) {
                    if (e.hp > 0) { e.state = 'idle'; e.vx = 0; e.vy = 0; }
                }
            } else if (b.type === 'dusukfaiz') {
                hit.hp = hit.maxHp;
                hit.special = 100;
                addParticle(hit.x, hit.y - 24, '#ffd700', 15);
            } else if (b.type === 'likidite') {
                hit.special = Math.min(100, hit.special + 40);
                addParticle(hit.x, hit.y - 24, '#00d4ff', 10);
            } else {
                hit.hp = Math.min(hit.maxHp, hit.hp + 30);
                addParticle(hit.x, hit.y - 24, '#44ff44', 10);
            }
            sfxConfirm();
            bubbles.splice(i, 1);
        } else if (b.y > GROUND + 10) {
            bubbles.splice(i, 1);
        }
    }

    // Check player KO
    if (fighter1.hp <= 0) {
        saveLeaderboard(survivalWave);
        gameState = 'survivalGameOver'; sfxKO(); screenShake = 8;
        return;
    }
    // Check all enemies KO
    if (survivalEnemies.every(e => e.hp <= 0)) {
        gameState = 'survivalWaveEnd'; sfxKO(); screenShake = 4; playVictoryMusic();
    }
}

function drawSurvivalFight() {
    const sx = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
    const sy = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
    ctx.save(); ctx.translate(sx, sy);
    drawArenaBg();
    fighter1.draw(ctx);
    for (const e of survivalEnemies) {
        if (e.hp > 0) {
            e.draw(ctx);
            // Ice overlay when frozen
            if (freezeTimer > 0) {
                const eb = e.getHitbox();
                ctx.globalAlpha = 0.35 + Math.sin(tick * 0.1) * 0.1;
                ctx.fillStyle = '#88ccff';
                ctx.fillRect(eb.x, eb.y, eb.w, eb.h);
                // Ice crystals
                ctx.fillStyle = '#aaddff';
                ctx.fillRect(eb.x + eb.w * 0.2, eb.y + 2, 3, 6);
                ctx.fillRect(eb.x + eb.w * 0.6, eb.y + eb.h * 0.3, 4, 5);
                ctx.fillRect(eb.x + eb.w * 0.4, eb.y + eb.h * 0.7, 3, 4);
                ctx.globalAlpha = 1;
            }
        }
    }
    drawParticles(ctx);
    drawFlames(ctx);

    // Bubbles
    bubbles.forEach(b => {
        const isDusukFaiz = b.type === 'dusukfaiz';
        const isLikidite = b.type === 'likidite';
        const isBuhran = b.type === 'buyukbuhran';
        const bCol = isBuhran ? 'rgba(136, 204, 255, 0.5)' : isDusukFaiz ? 'rgba(255, 215, 0, 0.5)' : isLikidite ? 'rgba(0, 212, 255, 0.4)' : 'rgba(68, 255, 68, 0.4)';
        const bStroke = isBuhran ? '#88ccff' : isDusukFaiz ? '#ffd700' : isLikidite ? '#00d4ff' : '#44ff44';
        const bLabel = isBuhran ? 'BÜYÜK BUHRAN' : isDusukFaiz ? 'DÜŞÜK FAİZ' : isLikidite ? 'LİKİDİTE' : 'MARJİNAL F.';
        const bRadius = isBuhran ? 10 : isDusukFaiz ? 10 : 8;
        ctx.fillStyle = bCol;
        ctx.beginPath(); ctx.arc(b.x, b.y, bRadius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = bStroke;
        ctx.lineWidth = (isBuhran || isDusukFaiz) ? 2 : 1.5; ctx.stroke();
        if (isBuhran) {
            // Ice crystal shimmer effect
            ctx.globalAlpha = 0.4 + Math.sin(tick * 0.12) * 0.2;
            ctx.beginPath(); ctx.arc(b.x, b.y, bRadius + 5, 0, Math.PI * 2);
            ctx.strokeStyle = '#aaddff'; ctx.lineWidth = 1; ctx.stroke();
            // Snowflake center
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(b.x - 1, b.y - 3, 2, 6);
            ctx.fillRect(b.x - 3, b.y - 1, 6, 2);
            ctx.globalAlpha = 1;
        } else if (isDusukFaiz) {
            ctx.globalAlpha = 0.3 + Math.sin(tick * 0.15) * 0.2;
            ctx.beginPath(); ctx.arc(b.x, b.y, bRadius + 4, 0, Math.PI * 2);
            ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 1; ctx.stroke();
            ctx.globalAlpha = 1;
        }
        drawTextGlow(bLabel, b.x, b.y - 14, 3, bStroke, '#111');
    });

    if (tick <= 396 || window.introBubblesVisible) {
        drawSpeechBubble(fighter1.x, fighter1.y - 35, fighter1.char.quote, 1);
        if (survivalEnemies.length > 0) drawSpeechBubble(survivalEnemies[0].x, survivalEnemies[0].y - 35, survivalEnemies[0].char.quote, -1);
    }

    if (tick <= 396) {
        let count = Math.ceil((396 - tick) / 132);
        if (count > 0) drawTextGlow(count.toString(), W / 2, H / 2, 28 + Math.sin(tick * 0.15) * 5, '#ffd700', '#ff8800');
    } else if (tick > 396 && tick < 456) {
        drawTextGlow('FIGHT!', W / 2, H / 2, 34, '#ff2222', '#ff0000');
    }

    // HUD - Player HP
    const c1 = fighter1.char;
    drawBar(10, 10, 160, 10, fighter1.hp, fighter1.maxHp, '#44ff44', '#ff4444');
    drawText(c1.name, 14, 8, 6, '#fff', 'left');
    drawBar(10, 24, 100, 5, fighter1.special, 100, '#ffaa00', '#ffdd00');
    if (fighter1.special >= 100) drawText('ÖZEL!', 60, 36, 4, tick % 20 < 10 ? '#ffdd00' : '#ff8800');
    // Wave indicator
    drawTextGlow('DALGA ' + survivalWave, W / 2, 12, 5, '#44ff44', '#00aa00');
    // Enemy HP bars (compact, right side)
    let aliveCount = 0;
    survivalEnemies.forEach((e, i) => {
        if (e.hp > 0) {
            const ey = 10 + aliveCount * 14;
            drawBar(W - 130, ey, 120, 8, e.hp, e.maxHp, '#44ff44', '#ff4444');
            drawText(e.char.name, W - 14, ey - 1, 3, '#fff', 'right');
            aliveCount++;
        }
    });
    // Controls hint
    if (tick < 396) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, H - 18, W, 18);
        drawText('WASD/Oklar:Hareket F:Yumruk G:Tekme H:Özel', W / 2, H - 6, 3, '#666');
    }
    // Pause button
    const px = W / 2 - 15, py = 22, pw = 30, ph = 15;
    const pHover = mouseInRect(px, py, pw, ph);
    ctx.fillStyle = pHover ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.5)';
    ctx.fillRect(px, py, pw, ph); ctx.strokeStyle = '#666'; ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = '#fff'; ctx.fillRect(px + 10, py + 3, 3, 9); ctx.fillRect(px + 17, py + 3, 3, 9);
    drawFight._pauseBtn = { x: px, y: py, w: pw, h: ph };

    // BÜYÜK BUHRAN text (appears when player catches ice bubble)
    if (buhranTextTimer > 0) {
        const alpha = Math.min(1, buhranTextTimer / 30);
        ctx.globalAlpha = alpha;
        drawTextGlow('BÜYÜK BUHRAN', W / 2, py + ph + 26, 14, '#ffffff', '#88ccff');
        ctx.globalAlpha = 1;
    }

    ctx.restore();
    if (screenShake > 0) screenShake -= 0.5;
}

function drawSurvivalWaveEnd() {
    // Make winner bounce
    const origY = fighter1.y;
    fighter1.y = GROUND - Math.abs(Math.sin(tick * 0.1)) * 30;
    drawSurvivalFight();
    fighter1.y = origY;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, H / 2 - 35, W, 70);
    drawTextGlow('DALGA ' + survivalWave + ' TAMAMLANDI!', W / 2, H / 2 - 10, 8, '#44ff44', '#00aa00');
    drawText('Sıradaki dalga: ' + (survivalWave + 1) + ' rakip', W / 2, H / 2 + 10, 5, '#aaa');
    drawText('Devam: ENTER', W / 2, H / 2 + 28, 5, tick % 30 < 15 ? '#fff' : '#888');
}

function drawSurvivalGameOver() {
    drawBg(); drawStars();
    drawTextGlow('HAYATTA KALAMADIN!', W / 2, 50, 10, '#ff2222', '#ff0000');
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(80, 70, W - 160, 100);
    ctx.strokeStyle = '#ff6b2b'; ctx.lineWidth = 2; ctx.strokeRect(80, 70, W - 160, 100);
    drawTextGlow('Ulaştığın Dalga: ' + survivalWave, W / 2, 95, 8, '#ffd700', '#ff8800');
    drawText(CHARACTERS[survivalChar].name, W / 2, 120, 6, CHARACTERS[survivalChar].colors.accent);
    drawText('Skor kaydedildi!', W / 2, 145, 4, '#44ff44');
    drawText('Ana Menü: ENTER', W / 2, H - 20, 5, tick % 30 < 15 ? '#fff' : '#888');
}

function drawLeaderboard() {
    drawBg(); drawStars();
    drawTextGlow('🏆 EN İYİLER', W / 2, 25, 10, '#ffd700', '#ff8800');
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(60, 40, W - 120, 200);
    ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 1; ctx.strokeRect(60, 40, W - 120, 200);
    // Admin badge
    if (isAdmin) {
        ctx.fillStyle = 'rgba(255,68,68,0.2)'; ctx.fillRect(60, 40, W - 120, 14);
        drawText('🔒 YÖNETİCİ MODU', W / 2, 51, 4, '#ff4444');
    }
    drawText('SIRA', 90, 58, 6, '#888', 'left');
    drawText('İSİM', 170, 58, 6, '#888', 'left');
    drawText('DALGA', W - 80, 58, 6, '#888', 'right');
    ctx.fillStyle = '#444'; ctx.fillRect(70, 64, W - 140, 1);
    drawLeaderboard._deleteRects = [];
    lbDeleteHover = -1;
    if (survivalLeaderboard.length === 0) {
        drawText('Henüz skor yok!', W / 2, 120, 6, '#666');
        drawText('Hayatta Kalma modunu oyna!', W / 2, 145, 5, '#555');
    } else {
        survivalLeaderboard.forEach((entry, i) => {
            if (i >= 10) return;
            const y = 80 + i * 16;
            const medal = i === 0 ? '#ffd700' : i === 1 ? '#c0c0c0' : i === 2 ? '#cd7f32' : '#aaa';
            drawText((i + 1) + '.', 90, y, 6, medal, 'left');
            drawText(entry.name || 'Oyuncu', 170, y, 6, '#ddd', 'left');
            drawText('Dalga ' + entry.wave, W - 80, y, 6, '#44ff44', 'right');
            // Trash icon for admin
            if (isAdmin) {
                const dx = W - 68, dy = y - 10, dw = 16, dh = 14;
                const hover = mouseInRect(dx, dy, dw, dh);
                if (hover) lbDeleteHover = i;
                // Trash can background
                ctx.fillStyle = hover ? 'rgba(255,68,68,0.4)' : 'rgba(255,68,68,0.1)';
                ctx.fillRect(dx, dy, dw, dh);
                ctx.strokeStyle = hover ? '#ff4444' : '#883333';
                ctx.lineWidth = 1;
                ctx.strokeRect(dx, dy, dw, dh);
                // Trash can icon - drawn with pixel shapes
                const cx = dx + dw / 2, cy = dy + dh / 2;
                ctx.fillStyle = hover ? '#ff4444' : '#aa4444';
                // Lid
                ctx.fillRect(cx - 5, cy - 4, 10, 2);
                ctx.fillRect(cx - 2, cy - 5, 4, 1);
                // Body
                ctx.fillRect(cx - 4, cy - 2, 8, 7);
                // Lines on body
                ctx.fillStyle = hover ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.3)';
                ctx.fillRect(cx - 2, cy - 1, 1, 5);
                ctx.fillRect(cx, cy - 1, 1, 5);
                ctx.fillRect(cx + 2, cy - 1, 1, 5);
                drawLeaderboard._deleteRects.push({ x: dx, y: dy, w: dw, h: dh, idx: i });
            }
        });
    }
    drawText('◄ GERİ: ENTER/ESC', W / 2, H - 10, 5, tick % 30 < 15 ? '#fff' : '#888');
}

// ── RENDER ──
function render() {
    ctx.clearRect(0, 0, W, H);
    switch (gameState) {
        case 'auth': drawAuth(); break;
        case 'register': drawRegister(); break;
        case 'login': drawLogin(); break;
        case 'menu': drawMenu(); break;
        case 'settings': drawSettings(); break;
        case 'storyIntro': drawStoryIntro(); break;
        case 'charSelect': drawCharSelect(); break;
        case 'vs': drawVS(); break;
        case 'fight': isSurvival ? drawSurvivalFight() : drawFight(); break;
        case 'pause': drawPause(); break;
        case 'roundEnd': drawRoundEnd(); break;
        case 'bossIntro': drawBossIntro(); break;
        case 'victory': drawVictory(); break;
        case 'bossVictory': drawBossVictory(); break;
        case 'defeat': drawDefeat(); break;
        case 'survivalWaveEnd': drawSurvivalWaveEnd(); break;
        case 'survivalGameOver': drawSurvivalGameOver(); break;
        case 'leaderboard': drawLeaderboard(); break;
    }
    mouseReset();
}

// ── GAME LOOP ──
function gameLoop() {
    update(); render();
    requestAnimationFrame(gameLoop);
}
gameLoop();
