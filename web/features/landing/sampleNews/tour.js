// Runs inside the sample news page, before the real extension (extension/content.js, unchanged). It stands in for Chrome:
// lookups are answered from the sample words instead of the API, and the landing page is told what was saved.
// window.tour lets the landing page play the page (../state/useExtensionTour.js).
/* global host -- the extension's own card, declared by its script */
(() => {
  const ANSWER_MS = 450; // long enough to see the extension's loading state
  const CURSOR_MS = 800; // the cursor's journey, see #cursor in page.html
  const BUTTON_TRIES = 30;
  const BUTTON_WAIT_MS = 100;
  const FLY_FROM = { right: 60, up: 40 }; // clean-code-ok: px from the card's lower left corner, where Save is
  const ID_PREFIX = 'web-';

  const saved = new Set();
  const cursor = document.getElementById('cursor');

  const REPLIES = { lookup: replyToLookup, check: replyToCheck, save: replyToSave, unsave: replyToUnsave };
  window.chrome = {
    runtime: {
      getURL: (file) => window.sampleAssets[file],
      onMessage: { addListener: () => null },
      sendMessage: (message) =>
        wait(ANSWER_MS, REPLIES[message.type]?.(message) ?? { ok: false, error: 'Not in this sample.' }),
    },
  };

  window.tour = {
    nextWord: () => [...document.querySelectorAll('[data-word]')].map(wordOf).find((word) => !saved.has(word)),
    forget: (word) => saved.delete(word),
    hideCursor: () => cursor.style.setProperty('opacity', 0),
    select: selectWord,
    press: pressButton,
    closeCard,
  };

  // Tapping an underlined word selects it, so it also works where selecting text is awkward.
  document.addEventListener('click', (event) => {
    const node = event.target.closest('[data-word]');
    if (node) selectText(node);
  });
  document.addEventListener('pointerdown', stopTour, true);

  /**
   * Answers "what does this mean?".
   * @param {{text: string}} message - From the extension.
   * @returns {{ok: boolean, data?: object, error?: string}} The entry, or a note that this is only a sample.
   */
  function replyToLookup({ text }) {
    const entry = window.sampleAnswers[text.toLowerCase()];
    if (entry) return { ok: true, data: entry };
    return {
      ok: false,
      error: 'This sample page only knows its underlined words. The real extension looks up any word.',
    };
  }

  /**
   * Answers "is it saved already?".
   * @param {{text: string}} message - From the extension.
   * @returns {{ok: boolean, data: object}} The answer.
   */
  function replyToCheck({ text }) {
    const word = text.toLowerCase();
    return { ok: true, data: saved.has(word) ? { already: true, id: ID_PREFIX + word } : { already: false } };
  }

  /**
   * Saves a word and tells the landing page, which lets it fly to the list.
   * @param {{text: string}} message - From the extension.
   * @returns {{ok: boolean, data: object}} The answer.
   */
  function replyToSave({ text }) {
    const word = text.toLowerCase();
    const card = host.getBoundingClientRect();
    saved.add(word);
    tellLandingPage({ type: 'save', word, x: card.left + FLY_FROM.right, y: card.bottom - FLY_FROM.up });
    return { ok: true, data: { id: ID_PREFIX + word, saved: true } };
  }

  /**
   * Takes a saved word back.
   * @param {{id: string}} message - From the extension.
   * @returns {{ok: boolean}} The answer.
   */
  function replyToUnsave({ id }) {
    saved.delete(id.slice(ID_PREFIX.length));
    tellLandingPage({ type: 'unsave', id });
    return { ok: true };
  }

  /**
   * Moves the cursor to a word and selects it.
   * @param {string} word - One of the underlined words.
   * @returns {Promise<void>} Resolves when it is selected.
   */
  async function selectWord(word) {
    const node = document.querySelector(`[data-word="${word}"]`);
    await moveCursorTo(node);
    selectText(node);
  }

  /**
   * Waits for a button of the extension, moves the cursor there and presses it.
   * @param {string} label - Its text.
   * @returns {Promise<void>} Resolves after the press, or when the button never came.
   */
  async function pressButton(label) {
    for (let tries = 0; tries < BUTTON_TRIES; tries += 1) {
      const buttons = typeof host === 'undefined' ? [] : (host?.shadowRoot?.querySelectorAll('button') ?? []);
      const button = [...buttons].find((node) => node.textContent.trim() === label);
      if (button) {
        await moveCursorTo(button);
        button.click();
        return;
      }
      await wait(BUTTON_WAIT_MS);
    }
  }

  /**
   * Closes the card as a reader does: with a press elsewhere on the page.
   * @returns {void}
   */
  function closeCard() {
    window.getSelection().removeAllRanges();
    ['mousedown', 'mouseup'].forEach((type) => {
      document.body.dispatchEvent(new MouseEvent(type, { bubbles: true, composed: true }));
    });
  }

  /**
   * Selects a word the way the extension listens for.
   * @param {HTMLElement} node - The word.
   * @returns {void}
   */
  function selectText(node) {
    window.getSelection().selectAllChildren(node);
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  }

  /**
   * Moves the drawn cursor to the middle of an element.
   * @param {HTMLElement} node - The target.
   * @returns {Promise<void>} Resolves when it is there.
   */
  function moveCursorTo(node) {
    const box = node.getBoundingClientRect();
    cursor.style.opacity = 1;
    cursor.style.left = `${box.left + box.width / 2}px`;
    cursor.style.top = `${box.top + box.height / 2}px`;
    return wait(CURSOR_MS);
  }

  /**
   * Hands the page over to a visitor who touches it.
   * @param {PointerEvent} event - The press; the tour's own presses are not trusted events.
   * @returns {void}
   */
  function stopTour(event) {
    if (!event.isTrusted) return;
    cursor.style.opacity = 0;
    tellLandingPage({ type: 'touched' });
  }

  /**
   * The word an element stands for.
   * @param {HTMLElement} node - An underlined word.
   * @returns {string} The word.
   */
  function wordOf(node) {
    return node.dataset.word;
  }

  /**
   * Sends a message to the page around this one.
   * @param {object} message - What happened.
   * @returns {void}
   */
  function tellLandingPage(message) {
    window.parent.postMessage(message, window.location.origin);
  }

  /**
   * Waits.
   * @param {number} duration - In ms.
   * @param {any} [value] - What to resolve with.
   * @returns {Promise<any>} Resolves with the value.
   */
  function wait(duration, value) {
    return new Promise((resolve) => setTimeout(() => resolve(value), duration));
  }
})();
