import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import ToastService, { getKiloCalsFromWatthour } from '@/toastService';
import { LANG, store } from '@/store';
import { TOOL_TYPE } from '@/models';

// Fake-Timers laufen über alle Tests hinweg monoton weiter,
// damit das "Mindestabstand zwischen Toasts"-Zeitfenster deterministisch ist
beforeAll(() => {
  vi.useFakeTimers({ now: 0 });
});

afterAll(() => {
  vi.useRealTimers();
});

/** Lässt das Zeitfenster seit dem letzten Toast ablaufen. */
const expire = () => vi.advanceTimersByTime(60_000);

describe('getKiloCalsFromWatthour', () => {
  it('rechnet Wattstunden unter Einrechnung der körperlichen Effizienz in kcal um', () => {
    expect(getKiloCalsFromWatthour(0)).toBe('0.0');
    expect(getKiloCalsFromWatthour(1)).toBe('3.4'); // 1 * 0.8598452279 / 0.25
    expect(getKiloCalsFromWatthour(10)).toBe('34.4');
    expect(getKiloCalsFromWatthour(100)).toBe('343.9');
  });
});

describe('ToastService', () => {
  let addToast: ReturnType<typeof vi.spyOn>;

  const texts = () => addToast.mock.calls.map((call) => call[0] as string);

  beforeEach(() => {
    ToastService.done = false;
    ToastService.highPowerTimeout = false;
    ToastService.lowPowerTimeout = false;
    ToastService.notLoadedTimeout = false;
    store.lang = LANG.DE;
    store.isDebug = false;
    addToast = vi.spyOn(store, 'addToast').mockImplementation(() => {});
  });

  afterEach(() => {
    addToast.mockRestore();
  });

  it('startToast zeigt den Countdown und resolved nach 6 Sekunden', async () => {
    expire();
    const promise = ToastService.startToast();
    vi.advanceTimersByTime(6000);
    await promise;

    const shown = texts();
    expect(shown.some((t) => t.startsWith('Gute Frage!') || t.startsWith('Tritt in die Pedale'))).toBe(true);
    expect(shown).toEqual(expect.arrayContaining(['Auf die Plätze…', 'fertig…', 'LOS!']));
  });

  it('startToast zeigt im Debug-Modus den Demo-Hinweis', async () => {
    store.isDebug = true;
    expire();
    const promise = ToastService.startToast();
    vi.advanceTimersByTime(6000);
    await promise;

    expect(texts().some((t) => t.includes('DEMO-MODUS'))).toBe(true);
  });

  it('stillPedalingToast bestätigt das Erreichen des Ziels', () => {
    ToastService.stillPedalingToast();

    expect(addToast).toHaveBeenCalledTimes(1);
    expect(texts()[0]).toContain('aufhören');
  });

  describe('progressToast', () => {
    it('zeigt bei 100 % die Fertig-Meldung und verstummt danach', () => {
      expire();
      ToastService.progressToast(100, true, 100);

      expect(addToast).toHaveBeenCalledTimes(1);
      expect(['Fertig! Du kannst aufhören zu treten!', 'Gratuliere, du hast es geschafft!']).toContain(texts()[0]);
      expect(ToastService.done).toBe(true);

      expire();
      ToastService.progressToast(10, true, 100);
      expect(addToast).toHaveBeenCalledTimes(1); // done → stumm
    });

    it('meldet eindrückliche Leistung über 400 Watt', () => {
      expire();
      ToastService.progressToast(10, true, 450);

      expect(addToast).toHaveBeenCalledTimes(1);
      expect(texts()[0]).toContain('450');
      expect(ToastService.highPowerTimeout).toBe(true);
    });

    it('sperrt die Hohe-Leistung-Meldung für 20 Sekunden', () => {
      expire();
      ToastService.progressToast(10, true, 450);
      expect(ToastService.highPowerTimeout).toBe(true);

      vi.advanceTimersByTime(20000);
      expect(ToastService.highPowerTimeout).toBe(false);
    });

    it('fordert zum Treten auf, wenn kaum Leistung ankommt (< 10 Watt)', () => {
      expire();
      ToastService.progressToast(10, true, 5);

      expect(addToast).toHaveBeenCalledTimes(1);
      expect(ToastService.lowPowerTimeout).toBe(true);
    });

    it('sperrt die Motivations-Meldung für 10 Sekunden', () => {
      expire();
      ToastService.progressToast(10, true, 5);
      expect(ToastService.lowPowerTimeout).toBe(true);

      vi.advanceTimersByTime(10000);
      expect(ToastService.lowPowerTimeout).toBe(false);
    });

    it('erinnert ans Weitertreten, solange die KI noch lädt', () => {
      expire();
      const watts = 120;
      ToastService.progressToast(40, false, watts);

      expect(addToast).toHaveBeenCalledTimes(1);
      expect(
        ['Bleib dran, du machst das gut!', 'Weiter so!', 'Du leistest gerade ' + watts + ' Watt!']
      ).toContain(texts()[0]);
      expect(ToastService.notLoadedTimeout).toBe(true);
    });

    it('zeigt "zu schnell", wenn das Ziel vor der KI-Antwort erreicht ist', () => {
      expire();
      ToastService.progressToast(100, false, 120);

      expect(addToast).toHaveBeenCalledTimes(1);
      expect(texts()[0]).not.toContain('%percent%');
    });

    it('stuft Fortschritts-Toasts nach Prozent ein', () => {
      expire();
      ToastService.progressToast(15, true, 100);
      expect(texts()[0]).toContain('15'); // lowPercents

      expire();
      ToastService.progressToast(60, true, 100);
      expect(texts()[1]).toContain('60'); // highPercents

      expire();
      ToastService.progressToast(85, true, 100);
      // lastPercents: entweder "noch 15%" oder "fast fertig"
      expect(['15', 'fast fertig'].some((fragment) => texts()[2].includes(fragment))).toBe(true);

      expire();
      ToastService.progressToast(50, true, 100);
      expect(addToast).toHaveBeenCalledTimes(4); // halfPercents (ohne Zahl)
    });

    it('verzichtet bei kurzen Abständen auf Toast-Spam (Mindestabstand)', () => {
      ToastService.progressToast(10, true, 100);
      const callsAfterFirst = addToast.mock.calls.length;

      ToastService.progressToast(20, true, 100);
      expect(addToast.mock.calls.length).toBe(callsAfterFirst); // Fenster noch nicht abgelaufen
    });
  });

  it('toolToast zeigt Hinweise für Website-Abruf und Internetsuche', () => {
    ToastService.toolToast(TOOL_TYPE.SITE);
    expect(texts()[0]).toBe('enerKI ruft eine Website ab...');

    ToastService.toolToast(TOOL_TYPE.SEARCH);
    expect(texts()[1]).toBe('enerKI führt eine Internetsuche durch...');
  });

  it('toolToast spricht Französisch, wenn die Sprache auf FR steht', () => {
    store.lang = LANG.FR;
    ToastService.toolToast(TOOL_TYPE.SEARCH);
    expect(texts()[0]).toBe('enerKI effectue une recherche sur Internet...');
  });

  it('energyToast nennt den kcal-Verbrauch', () => {
    ToastService.energyToast(2);

    expect(addToast).toHaveBeenCalledTimes(1);
    expect(texts()[0]).toContain('6.9'); // 2 Wh ≈ 6.9 kcal
  });

  it('abort stoppt alle Fortschritts-Toasts', () => {
    ToastService.abort();

    expire();
    ToastService.progressToast(100, true, 100);
    ToastService.progressToast(50, true, 100);
    expect(addToast).not.toHaveBeenCalled();
  });
});