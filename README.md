# Arcade Cloud

[![CI](https://github.com/Siegfried-FS/hackathon-aws-codigofacilito/actions/workflows/ci.yml/badge.svg)](https://github.com/Siegfried-FS/hackathon-aws-codigofacilito/actions/workflows/ci.yml)

![Arcade Cloud: los juegos de tu infancia, ahora en la nube](docs/img/inicio.jpg)

**Cuatro juegos web multijugador para aprender los servicios de AWS jugando: Lotería, Pirinola, Papalote y Deploy fallido, en salas privadas con marcador, niveles y narración con voz.**

Proyecto del *Hackathon AWS desde Cero* de Código Facilito (11 al 14 de diciembre de 2026), **Reto 4: Videojuegos**.

- Demo: https://main.dxvgwnj4b88fe.amplifyapp.com
- Video: https://youtu.be/05w8bMi96rw
- Presentación: [docs/presentacion.pdf](docs/presentacion.pdf) (10 diapositivas)
- Autor: Roberto Flores Segundo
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

**Misión:** que aprender la nube se sienta como jugar con los amigos, con risas, con turnos y con la voz que canta cada carta.

**Visión:** un arcade abierto donde cada comunidad pone sus temas, sus idiomas y los juegos tradicionales de su país.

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

Amazon Bedrock redacta temáticas nuevas con `npm run generate:theme`, fuera del juego. La temática **Sistema solar** salió de ahí con Amazon Nova Lite y una persona la revisó antes de publicarla. Se puede jugar en la demo: elige "Lotería Solar" al crear la sala. El registro y los errores corregidos están en [docs/evidencia/BEDROCK.md](docs/evidencia/BEDROCK.md).

## Costo

La capa gratuita cubre Lambda, Cognito, Polly y CloudFront. Del 11 al 14 de diciembre, el resto del juego usó **0.25 USD**, casi todo en minutos de build de Amplify, y lo pagaron los créditos gratis de la cuenta, así que se pagaron $0.00. Las partidas costaron menos de 2 centavos. Sin jugadores no queda nada encendido. Desglose en [docs/FINOPS.md](docs/FINOPS.md) y arquitectura en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Seguridad

- **El servidor guarda los secretos.** El mazo, los tableros ajenos y la palabra de Deploy fallido viven en DynamoDB. Cada jugador recibe solo su vista (`viewFor` en `backend/src/engine/rooms.ts`), y "¡Lotería!" se valida contra las cartas que de verdad salieron.
- **Identidad sin datos personales.** Cognito crea una cuenta de invitado con credenciales aleatorias y una política de contraseña de 12 caracteres. API Gateway revisa el JWT de Cognito en cada ruta de salas y de narración. Solo las temáticas son públicas.
- **Límites de uso.** API Gateway corta a 100 peticiones por segundo (ráfaga de 200), y cada persona puede crear hasta 10 salas por día.
- **Permisos acotados.** La Lambda solo puede leer y escribir su tabla y su bucket, más `polly:SynthesizeSpeech`. El bucket de audio es privado, exige TLS y solo CloudFront lo lee, con Origin Access Control.
- **Sitio endurecido.** Amplify envía HSTS, `X-Frame-Options: DENY`, `nosniff` y una CSP que solo permite conectarse a la API, a Cognito y a CloudFront. La interfaz escribe el texto de los jugadores con `textContent`, nunca con `innerHTML`.
- **Datos que caducan.** Las salas se borran solas con TTL de DynamoDB: 180 días después de la última jugada, o 14 días si nunca se jugó. Los logs duran una semana.

Las trivias son contenido abierto, como un mazo impreso: están en `themes/` dentro del repositorio. El servidor valida cada respuesta y lleva las fichas, así que nadie puede cambiar el resultado desde el navegador.

La API acepta CORS de cualquier origen porque se autentica con un token Bearer y no usa cookies, así que otro sitio no puede actuar con la sesión de nadie.

## Probarlo en local

```bash
npm install
npm test
npm run dev       # http://localhost:8080 con un almacén en memoria
```

`npm test` corre 64 pruebas (Vitest) sobre el motor, que es puro y recibe el azar como parámetro. 6 son pruebas de propiedades con fast-check, que revisan cada regla en 200 partidas al azar por corrida. Revisan las reglas de los 4 juegos y que el servidor rechace una Lotería falsa. También comprueban que la vista de cada jugador no incluya el mazo, los tableros ajenos ni la palabra de Deploy fallido, que los apodos no puedan meter marcado y que cada temática tenga cartas suficientes para un tablero de 4x4.

Para probar lo desplegado está `node scripts/e2e-prod.mjs`. El script juega como un navegador contra la demo, sin credenciales de AWS: crea dos invitados en Cognito y juega los 4 juegos por la API real. Revisa lo que el servidor rechaza (token falso, Lotería falsa, jugar fuera de turno, puntaje imposible) y lo que oculta. El último resultado está en [docs/PRUEBAS-E2E.md](docs/PRUEBAS-E2E.md). GitHub Actions corre las pruebas, el typecheck y el synth de CDK en cada push, y la prueba contra la demo cuando se lanza a mano.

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

Una temática es un archivo `themes/<id>/theme.json`. Copia `themes/python-basico`, cambia el contenido y corre `npm test`. Con Kiro: "Usa el spec `add-new-theme` para crear una temática sobre <tema>". Para un juego nuevo existe el spec `add-new-game`. El agente `arcade-dev` (`.kiro/agents/`) trae un hook que corre las pruebas cada vez que cambia una regla o una temática. Más ideas en [CONTRIBUTING.md](CONTRIBUTING.md).

## Estructura

```
infra/      CDK (TypeScript)
backend/    Lambda: motor de juego, handler, Polly, pruebas
web/        Frontend en ES modules, sin compilación
themes/     Contenido de juego como datos (4 temáticas)
scripts/    Servidor local, generador con Bedrock, prueba contra producción
docs/       Arquitectura, FinOps, pruebas, evidencia de Bedrock, guion del video
.kiro/      Steering, specs, agente y hooks de Kiro
.github/    CI: pruebas, typecheck y synth en cada push
```

## Lo que sigue

- **Más idiomas.** Hoy cada sala mezcla español e inglés. Una temática es un archivo, así que sumar otro idioma es traducir ese archivo.
- **Más temáticas.** Cualquiera puede proponer la suya con el spec `add-new-theme` y revisarla con `npm test`.
- **Juegos de otros países.** El spec `add-new-game` explica cómo sumar un juego tradicional con su motor y sus pruebas.

## Licencias

Íconos de servicios: AWS Architecture Icons (ver `NOTICE.md`). Íconos de interfaz: Font Awesome Free. Tipografías: Lilita One y Nunito (SIL OFL). Código: MIT.
