import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import Settings from '@/components/Settings.vue';
import packageJson from '../../package.json';
import { ENV } from '../../env';
import { LANG, store } from '@/store';

describe('Settings', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    store.lang = LANG.DE;
    // Verbindung ohne Tokens starten (die ENV-Einträge sind Modul-Singleton)
    store.connection = { ...ENV[0], TOKEN: '', SEARCH_KEY: '' };
  });

  afterEach(() => {
    // das Speichern persistiert Tokens im localStorage
    localStorage.clear();
    sessionStorage.clear();
  });

  it('zeigt Titel und Version an', () => {
    const wrapper = mount(Settings);

    expect(wrapper.find('h1').text()).toBe('Einstellungen (beta)');
    expect(wrapper.find('.version').text()).toBe('enerKI Version: ' + packageJson.version);
  });

  it('listet alle Verbindungen aus der ENV auf und wählt die aktuelle vor', () => {
    const wrapper = mount(Settings);

    const options = wrapper.findAll('#connections option');
    expect(options.map((option) => option.text().trim())).toEqual(ENV.map((c) => c.NAME));

    const select = wrapper.find<HTMLSelectElement>('#connections');
    expect(select.element.selectedIndex).toBe(0);
    expect(wrapper.find('label[for="llm-token"]').text()).toContain(store.connection.NAME);
  });

  it('setzt Token-Felder und Anzeige beim Wechsel der Verbindung zurück', async () => {
    const wrapper = mount(Settings);

    // Token der aktuellen Verbindung setzen
    await wrapper.find('#llm-token').setValue('tok-alt');
    await wrapper.findAll('.token-input button')[0].trigger('click');
    expect(wrapper.text()).toContain('tok-alt');

    // andere Verbindung auswählen (Objekt-Werte: Option direkt markieren)
    (wrapper.findAll('#connections option')[2].element as HTMLOptionElement).selected = true;
    await wrapper.find('#connections').trigger('change');

    expect((wrapper.find('#llm-token').element as HTMLInputElement).value).toBe(ENV[2].TOKEN);
    expect((wrapper.find('#search-token').element as HTMLInputElement).value).toBe(
      ENV[2].SEARCH_KEY
    );
    expect(wrapper.find('label[for="llm-token"]').text()).toContain(ENV[2].NAME);
    expect(wrapper.text()).toContain('LM Studio (lokal)');
    expect(wrapper.text()).not.toContain('tok-alt');
  });

  it('übernimmt das LLM-Token per SET-Button in die gewählte Verbindung', async () => {
    const wrapper = mount(Settings);

    await wrapper.find('#llm-token').setValue('llm-123');
    await wrapper.findAll('.token-input button')[0].trigger('click');

    const tokenRow = wrapper
      .findAll('.info-row')
      .find((row) => row.find('.info-key').text() === 'TOKEN');
    expect(tokenRow?.find('.info-value').text()).toBe('llm-123');
  });

  it('übernimmt den Tavily-Schlüssel per SET-Button in die gewählte Verbindung', async () => {
    const wrapper = mount(Settings);

    await wrapper.find('#search-token').setValue('tavily-42');
    await wrapper.findAll('.token-input button')[1].trigger('click');

    const keyRow = wrapper
      .findAll('.info-row')
      .find((row) => row.find('.info-key').text() === 'SEARCH_KEY');
    expect(keyRow?.find('.info-value').text()).toBe('tavily-42');
  });

  it('zeigt alle Felder der aktuellen Verbindung an', () => {
    const wrapper = mount(Settings);

    const keys = wrapper.findAll('.info-row .info-key').map((row) => row.text());
    expect(keys).toEqual(Object.keys(store.connection));
  });

  it('speichert die Verbindung und schliesst das Fenster', async () => {
    const setConnection = vi.spyOn(store, 'setConnection');
    const wrapper = mount(Settings);

    await wrapper.find('#llm-token').setValue('llm-456');
    await wrapper.findAll('.token-input button')[0].trigger('click');
    await wrapper.find('.close-button').trigger('click');

    expect(setConnection).toHaveBeenCalledTimes(1);
    expect(setConnection).toHaveBeenCalledWith(
      expect.objectContaining({ NAME: ENV[0].NAME, TOKEN: 'llm-456' })
    );
    // die gespeicherte Verbindung inkl. Token ist aktiv
    expect(store.connection.TOKEN).toBe('llm-456');
    expect(wrapper.emitted('onClose')).toHaveLength(1);
  });
});