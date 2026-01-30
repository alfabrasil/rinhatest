import { state } from './state.js';
import i18n from './i18n.js';

export class Auth {
    static checkSession() {
        if (state.gameData.user) {
            this.showMainGame();
            return true;
        } else {
            this.showLogin();
            return false;
        }
    }

    static showLogin() {
        const screen = document.getElementById('screen-login');
        if (screen) screen.classList.remove('hidden');
        
        const selection = document.getElementById('screen-selection');
        if (selection) selection.classList.add('hidden');
        
        const battle = document.getElementById('screen-battle');
        if (battle) battle.classList.add('hidden');
        
        if (i18n && typeof i18n.updateUI === 'function') {
            i18n.updateUI();
        }
    }

    static showMainGame() {
        document.getElementById('screen-login').classList.add('hidden');
        document.getElementById('screen-selection').classList.remove('hidden');
        i18n.updateUI();
    }

    static login(username, lang) {
        if (!username || username.trim().length < 3) {
            return false;
        }
        state.gameData.user = { name: username.trim() };
        state.gameData.settings.lang = lang;
        i18n.setLanguage(lang);
        state.save();
        this.showMainGame();
        return true;
    }

    static logout() {
        state.gameData.user = null;
        state.save();
        location.reload();
    }
}
