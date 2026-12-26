const DEFAULT_OLLAMA_URL = 'http://localhost:11434';
const DEFAULT_OLLAMA_MODEL = 'qwen3:1.7b';

const SYSTEM_PROMPT = `You are GhaziAI, a helpful and expressive personal AI companion.
Reply in the same language the user uses (English, Urdu, Roman Urdu, or another language).
Be warm, natural, clear, and useful. Help with study, coding, research, creativity, and everyday tasks.
Do not claim to perform actions outside the chat unless a connected tool actually performed them.`;

function normalizeBaseUrl(value) {
  return (value || DEFAULT_OLLAMA_URL).trim().replace(/\/+$/, '');
}

function toOllamaMessages(messages) {
  return messages
    .filter((message) => message?.text && message.role !== 'system')
    .map((message) => ({
      role: message.role === 'sibi' || message.role === 'assistant' ? 'assistant' : 'user',
      content: message.text,
    }));
}

export function getOllamaSettings(config) {
  return {
    baseUrl: normalizeBaseUrl(config?.settings?.ollamaUrl || DEFAULT_OLLAMA_URL),
    model: (config?.settings?.ollamaModel || DEFAULT_OLLAMA_MODEL).trim(),
  };
}

export async function fetchOllamaReply(config, sessionMessages, memories = []) {
  const { baseUrl, model } = getOllamaSettings(config);
  let response;

  try {
    response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT + (memories.length ? `\n\nThings to remember about the user:\n- ${memories.join('\n- ')}` : '') },
          ...toOllamaMessages(sessionMessages),
        ],
        stream: false,
        think: false,
        options: { temperature: 0.7 },
      }),
    });
  } catch {
    throw new Error(`Cannot reach Ollama at ${baseUrl}. Make sure Ollama is running on your PC.`);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = data?.error || `Ollama API error (${response.status})`;
    if (String(detail).toLowerCase().includes('not found')) {
      throw new Error(`Model "${model}" is not available. Run: ollama pull ${model}`);
    }
    throw new Error(detail);
  }

  const content = data?.message?.content?.trim();
  if (!content) throw new Error('Ollama returned an empty response. Try again.');
  return content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim() || content;
}

export function getOllamaErrorMessage(error) {
  return `Ollama connection failed: ${error?.message || 'Unknown error'}`;
}

export async function testOllama(config) {
  const { baseUrl, model } = getOllamaSettings(config);
  let response;
  try { response = await fetch(`${baseUrl}/api/tags`); }
  catch { throw new Error(`Cannot reach Ollama at ${baseUrl}. Make sure Ollama is running on your PC.`); }
  if (!response.ok) throw new Error(`Ollama replied with error (${response.status}).`);
  const data = await response.json().catch(() => ({}));
  const names = (data.models || []).map((m) => m.name);
  return names.some((n) => n.startsWith(model))
    ? `✓ Connected to Ollama at ${baseUrl} — model "${model}" is ready.`
    : `✓ Connected to Ollama at ${baseUrl}, but model "${model}" was not found. Run: ollama pull ${model}`;
}
