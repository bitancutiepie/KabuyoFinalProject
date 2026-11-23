const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('modal component file exists and defines KabuyoModal', () => {
  const modalPath = path.resolve(__dirname, '../../frontend/js/components/modal.js');
  assert.ok(fs.existsSync(modalPath), 'frontend/js/components/modal.js must exist');

  // Load modal script in a clean simulated DOM environment
  const scriptContent = fs.readFileSync(modalPath, 'utf8');

  const mockWindow = {};
  const mockDocument = {
    createElement: (tag) => {
      const el = {
        tagName: tag.toUpperCase(),
        classList: { add: () => {}, remove: () => {} },
        setAttribute: () => {},
        getAttribute: () => null,
        appendChild: () => {},
        addEventListener: (event, handler) => {
          el.listeners[event] = handler;
        },
        listeners: {},
        showModal: () => {
          el.open = true;
        },
        close: () => {
          el.open = false;
          if (el.listeners['close']) el.listeners['close']();
        },
        querySelector: () => null,
        querySelectorAll: () => [],
      };
      return el;
    },
    getElementById: () => null,
    body: {
      appendChild: () => {},
    },
  };

  const runScript = new Function('window', 'document', scriptContent);
  runScript(mockWindow, mockDocument);

  assert.ok(mockWindow.KabuyoModal, 'KabuyoModal must be exposed on window');
  assert.equal(
    typeof mockWindow.KabuyoModal.confirm,
    'function',
    'KabuyoModal.confirm must be a function'
  );
});
