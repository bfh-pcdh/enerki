import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import ConnectModal from '@/components/ConnectModal.vue';
import { LANG, store } from '@/store';

describe('ConnectModal', () => {
  beforeEach(() => {
    store.lang = LANG.DE;
    delete (navigator as any).usb; // kein WebUSB → kein Stick verfügbar
  });

  afterEach(() => {
    store.sensorConnected = false;
    store.connectedType = undefined;
    store.isDebug = false;
    store.power.setSettings({ debug: false });
  });

  it('bietet Powermeter- und Debug-Verbindung an', () => {
    const wrapper = mount(ConnectModal);
    const buttons = wrapper.findAll('.connect-button');

    expect(buttons).toHaveLength(2);
    expect(buttons[0].text()).toBe('Powermeter verbinden');
    expect(buttons[1].text()).toBe('Ohne Sensor verwenden');
  });

  it('deaktiviert den Powermeter-Button ohne WebUSB-Unterstützung', () => {
    const wrapper = mount(ConnectModal);
    const buttons = wrapper.findAll('.connect-button');

    expect(buttons[0].attributes('disabled')).toBeDefined();
    expect(buttons[1].attributes('disabled')).toBeUndefined();
  });

  it('verbindet den Debug-Modus per Klick', async () => {
    const wrapper = mount(ConnectModal);

    await wrapper.findAll('.connect-button')[1].trigger('click');

    expect(store.sensorConnected).toBe(true);
    expect(store.connectedType).toBe('power');
    expect(store.isDebug).toBe(true);
  });

  it('verbindet den Powermeter, wenn ein Stick verfügbar ist', async () => {
    // der Stick wird beim Konstruieren des Stores erstellt – hier genügt es,
    // die Verfügbarkeit zu simulieren
    vi.spyOn(store.power, 'stickAvailable').mockReturnValue(true);
    const wrapper = mount(ConnectModal);
    const buttons = wrapper.findAll('.connect-button');

    expect(buttons[0].attributes('disabled')).toBeUndefined();

    await buttons[0].trigger('click');

    expect(store.sensorConnected).toBe(true);
    expect(store.connectedType).toBe('power');
    expect(store.isDebug).toBe(false);
  });
});