export type GeminiAnnotation = {
  type?: string;
  text?: string;
  start_offset?: string;
  end_offset?: string;
};

export type GeminiContent = {
  type?: string;
  text?: string;
  data?: string;
  mime_type?: string;
  annotations?: GeminiAnnotation[];
};

export type GeminiInteraction = {
  status?: string;
  output_text?: string;
  output_audio?: GeminiContent;
  steps?: Array<{ type?: string; content?: GeminiContent[] }>;
};

export type GeminiWordTiming = { word: string; start?: number; end?: number };

const API_ORIGIN = 'https://generativelanguage.googleapis.com';
const API_ROOT = `${API_ORIGIN}/v1beta`;
const UPLOAD_ROOT = `${API_ORIGIN}/upload/v1beta`;

function responseContent(interaction: GeminiInteraction): GeminiContent[] {
  return (interaction.steps ?? [])
    .filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content ?? []);
}

export function interactionText(interaction: GeminiInteraction): string {
  const text = interaction.output_text
    ?? responseContent(interaction).filter((item) => item.type === 'text').map((item) => item.text ?? '').join('');
  return text.trim();
}

export function requireCompletedInteraction(interaction: GeminiInteraction, operation: string): void {
  if (interaction.status && interaction.status !== 'completed') {
    throw new Error(`Gemini ${operation} returned ${interaction.status}`);
  }
}

export function interactionAudio(interaction: GeminiInteraction): GeminiContent | undefined {
  return interaction.output_audio
    ?? responseContent(interaction).find((item) => item.type === 'audio' && typeof item.data === 'string');
}

function durationSeconds(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const match = /^(\d+(?:\.\d+)?)s$/.exec(value);
  if (!match) return undefined;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function interactionWords(interaction: GeminiInteraction): GeminiWordTiming[] {
  return responseContent(interaction).flatMap((item) => item.annotations ?? []).flatMap((annotation) => {
    if (annotation.type !== 'word_info' || !annotation.text?.trim()) return [];
    return [{
      word: annotation.text.trim(),
      start: durationSeconds(annotation.start_offset),
      end: durationSeconds(annotation.end_offset),
    }];
  });
}

export function decodeBase64(data: string): ArrayBuffer {
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes.buffer;
}

type UploadedFile = { name: string; uri: string; mimeType: string };

export class GeminiApiClient {
  constructor(private readonly apiKey: string) {}

  private async checkedJson(response: Response, operation: string): Promise<Record<string, unknown>> {
    if (!response.ok) throw new Error(`Gemini ${operation} failed with ${response.status}`);
    return response.json() as Promise<Record<string, unknown>>;
  }

  async createInteraction(body: Record<string, unknown>): Promise<GeminiInteraction> {
    const response = await fetch(`${API_ROOT}/interactions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': this.apiKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
    return this.checkedJson(response, 'request') as Promise<GeminiInteraction>;
  }

  async uploadAudio(audio: ArrayBuffer, mimeType: string): Promise<UploadedFile> {
    const start = await fetch(`${UPLOAD_ROOT}/files`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': this.apiKey,
        'x-goog-upload-protocol': 'resumable',
        'x-goog-upload-command': 'start',
        'x-goog-upload-header-content-length': String(audio.byteLength),
        'x-goog-upload-header-content-type': mimeType,
      },
      body: JSON.stringify({ file: { display_name: 'toefl-speaking-response' } }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!start.ok) throw new Error(`Gemini audio upload failed with ${start.status}`);
    const uploadUrl = start.headers.get('x-goog-upload-url');
    if (!uploadUrl || new URL(uploadUrl).origin !== API_ORIGIN) throw new Error('Gemini audio upload did not return a valid upload URL');

    const upload = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'content-length': String(audio.byteLength),
        'content-type': mimeType,
        'x-goog-upload-offset': '0',
        'x-goog-upload-command': 'upload, finalize',
      },
      body: audio,
      signal: AbortSignal.timeout(30_000),
    });
    const payload = await this.checkedJson(upload, 'audio upload') as {
      file?: { name?: unknown; uri?: unknown; mimeType?: unknown; mime_type?: unknown };
    };
    const file = payload.file;
    const returnedMimeType = file?.mimeType ?? file?.mime_type;
    if (typeof file?.name !== 'string' || typeof file.uri !== 'string' || typeof returnedMimeType !== 'string') {
      throw new Error('Gemini audio upload returned incomplete file metadata');
    }
    return { name: file.name, uri: file.uri, mimeType: returnedMimeType };
  }

  async deleteFile(name: string): Promise<void> {
    if (!/^files\/[A-Za-z0-9_-]+$/.test(name)) return;
    try {
      await fetch(`${API_ROOT}/${name}`, {
        method: 'DELETE',
        headers: { 'x-goog-api-key': this.apiKey },
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      // Gemini expires uploaded files automatically; cleanup failure must not hide a valid transcript.
    }
  }
}
