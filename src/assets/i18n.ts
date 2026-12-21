import { store } from "@/store";

export function i18n(key: TRANSLATE_KEY): string {
    return Object.hasOwn(TRANSLATION, key)
        ? TRANSLATION[key][store.lang]
        : TRANSLATION.NOTFOUND[store.lang] + key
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
      'GO',
      'LANGUAGE',
      'NEW_CARD',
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
      'SET',
      'SETTINGS',
      'SHOW_CARD',
      'STEADY',
      'TOOL_USE_OFF',
      'TOOL_USE_ON',
      'UNKNOWN_ERROR',
      'VERSION_LABEL'
    ];

export type TRANSLATE_KEY = typeof TRANSLATE_KEYS[number];

const TRANSLATION: {[key: string]: {de: string, fr: string}} = {
    NOTFOUND: {
        de: '[nicht übersetzt]: ',
        fr: '[non traduit] : '
    },
    RESET_USER: {
        de: 'Soll enerKI für eine·n neue·n Benutzer·in zurückgesetzt werden?',
        fr: 'Faut-il réinitialiser enerKI pour un·e utilisateur·rice ?'
    },
    ENTER_TOKEN: {
        de: 'Bitte gib das Token ein für: ',
        fr: 'Veuillez saisir le token correspondant à : '
    },
    NEW_CARD: {
        de: 'Neue Karte ziehen',
        fr: 'Tirer une nouvelle carte'
    },
    SHOW_CARD: {
        de: 'Karte nochmal anzeigen',
        fr: 'Afficher la carte à nouveau'
    },
    RESET: {
        de: 'zurücksetzen',
        fr: 'réinitialiser'
    },
    LANGUAGE: {
        de: 'Sprache', 
        fr: 'Langue'
    },
    ERROR: {
        de: 'Leider ist etwas schief gegangen:',
        fr: 'Une erreur s’est produite :'
    },
    UNKNOWN_ERROR: {
        de: 'Unbekannter Fehler',
        fr: 'Erreur inconnue'
    },
    OK: {
        de: 'OK',
        fr: 'OK'
    },
    SET: {
        de: 'setzen',
        fr: 'définir'
    },
    SAVE: {
        de: 'Speichern',
        fr: 'Enregistrer'
    },
    SEND: {
        de: 'Senden',
        fr: 'Envoyer'
    },
    QUIZCARD_TITLE: {
        de: 'Quiz-Karte #',
        fr: 'Carte Quiz #'
    },
    QUIZCARD_DESCRIPTION: {
        de: 'Versuche, diese Frage zu beantworten:',
        fr: 'Essaie de répondre à cette question :'
    },
    QUIZCARD_INSTRUCTION: {
        de: 'Drücke [Enter] um einen Prompt auszuwählen oder einen eigenen Prompt einzugeben.',
        fr: 'Appuie sur [Enter] pour choisir un prompt ou en saisir un personnalisé.'
    },
    POWERSIM_LABEL: {
        de: 'Wie stark trittst du in die Pedale?',
        fr: 'À quelle intensité pédales-tu ?'
    },
    POWERSIM_WATT: {
        de: 'Watt',
        fr: 'Watt'
    },
    CONNECT_TITLE: {
        de: 'Sensor verbinden',
        fr: 'Connecter le capteur'
    },
    CONNECT_NOTCONNECTED: {
        de: 'Es ist noch kein Sensor verbunden.',
        fr: 'Aucun capteur n’est encore connecté.'
    },
    CONNECT_INSTRUCTIONS: {
        de: 'Anleitung zum Einrichten',
        fr: 'Instructions de configuration'
    },
    CONNECT_POWERMETER: {
        de: 'Powermeter verbinden',
        fr: 'Connecter le powermètre'
    },
    CONNECT_POWERMETER_TOOLTIP: {
        de: 'Powermeter verbinden: Benötigt einen ANT+ USB-Adapter und kompatible Powermeter-Pedale',
        fr: 'Connecter le powermètre : nécessite un adaptateur USB ANT+ et des pédales powermètre compatibles'
    },
    CONNECT_DEBUG: {
        de: 'Ohne Sensor verwenden',
        fr: 'Utiliser sans capteur'
    },
    CONNECT_DEBUG_TOOLTIP: {
        de: 'Ohne Sensor verwenden: Im Debug-Modus wird ein Powermeter simuliert, um enerKI auch ohne Ergometer-Infrastruktur testen zu können.',
        fr: 'Utiliser sans capteur : en mode débogage, un powermètre est simulé pour tester enerKI sans infrastructure d’ergomètre.'
    },
    AUTH_CONFIRM: {
        de: '⚠️ Das Token wird unverschlüsselt gespeichert. Andere Websiten, die du mit diesem Browser besuchst, können das Token potenziell auslesen.' + 
            '\n\nMöchtest du es trotzdem speichern?',
        fr: '⚠️ Le token sera stocké sans chiffrement. D’autres sites visités avec ce navigateur pourraient potentiellement le lire.' +
            '\n\nVeux-tu quand même l’enregistrer ?'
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
    SETTINGS: {
        de: 'Einstellungen (beta)',
        fr: 'Paramètres (beta)'
    },
    VERSION_LABEL: {
        de: 'enerKI Version:',
        fr: 'enerKI version :'
    },
    SELECT_AI: {
        de: 'KI-Modell wählen',
        fr: 'choisir l\'IA'
    },
    CLOSE: {
        de: 'schliessen',
        fr: 'fermer'
    },
    READY: {
        de: 'Auf die Plätze…',
        fr: 'À vos marques …'
    },
    STEADY: {
        de: 'fertig…',
        fr: 'Prêts ?'
    }, 
    GO: {
        de: 'LOS!',
        fr: 'PARTEZ !'
    },
    TOOL_USE_ON: {
        de: 'Suchtools aktivieren', 
        fr: 'Activer les outils de recherche'
    },
    TOOL_USE_OFF: {
        de: 'Suchtools deaktivieren', 
        fr: 'Desactiver les outils de recherche'
    }
};