import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import axios from 'axios';
import Chat from '@/components/Chat.vue';
import PromptExamples from '@/components/PromptExamples.vue';
import { USER_ROLE, type QuizCard } from '@/models';
import { LANG, store } from '@/store';

vi.mock('axios', () => ({ default: { post: vi.fn(), get: vi.fn() } }));

vi.mock('@/toastService', () => ({
  default: {
    startToast: vi.fn(async () => {}),
    progressToast: vi.fn(),
    energyToast: vi.fn(),
    toolToast: vi.fn(),
    stillPedalingToast: vi.fn(),
    abort: vi.fn()
  },
  getKiloCalsFromWatthour: vi.fn((wh: number) => (wh * 3.43938).toFixed(1))
}));

const postMock = vi.mocked(axios.post);

const card: QuizCard = {
  id: '42',
  question: { de: 'Testfrage Deutsch', fr: 'Question de test' },
  prompts: [{ de: 'Mein Beispiel-Prompt', fr: 'Mon exemple', estimateFactor: 2 }]
};

function mountChat() {
  return mount(Chat, { props: { percent: 0 } });
}

beforeEach(() => {
  // useChat logt Verbrauchs-Infos bzw. Fehler -> Ausgabe unterdrücken
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});

  store.lang = LANG.DE;
  store.chatMessages = [];
  store.textInput = '';
  store.cardDrawn = false;
  store.examplePromptsVisible = true;
});

afterEach(() => {
  vi.mocked(console.log).mockRestore();
  vi.mocked(console.error).mockRestore();
  vi.mocked(console.warn).mockRestore();
});

describe('Chat (Nachrichten-Anzeige)', () => {
  it('rendert sichtbare Nachrichten als Bubbles mit Rollen-Klassen', () => {
    store.chatMessages = [
      { role: USER_ROLE.SYSTEM, content: 'unsichtbar' },
      { role: USER_ROLE.USER, content: 'Wie geht es dir?' },
      { role: USER_ROLE.AI, content: 'Gut, danke!' }
    ];
    const wrapper = mountChat();

    const bubbles = wrapper.findAll('.message-bubble');
    expect(bubbles).toHaveLength(2); // System-Nachrichten bleiben ausgeblendet
    expect(bubbles[0].classes()).toContain('chat-user');
    expect(bubbles[0].text()).toBe('Wie geht es dir?');
    expect(bubbles[1].classes()).toContain('chat-assistant');
    expect(bubbles[1].text()).toBe('Gut, danke!');
  });

  it('rendert Markdown als HTML', () => {
    store.chatMessages = [{ role: USER_ROLE.AI, content: '**Fett** und *Kursiv*' }];
    const wrapper = mountChat();

    const bubble = wrapper.findAll('.message-bubble')[0];
    expect(bubble.find('strong').text()).toBe('Fett');
    expect(bubble.find('em').text()).toBe('Kursiv');
  });
  it('zeigt für ladende Nachrichten einen Spinner statt Inhalt', () => {
    store.chatMessages = [
      { role: USER_ROLE.USER, content: 'Frage' },
      { role: USER_ROLE.AI, content: '...', loading: true, percent: 0 }
    ];
    const wrapper = mountChat();

    const bubbles = wrapper.findAll('.message-bubble');
    expect(bubbles[1].find('.spinner-border').exists()).toBe(true);
    expect(bubbles[1].findAll('div')).toHaveLength(1); // kein Inhalts-Div
  });

  it('blendet die letzte Nachricht gemäss Lade-Fortschritt ein', () => {
    store.chatMessages = [
      { role: USER_ROLE.USER, content: 'Frage' },
      { role: USER_ROLE.AI, content: '...', loading: true, percent: 0 }
    ];
    const wrapper = mountChat();

    // jsdom normalisiert den Inline-Stil
    expect(wrapper.findAll('.message-bubble')[1].attributes('style')).toBe(
      'filter: blur(10px); opacity: 0.1;'
    );
  });

  it('zeigt den Lade-Stil nicht bei älteren Nachrichten', () => {
    store.chatMessages = [
      { role: USER_ROLE.AI, content: 'alt', loading: true, percent: 50 },
      { role: USER_ROLE.USER, content: 'neu' }
    ];
    const wrapper = mountChat();

    // die ältere Nachricht ist nicht mehr die letzte
    expect(wrapper.findAll('.message-bubble')[0].attributes('style')).toBe('');
  });
});

describe('Chat (Eingabe und Senden)', () => {
  it('bindet das Eingabefeld an store.textInput', async () => {
    const wrapper = mountChat();

    await wrapper.find('#input-form input').setValue('Hallo enerKI');
    expect(store.textInput).toBe('Hallo enerKI');

    store.textInput = 'Vorbefüllt';
    await nextTick();
    expect((wrapper.find('#input-form input').element as HTMLInputElement).value).toBe(
      'Vorbefüllt'
    );
  });

  it('passt den Placeholder an, sobald Example-Prompts verfügbar sind', async () => {
    const wrapper = mountChat();
    expect(wrapper.find('#input-form input').attributes('placeholder')).toBe(
      'Gib hier deinen Text ein'
    );

    store.activeCard = card;
    store.cardDrawn = true;
    await nextTick();
    expect(wrapper.find('#input-form input').attributes('placeholder')).toBe(
      'Gib hier deinen Text ein oder wähle einen der Prompts oben aus'
    );
  });
  it('deaktiviert den Senden-Button, solange eine Antwort lädt', async () => {
    const wrapper = mountChat();
    expect(wrapper.find('#input-form button').attributes('disabled')).toBeUndefined();

    store.chatMessages = [{ role: USER_ROLE.AI, content: '...', loading: true, percent: 0 }];
    await nextTick();

    const button = wrapper.find('#input-form button');
    expect(button.attributes('disabled')).toBeDefined();
    expect(button.classes()).toContain('disabled');
    expect(button.find('.spinner-border').exists()).toBe(true);
  });

  it('sendet die Eingabe und zeigt die Antwort im Chat', async () => {
    postMock.mockResolvedValue({
      data: {
        choices: [{ message: { content: 'Hier ist die Antwort' } }],
        usage: { input_tokens: 100, output_tokens: 50 }
      }
    } as any);
    const wrapper = mountChat();
    store.textInput = 'Wie funktioniert das?';

    // nicht awaiten: send() läuft synchron, die gemockte Antwort trifft
    // während des Wartens auf nextTick bereits ein
    const clicked = wrapper.find('#input-form button').trigger('click');

    // die Nutzer- und die Lade-Nachricht sind sofort im Store, die Eingabe geleert
    expect(store.textInput).toBe('');
    expect(store.chatMessages).toHaveLength(2);
    expect(store.chatMessages[0]).toMatchObject({
      role: USER_ROLE.USER,
      content: 'Wie funktioniert das?'
    });
    expect(store.chatMessages[1]).toMatchObject({ role: USER_ROLE.AI, loading: true });

    await clicked;
    await flushPromises();

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock.mock.calls[0][0]).toBe(store.connection.BASE_URL + store.connection.ENDPOINT);

    const bubbles = wrapper.findAll('.message-bubble');
    expect(bubbles).toHaveLength(2);
    expect(bubbles[0].text()).toBe('Wie funktioniert das?');
    expect(bubbles[1].text()).toBe('Hier ist die Antwort');
    // Usage-Info erscheint als Titel der letzten Antwort
    expect(bubbles[1].attributes('title')).toContain('Input tokens: 100');
    expect(bubbles[1].attributes('title')).toContain('Output tokens: 50');
    expect(wrapper.emitted('onAnswer')).toHaveLength(1);
    expect(wrapper.emitted('onError')).toBeUndefined();
  });

  it('emittiert onError, wenn die Anfrage fehlschlägt', async () => {
    postMock.mockRejectedValue(new Error('Netzwerk weg') as any);
    const wrapper = mountChat();
    store.textInput = 'Frage';

    await wrapper.find('#input-form button').trigger('click');
    await flushPromises();

    expect(wrapper.emitted('onError')).toHaveLength(1);
  });
});

describe('Chat (Example-Prompts)', () => {
  it('zeigt die Example-Prompts nur bei gezogener Karte', async () => {
    const wrapper = mountChat();
    expect(wrapper.findComponent(PromptExamples).exists()).toBe(false);

    store.activeCard = card;
    store.cardDrawn = true;
    await nextTick();
    expect(wrapper.findComponent(PromptExamples).exists()).toBe(true);

    store.examplePromptsVisible = false;
    await nextTick();
    expect(wrapper.findComponent(PromptExamples).exists()).toBe(false);
  });

  it('blendet die Example-Prompts beim Pedalieren aus', () => {
    store.activeCard = card;
    store.cardDrawn = true;
    store.chatMessages = [{ role: USER_ROLE.AI, content: '...', loading: true, percent: 0 }];

    const wrapper = mountChat();

    expect(wrapper.findComponent(PromptExamples).exists()).toBe(false);
  });

  it('übernimmt einen gewählten Prompt in die Eingabe und fokussiert sie', async () => {
    store.activeCard = card;
    store.cardDrawn = true;
    const wrapper = mountChat();
    const input = wrapper.find<HTMLInputElement>('#input-form input').element;
    const focusSpy = vi.spyOn(input, 'focus');

    wrapper.findComponent(PromptExamples).vm.$emit('onSelectPrompt', card.prompts[0]);
    await nextTick();

    expect(store.textInput).toBe('Mein Beispiel-Prompt');
    // vue-test-utils montiert nicht in den Dokument-Baum, deshalb
    // Focus-Spy statt document.activeElement
    expect(focusSpy).toHaveBeenCalledTimes(1);
  });
});