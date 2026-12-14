# Prueba de extremo a extremo contra producción

Generado por `node scripts/e2e-prod.mjs --md docs/PRUEBAS-E2E.md` el 2026-12-14 17:09 UTC contra https://main.dxvgwnj4b88fe.amplifyapp.com.

El script juega como un navegador: crea dos invitados en Cognito, abre una sala, juega los 4 juegos por la API real y revisa lo que el servidor permite y lo que oculta. No usa credenciales de AWS.

**Resultado: 45 de 45 comprobaciones pasan.** Sala de prueba: `7M6AHE` (se borra sola con TTL).

| Área | Comprobación | Resultado | Detalle |
|---|---|---|---|
| Sitio | la página carga | ✅ | HTTP 200 |
| Sitio | cabecera strict-transport-security | ✅ | max-age=31536000; includeSubDomains |
| Sitio | cabecera content-security-policy | ✅ | default-src 'self'; img-src 'self' data:; media-src 'self' h |
| Sitio | cabecera x-frame-options | ✅ | DENY |
| Sitio | cabecera x-content-type-options | ✅ | nosniff |
| Sitio | config.json apunta a la API, a Cognito y a CloudFront | ✅ | doms4kyfu1.execute-api.us-east-1.amazonaws.com |
| API | las temáticas son públicas | ✅ | 4 temáticas |
| API | crear sala sin token se rechaza | ✅ | HTTP 401 |
| API | un token falsificado se rechaza | ✅ | HTTP 401 |
| API | CORS permite llamar desde el sitio | ✅ | HTTP 204 |
| Identidad | Cognito crea invitados sin correo | ✅ | SignUp 200/200 |
| Identidad | cada invitado tiene su propia identidad | ✅ |  |
| Sala | el anfitrión crea una sala | ✅ | código 7M6AHE |
| Sala | el invitado entra con un apodo | ✅ | 2 jugadores |
| Sala | el apodo pierde el marcado HTML | ✅ | "bInvitado/b" |
| Sala | una sala que no existe da 404 | ✅ | HTTP 404 |
| Sala | solo el anfitrión elige el juego | ✅ | HTTP 403 |
| Lotería | el anfitrión reparte tableros | ✅ |  |
| Lotería | cada jugador recibe su tablero de 16 | ✅ |  |
| Lotería | la vista no trae el mazo | ✅ | quedan 36 cartas, sin ids |
| Lotería | la vista no trae tableros ajenos | ✅ |  |
| Lotería | solo el narrador canta | ✅ | HTTP 403 |
| Lotería | el narrador canta una carta | ✅ | carta 3 |
| Lotería | una "¡Lotería!" falsa se rechaza | ✅ | Todavía no: te faltan 15 cartas por salir. |
| Lotería | el sondeo responde "sin cambios" cuando nada cambió | ✅ |  |
| Narración | Polly da una URL de audio para la carta | ✅ | /media/audio/aws-cloud/3-9d7a6150e5.mp3 |
| Narración | la segunda vez sale de la caché de S3 | ✅ | cached=true |
| Narración | CloudFront entrega el mp3 | ✅ | audio/mpeg, Miss from cloudfront |
| Narración | el audio viaja por HTTPS | ✅ | d1ka76isn2vk94.cloudfront.net |
| Deploy fallido | empieza la partida | ✅ | 4 servicios |
| Deploy fallido | la palabra llega como máscara | ✅ | ___ |
| Deploy fallido | la respuesta no viaja | ✅ |  |
| Deploy fallido | fuera de turno no se juega | ✅ | HTTP 409 |
| Deploy fallido | quien tiene el turno adivina una letra | ✅ | errores 0 |
| Pirinola | empieza con fichas y bote | ✅ | 20 fichas en total |
| Pirinola | quien tiene el turno gira | ✅ | salió toma1 |
| Pirinola | las fichas se conservan (nadie las inventa) | ✅ | 20 → 20 |
| Pirinola | las respuestas de otros no viajan | ✅ |  |
| Papalote | un puntaje imposible se rechaza | ✅ | HTTP 400 |
| Papalote | un vuelo real suma al marcador | ✅ | mejor 400, puntos 10 |
| Papalote | repetir el envío al instante se rechaza | ✅ | HTTP 429 |
| Temática con Bedrock | la API sirve la temática Sistema solar | ✅ | 24 cartas, 12 trivias |
| Temática con Bedrock | el sitio sirve sus ilustraciones | ✅ | image/svg+xml |
| Temática con Bedrock | se juega Lotería con esa temática | ✅ | sala YAHU5Z |
| Temática con Bedrock | Polly canta una carta de esa temática | ✅ | Deimos: /media/audio/sistema-solar/18-6842e5f9ab.mp3 |

## En GitHub Actions

La misma prueba corrió en GitHub Actions, fuera de mi equipo: [ejecución 49373964136](https://github.com/Siegfried-FS/hackathon-aws-codigofacilito/actions/runs/49373964136), 45 de 45 comprobaciones pasan. El flujo `CI` corre las pruebas, el typecheck y el synth de CDK en cada push; la prueba contra la demo se lanza a mano con `e2e = true`.

## Revisión en navegador

Con Playwright (Chromium), en laptop (1440x900) y celular (390x844), en español e inglés: inicio, juegos, acerca de, crear sala y cambiar entre los 4 juegos. Resultado: 0 errores de consola, 0 respuestas HTTP con error y ninguna página más ancha que la pantalla. La temática Sistema solar aparece en el selector, se reparte y se canta sin errores.

![Lotería Solar en producción](img/sistema-solar.jpg)

## Pruebas unitarias y de propiedades

`npm test` corre 64 pruebas (Vitest), y todas pasan. 6 son **pruebas de propiedades** con fast-check (`backend/test/properties.test.ts`): cada regla se revisa en 200 partidas al azar por corrida, con distinto número de jugadores, cartas cantadas, giros y letras.

| Propiedad | Bug plantado para comprobar que la prueba lo detecta | ¿Lo detectó? |
|---|---|---|
| Una Lotería solo se acepta si salieron las 16 cartas del tablero | Aceptar con 1 carta faltante | ✅ |
| Ninguna vista trae el mazo ni tableros ajenos | Mandar el mazo en la vista | ✅ |
| Las fichas de la Pirinola no se crean ni se pierden | Regalar 1 ficha en cada "toma" | ✅ |
| Ninguna vista trae la palabra de Deploy fallido mientras la ronda sigue | Mandar la respuesta en la vista | ✅ |

Cada bug se plantó, la prueba falló y el código se restauró. También valida la temática generada con Bedrock.

## Accesibilidad

Auditoría con axe-core (reglas WCAG 2 A y AA) en inicio, acerca de, sala, Lotería, Pirinola y Deploy fallido, en las dos paletas. Script: `scripts/a11y-audit.mjs`.

| Paleta | Antes | Después |
|---|---|---|
| Naranja (oscura) | 1 regla: número de la carta con contraste 4.1:1 | 0 fallas |
| Clara | 2 reglas: textos dorados y grises entre 3.7:1 y 4.4:1, verdes de 1.2:1, enlace del pie sin subrayado | 0 fallas |

Los colores se oscurecieron lo justo para llegar a 4.5:1 o más, sin cambiar la paleta.

## Lighthouse

Lighthouse 11 sobre la página de inicio en producción, con su perfil de celular. Se corrió dos veces y las dos dieron lo mismo.

| | Rendimiento | Accesibilidad | Buenas prácticas | SEO | Primer contenido | Contenido principal |
|---|---|---|---|---|---|---|
| Antes | 82 | 100 | 100 | 100 | 1.8 s | 4.5 s |
| Después | 87 | 100 | 100 | 100 | 1.3 s | 3.9 s |

El cambio fue servir Lilita One y Nunito desde el propio sitio, en lugar de Google Fonts, que bloqueaba el render unos 850 ms, y pasar las portadas a WebP (de 344 KB a 66 KB). Con eso la CSP también se cierra: `font-src 'self'`. Lo que queda se debe a que la página se dibuja con JavaScript. Bajarlo más pide pre-renderizar el HTML.
