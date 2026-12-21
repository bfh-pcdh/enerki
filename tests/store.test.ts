import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { USER_ROLE } from '@/models';
import type { Connection } from '@/store';
import { ENV } from '../env';

type StoreModule = typeof import('@/store');

let store: StoreModule['store'];
let persist: StoreModule['persist'];
let getPersisted: StoreModule['getPersisted'];
let hasPersisted: StoreModule['hasPersisted'];
let persistError: StoreModule['persistError'];
let STORE_KEY: StoreModule['STORE_KEY'];
let LANG: StoreModule['LANG'];

beforeAll(async () => {
  const mod: StoreModule = await import('@/store');
  store = mod.store;
  persist = mod.persist;
  getPersisted = mod.getPersisted;
  hasPersisted = mod.hasPersisted;
  persistError = mod.persistError;
  STORE_KEY = mod.STORE_KEY;
  LANG = mod.LANG;
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('store (Chat-Zustand)', () => {
  it('initialisiert den Chat nur mit System-Nachrichten', () => {
    expect(store.chatMessages.length).toBeGreaterThan(0);
    store.chatMessages.forEach((message) => expect(message.role).toBe(USER_ROLE.SYSTEM));
  });

  it('getVisibleMessages filtert System-Nachrichten aus', () => {
    store.chatMessages = [{ role: USER_ROLE.SYSTEM, content: 'sys' }];
    store.chatMessages.push({ role: USER_ROLE.USER, content: 'Hallo' });
    store.chatMessages.push({ role: USER_ROLE.AI, content: 'Hi' });

    const visible = store.getVisibleMessages();
    expect(visible).toHaveLength(2);
    visible.forEach((message) => expect(message.role).not.toBe(USER_ROLE.SYSTEM));
  });

  it('isPedalling erkennt laufende bzw. unvollständige Antworten', () => {
    store.chatMessages = [];
    expect(store.isPedalling()).toBe(false);

    store.chatMessages.push({ role: USER_ROLE.AI, content: '...', loading: true, percent: 0 });
    expect(store.isPedalling()).toBe(true);

    store.chatMessages = [{ role: USER_ROLE.AI, content: '...', loading: false, percent: 50 }];
    expect(store.isPedalling()).toBe(true);

    store.chatMessages = [{ role: USER_ROLE.AI, content: 'fertig', loading: false, percent: 100 }];
    expect(store.isPedalling()).toBe(false);
  });

  it('liefert Example-Prompts erst nach dem Ziehen einer Karte', () => {
    store.cardDrawn = false;
    expect(store.getExamplePrompts()).toEqual([]);

    store.drawQuizCard();
    expect(store.cardDrawn).toBe(true);
    expect(store.getExamplePrompts()).toEqual(store.activeCard.prompts);
    expect(store.getExamplePrompts().length).toBeGreaterThan(0);
  });

  it('drawQuizCard() ohne Parameter behält die Karte, mit true wird neu gezogen', () => {
    store.drawQuizCard();
    const card = store.activeCard;

    store.drawQuizCard();
    expect(store.activeCard).toBe(card);

    store.drawQuizCard(true);
    expect(store.activeCard).not.toBe(card);
  });

  it('setExamplePromptsVisible steuert die Sichtbarkeit', () => {
    store.setExamplePromptsVisible(false);
    expect(store.examplePromptsVisible).toBe(false);
    store.setExamplePromptsVisible(true);
    expect(store.examplePromptsVisible).toBe(true);
  });

  it('toggleUseTools schaltet die Tool-Nutzung um', () => {
    const initial = store.getUseTools();
    store.toggleUseTools();
    expect(store.getUseTools()).toBe(!initial);
    store.toggleUseTools();
    expect(store.getUseTools()).toBe(initial);
  });

  it('resetUser setzt Chat, Toasts, Karte und Session zurück', () => {
    store.chatMessages = [{ role: USER_ROLE.SYSTEM, content: 'sys' }];
    store.chatMessages.push({ role: USER_ROLE.USER, content: 'Frage' });
    store.addToast('Toastrückstand', 0);
    store.cardDrawn = true;
    store.textInput = 'Halb getippt';

    store.resetUser();

    store.chatMessages.forEach((message) => expect(message.role).toBe(USER_ROLE.SYSTEM));
    expect(store.chatMessages.length).toBeGreaterThan(0);
    expect(store.toasts).toEqual([]);
    expect(store.cardDrawn).toBe(false);
    expect(store.textInput).toBe('');
    expect(sessionStorage.getItem('enerki-temp-textInput')).toBeNull();
  });

  it('persistiert textInput-Änderungen in der Session', async () => {
    store.textInput = 'wird gespeichert';
    await nextTick();
    expect(sessionStorage.getItem('enerki-temp-textInput')).toBe(
      JSON.stringify('wird gespeichert')
    );
  });
});

describe('store (Toasts)', () => {
  it('fügt Toasts hinzu und entfernt sie wieder', () => {
    store.addToast('Test-Toast', 0);
    expect(store.toasts).toContain('Test-Toast');

    expect(store.removeToast('Test-Toast')).toBe(true);
    expect(store.toasts).not.toContain('Test-Toast');
    expect(store.removeToast('Test-Toast')).toBe(false);
  });

  it('entfernt Toasts automatisch nach dem Timeout', () => {
    vi.useFakeTimers();
    store.addToast('Auto-Weg', 1000);
    expect(store.toasts).toContain('Auto-Weg');

    vi.advanceTimersByTime(1000);
    expect(store.toasts).not.toContain('Auto-Weg');
    vi.useRealTimers();
  });

  it('entfernt Toasts ohne Timeout nicht automatisch', () => {
    vi.useFakeTimers();
    store.addToast('Bleibt', 0);
    vi.advanceTimersByTime(60000);
    expect(store.toasts).toContain('Bleibt');
    vi.useRealTimers();
  });
});

describe('store (Persistenz-Helfer)', () => {
  it('persistiert Strings und Objekte im localStorage', () => {
    expect(hasPersisted('enerki-test-key')).toBe(false);

    persist('enerki-test-key', 'ein string');
    expect(hasPersisted('enerki-test-key')).toBe(true);
    expect(getPersisted<string>('enerki-test-key')).toBe('ein string');

    persist('enerki-test-obj', { a: 1 });
    expect(getPersisted<{ a: number }>('enerki-test-obj')).toEqual({ a: 1 });

    expect(getPersisted('enerki-test-fehlt')).toBeUndefined();
  });
});

describe('store (setConnection / Tokens)', () => {
  it('persistiert vorhandene Tokens der Verbindung', () => {
    const connection = {
      ...ENV[0],
      NAME: 'Conn-Test',
      BASE_URL: 'https://conn.example',
      TOKEN: 'tok-abc',
      SEARCH_KEY: ''
    } as Connection;

    store.setConnection(connection);

    expect(store.connection.TOKEN).toBe('tok-abc');
    expect(localStorage.getItem('enerki-token-conn.example')).toBe('tok-abc');
  });

  it('lädt persistierte Tokens nach, wenn keines gesetzt ist', () => {
    localStorage.setItem('enerki-token-conn2.example', 'gespeichert');

    const connection = {
      ...ENV[0],
      NAME: 'Conn2',
      BASE_URL: 'https://conn2.example',
      TOKEN: '',
      SEARCH_KEY: ''
    } as Connection;

    store.setConnection(connection);

    expect(store.connection.TOKEN).toBe('gespeichert');
  });
});

describe('store (Sensor-Subscriptions)', () => {
  it('startet Subscriptions am verbundenen Sensor und räumt sie ab', () => {
    const startSpy = vi.spyOn(store.power, 'startAndSubscribe').mockReturnValue(7);
    const unsubSpy = vi.spyOn(store.power, 'unsubscribe');
    const callback = () => {};
    store.connectedType = 'power';

    expect(store.startAndSubscribe(42, callback)).toBe(7);
    expect(startSpy).toHaveBeenCalledWith(42, callback, true);

    store.resetSubscriptions();
    expect(unsubSpy).toHaveBeenCalledWith(7);

    store.connectedType = undefined;
  });

  it('setTarget delegiert an den verbundenen Sensor', () => {
    const spy = vi.spyOn(store.power, 'setTarget');
    store.connectedType = 'power';

    store.setTarget(99);
    expect(spy).toHaveBeenCalledWith(99);

    store.connectedType = undefined;
  });

  it('gibt ohne Verbindung -1 zurück und warnt', () => {
    store.connectedType = undefined;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(store.startAndSubscribe(10, () => {})).toBe(-1);
    expect(warn).toHaveBeenCalledWith('No sensor connected yet!');

    warn.mockRestore();
  });
});

describe('persistError', () => {
  const ERROR_KEY = 'enerki-error-log';

  beforeEach(() => {
    localStorage.removeItem(ERROR_KEY);
  });

  it('speichert einen Fehler mit Zeitstempel im localStorage', () => {
    persistError('boom');

    const log = JSON.parse(localStorage.getItem(ERROR_KEY)!);
    expect(log).toHaveLength(1);
    expect(log[0].error).toBe('boom');
    expect(typeof log[0].date).toBe('string');
    expect(new Date(log[0].date).getTime()).not.toBeNaN();
  });

  it('maskiert Secrets in der Fehlermeldung', () => {
    const connection = {
      ...ENV[0],
      NAME: 'Mask-Test',
      BASE_URL: 'https://mask.example',
      TOKEN: 'supersecrettoken1',
      SEARCH_KEY: 'searchsecret9'
    } as Connection;
    store.setConnection(connection);

    persistError('Fehler mit Token supersecrettoken1 und searchsecret9');

    const raw = localStorage.getItem(ERROR_KEY)!;
    expect(raw).not.toContain('supersecrettoken1');
    expect(raw).not.toContain('searchsecret9');
    // die letzten 3 Zeichen bleiben zum Debuggen sichtbar
    expect(raw).toContain('***en1');
    expect(raw).toContain('***et9');
  });

  it('maskiert Secrets auch im Store-Snapshot des Logs', () => {
    const connection = {
      ...ENV[0],
      NAME: 'Mask-Test 2',
      BASE_URL: 'https://mask2.example',
      TOKEN: 'topsecretvalue',
      SEARCH_KEY: ''
    } as Connection;
    store.setConnection(connection);

    persistError('neutraler Fehler');

    const log = JSON.parse(localStorage.getItem(ERROR_KEY)!);
    const snapshot = JSON.stringify(log[0].store);
    expect(snapshot).not.toContain('topsecretvalue');
    expect(snapshot).toContain('***lue');
  });

  it('kann auch strukturierte (JSON-)Fehler speichern', () => {
    persistError(JSON.stringify({ message: 'strukturiert', code: 500 }));

    const log = JSON.parse(localStorage.getItem(ERROR_KEY)!);
    expect(log[0].error).toEqual({ message: 'strukturiert', code: 500 });
  });

  it('begrenzt das Fehler-Log auf 100 Einträge', () => {
    for (let i = 0; i < 105; i++) {
      persistError('fehler-' + i);
    }

    const log = JSON.parse(localStorage.getItem(ERROR_KEY)!);
    expect(log).toHaveLength(100);
    expect(log[0].error).toBe('fehler-5');
    expect(log[log.length - 1].error).toBe('fehler-104');
  });
});

describe('reloadFromStorage (beim Laden)', () => {
  // bewusst als letzter Test der Datei: vi.resetModules() erzeugt eine
  // neue Modul-Instanz, die die bisherigen Tests nicht beeinträchtigen darf
  it('stellt persistierte Props aus der Session wieder her', async () => {
    vi.resetModules();
    sessionStorage.setItem('enerki-temp-textInput', JSON.stringify('wiederhergestellt'));
    sessionStorage.setItem('enerki-temp-cardDrawn', 'true');

    const mod: StoreModule = await import('@/store');

    expect(mod.store.textInput).toBe('wiederhergestellt');
    expect(mod.store.cardDrawn).toBe(true);
  });
});