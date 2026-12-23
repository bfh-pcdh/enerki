import { Store } from "./store";

export enum ERR {
  ANT_CONNECTION_FAILED = 'ant-connection-failed',
  CORS_ERROR = 'cors-error', 
  LLM_API_400 = 'llm-api-bad-request',
  LLM_API_401 = 'llm-api-unauthorized',
  LLM_API_402 = 'llm-api-payment-required',
  LLM_API_403 = 'llm-api-forbidden',
  LLM_API_404 = 'llm-api-not-found',
  LLM_API_405 = 'llm-api-method-not-allowed',
  LLM_API_408 = 'llm-api-request-timeout',
  LLM_API_413 = 'llm-api-payload-too-large',
  LLM_API_422 = 'llm-api-unprocessable-content',
  LLM_API_429 = 'llm-api-too-many-requests',
  LLM_API_500 = 'llm-api-internal-server-error',
  LLM_API_502 = 'llm-api-bad-gateway',
  LLM_API_504 = 'llm-api-gateway-timeout',
  LLM_API_UNKNOWN = 'llm-api-unknown',
  MAX_TOOL_CALLS = 'max-tool-calls',
  NETWORK_ERROR = 'network-error',
  SEARCH_API_401 = 'search-api-unauthorized',
  SEARCH_API_404 = 'search-api-not-found'
};

export class EnerkiError extends Error {
  constructor(m: string, n: ERR) {
    super(m);
    this.name = n;
  }
}

export interface ErrorAction {
  title: string;
  action: (st: any) => any;
}

export function getErrorActions(i18n: (key: string) => string) {
    return {
        SETTINGS: {
            title: i18n("GO_TO_SETTINGS"),
            action: (st: Store) => {
            st.showSettings = true;
            }
        },
        CLOSE: {
            title: i18n("CLOSE"),
            action: () => {}, // close is implicit
        },
        RESET: {
            title: i18n("RESET"),
            action: (st: Store) => {
            st.resetUser();
            }
        }
    }
}