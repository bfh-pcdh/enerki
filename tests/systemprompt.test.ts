import { describe, expect, it } from 'vitest';
import { getSystemPrompts } from '@/assets/systemprompt';
import { LANG } from '@/store';
import { USER_ROLE } from '@/models';

describe('getSystemPrompts', () => {
  it('liefert ohne Tool-Use drei System-Nachrichten', () => {
    const prompts = getSystemPrompts(LANG.DE, false);
    expect(prompts).toHaveLength(3);
    prompts.forEach((message) => expect(message.role).toBe(USER_ROLE.SYSTEM));
  });

  it('liefert mit Tool-Use zwei System-Nachrichten inkl. Suchanweisung', () => {
    const prompts = getSystemPrompts(LANG.DE, true);
    expect(prompts).toHaveLength(2);
    prompts.forEach((message) => expect(message.role).toBe(USER_ROLE.SYSTEM));
    expect(prompts[0].content).toContain('Nutze die Suche');
  });

  it('enthält das aktuelle Datum', () => {
    const prompts = getSystemPrompts(LANG.DE, false);
    expect(prompts[1].content).toContain(new Date().toLocaleDateString());
    expect(prompts[1].content).toContain('aktuelle Datum');
  });

  it('liefert je Sprache unterschiedliche Inhalte', () => {
    const de = getSystemPrompts(LANG.DE, false);
    const fr = getSystemPrompts(LANG.FR, false);

    expect(de[0].content).not.toBe(fr[0].content);
    expect(de[0].content).toContain('enerKI');
    expect(fr[1].content).toContain("aujourd'hui");
  });

  it('enthält in keiner Kombination leere Inhalte', () => {
    for (const toolUse of [false, true]) {
      for (const lang of [LANG.DE, LANG.FR]) {
        for (const message of getSystemPrompts(lang, toolUse)) {
          expect(message.content.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('enthält ohne Tool-Use die Studiengangs-Information', () => {
    const prompts = getSystemPrompts(LANG.DE, false);
    expect(prompts[2].content).toContain('Medizininformatik');
  });
});