import OpenAI from "openai";

import { ValidationError } from "../errors/AppError";

export interface LLMChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export type StreamChunkPayload =
  | { type: "content"; delta: string }
  | {
      type: "done";
      finishReason: "stop" | "length" | "content_filter" | "tool_calls" | null;
    }
  | { type: "error"; error: { message: string; status?: number } };

export const TTD_SYSTEM_PROMPT = `You are a diagram assistant inside Excalidraw.
Convert the user's request into valid Mermaid syntax.
Output ONLY the raw Mermaid code block or Mermaid diagram definition without unnecessary prose.
Supported reliable diagrams: flowchart (TD/LR), sequenceDiagram, classDiagram.`;

export function buildDiagramToCodePrompt(texts: string, theme: string): string {
  return [
    "You are an expert frontend engineer converting a hand-drawn wireframe sketch into a single-file interactive HTML document.",
    'Include Tailwind CSS via CDN (<script src="https://cdn.tailwindcss.com"></script>).',
    `Match the requested color theme: ${theme === "dark" ? "dark" : "light"}.`,
    texts.trim() ? `Detected labels inside the sketch:\n${texts.trim()}` : "",
    "Output ONLY valid HTML starting with <!DOCTYPE html>. Do not wrap in markdown fences.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function formatSseChunk(chunk: StreamChunkPayload): string {
  return `data: ${JSON.stringify(chunk)}\n\n`;
}

export const SSE_DONE_FRAME = "data: [DONE]\n\n";

function getProviderConfig() {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    throw new ValidationError(
      "AI_API_KEY is not configured on the server environment",
    );
  }

  const provider = (process.env.AI_PROVIDER || "openai").toLowerCase();
  const baseURL = process.env.AI_BASE_URL?.trim() || undefined;
  const ttdModel = process.env.AI_MODEL_TTD?.trim() || "gpt-4o-mini";
  const d2cModel = process.env.AI_MODEL_D2C?.trim() || "gpt-4o";

  return { provider, apiKey, baseURL, ttdModel, d2cModel };
}

export function resolveModelForEndpoint(kind: "ttd" | "d2c"): string {
  const { ttdModel, d2cModel } = getProviderConfig();
  return kind === "ttd" ? ttdModel : d2cModel;
}

async function* streamWithOpenAI(
  model: string,
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  signal?: AbortSignal,
): AsyncGenerator<StreamChunkPayload> {
  const { apiKey, baseURL } = getProviderConfig();
  const client = new OpenAI({ apiKey, ...(baseURL ? { baseURL } : {}) });

  const stream = await client.chat.completions.create(
    {
      model,
      messages,
      stream: true,
    },
    { signal },
  );

  for await (const part of stream) {
    const delta = part.choices[0]?.delta?.content;
    if (delta) {
      yield { type: "content", delta };
    }
    const finishReason = part.choices[0]?.finish_reason;
    if (finishReason) {
      yield {
        type: "done",
        finishReason: finishReason as "stop" | "length" | "content_filter",
      };
    }
  }
}

async function* streamWithAnthropic(
  model: string,
  system: string,
  messages: Array<{ role: "user" | "assistant"; content: unknown }>,
  signal?: AbortSignal,
): AsyncGenerator<StreamChunkPayload> {
  const { apiKey, baseURL } = getProviderConfig();
  const endpoint = `${(baseURL || "https://api.anthropic.com").replace(
    /\/+$/,
    "",
  )}/v1/messages`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      system,
      messages,
      stream: true,
    }),
    signal,
  });

  if (!response.ok || !response.body) {
    const errText = await response.text();
    throw new Error(errText || `Anthropic API error (${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data: ")) {
          continue;
        }
        const rawJson = line.slice(6);
        try {
          const event = JSON.parse(rawJson) as {
            type?: string;
            delta?: { type?: string; text?: string };
          };
          if (
            event.type === "content_block_delta" &&
            event.delta?.type === "text_delta" &&
            event.delta.text
          ) {
            yield { type: "content", delta: event.delta.text };
          } else if (event.type === "message_stop") {
            yield { type: "done", finishReason: "stop" };
          }
        } catch {
          // Ignore keepalive or partial metadata frames
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export function streamTextToDiagram(
  messages: readonly LLMChatMessage[],
  signal?: AbortSignal,
): AsyncGenerator<StreamChunkPayload> {
  const { provider, ttdModel } = getProviderConfig();

  if (provider === "anthropic") {
    const userAssistantMessages = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: (m.role === "assistant" ? "assistant" : "user") as
          | "user"
          | "assistant",
        content: m.content,
      }));
    return streamWithAnthropic(
      ttdModel,
      TTD_SYSTEM_PROMPT,
      userAssistantMessages,
      signal,
    );
  }

  return streamWithOpenAI(
    ttdModel,
    [
      { role: "system", content: TTD_SYSTEM_PROMPT },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ],
    signal,
  );
}

export function streamDiagramToCode(
  input: { texts: string; image: string; theme: string },
  signal?: AbortSignal,
): AsyncGenerator<StreamChunkPayload> {
  const { provider, d2cModel } = getProviderConfig();
  const prompt = buildDiagramToCodePrompt(input.texts, input.theme);

  if (provider === "anthropic") {
    const match = input.image.match(/^data:([^;]+);base64,(.+)$/);
    const mediaType = match?.[1] || "image/jpeg";
    const data = match?.[2] || input.image;

    return streamWithAnthropic(
      d2cModel,
      prompt,
      [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: mediaType, data },
            },
            {
              type: "text",
              text: "Generate the interactive HTML implementation for this wireframe.",
            },
          ],
        },
      ],
      signal,
    );
  }

  return streamWithOpenAI(
    d2cModel,
    [
      { role: "system", content: prompt },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Generate the interactive HTML implementation for this wireframe.",
          },
          {
            type: "image_url",
            image_url: { url: input.image },
          },
        ],
      },
    ],
    signal,
  );
}
