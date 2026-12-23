<script setup lang="ts">
import { ref } from 'vue';
import ConnectModal from './components/ConnectModal.vue';
import Settings from './components/Settings.vue';
import Chat from './components/Chat.vue';
import { LANG, store } from './store';
import PowerSimulator from './components/PowerSimulator.vue';
import QuizCardModal from './components/QuizCardModal.vue';
import { i18n } from './assets/i18n';
import ErrorModal from './components/ErrorModal.vue';
import { EnerkiError } from './errorActions';

const version = require('../package.json').version;

const error = ref<EnerkiError | undefined>();

const percent = ref<number>(0);

const showCardModal = ref(false);

document.addEventListener('keydown', function (event) {
  if (showCardModal.value && event.key == 'Enter') {
    showCardModal.value = false;
  } else if (event.key == 'Enter' && store.textInput == '') {
    showCard();
  }
});

/**
 * Calculates the header buttons
 * <div
        class="toggle-button"
        @click="store.toggleUseTools()"
        :class="{ active: store.getUseTools() }"
        :title="store.getUseTools() ? i18n('TOOL_USE_OFF') : i18n('TOOL_USE_ON')"
      >
        🔍
      </div>
 */
function getHeaderButtons() {
  const CARD = {
    icon: '🀙',
    title: store.cardDrawn ? i18n('NEW_CARD') : i18n('SHOW_CARD'),
    action: showCard,
    style: store.cardDrawn
      ? 'text-shadow: #fac300 0px 0 3px; line-height: 1.8em;'
      : 'line-height: 1.8em;'
  };
  const RESET = {
    icon: '⟲',
    title: i18n('RESET'),
    action: resetUser,
    style: ''
  };
  const TOOL = {
    icon: '🔍',
    title: store.getUseTools() ? i18n('TOOL_USE_OFF') : i18n('TOOL_USE_ON'),
    action: () => store.toggleUseTools(),
    style: store.getUseTools()
      ? 'line-height: 2.8em; font-size: 1.5em; text-shadow: rgb(250, 195, 0) 0px 0px 3px; margin-right: 0.2em;'
      : 'line-height: 2.8em; font-size: 1.5em; filter: saturate(0); margin-right: 0.2em;'
  };
  const LANGUAGE = {
    icon: store.lang === LANG.DE ? '🇩🇪' : '🇫🇷',
    title: i18n('LANGUAGE'),
    action: toggleLanguage,
    style: 'filter: saturate(0)'
  };
  const SETTINGS = {
    icon: '⚙︎',
    title: i18n('SETTINGS'),
    action: () => (store.showSettings = !store.showSettings),
    style: ''
  };
  return store.connection.SEARCH_URL == ''
    ? [CARD, RESET, LANGUAGE, SETTINGS]
    : [CARD, RESET, TOOL, LANGUAGE, SETTINGS];
}

/**
 * Toggles the language between DE and FR
 */
function toggleLanguage() {
  switch (store.lang) {
    case LANG.DE:
      store.lang = LANG.FR;
      break;
    case LANG.FR:
      store.lang = LANG.DE;
      break;
  }
}

/**
 * Resets the app to start with a new user
 */
function resetUser() {
  if (confirm(i18n('RESET_USER'))) {
    store.resetUser();
  }
}

/**
 * Draws a new quiz card and sets the example prompts.
 */
function showCard() {
  store.drawQuizCard();
  store.setExamplePromptsVisible(true);
  showCardModal.value = true;
}

/**
 * Closes the settings window
 */
function closeSettings() {
  store.showSettings = false;
}

/**
 * Handles an error and displays it to the user
 * @param error   the error message to display to the user
 */
function handleError(e: EnerkiError) {
  error.value = e;
}
</script>

<template>
  <header>
    <img
      :src="require('@/assets/logo.png')"
      alt="Logo Berner Fachhochschule"
      class="logo"
      :title="
        'enerKI Version: ' +
        version +
        '\nModel: ' +
        store.connection.BASE_URL +
        ' > ' +
        store.connection.MODEL
      "
    />
    <h1>enerKI</h1>
    <div class="header-buttons">
      <a
        v-for="b of getHeaderButtons()"
        @click="b.action"
        :title="b.title"
        class="header-button"
        :style="b.style"
        >{{ b.icon }}</a
      >
    </div>
  </header>
  <!-- display error message -->
  <ErrorModal v-if="error" :error="error" @on-close="error = undefined" />
  <Settings v-if="store.showSettings" @on-close="closeSettings" />

  <main v-else>
    <!-- chat window -->
    <chat :percent="percent" @on-error="handleError" />

    <!-- window for power simulation / debug -->
    <PowerSimulator
      v-if="store.sensorConnected && store.isPedalling() && !error"
      :debug="store.isDebug"
      :watt="Math.round(store.power.getValues().value)"
    />
  </main>

  <ConnectModal v-if="!store.sensorConnected" @on-error="handleError" />

  <QuizCardModal
    v-if="store.activeCard && showCardModal"
    :card="store.activeCard"
    @on-close="showCardModal = false"
  />

  <ul class="toast-list">
    <li v-if="store.toasts.length > 0">
      <div class="alert alert-info" role="alert">
        {{ store.toasts.at(-1) }}
      </div>
    </li>
  </ul>
</template>

<style scoped>
.alert {
  box-shadow: 0 0 20px lightgray;
  z-index: 50;
}
header {
  color: #697d91;
  display: flex;
  flex-direction: row;
}

header h1 {
  line-height: 1.6em;
  margin-left: 1em;
}

.header-buttons {
  margin-left: auto;
  justify-content: space-evenly;
  display: flex;
}

.header-button {
  cursor: pointer;
  text-decoration: none;
  color: #c1c9d1;
  font-size: 2em;
  line-height: 2em;
  margin-left: 0.2em;
}

.glow {
  text-shadow: #fac300 0px 0 3px;
}

.header-button:hover {
  color: #697d91;
  filter: saturate(1) !important;
}

.logo {
  height: 2.5em;
  margin: 0.75em;
}

.toast-list {
  list-style-type: none;
  position: fixed;
  bottom: 30%;
  width: 60%;
  margin-left: 20%;
}
</style>
