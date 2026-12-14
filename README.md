# Arcade Cloud

**Cuatro juegos web multijugador para aprender los servicios de AWS jugando: Lotería, Pirinola, Papalote y Deploy fallido, en salas privadas con marcador, niveles y narración con voz.**

Proyecto del *Hackathon AWS desde Cero* de Código Facilito (11 al 14 de diciembre de 2026), **Reto 4: Videojuegos**.

- Demo: https://main.dxvgwnj4b88fe.amplifyapp.com
- Video: https://youtu.be/05w8bMi96rw
- Licencia: MIT

## Pruébalo en 2 minutos

1. Abre la [demo](https://main.dxvgwnj4b88fe.amplifyapp.com) en la computadora, escribe un apodo, elige **Lotería AWS** y pulsa **Crear sala**. No pide correo ni contraseña.
2. Pulsa **Copiar enlace** y ábrelo en el celular o en una ventana privada. Para ver la sala en dos idiomas, toca **EN** en el menú de ese navegador antes de entrar.
3. En la computadora elige el nivel **Cloud Practitioner**, pulsa **Repartir tableros e iniciar** y luego **Cantar carta**. Amazon Polly canta la carta y cada jugador marca su propio tablero.
4. En el celular pulsa **¡Lotería!** sin tener el tablero lleno. El servidor lo rechaza porque compara con las cartas que de verdad salieron.
5. Cambia a **Deploy fallido** desde el panel del anfitrión. Cada letra equivocada rompe una etapa del pipeline. La palabra no llega al navegador: solo viaja la máscara `_ _ _ _`.

## Capturas

| Laptop en español | Celular en inglés, misma sala |
|---|---|
| ![Lotería: Amazon Polly canta la carta AWS WAF y cada jugador marca su tablero](docs/img/loteria.jpg) | ![Tablero propio en el celular, en inglés](docs/img/celular.jpg) |
| ![Deploy fallido: cada letra mala rompe una etapa del pipeline](docs/img/deploy.jpg) | ![El servidor rechaza una Lotería falsa: faltan 16 cartas](docs/img/rechazo.jpg) |

## Para qué sirve

Aprender AWS repitiendo una lista aburre. Aquí cada servicio es una carta, una trivia o una palabra por adivinar dentro de juegos tradicionales mexicanos. Cada carta de la Lotería se canta con una frase y su nombre, por ejemplo "¡Más rápida que el chisme de la vecina! Amazon DynamoDB", y al oírla varias veces el servicio se vuelve familiar. Es para aulas, talleres y grupos de estudio, y cada persona juega en español o inglés en la misma sala.

## Cómo se juega

1. Crea una sala con tu apodo, el juego y la temática.
2. Comparte el código o el enlace. Se entra solo con un apodo, hasta 16 personas.
3. Jueguen. El servidor reparte, guarda los secretos y valida cada jugada.
4. El marcador de la sala se guarda 180 días.

| Juego | Objetivo |
|---|---|
| **Lotería AWS** | Llenar el tablero de 4x4 con las cartas que canta Amazon Polly. El servidor revisa cada "¡Lotería!". Tiene niveles de estudio y canto automático. |
| **Pirinola Cloud** | Quedarte con más fichas. Lo que te toca dar lo evitas contestando bien una trivia de AWS. |
| **Deploy fallido** | Adivinar entre todos un servicio de AWS letra por letra antes de que el pipeline haga rollback. |
| **El Papalote de los Vientos** | Volar sin chocar y responder trivias en las nubes. |

## Servicios de AWS

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/arquitectura-dark.png">
  <img src="docs/img/arquitectura.png" alt="Arquitectura de Arcade Cloud: los jugadores obtienen identidad de invitado en Amazon Cognito y mandan cada jugada con su token a Amazon API Gateway, que invoca AWS Lambda; Lambda guarda la sala en Amazon DynamoDB y pide la voz a Amazon Polly, guarda el mp3 en Amazon S3 y Amazon CloudFront lo entrega. AWS Amplify publica el sitio desde GitHub y AWS CDK despliega todo.">
</picture>


| Servicio | Qué hace aquí |
|---|---|
| **AWS Amplify Hosting** | Publica el sitio y lo reconstruye con cada `git push`. |
| **Amazon CloudFront** | Entrega el audio de la narración desde ubicaciones cercanas. |
| **Amazon S3** | Guarda los audios de Polly para sintetizar cada carta una sola vez. |
| **Amazon Cognito** | Da identidad a cada jugador sin correo ni contraseña y firma el token de la API. |
| **Amazon API Gateway** | Recibe las jugadas, verifica el token y limita el tráfico. |
| **AWS Lambda** | Ejecuta las reglas de los juegos solo cuando alguien juega. |
| **Amazon DynamoDB** | Guarda salas, jugadores y marcadores, y borra lo viejo con TTL. |
| **Amazon Polly** | Canta las cartas de la Lotería con voz natural. |
| **AWS CDK** | Define toda la infraestructura como código. |

Opcional: Amazon Bedrock redacta temáticas nuevas con `npm run generate:theme`, fuera del juego. Arquitectura y costos en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) y [docs/FINOPS.md](docs/FINOPS.md).

## Probarlo en local

```bash
npm install
npm test
npm run dev       # http://localhost:8080 con un almacén en memoria
```

## Desplegar en tu cuenta

Requisitos: cuenta de AWS, Node.js 22, AWS CLI con credenciales y un fork de este repositorio.

```bash
gh auth token | aws secretsmanager create-secret --name arcade/github-token --secret-string file:///dev/stdin
npm install
npx cdk bootstrap
npm run deploy -- -c githubRepo=<tu-usuario>/hackathon-aws-codigofacilito -c githubTokenSecret=arcade/github-token
aws amplify start-job --app-id <AmplifyAppId> --branch-name main --job-type RELEASE
```

La URL pública aparece en la salida `SiteUrl`. Para quitar todo: `npm run destroy`.

## Crear una temática

Una temática es un archivo `themes/<id>/theme.json`. Copia `themes/python-basico`, cambia el contenido y corre `npm test`. Con Kiro: "Usa el spec `add-new-theme` para crear una temática sobre <tema>". Para un juego nuevo existe el spec `add-new-game`. Más ideas en [CONTRIBUTING.md](CONTRIBUTING.md).

## Estructura

```
infra/      CDK (TypeScript)
backend/    Lambda: motor de juego, handler, Polly, pruebas
web/        Frontend en ES modules, sin compilación
themes/     Contenido de juego como datos
docs/       Arquitectura, FinOps, guion del video
.kiro/      Specs y steering de Kiro
```

## Licencias

Íconos de servicios: AWS Architecture Icons (ver `NOTICE.md`). Íconos de interfaz: Font Awesome Free. Tipografías: Lilita One y Nunito (SIL OFL). Código: MIT.
