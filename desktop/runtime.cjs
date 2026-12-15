'use strict';

const fs = require('node:fs');
const path = require('node:path');

const CONFIG_TEMPLATE = [
  'DEMO_MODE=true',
  'LLM_PROVIDER=mock',
  'LLM_MODEL=',
  'LLM_BASE_URL=https://api.openai.com/v1',
  'AI_API_KEY=',
  'GEMINI_API_KEY=',
  'OPENAI_API_KEY=',
  'GROQ_API_KEY=',
  'OPENROUTER_API_KEY=',
  'STT_PROVIDER=mock',
  'STT_MODEL=whisper-1',
  '',
].join('\n');

const USER_CONFIG_NAMES = new Set([
  'DEMO_MODE',
  'MOCK_MODE',
  'LLM_PROVIDER',
  'LLM_MODEL',
  'LLM_BASE_URL',
  'STT_PROVIDER',
  'STT_MODEL',
  'AI_API_KEY',
  'GEMINI_API_KEY',
  'OPENAI_API_KEY',
  'GROQ_API_KEY',
  'OPENROUTER_API_KEY',
]);

function ensureConfigFile(configDirectory) {
  fs.mkdirSync(configDirectory, { recursive: true });
  const configPath = path.join(configDirectory, '.env');
  try {
    fs.writeFileSync(configPath, CONFIG_TEMPLATE, { flag: 'wx', mode: 0o600 });
    return { configPath, firstRun: true };
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    return { configPath, firstRun: false };
  }
}

function backendEnvironment(parentEnvironment, port, configDirectory) {
  const childEnvironment = { ...parentEnvironment };
  for (const name of USER_CONFIG_NAMES) delete childEnvironment[name];
  for (const name of Object.keys(childEnvironment)) {
    if (/^(?:VITE_)?(?:.*_)?API_KEY$/.test(name)) delete childEnvironment[name];
  }
  childEnvironment.HOST = '127.0.0.1';
  childEnvironment.PORT = String(port);
  childEnvironment.NOTES_DIR = path.join(configDirectory, 'Notes');
  childEnvironment.WORKSPACE_ROOT = configDirectory;
  return childEnvironment;
}

function isVoiceBotHealthResponse(response) {
  return response !== null &&
    typeof response === 'object' &&
    response.status === 'ok' &&
    response.service === 'voice-copilot-backend';
}

module.exports = {
  CONFIG_TEMPLATE,
  backendEnvironment,
  ensureConfigFile,
  isVoiceBotHealthResponse,
};
