export interface ChatCompletionRequest {
  apiKey?: string;
  model: string;
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  temperature?: number;
  response_format?: { type: 'json_object' };
}

export interface ChatCompletionResponse {
  content: string;
  model: string;
  usage: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  } | null;
  latencyMs: number;
}

export async function checkApiHealth(): Promise<{ ok: boolean; hasEnvKey: boolean }> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error(`API health check failed (${res.status})`);
  }
  return res.json();
}

export async function callOpenRouter(req: ChatCompletionRequest): Promise<ChatCompletionResponse> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (req.apiKey?.trim()) {
    headers['x-openrouter-key'] = req.apiKey.trim();
  }

  const res = await fetch('/api/openrouter/chat', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: req.model,
      messages: req.messages,
      temperature: req.temperature ?? 0.1,
      response_format: req.response_format,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `OpenRouter error (${res.status})`);
  }
  return data;
}

/**
 * Safely extracts JSON from a model response that may contain markdown code fences.
 */
export function parseJsonSafe<T>(raw: string): { data: T | null; strictJson: boolean; error?: string } {
  const trimmed = raw.trim();
  try {
    return { data: JSON.parse(trimmed) as T, strictJson: true };
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      try {
        return { data: JSON.parse(fenced[1].trim()) as T, strictJson: false };
      } catch (err) {
        return { data: null, strictJson: false, error: err instanceof Error ? err.message : 'Invalid JSON in fence' };
      }
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return { data: JSON.parse(trimmed.slice(firstBrace, lastBrace + 1)) as T, strictJson: false };
      } catch (err) {
        return { data: null, strictJson: false, error: err instanceof Error ? err.message : 'Invalid JSON slice' };
      }
    }
    return { data: null, strictJson: false, error: 'No JSON object found in model response' };
  }
}
