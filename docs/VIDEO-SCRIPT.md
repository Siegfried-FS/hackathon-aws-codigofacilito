# Guion del video

Voz de Roberto Flores Segundo, en 12 bloques. Cada bloque corresponde a una escena del video. Lo que está entre paréntesis son indicaciones de grabación.


**Bloque 1 · El canto** *(cántalo como en la feria; luego, tranquilo)*

¡Más estricto que la suegra cuando pides permiso…! ¡AWS IAM!
No tienes que memorizarlo. Lo vas a oír otra vez, y otra, y sin darte cuenta ya sabes que IAM es el que da los permisos.

**Bloque 2 · Qué es**

Lotería, Pirinola, papalote y ahorcado: los juegos de nuestra infancia. Esto es Arcade Cloud. Son los mismos juegos, multijugador en el navegador, con los servicios de AWS como contenido. Y gracias a la nube, se juegan desde cualquier lugar.

**Bloque 3 · Una sala, dos idiomas**

Creo una sala y comparto el código. Desde el celular entro solo con un apodo: sin correo, sin contraseña, sin cuenta de Google. Así pueden jugar hasta los más chicos.
Y miren: el celular está en inglés y la laptop en español. Es la misma sala y la misma partida. Para jugar no hace falta hablar el mismo idioma, solo entender la dinámica.

**Bloque 4 · Lotería con Polly** *(después de "Amazon Polly" haz una pausa de 2 segundos; ahí entra la voz del juego)*

Elijo el nivel Cloud Practitioner. Cada quien tiene un tablero distinto, y canta… Amazon Polly.
*(pausa)*
Cada canto se genera una sola vez, se guarda en S3 y CloudFront lo entrega. Y si tienes tu propio chiste para un servicio, pones el modo Silencioso y lo cantas tú.

**Bloque 5 · Sin trampa**

Y nunca falta el compadre que grita "¡Lotería!" con tres frijolitos. El servidor revisa las cartas que de verdad salieron: le faltan dieciséis. Aquí no se hace trampa. El mazo vive en DynamoDB y nunca llega al navegador.

**Bloque 6 · Deploy fallido**

Deploy fallido es el ahorcado, pero de ingenieros. Adivinamos un servicio de AWS letra por letra. Cada letra mala rompe una etapa del pipeline, y a la sexta: rollback. La palabra nunca llega al navegador, así que ni abriendo el inspector se vale espiar.

**Bloque 7 · Pirinola**

En la Pirinola, si te toca poner fichas, te salvas contestando bien una trivia de AWS. Aquí saber de nube literalmente te ahorra fichas. Bueno, de mentiritas.

**Bloque 8 · Papalote y marcador**

Y el Papalote: vuelas sobre el pueblo, esquivas a la Bruja de Catemaco y contestas en las nubes. Todo suma al mismo marcador, que se guarda ciento ochenta días. Y si cambias de celular, tu código de regreso te devuelve a tu lugar.

**Bloque 9 · Por dentro y lo que cuesta** *(sin prisa; aquí aparece el diagrama)*

Ahora, lo que pasa por dentro cuando marco una carta. Amplify publica el sitio cada vez que subo un cambio a GitHub. La jugada sale con un token de Cognito. API Gateway revisa el token y frena a quien mande de más. Lambda aplica las reglas del juego. DynamoDB, que en la Lotería es más rápida que el chisme de la vecina, guarda la sala y el marcador, y borra sola lo que ya nadie usa. Polly canta, S3 guarda el audio y CloudFront lo entrega rapidito. Todo está escrito en CDK: con un comando lo tienes en tu cuenta.
¿Cuánto me ha costado? La capa gratuita cubre Lambda, Cognito, Polly y CloudFront. Lo demás, veinticinco centavos en cuatro días, casi todo en compilar el sitio, lo pagaron los créditos gratis de mi cuenta. Es serverless: si nadie juega, no se paga.

**Bloque 10 · Contenido como datos, Kiro y Bedrock**

El juego no sabe nada de AWS: el contenido vive en un archivo. Puede ser de Python, de matemáticas o de lo que tú quieras. Abres el proyecto con Kiro, y los specs te guían para agregar una temática o el juego tradicional de tu país.
Esta Lotería Solar la escribió Amazon Bedrock. Yo la revisé, y qué bueno, porque decía que Plutón es planeta. Ya corregida, ya se juega.

**Bloque 11 · Probado e invitación**

No me quedé en "funciona en mi máquina". Hay sesenta y cuatro pruebas automáticas; algunas juegan cientos de partidas al azar buscando cómo hacer trampa. Y una prueba juega contra la demo real en cada revisión.
Se juega completo, en vivo, desde cualquier pantalla. Te invito a crear una sala y jugar con tus amigos.

**Bloque 12 · Cierre** *(mirando a la cámara si te grabas en video; si no, solo la voz)*

Soy Roberto Flores Segundo. Este es mi primer video en YouTube, y lo grabé con gripa, así que gracias por aguantarme.
La idea es simple: que aprender la nube se sienta como jugar con los amigos. Y que cada comunidad ponga sus temas, sus idiomas y sus juegos.
Aprender hoy está a un tutorial de distancia. Aprender en comunidad es otra cosa.
¿Con qué temática cambiarías el Arcade? Déjamelo en los comentarios. ¡Corre y se va!
