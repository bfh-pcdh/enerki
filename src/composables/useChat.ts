import { computed, ref, type ShallowRef } from 'vue';
import { API_BODY, ExamplePrompt, type Message, TOOL_TYPE, USER_ROLE } from '@/models';
import axios from 'axios';
import { store } from '@/store';
import { type AntSubscription } from '@/antService';
import ToastService, { getKiloCalsFromWatthour } from '@/toastService';
import { EnerkiError, ERR } from '@/errorActions';

export interface UseChatOptions {
  /** Template ref of the chat list element, used to scroll to the newest message */
  chatListRef: Readonly<ShallowRef<HTMLElement | null>>;
  /** Template ref of the chat input, focused when a prompt example is selected */
  chatInputRef: Readonly<ShallowRef<HTMLElement | null>>;
  /** Called when the model answered */
  onAnswer: (message: Message) => void;
  /** Called when a request to the inference service failed */
  onError: (error: EnerkiError) => void;
}

/**
 * Bundles the chat logic of the Chat component: sending messages (including
 * tool use), estimating the energy usage of a request and the associated UI
 * state (loading progress, usage info, input debouncing).
 * @param options   the template refs of the chat list and the chat input,
 *                  plus callbacks for answers and errors
 * @returns         the reactive state and the chat actions
 */
export function useChat({ chatListRef, chatInputRef, onAnswer, onError }: UseChatOptions) {
  let usage = -1;
  let inputTimeout = -1;

  const loadingPercent = ref(0);
  const userInput = ref(false);
  const usageInfo = ref('');

  const loadingStyle = computed(() => {
    return (
      'filter: blur(' +
      (10 - Math.round(loadingPercent.value / 10)) +
      'px);opacity:' +
      (0.009 * loadingPercent.value + 0.1).toFixed(2) +
      ';'
    );
  });

  /**
   * Estimates the energy usage for an answer, based on the number of input and output tokens.
   * We measured the energy usage for inference on a M3Ultra Mac Studio
   * Legacy: Samsi et al. estimated the energy usage with 3 - 4 Joule per token, which equals to ~0.001 Wh
   * @see Paper           Samsi et al. (2023): From Words to Watts: Benchmarking the Energy Costs of Large Language Model Inference. https://doi.org/10.48550/arXiv.2310.03003
   * @see Blogpost        gpt-oss uses around 8.3 Wh per 100 output token, which seems way too high https://huggingface.co/blog/sasha/gpt-oss-energy
   * @see YouTube         https://www.youtube.com/watch?v=zjG9TkfWd0o&t=143s
   * @param inputTokens   number of input tokens given to the llm
   * @param outputTokens  number of output tokens given to the llm
   * @returns             an estimation of energy (in Wh), based on the number of in- and output tokens
   */
  function estimateEnergyUsage(inputTokens: number, outputTokens: number) {
    const joule =
      inputTokens * Number(store.connection.JOULE_PER_INPUT_TOKEN) +
      outputTokens * Number(store.connection.JOULE_PER_OUTPUT_TOKEN);
    return joule / 3600; // 1 J is a Ws, so 1 Wh has 3600 J
  }

  /**
   * Estimates the energy usage before knowing the answer
   * @returns         an estimation of energy (in Wh)
   */
  function preEstimateUsage() {
    if (usage > 1) return usage;
    // with tool use activated, we assume more energy consumption
    return store.getUseTools() ? 3 : 1;
  }

  /**
   * Checks if a message is currently the last
   * @param index   the index of the message
   * @returns       TRUE if the message is the last in the array
   *                FALSE if there are more messages after it in the array
   */
  function isLastMessage(index: number): boolean {
    return store.getVisibleMessages().length - index === 1;
  }

  function getUsageInfoString(
    usage: { input_tokens: number; output_tokens: number },
    duration: number
  ): string {
    const BR = '\n';
    const wh = estimateEnergyUsage(usage.input_tokens, usage.output_tokens);
    return (
      '- Input tokens: ' +
      usage.input_tokens +
      BR +
      '- Output tokens: ' +
      usage.output_tokens +
      BR +
      '- ' +
      duration +
      ' s' +
      BR +
      '- ' +
      wh.toFixed(2) +
      ' Wh' +
      BR +
      '- ~' +
      getKiloCalsFromWatthour(wh) +
      ' kcal'
    );
  }

  /**
   * Runs a web search with a given query
   * @param query the search string to query
   */
  function runSearch(query: string): Promise<string> {
    return axios
      .post(
        store.connection.SEARCH_URL,
        {
          query: query,
          search_depth: 'basic',
          include_favicon: false,
          include_usage: true
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${store.connection.SEARCH_KEY} + asdfsdfsdd`
          },
          timeout: 0
        }
      )
      .then((res) => JSON.stringify(res.data))
      .catch(e => {
        if (!e.response) {
          throw new EnerkiError('Network Error in runSearch(): ' + e.message, ERR.NETWORK_ERROR);
        }
        switch (e.response.status) {
          case 401: throw new EnerkiError(e.message, ERR.SEARCH_API_401);
          case 404: throw new EnerkiError(e.message, ERR.SEARCH_API_404);
        }
        return 'Error searching for "' + query + '". Error: ' + e.message;
      });
  }

  /**
   * Fetches the website from an url
   * @param url the url to fetch
   */
  function fetchUrl(url: string): Promise<string> {
    return axios
      .get(url)
      .then((res) => res.data.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ''));
  }

  /**
   * Sends a request to the inference service, and then performs the action needed
   * for tool use
   */
  async function sendWithTools(): Promise<any> {
    const SEARCH_TOOL = {
      type: 'function',
      function: {
        name: TOOL_TYPE.SEARCH,
        description: 'Searches the web for current informations',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'The search query.' }
          },
          required: ['query']
        }
      }
    };

    const WEBSITE_TOOL = {
      type: 'function',
      function: {
        name: TOOL_TYPE.SITE,
        description: 'Loads a website from a given URL',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'The url to load.' }
          },
          required: ['query']
        }
      }
    };

    const body: API_BODY = {
      model: store.connection.MODEL,
      messages: [...store.chatMessages],
      tools: store.getUseTools()
        ? [
            SEARCH_TOOL
            // WEBSITE_TOOL temporary disabled because it is too buggy right now
          ]
        : [],
      tool_choice: 'auto',
      reasoning: {
        effort: store.connection.REASONING
      },
      'background-tasks': {
        follow_up_generation: false
      }
    };

    // chatGPT does not like these params
    if (!store.connection.REASONING) {
      delete body.reasoning;
      delete body['background-tasks'];
    }

    const config = {
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + store.connection.TOKEN,
        'Cache-Control': 'no-cache, no-store'
      }
    };

    const url = store.connection.BASE_URL + store.connection.ENDPOINT;

    let messages = [...store.chatMessages];

    // loop for maximum tool calls
    for (let i = 0; i < store.connection.MAX_TOOL_CALLS; i++) {
      const result = await axios.post(url, { ...body, messages }, config);
      const msg = result.data.choices[0].message;
      messages.push(msg);

      if (!msg.tool_calls?.length) {
        return result;
      }

      for (const call of msg.tool_calls) {
        const args = JSON.parse(call.function.arguments);
        switch (call.function.name) {
          case TOOL_TYPE.SEARCH:
            ToastService.toolToast(TOOL_TYPE.SEARCH);
            messages.push({
              role: USER_ROLE.TOOL,
              tool_call_id: call.id,
              content: await runSearch(args.query)
            });
            break;
          case TOOL_TYPE.SITE:
            ToastService.toolToast(TOOL_TYPE.SITE);
            messages.push({
              role: USER_ROLE.TOOL,
              tool_call_id: call.id,
              content: await fetchUrl(args.query)
            });
            break;
        }
      }
    }

    const e = new Error('Reached maximum of ' + store.connection.MAX_TOOL_CALLS + ' tool calls.');
    e.name = ERR.MAX_TOOL_CALLS;
    throw e;
  }

  /**
   * Sends a message to the model, with all previous messages as context
   */
  function send() {
    if (store.textInput == '') return;

    const message: Message = {
      role: USER_ROLE.USER,
      content: store.textInput,
      loading: false
    };
    loadingPercent.value = 0;
    usageInfo.value = '';

    store.chatMessages.push(message);

    store.textInput = '';

    const answerMessage = {
      role: USER_ROLE.AI,
      content: '...',
      loading: true,
      percent: 0
    };

    store.chatMessages.push(answerMessage);
    usage = -1;

    chatListRef.value?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'end' });

    const time = Date.now();

    Promise.all([
      ToastService.startToast().then(() => {
        store.startAndSubscribe(
          usage === -1 ? preEstimateUsage() : usage,
          (ant: AntSubscription) => {
            answerMessage.percent = Math.min(ant.percent, 100);
            loadingPercent.value = Math.min(ant.percent, 100);

            ToastService.progressToast(
              answerMessage.percent,
              answerMessage.content !== '...',
              ant.value
            );
            if (ant.percent >= 100 && usage > 0) {
              ToastService.energyToast(usage);
              usage = -1;
            }
          }
        );
      }),
      sendWithTools()
        .then((result) => {
          const duration = Math.round((Date.now() - time) / 1000);
          usage = estimateEnergyUsage(
            result.data.usage.input_tokens,
            result.data.usage.output_tokens
          );
          store.setTarget(usage);
          usageInfo.value = getUsageInfoString(result.data.usage, duration);

          console.log(
            'Energie verbraucht: ' +
              usage.toFixed(2) +
              ' Wh in ' +
              duration +
              ' Sekunden. \nDas benötigt eine Durchschnittsleistung von ' +
              Math.round((3600 * usage) / duration) +
              ' Watt.'
          );

          answerMessage.content = (result.data.choices[0].message.content as string).replaceAll(
            'ß',
            'ss'
          );
          answerMessage.loading = false;

          // we need to do this, or vue won't detect the update...
          store.chatMessages.pop();
          store.chatMessages.push(answerMessage);

          chatListRef.value?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'end' });
          onAnswer(answerMessage);
        })
        .catch((e) => {
          ToastService.abort();
          onError(e);
        })
    ]);
  }

  /**
   * Sets a 1 second timeout in which we don't listen to hotkey inputs
   */
  function inputting() {
    userInput.value = true;
    if (inputTimeout > 0) {
      window.clearTimeout(inputTimeout);
    }
    inputTimeout = window.setTimeout(() => {
      userInput.value = false;
    }, 1000);
  }

  function setPrompt(prompt: ExamplePrompt) {
    if (!store.chatMessages[store.chatMessages.length - 1]?.loading) {
      store.textInput = prompt[store.lang];
      usage = prompt.estimateFactor;
      store.setTarget(usage);
      chatInputRef.value?.focus();
    }
  }

  return {
    loadingPercent,
    usageInfo,
    userInput,
    loadingStyle,
    send,
    inputting,
    setPrompt,
    isLastMessage
  };
}