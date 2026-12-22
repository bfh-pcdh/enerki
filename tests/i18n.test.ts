import { beforeEach, describe, expect, it } from 'vitest';
import { i18n, TRANSLATE_KEYS } from '@/assets/i18n';
import { LANG, store } from '@/store';

describe('i18n', () => {
  beforeEach(() => {
    store.lang = LANG.DE;
  });

  it('übersetzt bekannte Keys nach Deutsch', () => {
    expect(i18n('SEND')).toBe('Senden');
    expect(i18n('LANGUAGE')).toBe('Sprache');
    expect(i18n('OK')).toBe('OK');
  });

  it('übersetzt bekannte Keys nach Französisch', () => {
    store.lang = LANG.FR;
    expect(i18n('SEND')).toBe('Envoyer');
    expect(i18n('LANGUAGE')).toBe('Langue');
    expect(i18n('OK')).toBe('OK');
  });

  it('liefert für unbekannte Keys einen Fallback-Text', () => {
    expect((i18n as (k: string) => string)('GIBTS_NICHT')).toBe('[nicht übersetzt]: GIBTS_NICHT');
    store.lang = LANG.FR;
    expect((i18n as (k: string) => string)('GIBTS_NICHT')).toBe('[non traduit] : GIBTS_NICHT');
  });

  it('liefert für alle bekannten Keys in beiden Sprachen einen nicht-leeren Text', () => {
    for (const key of TRANSLATE_KEYS) {
      for (const lang of Object.values(LANG) as LANG[]) {
        store.lang = lang;
        expect(i18n(key).trim(), `${store.lang}-Übersetzung für ${key}`).toBeTruthy();
      }
    }
    store.lang = LANG.DE;
  });
});