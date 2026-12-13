// Site language (Spanish or English). Spanish is the source text: every string the site shows is
// written in Spanish, and in English mode this module swaps it for its translation as it reaches the page.
// Anything without a translation stays in Spanish, so a missing entry never breaks a screen.
// Nicknames and room names are never translated: mark them with data-no-i18n (or translate="no" in HTML).
// Game content (cards, rhymes, trivia) comes from the theme in the player's language (see room.js).

const LANG_KEY = 'arcade.lang';

export const lang = (() => {
  // ?lang=en (or es) in the address picks the language and remembers it, so a link can be shared in English
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (fromUrl === 'es' || fromUrl === 'en') {
    try { localStorage.setItem(LANG_KEY, fromUrl); } catch { /* ignore */ }
    return fromUrl;
  }
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'es' || saved === 'en') return saved;
  } catch { /* storage blocked */ }
  return 'es';
})();

export function setLang(next) {
  try { localStorage.setItem(LANG_KEY, next); } catch { /* ignore */ }
  location.reload();
}

const EN = {
  // ---- page shell (index.html)
  'Saltar al contenido': 'Skip to content',
  'Navegación principal': 'Main navigation',
  'Arcade Cloud, inicio': 'Arcade Cloud, home',
  'Juegos': 'Games',
  'Acerca de': 'About',
  'Cambiar paleta': 'Change palette',
  'Cambiar paleta de colores': 'Change color palette',
  'Menú': 'Menu',
  'Cargando…': 'Loading…',
  '· Proyecto participante del Hackathon AWS de Código Facilito.': '· Entry in the Código Facilito AWS Hackathon.',
  'Código abierto, licencia MIT © 2026 ·': 'Open source, MIT license © 2026 ·',
  'Repositorio': 'Repository',
  '· Íconos de servicios: AWS Architecture Icons': '· Service icons: AWS Architecture Icons',
  'Naranja': 'Orange',
  'Claro (mucha luz)': 'Light (bright rooms)',

  // ---- errors and dialogs
  'No pudimos conectar': 'We could not connect',
  'Revisa tu conexión e inténtalo de nuevo.': 'Check your connection and try again.',
  'Reintentar': 'Retry',
  'Ir al inicio': 'Go home',
  'Algo salió mal. Inténtalo otra vez.': 'Something went wrong. Please try again.',
  '¿Seguro?': 'Are you sure?',
  'Aceptar': 'OK',
  'Cancelar': 'Cancel',
  'Cerrar': 'Close',

  // ---- home
  'Hackathon AWS · Código Facilito': 'AWS Hackathon · Código Facilito',
  'Los juegos de tu infancia,': 'The games we grew up with,',
  'ahora en la nube': 'now in the cloud',
  'Lotería, Pirinola, Papalote y Deploy fallido para aprender los servicios de AWS jugando, en salas privadas de hasta 16 personas con marcador, niveles y narración con voz.':
    'Lotería, Pirinola, Papalote and Failed Deploy: learn AWS services by playing, in private rooms of up to 16 people with a scoreboard, levels and voice narration.',
  'Jugar ahora': 'Play now',
  'Nuestra historia': 'Our story',
  'Minijuegos del Arcade': 'Arcade minigames',
  'Tradiciones mexicanas con un toque cloud y un reto de servicios de AWS. Elige uno para empezar tu sala.':
    'Mexican traditions with a cloud twist and an AWS services challenge. Pick one to start your room.',
  'Juega en': 'Play in a',
  'sala privada': 'private room',
  'Crea una sala para tu evento o aula y comparte el código. Hasta 16 personas, sin crear cuenta.':
    'Create a room for your event or class and share the code. Up to 16 people, no account needed.',
  'Crear sala': 'Create room',
  'Tu apodo': 'Your nickname',
  'Ej. NubeVeloz': 'e.g. SpeedyCloud',
  'Usa un apodo, no tu nombre completo. Lo ven las personas de la sala.': 'Use a nickname, not your full name. Everyone in the room sees it.',
  'Nombre de la sala': 'Room name',
  'Ej. Familia Lambda (opcional)': 'e.g. Lambda Family (optional)',
  'Sugerir un nombre gracioso': 'Suggest a funny name',
  'Opcional. Si lo dejas vacío, la sala recibe un nombre gracioso al azar.': 'Optional. Leave it empty and the room gets a funny random name.',
  'Temática': 'Theme',
  'Juego para empezar (se puede cambiar después)': 'First game (you can change it later)',
  'Juego inicial': 'First game',
  '¿Te invitaron?': 'Were you invited?',
  'Código de la sala': 'Room code',
  'Entrar a la sala': 'Join the room',
  '¿Ya jugabas en otro dispositivo?': 'Were you playing on another device?',
  'Código de regreso': 'Return code',
  'Pégalo y entras directo a tu sala con tu apodo y tus puntos. Lo sacas en la sala, con el botón "Mi código de regreso".':
    'Paste it and you go straight back to your room with your nickname and points. Get it inside the room with the "My return code" button.',
  'Volver a mi sala': 'Back to my room',
  'Tus salas recientes': 'Your recent rooms',
  'Esta temática no trae nombres de ejemplo.': 'This theme has no sample names.',
  'Primero escribe tu apodo.': 'Write your nickname first.',
  'El código tiene 6 caracteres.': 'The code has 6 characters.',
  'Listo, volviste. Entrando a tu sala...': 'Welcome back. Opening your room...',
  'Listo, volviste. Escribe el código de tu sala para entrar.': 'Welcome back. Type your room code to join.',
  'Lo nuevo en el': 'New in the',
  'Arcade': 'Arcade',
  'Multijugador en el navegador, resuelto con servicios serverless de AWS.': 'Multiplayer in the browser, built on serverless AWS services.',
  'Salas privadas': 'Private rooms',
  'Cada grupo juega con su código. Los datos de una sala nunca se mezclan con otra.': 'Each group plays with its own code. One room never sees another room\'s data.',
  'Marcador que se guarda': 'A scoreboard that lasts',
  'Vuelve el domingo siguiente y la sala conserva los puntos. El anfitrión puede reiniciarlos.': 'Come back next Sunday and the room still has its points. The host can reset them.',
  'Pausar, retirar y sumar': 'Pause, remove and add players',
  'Quien se aparta no entra en turnos ni suma puntos. Quien llega tarde entra en la siguiente ronda.': 'Whoever steps away skips turns and points. Latecomers join in the next round.',
  'Lotería sin trampa': 'Cheat-proof Lotería',
  'El servidor reparte los tableros y revisa cada "¡Lotería!" contra las cartas que de verdad salieron.': 'The server deals the boards and checks every "¡Lotería!" against the cards that were really called.',
  'Audio sin eco': 'Audio without echo',
  'La voz suena en el equipo del anfitrión. Los invitados entran en silencio para no hacer eco en la misma sala.': 'The voice plays on the host\'s device. Guests join muted so a shared room does not echo.',
  'Otras temáticas': 'Other themes',
  'Una temática es un archivo. El repositorio trae un generador con Amazon Bedrock para crear cartas ilustradas de cualquier materia.': 'A theme is a file. The repository includes an Amazon Bedrock generator to write cards for any subject.',

  // ---- game catalog
  'Lotería AWS': 'AWS Lotería',
  'Tableros de 4x4 repartidos por el servidor, narrador con voz de Amazon Polly y niveles como Cloud Practitioner (CLF-C02).':
    '4x4 boards dealt by the server, a caller voiced by Amazon Polly and levels such as Cloud Practitioner (CLF-C02).',
  'Hasta 16': 'Up to 16',
  'Niveles': 'Levels',
  'Pirinola Cloud': 'Cloud Pirinola',
  'La pirinola 3D de siempre: toma, pon y toma todo por turnos, con trivias de AWS y retos rompehielos.': 'The classic spinning top in 3D: take, put and take all in turns, with AWS trivia.',
  'Rompehielos': 'Icebreaker',
  'El Papalote de los Vientos': 'The Kite of the Winds',
  'Vuela sobre el pueblo, esquiva a la Bruja de Catemaco, cohetes y piñatas, y responde trivias en las nubes térmicas.': 'Fly over the town, dodge the Witch of Catemaco, fireworks and piñatas, and answer trivia in the thermal clouds.',
  'Cada quien vuela': 'Everyone flies',
  'Deploy fallido': 'Failed Deploy',
  'Adivina el servicio de AWS letra por letra. Cada error rompe una etapa del pipeline y a la sexta hay rollback. Con pistas y puntos para quien lo complete.':
    'Guess the AWS service letter by letter. Every miss breaks a pipeline stage and the sixth one means rollback. With hints and points for whoever completes it.',
  'Cooperativo': 'Co-op',

  // ---- room
  'Entrando…': 'Joining…',
  'No se pudo entrar.': 'Could not join.',
  'Escribe tu apodo para entrar.': 'Write your nickname to join.',
  'Te invitaron a una sala': 'You were invited to a room',
  'Elige cómo te verán las demás personas. Lo recordaremos en este navegador.': 'Choose how others will see you. This browser will remember it.',
  '¿Ya jugabas en esta sala desde otro dispositivo? Ve al inicio y usa "¿Ya jugabas en otro dispositivo?" con tu código de regreso.':
    'Already playing in this room on another device? Go home and use "Were you playing on another device?" with your return code.',
  'La sala ya no existe.': 'This room no longer exists.',
  'Ya no estás en esta sala.': 'You are no longer in this room.',
  '¡Lotería válida! +10 puntos.': 'Valid Lotería! +10 points.',
  'No se pudo completar la acción.': 'That action could not be completed.',
  'Estás en pausa: no entras en turnos ni sumas puntos.': 'You are paused: you skip turns and do not score.',
  'Volver al juego': 'Back to the game',
  'Cambiar el nombre de la sala': 'Rename the room',
  'Cambiar el nombre': 'Rename',
  'Código de invitación': 'Invitation code',
  'Copiar invitación': 'Copy invitation',
  'Audio activo': 'Sound on',
  'Silencio': 'Muted',
  'Salir': 'Leave',
  'Escribe un nombre para la sala.': 'Write a name for the room.',
  'Guardar': 'Save',
  'Esperando juego': 'Waiting for a game',
  'Elige un juego en el panel de anfitrión.': 'Pick a game in the host panel.',
  'La persona anfitriona elegirá el juego. Comparte el código para que lleguen más personas.': 'The host will pick the game. Share the code so more people can join.',
  'Panel de anfitrión': 'Host panel',
  'Todas las personas vuelven a 0 puntos. Esto no se puede deshacer.': 'Everyone goes back to 0 points. This cannot be undone.',
  '¿Reiniciar el marcador?': 'Reset the scoreboard?',
  'Reiniciar': 'Reset',
  'Reiniciar marcador': 'Reset scoreboard',
  'Juego de la sala': 'Room game',
  'La partida actual se cancela y se eligen servicios nuevos.': 'The current match is cancelled and new services are picked.',
  '¿Empezar una partida nueva?': 'Start a new match?',
  'La ronda actual se cancela y se reparte de nuevo.': 'The current round is cancelled and dealt again.',
  '¿Empezar una ronda nueva?': 'Start a new round?',
  'Empezar': 'Start',
  'Nueva partida': 'New match',
  'Iniciar partida': 'Start match',
  'Nueva ronda': 'New round',
  'Iniciar ronda': 'Start round',
  'Anfitrión': 'Host',
  'Canta': 'Caller',
  'Su turno': 'Their turn',
  'En pausa': 'Paused',
  'Salió': 'Left',
  'Reanudar': 'Resume',
  'Pausar': 'Pause',
  'Ceder narración': 'Hand over calling',
  'Retirar': 'Remove',
  '(tú)': '(you)',
  'Marcador de la sala': 'Room scoreboard',
  'Copiar enlace': 'Copy link',
  'Mi código de regreso': 'My return code',
  'Este navegador todavía no tiene un código de regreso.': 'This browser does not have a return code yet.',
  'Para seguir en otro celular o computadora: abre el sitio, toca "¿Ya jugabas en otro dispositivo?" y pega este código. Entras directo a esta sala con tu apodo y tus puntos. No tiene datos personales, pero quien lo tenga puede jugar como tú: no lo compartas.':
    'To continue on another phone or computer: open the site, tap "Were you playing on another device?" and paste this code. You go straight back to this room with your nickname and points. It holds no personal data, but whoever has it can play as you: do not share it.',
  'Tu código de regreso': 'Your return code',
  'Copiar código': 'Copy code',
  'Código copiado. Guárdalo en un lugar seguro.': 'Code copied. Keep it somewhere safe.',
  'Enlace copiado. Compártelo con tu grupo.': 'Link copied. Share it with your group.',
  'Tu marcador se conserva si vuelves con este mismo navegador.': 'Your score is kept if you come back with this same browser.',
  '¿Salir de la sala?': 'Leave the room?',

  // ---- Lotería
  '¿Nunca has jugado Lotería? Así se juega': 'Never played Lotería? Here is how',
  'Tu tablero:': 'Your board:',
  'cada quien recibe 16 cartas distintas. El servidor las reparte.': 'everyone gets 16 different cards, dealt by the server.',
  'El canto:': 'The call:',
  'quien narra saca una carta y se canta su frase y su nombre. La frase dice qué hace el servicio con un chiste.': 'the caller draws a card and its phrase and name are called. The phrase jokes about what the service does.',
  'Marcar:': 'Marking:',
  'si esa carta está en tu tablero, tócala para ponerle un frijol.': 'if that card is on your board, tap it to put a bean on it.',
  '¡Lotería!:': '¡Lotería!:',
  'cuando tengas las 16 marcadas, pulsa el botón. El servidor revisa que todas hayan salido de verdad.': 'when all 16 are marked, press the button. The server checks that every one was really called.',
  'Puntos:': 'Points:',
  'quien gana suma +10 puntos de sala. Si alguien canta antes de tiempo, solo se le avisa cuántas le faltan.': 'the winner gets +10 room points. If someone calls it too early, they are only told how many they are missing.',
  'Elegido': 'Selected',
  'Lotería': 'Lotería',
  'Esperando a que la persona anfitriona elija el nivel e inicie la ronda. Tu tablero llegará solo.': 'Waiting for the host to pick a level and start the round. Your board will arrive by itself.',
  'Siguiente ronda: elige el nivel': 'Next round: pick the level',
  'Elige el nivel de estudio': 'Pick the study level',
  'Los tableros se arman con las cartas del nivel. Tú cantas las cartas o le cedes la narración a alguien del marcador.': 'Boards are built from the level\'s cards. You call the cards or hand the calling to someone on the scoreboard.',
  'Repartir tableros e iniciar': 'Deal boards and start',
  'Voz del cantador': 'Caller voice',
  'Dulce': 'Sweet',
  'Clásico': 'Classic',
  'Con voz': 'With voice',
  'Silencioso': 'Silent',
  'Eres quien canta': 'You are the caller',
  'Presiona': 'Press',
  'Cantar carta': 'Call a card',
  'para empezar.': 'to start.',
  '¡Listos!': 'Ready!',
  'Pausar automático': 'Pause auto',
  'Automático cada 9 s': 'Auto every 9 s',
  'Entraste a media ronda: tu tablero llegará en la siguiente.': 'You joined mid-round: your board arrives in the next one.',
  'Carta activa': 'Current card',
  'Tablero de 4 por 4': '4 by 4 board',
  '¡Lotería!': '¡Lotería!',

  // ---- Pirinola
  'Toma 1': 'Take 1',
  'Pon 1': 'Put 1',
  'Toma 2': 'Take 2',
  'Pon 2': 'Put 2',
  'Todos ponen': 'Everyone puts',
  'Toma todo': 'Take all',
  'TOMA': 'TAKE',
  'PON': 'PUT',
  'TODOS': 'ALL',
  'PONEN': 'PUT',
  'TODO': 'ALL',
  '¡Girar pirinola!': 'Spin the top!',
  'Pirinola': 'Pirinola',
  'Toca la pirinola o el botón cuando sea tu turno': 'Tap the top or the button on your turn',
  '¡El rompehielos comunitario!': 'The icebreaker!',
  'Gira por turnos. "Toma" te da fichas del pozo y se quedan contigo. "Pon" te cuesta fichas, pero si contestas bien la trivia te proteges. Al final, el podio por fichas gana puntos de sala.':
    'Spin in turns. "Take" gives you chips from the pot and you keep them. "Put" costs you chips, but a right trivia answer protects you. At the end, the chip podium earns room points.',
  'Pozo': 'Pot',
  'fichas': 'chips',
  'Tú tienes': 'You have',
  'Resuelvan la tirada primero': 'Settle the spin first',
  'Esperando turno': 'Waiting for your turn',
  'Ronda sin iniciar': 'Round not started',
  '¡Es tu turno!': 'Your turn!',
  'Inicia la ronda desde el panel de anfitrión (mínimo 2 personas activas). Cada quien empieza con 10 fichas.': 'Start the round from the host panel (at least 2 active people). Everyone starts with 10 chips.',
  'La persona anfitriona iniciará la ronda.': 'The host will start the round.',
  'Podio:': 'Podium:',
  'El pozo estaba vacío: no tomas nada': 'The pot was empty: you take nothing',
  'A ti no te toca nada': 'Nothing for you this time',
  '¡Te protegiste! No pones nada': 'You are protected! You put nothing',
  'Contesta bien la trivia y no pagas.': 'Answer the trivia right and you do not pay.',
  'Todos ponen, pero tú no estabas en juego': 'Everyone puts, but you were not playing',
  'Todos ponen, pero no tienes fichas': 'Everyone puts, but you have no chips',
  'Elige una respuesta. Si aciertas, no pagas.': 'Pick an answer. Get it right and you do not pay.',
  'Estás en pausa: no participas en esta tirada.': 'You are paused: you sit out this spin.',
  'Contesta para no pagar:': 'Answer so you do not pay:',
  'Continuar (quien no contestó pone sus fichas)': 'Continue (whoever did not answer pays)',
  '¿Cómo se juega y cómo se ganan los puntos?': 'How to play and how to score',
  'Fichas:': 'Chips:',
  'son tu puntuación de la ronda. Todos empiezan con 10 y ponen 1 al pozo.': 'they are your score for the round. Everyone starts with 10 and puts 1 in the pot.',
  'Toma 1, Toma 2, Toma todo:': 'Take 1, Take 2, Take all:',
  'las fichas del pozo pasan a ti y se quedan. No tienes que hacer nada.': 'chips from the pot go to you and stay. You do not have to do anything.',
  'Pon 1, Pon 2:': 'Put 1, Put 2:',
  'debes poner fichas al pozo, pero puedes protegerte. Contesta bien la trivia y no pagas; si fallas, pagas.': 'you must put chips in the pot, but you can protect yourself. Answer the trivia right and you do not pay; miss it and you pay.',
  'Todos ponen:': 'Everyone puts:',
  'cada persona debe poner 1 ficha, y cada quien puede salvar la suya contestando bien la misma trivia.': 'each person must put 1 chip, and each one can save theirs by answering the same trivia right.',
  'Si alguien no contesta:': 'If someone does not answer:',
  'quien giró (o la persona anfitriona) pulsa Continuar y quien no respondió paga.': 'the spinner (or the host) presses Continue and whoever did not answer pays.',
  'Al terminar la ronda:': 'When the round ends:',
  'el podio por fichas gana +5, +3 y +1 puntos de sala. Las trivias no dan puntos: solo protegen tus fichas.': 'the chip podium earns +5, +3 and +1 room points. Trivia gives no points: it only protects your chips.',

  // ---- Deploy fallido
  'Alarma de CloudWatch': 'CloudWatch alarm',
  'Alarma': 'Alarm',
  'Servidor': 'Server',
  'Deploy fallido.': 'Failed Deploy.',
  'La sala adivina el nombre de un servicio de AWS. Cada letra incorrecta rompe una etapa del pipeline y a la sexta hay rollback. Quien completa el nombre gana +3 puntos.':
    'The room guesses the name of an AWS service. Every wrong letter breaks a pipeline stage and the sixth one means rollback. Whoever completes the name wins +3 points.',
  'Teclado de letras': 'Letter keyboard',
  'Pipeline de despliegue': 'Deployment pipeline',
  'Errores 5xx': '5xx errors',
  'Estado de la pila': 'Stack status',
  'Sin partida': 'No match',
  'Cada casilla es una letra del nombre': 'Each box is one letter of the name',
  'Inicia la partida desde el panel de anfitrión.': 'Start the match from the host panel.',
  'La persona anfitriona iniciará la partida.': 'The host will start the match.',
  '¡Tu turno!': 'Your turn!',
  'Toca una letra o escríbela en tu teclado.': 'Tap a letter or type it on your keyboard.',
  'Estás en pausa: no entras en turnos.': 'You are paused: you skip turns.',
  'Sin palabra': 'No word',
  'Pista: la rima (−1 intento)': 'Hint: the rhyme (−1 attempt)',
  'Pista: revelar una letra (−1 intento)': 'Hint: reveal a letter (−1 attempt)',
  'Inicia otra partida desde el panel de anfitrión.': 'Start another match from the host panel.',
  'La persona anfitriona puede iniciar otra partida.': 'The host can start another match.',
  'Ver resultado final': 'See final result',
  'Siguiente servicio': 'Next service',
  'Estás en pausa: otra persona avanzará.': 'You are paused: someone else will move on.',

  // ---- Papalote
  'Cada quien vuela su papalote.': 'Everyone flies their own kite.',
  'Esquiva a la Bruja de Catemaco, los cohetes de feria y las piñatas. Entra a las nubes térmicas de AWS y responde la trivia para ganar un escudo. Al chocar, cada 20 puntos de vuelo suman 1 punto al marcador de la sala (máximo 10 por vuelo).':
    'Dodge the Witch of Catemaco, the fair fireworks and the piñatas. Fly into the AWS thermal clouds and answer the trivia to earn a shield. When you crash, every 20 flight points add 1 point to the room scoreboard (up to 10 per flight).',
  'No se pudo cargar el juego. Recarga la página.': 'The game could not load. Reload the page.',
  'Obstáculos Tradicionales Esquivados': 'Traditional obstacles dodged',
  'Esquivados': 'Dodged',
  'Altitud del Papalote': 'Kite altitude',
  'Altímetro': 'Altimeter',
  'Íconos AWS Recolectados': 'AWS icons collected',
  'Íconos AWS': 'AWS icons',
  'Puntuación acumulada': 'Total score',
  'Puntuación': 'Score',
  'Puntos que sumarás al marcador de la sala al terminar el vuelo: cada 20 puntos = 1 (máximo 10)': 'Points you add to the room scoreboard when the flight ends: every 20 points = 1 (up to 10)',
  'Para la sala': 'For the room',
  'Escudo de Invulnerabilidad Mágica Neón': 'Magic neon invulnerability shield',
  'Escudo Neón': 'Neon shield',
  '¡Haz clic o presiona ESPACIO para dar un jalón de cuerda!': 'Click or press SPACE to tug the string!',
  '¡CORRIENTE TÉRMICA AWS REGISTRADA!': 'AWS THERMAL CURRENT DETECTED!',
  'Pregunta Cloud...': 'Cloud question...',
  '¡UPSS... SE ENREDÓ EL PAPALOTE!': 'OOPS... THE KITE GOT TANGLED!',
  'El viento hizo tambalear la cuerda.': 'The wind shook the string.',
  'OBSTÁCULOS ESQUIVADOS': 'OBSTACLES DODGED',
  'ÍCONOS AWS': 'AWS ICONS',
  'TOTAL PUNTOS': 'TOTAL POINTS',
  '¡VOLAR DE NUEVO! (Espacio)': 'FLY AGAIN! (Space)',
  'JALAR CUERDA (IMPULSO)': 'TUG THE STRING (BOOST)',
  'Controles: Clic en pantalla, Tap Táctil o Teclas': 'Controls: click, tap or keys',
  'ESPACIO': 'SPACE',
  'FLECHA ARRIBA': 'UP ARROW',
  'Aún sin puntos de sala: junta 20 puntos en un vuelo para sumar 1': 'No room points yet: score 20 in one flight to add 1',
  '¡Sigue intentando! ☁️': 'Keep trying! ☁️',
  '¡ESCUDO DE INVULNERABILIDAD NEÓN! (12s) +200 PTS 🛡️✨': 'NEON INVULNERABILITY SHIELD! (12s) +200 PTS 🛡️✨',

  // ---- About
  'Cuatro juegos web multijugador para aprender los servicios de AWS jugando. Salas privadas, marcador que se guarda y narración con voz, sin crear cuenta.':
    'Four multiplayer web games to learn AWS services by playing. Private rooms, a scoreboard that lasts and voice narration, with no account.',
  'Para qué sirve': 'What it is for',
  'Aprender AWS repitiendo una lista aburre. Aquí cada servicio es una carta, una trivia o una palabra por adivinar dentro de juegos tradicionales mexicanos. Al escucharlo y usarlo una y otra vez, el servicio se vuelve familiar.':
    'Learning AWS by repeating a list is boring. Here each service is a card, a trivia question or a word to guess inside traditional Mexican games. Hearing it and using it again and again makes the service familiar.',
  'Es para aulas, talleres y grupos de estudio. Cada persona juega en español o en inglés dentro de la misma sala.':
    'It is for classrooms, workshops and study groups. Each person plays in Spanish or English in the same room.',
  'Tecnologías de': 'Technologies:',
  'Todo es serverless y está definido con AWS CDK.': 'Everything is serverless and defined with AWS CDK.',
  'Por qué se hizo': 'Why it was made',
  'Hice Arcade Cloud como participante del': 'I built Arcade Cloud as an entry in the',
  'Hackathon AWS de Código Facilito': 'Código Facilito AWS Hackathon',
  '(11 al 14 de diciembre de 2026), en el reto de videojuegos.': '(December 11 to 14, 2026), in the video games challenge.',
  'Arcade Cloud junta juegos tradicionales mexicanos (': 'Arcade Cloud brings together traditional Mexican games (',
  ', papalote y ahorcado) con el aprendizaje de la nube.': ', kite flying and hangman) with learning the cloud.',
  'Repetir una lista de servicios de AWS aburre. En la Lotería cada carta se canta sin decir su nombre: "¡Más estricto que la suegra cuando pides permiso!" es AWS IAM. Para marcarla hay que saber qué hace, y al tercer canto ya no se olvida.':
    'Repeating a list of AWS services is boring. In Lotería each card is called without saying its name: "Stricter than your mother-in-law when you ask for permission!" is AWS IAM. To mark it you have to know what it does, and by the third call you will not forget it.',
  'Quien creció jugándolos ya se sabe las reglas; quien no, las aprende en un minuto con la guía de cada juego. Y como todo corre en el navegador, puedes jugar con amigos de otros países de Latinoamérica y compartirles un pedazo de estas tradiciones.':
    'If you grew up with these games you already know the rules; if not, each game\'s guide teaches you in a minute. Everything runs in the browser, so you can play with friends in other countries, each one in Spanish or English, and share a piece of these traditions.',
  'Los': 'The',
  'juegos': 'games',
  'Cómo se juega': 'How to play',
  'Crea una sala': 'Create a room',
  'Eliges apodo, nombre de sala, juego y temática.': 'Pick a nickname, room name, game and theme.',
  'Comparte el código': 'Share the code',
  'Se entra con un apodo, hasta 16 personas.': 'People join with a nickname, up to 16.',
  'Jueguen': 'Play',
  'El servidor reparte, guarda los secretos y valida cada jugada.': 'The server deals, keeps the secrets and validates every move.',
  'Vuelvan otro día': 'Come back another day',
  'El marcador se guarda 180 días desde la última actividad.': 'The scoreboard is kept for 180 days after the last activity.',
  'Qué lo hace': 'What makes it',
  'distinto': 'different',
  'Sin trampa': 'No cheating',
  'El servidor guarda el mazo, los tableros y la palabra secreta, y revisa cada jugada. El navegador solo dibuja.': 'The server keeps the deck, the boards and the secret word, and checks every move. The browser only draws.',
  'Puntos que duran': 'Points that last',
  'Marcador por sala, podio y niveles de estudio. El grupo vuelve otro día y sigue donde iba.': 'Room scoreboard, podium and study levels. The group comes back another day and picks up where it left off.',
  'Otra materia, mismo juego': 'Another subject, same game',
  'Una temática es un archivo. Viene una de AWS con 56 cartas y una de Python, y Amazon Bedrock puede redactar otras.': 'A theme is a file. It ships with an AWS theme of 56 cards (in Spanish and English) and a Python one, and Amazon Bedrock can draft others.',
  'Costo casi nulo': 'Near-zero cost',
  'Nada queda encendido cuando nadie juega. Lambda, DynamoDB y Cognito tienen capa gratuita permanente que cubre este uso.': 'Nothing stays running when nobody plays. Lambda, DynamoDB and Cognito have an always-free tier that covers this use.',
  'Sin material físico': 'No physical materials',
  'Ni tableros, ni cartas, ni fichas. Basta un dispositivo con navegador e internet.': 'No boards, cards or chips. A device with a browser and internet is enough.',
  'Cualquier pantalla': 'Any screen',
  'Celular, tableta, laptop o PC, sin instalar nada.': 'Phone, tablet, laptop or PC, nothing to install.',
  'Siempre disponible': 'Always available',
  'Servicios administrados que AWS reparte en varias zonas de disponibilidad. No hay servidor propio que apagar.': 'Managed services that AWS spreads across several Availability Zones. There is no server of our own to switch off.',
  'Código abierto': 'Open source',
  'Licencia MIT. Adáptalo a tu materia o tema editando un archivo.': 'MIT license. Adapt it to your subject or topic by editing one file.',
  'Sirve para aulas, talleres y grupos de estudio, presenciales o en línea. Si haces una temática, usa lugares, objetos y conceptos, y evita datos personales.': 'Good for classrooms, workshops and study groups, in person or online. If you make a theme, use places, objects and concepts, and avoid personal data.',
  'Qué hace cada servicio de': 'What each',
  'aquí': 'service does here',
  'Así viaja una jugada. Todo es serverless y está definido con AWS CDK.': 'This is how a move travels. Everything is serverless and defined with AWS CDK.',
  'Recorrido de una jugada': 'Path of a move',
  'Navegador': 'Browser',
  'Solo dibuja lo que recibe': 'Only draws what it receives',
  'Identidad sin cuenta': 'Identity without an account',
  'Verifica el token': 'Checks the token',
  'Reglas del juego': 'Game rules',
  'Salas y marcador': 'Rooms and scoreboard',
  'Polly, S3 y CloudFront': 'Polly, S3 and CloudFront',
  'Voz cacheada': 'Cached voice',
  'Publica el sitio y lo reconstruye con cada push a GitHub.': 'Publishes the site and rebuilds it on every push to GitHub.',
  'Entrega rápido el audio de la narración desde sitios cercanos a cada persona.': 'Delivers the narration audio fast from locations near each person.',
  'Guarda los audios que genera Polly, así cada carta se sintetiza una sola vez.': 'Stores the audio Polly generates, so each card is synthesized only once.',
  'Da una identidad a cada jugador sin pedir correo ni contraseña, y firma el token de la API.': 'Gives each player an identity without asking for email or password, and signs the API token.',
  'Recibe las jugadas, verifica el token y limita el tráfico.': 'Receives the moves, checks the token and limits traffic.',
  'Ejecuta las reglas de los juegos solo cuando alguien juega.': 'Runs the game rules only when someone plays.',
  'Guarda salas, jugadores y marcadores, y borra lo viejo solo con TTL.': 'Stores rooms, players and scoreboards, and deletes old data by itself with TTL.',
  'Canta las cartas de la Lotería con voz natural.': 'Calls the Lotería cards with a natural voice.',
  'Define toda la infraestructura como código para replicarla con un comando.': 'Defines all the infrastructure as code so one command replicates it.',
  'El repositorio es público para que puedas ver cómo funciona cada servicio, desplegarlo en tu cuenta con un comando y proponer mejoras. Lo siguiente es cambiar el sondeo cada 2 segundos por WebSocket, para que todo llegue al instante.':
    'The repository is public so you can see how each service works, deploy it to your account with one command and suggest improvements. Next up: replace the 2-second polling with WebSocket so everything arrives instantly.',
  '¿Tienes un juego tradicional de tu país?': 'Do you have a traditional game from your country?',
  'No necesitas programar. Con Kiro y el spec': 'You do not need to code. With Kiro and the',
  'explicas las reglas con tus palabras, Kiro te las repite para que las confirmes y escribe el juego. Con': 'spec you explain the rules in your own words, Kiro repeats them for you to confirm and writes the game. With',
  'cambias el contenido a otra materia o idioma.': 'you switch the content to another subject or language.',
  'Ver el repositorio': 'View the repository',
  'Cómo contribuir': 'How to contribute',
  'Licencias': 'Licenses',
  'Íconos de servicios: AWS Architecture Icons, según las guías de marca de AWS.': 'Service icons: AWS Architecture Icons, used under the AWS brand guidelines.',
  'Íconos de la interfaz: Font Awesome Free (CC BY 4.0, SIL OFL 1.1 y MIT).': 'Interface icons: Font Awesome Free (CC BY 4.0, SIL OFL 1.1 and MIT).',
  'Tipografías: Lilita One y Nunito (SIL Open Font License).': 'Fonts: Lilita One and Nunito (SIL Open Font License).',
  'Código: licencia MIT.': 'Code: MIT license.',

  // ---- About, updated
  'Lotería, Pirinola, papalote y ahorcado nacieron en México y en su cultura. Gracias a la nube, hoy se pueden jugar desde cualquier lugar, con los servicios de AWS como contenido.': 'Lotería, Pirinola, kite flying and hangman were born in Mexico and its culture. Thanks to the cloud, they can now be played from anywhere, with AWS services as the content.',
  'La idea no es memorizar. Cada carta se canta con una frase y su nombre: "¡Más estricto que la suegra cuando pides permiso! AWS IAM". Al escucharla una y otra vez, el servicio se vuelve familiar y entiendes qué hace.': 'The point is not to memorize. Each card is called with a phrase and its name: "Stricter than your mother-in-law when you ask for permission! AWS IAM". Hearing it again and again, the service becomes familiar and you understand what it does.',
  'Los cantos vienen incluidos y Amazon Polly los lee. Si quien narra tiene su propio chiste o anécdota para un servicio, pone el modo Silencioso y lo canta en voz alta.': 'The calls are included and Amazon Polly reads them. If the caller has their own joke or story for a service, they switch to Silent mode and say it out loud.',
  'Tampoco hace falta hablar el mismo idioma: cada persona elige español o inglés y todos juegan en la misma sala, porque lo que comparten es la dinámica.': 'Nobody needs to speak the same language either: each person picks Spanish or English and everyone plays in the same room, because what they share is the game.',
  'Una temática es un archivo: vienen AWS, en español e inglés, y Python. Para crear otra, quien despliega el proyecto corre un comando y Amazon Bedrock escribe el borrador, que se revisa antes de publicarlo.': 'A theme is a file: it ships with AWS, in Spanish and English, and Python. To make another one, whoever deploys the project runs a command and Amazon Bedrock writes a draft, which is reviewed before publishing.',
  'Opcional y fuera del juego: escribe el borrador de una temática nueva cuando quien despliega el proyecto corre npm run generate:theme.': 'Optional and outside the game: writes the draft of a new theme when whoever deploys the project runs npm run generate:theme.',
  'Una temática es un archivo. Quien despliega el proyecto puede pedirle a Amazon Bedrock un borrador con un comando, revisarlo y publicarlo. Bedrock no se usa mientras se juega.': 'A theme is a file. Whoever deploys the project can ask Amazon Bedrock for a draft with one command, review it and publish it. Bedrock is not used during play.',

  '¿Quieres otra materia u otro idioma? Hay dos caminos. Con Kiro, el agente de desarrollo por specs, pides "Usa el spec add-new-theme para crear una temática sobre <tema>": Kiro escribe el archivo y corre las pruebas. Sin agente, el comando npm run generate:theme le pide el borrador a Amazon Bedrock. En los dos casos revisas el resultado antes de publicarlo.': 'Want another subject or language? There are two ways. With Kiro, the spec-driven development agent, you ask "Use the add-new-theme spec to create a theme about <topic>": Kiro writes the file and runs the tests. Without an agent, the npm run generate:theme command asks Amazon Bedrock for a draft. Either way you review the result before publishing.',

  // ---- server messages (the API answers in Spanish)
  'Esa letra ya se probó.': 'That letter was already tried.',
  'Acción desconocida.': 'Unknown action.',
  'Opción inválida.': 'Invalid option.',
  'Ese juego no existe.': 'That game does not exist.',
  'Elige una letra o un número.': 'Pick a letter or a number.',
  'Nivel no existe.': 'That level does not exist.',
  'Escribe un nombre para la sala (máx. 30 letras).': 'Write a room name (max. 30 characters).',
  'Escribe un apodo (máx. 20 letras).': 'Write a nickname (max. 20 characters).',
  'No se pudo crear la sala, reintenta.': 'The room could not be created, try again.',
  'Conflicto de versión, reintenta.': 'Version conflict, try again.',
  'Sala ocupada, reintenta.': 'The room is busy, try again.',
  'Ya salieron todas las cartas.': 'All the cards have been called.',
  'Solo el narrador saca cartas.': 'Only the caller draws cards.',
  'Solo la persona anfitriona puede hacer esto.': 'Only the host can do this.',
  'Solo quien giró o la persona anfitriona puede continuar.': 'Only the spinner or the host can continue.',
  'El Papalote no tiene rondas: cada quien vuela cuando quiera.': 'The Kite has no rounds: everyone flies whenever they like.',
  'La persona anfitriona te retiró de esta sala.': 'The host removed you from this room.',
  'Esa persona ya salió.': 'That person already left.',
  'Se necesita al menos una persona activa.': 'At least one active person is needed.',
  'Se necesitan al menos 2 jugadores activos.': 'At least 2 active players are needed.',
  'Si pides una pista se rompe el despliegue. Arriesga una letra.': 'A hint now would break the deploy. Risk a letter.',
  'Carta no encontrada.': 'Card not found.',
  'Elige un juego primero.': 'Pick a game first.',
  'Ya usaste las dos pistas.': 'You already used both hints.',
  'Jugador no encontrado.': 'Player not found.',
  'No hay una pregunta abierta.': 'There is no open question.',
  'Sala no encontrada.': 'Room not found.',
  'Temática no encontrada.': 'Theme not found.',
  'No hay nada pendiente.': 'Nothing is pending.',
  'No estás en esta sala.': 'You are not in this room.',
  'La sala no está jugando Papalote.': 'The room is not playing the Kite.',
  'No hay ronda de Lotería en curso.': 'No Lotería round is running.',
  'No hay ronda de Pirinola en curso.': 'No Pirinola round is running.',
  'No hay ronda en curso.': 'No round is running.',
  'No hay una partida de Deploy en curso.': 'No Failed Deploy match is running.',
  'La pregunta ya no existe.': 'The question no longer exists.',
  'No es tu turno.': 'It is not your turn.',
  'No hay una palabra en juego.': 'There is no word in play.',
  'Solo falta una letra: ¡tú puedes!': 'Only one letter left: you can do it!',
  'Estás en pausa.': 'You are paused.',
  'Estás en pausa; reanuda para jugar.': 'You are paused; resume to play.',
  'Estás en pausa; reanuda para sumar puntos.': 'You are paused; resume to score.',
  'Primero termina este servicio.': 'Finish this service first.',
  'Esta ronda ya terminó.': 'This round is over.',
  'Espera unos segundos antes de registrar otro vuelo.': 'Wait a few seconds before logging another flight.',
  'Primero resuelvan la tirada anterior.': 'Settle the previous spin first.',
  'Ese código no está completo. Cópialo otra vez desde "Mi código de regreso".': 'That code is incomplete. Copy it again from "My return code".',
  'Ese código no corresponde a ningún jugador.': 'That code does not match any player.',
};

// Text with numbers or names inside. Each pattern must match the whole (trimmed) text.
const chips = (s) => s.replace(/(\d+) fichas\b/g, '$1 chips').replace(/(\d+) ficha\b/g, '$1 chip');
const RULES = [
  [/^Sala (\w{6})$/, 'Room $1'],
  [/^(\d)\. (.+)$/, (m, n, title) => `${n}. ${EN[title] ?? title}`],
  [/^Portada de (.+)$/, 'Cover of $1'],
  [/^Paleta: (.+)$/, (m, p) => `Palette: ${EN[p] ?? p}`],
  [/^Mejor vuelo (\d+)$/, 'Best flight $1'],
  [/^(\d+) servicios? completados?$/, (m, n) => `${n} ${n === '1' ? 'service' : 'services'} completed`],
  [/^(\d+) loterías$/, '$1 wins'],
  [/^(.+) saldrá de la sala y no podrá volver a entrar\.$/, '$1 will leave the room and cannot join again.'],
  [/^¿Retirar a (.+)\?$/, 'Remove $1?'],
  [/^(\d+)\/16 personas · se guarda entre sesiones$/, '$1/16 people · kept between sessions'],
  [/^Cartas cantadas: (\d+) \/ (\d+)$/, 'Cards called: $1 / $2'],
  [/^Tu tablero · ronda (\d+)$/, 'Your board · round $1'],
  [/^Canta: (.+)\. Toca cada carta para poner tu frijol\.$/, 'Caller: $1. Tap each card to put your bean.'],
  [/^Carta (\d+)$/, 'Card $1'],
  [/^Ya salieron \((\d+)\)$/, 'Already called ($1)'],
  [/^¡Lotería de (.+)! \+10 puntos para el marcador$/, 'Lotería for $1! +10 points on the scoreboard'],
  [/^Turno de (.+)\. Mientras tanto, ¡ayúdale a pensar!$/, '$1\'s turn. Meanwhile, help them think!'],
  [/^Turno de (.+)$/, '$1\'s turn'],
  [/^(.+) giró "(.+)"\. Pozo: (\d+)\.$/, (m, who, f, pot) => `${who} spun "${EN[f] ?? f}". Pot: ${pot}.`],
  [/^¡Te llevas TODO el pozo: (.+)!$/, (m, n) => `You take the WHOLE pot: ${chips(n)}!`],
  [/^¡Tomas (.+) del pozo!$/, (m, n) => `You take ${chips(n)} from the pot!`],
  [/^(.*)Ya son tuyas, no tienes que hacer nada\.$/, (m, s) => `${tr(s.trim()) ?? s}${s ? ' ' : ''}They are yours, nothing else to do.`.trim()],
  [/^(.+) toma (.+) del pozo\.$/, (m, who, n) => `${who} takes ${chips(n)} from the pot.`],
  [/^(.+) no toma nada: el pozo estaba vacío\.$/, '$1 takes nothing: the pot was empty.'],
  [/^Fallaste: pones (.+)$/, (m, n) => `Missed: you put ${chips(n)}`],
  [/^Todos ponen: te toca poner (.+)$/, (m, n) => `Everyone puts: you owe ${chips(n)}`],
  [/^Te toca poner (.+)$/, (m, n) => `You owe ${chips(n)}`],
  [/^Pusiste (.+)$/, (m, n) => `You put ${chips(n)}`],
  [/^(.*)No contestaste a tiempo\.$/, (m, s) => `${s ? `${tr(s.trim()) ?? s} ` : ''}You did not answer in time.`],
  [/^(.+) se protegió\.$/, '$1 is protected.'],
  [/^(.+) debe contestar para no poner (.+)\.$/, (m, who, n) => `${who} must answer to avoid putting ${chips(n)}.`],
  [/^Trivia · salió "(.+)"$/, (m, f) => `Trivia · landed on "${EN[f] ?? f}"`],
  [/^¡Correcto! Te proteges y no pones nada\.(.*)$/, 'Correct! You are protected and put nothing.$1'],
  [/^Casi\. La respuesta es: (.+)$/, 'Close. The answer is: $1'],
  [/^La respuesta era: (.+)$/, 'The answer was: $1'],
  [/^Responde cada quien por su cuenta\. Tú no pagas nada en esta tirada\.$/, 'Everyone answers on their own. You pay nothing this spin.'],
  [/^Responde (.+)\. Tú no pagas nada en esta tirada\.$/, '$1 answers. You pay nothing this spin.'],
  [/^Pregunta de la tirada(.*)$/, (m, s) => `Question for this spin${s.replace(/ de /, ' for ')}`],
  [/^Falta por contestar: (.+)$/, 'Still to answer: $1'],
  [/^Podio: (.+)$/, 'Podium: $1'],
  [/^(\d+) fichas?$/, (m) => chips(m)],
  [/^Servicio (\d+) de (\d+)$/, 'Service $1 of $2'],
  [/^Intentos: (\d+) de (\d+)$/, 'Attempts: $1 of $2'],
  [/^Palabra: (.+)$/, (m, s) => `Word: ${s.replace(/letra oculta/g, 'hidden letter')}`],
  [/^Pista de la Lotería: (.+)$/, 'Lotería hint: $1'],
  [/^Letra (.)(, acierto|, fallo)?$/, (m, l, r) => `Letter ${l}${r === ', acierto' ? ', hit' : r === ', fallo' ? ', miss' : ''}`],
  [/^✓ (.+) probó la letra (.): correcta$/, '✓ $1 tried the letter $2: correct'],
  [/^✗ (.+) probó la letra (.): ERROR, se rompe una etapa$/, '✗ $1 tried the letter $2: ERROR, a stage breaks'],
  [/^ℹ (.+) pidió la pista de la rima \(−1 intento\)$/, 'ℹ $1 asked for the rhyme hint (−1 attempt)'],
  [/^ℹ (.+) reveló la letra (.) \(−1 intento\)$/, 'ℹ $1 revealed the letter $2 (−1 attempt)'],
  [/^Resultado: (\d+) de (\d+) servicios desplegados$/, 'Result: $1 of $2 services deployed'],
  [/^· lo completó (.+) \(\+3\)$/, '· completed by $1 (+3)'],
  [/^(.+) completó «(.+)» y gana \+3 puntos\.$/, '$1 completed «$2» and wins +3 points.'],
  [/^El despliegue falló\. Era «(.+)»\.$/, 'The deploy failed. It was «$1».'],
  [/^Vuelo de (\d+) pts: \+(\d+) puntos? en el marcador de la sala\.$/, (m, f, p) => `Flight of ${f} pts: +${p} ${p === '1' ? 'point' : 'points'} on the room scoreboard.`],
  [/^Vuelo de (\d+) pts\. Con 20 pts sumas 1 punto a la sala\.$/, 'Flight of $1 pts. With 20 pts you add 1 point to the room.'],
  [/^\+(\d+) puntos? para el marcador de la sala \(cada 20 pts = 1, máximo 10\)$/, (m, p) => `+${p} ${p === '1' ? 'point' : 'points'} for the room scoreboard (every 20 pts = 1, up to 10)`],
  [/^¡Casi! La respuesta era: (.+)$/, 'Close! The answer was: $1'],
  [/^¡Casi! (.+)$/, 'Close! $1'],
  [/^(.+) \((\d+) cartas\)$/, '$1 ($2 cards)'],
  [/^(\d+) cartas$/, '$1 cards'],
  [/^(\d+) a (\d+)$/, '$1 to $2'],
  [/^· queda 1 giro$/, '· 1 spin left'],
  [/^· quedan (\d+) giros$/, '· $1 spins left'],
  [/^(\d+) letras?( en (\d+) palabras)?$/, (m, n, x, w) => `${n} ${n === '1' ? 'letter' : 'letters'}${w ? ` in ${w} words` : ''}`],
  [/^Todavía no: te faltan (\d+) cartas por salir\.$/, 'Not yet: you are missing $1 cards.'],
  [/^El nivel necesita al menos (\d+) cartas\.$/, 'The level needs at least $1 cards.'],
  [/^La sala está llena \((\d+) jugadores\)\.$/, 'The room is full ($1 players).'],
  [/^Llegaste al límite de (\d+) salas nuevas por día\. Vuelve mañana o usa una de tus salas recientes\.$/, 'You reached the limit of $1 new rooms per day. Come back tomorrow or use one of your recent rooms.'],
];

/** Translation of one piece of text, or null if there is none. */
function tr(text) {
  if (Object.prototype.hasOwnProperty.call(EN, text)) return EN[text];
  for (const [re, out] of RULES) {
    if (re.test(text)) return text.replace(re, out);
  }
  return null;
}

/** For code that builds text itself (canvas labels, document title). Returns the Spanish text in Spanish mode. */
export function t(text) {
  if (lang === 'es') return text;
  return tr(text) ?? text;
}

const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
const SKIP = 'script,style,code,textarea,[translate="no"],[data-no-i18n]';

function translateText(node) {
  const raw = node.nodeValue;
  const text = raw.trim();
  if (!text || !/[A-Za-zÁÉÍÓÚáéíóúÑñ¡¿]/.test(text)) return;
  const out = tr(text);
  if (out == null || out === text) return;
  const lead = raw.match(/^\s*/)[0];
  const tail = raw.match(/\s*$/)[0];
  node.nodeValue = lead + out + tail;
}

function translateElement(el) {
  for (const a of ATTRS) {
    const v = el.getAttribute?.(a);
    if (!v) continue;
    const out = tr(v.trim());
    if (out != null && out !== v) el.setAttribute(a, out);
  }
}

function translateTree(root) {
  if (root.nodeType === Node.TEXT_NODE) {
    if (!root.parentElement?.closest(SKIP)) translateText(root);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE || root.closest(SKIP)) return;
  translateElement(root);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeType === Node.ELEMENT_NODE && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) translateText(n);
    else translateElement(n);
  }
}

/** Sets the page language, wires the ES/EN buttons and, in English, translates everything the site renders. */
export function initI18n() {
  document.documentElement.lang = lang;
  window.arcadeT = t; // for the classic (non-module) Papalote script
  document.querySelectorAll('[data-lang-toggle]').forEach((b) => {
    b.textContent = lang === 'es' ? 'EN' : 'ES';
    b.setAttribute('aria-label', lang === 'es' ? 'Cambiar idioma a inglés' : 'Cambiar idioma a español');
    b.addEventListener('click', () => setLang(lang === 'es' ? 'en' : 'es'));
  });
  if (lang === 'es') return;
  EN['Cambiar idioma a español'] = 'Change language to Spanish';
  document.title = 'Arcade Cloud: the games we grew up with, now in the cloud';
  document.querySelector('meta[name="description"]')?.setAttribute('content',
    'Four multiplayer web games to learn AWS by playing: Lotería, Pirinola, Kite and Failed Deploy, in private rooms with a scoreboard, levels and voice narration.');
  translateTree(document.body);
  new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') translateTree(r.target);
      else if (r.type === 'attributes') translateElement(r.target);
      else r.addedNodes.forEach(translateTree);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
