import { describe, expect, it } from 'vitest';
import { decodeBase64, interactionAudio, interactionText, interactionWords, requireCompletedInteraction, type GeminiInteraction } from '@/lib/ai/gemini-api';

describe('Gemini interaction parsing', () => {
  const interaction: GeminiInteraction = {
    status: 'completed',
    steps: [{
      type: 'model_output',
      content: [{
        type: 'text',
        text: 'Hello Malu',
        annotations: [
          { type: 'word_info', text: 'Hello', start_offset: '0s', end_offset: '0.42s' },
          { type: 'word_info', text: 'Malu', start_offset: '0.43s', end_offset: '0.88s' },
        ],
      }],
    }],
  };

  it('extracts grounded transcript text and word timestamps', () => {
    expect(interactionText(interaction)).toBe('Hello Malu');
    expect(interactionWords(interaction)).toEqual([
      { word: 'Hello', start: 0, end: 0.42 },
      { word: 'Malu', start: 0.43, end: 0.88 },
    ]);
  });

  it('extracts and decodes inline speech audio', () => {
    const audioInteraction: GeminiInteraction = {
      steps: [{ type: 'model_output', content: [{ type: 'audio', mime_type: 'audio/mp3', data: 'AQID' }] }],
    };
    expect(interactionAudio(audioInteraction)?.mime_type).toBe('audio/mp3');
    expect([...new Uint8Array(decodeBase64('AQID'))]).toEqual([1, 2, 3]);
  });

  it('rejects incomplete interactions instead of displaying truncated text', () => {
    expect(() => requireCompletedInteraction({ status: 'incomplete', steps: interaction.steps }, 'tutor request')).toThrow('incomplete');
    expect(() => requireCompletedInteraction(interaction, 'tutor request')).not.toThrow();
  });
});
