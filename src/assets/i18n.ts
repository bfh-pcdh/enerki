import { store } from '@/store';

export function i18n(key: TRANSLATE_KEY): string {
  return Object.hasOwn(TRANSLATION, key)
    ? TRANSLATION[key][store.lang]
    : TRANSLATION.NOTFOUND[store.lang] + key;
}

export const TRANSLATE_KEYS = [
  'AUTH_CONFIRM',
  'AUTH_PERSIST',
  'CHAT_PLACEHOLDER',
  'CHAT_PLACEHOLDER_PROMPTS',
  'CLOSE',
  'CONNECT_DEBUG',
  'CONNECT_DEBUG_TOOLTIP',
  'CONNECT_INSTRUCTIONS',
  'CONNECT_NOTCONNECTED',
  'CONNECT_POWERMETER',
  'CONNECT_POWERMETER_TOOLTIP',
  'CONNECT_TITLE',
  'ENTER_TOKEN',
  'ERROR',
  'ERR_SEARCH_UNAUTHORIZED',
  'GO',
  'GO_TO_SETTINGS',
  'LANGUAGE',
  'NEW_CARD',
  'NOTFOUND',
  'OK',
  'POSSIBLE_ACTIONS',
  'POWERSIM_LABEL',
  'POWERSIM_WATT',
  'QUIZCARD_DESCRIPTION',
  'QUIZCARD_INSTRUCTION',
  'QUIZCARD_TITLE',
  'READY',
  'RESET',
  'RESET_USER',
  'SAVE',
  'SELECT_AI',
  'SEND',
  'SET',
  'SETTINGS',
  'SHOW_CARD',
  'STEADY',
  'TOOL_USE_OFF',
  'TOOL_USE_ON',
  'UNKNOWN_ERROR',
  'VERSION_LABEL'
];

export type TRANSLATE_KEY = (typeof TRANSLATE_KEYS)[number];

const TRANSLATION: { [key: string]: { de: string; fr: string } } = {
  AUTH_CONFIRM: {
    de:
      '⚠️ Das Token wird unverschlüsselt gespeichert. Andere Websiten, die du mit diesem Browser besuchst, können das Token potenziell auslesen.\n\n' +
      'Möchtest du es trotzdem speichern?',
    fr:
      '⚠️ Le token sera stocké sans chiffrement. D’autres sites visités avec ce navigateur pourraient potentiellement le lire.\n\n' +
      'Veux-tu quand même l’enregistrer ?'
  },
  AUTH_PERSIST: {
    de: 'Das Token auf diesem Computer speichern',
    fr: 'Enregistrer le token sur cet ordinateur'
  },
  CHAT_PLACEHOLDER: {
    de: 'Gib hier deinen Text ein',
    fr: 'Saisis ton texte ici'
  },
  CHAT_PLACEHOLDER_PROMPTS: {
    de: 'Gib hier deinen Text ein oder wähle einen der Prompts oben aus',
    fr: 'Saisis ton texte ici ou choisis un des prompts ci-dessus'
  },
  CLOSE: {
    de: 'schliessen',
    fr: 'fermer'
  },
  CONNECT_DEBUG: {
    de: 'Ohne Sensor verwenden',
    fr: 'Utiliser sans capteur'
  },
  CONNECT_DEBUG_TOOLTIP: {
    de: 'Ohne Sensor verwenden: Im Debug-Modus wird ein Powermeter simuliert, um enerKI auch ohne Ergometer-Infrastruktur testen zu können.',
    fr: 'Utiliser sans capteur : en mode débogage, un powermètre est simulé pour tester enerKI sans infrastructure d’ergomètre.'
  },
  CONNECT_INSTRUCTIONS: {
    de: 'Anleitung zum Einrichten',
    fr: 'Instructions de configuration'
  },
  CONNECT_NOTCONNECTED: {
    de: 'Es ist noch kein Sensor verbunden.',
    fr: 'Aucun capteur n’est encore connecté.'
  },
  CONNECT_POWERMETER: {
    de: 'Powermeter verbinden',
    fr: 'Connecter le powermètre'
  },
  CONNECT_POWERMETER_TOOLTIP: {
    de: 'Powermeter verbinden: Benötigt einen ANT+ USB-Adapter und kompatible Powermeter-Pedale',
    fr: 'Connecter le powermètre : nécessite un adaptateur USB ANT+ et des pédales powermètre compatibles'
  },
  CONNECT_TITLE: {
    de: 'Sensor verbinden',
    fr: 'Connecter le capteur'
  },
  ENTER_TOKEN: {
    de: 'Bitte gib das Token ein für: ',
    fr: 'Veuillez saisir le token correspondant à : '
  },
  ERROR: {
    de: 'Leider ist etwas schief gegangen:',
    fr: 'Une erreur s’est produite :'
  },
  ERR_SEARCH_UNAUTHORIZED: {
    de: 'Das Token für das Such-Tool ist nicht gesetzt oder ungültig.',
    fr: "Le jeton de l'outil de recherche n'est pas défini ou n'est pas valide."
  },
  GO: {
    de: 'LOS!',
    fr: 'PARTEZ !'
  },
  GO_TO_SETTINGS: {
    de: 'Einstellungen öffnen',
    fr: 'Ouvrir les paramètres'
  },
  LANGUAGE: {
    de: 'Sprache',
    fr: 'Langue'
  },
  NEW_CARD: {
    de: 'Neue Karte ziehen',
    fr: 'Tirer une nouvelle carte'
  },
  NOTFOUND: {
    de: '[nicht übersetzt]: ',
    fr: '[non traduit] : '
  },
  OK: {
    de: 'OK',
    fr: 'OK'
  },
  POSSIBLE_ACTIONS: {
    de: 'Mögliche Aktionen: ',
    fr: 'Actions possibles :'
  },
  POWERSIM_LABEL: {
    de: 'Wie stark trittst du in die Pedale?',
    fr: 'À quelle intensité pédales-tu ?'
  },
  POWERSIM_WATT: {
    de: 'Watt',
    fr: 'Watt'
  },
  QUIZCARD_DESCRIPTION: {
    de: 'Versuche, diese Frage zu beantworten:',
    fr: 'Essaie de répondre à cette question :'
  },
  QUIZCARD_INSTRUCTION: {
    de: 'Drücke [Enter] um einen Prompt auszuwählen oder einen eigenen Prompt einzugeben.',
    fr: 'Appuie sur [Enter] pour choisir un prompt ou en saisir un personnalisé.'
  },
  QUIZCARD_TITLE: {
    de: 'Quiz-Karte #',
    fr: 'Carte Quiz #'
  },
  READY: {
    de: 'Auf die Plätze…',
    fr: 'À vos marques …'
  },
  RESET: {
    de: 'zurücksetzen',
    fr: 'réinitialiser'
  },
  RESET_USER: {
    de: 'Soll enerKI für eine·n neue·n Benutzer·in zurückgesetzt werden?',
    fr: 'Faut-il réinitialiser enerKI pour un·e utilisateur·rice ?'
  },
  SAVE: {
    de: 'Speichern',
    fr: 'Enregistrer'
  },
  SELECT_AI: {
    de: 'KI-Modell wählen',
    fr: "choisir l'IA"
  },
  SEND: {
    de: 'Senden',
    fr: 'Envoyer'
  },
  SET: {
    de: 'setzen',
    fr: 'définir'
  },
  SETTINGS: {
    de: 'Einstellungen (beta)',
    fr: 'Paramètres (beta)'
  },
  SHOW_CARD: {
    de: 'Karte nochmal anzeigen',
    fr: 'Afficher la carte à nouveau'
  },
  STEADY: {
    de: 'fertig…',
    fr: 'Prêts ?'
  },
  TOOL_USE_OFF: {
    de: 'Suchtools deaktivieren',
    fr: 'Desactiver les outils de recherche'
  },
  TOOL_USE_ON: {
    de: 'Suchtools aktivieren',
    fr: 'Activer les outils de recherche'
  },
  UNKNOWN_ERROR: {
    de: 'Unbekannter Fehler',
    fr: 'Erreur inconnue'
  },
  VERSION_LABEL: {
    de: 'enerKI Version:',
    fr: 'enerKI version :'
  }
};
