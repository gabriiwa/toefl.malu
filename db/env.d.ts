declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    FILES: R2Bucket;
    OPENAI_API_KEY?: string;
    OPENAI_EVALUATION_MODEL?: string;
    OPENAI_TUTOR_MODEL?: string;
    OPENAI_TRANSCRIBE_MODEL?: string;
    OPENAI_TTS_MODEL?: string;
  }
}
