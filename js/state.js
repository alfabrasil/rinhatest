export const STORAGE_KEY = 'rinha_evo_v3_eco';

export const ELEMENTS = {
    fire: { id: 'fire', name: 'Vulcan', base: 100, icon: '🔥', tailColor1: '#ff4500', tailColor2: '#ffcc00', desc: 'Atk Max' },
    earth: { id: 'earth', name: 'Rochus', base: 95, icon: '🏔️', tailColor1: '#556b2f', tailColor2: '#8bc34a', desc: 'Defesa' },
    water: { id: 'water', name: 'Hydro', base: 90, icon: '🌊', tailColor1: '#00bfff', tailColor2: '#e0ffff', desc: 'Tático' },
    air: { id: 'air', name: 'Zephyr', base: 85, icon: '🌪️', tailColor1: '#b0bec5', tailColor2: '#ffffff', desc: 'Veloz' }
};

export const COLORS = {
    red: { id: 'red', hex: '#dc2626', dark: '#7f1d1d', name: 'Rubro' },
    blue: { id: 'blue', hex: '#2563eb', dark: '#1e3a8a', name: 'Oceânico' },
    green: { id: 'green', hex: '#16a34a', dark: '#14532d', name: 'Silvestre' },
    yellow: { id: 'yellow', hex: '#ca8a04', dark: '#713f12', name: 'Solar' }
};

export const ARENAS = [
    { id: 'earth', name: 'Caverna', class: 'arena-earth', bonusElement: 'earth', icon: '🏔️' },
    { id: 'water', name: 'Lagoa', class: 'arena-water', bonusElement: 'water', icon: '🌊' },
    { id: 'air', name: 'Pico Alto', class: 'arena-air', bonusElement: 'air', icon: '🌪️' },
    { id: 'fire', name: 'Cratera', class: 'arena-volcano', bonusElement: 'fire', icon: '🔥' }
];

class State {
    constructor() {
        this.gameData = { 
            user: null,
            matches: [], 
            wins: 0, 
            losses: 0, 
            balance: 1000, 
            settings: { mute: false, lang: 'pt-BR' } 
        };
        this.player = { element: null, color: null };
        this.cpu = { element: null, color: null };
        this.currentArena = null;
        this.currentBet = 100;
        this.load();
    }

    load() {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            const parsed = JSON.parse(stored);
            this.gameData = { ...this.gameData, ...parsed };
        }
    }

    save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.gameData));
    }

    reset() {
        const user = this.gameData.user;
        const lang = this.gameData.settings.lang;
        this.gameData = { 
            user,
            matches: [], 
            wins: 0, 
            losses: 0, 
            balance: 1000, 
            settings: { mute: false, lang } 
        };
        this.save();
    }
}

export const state = new State();
