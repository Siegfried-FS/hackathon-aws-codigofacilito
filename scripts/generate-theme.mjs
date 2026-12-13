// Generates a new theme offline with Amazon Bedrock and writes it to themes/<id>/.
//
//   npm run generate:theme -- --topic "Sistema solar" --id sistema-solar [--cards 24] [--images] [--lang es-MX]
//
// Needs AWS credentials with bedrock:InvokeModel and access to the models in your region.
// --images uses the Nova Canvas request format. Model availability changes (Nova Canvas v1 is retired in some accounts), so check yours.
// Review the output (and run `npm test`) before committing: model text is untrusted until you read it.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BedrockRuntimeClient, ConverseCommand, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def;
};

const topic = opt('topic');
const id = opt('id');
const count = Math.min(54, Math.max(16, Number(opt('cards', '24'))));
const lang = opt('lang', 'es-MX');
const withImages = flag('images');
const region = opt('region', process.env.AWS_REGION || 'us-east-1');
const textModel = opt('text-model', 'us.amazon.nova-lite-v1:0');
const imageModel = opt('image-model', 'amazon.nova-canvas-v1:0');

if (!topic || !id || flag('help')) {
  console.error('Uso: npm run generate:theme -- --topic "Sistema solar" --id sistema-solar [--cards 24] [--images] [--lang es-MX] [--region us-east-1]');
  process.exit(topic && id ? 0 : 1);
}
if (!/^[a-z0-9-]{3,40}$/.test(id)) { console.error('--id debe cumplir [a-z0-9-]{3,40}'); process.exit(1); }

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'themes', id);
if (existsSync(join(outDir, 'theme.json'))) { console.error(`themes/${id}/theme.json ya existe. Elige otro --id o bórralo tú.`); process.exit(1); }

const client = new BedrockRuntimeClient({ region });
const str = (v, max) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

async function askJson(prompt) {
  const res = await client.send(new ConverseCommand({
    modelId: textModel,
    messages: [{ role: 'user', content: [{ text: prompt }] }],
    inferenceConfig: { maxTokens: 4000, temperature: 0.7 },
  }));
  const text = res.output?.message?.content?.map((c) => c.text ?? '').join('') ?? '';
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('El modelo no devolvió JSON.');
  return JSON.parse(m[0]);
}

console.log(`Generando "${topic}" (${count} cartas) con ${textModel} en ${region}...`);
const raw = await askJson(`Eres diseñador de juegos educativos. Crea contenido para una Lotería mexicana, un ahorcado (Deploy fallido) y una Pirinola con trivias sobre el tema: "${str(topic, 80)}".
Idioma: ${lang}. Responde SOLO con un objeto JSON, sin texto adicional, con esta forma exacta:
{
 "name": "nombre corto de la temática",
 "description": "una frase de máximo 90 caracteres",
 "cards": [ { "name": "concepto", "category": "grupo corto", "rhyme": "rima o pista corta al estilo de la lotería, termina en tres puntos y NO dice el nombre del concepto", "desc": "una frase de máximo 110 caracteres que explica qué es o qué hace, sin decir su nombre", "imagePrompt": "descripción visual en inglés, un solo objeto, sin texto ni letras" } ],
 "trivia": [ { "q": "pregunta", "opts": ["a","b","c","d"], "correct": 0, "exp": "explicación de una frase" } ],
 "roomNames": [ "nombre gracioso y corto para una sala, máximo 28 caracteres, relacionado con el tema" ]
}
Reglas: exactamente ${count} cartas distintas, 12 trivias con 4 opciones distintas, "correct" entre 0 y 3 y la respuesta correcta en posiciones variadas, y 20 nombres de sala. No uses marcas registradas de terceros ni contenido ofensivo.`);

const cards = (Array.isArray(raw.cards) ? raw.cards : []).slice(0, count).map((c, i) => ({
  id: i + 1,
  name: str(c.name, 60),
  category: str(c.category, 40),
  rhyme: str(c.rhyme, 160),
  desc: str(c.desc, 160),
  _prompt: str(c.imagePrompt, 300),
}));
const trivia = (Array.isArray(raw.trivia) ? raw.trivia : []).map((q) => ({
  q: str(q.q, 200),
  opts: (Array.isArray(q.opts) ? q.opts : []).slice(0, 4).map((o) => str(o, 100)),
  correct: Number(q.correct),
  exp: str(q.exp, 200),
})).filter((q) => q.q && q.opts.length >= 2 && Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.opts.length);
const roomNames = [...new Set((Array.isArray(raw.roomNames) ? raw.roomNames : []).map((n) => str(n, 30)).filter(Boolean))];

if (cards.length < 16 || cards.some((c) => !c.name || !c.rhyme)) throw new Error(`El modelo devolvió ${cards.length} cartas válidas; se necesitan al menos 16. Reintenta.`);

if (withImages) {
  mkdirSync(join(outDir, 'icons'), { recursive: true });
  for (const c of cards) {
    process.stdout.write(`  imagen ${c.id}/${cards.length} ${c.name}... `);
    try {
      const res = await client.send(new InvokeModelCommand({
        modelId: imageModel,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          taskType: 'TEXT_IMAGE',
          textToImageParams: { text: `Flat colorful folk-art illustration, centered single subject, plain light background, no text, no letters: ${c._prompt || c.name}` },
          imageGenerationConfig: { numberOfImages: 1, width: 512, height: 512, quality: 'standard' },
        }),
      }));
      const out = JSON.parse(Buffer.from(res.body).toString('utf8'));
      writeFileSync(join(outDir, 'icons', `card-${c.id}.png`), Buffer.from(out.images[0], 'base64'));
      c.icon = `icons/card-${c.id}.png`;
      console.log('ok');
    } catch (e) {
      console.log(`falló (${e.name}: ${e.message})`);
      console.log(`  Se omiten las imágenes. Comprueba que ${imageModel} esté activo y habilitado en ${region}; indica otro con --image-model.`);
      break; // do not retry for every card
    }
  }
}

const theme = {
  id,
  name: str(raw.name, 60) || str(topic, 60),
  description: str(raw.description, 120),
  language: lang,
  voice: { polly: 'Mia', alt: 'Andres', engine: 'neural', languageCode: 'es-MX' },
  levels: [{ id: 'mazo-completo', name: `Mazo completo (${cards.length} cartas)`, cardIds: cards.map((c) => c.id) }],
  cards: cards.map(({ _prompt, desc, ...c }) => (desc ? { ...c, desc } : c)),
  trivia,
  roomNames,
};

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'theme.json'), JSON.stringify(theme, null, 2) + '\n');
console.log(`\nListo: themes/${id}/theme.json (${cards.length} cartas, ${trivia.length} trivias, ${roomNames.length} nombres de sala).`);
console.log('Siguiente: revisa el texto, corre `npm test` y haz commit. Amplify publica la temática con el siguiente push.');
