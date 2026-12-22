import { afterEach, describe, expect, it, vi } from 'vitest';
import { AntService, HeartRateService, PowerService } from '@/antService';
import { beforeEach } from 'node:test';

/**
 * Konkrete Subklasse, um die protected Methoden der abstrakten
 * Basisklasse im Test ansprechen zu können.
 */
class TestAntService extends AntService {
  sensor: any = undefined;
  unit = 'test';

  emit(newValue: number, newTotal: number) {
    this.updateValue(newValue, newTotal);
  }
}

function enableUsb() {
  (navigator as any).usb = {};
}

function disableUsb() {
  delete (navigator as any).usb;
}

afterEach(() => {
  disableUsb();
  vi.useRealTimers();
});

beforeEach(() => {
    // Ausgabe unterdrücken, damit der Test-Output lesbar bleibt
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
})

describe('AntService (Basisklasse)', () => {


  it('erkennt, wenn kein WebUSB-Stick verfügbar ist', () => {
    const service = new TestAntService();
    expect(service.stickAvailable()).toBe(false);
    expect(service.sensor).toBeUndefined();
  });

  it('initialisiert den Stick, wenn WebUSB verfügbar ist', () => {
    enableUsb();
    const service = new TestAntService();
    expect(service.stickAvailable()).toBe(true);
  });

  it('subscribe liefert aufsteigende Subscription-IDs', () => {
    const service = new TestAntService();
    expect(service.subscribe(() => {})).toBe(0);
    expect(service.subscribe(() => {})).toBe(1);
  });

  it('getValues liefert die aktuellen Messwerte inklusive Prozent', () => {
    const service = new TestAntService();
    service.setTarget(100);
    service.emit(10, 50);

    expect(service.getValues()).toEqual({ target: 100, total: 50, value: 10, percent: 50 });
  });

  it('informiert Subscriber über Updates mit auf eine Dezimale gerundetem Prozentwert', () => {
    const service = new TestAntService();
    const callback = vi.fn();
    service.setTarget(3);
    service.subscribe(callback);

    service.emit(1, 1);

    expect(callback).toHaveBeenCalledWith({ target: 3, total: 1, value: 1, percent: 33.3 });
  });

  it('informiert niemanden, solange kein Ziel gesetzt ist', () => {
    const service = new TestAntService();
    const callback = vi.fn();
    service.subscribe(callback);

    service.emit(1, 1); // target = 0 → Division durch 0 vermeiden

    expect(callback).not.toHaveBeenCalled();
  });

  it('unsubscribe entfernt einen Subscriber', () => {
    const service = new TestAntService();
    const first = vi.fn();
    const second = vi.fn();
    service.subscribe(first);
    service.subscribe(second);
    service.setTarget(10);

    service.unsubscribe(0);
    service.emit(1, 5);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('reset setzt die Messung zurück und setzt optional ein neues Ziel', () => {
    const service = new TestAntService();
    service.setTarget(10);
    service.emit(5, 5);

    service.reset(5);

    expect(service.getValues()).toEqual({ target: 5, total: 0, value: 0, percent: 0 });
  });

  it('startAndSubscribe klemmt percent bei 100 % und meldet sich ab (autoUnsubscribe = true)', () => {
    const service = new TestAntService();
    const callback = vi.fn();

    const id = service.startAndSubscribe(100, callback, true);
    expect(id).toBe(0);

    service.emit(10, 50);
    expect(callback).toHaveBeenLastCalledWith({ target: 100, total: 50, value: 10, percent: 50 });

    service.emit(10, 150); // > 100 % → automatisch abgemeldet, Wert geklemmt
    expect(callback).toHaveBeenLastCalledWith({ target: 100, total: 150, value: 10, percent: 100 });

    service.emit(10, 200); // nicht mehr abonniert
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('liefert ohne autoUnsubscribe rohe Prozentwerte und bleibt abonniert (tatsächliches Verhalten)', () => {
    const service = new TestAntService();
    const callback = vi.fn();

    service.startAndSubscribe(100, callback);
    service.emit(10, 150);

    expect(callback).toHaveBeenCalledWith({ target: 100, total: 150, value: 10, percent: 150 });
  });

  it('startAndSubscribe warnt, wenn eine nicht abgeschlossene Messung abgebrochen wird', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const service = new TestAntService();

    service.startAndSubscribe(100, () => {});
    service.emit(10, 50); // Messung noch nicht abgeschlossen
    service.startAndSubscribe(100, () => {}); // Reset

    expect(warn).toHaveBeenCalledWith('Reset existing measurement that was not completed yet!');
    warn.mockRestore();
  });

  it('setTarget ändert das Ziel', () => {
    const service = new TestAntService();
    service.setTarget(42);
    expect(service.getValues().target).toBe(42);
  });
});

describe('PowerService', () => {
  it('setDebugWatt wird ohne Debug-Modus ignoriert und warnt', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const service = new PowerService();

    service.setDebugWatt(100);

    expect(warn).toHaveBeenCalledWith('Tried to set watt, but not in debug mode. This is ignored.');
    warn.mockRestore();
  });

  it('setSettings schaltet den Debug-Modus um', () => {
    const service = new PowerService();
    service.setSettings({ debug: true });
    // kein Warnen mehr, da jetzt im Debug-Modus:
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    service.setDebugWatt(50);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

    it('PowerService resetten', () => {
    const service = new PowerService();
    service.reset()
    expect(service.lastBeat).toBe(0);
    expect(service.accumulatedPower).toBe(0);
    expect(service.debugWatt).toBe(0);
  });

  it('erzeugt im Debug-Modus alle 1250 ms Daten aus dem simulierten Watt-Wert', () => {
    vi.useFakeTimers({ now: 1_000_000 });
    const service = new PowerService({ debug: true });
    service.setTarget(1);
    const callback = vi.fn();
    service.subscribe(callback);

    service.setDebugWatt(200);
    service.connect();

    vi.advanceTimersByTime(1250);

    expect(callback).toHaveBeenCalledTimes(1);
    const arg = callback.mock.calls[0][0];
    expect(arg.value).toBe(200);
    expect(arg.target).toBe(1);
    expect(arg.total).toBeGreaterThan(0); // 1250 ms * 200 W ≈ 0.069 Wh
  });

  it('verarbeitet powerData-Ereignisse eines echten Sensors', () => {
    enableUsb();
    vi.useFakeTimers({ now: 1_000_000 });
    const service = new PowerService();
    service.setTarget(10);
    const callback = vi.fn();
    service.subscribe(callback);
    service.connect();

    const onCalls = (service.sensor as any).on.mock.calls as [string, (d: any) => void][];
    const handler = onCalls.find(([event]) => event === 'powerData')![1];

    // erste Meldung setzt nur den Zeitstempel
    handler({ AccumulatedPower: 1000, Power: 150, Cadence: 80, DeviceId: 1, offset: 0 });
    expect(callback).not.toHaveBeenCalled();

    // zweite Meldung: 150 Watt Leistung
    handler({ AccumulatedPower: 1100, Power: 150, Cadence: 80, DeviceId: 1, offset: 0 });
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback.mock.calls[0][0].value).toBe(150);

    // Pedale stehen: gleiche AccumulatedPower → Leistung 0 statt des alten Werts
    handler({ AccumulatedPower: 1100, Power: 150, Cadence: 0, DeviceId: 1, offset: 0 });
    expect(callback).toHaveBeenCalledTimes(2);
    expect(callback.mock.calls[1][0].value).toBe(0);
  });
});

describe('HeartRateService', () => {
  it('verarbeitet heartRateData-Ereignisse', () => {
    enableUsb();
    const service = new HeartRateService();
    service.setTarget(10);
    const callback = vi.fn();
    service.subscribe(callback);

    const onCalls = (service.sensor as any).on.mock.calls as [string, (d: any) => void][];
    const handler = onCalls.find(([event]) => event === 'heartRateData')![1];
    handler({ ComputedHeartRate: 120, BeatCount: 5, BeatTime: 1, DeviceId: 1 });

    expect(service.getValues()).toMatchObject({ value: 120, total: 5 });
    expect(callback).toHaveBeenCalled();
  });
});