declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    FILES: R2Bucket;
    GEMINI_API_KEY?: string;
    GEMINI_EVALUATION_MODEL?: string;
    GEMINI_TUTOR_MODEL?: string;
    GEMINI_TRANSCRIBE_MODEL?: string;
    GEMINI_TTS_MODEL?: string;
  }
}
