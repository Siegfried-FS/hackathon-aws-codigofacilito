# Evidencia: temática generada con Amazon Bedrock

La temática `themes/sistema-solar` salió de este comando, corrido el 14 de diciembre de 2026 en la cuenta de la demo:

```bash
npm run generate:theme -- --topic "Sistema solar" --id sistema-solar --cards 24
```

- Modelo: `us.amazon.nova-lite-v1:0` (Amazon Nova Lite), región us-east-1, API Converse.
- Salida del comando: [bedrock-generate.log](bedrock-generate.log).
- Lo que devolvió el modelo, sin tocar: [sistema-solar.bedrock-original.json](sistema-solar.bedrock-original.json).
- Costo: Cost Explorer registra $0.0007 USD de Bedrock ese día.

## Revisión humana antes de publicar

El texto de un modelo no es confiable hasta leerlo. Al revisarlo se encontraron y corrigieron estos errores:

- Carta 12 (Titan), name: "Titan" → "Titán"
- Carta 14 (Asteroide), rhyme: "Rocan en el espacio..." → "Rocas que vagan por el espacio..."
- Carta 16 (Nube de Oort), rhyme: "Energía distante y fría..." → "Donde nacen los cometas, lejísimos del Sol..."
- Carta 18 (Deymos), name: "Deymos" → "Deimos"
- Carta 19 (Tritón), rhyme: "Retrograde con geysares..." → "Gira al revés y escupe géiseres de hielo..."
- Trivia 6: "¿Cuál es el planeta más masivo del sistema solar?" → "¿Qué satélite de Júpiter podría tener un océano bajo el hielo?" (repetía la trivia 1)
- Trivia 8: "¿Cuál es el planeta más frío del sistema solar?" → "¿Qué planeta registra la temperatura más baja del sistema solar?" (decía que Plutón es planeta)
- Trivia 12: "¿Cuál es la luna de Marte con actividad geológica?" → "¿Qué satélite de Neptuno tiene géiseres?" (la respuesta, Tritón, no es luna de Marte)
- Trivias: la respuesta correcta se movió a posiciones variadas (el modelo dejó casi todas en la opción A).
- Nombres de sala: "Orbita" → "Órbita", "Deymos" → "Deimos".

Después de la revisión se corrió `npm test`, que valida la temática con las mismas reglas que las demás.

## Ilustraciones

Bedrock no generó las ilustraciones. Nova Canvas v1 ya se retiró en esta cuenta y los modelos de imagen de Stability están marcados como legacy, sin acceso. Una prueba con Nova Pro dibujando SVG dio figuras que no se reconocían. Las 24 ilustraciones de `themes/sistema-solar/icons/` se dibujaron con código, como SVG simples.

## Por qué Bedrock no se usa durante la partida

Los juegos son en tiempo real y el servidor tiene que validar cada jugada al instante y siempre igual. El modelo sirve donde aporta: escribir el borrador de una temática nueva, que una persona revisa antes de publicarla.
