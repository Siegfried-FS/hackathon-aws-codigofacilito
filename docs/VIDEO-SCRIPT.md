# Guion del video: Arcade Cloud (objetivo 4:40, límite duro 5:00)

Reto: **Videojuegos**. Pesos del reglamento: uso de AWS 35 %, impacto 25 %, innovación 25 %, software funcional 15 %. El bloque de AWS es el más largo por eso.

Idea central: la Lotería se canta con chismes de vecina y regaños de suegra, y así se aprende AWS. El video se cuenta como una partida: empieza con un canto, se juega y termina con "¡corre y se va!".

Reglas que lo afectan: máximo 5:00, un solo video, puede ser solo voz. Mentores: problema breve, el juego funcionando explica el resto, no explicar código, voz propia, no ser modesto.

Marco: `guion-del-toro` (escena al inicio, mostrar antes de explicar, un defecto reconocido, cierre con personas) y `aws-content-creator` (sin emojis, sin frases de manual, datos comprobables).

## Cómo grabar

1. **Audio primero**, con tu voz, en un cuarto sin eco y el celular a un palmo de la boca. Un archivo por bloque: `01.m4a`, `02.m4a`... Si te trabas, repite el bloque completo en el mismo archivo; yo elijo la mejor toma.
2. Antes de cada bloque, 2 segundos de silencio. Habla como si le contaras a un amigo, no leas de corrido. Los `(pausa)` son un segundo de silencio.
3. **Pantalla después**, sin voz, siguiendo la columna "Pantalla". Graba de más; yo recorto.
4. Las cartas salen al azar. Si no sale la carta que menciona el guion, di la que salga; no vale la pena repetir la partida.
5. Pásame los audios y las grabaciones de pantalla y yo armo el video con ffmpeg.

## Guion

| # | Tiempo | Pantalla | Voz |
|---|---|---|---|
| 01 | 0:00-0:18 | Negro y luego la carta de AWS IAM con su ícono | (cantado, como gritón de feria) "¡Más estricto que la suegra cuando pides permiso...! ¡AWS IAM!" (pausa) "No tienes que memorizarlo. Lo vas a oír otra vez, y otra, y sin darte cuenta ya sabes que IAM es el que da los permisos." |
| 02 | 0:18-0:38 | Portada del sitio con las cuatro portadas de juego | "Lotería, Pirinola, papalote y ahorcado nacieron en México. Esto es Arcade Cloud: los mismos juegos, multijugador en el navegador, con los servicios de AWS como contenido. Y gracias a la nube, se juegan desde cualquier lugar." |
| 03 | 0:38-1:10 | Crear sala en la laptop (en español). El celular abre el enlace con `?lang=en` y entra con un apodo; tocar el botón EN/ES | "Creo una sala y comparto el código. Desde el celular entro con un apodo: sin correo, sin contraseña, sin cuenta de Google, así pueden jugar hasta los más chicos. Y miren: el celular está en inglés y la laptop en español. Es la misma sala y la misma partida. Para jugar no hace falta hablar el mismo idioma, solo entender la dinámica." |
| 04 | 1:10-1:45 | Lotería: nivel Cloud Practitioner, iniciar, cantar dos cartas con voz; luego tocar "Silencioso" | "Elijo el nivel Cloud Practitioner. Cada quien tiene un tablero distinto y canta Amazon Polly. Cada canto se genera una sola vez y se guarda en S3. Y si tienes tu propio chiste para un servicio, pones el modo Silencioso y lo cantas tú. Los cantos de la caja son para quien no trae los suyos." |
| 05 | 1:45-2:00 | El celular pulsa "¡Lotería!" con el tablero casi vacío y aparece el rechazo | "Y nunca falta el compadre que grita Lotería con tres frijoles." (pausa) "El servidor revisa las cartas que de verdad salieron. Le faltan dieciséis. Aquí no se hace trampa, compadre." |
| 06 | 2:00-2:30 | Deploy fallido: una letra buena, una mala que rompe una etapa, pedir una pista | "Deploy fallido es el ahorcado, pero de ingenieros. Adivinamos un servicio de AWS letra por letra. Cada letra mala rompe una etapa del pipeline, y a la sexta: rollback. Las pistas son los mismos cantos de la Lotería. Y la palabra nunca llega al navegador, así que ni abriendo el inspector se vale espiar." |
| 07 | 2:30-2:50 | Pirinola: girar, caer en "pon", contestar la trivia y salvar las fichas | "En la Pirinola, si te toca poner fichas, te salvas contestando bien una trivia de AWS. Aquí saber de nube literalmente te ahorra dinero, aunque sea de mentiritas." |
| 08 | 2:50-3:10 | Papalote unos segundos; luego el marcador y el botón "Mi código de regreso" | "Y el Papalote: vuelas sobre el pueblo, esquivas a la Bruja de Catemaco y contestas en las nubes. Todo suma al mismo marcador, que se guarda 180 días. Y si cambias de celular, tu código de regreso te devuelve a tu lugar." |
| 09 | 3:10-4:05 | Recorrido de una jugada en "Acerca de" o el diagrama de `docs/ARCHITECTURE.md`; señalar cada servicio cuando se nombra | "Ahora, lo que pasa por dentro cuando marco una carta. Amplify publica el sitio cada vez que subo cambios a GitHub. La jugada sale con un token de Cognito. API Gateway revisa ese token y frena a quien mande de más. Lambda aplica las reglas del juego. DynamoDB, que en la Lotería es más rápida que el chisme de la vecina, guarda la sala y el marcador, y borra sola lo que ya nadie usa. Polly canta, S3 guarda el audio y CloudFront lo entrega rápido. Todo está escrito en CDK: con un comando lo tienes en tu cuenta." (pausa) "¿Cuánto me ha costado? Del uno al doce de diciembre: cero dólares. Cuando nadie juega, no hay nada prendido." |
| 10 | 4:05-4:28 | `themes/python-basico/theme.json` en el editor; después `.kiro/specs/` | "El juego no sabe nada de AWS: el contenido vive en un archivo. Este es de Python, mismas reglas, otra materia. Para crear otro le pides a Kiro, con un spec, que lo escriba y lo pruebe, o corres un comando y Amazon Bedrock arma el borrador. Y si en tu país tienen otro juego tradicional, se lo explicas a Kiro y lo agrega." |
| 11 | 4:28-4:42 | Repositorio en GitHub y la URL del demo grande en pantalla | "Todavía hay cosas por mejorar: hoy la sala se actualiza cada dos segundos, y lo siguiente es WebSocket. Pero ya se juega completo, desde cualquier pantalla. Entra, arma tu sala con tu grupo y canta la primera carta." (pausa) "¡Corre y se va!" |

Cuenta: 576 palabras de voz, unos 4:30 a 4:45 a ritmo de plática (130 palabras por minuto) más las pausas.

## Lista antes de grabar

- Dos salas listas: una con `aws-cloud` y otra con `python-basico`.
- En el celular, abre la invitación con `?lang=en` antes del `#` para mostrar la sala en dos idiomas.
- Celular con sesión limpia y audio del anfitrión activo.
- Ensaya el "¡Lotería!" falso y la letra mala de Deploy fallido.
- Lee cada bloque en voz alta una vez antes de grabarlo. Si una frase se traba, dila con tus palabras.
- Si el video pasa de 4:45, recorta primero los bloques 07 y 08, nunca el 09.
- Sube el video a YouTube como "No listado", prueba el enlace en una ventana privada y pégalo en el README.
