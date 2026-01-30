import { state, ELEMENTS, COLORS, ARENAS } from './state.js';
import { AudioEngine } from './audio.js';
import { renderAvatar, showDeadEyes } from './renderer.js';
import { 
    updateBalanceUI, 
    updateSettingsUI, 
    updateRankUI, 
    showFloatingText, 
    updateHealth,
    toggleModal 
} from './ui.js';
import i18n from './i18n.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));

export function selectBet(amount) {
    state.currentBet = amount;
    AudioEngine.playClick();
    [50, 100, 500].forEach(val => {
        const btn = document.getElementById(`btn-bet-${val}`);
        if (btn) {
            if (val === amount) {
                btn.classList.add('border-yellow-500', 'bg-white/10');
                btn.classList.remove('border-slate-700');
            } else {
                btn.classList.remove('border-yellow-500', 'bg-white/10');
                btn.classList.add('border-slate-700');
            }
        }
    });
}

export function checkBalanceAndStart() {
    if (state.gameData.balance < state.currentBet) {
        alert(i18n.t('sel-balance-error'));
        toggleModal('wallet-modal');
        return;
    }
    state.gameData.balance -= state.currentBet;
    showFloatingText(document.getElementById('btn-start'), `-${state.currentBet}`, 'center', false);
    state.save();
    updateBalanceUI();
    startRouletteSequence();
}

export function startRouletteSequence() {
    const elKeys = Object.keys(ELEMENTS);
    const colKeys = Object.keys(COLORS);
    state.cpu.element = elKeys[Math.floor(Math.random() * elKeys.length)];
    state.cpu.color = colKeys[Math.floor(Math.random() * colKeys.length)];
    state.currentArena = ARENAS[Math.floor(Math.random() * ARENAS.length)];

    document.getElementById('screen-selection').classList.add('hidden');
    document.getElementById('screen-battle').classList.remove('hidden');
    document.getElementById('battle-stage').style.opacity = '0';
    document.getElementById('roulette-overlay').style.display = 'flex';
    document.getElementById('roulette-overlay').style.opacity = '1';

    const rName = document.getElementById('roulette-name');
    const rIcon = document.getElementById('roulette-icon');
    const bg = document.getElementById('arena-bg');
    let iterations = 0;
    
    const interval = setInterval(() => {
        const rnd = ARENAS[Math.floor(Math.random() * ARENAS.length)];
        rName.innerText = i18n.t(`arena-${rnd.id}`);
        rIcon.innerText = rnd.icon;
        bg.className = `absolute inset-0 z-0 transition-colors duration-100 opacity-80 ${rnd.class}`;
        iterations++;
        if (iterations % 4 === 0) AudioEngine.playTone(150, 'square', 0.05, 0.05);
        if (iterations >= 20) {
            clearInterval(interval);
            finalizeRoulette();
        }
    }, 100);
}

function finalizeRoulette() {
    AudioEngine.playTone(400, 'square', 0.2, 0.1);
    const rName = document.getElementById('roulette-name');
    const rIcon = document.getElementById('roulette-icon');
    const bg = document.getElementById('arena-bg');
    
    rName.innerText = i18n.t(`arena-${state.currentArena.id}`);
    rIcon.innerText = state.currentArena.icon;
    rName.classList.add('scale-125', 'text-yellow-400');
    bg.className = `absolute inset-0 z-0 transition-colors duration-300 opacity-80 ${state.currentArena.class}`;
    document.getElementById('roulette-flash').classList.add('anim-flash');

    document.getElementById('arena-icon').innerText = state.currentArena.icon;
    document.getElementById('arena-name').innerText = i18n.t(`arena-${state.currentArena.id}`);
    const bEl = ELEMENTS[state.currentArena.bonusElement];
    document.getElementById('arena-bonus-desc').innerText = `${i18n.t('btl-bonus')}: ${i18n.t(`el-${bEl.id}`)}`;

    setTimeout(() => {
        document.getElementById('roulette-overlay').style.opacity = '0';
        setTimeout(() => {
            document.getElementById('roulette-overlay').style.display = 'none';
        }, 500);
        startGame();
    }, 1500);
}

function startGame() {
    renderAvatar('player', state.player.element, state.player.color);
    renderAvatar('cpu', state.cpu.element, state.cpu.color);
    document.getElementById('player-name-display').innerText = state.gameData.user.name;
    document.getElementById('cpu-name-display').innerText = state.cpu.name || i18n.t('res-cpu');
    document.getElementById('p-hp-bar').style.width = '100%';
    document.getElementById('c-hp-bar').style.width = '100%';
    document.getElementById('battle-stage').style.opacity = '1';
    setTimeout(battleSequence, 1000);
}

async function battleSequence() {
    const pData = ELEMENTS[state.player.element];
    const cData = ELEMENTS[state.cpu.element];
    let pScore = pData.base;
    let cScore = cData.base;
    let report = { arena: i18n.t(`arena-${state.currentArena.id}`), p: { base: pData.base, arena: false, color: false, final: 0 }, c: { base: cData.base, arena: false, color: false, final: 0 } };
    let pModIcon = "";
    let cModIcon = "";

    if (state.player.element === state.currentArena.bonusElement) { pScore *= 1.25; pModIcon += "🏟️ "; report.p.arena = true; }
    if (state.cpu.element === state.currentArena.bonusElement) { cScore *= 1.25; cModIcon += "🏟️ "; report.c.arena = true; }
    
    const isCounter = (a, b) => (a === 'red' && b === 'blue') || (a === 'blue' && b === 'green') || (a === 'green' && b === 'yellow') || (a === 'yellow' && b === 'red');
    if (isCounter(state.player.color, state.cpu.color)) { pScore *= 1.3; pModIcon += "🎨"; report.p.color = true; }
    if (isCounter(state.cpu.color, state.player.color)) { cScore *= 1.3; cModIcon += "🎨"; report.c.color = true; }
    
    pScore = Math.round(pScore);
    cScore = Math.round(cScore);
    report.p.final = pScore;
    report.c.final = cScore;
    
    document.getElementById('player-modifiers').innerHTML = `<span class="text-xs">${pModIcon}</span>`;
    document.getElementById('cpu-modifiers').innerHTML = `<span class="text-xs">${cModIcon}</span>`;

    const rounds = 8;
    for (let i = 1; i <= rounds; i++) {
        let critP = Math.random() > 0.8;
        let critC = Math.random() > 0.8;
        let baseDmg = 10;
        let dmgP = baseDmg + (cScore > pScore ? 5 : 0) + (critC ? 10 : 0);
        let dmgC = baseDmg + (pScore > cScore ? 5 : 0) + (critP ? 10 : 0);

        if (i === rounds) {
            if (pScore > cScore) dmgC = 100; else if (cScore > pScore) dmgP = 100;
            else { dmgP = 20; dmgC = 20; }
        }

        const pAv = document.getElementById('player-avatar');
        const cAv = document.getElementById('cpu-avatar');

        pAv.classList.add('anim-atk-l'); AudioEngine.playAttack(); await sleep(100);
        cAv.classList.add('anim-hit'); if (critP) AudioEngine.playCrit(); else AudioEngine.playHit();
        showFloatingText(cAv, `-${dmgC}`, 'right', critP); updateHealth('c-hp-bar', dmgC);
        await sleep(250); pAv.classList.remove('anim-atk-l'); cAv.classList.remove('anim-hit'); await sleep(200);

        cAv.classList.add('anim-atk-r'); AudioEngine.playAttack(); await sleep(100);
        pAv.classList.add('anim-hit'); if (critC) AudioEngine.playCrit(); else AudioEngine.playHit();
        showFloatingText(pAv, `-${dmgP}`, 'left', critC); updateHealth('p-hp-bar', dmgP);
        await sleep(250); cAv.classList.remove('anim-atk-r'); pAv.classList.remove('anim-hit'); await sleep(400);
    }

    const pAv = document.getElementById('player-avatar');
    const cAv = document.getElementById('cpu-avatar');
    let playerWon = null;

    if (pScore > cScore) {
        playerWon = true; pAv.classList.add('anim-winner-l'); cAv.classList.add('anim-ko-r'); showDeadEyes(cAv); AudioEngine.playWin();
    } else if (cScore > pScore) {
        playerWon = false; cAv.classList.add('anim-winner-r'); pAv.classList.add('anim-ko-l'); showDeadEyes(pAv); AudioEngine.playLoss();
    } else {
        pAv.classList.add('anim-dizzy-l'); cAv.classList.add('anim-dizzy-r');
    }

    saveMatchResult(playerWon, state.player.element, state.player.color);
    await sleep(3000);
    showDetailedResult(playerWon, report);
}

function saveMatchResult(win, pEl, pCol) {
    let resString = 'draw';
    let financial = 0;

    if (win === true) {
        resString = 'win';
        state.gameData.wins++;
        const winAmount = Math.floor(state.currentBet * 1.8);
        state.gameData.balance += winAmount;
        financial = winAmount - state.currentBet;
    } else if (win === false) {
        resString = 'loss';
        state.gameData.losses++;
        financial = -state.currentBet;
    } else {
        state.gameData.balance += state.currentBet;
        financial = 0;
    }

    state.gameData.matches.unshift({
        result: resString,
        element: pEl,
        color: pCol,
        financial: financial,
        bet: state.currentBet,
        date: new Date().toLocaleTimeString(state.gameData.settings.lang, { hour: '2-digit', minute: '2-digit' })
    });
    if (state.gameData.matches.length > 20) state.gameData.matches.pop();
    state.save();
    updateBalanceUI();
    updateRankUI();
}

export function resetGame() {
    AudioEngine.playClick();
    
    // Hide Results
    document.getElementById('result-overlay').classList.add('hidden');
    document.getElementById('result-card').classList.add('scale-90', 'opacity-0');
    document.getElementById('result-card').classList.remove('scale-100', 'opacity-100');
    
    // Hide Battle Screen
    document.getElementById('screen-battle').classList.add('hidden');
    
    // Show Selection Screen
    document.getElementById('screen-selection').classList.remove('hidden');
    
    // Reset Battle Stage
    document.getElementById('player-avatar').className = "w-32 h-32 md:w-48 md:h-48 filter drop-shadow-[0_10px_10px_rgba(0,0,0,0.5)]";
    document.getElementById('cpu-avatar').className = "w-32 h-32 md:w-48 md:h-48 filter drop-shadow-[0_10px_10px_rgba(0,0,0,0.5)] transform scale-x-[-1]";
    document.getElementById('p-hp-bar').style.width = '100%';
    document.getElementById('c-hp-bar').style.width = '100%';
    
    // Reset Selection UI (Keep selected element/color but re-enable button)
    const btn = document.getElementById('btn-start');
    btn.disabled = false;
    btn.innerText = i18n.t('sel-search');
    
    // Check balance for next game
    updateBalanceUI();
}

// --- CHALLENGE SYSTEM ---
export function generateChallengeLink() {
    if (!state.player.element || !state.player.color) return null;
    
    const challengeData = {
        n: state.gameData.user.name,
        e: state.player.element,
        c: state.player.color,
        b: ELEMENTS[state.player.element].base,
        t: Date.now()
    };
    
    // Simple Base64 serialization for the challenge
    const encoded = btoa(JSON.stringify(challengeData));
    const url = new URL(window.location.href);
    url.searchParams.set('challenge', encoded);
    return url.toString();
}

export function parseChallenge(encoded) {
    try {
        const decoded = JSON.parse(atob(encoded));
        // Validate basic fields
        if (decoded.n && decoded.e && decoded.c) {
            return decoded;
        }
    } catch (e) {
        console.error("Invalid challenge link", e);
    }
    return null;
}

export async function startChallengeBattle(challengerData) {
    // Override CPU with Challenger Data
    state.cpu.element = challengerData.e;
    state.cpu.color = challengerData.c;
    state.cpu.name = challengerData.n;
    
    // Choose a random arena or maybe use one from challenge? 
    // Let's stick to random arena for variety
    state.currentArena = ARENAS[Math.floor(Math.random() * ARENAS.length)];

    document.getElementById('screen-selection').classList.add('hidden');
    document.getElementById('screen-battle').classList.remove('hidden');
    document.getElementById('battle-stage').style.opacity = '0';
    
    // Skip roulette for challenge for immediate action? 
    // No, keep roulette for flavor but show the challenger name
    startRouletteSequence();
}

function showDetailedResult(win, report) {
    const overlay = document.getElementById('result-overlay');
    const card = document.getElementById('result-card');

    const titleEl = document.getElementById('result-title');
    titleEl.innerText = win ? i18n.t('res-victory') : (win === null ? i18n.t('res-draw') : i18n.t('res-defeat'));
    titleEl.className = `text-4xl font-black mb-2 uppercase italic tracking-tighter ${win ? 'text-green-400' : (win === null ? 'text-yellow-400' : 'text-red-500')}`;
    document.getElementById('result-icon').innerText = win ? "🏆" : (win === null ? "⚠️" : "☠️");
    document.getElementById('res-arena-name').innerText = report.arena;

    const finDiv = document.getElementById('financial-result');
    const finDet = document.getElementById('financial-detail');
    if (win) {
        finDiv.innerText = `+${Math.floor(state.currentBet * 1.8)} RC`;
        finDiv.className = "text-3xl font-mono font-bold text-green-400 mt-1";
        finDet.innerText = `${i18n.t('res-bet')}: ${state.currentBet} | ${i18n.t('res-prize')}: ${Math.floor(state.currentBet * 1.8)} (${i18n.t('res-profit')} +${Math.floor(state.currentBet * 0.8)})`;
    } else if (win === false) {
        finDiv.innerText = `-${state.currentBet} RC`;
        finDiv.className = "text-3xl font-mono font-bold text-red-400 mt-1";
        finDet.innerText = i18n.t('res-lost');
    } else {
        finDiv.innerText = `+${state.currentBet} RC`;
        finDiv.className = "text-3xl font-mono font-bold text-yellow-400 mt-1";
        finDet.innerText = i18n.t('res-refunded');
    }

    document.getElementById('res-p-base').innerText = report.p.base;
    document.getElementById('res-p-final').innerText = report.p.final;
    const dash = '<i class="fas fa-minus-circle text-slate-600"></i>';
    document.getElementById('res-p-arena').innerHTML = `<span>${i18n.t('btl-bonus')}:</span> ${report.p.arena ? '<span class="text-green-400 font-bold">+25%</span>' : dash}`;
    document.getElementById('res-p-color').innerHTML = `<span>${i18n.t('sel-paint')}:</span> ${report.p.color ? '<span class="text-green-400 font-bold">+30%</span>' : dash}`;
    
    renderAvatar('res-p-icon', state.player.element, state.player.color);

    document.getElementById('res-c-base').innerText = report.c.base;
    document.getElementById('res-c-final').innerText = report.c.final;
    document.getElementById('res-c-arena').innerHTML = `<span>${i18n.t('btl-bonus')}:</span> ${report.c.arena ? '<span class="text-green-400 font-bold">+25%</span>' : dash}`;
    document.getElementById('res-c-color').innerHTML = `<span>${i18n.t('sel-paint')}:</span> ${report.c.color ? '<span class="text-green-400 font-bold">+30%</span>' : dash}`;
    
    renderAvatar('res-c-icon', state.cpu.element, state.cpu.color);

    overlay.classList.remove('hidden');
    setTimeout(() => { card.classList.remove('scale-90', 'opacity-0'); card.classList.add('scale-100', 'opacity-100'); }, 50);
    AudioEngine.playClick();
}
