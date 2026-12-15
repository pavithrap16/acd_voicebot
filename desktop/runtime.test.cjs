'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  CONFIG_TEMPLATE,
  backendEnvironment,
  ensureConfigFile,
  isVoiceBotHealthResponse,
} = require('./runtime.cjs');

test('creates a key-free mock config only on first run', (context) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'voicebot-config-'));
  context.after(() => fs.rmSync(directory, { recursive: true, force: true }));

  const first = ensureConfigFile(directory);
  const second = ensureConfigFile(directory);

  assert.equal(first.firstRun, true);
  assert.equal(second.firstRun, false);
  assert.equal(fs.readFileSync(first.configPath, 'utf8'), CONFIG_TEMPLATE);
  assert.match(CONFIG_TEMPLATE, /DEMO_MODE=true/);
  assert.match(CONFIG_TEMPLATE, /GEMINI_API_KEY=$/m);
  assert.match(CONFIG_TEMPLATE, /OPENAI_API_KEY=$/m);
});

test('backend child binds loopback and inherits user provider values only from its config file', () => {
  const childEnvironment = backendEnvironment({
    GEMINI_API_KEY: 'never-forward-this',
    OPENAI_API_KEY: 'never-forward-this-either',
    DEMO_MODE: 'false',
    LLM_PROVIDER: 'gemini',
    PATH: 'safe-path',
  }, 8765, 'C:\\Users\\test\\AppData\\Roaming\\VoiceBot');

  assert.equal(childEnvironment.HOST, '127.0.0.1');
  assert.equal(childEnvironment.PORT, '8765');
  assert.equal(childEnvironment.NOTES_DIR, 'C:\\Users\\test\\AppData\\Roaming\\VoiceBot\\Notes');
  assert.equal(childEnvironment.WORKSPACE_ROOT, 'C:\\Users\\test\\AppData\\Roaming\\VoiceBot');
  assert.equal(childEnvironment.PATH, 'safe-path');
  assert.equal('GEMINI_API_KEY' in childEnvironment, false);
  assert.equal('OPENAI_API_KEY' in childEnvironment, false);
  assert.equal('DEMO_MODE' in childEnvironment, false);
  assert.equal('LLM_PROVIDER' in childEnvironment, false);
});

test('accepts only the backend health response', () => {
  assert.equal(isVoiceBotHealthResponse({
    status: 'ok',
    service: 'voice-copilot-backend',
  }), true);
  assert.equal(isVoiceBotHealthResponse({ status: 'ok', service: 'other' }), false);
  assert.equal(isVoiceBotHealthResponse(null), false);
});
