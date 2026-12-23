import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import PromptExamples from '@/components/PromptExamples.vue';
import { LANG, store } from '@/store';
import type { QuizCard } from '@/models';

const card: QuizCard = {
  id: '42',
  question: { de: 'Testfrage Deutsch', fr: 'Question de test' },
  prompts: [
    { de: 'Erster Beispiel-Prompt', fr: 'Premier exemple', estimateFactor: 1 },
    { de: 'Zweiter Beispiel-Prompt', fr: 'Deuxième exemple', estimateFactor: 2 },
    { de: 'Dritter Beispiel-Prompt', fr: 'Troisième exemple', estimateFactor: 3 }
  ]
};

function mountPromptExamples(userInputting = false) {
  return mount(PromptExamples, { props: { userInputting } });
}

// die Komponente hört direkt auf document (Listener wird beim Mounten registriert)
function pressKey(key: string) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key }));
}

describe('PromptExamples', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    store.lang = LANG.DE;
    store.activeCard = card;
    store.cardDrawn = true;
    store.examplePromptsVisible = true;
  });

  afterEach(() => {
    vi.useRealTimers();
    store.cardDrawn = false;
    store.examplePromptsVisible = true;
  });

  it('rendert die Example-Prompts der aktiven Quiz-Karte nummeriert', () => {
    const wrapper = mountPromptExamples();

    const items = wrapper.findAll('li');
    expect(items).toHaveLength(card.prompts.length);
    expect(items[0].find('.prompt-number').text()).toBe('1');
    expect(items[1].find('.prompt-number').text()).toBe('2');
    expect(items[2].find('.prompt-number').text()).toBe('3');
    expect(items[0].find('p').text()).toBe('Erster Beispiel-Prompt');
  });

  it('zeigt die Prompts in der aktiven Sprache', async () => {
    const wrapper = mountPromptExamples();
    expect(wrapper.find('p').text()).toBe('Erster Beispiel-Prompt');

    store.lang = LANG.FR;
    await nextTick();
    expect(wrapper.find('p').text()).toBe('Premier exemple');

    store.lang = LANG.DE;
    await nextTick();
    expect(wrapper.find('p').text()).toBe('Erster Beispiel-Prompt');
  });

  it('emittiert onSelectPrompt beim Drücken einer Zahlentaste erst nach 50 ms mit dem passenden Prompt', () => {
    const wrapper = mountPromptExamples();

    pressKey('1');

    expect(wrapper.emitted('onSelectPrompt')).toBeUndefined();

    vi.advanceTimersByTime(49);
    expect(wrapper.emitted('onSelectPrompt')).toBeUndefined();

    vi.advanceTimersByTime(1);
    expect(wrapper.emitted('onSelectPrompt')).toHaveLength(1);
    expect(wrapper.emitted('onSelectPrompt')![0]).toEqual([card.prompts[0]]);
  });

  it('emittiert beim Drücken der letzten gültigen Zahl den letzten Prompt', () => {
    const wrapper = mountPromptExamples();

    pressKey(String(card.prompts.length));
    vi.advanceTimersByTime(50);

    expect(wrapper.emitted('onSelectPrompt')).toHaveLength(1);
    expect(wrapper.emitted('onSelectPrompt')![0]).toEqual([card.prompts[card.prompts.length - 1]]);
  });

  it('hat Zahlen ausserhalb des Prompt-Bereichs keine Auswirkung', () => {
    const wrapper = mountPromptExamples();

    pressKey(String(card.prompts.length + 1));
    vi.advanceTimersByTime(50);

    expect(wrapper.emitted('onSelectPrompt')).toBeUndefined();
  });

  it('hat nicht-numerische Tasten keine Auswirkung', () => {
    const wrapper = mountPromptExamples();

    pressKey('a');
    pressKey('ArrowUp');
    pressKey('Enter');
    vi.advanceTimersByTime(50);

    expect(wrapper.emitted('onSelectPrompt')).toBeUndefined();
  });

  it('hat die Leertaste keine Auswirkung', () => {
    const wrapper = mountPromptExamples();

    pressKey(' ');
    vi.advanceTimersByTime(50);

    expect(wrapper.emitted('onSelectPrompt')).toBeUndefined();
  });

  it('hat Tastendrücke keine Auswirkung, solange userInputting true ist', () => {
    const wrapper = mountPromptExamples(true);

    pressKey('1');
    pressKey(String(card.prompts.length));
    vi.advanceTimersByTime(50);

    expect(wrapper.emitted('onSelectPrompt')).toBeUndefined();
  });

  it('emittiert onSelectPrompt beim Klick auf einen Prompt erst nach 50 ms', async () => {
    const wrapper = mountPromptExamples();

    await wrapper.findAll('li')[2].trigger('click');
    expect(wrapper.emitted('onSelectPrompt')).toBeUndefined();

    vi.advanceTimersByTime(50);
    expect(wrapper.emitted('onSelectPrompt')).toHaveLength(1);
    expect(wrapper.emitted('onSelectPrompt')![0]).toEqual([card.prompts[2]]);
  });

  it('emittiert onSelectPrompt per Klick weiterhin, solange userInputting true ist', async () => {
    const wrapper = mountPromptExamples(true);

    await wrapper.findAll('li')[1].trigger('click');
    vi.advanceTimersByTime(50);

    expect(wrapper.emitted('onSelectPrompt')).toHaveLength(1);
    expect(wrapper.emitted('onSelectPrompt')![0]).toEqual([card.prompts[1]]);
  });

  it('setzt beim Klick auf den Close-Button examplePromptsVisible auf false', async () => {
    const setVisible = vi.spyOn(store, 'setExamplePromptsVisible');
    const wrapper = mountPromptExamples();

    await wrapper.find('.close-button').trigger('click');

    expect(setVisible).toHaveBeenCalledWith(false);
    expect(store.examplePromptsVisible).toBe(false);
  });
});