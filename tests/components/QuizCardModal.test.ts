import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import QuizCardModal from '@/components/QuizCardModal.vue';
import { LANG, store } from '@/store';
import type { QuizCard } from '@/models';

const card: QuizCard = {
  id: '42',
  question: { de: 'Testfrage Deutsch', fr: 'Question de test' },
  prompts: [{ de: 'p', fr: 'p', estimateFactor: 1 }]
};

describe('QuizCardModal', () => {
  it('zeigt Titel und Frage in der aktiven Sprache', async () => {
    store.lang = LANG.DE;
    const wrapper = mount(QuizCardModal, { props: { card } });

    expect(wrapper.find('.modal-title').text()).toBe('Quiz-Karte #42');
    expect(wrapper.find('.question').text()).toBe('Testfrage Deutsch');

    store.lang = LANG.FR;
    await nextTick();
    expect(wrapper.find('.question').text()).toBe('Question de test');
    store.lang = LANG.DE;
    await nextTick();
  });

  it('emittiert onClose beim Klick auf das Schliessen-Symbol', async () => {
    const wrapper = mount(QuizCardModal, { props: { card } });

    await wrapper.find('.close-button').trigger('click');

    expect(wrapper.emitted('onClose')).toHaveLength(1);
  });
});