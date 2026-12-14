# Guion del video

Texto que dice Roberto Flores Segundo en el video, bloque por bloque. Cada bloque es una escena.

**1 · Lotería AWS · canto de feria**

¡Más estricto que la suegra cuando pides permiso...! ¡AWS IAM! No tienes que memorizarlo. Lo vas a oír otra vez, y otra, y sin darte cuenta ya sabes que IAM es el que da los permisos.

**2 · Arcade Cloud · juegos mexicanos en la nube**

Lotería, Pirinola, Papalote y ahorcado: nuestros juegos de la infancia. Esto es Arcade Cloud. Son los mismos juegos, multijugador en el navegador, con los servicios de AWS como contenido. Y gracias a la nube, se juegan desde cualquier lugar.

**3 · Sin cuenta · dos idiomas, una sala**

Creo una sala y comparto el código. Desde el celular entro solo con un apodo: sin correo, sin contraseña, sin cuenta de Google. Así pueden jugar hasta los más chicos. Y miren: el celular está en inglés y la laptop en español. Es la misma sala y la misma partida. Para jugar no hace falta hablar el mismo idioma, solo entender la dinámica.

**4 · Lotería · Amazon Polly + caché en S3**

Elijo el nivel Cloud Practitioner. Cada quien tiene un tablero distinto y canta Amazon Polly. Cada canto se genera una sola vez, se guarda en S3 y CloudFront lo entrega. Y si tienes tu propio chiste para un servicio, pones el modo silencioso y lo cantas tú.

**5 · Validación en el servidor**

Y nunca falta el compadre que grita Lotería con 3 frijolitos. El servidor revisa las cartas que de verdad salieron. Le faltan 16. Aquí no se hace trampa. El mazo vive en DynamoDB y nunca llega al navegador.

**6 · Deploy fallido · la palabra vive en Lambda**

El Deploy fallido es ahorcado, pero de ingenieros. Adivinamos un servicio de AWS letra por letra. Cada letra mala rompe una etapa del pipeline, y a la sexta, un rollback. La palabra nunca llega al navegador, así que ni abriendo el inspector se va a espiar.

**7 · Pirinola Cloud · trivia que salva fichas**

En la Pirinola, si te toca poner fichas, te salvas contestando bien una trivia de AWS. Aquí saber de AWS realmente te salva dinero, aunque sea de mentiras. Bueno, ya si juegas con tus amigos de verdad, es otra situación.

**8 · Papalote · marcador de 180 días**

Y el Papalote: vuelas sobre un pueblo, esquivas a las brujas de Catemaco y contestas en las nubes. ¿Qué significa esto? Que entre más sepas de AWS, más escudos tendrás. Todo suma al mismo marcador, que se guarda 180 días. Y si cambias de celular, tu código de regreso te devuelve a tu lugar.

**9 · Arquitectura · 100 % serverless con CDK**

Ahora, lo que pasa por dentro cuando marco una carta. Amplify publica el sitio cada vez que subo un cambio a GitHub. La jugada sale con un token de Cognito. API Gateway revisa el token y frena a quien mande de más. Lambda aplica las reglas del juego. DynamoDB, que en la Lotería es más rápida que el chisme de la vecina, guarda la sala y el marcador, y borra solo lo que ya nadie usa. Polly canta, S3 guarda el audio y CloudFront lo entrega rapidito. Todo está escrito en CDK: con un comando lo tienes en tu cuenta. ¿Cuánto me ha costado? La capa gratuita cubre Lambda, Cognito, Polly y CloudFront. Lo demás, 25 centavos en 4 días, casi todo es compilar el sitio, lo pagaron mis créditos gratis de eventos. Que, si no lo saben, AWS de repente regala 25 dólares. Es serverless: si nadie juega, pues no se paga.

**10 · Contenido como datos · Kiro y Bedrock**

El juego no sabe nada de AWS: el contenido vive en un archivo. Puede ser de Python, de matemáticas o de lo que tú quieras. Abre el proyecto con Kiro, y los specs te guían para agregar una temática o el juego tradicional de tu país. Esta Lotería Solar la escribió Amazon Bedrock. Yo la revisé, y qué bueno, porque decía que Plutón es planeta. Ya corregí esa jugada. Entonces, no hay que confiarle todo a la IA.

**11 · Probado · juega ahora**

No me quedé en 'funciona en mi máquina'. Hay 74 pruebas automáticas; algunas juegan cientos de partidas al azar buscando cómo hacer trampa, y una prueba juega contra la demo en cada revisión. Se juega completo, en vivo, desde cualquier pantalla. Al menos yo lo probé en mi laptop, tablet y celular. Te invito a crear una sala y jugar con tus amigos.

**12 · Aprender en comunidad**

Soy Roberto Flores Segundo. Este es mi primer video en YouTube. Aproveché el hackatón de Código Facilito para animarme a hacer este video, y lo grabé con gripa, así que gracias por aguantarme. Mi idea es simple: que aprender la nube se sienta como jugar con los amigos, que cada comunidad ponga sus temas, sus idiomas y sus juegos. Aprender hoy está a un tutorial de distancia. Aprender en comunidad es otra cosa. ¿Con qué temática cambiarías el Arcade? Déjame tus comentarios. ¡Corre y se va!

