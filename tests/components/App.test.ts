import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import App from '@/App.vue';
import Chat from '@/components/Chat.vue';
import ConnectModal from '@/components/ConnectModal.vue';
import PowerSimulator from '@/components/PowerSimulator.vue';
import QuizCardModal from '@/components/QuizCardModal.vue';
import Settings from '@/components/Settings.vue';
import packageJson from '../../package.json';
import { USER_ROLE } from '@/models';
import { i18n } from '@/assets/i18n';
import { LANG, store } from '@/store';

const DEFAULT_SEARCH_URL = 'https://api.tavily.com/search';

function mountApp() {
  return mount(App);
}

type AppWrapper = ReturnType<typeof mountApp>;

function headerButton(wrapper: AppWrapper, icon: string) {
  const button = wrapper.findAll('.header-button').find((b) => b.text() === icon);
  if (!button) throw new Error(`Header-Button "${icon}" nicht gefunden`);
  return button;
}

describe('App', () => {
  beforeEach(() => {
    store.lang = LANG.DE;
    store.sensorConnected = false;
    store.connectedType = undefined;
    store.isDebug = false;
    store.useTools = false;
    store.cardDrawn = false;
    store.examplePromptsVisible = true;
    store.textInput = '';
    store.toasts = [];
    store.chatMessages = [];
    store.connection.SEARCH_URL = DEFAULT_SEARCH_URL;
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    store.sensorConnected = false;
    store.connectedType = undefined;
    store.isDebug = false;
    store.useTools = false;
  });
  describe('Header', () => {
    it('rendert Logo, Titel und Version', () => {
      const wrapper = mountApp();

      expect(wrapper.find('h1').text()).toBe('enerKI');
      const logo = wrapper.find('img.logo');
      expect(logo.attributes('alt')).toBe('Logo Berner Fachhochschule');
      expect(logo.attributes('src')).toBeTruthy();
      expect(logo.attributes('title')).toContain('enerKI Version: ' + packageJson.version);
      expect(logo.attributes('title')).toContain(store.connection.MODEL);
    });

    it('zeigt mit Such-URL alle fünf Header-Buttons', () => {
      const wrapper = mountApp();

      const buttons = wrapper.findAll('.header-button');
      expect(buttons.map((b) => b.text())).toEqual(['🀙', '⟲', '🔍', '🇩🇪', '⚙︎']);
      expect(headerButton(wrapper, '⟲').attributes('title')).toBe('zurücksetzen');
      expect(headerButton(wrapper, '🔍').attributes('title')).toBe('Suchtools aktivieren');
    });

    it('zeigt ohne Such-URL keinen Tool-Button', () => {
      store.connection.SEARCH_URL = '';
      const wrapper = mountApp();

      const icons = wrapper.findAll('.header-button').map((b) => b.text());
      expect(icons).toEqual(['🀙', '⟲', '🇩🇪', '⚙︎']);
    });

    it('schaltet die Suchtool-Nutzung per Tool-Button um', async () => {
      const wrapper = mountApp();
      expect(store.getUseTools()).toBe(false);

      await headerButton(wrapper, '🔍').trigger('click');
      expect(store.getUseTools()).toBe(true);
      expect(headerButton(wrapper, '🔍').attributes('title')).toBe('Suchtools deaktivieren');

      await headerButton(wrapper, '🔍').trigger('click');
      expect(store.getUseTools()).toBe(false);
      expect(headerButton(wrapper, '🔍').attributes('title')).toBe('Suchtools aktivieren');
    });

    it('wechselt die Sprache zwischen Deutsch und Französisch', async () => {
      const wrapper = mountApp();

      await headerButton(wrapper, '🇩🇪').trigger('click');
      expect(store.lang).toBe(LANG.FR);
      expect(headerButton(wrapper, '🇫🇷').attributes('title')).toBe('Langue');

      await headerButton(wrapper, '🇫🇷').trigger('click');
      expect(store.lang).toBe(LANG.DE);
      expect(headerButton(wrapper, '🇩🇪').attributes('title')).toBe('Sprache');
    });
  });

  describe('Einstellungen', () => {
    it('öffnet das Settings-Fenster per Zahnrad und schliesst es beim Speichern', async () => {
      const wrapper = mountApp();
      expect(wrapper.findComponent(Settings).exists()).toBe(false);
      expect(wrapper.find('main').exists()).toBe(true);

      await headerButton(wrapper, '⚙︎').trigger('click');
      expect(wrapper.findComponent(Settings).exists()).toBe(true);
      expect(wrapper.find('main').exists()).toBe(false);

      // Speichern in den Einstellungen schliesst das Fenster wieder
      wrapper.findComponent(Settings).vm.$emit('onClose');
      await nextTick();
      expect(wrapper.findComponent(Settings).exists()).toBe(false);
      expect(wrapper.find('main').exists()).toBe(true);
    });

    it('toggelt das Settings-Fenster beim erneuten Klick', async () => {
      const wrapper = mountApp();

      await headerButton(wrapper, '⚙︎').trigger('click');
      await headerButton(wrapper, '⚙︎').trigger('click');

      expect(wrapper.findComponent(Settings).exists()).toBe(false);
      expect(wrapper.find('main').exists()).toBe(true);
    });
  });
  describe('Quiz-Karte', () => {
    it('zieht die Karte und zeigt das QuizCardModal', async () => {
      const wrapper = mountApp();
      expect(store.cardDrawn).toBe(false);
      expect(wrapper.findComponent(QuizCardModal).exists()).toBe(false);

      await headerButton(wrapper, '🀙').trigger('click');

      expect(store.cardDrawn).toBe(true);
      expect(wrapper.findComponent(QuizCardModal).exists()).toBe(true);
      // nicht mit '.modal-title' suchen: das ConnectModal hat denselben Klassenamen
      expect(wrapper.findComponent(QuizCardModal).find('.modal-title').text()).toBe(
        'Quiz-Karte #' + store.activeCard.id
      );
      // nach dem Ziehen wird die Karte zum erneuten Anzeigen angeboten
      expect(headerButton(wrapper, '🀙').attributes('title')).toBe('Neue Karte ziehen');
    });

    it('behält die gezogene Karte beim erneuten Anzeigen', async () => {
      const wrapper = mountApp();
      await headerButton(wrapper, '🀙').trigger('click');
      const firstCard = store.activeCard;

      // Modal schliessen und Karte erneut anzeigen
      wrapper.findComponent(QuizCardModal).vm.$emit('onClose');
      await nextTick();
      expect(wrapper.findComponent(QuizCardModal).exists()).toBe(false);

      await headerButton(wrapper, '🀙').trigger('click');
      expect(store.activeCard).toBe(firstCard);
      expect(wrapper.findComponent(QuizCardModal).exists()).toBe(true);
    });
  });

  describe('Enter-Tastensteuerung', () => {
    function pressEnter() {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    }

    it('öffnet bei leerer Eingabe die Quiz-Karte', async () => {
      const wrapper = mountApp();

      pressEnter();
      await nextTick();

      expect(store.cardDrawn).toBe(true);
      expect(wrapper.findComponent(QuizCardModal).exists()).toBe(true);
    });

    it('schliesst ein offenes Quiz-Karten-Modal wieder', async () => {
      const wrapper = mountApp();
      await headerButton(wrapper, '🀙').trigger('click');
      expect(wrapper.findComponent(QuizCardModal).exists()).toBe(true);

      pressEnter();
      await nextTick();

      expect(wrapper.findComponent(QuizCardModal).exists()).toBe(false);
    });

    it('öffnet bei getipptem Text keine Karte', async () => {
      const wrapper = mountApp();
      store.textInput = 'Halb getippter Satz';

      pressEnter();
      await nextTick();

      expect(wrapper.findComponent(QuizCardModal).exists()).toBe(false);
    });
  });
  describe('Zurücksetzen', () => {
    it('setzt den Nutzer nach Bestätigung zurück', async () => {
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
      const resetUser = vi.spyOn(store, 'resetUser');
      const wrapper = mountApp();

      await headerButton(wrapper, '⟲').trigger('click');

      expect(confirmSpy).toHaveBeenCalledWith(i18n('RESET_USER'));
      expect(resetUser).toHaveBeenCalledTimes(1);
    });

    it('bricht das Zurücksetzen ohne Bestätigung ab', async () => {
      vi.spyOn(window, 'confirm').mockReturnValue(false);
      const resetUser = vi.spyOn(store, 'resetUser');
      const wrapper = mountApp();

      await headerButton(wrapper, '⟲').trigger('click');

      expect(resetUser).not.toHaveBeenCalled();
    });
  });

  describe('Fehlerbehandlung', () => {
    it('zeigt Fehler aus dem Chat an und blendet sie per OK wieder aus', async () => {
      const wrapper = mountApp();

      wrapper.findComponent(Chat).vm.$emit('onError', 'Boom');
      await nextTick();

      const errorBox = wrapper.find('.error');
      expect(errorBox.exists()).toBe(true);
      expect(errorBox.find('h2').text()).toBe('Leider ist etwas schief gegangen:');
      expect(errorBox.text()).toContain('Boom');
      // der Chat ist bei einem Fehler ausgeblendet
      expect(wrapper.findComponent(Chat).exists()).toBe(false);

      const okButton = errorBox.findAll('button').find((b) => b.text() === 'OK');
      await okButton!.trigger('click');

      expect(wrapper.find('.error').exists()).toBe(false);
      expect(wrapper.findComponent(Chat).exists()).toBe(true);
    });

    it('setzt die App über den Reset-Button der Fehlermeldung zurück', async () => {
      const resetUser = vi.spyOn(store, 'resetUser');
      const wrapper = mountApp();

      wrapper.findComponent(Chat).vm.$emit('onError', 'Boom');
      await nextTick();

      const resetButton = wrapper
        .findAll('.error button')
        .find((b) => b.text() === 'zurücksetzen');
      await resetButton!.trigger('click');

      expect(resetUser).toHaveBeenCalledTimes(1);
      expect(wrapper.find('.error').exists()).toBe(false);
      expect(wrapper.findComponent(Chat).exists()).toBe(true);
    });
  });

  describe('Sonstige Bereiche', () => {
    it('zeigt das ConnectModal, solange kein Sensor verbunden ist', async () => {
      const wrapper = mountApp();
      expect(wrapper.findComponent(ConnectModal).exists()).toBe(true);

      store.sensorConnected = true;
      await nextTick();
      expect(wrapper.findComponent(ConnectModal).exists()).toBe(false);
    });

    it('zeigt beim Pedalieren den PowerSimulator', () => {
      store.sensorConnected = true;
      store.chatMessages = [
        { role: USER_ROLE.USER, content: 'Frage' },
        { role: USER_ROLE.AI, content: '...', loading: true, percent: 0 }
      ];

      const wrapper = mountApp();

      expect(wrapper.findComponent(PowerSimulator).exists()).toBe(true);
      expect(wrapper.findComponent(PowerSimulator).props('debug')).toBe(false);
    });

    it('zeigt keinen PowerSimulator ohne Pedalieren', () => {
      store.sensorConnected = true;
      const wrapper = mountApp();

      expect(wrapper.findComponent(PowerSimulator).exists()).toBe(false);
    });

    it('zeigt den letzten Toast an', async () => {
      const wrapper = mountApp();

      store.toasts.push('Erster Toast', 'Zweiter Toast');
      await nextTick();

      const alerts = wrapper.findAll('.toast-list .alert');
      expect(alerts).toHaveLength(1);
      expect(alerts[0].text()).toBe('Zweiter Toast');
    });
  });
});