# Arquitectura

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="img/arquitectura-dark.png">
  <img src="img/arquitectura.png" alt="Arquitectura de Arcade Cloud: los jugadores obtienen identidad de invitado en Amazon Cognito y mandan cada jugada con su token a Amazon API Gateway, que invoca AWS Lambda; Lambda guarda la sala en Amazon DynamoDB y pide la voz a Amazon Polly, guarda el mp3 en Amazon S3 y Amazon CloudFront lo entrega. AWS Amplify publica el sitio desde GitHub y AWS CDK despliega todo.">
</picture>

Fuente editable: [arquitectura.html](arquitectura.html).

```mermaid
flowchart LR
  GH[GitHub repo] -->|push a main| AMP[Amplify Hosting]
  U[Navegador] -->|web y temáticas| AMP
  U -->|audio de narración| CF[CloudFront medios]
  CF --> S3M[(S3 medios privado)]
  U -->|/api/*| APIGW[API Gateway HTTP API + JWT]
  U -->|SignUp / InitiateAuth| COG[Cognito User Pool]
  APIGW -->|valida token| COG
  APIGW --> L[Lambda: motor de juego]
  L --> DDB[(DynamoDB on-demand)]
  L -->|SynthesizeSpeech| POLLY[Polly]
  L -->|cache MP3| S3M
  BUD[AWS Budgets opcional] -. alertas .-> MAIL[Correo]
```

## Decisiones

**Hosting desde GitHub.** Amplify Hosting construye la web en cada push a `main` (`amplify.yml`): copia `web/` y `themes/` y escribe `config.json` con variables de entorno que define CDK (región, cliente de Cognito, URL de la API y de medios). El código público y el sitio desplegado son siempre la misma versión.

**Medios aparte.** El audio de Polly vive en un bucket privado servido por su propia distribución de CloudFront (Origin Access Control). La API acepta CORS de cualquier origen porque usa token Bearer y no cookies.

**Identidad de invitado (Cognito sin login).** No hay botón de "iniciar sesión" ni login con Google. La primera vez que alguien abre el sitio, el navegador crea en silencio una cuenta de Cognito con un usuario y una contraseña aleatorios (por ejemplo `g3f9a...`), y una función Lambda `PreSignUp` la confirma sin pedir correo. Esas credenciales se guardan en `localStorage` del navegador. Con ellas el navegador obtiene un token JWT firmado por Cognito, y lo manda en cada jugada. API Gateway revisa la firma antes de llamar a Lambda, así que nadie puede hacerse pasar por otro jugador ni llamar a la API sin token. El apodo que escribe la persona solo es el nombre visible en la sala; la identidad real es el `sub` del token. Para cambiar de dispositivo, la sala muestra un **código de regreso**: el código de la sala seguido de las mismas credenciales aleatorias (44 caracteres). Al pegarlo en otro navegador se entra directo a esa sala con el apodo de antes; primero se inicia sesión con Cognito y solo si funciona se reemplaza la identidad local. No contiene datos personales, pero quien lo tenga puede jugar como esa persona. Se descartaron el login con Google (pide correo y no sirve para menores de 13 años sin supervisión) y que cada quien invente una contraseña (mucha gente reutiliza la de su correo). Limitación: si alguien borra los datos del navegador sin haber guardado su código, pierde esa identidad y su puntaje en las salas. El user pool usa el plan Essentials, con 10 000 usuarios activos al mes sin costo.

**Servidor como fuente de verdad.** El mazo, los tableros y los turnos viven en DynamoDB. `viewFor()` solo envía a cada cliente su propio tablero y la lista de cartas ya cantadas. "¡Lotería!" se valida contra esas cartas.

**Tabla única.**

| pk | sk | Contenido |
|---|---|---|
| `ROOM#<código>` | `META` | tema, anfitrión, narrador, juego activo, mazo restante, estado de Pirinola, `version` |
| `ROOM#<código>` | `PLAYER#<sub>` | apodo, estado `ACTIVE`/`PAUSED`/`LEFT`, puntaje persistente, tablero, fichas |
| `QUOTA#ROOMS#<sub>` | `DAY#<fecha>` | salas creadas por persona ese día (máximo 10), con TTL de 3 días |

Cada escritura es una transacción con condición `version = leída`. Si dos acciones chocan, la segunda se reintenta con el estado nuevo. Los elementos llevan TTL de 180 días tras la última actividad, o de 14 días si en la sala nunca se jugó, así que nadie tiene que limpiar las salas sobrantes. Como cada sala usa su propia partición, no hay cruce de datos entre grupos.

**Sincronía por sondeo.** Cada cliente consulta `GET /api/rooms/{code}?v=<versión>` cada 2 s (8 s con la pestaña oculta). Si nada cambió, la respuesta es `{unchanged:true}`. Se eligió sobre WebSockets para reducir piezas y costo. Cambiarlo a WebSocket API queda como mejora.

**Motor puro.** `backend/src/engine/` no llama a AWS y recibe el generador aleatorio como parámetro, por lo que las reglas se prueban de forma determinista.

**Temáticas como datos.** El Lambda incluye la carpeta `themes/` en su paquete y el sitio la publica en `/themes/`. Las temáticas nuevas se crean con `npm run generate:theme` (Bedrock, desde tu equipo) o a mano, y entran al repositorio como archivos.

**Narración con caché.** `POST /api/narrate` busca `media/audio/<tema>/<carta>-<hash>.mp3` en S3. Solo si no existe llama a Polly con la voz y el motor que define la temática y guarda el MP3. Si el servicio falla, el navegador usa su propia voz.

**Bedrock fuera del tiempo de ejecución.** El Lambda no invoca Bedrock. `scripts/generate-theme.mjs` lo usa una vez, con tus credenciales, para escribir `themes/<id>/theme.json`. La salida del modelo se limpia (sin HTML, longitudes máximas, validación de trivias) y se revisa antes del commit. Así el juego no depende de un modelo ni genera costo por uso.

## API

| Método y ruta | Acceso | Función |
|---|---|---|
| `GET /api/themes`, `/api/themes/{id}` | público | catálogo y temática |
| `POST /api/rooms` | JWT | crear sala |
| `POST /api/rooms/{code}/join` | JWT | entrar o volver (conserva puntaje) |
| `GET /api/rooms/{code}?v=` | JWT | estado visible para quien consulta |
| `POST /api/rooms/{code}/action` | JWT | `set-game`, `start-round`, `draw`, `claim-loteria`, `roll`, `pirinola-answer`, `pirinola-continue`, `deploy-guess`, `deploy-hint`, `deploy-next`, `papalote-score`, `pause`, `resume`, `kick`, `leave`, `transfer-narrator`, `reset-scores` |
| `POST /api/narrate` | JWT | URL del MP3 de una carta |

## Seguridad

- Bucket privado, HTTPS obligatorio, cabeceras de seguridad y CSP en Amplify (`amplify.yml`).
- El token de GitHub de Amplify vive en Secrets Manager, no en el código.
- Roles de IAM de mínimo privilegio (`grant*` de CDK; el Lambda solo puede llamar a Polly, DynamoDB y su bucket de medios).
- Limitación de tasa en API Gateway (100 req/s, ráfaga 200), tope de 10 salas nuevas por persona al día y puntaje del Papalote limitado en el servidor.
- Apodos saneados en el servidor. Ninguna cadena de usuario o del modelo se inserta como HTML.

## Qué no cubre aún

- Tiempo real por WebSocket.
- Recuperar la identidad si se borra el navegador.
- Moderación del contenido que genera `generate:theme` más allá de la validación de formato.
