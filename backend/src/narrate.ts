import { createHash } from 'node:crypto';
import { HeadObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { PollyClient, SynthesizeSpeechCommand } from '@aws-sdk/client-polly';
import { GameError, Theme } from './engine/types.js';
import { s3 } from './themes.js';

const polly = new PollyClient({});
const BUCKET = () => process.env.MEDIA_BUCKET!;

/** Returns a CloudFront-relative URL of the cached MP3. Polly is only called on a cache miss. */
export async function narrateCard(theme: Theme, cardId: number, alt = false): Promise<{ url: string; cached: boolean }> {
  const card = theme.cards.find((c) => c.id === cardId);
  if (!card) throw new GameError('no-card', 'Carta no encontrada.', 404);
  const text = `${card.name}. ${card.rhyme.replace(/[¡!]/g, '').replace(/\.\.\./g, '.')}`;
  const voice = alt && theme.voice.alt ? theme.voice.alt : theme.voice.polly;
  const hash = createHash('sha1').update(`${voice}|${text}`).digest('hex').slice(0, 10);
  const key = `media/audio/${theme.id}/${card.id}-${hash}.mp3`;
  try {
    await s3.send(new HeadObjectCommand({ Bucket: BUCKET(), Key: key }));
    return { url: `/${key}`, cached: true };
  } catch (e: any) {
    if (e?.$metadata?.httpStatusCode !== 404 && e?.name !== 'NotFound') throw e;
  }
  const speech = await polly.send(new SynthesizeSpeechCommand({
    Text: text,
    OutputFormat: 'mp3',
    VoiceId: voice as any,
    Engine: theme.voice.engine,
    LanguageCode: theme.voice.languageCode as any,
  }));
  const bytes = await speech.AudioStream!.transformToByteArray();
  await s3.send(new PutObjectCommand({
    Bucket: BUCKET(), Key: key, Body: bytes, ContentType: 'audio/mpeg',
    CacheControl: 'public, max-age=31536000, immutable',
  }));
  return { url: `/${key}`, cached: false };
}
