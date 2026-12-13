# Cómo contribuir

Este repositorio es público a propósito. Además de jugar, la idea es que cualquiera pueda **aprender** cómo se arma un proyecto serverless en AWS, **replicarlo** en su cuenta y **mejorarlo**. Jugar sirve para convivir; construir sirve para aprender. Aquí caben las dos cosas.

Si es tu primera vez en un proyecto abierto, bienvenida y bienvenido. Pregunta lo que quieras en un issue: nadie nace sabiendo.

## Para empezar

```bash
git clone https://github.com/Siegfried-FS/hackathon-aws-codigofacilito.git
cd hackathon-aws-codigofacilito
npm install
npm test          # pruebas del motor de juego y de las temáticas
npm run dev       # http://localhost:8080 con la API real y un almacén en memoria, sin AWS
```

Para ver cómo funciona cada servicio de AWS en el proyecto, empieza por la tabla del [README](README.md#servicios-de-aws-qué-hace-cada-uno-aquí) y por [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Ideas para mejorar

| Nivel | Idea |
|---|---|
| Fácil | Compartir la temática de tu comunidad o escuela (lugares, oficios, tradiciones) para que otros la usen. Sin datos personales ni fotos de personas sin permiso.
| Fácil | Crear una temática nueva de otra materia. Copia `themes/python-basico` y cambia cartas, cantos, descripciones y trivias. |
| Fácil | Escribir más trivias o descripciones, o traducir una temática a otro idioma. |
| Fácil | Probar el juego con un lector de pantalla y corregir etiquetas y orden de lectura. |
| Medio | Hoy la respuesta correcta de cada trivia viaja al navegador. Quitarla y que el servidor diga si acertaste. |
| Medio | Lotería por patrones (línea, esquinas) además del tablero lleno. |
| Medio | Pantalla final de la sesión con podio y descarga del marcador. |
| Medio | Control de un solo toque para el Papalote en celular. |
| Avanzado | Sincronía por WebSocket (API Gateway) en lugar del sondeo cada 2 segundos. |
| Avanzado | Entrar con Google para quien organiza (Cognito con proveedor federado), manteniendo a las personas invitadas sin cuenta. |
| Avanzado | Frenar el abuso: límite por persona o AWS WAF. Ya existe un tope de 10 salas nuevas por persona al día. |

## Reglas del proyecto

1. **El contenido es dato.** Cartas, cantos, trivias y nombres de sala viven en `themes/<id>/theme.json`, no en el código.
2. **El motor es puro.** `backend/src/engine/` no llama a AWS y recibe el azar como parámetro. Cada regla nueva lleva su prueba en `backend/test/`.
3. **El servidor manda.** El navegador solo dibuja lo que recibe. Nunca se le envía el mazo, la palabra secreta ni los tableros de otras personas.
4. **Nada de `innerHTML`** con texto de personas o del modelo. Usa `h()` de `web/js/dom.js`.
5. **Costo casi cero.** Sin recursos siempre encendidos.

## Cómo proponer un cambio

1. Haz un fork y crea una rama.
2. Haz el cambio más pequeño que resuelva el problema.
3. Antes de abrir el pull request:
   ```bash
   npm test && npm run typecheck && npm run synth
   ```
4. Cuéntanos qué cambia y cómo lo probaste. Un pull request pequeño se revisa más rápido.

## Cómo agregar una temática

Sigue la sección "Crear una temática nueva" del [README](README.md) o usa el spec de Kiro en `.kiro/specs/add-new-theme`. `npm test` revisa que cada carta tenga descripción, que ninguna pista revele la respuesta y que las trivias sean claras.

## Convivencia

Aquí se viene a aprender y a pasarla bien. Sé amable, explica sin presumir y agradece la ayuda.
