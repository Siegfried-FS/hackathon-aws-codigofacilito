# Guion del video: Arcade Cloud (objetivo 4:40, límite duro 5:00)

Reto: **Videojuegos**. Pesos del reglamento: uso de AWS 35 %, impacto 25 %, innovación 25 %, software funcional 15 %. El bloque de AWS es el más largo por eso.

Demo: https://main.dxvgwnj4b88fe.amplifyapp.com · Repo: https://github.com/Siegfried-FS/hackathon-aws-codigofacilito

## Cómo grabar

1. **Voz.** Dos opciones:
   - Tu voz: un archivo por bloque (`01.m4a`, `02.m4a`...), cuarto sin eco, celular a un palmo de la boca.
   - Amazon Polly (voz generativa `Andres` o `Mia`, es-MX): se genera un mp3 por bloque desde este guion. Si la usas, el bloque 01 lo dice en una frase.
2. **Pantalla después**, sin voz, siguiendo la columna "Pantalla". Graba de más; se recorta al armar.
3. Las cartas salen al azar. Si no sale la que menciona el guion, se cambia el nombre en la voz.
4. El video se arma con ffmpeg: audio de cada bloque sobre su grabación de pantalla.

## Guion

| # | Tiempo | Pantalla | Voz |
|---|---|---|---|
| 01 | 0:00-0:15 | Negro y luego la carta de AWS IAM con su ícono | (cantado) "¡Más estricto que la suegra cuando pides permiso...! ¡AWS IAM!" (pausa) "No tienes que memorizarlo. Lo vas a oír otra vez, y otra, y sin darte cuenta ya sabes que IAM es el que da los permisos." |
| 02 | 0:15-0:45 | Portada del sitio con los cuatro juegos | "¿Cuántos en México no pasamos un fin de semana con la familia jugando lotería, pirinola, papalote o ahorcado? Para tenerlos juntos armé Arcade Cloud: los juegos de tu infancia, llevados a la nube con AWS. No es solo aprender servicios, también es convivir: entras desde cualquier navegador con amigos de Colombia, Chile, Argentina o Japón, en español o en inglés, y las reglas vienen ahí mismo." |
| 03 | 0:45-1:10 | Crear sala en la laptop. El celular abre el enlace con `?lang=en` y entra con un apodo | "Creo una sala y comparto el código. Desde el celular entro solo con un apodo: sin correo y sin contraseña. El celular está en inglés y la laptop en español, y es la misma partida." |
| 04 | 1:10-1:40 | Lotería: nivel Cloud Practitioner, cantar dos cartas; tocar "Silencioso" | "Elijo el nivel Cloud Practitioner. Cada quien recibe un tablero distinto y canta Amazon Polly. Cada canto se genera una sola vez y se guarda en S3. Si traes tu propio chiste para un servicio, pones Silencioso y lo cantas tú." |
| 05 | 1:40-1:55 | El celular pulsa "¡Lotería!" con el tablero casi vacío y aparece el rechazo | "Y nunca falta el compadre que grita Lotería con tres frijoles." (pausa) "El servidor revisa las cartas que de verdad salieron. Aquí no se hace trampa, compadre." |
| 06 | 1:55-2:25 | Deploy fallido: una letra buena, una mala que rompe una etapa, pedir una pista | "Deploy fallido es el ahorcado, pero de ingenieros. Adivinamos un servicio de AWS letra por letra. Cada letra mala rompe una etapa del pipeline, y a la sexta: rollback. La palabra nunca llega al navegador, así que ni abriendo el inspector se vale espiar." |
| 07 | 2:25-2:45 | Pirinola: girar, caer en "pon", contestar la trivia | "En la Pirinola, si te toca poner fichas, te salvas contestando bien una trivia de AWS. Aquí saber de nube te ahorra dinero, aunque sea de mentiritas." |
| 08 | 2:45-3:05 | Papalote unos segundos; luego el marcador y "Mi código de regreso" | "En el Papalote vuelas sobre el pueblo, esquivas a la Bruja de Catemaco y contestas en las nubes. Todo suma al mismo marcador, que se guarda 180 días. Si cambias de celular, tu código de regreso te devuelve a tu lugar." |
| 09 | 3:05-4:00 | "Acerca de" con los servicios de AWS, o `docs/ARCHITECTURE.md`; señalar cada servicio al nombrarlo | "Lo que pasa por dentro cuando marco una carta. Amplify publica el sitio cada vez que subo cambios a GitHub. La jugada sale con un token de Cognito. API Gateway revisa ese token y frena a quien mande de más. Lambda aplica las reglas. DynamoDB, más rápida que el chisme de la vecina, guarda la sala y el marcador, y borra sola lo que ya nadie usa. Polly canta, S3 guarda el audio y CloudFront lo entrega rápido. Todo está escrito en CDK: con un comando lo despliegas en tu cuenta." (pausa) "¿Cuánto me ha costado correrlo hasta ahora? Cero dólares. Cuando nadie juega, no hay nada prendido." |
| 10 | 4:00-4:22 | `themes/python-basico/theme.json` en el editor; después `.kiro/specs/` | "El juego no sabe nada de AWS: el contenido vive en un archivo. Este es de Python, mismas reglas, otra materia. Para crear otro le pides a Kiro, con un spec, que lo escriba y lo pruebe, o Amazon Bedrock arma el borrador. Y si en tu país hay otro juego tradicional, se lo explicas a Kiro y lo agrega." |
| 11 | 4:22-4:40 | Repo en GitHub y la URL de la demo grande en pantalla | "Falta mejorar cosas: hoy la sala se actualiza cada dos segundos, y lo siguiente es WebSocket. Pero ya se juega completo, desde cualquier pantalla. Arma tu sala con tu grupo y canta la primera carta." (pausa) "¡Corre y se va!" |

Cuenta: unas 560 palabras de voz, de 4:20 a 4:40 a 130 palabras por minuto, más pausas.

## Lista antes de grabar

- Usa solo la URL nueva: `main.dxvgwnj4b88fe.amplifyapp.com`.
- Dos salas listas: una con `aws-cloud` y otra con `python-basico`.
- En el celular, abre la invitación con `?lang=en` antes del `#`.
- Ensaya el "¡Lotería!" falso y la letra mala de Deploy fallido.
- Si el video pasa de 4:45, recorta primero los bloques 07 y 08, nunca el 09.
- Sube el video a YouTube como "No listado", prueba el enlace en una ventana privada y pégalo en el README.
