// Game catalog: Lotería, Pirinola, Deploy fallido and Papalote.
export const GAMES = {
  loteria: {
    id: 'loteria', name: 'Lotería AWS', cover: '/assets/covers/loteria-aws-geek.webp',
    desc: 'Tableros de 4x4 repartidos por el servidor, narrador con voz de Amazon Polly y niveles como Cloud Practitioner (CLF-C02).',
    tags: [['users', 'Hasta 16'], ['graduation-cap', 'Niveles']],
  },
  pirinola: {
    id: 'pirinola', name: 'Pirinola Cloud', cover: '/assets/covers/pirinola-cloud.webp',
    desc: 'La pirinola 3D de siempre: toma, pon y toma todo por turnos, con trivias de AWS y retos rompehielos.',
    tags: [['users', '2 a 16'], ['handshake', 'Rompehielos']],
  },
  papalote: {
    id: 'papalote', name: 'El Papalote de los Vientos', cover: '/assets/covers/papalote-de-los-vientos.webp',
    desc: 'Vuela sobre el pueblo, esquiva a la Bruja de Catemaco, cohetes y piñatas, y responde trivias en las nubes térmicas.',
    tags: [['user', 'Cada quien vuela'], ['wind', 'Arcade']],
  },
  deploy: {
    id: 'deploy', name: 'Deploy fallido', cover: '/assets/covers/deploy-fallido.svg',
    desc: 'Adivina el servicio de AWS letra por letra. Cada error rompe una etapa del pipeline y a la sexta hay rollback. Con pistas y puntos para quien lo complete.',
    tags: [['users', '1 a 16'], ['rocket', 'Cooperativo']],
  },
};
export const GAME_ORDER = ['loteria', 'pirinola', 'papalote', 'deploy'];

// External community games linked from the home screen (no backend room state).
export const EXTERNAL_GAMES = [
  {
    id: 'spectrum-runner',
    name: 'Spectrum Runner',
    cover: '/assets/covers/spectrum-runner.webp',
    href: 'https://spectrumprueba.gamer.gd/?i=1',
    desc: 'Plataformero 2D en colaboración con Gustavo Herrera (DevBarrio) y AWSPectrum LATAM: nuestra mascota "El Iguano" salta por Playa Vicente, CDMX y Neza.',
    tags: [['handshake', 'DevBarrio · AWSPectrum'], ['arrow-up-right-from-square', 'Juego externo']],
  },
];
