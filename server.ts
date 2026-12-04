import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildRuleBasedSentence } from './src/utils/sentenceBuilder.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const configuredApiKey = process.env.GEMINI_API_KEY?.trim();
const hasConfiguredApiKey = Boolean(configuredApiKey && configuredApiKey !== 'MY_GEMINI_API_KEY');

const ttsAi = hasConfiguredApiKey
  ? new GoogleGenAI({
      apiKey: configuredApiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function ensureWavBuffer(rawBuf: Buffer, mimeType?: string): Buffer {
  if (
    rawBuf.length >= 12 &&
    rawBuf.toString('ascii', 0, 4) === 'RIFF' &&
    rawBuf.toString('ascii', 8, 12) === 'WAVE'
  ) {
    return rawBuf;
  }

  let sampleRate = 24000;
  const rateMatch = mimeType?.match(/rate=(\d+)/i);
  if (rateMatch) {
    const parsed = Number(rateMatch[1]);
    if (Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000) {
      sampleRate = parsed;
    }
  }

  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = rawBuf.length;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, rawBuf]);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  const GEMINI_TIMEOUT_MS = 35000;
  const SENTENCE_TIMEOUT_MS = 7500;
  let hydrogenCooldownUntil = 0;

  async function generateWithTimeout(
    ai: GoogleGenAI,
    model: string,
    thinkingLevel: ThinkingLevel | undefined,
    systemInstruction: string,
    userPrompt: string,
    timeoutMs: number
  ) {
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    try {
      return await ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
          abortSignal: controller.signal,
        },
      });
    } catch (err) {
      if (timedOut) {
        throw Object.assign(new Error(`Request exceeded ${timeoutMs}ms budget`), {
          status: 408,
          code: 'TIMEOUT',
        });
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  function extractErrorDetails(err: unknown): {
    message: string;
    status?: number;
    apiStatus?: string;
    errorCode: string;
    isRateLimit: boolean;
    isTimeout: boolean;
    isTransient: boolean;
  } {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const errObj = typeof err === 'object' && err !== null ? (err as Record<string, unknown>) : {};

    let status =
      typeof errObj.status === 'number'
        ? errObj.status
        : typeof errObj.statusCode === 'number'
          ? errObj.statusCode
          : undefined;

    let apiStatus = typeof errObj.code === 'string' ? errObj.code : undefined;

    // Parse embedded JSON error payloads from @google/genai ApiError messages
    const jsonStart = rawMsg.indexOf('{');
    if (jsonStart !== -1) {
      try {
        const parsed = JSON.parse(rawMsg.slice(jsonStart)) as {
          error?: { code?: number; status?: string; message?: string };
        };
        if (typeof parsed?.error?.code === 'number' && !status) {
          status = parsed.error.code;
        }
        if (typeof parsed?.error?.status === 'string' && !apiStatus) {
          apiStatus = parsed.error.status;
        }
      } catch {
        // Ignore JSON parse errors on non-JSON messages
      }
    }

    const lower = rawMsg.toLowerCase();
    const isTimeout =
      status === 408 ||
      apiStatus === 'TIMEOUT' ||
      lower.includes('timed out') ||
      lower.includes('exceeded') ||
      lower.includes('abort') ||
      (err instanceof Error && err.name === 'AbortError');

    if (!status && isTimeout) {
      status = 408;
    }

    const isRateLimit =
      status === 429 ||
      apiStatus === 'RESOURCE_EXHAUSTED' ||
      lower.includes('429') ||
      lower.includes('resource_exhausted') ||
      lower.includes('quota');

    const errorCode =
      status && apiStatus
        ? `${status} (${apiStatus})`
        : status
          ? String(status)
          : apiStatus || (isTimeout ? '408 (TIMEOUT)' : 'UNKNOWN');

    const isTransient =
      !isRateLimit &&
      (isTimeout ||
        status === 503 ||
        status === 500 ||
        status === 504 ||
        lower.includes('503') ||
        lower.includes('unavailable') ||
        lower.includes('high demand'));

    return {
      message: rawMsg,
      status,
      apiStatus,
      errorCode,
      isRateLimit,
      isTimeout,
      isTransient,
    };
  }

  app.post('/api/sentence', async (req: Request, res: Response) => {
    const body = req.body as {
      words?: unknown;
      language?: unknown;
      painLevel?: unknown;
    };

    if (!Array.isArray(body?.words) || body.words.length === 0 || body.words.length > 24) {
      res.status(400).json({ error: 'words must be a non-empty array of up to 24 items.' });
      return;
    }

    const sanitizedWords: string[] = [];
    for (const item of body.words) {
      if (typeof item !== 'string') {
        res.status(400).json({ error: 'All words must be strings.' });
        return;
      }
      const trimmed = item.trim().slice(0, 80);
      if (trimmed) sanitizedWords.push(trimmed);
    }

    if (sanitizedWords.length === 0) {
      res.status(400).json({ error: 'No valid words provided.' });
      return;
    }

    const language = body.language === 'kn' ? 'kn' : 'en';
    const painLevel =
      typeof body.painLevel === 'number' &&
      Number.isInteger(body.painLevel) &&
      body.painLevel >= 1 &&
      body.painLevel <= 5
        ? body.painLevel
        : null;

    const basicSentence = buildRuleBasedSentence(sanitizedWords, language, painLevel);

    const ai = getGeminiClient();
    if (!ai) {
      console.log('[/api/sentence] statusCode=MISSING_API_KEY fallback=basic');
      res.json({
        sentence: basicSentence,
        fallback: basicSentence,
        source: 'basic',
        errorCode: 'MISSING_API_KEY',
      });
      return;
    }

    const targetLanguageName = language === 'kn' ? 'Kannada (ಕನ್ನಡ script)' : 'English';
    const systemInstruction = [
      `You are assisting a Deaf or non-speaking hospital patient.`,
      `Turn ALL provided patient selections into clear, natural, polite first-person sentence(s) in ${targetLanguageName}.`,
      `STRICT RULES:`,
      `1. Include EVERY selected symptom, body part, timeframe, need, response, and pain level without dropping any item.`,
      `2. Do NOT add any new symptoms, body parts, medical diagnoses, advice, medications, or assumptions not present in the input.`,
      `3. Keep the output brief, direct, and easy for hospital staff to read immediately.`,
      `4. Output ONLY the plain sentence text with no quotation marks, bullet points, or explanation.`,
    ].join(' ');

    const userPrompt = painLevel
      ? `Selected items: ${sanitizedWords.join(', ')}. Pain level: ${painLevel}/5.`
      : `Selected items: ${sanitizedWords.join(', ')}.`;

    const deadline = Date.now() + SENTENCE_TIMEOUT_MS;
    const attempts: Array<{ model: string; thinkingLevel?: ThinkingLevel; maxMs: number }> =
      Date.now() < hydrogenCooldownUntil
        ? [{ model: 'gemini-3.1-flash-lite', maxMs: SENTENCE_TIMEOUT_MS }]
        : [
            { model: 'gemini-3.1-flash-lite', maxMs: 4500 },
            { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, maxMs: 3000 },
          ];

    let lastErrorCode = 'UNKNOWN';

    for (let i = 0; i < attempts.length; i++) {
      const remainingMs = deadline - Date.now();
      if (remainingMs < 1000) {
        lastErrorCode = '408 (TIMEOUT)';
        break;
      }

      const attempt = attempts[i];
      const attemptTimeoutMs = Math.min(remainingMs, attempt.maxMs);
      const startedAt = Date.now();
      try {
        const response = await generateWithTimeout(
          ai,
          attempt.model,
          attempt.thinkingLevel,
          systemInstruction,
          userPrompt,
          attemptTimeoutMs
        );

        const partsText = response.candidates?.[0]?.content?.parts
          ?.map((p) => (typeof p.text === 'string' ? p.text : ''))
          .join(' ')
          .trim();
        const rawText = (response.text?.trim() || partsText || '').replace(/^["']|["']$/g, '').trim();

        if (!rawText) {
          const finishReason = response.candidates?.[0]?.finishReason ?? 'EMPTY';
          lastErrorCode = `EMPTY_RESPONSE (${finishReason})`;
          console.log(
            `[/api/sentence] attempt=${i + 1} model=${attempt.model} status=${lastErrorCode} elapsed=${Date.now() - startedAt}ms`
          );
          continue;
        }

        res.json({ sentence: rawText, model: attempt.model, source: 'ai' });
        return;
      } catch (err) {
        const details = extractErrorDetails(err);
        lastErrorCode = details.errorCode;
        if (attempt.model === 'gemini-4-hydrogen' && (details.status === 503 || details.isRateLimit)) {
          hydrogenCooldownUntil = Date.now() + 120_000;
        }
        console.log(
          `[/api/sentence] attempt=${i + 1} model=${attempt.model} status=${details.errorCode} elapsed=${Date.now() - startedAt}ms`
        );

        // On 429 rate-limit or non-transient issues, do NOT retry repeatedly
        if (details.isRateLimit || !details.isTransient) {
          break;
        }
      }
    }

    console.log(`[/api/sentence] fallback=basic status=${lastErrorCode}`);
    res.json({
      sentence: basicSentence,
      fallback: basicSentence,
      source: 'basic',
      errorCode: lastErrorCode,
    });
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    const body = req.body as { text?: unknown; language?: unknown };
    if (typeof body?.text !== 'string') {
      res.status(400).json({ error: 'text must be a string.' });
      return;
    }

    const cleanText = body.text.trim().slice(0, 500);
    if (!cleanText) {
      res.status(400).json({ error: 'text must not be empty.' });
      return;
    }

    if (!ttsAi) {
      res.status(503).json({ error: 'Gemini API key is not configured.' });
      return;
    }

    const language = body.language === 'kn' ? 'kn' : 'en';
    const styleInstruction =
      language === 'kn'
        ? 'Speak clearly, calmly, and naturally in Kannada for a hospital patient and staff.'
        : 'Speak clearly, calmly, and naturally in English for hospital communication.';

    let lastErrorMessage = 'Failed to generate speech audio.';

    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => {
        controller.abort(new Error(`Gemini TTS request timed out after ${GEMINI_TIMEOUT_MS}ms`));
      }, GEMINI_TIMEOUT_MS);

      try {
        const response = await ttsAi.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanText,
                  speechMetadata: {
                    style: styleInstruction,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
            },
            abortSignal: controller.signal,
          },
        });

        const audioPart = response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
        const base64Data = audioPart?.inlineData?.data;
        const mimeType = audioPart?.inlineData?.mimeType;

        if (!base64Data) {
          lastErrorMessage = 'No audio returned by TTS model.';
          console.log(`[/api/tts] Attempt ${attempt + 1}: ${lastErrorMessage}`);
          continue;
        }

        const rawBuffer = Buffer.from(base64Data, 'base64');
        const wavBuffer = ensureWavBuffer(rawBuffer, mimeType);

        res.json({
          audioBase64: wavBuffer.toString('base64'),
          mimeType: 'audio/wav',
        });
        return;
      } catch (err) {
        const details = extractErrorDetails(err);
        lastErrorMessage = details.message;
        console.log(
          `[/api/tts] Attempt ${attempt + 1} failed (status=${details.status ?? 'n/a'}):`,
          details.message
        );
        if (!details.isTransient) {
          break;
        }
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 400));
        }
      } finally {
        clearTimeout(timer);
      }
    }

    res.status(502).json({ error: lastErrorMessage });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SignBridge AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
