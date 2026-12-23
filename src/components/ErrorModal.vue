<script setup lang="ts">
import { persistError, Store, store } from '@/store';
import { i18n } from '@/assets/i18n';
import { EnerkiError, ERR, ErrorAction, getErrorActions } from '@/errorActions';

const props = defineProps<{
  error: EnerkiError;
}>();
const emit = defineEmits(['onClose']);

console.error(props.error);
persistError(props.error);

const suggestedActions: ErrorAction[] = [];
const ERROR_ACTIONS = getErrorActions(i18n);

switch (props.error.name) {
  case ERR.LLM_API_401:
  case ERR.SEARCH_API_401:
  case ERR.NETWORK_ERROR:
    suggestedActions.push(ERROR_ACTIONS.SETTINGS);
    break;
}

suggestedActions.push(ERROR_ACTIONS.RESET);

function getErrorText(): string {
  if (!props.error.message) return i18n('UNKNOWN_ERROR');
  if (!props.error.name) return props.error.message;
  switch (props.error.name) {
    case ERR.SEARCH_API_401:
      return i18n('ERR_SEARCH_UNAUTHORIZED');
  }
  return i18n('UNKNOWN_ERROR');
}
</script>

<template>
  <div class="background" />
  <div class="modal fade" id="error-modal">
    <div class="modal-dialog" role="alert">
      <div class="modal-content">
        <div class="modal-header">
          <h1 class="modal-title">{{ i18n('ERROR') }}</h1>
          <span class="close-button button" @click="emit('onClose')">×</span>
        </div>
        <div class="modal-body">
          <p class="error-text">
            {{ getErrorText() }}
          </p>
          <p class="error-details">
            Message: {{ props.error.message }}<br />
            Type: {{ props.error.name }}
          </p>
        </div>
        <h3>{{ i18n('POSSIBLE_ACTIONS') }}</h3>
        <ul class="button-list">
          <li
            v-for="button of suggestedActions"
            @click="
              () => {
                button.action(store as Store);
                emit('onClose');
              }
            "
            class="button"
          >
            {{ button.title }}
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.background {
  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);
  background-color: rgba(255, 255, 255, 0.5);
  position: fixed;
  top: 0;
  left: 0;
  height: 100vh;
  width: 100%;
  z-index: 99 !important;
}
.modal {
  box-shadow: 0px 0px 15px lightgray;
  display: contents;
  border-color: #4b647d;
}
.modal-header {
  background-color: #f96363;
}
.modal-header h1 {
  font-size: 1.5rem;
}
h3 {
  border-top: 1px solid lightgray;
  padding: 1em 0 0em 1em;
  font-size: 1rem;
}
.modal-dialog {
  z-index: 100 !important;
  top: 20vh;
}
.error-details {
  font-size: small;
  font-family: 'Courier New', Courier, monospace;
  margin-bottom: 0;
}
.button-list {
  list-style-type: none;
  display: flex;
  padding: 0.5em;
  flex-direction: row;
}
.button-list li {
  font-size: 0.8em;
  padding: 0.2em 0.5em;
  border: 1px solid grey;
  border-radius: 0.5rem;
  margin-left: 0.5em;
}
.close-button {
  text-decoration: none;
  width: 1em;
  margin-left: auto;
}
.button:hover {
  opacity: 0.5;
}
.button {
  cursor: pointer;
}
</style>
