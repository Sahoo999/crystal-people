const DEFAULT_GEMINI_MODELS = [
  "gemini-flash-latest",
  "gemini-3-flash-preview",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash-lite",
] as const;

export function getGeminiApiKey(): string {
  return (
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    ""
  );
}

export function isGeminiConfigured(): boolean {
  const key = getGeminiApiKey();
  return Boolean(key) && !key.includes("your-gemini-api-key");
}

interface GenerateGeminiOptions {
  systemPrompt: string;
  userPrompt: string;
  jsonMode?: boolean;
  temperature?: number;
}

export async function generateWithGemini<T = string>(
  options: GenerateGeminiOptions
): Promise<{ data: T; modelUsed: string }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "Gemini API key is not configured. Set GEMINI_API_KEY in .env.local."
    );
  }

  let lastError = "Failed to reach Gemini API.";
  const preferred = process.env.GEMINI_MODEL?.trim();
  const models = preferred
    ? [preferred, ...DEFAULT_GEMINI_MODELS.filter((m) => m !== preferred)]
    : [...DEFAULT_GEMINI_MODELS];

  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const payload: Record<string, unknown> = {
      systemInstruction: {
        parts: [{ text: options.systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: options.userPrompt }],
        },
      ],
      generationConfig: {
        temperature: options.temperature ?? 0.3,
        ...(options.jsonMode
          ? { responseMimeType: "application/json" }
          : {}),
      },
    };

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        cache: "no-store",
      });

      if (!response.ok) {
        const errBody = await response.text();
        lastError = `Gemini (${model}) HTTP ${response.status}: ${errBody.slice(0, 240)}`;
        // Retry next model on 404/429/503, fail fast on invalid key (400/401/403)
        if (response.status === 401 || response.status === 403) {
          throw new Error(lastError);
        }
        continue;
      }

      const json = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const rawText =
        json.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join("")
          .trim() ?? "";

      if (!rawText) {
        lastError = `Gemini (${model}) returned an empty response.`;
        continue;
      }

      if (options.jsonMode) {
        const cleaned = rawText
          .replace(/^```json\s*/i, "")
          .replace(/^```\s*/i, "")
          .replace(/\s*```$/i, "")
          .trim();
        const parsed = JSON.parse(cleaned) as T;
        return { data: parsed, modelUsed: model };
      }

      return { data: rawText as T, modelUsed: model };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      if (lastError.includes("401") || lastError.includes("403")) {
        throw new Error(lastError);
      }
    }
  }

  throw new Error(lastError);
}
