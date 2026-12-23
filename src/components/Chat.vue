<script setup lang="ts">
import { useTemplateRef } from 'vue';
import markdownit from 'markdown-it';
import { Message, USER_ROLE } from '@/models';
import { store } from '../store';
import PromptExamples from './PromptExamples.vue';
import { i18n } from '@/assets/i18n';
import { useChat } from '@/composables/useChat';
import { EnerkiError } from '@/errorActions';

// define props
const props = defineProps<{
  percent: number;
}>();

// define events
const emit = defineEmits<{
  onAnswer: [answer: Message];
  onError: [error: EnerkiError];
}>();

const chat = useTemplateRef<HTMLElement>('chat-list');
const chatInput = useTemplateRef<HTMLElement>('chatInput');

const md = markdownit({
  html: false,
  linkify: true,
  typographer: true
});

const { usageInfo, userInput, loadingStyle, send, inputting, setPrompt, isLastMessage } = useChat({
  chatListRef: chat,
  chatInputRef: chatInput,
  onAnswer: (message) => emit('onAnswer', message),
  onError: (error) => emit('onError', error)
});
</script>

<template>
  <ul ref="chat-list" class="chat-list">
    <li
      v-for="(message, i) of store.getVisibleMessages()"
      :class="'message-bubble chat-' + message.role"
      :style="
        message.percent != undefined && message.percent < 100 && isLastMessage(i)
          ? loadingStyle
          : ''
      "
      :title="
        i == store.getVisibleMessages().length - 1 && message.role == USER_ROLE.AI ? usageInfo : ''
      "
    >
      <div v-if="message.loading" class="spinner-border" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <div v-else v-html="md.render(message.content)" />
    </li>
    <li style="height: 10em; color: white; box-shadow: 0 0 0 white"></li>
  </ul>

  <PromptExamples
    @on-select-prompt="setPrompt"
    :user-inputting="userInput"
    v-if="
      !store.isPedalling() && store.getExamplePrompts().length > 0 && store.examplePromptsVisible
    "
  />

  <form action="#" ref="input-form" id="input-form">
    <input
      autofocus
      type="text"
      v-model="store.textInput"
      :placeholder="
        i18n(store.getExamplePrompts().length > 0 ? 'CHAT_PLACEHOLDER_PROMPTS' : 'CHAT_PLACEHOLDER')
      "
      @input="inputting"
      ref="chatInput"
    />
    <button
      @click="send"
      type="submit"
      :disabled="store.isPedalling()"
      :class="{ disabled: store.isPedalling() }"
    >
      <div v-if="store.isPedalling()" class="spinner-border" role="status">
        <span class="visually-hidden">...</span>
      </div>
      <span v-else>⬆︎</span>
    </button>
  </form>
</template>

<style scoped>
ul.chat-list {
  overflow: scroll;
  height: 100vh;
  margin-bottom: 0;
  padding: 1em;
  padding-top: 10em;
}
li:first-child {
  margin-top: 3em;
}
.message-bubble {
  box-shadow: 2px 2px 5px lightgray;
  list-style: none;
  padding: 0.25em 1em;
  border-radius: 1em;
  width: 75%;
  margin-top: 1em;
  transition:
    opacity 1.2s ease,
    filter 1.2s ease;
}
.chat-user {
  background-color: #64788b;
  color: #eff1f3;
  margin-left: 25%;
  border-bottom-right-radius: 0.5em;
}
.chat-assistant {
  background-color: #e0e4e8;
  color: #4b647d;
  margin-right: 25%;
  border-bottom-left-radius: 0.5em;
}
.chat-developer,
.chat-system {
  display: none;
}

.spinner-border {
  display: block;
  height: 1em;
  width: 1em;
  margin-left: auto;
  margin-right: auto;
}

input {
  border: 0;
  flex: 1;
  margin: 0.2em 1em;
}

input:focus {
  outline-width: 0;
  outline: none;
}

#input-form {
  box-shadow: 0px 0px 10px lightgray;
  display: flex;
  height: 2.4em;
  border-bottom-left-radius: 1.2em;
  border-top-left-radius: 1.2em;
  border-bottom-right-radius: 1.2em;
  border-top-right-radius: 1.2em;
}

button {
  border-bottom-left-radius: 1em;
  border-top-left-radius: 1em;
  border-bottom-right-radius: 1em;
  border-top-right-radius: 1em;
  background-color: #f5be41;
  color: white;
  margin: 0.2em;
  border: 0px;
  height: 2em;
  width: 2em;
}

button:hover {
  background-color: #f9b310;
  color: #697d91;
}

button.disabled {
  color: #697d91;
  opacity: 0.75;
  background-color: lightgray;
}

button .spinner-border {
  margin: 0 !important;
  width: 1.3em;
  height: 1.3em;
}

.usage {
  width: 100%;
  margin-top: 1em;
  display: block;
  text-align: center;
  color: darkgray;
}

.spinner-border {
  margin-top: 2em;
  margin-bottom: 2em;
}
.scroll-target {
  height: 4em;
  color: white;
}
</style>
