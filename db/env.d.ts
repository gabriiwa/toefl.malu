declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    FILES: R2Bucket;
    AI_PROVIDER_URL?: string;
    AI_PROVIDER_API_KEY?: string;
    AI_PROVIDER_MODEL?: string;
    SPEECH_TO_TEXT_PROVIDER_URL?: string;
    SPEECH_TO_TEXT_API_KEY?: string;
    TEXT_TO_SPEECH_PROVIDER_URL?: string;
    TEXT_TO_SPEECH_API_KEY?: string;
  }
}
