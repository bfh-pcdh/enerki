import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { flushPromises } from '@vue/test-utils';
import { useChat, type UseChatOptions } from '@/composables/useChat';
import axios from 'axios';
import ToastService from '@/toastService';
import { TOOL_TYPE, USER_ROLE, type Message } from '@/models';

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

vi.mock('@/store', async () => {
  // USER_ROLE per importActual: die Factory wird von vitest an den Dateianfang
  // gehoben und darf daher nicht von der Import-Reihenfolge der Testdatei abhängen
  const { USER_ROLE } = await vi.importActual<typeof import('@/models')>('@/models');
  const state: any = {
    chatMessages: [] as Message[],
    textInput: '',
    lang: 'de',
    isDebug: false,
    connection: {
      NAME: 'Test-Connection',
      BASE_URL: 'https://llm.example',
      ENDPOINT: '/v1/chat/completions',
      MODEL: 'test-model',
      REASONING: 'low',
      JOULE_PER_INPUT_TOKEN: '0.2',
      JOULE_PER_OUTPUT_TOKEN: '2',
      TOKEN: 'llm-token',
      SEARCH_KEY: 'search-key',
      SEARCH_URL: 'https://search.example/search',
      MAX_TOOL_CALLS: 3
    }
  };
  return {
    store: Object.assign(state, {
      getUseTools: vi.fn(() => false),
      toggleUseTools: vi.fn(),
      setTarget: vi.fn(),
      startAndSubscribe: vi.fn(() => 0),
      getVisibleMessages: vi.fn(() =>
        state.chatMessages.filter((m: Message) => m.role !== USER_ROLE.SYSTEM)
      )
    })
  };
});

import { store } from '@/store';

const postMock = vi.mocked(axios.post);
const getUseToolsMock = vi.mocked(store.getUseTools);

function createChat(overrides: Partial<UseChatOptions> = {}) {
  return useChat({
    chatListRef: ref(null),
    chatInputRef: ref({ focus: vi.fn() } as unknown as HTMLElement),
    onAnswer: vi.fn(),
    onError: vi.fn(),
    ...overrides
  });
}

beforeEach(() => {
  // die Composable logt Verbrauchs-Infos bzw. logt Fehler im Fehlerfall ->
  // Ausgabe unterdrücken, damit der Test-Output lesbar bleibt
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  store.chatMessages.length = 0;
  store.textInput = '';
  store.connection.REASONING = 'low';
  postMock.mockReset();
  getUseToolsMock.mockReturnValue(false);
});

afterEach(() => {
  // Sicherheitsnetz: Fake-Timer und Console-Spies dürfen nicht in Folgetests leaken
  vi.useRealTimers();
  vi.mocked(console.log).mockRestore();
  vi.mocked(console.error).mockRestore();
});

describe('useChat (UI-State)', () => {
  it('berechnet den Lade-Stil aus dem Fortschritt', () => {
    const chat = createChat();

    chat.loadingPercent.value = 0;
    expect(chat.loadingStyle.value).toBe('filter: blur(10px);opacity:0.10;');

    chat.loadingPercent.value = 30;
    expect(chat.loadingStyle.value).toBe('filter: blur(7px);opacity:0.37;');

    chat.loadingPercent.value = 100;
    expect(chat.loadingStyle.value).toBe('filter: blur(0px);opacity:1.00;');
  });

  it('isLastMessage erkennt die letzte sichtbare Nachricht', () => {
    store.chatMessages.push(
      { role: USER_ROLE.SYSTEM, content: 'sys' },
      { role: USER_ROLE.USER, content: 'a' },
      { role: USER_ROLE.AI, content: 'b' }
    );
    const chat = createChat();

    // sichtbar sind nur user + assistant → Index 1 ist die letzte
    expect(chat.isLastMessage(0)).toBe(false);
    expect(chat.isLastMessage(1)).toBe(true);
  });

  it('inputting sperrt Hotkeys für eine Sekunde und setzt den Timer zurück', () => {
    vi.useFakeTimers();
    const chat = createChat();

    expect(chat.userInput.value).toBe(false);
    chat.inputting();
    expect(chat.userInput.value).toBe(true);

    // kurz vor Ablauf erneut tippen: der erste Timer muss verworfen werden
    vi.advanceTimersByTime(999);
    chat.inputting();
    vi.advanceTimersByTime(1);
    expect(chat.userInput.value).toBe(true);

    vi.advanceTimersByTime(999);
    expect(chat.userInput.value).toBe(false);
  });
});

describe('useChat.setPrompt', () => {
  it('übernimmt den Prompt in die Eingabe und setzt das Ziel', () => {
    const focus = vi.fn();
    const chat = createChat({ chatInputRef: ref({ focus } as unknown as HTMLElement) });
    store.chatMessages.push({ role: USER_ROLE.AI, content: 'fertig', loading: false });

    chat.setPrompt({ de: 'Mein Prompt', fr: 'Mon prompt', estimateFactor: 3 });

    expect(store.textInput).toBe('Mein Prompt');
    expect(store.setTarget).toHaveBeenCalledWith(3);
    expect(focus).toHaveBeenCalled();
  });

  it('übernimmt nichts, solange eine Antwort lädt', () => {
    const chat = createChat();
    store.chatMessages.push({ role: USER_ROLE.AI, content: '...', loading: true });

    chat.setPrompt({ de: 'Mein Prompt', fr: 'Mon prompt', estimateFactor: 3 });

    expect(store.textInput).toBe('');
    expect(store.setTarget).not.toHaveBeenCalled();
  });
});

describe('useChat.send', () => {
  it('tut nichts bei leerer Eingabe', () => {
    const chat = createChat();

    chat.send();

    expect(store.chatMessages).toHaveLength(0);
    expect(postMock).not.toHaveBeenCalled();
  });

  it('sendet die Nachricht und ersetzt die Lade-Nachricht durch die Antwort', async () => {
    postMock.mockResolvedValue({
      data: {
        choices: [{ message: { content: 'Antwort: Straße' } }],
        usage: { input_tokens: 100, output_tokens: 50 }
      }
    });
    const onAnswer = vi.fn();
    const chat = createChat({ onAnswer });
    store.textInput = 'Wie viel Energie verbraucht ein Prompt?';

    chat.send();

    // User- und Lade-Nachricht sind sofort im Chat
    expect(store.chatMessages).toHaveLength(2);
    expect(store.chatMessages[0]).toMatchObject({
      role: USER_ROLE.USER,
      content: 'Wie viel Energie verbraucht ein Prompt?'
    });
    expect(store.chatMessages[1]).toMatchObject({ role: USER_ROLE.AI, loading: true });
    expect(store.textInput).toBe('');

    await flushPromises();

    const answer = store.chatMessages[1];
    expect(answer.content).toBe('Antwort: Strasse'); // ß → ss
    expect(answer.loading).toBe(false);
    expect(onAnswer).toHaveBeenCalledWith(answer);

    expect(chat.usageInfo.value).toContain('Input tokens: 100');
    expect(chat.usageInfo.value).toContain('Output tokens: 50');

    // Energie-Schätzung: 100 * 0.2 J + 50 * 2 J = 120 J = 0.0333… Wh
    expect(store.setTarget).toHaveBeenCalledWith(expect.closeTo(0.0333, 4));
    // Subscription auf dem Sensor wurde gestartet
    expect(store.startAndSubscribe).toHaveBeenCalledTimes(1);

    // Request-URL, Body und Headers
    expect(postMock).toHaveBeenCalledTimes(1);
    const [url, body, config] = postMock.mock.calls[0];
    expect(url).toBe('https://llm.example/v1/chat/completions');
    expect(body).toMatchObject({ model: 'test-model', messages: expect.any(Array) });
    expect(body.reasoning).toEqual({ effort: 'low' });
    expect(config).toMatchObject({ headers: { Authorization: 'Bearer llm-token' } });
  });

  it('aktualisiert Lade-Fortschritt und Energie-Toast über die Sensor-Subscription', async () => {
    postMock.mockResolvedValue({
      data: {
        choices: [{ message: { content: 'Antwort' } }],
        usage: { input_tokens: 100, output_tokens: 50 }
      }
    });
    const chat = createChat();
    store.textInput = 'Frage';

    chat.send();
    expect(ToastService.startToast).toHaveBeenCalledTimes(1);

    await flushPromises();

    // ohne Tool-Use wird vor dem Eintreffen der Antwort mit 1 Wh geplant
    expect(store.startAndSubscribe).toHaveBeenCalledTimes(1);
    expect(store.startAndSubscribe).toHaveBeenCalledWith(1, expect.any(Function));
    const subCallback = vi.mocked(store.startAndSubscribe).mock.calls[0][1];

    // Sensor-Update während der Anzeige → Lade-Anzeige und Progress-Toast
    // (die Antwort ist bereits angekommen, daher ist das 'loaded'-Flag true)
    subCallback({ target: 0, total: 0, value: 200, percent: 50 });
    expect(chat.loadingPercent.value).toBe(50);
    expect(ToastService.progressToast).toHaveBeenCalledWith(50, true, 200);

    // ab 100 % wird der Energie-Toast mit der geschätzten Wh-Zahl gezeigt
    subCallback({ target: 0, total: 0, value: 400, percent: 150 });
    expect(chat.loadingPercent.value).toBe(100); // auf 100 % gedeckelt
    expect(ToastService.progressToast).toHaveBeenCalledWith(100, true, 400);
    expect(ToastService.energyToast).toHaveBeenCalledWith(expect.closeTo(120 / 3600, 6));
  });

  it('lässt Reasoning-Felder weg, wenn die Verbindung kein Reasoning nutzt', async () => {
    store.connection.REASONING = '';
    postMock.mockResolvedValue({
      data: {
        choices: [{ message: { content: 'ok' } }],
        usage: { input_tokens: 1, output_tokens: 1 }
      }
    });
    const chat = createChat();
    store.textInput = 'Frage';

    chat.send();
    await flushPromises();

    const body = postMock.mock.calls[0][1] as any;
    expect(body.reasoning).toBeUndefined();
    expect(body['background-tasks']).toBeUndefined();
  });

  it('führt Tool-Aufrufe (Websuche) aus und liefert dann die Antwort', async () => {
    getUseToolsMock.mockReturnValue(true);
    postMock
      .mockResolvedValueOnce({
        data: {
          choices: [
            {
              message: {
                role: 'assistant',
                tool_calls: [
                  {
                    id: 'call-1',
                    function: {
                      name: 'web_search',
                      arguments: JSON.stringify({ query: 'Energieverbrauch KI' })
                    }
                  }
                ]
              }
            }
          ]
        }
      })
      .mockResolvedValueOnce({ data: 'Suchergebnis als JSON' })
      .mockResolvedValueOnce({
        data: {
          choices: [{ message: { content: 'Antwort mit Suche' } }],
          usage: { input_tokens: 10, output_tokens: 5 }
        }
      });

    const chat = createChat();
    store.textInput = 'Was ist aktuell?';

    chat.send();
    await flushPromises();

    expect(postMock).toHaveBeenCalledTimes(3);

    // die Websuche wurde mit dem Search Service-Key aufgerufen
    expect(postMock.mock.calls[1][0]).toBe('https://search.example/search');
    expect(postMock.mock.calls[1][2]).toMatchObject({
      headers: { Authorization: 'Bearer search-key' }
    });

    // Vor-Schätzung mit Tool-Use: 3 Wh
    expect(store.startAndSubscribe).toHaveBeenCalledWith(3, expect.any(Function));

    // Tool-Toast wurde gezeigt
    expect(ToastService.toolToast).toHaveBeenCalledWith(TOOL_TYPE.SEARCH);

    // das Suchresultat ging als Tool-Nachricht an das Modell zurück
    const followUpBody = postMock.mock.calls[2][1] as any;
    const toolMessage = followUpBody.messages.find((m: any) => m.role === 'tool');
    expect(toolMessage).toMatchObject({
      tool_call_id: 'call-1',
      content: JSON.stringify('Suchergebnis als JSON')
    });

    // mit Tools wird das web_search-Tool im Request angemeldet
    const firstBody = postMock.mock.calls[0][1] as any;
    expect(firstBody.tools[0].function.name).toBe(TOOL_TYPE.SEARCH);

    // finale Antwort landet im Chat
    expect(store.chatMessages[1].content).toBe('Antwort mit Suche');
  });

  it('meldet Fehler über onError und bricht Toasts ab', async () => {
    postMock.mockRejectedValue({ message: 'Netzwerk weg', status: 500 });
    const onError = vi.fn();
    const chat = createChat({ onError });
    store.textInput = 'Frage';

    chat.send();
    await flushPromises();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(String(onError.mock.calls[0][0])).toContain('Netzwerk weg');
    expect(ToastService.abort).toHaveBeenCalled();
  });
});