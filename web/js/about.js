import { fa, h } from './dom.js';
import { GAMES, GAME_ORDER } from './games/catalog.js';

const card = (icon, title, text) => h('div', { class: 'community-card feature' },
  h('div', { class: 'feature-icon' }, fa(icon)), h('h3', {}, title), h('p', {}, text));

const REPO = 'https://github.com/Siegfried-FS/hackathon-aws-codigofacilito';

// What each AWS service does inside Arcade Cloud (same table as the README).
const SERVICES = [
  ['globe', 'AWS Amplify Hosting', 'Publica el sitio y lo reconstruye con cada push a GitHub.'],
  ['bolt', 'Amazon CloudFront', 'Entrega rápido el audio de la narración desde sitios cercanos a cada persona.'],
  ['box-archive', 'Amazon S3', 'Guarda los audios que genera Polly, así cada carta se sintetiza una sola vez.'],
  ['id-card', 'Amazon Cognito', 'Da una identidad a cada jugador sin pedir correo ni contraseña, y firma el token de la API.'],
  ['route', 'Amazon API Gateway', 'Recibe las jugadas, verifica el token y limita el tráfico.'],
  ['gears', 'AWS Lambda', 'Ejecuta las reglas de los juegos solo cuando alguien juega.'],
  ['database', 'Amazon DynamoDB', 'Guarda salas, jugadores y marcadores, y borra lo viejo solo con TTL.'],
  ['microphone-lines', 'Amazon Polly', 'Canta las cartas de la Lotería con voz natural.'],
  ['cubes', 'AWS CDK', 'Define toda la infraestructura como código para replicarla con un comando.'],
];

export function renderAbout(root) {
  root.replaceChildren(
    h('section', { class: 'hero' }, h('div', { class: 'hero-inner' },
      h('h1', { class: 'hero-title' }, 'Acerca de ', h('span', { class: 'hero-highlight' }, 'Arcade Cloud')),
      h('p', { class: 'hero-desc' }, 'Cuatro juegos web multijugador para aprender los servicios de AWS jugando. Salas privadas, marcador que se guarda y narración con voz, sin crear cuenta.'))),

    h('section', { class: 'section' }, h('div', { class: 'section-container story' },
      h('h2', { class: 'section-title' }, 'Para qué sirve'),
      h('p', {}, 'Aprender AWS repitiendo una lista aburre. Aquí cada servicio es una carta, una trivia o una palabra por adivinar dentro de juegos tradicionales mexicanos. Al escucharlo y usarlo una y otra vez, el servicio se vuelve familiar.'),
      h('p', {}, 'Es para aulas, talleres y grupos de estudio. Cada persona juega en español o en inglés dentro de la misma sala.'))),

    h('section', { class: 'section section--alt' }, h('div', { class: 'section-container' },
      h('h2', { class: 'section-title' }, 'Los ', h('span', { class: 'section-title-accent' }, 'juegos')),
      h('div', { class: 'feature-grid four' }, GAME_ORDER.map((id) => card('gamepad', GAMES[id].name, GAMES[id].desc))))),

    h('section', { class: 'section' }, h('div', { class: 'section-container' },
      h('h2', { class: 'section-title' }, 'Tecnologías de ', h('span', { class: 'section-title-accent' }, 'AWS')),
      h('p', { class: 'section-subtitle' }, 'Todo es serverless y está definido con AWS CDK.'),
      h('div', { class: 'feature-grid three' }, SERVICES.map(([icon, name, role]) => card(icon, name, role))),
      h('div', { class: 'row center', style: 'margin-top: 18px' },
        h('a', { class: 'btn-primary', href: REPO, target: '_blank', rel: 'noopener' }, fa('github', 'brands'), ' Ver el repositorio')),
      h('ul', { class: 'credits' },
        h('li', {}, 'Íconos de servicios: AWS Architecture Icons, según las guías de marca de AWS.'),
        h('li', {}, 'Íconos de la interfaz: Font Awesome Free (CC BY 4.0, SIL OFL 1.1 y MIT).'),
        h('li', {}, 'Tipografías: Lilita One y Nunito (SIL Open Font License).'),
        h('li', {}, 'Código: licencia MIT.')))),
  );
}
