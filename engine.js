// ═══════════════════════════════════════
// İKTİSAT FIGHTER - Engine
// ═══════════════════════════════════════
const W = 480, H = 270, GROUND = 220, GRAV = 0.6;

// ── INPUT ──
const keys = {}, justP = {};
let prevKeys = {};
let typedChars = [];
window.addEventListener('keydown', e => {
    keys[e.key] = true;
    // Capture typed characters for text input
    if (e.key.length === 1) typedChars.push(e.key);
    else if (e.key === 'Backspace' || e.key === 'Tab' || e.key === 'Enter' || e.key === 'Escape') typedChars.push(e.key);
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.key] = false; e.preventDefault(); });
function consumeTypedChars() { const c = typedChars; typedChars = []; return c; }
function inputUpdate() {
    for (let k in keys) justP[k] = keys[k] && !prevKeys[k];
    prevKeys = { ...keys };
}
function jp(k) { return justP[k] || false; }
function kd(k) { return keys[k] || false; }

// ── MOUSE ──
let mouseX = 0, mouseY = 0, mouseClicked = false, mouseDown = false, mouseMoved = false;
function initMouse(canvasEl) {
    canvasEl.addEventListener('mousemove', e => {
        const rect = canvasEl.getBoundingClientRect();
        mouseX = (e.clientX - rect.left) / rect.width * W;
        mouseY = (e.clientY - rect.top) / rect.height * H;
        mouseMoved = true;
    });
    canvasEl.addEventListener('mousedown', e => { mouseDown = true; mouseClicked = true; });
    canvasEl.addEventListener('mouseup', e => { mouseDown = false; });
    canvasEl.addEventListener('touchstart', e => {
        e.preventDefault();
        const rect = canvasEl.getBoundingClientRect();
        const t = e.touches[0];
        mouseX = (t.clientX - rect.left) / rect.width * W;
        mouseY = (t.clientY - rect.top) / rect.height * H;
        mouseDown = true; mouseClicked = true;
    });
    canvasEl.addEventListener('touchend', e => { mouseDown = false; });
}
function mouseReset() { mouseClicked = false; mouseMoved = false; }
function mouseInRect(x, y, w, h) { return mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h; }

// ── SETTINGS ──
let masterVolume = 0.7;
let sfxVolume = 0.8;
let isFullscreen = false;

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => { });
        isFullscreen = true;
    } else {
        document.exitFullscreen().catch(() => { });
        isFullscreen = false;
    }
}
document.addEventListener('fullscreenchange', () => {
    isFullscreen = !!document.fullscreenElement;
});

// ── SOUND ──
let audioCtx;
function initAudio() { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
function playSound(freq, dur, type, vol) {
    if (!audioCtx) return;
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.connect(g); g.connect(audioCtx.destination);
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, audioCtx.currentTime);
    o.frequency.exponentialRampToValueAtTime(freq * 0.5, audioCtx.currentTime + dur);
    const v = (vol || 0.15) * masterVolume * sfxVolume;
    g.gain.setValueAtTime(v, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.start(); o.stop(audioCtx.currentTime + dur);
}
function sfxPunch() { playSound(300, 0.08, 'square', 0.2); }
function sfxKick() { playSound(150, 0.12, 'sawtooth', 0.2); }
function sfxSpecial() { playSound(500, 0.3, 'sawtooth', 0.25); playSound(800, 0.4, 'sine', 0.15); }
function sfxHit() { playSound(100, 0.15, 'sawtooth', 0.3); }
function sfxSelect() { playSound(600, 0.06, 'square', 0.1); }
function sfxConfirm() { playSound(800, 0.1, 'square', 0.15); setTimeout(() => playSound(1200, 0.1, 'square', 0.15), 100); }
function sfxKO() { playSound(200, 0.5, 'sawtooth', 0.3); setTimeout(() => playSound(100, 0.8, 'square', 0.2), 300); }

const victoryAudio = new Audio('victory.mp3');
function playVictoryMusic() {
    victoryAudio.currentTime = 0;
    victoryAudio.volume = masterVolume * sfxVolume;
    victoryAudio.play().catch(e => console.log('Audio play failed:', e));
}

// ── PARTICLES ──
let particles = [];
function addParticle(x, y, col, cnt) {
    for (let i = 0; i < (cnt || 5); i++) {
        particles.push({ x, y, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, life: 20 + Math.random() * 15, col, size: 2 + Math.random() * 3 });
    }
}
function updateParticles() {
    particles = particles.filter(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.1; p.life--; return p.life > 0; });
}
function drawParticles(ctx) {
    particles.forEach(p => { ctx.globalAlpha = p.life / 35; ctx.fillStyle = p.col; ctx.fillRect(p.x | 0, p.y | 0, p.size | 0, p.size | 0); });
    ctx.globalAlpha = 1;
}

// ── FLAME EFFECTS ──
let flames = [];
function addFlame(fromX, fromY, toX, toY, accentColor) {
    const dx = toX - fromX, dy = toY - fromY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const speed = 6;
    const vx = (dx / dist) * speed, vy = (dy / dist) * speed;
    const colors = [accentColor || '#ff6b2b', '#ff4400', '#ffaa00', '#ffd700', '#ff2222'];
    for (let i = 0; i < 12; i++) {
        const delay = i * 2;
        const spread = (Math.random() - 0.5) * 3;
        flames.push({
            x: fromX + Math.random() * 8 - 4,
            y: fromY - 24 + Math.random() * 8 - 4,
            vx: vx + spread + (Math.random() - 0.5) * 1.5,
            vy: vy + spread + (Math.random() - 0.5) * 1.5,
            life: 25 + Math.random() * 10,
            maxLife: 35,
            size: 4 + Math.random() * 5,
            col: colors[Math.floor(Math.random() * colors.length)],
            delay: delay
        });
    }
}
function updateFlames() {
    flames = flames.filter(f => {
        if (f.delay > 0) { f.delay--; return true; }
        f.x += f.vx;
        f.y += f.vy;
        f.vy += 0.05;
        f.vx *= 0.97;
        f.size *= 0.97;
        f.life--;
        return f.life > 0;
    });
}
function drawFlames(ctx) {
    flames.forEach(f => {
        if (f.delay > 0) return;
        const alpha = Math.min(1, f.life / (f.maxLife * 0.5));
        // Glow
        ctx.globalAlpha = alpha * 0.3;
        ctx.fillStyle = '#ff4400';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size * 1.8, 0, Math.PI * 2);
        ctx.fill();
        // Core
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = f.col;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
        ctx.fill();
        // Bright center
        ctx.globalAlpha = alpha * 0.6;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size * 0.4, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

// ── FIGHTER ──
class Fighter {
    constructor(charData, x, facing) {
        this.char = charData;
        this.x = x; this.y = GROUND;
        this.vx = 0; this.vy = 0;
        this.facing = facing; // 1=right, -1=left
        this.scale = charData.scale || 1;
        this.hp = 100 + charData.durability * 20;
        this.maxHp = this.hp;
        this.special = 0;
        this.state = 'idle'; this.stateTimer = 0;
        this.attackHit = false;
        this.hitbox = null;
        this.hurtTimer = 0;
        this.specialTextTimer = 0;
        this.animFrame = 0;
        this.animTimer = 0;
        this.speed = 1 + charData.speed * 0.4;
        this.punchDmg = 3 + charData.power * 1.5;
        this.kickDmg = 5 + charData.power * 2;
        this.specialDmg = 15 + charData.power * 6;
        this.width = 24 * this.scale; this.height = 48 * this.scale;
        this.blocking = false;
        this.crouching = false;
    }
    getHitbox() {
        const s = this.scale;
        return { x: this.x - 12 * s, y: this.y - 48 * s, w: 24 * s, h: 48 * s };
    }
    startAttack(type) {
        if (this.state !== 'idle' && this.state !== 'walk') return;
        this.state = type; this.stateTimer = 0; this.attackHit = false;
        if (type === 'punch') sfxPunch();
        else if (type === 'kick') sfxKick();
        else if (type === 'special' && this.special >= 100) { sfxSpecial(); this.special = 0; this.specialTextTimer = 180; }
        else if (type === 'special') { this.state = 'idle'; return; }
    }
    takeDamage(dmg, fromX) {
        if (this.blocking) dmg = Math.floor(dmg * 0.2);
        this.hp = Math.max(0, this.hp - dmg);
        this.hurtTimer = 12;
        this.special = Math.min(100, this.special + dmg * 1.5);
        this.vx = (fromX < this.x ? 3 : -3);
        this.vy = -2;
        addParticle(this.x, this.y - 24, this.blocking ? '#4488ff' : '#ffaa00', this.blocking ? 3 : 8);
        if (!this.blocking) sfxHit();
    }
    update(opponent) {
        // Gravity
        if (this.y < GROUND) { this.vy += GRAV; } else if (this.vy > 0) { this.y = GROUND; this.vy = 0; }
        this.x += this.vx; this.y += this.vy;
        this.vx *= 0.85;
        // Bounds
        const bound = 16 * this.scale;
        this.x = Math.max(bound, Math.min(W - bound, this.x));
        // Face opponent
        if (this.state === 'idle' || this.state === 'walk') {
            this.facing = opponent.x > this.x ? 1 : -1;
        }
        // Hurt & Text timer
        if (this.hurtTimer > 0) this.hurtTimer--;
        if (this.specialTextTimer > 0) this.specialTextTimer--;
        // State timer
        this.stateTimer++;
        // Attack hitboxes
        this.hitbox = null;
        let atkDur = { punch: 12, kick: 16, special: 24 };
        let atkActive = { punch: [4, 8], kick: [6, 12], special: [8, 18] };
        if (this.state === 'punch' || this.state === 'kick' || this.state === 'special') {
            let range = atkActive[this.state];
            if (this.stateTimer >= range[0] && this.stateTimer <= range[1] && !this.attackHit) {
                let reach = this.state === 'kick' ? 30 : (this.state === 'special' ? 35 : 25);
                reach *= this.scale;
                this.hitbox = { x: this.x + this.facing * 12 * this.scale, y: this.y - 35 * this.scale, w: reach, h: 20 * this.scale };
                if (this.facing === -1) this.hitbox.x = this.x - 12 * this.scale - reach;
            }
            if (this.stateTimer >= atkDur[this.state]) this.state = 'idle';
        }
        // Anim
        this.animTimer++;
        if (this.animTimer > 15) { this.animTimer = 0; this.animFrame = (this.animFrame + 1) % 2; }
    }
    draw(ctx) {
        const c = this.char.colors, f = this.facing, x = this.x | 0, y = this.y | 0;
        const hurt = this.hurtTimer > 0 && this.hurtTimer % 4 < 2;
        if (hurt) { ctx.globalAlpha = 0.6; }
        ctx.save();
        if (this.scale !== 1) {
            ctx.translate(x, y);
            ctx.scale(this.scale, this.scale);
            ctx.translate(-x, -y);
        }
        const isFat = this.char.fat;
        const fw = isFat ? 4 : 0;
        const bob = (this.state === 'idle') ? Math.sin(this.animTimer * 0.15) * 1.5 : 0;
        const by = y + bob | 0;
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(x - 10 - fw, GROUND + 1, 20 + fw * 2, 4);
        // Legs
        ctx.fillStyle = c.pants;
        if (this.state === 'walk') {
            let legOff = Math.sin(this.animTimer * 0.3) * 4;
            ctx.fillRect(x - 5 - fw / 2, by - 14, 5 + fw, 14);
            ctx.fillRect(x + 1 + legOff | 0, by - 14, 5 + fw, 14);
        } else if (this.state === 'kick' && this.stateTimer >= 4 && this.stateTimer <= 14) {
            ctx.fillRect(x - 5 * f, by - 14, 5 + fw, 14);
            ctx.fillStyle = c.pants;
            ctx.fillRect(x + f * 10, by - 12, 14 * f, 5 + fw);
        } else if (this.crouching) {
            ctx.fillRect(x - 6 - fw, by - 8, 12 + fw * 2, 8);
        } else {
            ctx.fillRect(x - 6 - fw / 2, by - 14, 5 + fw, 14);
            ctx.fillRect(x + 1, by - 14, 5 + fw, 14);
        }
        // Shoes
        ctx.fillStyle = c.shoes;
        if (this.state !== 'kick' || this.stateTimer < 4) {
            ctx.fillRect(x - 7 - fw / 2, by - 2, 6 + fw, 3);
            ctx.fillRect(x + 1, by - 2, 6 + fw, 3);
        }
        // Body
        let bodyY = this.crouching ? by - 22 : by - 30;
        ctx.fillStyle = c.shirt;
        ctx.fillRect(x - 8 - fw, bodyY, 16 + fw * 2, this.crouching ? 10 : 16);
        // Fat belly
        if (isFat && !this.crouching) {
            ctx.fillRect(x - 10 - fw, bodyY + 4, 20 + fw * 2, 12);
        }
        // Band / belt
        ctx.fillStyle = c.band;
        ctx.fillRect(x - 8 - fw, bodyY + (this.crouching ? 8 : 14), 16 + fw * 2, 2);
        // Arms
        ctx.fillStyle = c.skin;
        if (this.state === 'punch' && this.stateTimer >= 3 && this.stateTimer <= 10) {
            ctx.fillRect(x + f * (8 + fw), bodyY + 2, f * 20, 5 + fw);
            ctx.fillStyle = c.shirt;
            ctx.fillRect(x - f * (9 + fw), bodyY + 3, 5 + fw, 10);
        } else if (this.state === 'special' && this.stateTimer >= 6 && this.stateTimer <= 20) {
            ctx.fillRect(x + f * (8 + fw), bodyY, f * 24, 6 + fw);
            ctx.fillRect(x + f * (8 + fw), bodyY + 8, f * 24, 6 + fw);
            ctx.fillStyle = c.accent;
            ctx.globalAlpha = 0.6 + Math.sin(this.stateTimer * 0.5) * 0.3;
            for (let i = 0; i < 3; i++) {
                let sx = x + f * (28 + i * 6) + Math.random() * 4;
                let sy = bodyY - 2 + Math.random() * 16;
                ctx.fillRect(sx, sy, 4 + Math.random() * 4, 4 + Math.random() * 4);
            }
            ctx.globalAlpha = 1;
        } else if (this.blocking) {
            ctx.fillStyle = c.shirt;
            ctx.fillRect(x + f * 2, bodyY, 6 + fw, 14);
            ctx.fillRect(x - f * 6, bodyY + 2, 6 + fw, 12);
        } else {
            ctx.fillStyle = c.shirt;
            let armBob = Math.sin(this.animTimer * 0.15 + 1) * 1.5;
            ctx.fillRect(x + 8 + fw, bodyY + 3 + armBob | 0, 5 + fw, 10);
            ctx.fillRect(x - 13 - fw, bodyY + 3 - armBob | 0, 5 + fw, 10);
        }
        // Head
        let headY = this.crouching ? bodyY - 9 : bodyY - 10;
        ctx.fillStyle = c.skin;
        ctx.fillRect(x - 5, headY, 10, 10);
        // Eyes
        ctx.fillStyle = '#111';
        ctx.fillRect(x + f * 1, headY + 3, 2, 2);
        ctx.fillRect(x + f * 4, headY + 3, 2, 2);
        // Hair
        ctx.fillStyle = c.hair;
        if (this.char.hairStyle === 'short') {
            ctx.fillRect(x - 6, headY - 2, 12, 4);
        } else if (this.char.hairStyle === 'wavy') {
            ctx.fillRect(x - 6, headY - 3, 13, 5);
            ctx.fillRect(x - 7, headY - 1, 2, 4);
        } else if (this.char.hairStyle === 'buzz') {
            ctx.fillRect(x - 5, headY - 1, 11, 3);
        } else if (this.char.hairStyle === 'neat') {
            ctx.fillRect(x - 6, headY - 2, 12, 3);
            ctx.fillRect(x - f * 6, headY, 3, 4);
        } else if (this.char.hairStyle === 'spiky') {
            ctx.fillRect(x - 6, headY - 2, 12, 3);
            for (let i = 0; i < 4; i++) ctx.fillRect(x - 5 + i * 4, headY - 5, 2, 4);
        } else if (this.char.hairStyle === 'long') {
            ctx.fillRect(x - 7, headY - 3, 14, 5);
            ctx.fillRect(x - 7, headY, 2, 8);
            ctx.fillRect(x + 6, headY, 2, 8);
        }
        ctx.restore();
    }
}

// ── AI ──
class FighterAI {
    constructor(fighter, opponent, difficulty) {
        this.f = fighter; this.o = opponent;
        this.diff = difficulty || 0.5;
        this.timer = 0; this.decision = 'idle';
    }
    update() {
        this.timer--;
        if (this.timer > 0) {
            this.execute();
            return;
        }
        this.timer = 10 + Math.random() * 20 | 0;
        let dx = Math.abs(this.f.x - this.o.x);
        let r = Math.random();
        if (dx > 60) {
            this.decision = 'approach';
        } else if (dx > 35) {
            if (r < 0.3 * this.diff) this.decision = 'punch';
            else if (r < 0.5 * this.diff) this.decision = 'kick';
            else this.decision = 'approach';
        } else {
            if (this.f.special >= 100 && r < 0.25 * this.diff) this.decision = 'special';
            else if (r < 0.35 * this.diff) this.decision = 'punch';
            else if (r < 0.55 * this.diff) this.decision = 'kick';
            else if (r < 0.7) this.decision = 'block';
            else if (r < 0.8) this.decision = 'jump';
            else this.decision = 'back';
        }
    }
    execute() {
        let dir = this.o.x > this.f.x ? 1 : -1;
        switch (this.decision) {
            case 'approach':
                this.f.x += dir * this.f.speed * 0.8;
                this.f.state = this.f.state === 'idle' ? 'walk' : this.f.state;
                break;
            case 'back':
                this.f.x -= dir * this.f.speed * 0.5;
                break;
            case 'punch': this.f.startAttack('punch'); this.decision = 'idle'; break;
            case 'kick': this.f.startAttack('kick'); this.decision = 'idle'; break;
            case 'special': this.f.startAttack('special'); this.decision = 'idle'; break;
            case 'block': this.f.blocking = true; break;
            case 'jump':
                if (this.f.y >= GROUND) this.f.vy = -8;
                this.decision = 'approach';
                break;
        }
        if (this.decision !== 'block') this.f.blocking = false;
    }
}
