import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import PowerSimulator from '@/components/PowerSimulator.vue';
import { LANG, store } from '@/store';

describe('PowerSimulator', () => {
  beforeEach(() => {
    store.lang = LANG.DE;
  });

  it('ist ohne Debug-Modus und ohne Leistung nicht sichtbar', () => {
    const wrapper = mount(PowerSimulator, { props: { debug: false, watt: 0 } });
    expect(wrapper.find('.power').exists()).toBe(false);
  });

  it('zeigt die aktuelle Leistung in Watt', () => {
    const wrapper = mount(PowerSimulator, { props: { debug: false, watt: 100 } });

    expect(wrapper.find('.power').exists()).toBe(true);
    expect(wrapper.find('.watts').text()).toBe('100 Watt');
    expect(wrapper.find('input').exists()).toBe(false);
  });

  it('färbt den Hintergrund von grün über gelb nach rot', () => {
    // bei watt = 0 und ohne debug ist das Element unsichtbar → grüner Fall via debug
    const green = mount(PowerSimulator, { props: { debug: true, watt: 0 } });
    expect(green.find('.power').attributes('style')).toContain('rgba(182, 242, 195, 0.5)');

    const yellow = mount(PowerSimulator, { props: { debug: false, watt: 250 } });
    expect(yellow.find('.power').attributes('style')).toContain('rgba(255, 255, 102, 0.5)');

    const mixed = mount(PowerSimulator, { props: { debug: false, watt: 400 } });
    expect(mixed.find('.power').attributes('style')).toContain('rgba(185, 102, 41, 0.5)');

    const red = mount(PowerSimulator, { props: { debug: false, watt: 500 } });
    expect(red.find('.power').attributes('style')).toContain('rgba(139, 0, 0, 0.5)');
  });

  it('begrenzt die Farbberechnung auf 500 Watt', () => {
    const wrapper = mount(PowerSimulator, { props: { debug: false, watt: 9999 } });
    expect(wrapper.find('.power').attributes('style')).toContain('rgba(139, 0, 0, 0.5)');
  });

  it('ermöglicht im Debug-Modus das Simulieren von Leistung', async () => {
    const setDebugWatt = vi.spyOn(store.power, 'setDebugWatt');
    const wrapper = mount(PowerSimulator, { props: { debug: true, watt: 0 } });

    expect(wrapper.find('input[type="range"]').exists()).toBe(true);
    await wrapper.find('input').setValue('250');

    expect(setDebugWatt).toHaveBeenCalledWith('250');
  });
});