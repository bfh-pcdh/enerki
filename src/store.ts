import { reactive, watch } from 'vue';
import { AntCallback, HeartRateService, PowerService } from './antService';
import { ExamplePrompt, Message, QuizCard, USER_ROLE } from './models';
import QuizService from './quizService';
import { ENV } from '../env';
import { getSystemPrompts } from './assets/systemprompt';
import { EnerkiError } from './errorActions';

let activeSubscriptions = new Array<number>();

export enum LANG {
  DE = 'de',
  FR = 'fr'
}

export enum STORE_KEY {
  TOKEN = 'enerki-token',
  SEARCH_TOKEN = 'tavily-token',
  TEMP = 'enerki-temp-',
  ERROR = 'enerki-error-log'
}

export type Connection = (typeof ENV)[0];

export interface Store {
  power: PowerService;
  heartRate: HeartRateService;
  activeCard: QuizCard;
  cardDrawn: boolean;
  sensorConnected: boolean;
  toasts: string[];
  textInput: string;
  examplePromptsVisible: boolean;
  connectedType: 'heartRate' | 'power' | undefined;
  isDebug: boolean;
  chatMessages: Message[];
  lang: LANG;
  connection: Connection;
  useTools: boolean;
  error?: EnerkiError;
  showSettings: boolean;
  getExamplePrompts: () => ExamplePrompt[];
  drawQuizCard: (n?: boolean) => void;
  isPedalling: () => boolean;
  connect: (t: 'heartRate' | 'power' | 'debug') => void;
  resetUser: () => void;
  startAndSubscribe: (t: number, cb: AntCallback, aU?: boolean) => number;
  resetSubscriptions: () => void;
  setTarget: (t: number) => void;
  setExamplePromptsVisible: (v: boolean) => void;
  toggleUseTools: () => void;
  getUseTools: () => boolean;
  getVisibleMessages: () => Message[];
  setConnection: (c: Connection) => void;
  addToast: (t: string, to?: number) => void;
  removeToast: (t: string) => boolean;
}

const USE_TOOLS = false;

/**
 * Fetches tokens for a connection if available on the browser store
 * @param c the connection without tokens
 * @returns the same connection with matching tokens
 */
function getConnectionTokens(c: Connection): Connection {
  if (c.TOKEN) {
    persist(STORE_KEY.TOKEN + getIdentifier(c), c.TOKEN);
  } else {
    c.TOKEN = getPersisted<string>(STORE_KEY.TOKEN + getIdentifier(c)) || '';
  }
  if (c.SEARCH_KEY) {
    persist(STORE_KEY.SEARCH_TOKEN + getIdentifier(c), c.SEARCH_KEY);
  } else {
    c.SEARCH_KEY = getPersisted<string>(STORE_KEY.SEARCH_TOKEN + getIdentifier(c)) || '';
  }
  return c;
}

const storeObj: Store = {
  power: new PowerService({ debug: false }),
  heartRate: new HeartRateService(),
  sensorConnected: false,
  activeCard: QuizService.drawRandomQuizCard(),
  cardDrawn: false,
  connectedType: undefined,
  toasts: new Array<string>(),
  textInput: '',
  examplePromptsVisible: true,
  isDebug: false,
  useTools: USE_TOOLS,
  showSettings: false,
  chatMessages: [...getSystemPrompts(LANG.DE, USE_TOOLS)],
  lang: LANG.DE,
  connection: getConnectionTokens(ENV[0]),
  setExamplePromptsVisible(v) {
    this.examplePromptsVisible = v;
  },
  getExamplePrompts() {
    if (!this.cardDrawn) return [];
    return this.activeCard.prompts;
  },
  isPedalling() {
    const lastMessage = this.chatMessages[this.chatMessages.length - 1];
    if (lastMessage) {
      return (
        lastMessage.loading || (lastMessage.percent !== undefined && lastMessage.percent < 100)
      );
    }
    return false;
  },
  /**
   * Connect a new sensor.
   * @param type  Either 'heartRate' or 'power'
   */
  connect(type: 'heartRate' | 'power' | 'debug') {
    if (type === 'debug') {
      this.isDebug = true;
      this.power.setSettings({ debug: true });
      this.power.connect();
      this.connectedType = 'power';
    } else {
      this.isDebug = false;
      this[type].connect();
      this.connectedType = type;
    }
    this.sensorConnected = true;
  },
  /**
   * Resets the chat log and everything, when a new user is using the device
   */
  resetUser() {
    this.chatMessages = [...getSystemPrompts(this.lang, this.useTools)];
    this.toasts = [];
    this.activeCard = QuizService.drawRandomQuizCard();
    this.cardDrawn = false;
    this.textInput = '';
    sessionStorage.clear();
    this.resetSubscriptions();
  },
  /**
   * Returns the messages that should be visible to the user (e.g. without system prompt)
   * @returns an Array of visible messages
   */
  getVisibleMessages() {
    return this.chatMessages.filter((m) => m.role != USER_ROLE.SYSTEM);
  },
  /**
   * Draws a new Quizcard
   */
  drawQuizCard(newCard = false) {
    if (newCard || !this.cardDrawn) {
      const card = QuizService.drawRandomQuizCard();
      this.activeCard = card;
    }
    this.cardDrawn = true;
  },
  /**
   * Starts a new measurement and subscribes to it.
   * Subscription stops when 100% is reached, pass autoUnsubscribe = false when you want to avoid this behaviour.
   * Cave: Resets existing subscriptions!
   * @param target            the target value, in the same unit as the total value for the respective sensor
   * @param callback          a function that is triggered every time the sensor delivers a new value
   *                          the callback function is called with these parameters:
   *                            - target:     the currently set target
   *                            - total:      the current accumulated total of effort
   *                            - value:      the current value reported by the sensor
   *                            - percent:    the percentage of the target reached yet
   * @param autoUnsubscribe   Optional. Defines if the subscription should end when more than 100% is reached. defaults to true.
   * @returns                 the index of the subscription (use to unsubscribe)
   */
  startAndSubscribe(target: number, callback: AntCallback, autoUnsubscribe = true): number {
    if (this.connectedType) {
      const subscription = this[this.connectedType].startAndSubscribe(
        target,
        callback,
        autoUnsubscribe
      );
      activeSubscriptions.push(subscription);
      return subscription;
    } else {
      console.warn('No sensor connected yet!');
      return -1;
    }
  },
  /**
   * Resets the measurements subscriptions
   * @returns nothing
   */
  resetSubscriptions() {
    if (this.connectedType) {
      while (activeSubscriptions.length > 0) {
        this[this.connectedType].unsubscribe(activeSubscriptions.pop()!);
      }
    } else {
      console.warn('No sensor connected yet!');
      return -1;
    }
  },
  /**
   * Set a new target value
   * @param target    the target value, in the same unit as the total value for the respective sensor
   */
  setTarget(target: number) {
    console.log('set target to', target);
    if (!this.connectedType) {
      console.warn('No sensor connected yet!');
    } else {
      this[this.connectedType].setTarget(target);
    }
  },
  /**
   * Adds a toast to the toast array
   * @param text      The text to display
   * @param timeout   The timeout (in ms) after which the toast is deleted (default: 1250 ms)
   */
  addToast(text: string, timeout: number = 3000) {
    this.toasts.push(text);
    if (timeout) {
      setTimeout(() => this.removeToast(text), timeout);
    }
  },
  /**
   * Removes a toast by text
   * @param text  the text of the toast to remove
   * @returns     TRUE if the toast was found and removed
   *              FALSE if the toast was not found
   */
  removeToast(text: string): boolean {
    const i = this.toasts.findIndex((t) => t === text);
    if (i > -1) {
      this.toasts.splice(i, 1);
      return true;
    } else {
      return false;
    }
  },
  toggleUseTools(): void {
    this.useTools = !this.useTools;
  },
  getUseTools(): boolean {
    return this.useTools;
  },
  /**
   * Sets a connection and persists the tokens. if no tokens are provided but available in store
   * the tokens are set to the connection
   * @param newConnection
   */
  setConnection(c: Connection): void {
    this.connection = getConnectionTokens(c);
  }
};

function getIdentifier(c: Connection): string {
  try {
    return '-' + new URL(c.BASE_URL).host;
  }
  catch(e) {
    // if BASE_URL is not a real url, we just return the BASE_URL as string
    return '-' + c.BASE_URL;
  }
}

export const store = reactive(storeObj);

type StoreKey = keyof typeof store;

const storePropsToPersist: StoreKey[] = ['activeCard', 'cardDrawn', 'textInput', 'connection'];

reloadFromStorage();

storePropsToPersist.forEach((key) => {
  watch(
    () => store[key],
    (m) => {
      if (m == '') return; // so we don't reset the textInput on send
      // if user hits send and we have to reload
      // the textInput is restored and the user can
      // just hit send again
      sessionStorage.setItem(STORE_KEY.TEMP + key, JSON.stringify(m));
    },
    { deep: true }
  );
});

function reloadFromStorage() {
  storePropsToPersist.forEach((key) => {
    const prop = sessionStorage.getItem(STORE_KEY.TEMP + key);
    if (prop != undefined) {
      try {
        store[key] = JSON.parse(prop) as never; // it makes me cry to do this, but if it makes TS happy...
      } catch (e) {
        store[key] = prop as never;
      }
    }
  });
}

/**
 * Builds the mask for a single secret: keeps its last 3 characters for easier
 * debugging, but never more than half of the secret. Empty secrets stay empty.
 * @param secret  the secret to mask
 * @returns       the mask to use as replacement (e.g. '***key3')
 */
function maskSecret(secret: string): string {
  const SECRET_MASK = '***';

  if (!secret) return '';
  const keep = Math.min(3, Math.floor(secret.length / 2));
  return SECRET_MASK + secret.slice(-keep);
}

/**
 * Replaces all occurrences of the current connection's TOKEN and SEARCH_KEY
 * in the given text. Their values can also show up outside of store.connection,
 * e.g. in an error message dumping the request headers.
 * @param text  the text possibly containing secrets
 * @returns     the text with every occurrence of a secret masked
 */
function maskSecrets(text: string): string {
  const secrets = [storeObj.connection.TOKEN, storeObj.connection.SEARCH_KEY]
    .filter((secret) => secret.length > 0)
    .sort((a, b) => b.length - a.length); // longest first to avoid partial masking
  let masked = text;
  for (const secret of secrets) {
    masked = masked.split(secret).join(maskSecret(secret));
  }
  return masked;
}

/**
 * Recursively masks the secrets in all strings of the given value
 * (works on plain strings, arrays and nested objects)
 * @param value the value possibly containing secrets
 * @returns     a copy of the value with all secrets masked
 */
function maskDeep(value: unknown): unknown {
  if (typeof value === 'string') return maskSecrets(value);
  if (Array.isArray(value)) return value.map(maskDeep);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, maskDeep(v)]));
  }
  return value;
}

/**
 * Logs errors to the local storage for later debugging. Only logs N errors, as defined
 * by MAX_ERRORS_TO_LOG (overwriting oldest errors).
 * Secrets (TOKEN and SEARCH_KEY of the current connection) are masked wherever
 * they occur, e.g. in the error message itself or in the persisted store snapshot.
 * The mask keeps the last 3 characters of a secret (at most half of it),
 * empty secrets are left empty.
 * @param e the error to log
 */
export function persistError(e: EnerkiError) {
  const MAX_ERRORS_TO_LOG = 100;
  const ADDITIONAL_STORE_KEYS: StoreKey[] = [
    'connectedType',
    'lang',
    'useTools',
    'isDebug',
    'connected'
  ] as StoreKey[];

  let errors = [];

  try {
    errors = JSON.parse(window.localStorage.getItem(STORE_KEY.ERROR) || '[]');
    if (!Array.isArray(errors)) errors = [];
  } catch {
    console.warn('Error parsing error log.');
  }

  try {
    errors.push({
      date: new Date().toISOString(),
      error: maskDeep(e),
      store: Object.fromEntries(
        [...storePropsToPersist, ...ADDITIONAL_STORE_KEYS].map((k: StoreKey) => [k, maskDeep(storeObj[k])])
      )
    });

    const persistItem = errors.splice(-MAX_ERRORS_TO_LOG);

    // search & mask the secrets wherever they occur (error message, store snapshot, ...)
    window.localStorage.setItem(
      STORE_KEY.ERROR,
      JSON.stringify(persistItem.map((entry: unknown) => maskDeep(entry)))
    );
  } catch (err) {
    console.warn('Could not persist error', err);
  }
}

export function persist<T>(key: string, value: T) {
  window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
}

export function hasPersisted(key: string): boolean {
  return Object.hasOwn(window.localStorage, key);
}

export function getPersisted<T>(key: string): T | undefined {
  const storageString = window.localStorage.getItem(key);
  if (storageString === null) return undefined;
  try {
    return JSON.parse(storageString);
  } catch (e) {
    return storageString as T;
  }
}
