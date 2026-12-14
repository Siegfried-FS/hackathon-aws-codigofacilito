# FinOps

Principio: **nada encendido sin uso**. Todo se factura por solicitud y hay límites en cada capa. Las cifras son estimaciones con precios públicos de `us-east-1` al momento de escribir; verifícalas en la calculadora de precios de AWS antes de depender de ellas.

## Controles

| Capa | Control |
|---|---|
| Cuenta | AWS Budgets mensual (`budgetUsd`, por defecto 10 USD) con correo al 50, 80 y 100 %. |
| Cómputo | Lambda arm64, 512 MB, tiempo máximo 28 s, sin concurrencia reservada. Sin NAT, sin VPC, sin instancias. |
| Datos | DynamoDB on-demand, TTL de 180 días, sin PITR. Una consulta de 17 elementos por lectura de sala. |
| Red | Amplify Hosting para la web (capa gratuita: 1 000 minutos de build y 15 GB servidos al mes). CloudFront `PriceClass 100` solo para medios. |
| API | Limitación 100 req/s con ráfaga 200 en la etapa. |
| IA | Amazon Bedrock no se llama mientras se juega. Solo lo usa `npm run generate:theme` desde tu equipo, con tus credenciales, una vez por temática. |
| Voz | Cada carta se sintetiza una sola vez y se cachea en S3 con hash de voz y texto. El MP3 se sirve por CloudFront. |
| Logs | Retención de 1 semana. |
| Limpieza | `npm run destroy` elimina todo (salvo con `keepData=true`). El ciclo de vida borra audios de más de un año. |

## Estimación de una sesión

16 jugadores durante 1 hora, sondeo cada 2 s: unas 29 000 solicitudes a Lambda y 29 000 consultas a DynamoDB. Eso cabe en la capa gratuita de Lambda (1 M de solicitudes al mes) y cuesta centavos en DynamoDB on-demand (lecturas a unos 0.125 USD por millón de unidades de lectura).

| Concepto | Orden de magnitud |
|---|---|
| Voz Polly neural, mazo de 56 cartas (~7 000 caracteres, una vez) | ~0.11 USD (16 USD por millón de caracteres) |
| Bedrock Nova Lite al ejecutar `generate:theme`, un mazo de 24 cartas (solo cuando tú lo corres) | menos de 0.01 USD |
| CloudFront, S3, Cognito, API Gateway | dentro de capa gratuita o centavos con este tráfico (ver tabla siguiente) |

Arcade Cloud usa Amplify Hosting y no incluye una zona alojada de Route 53, que tiene costo fijo mensual, si no se usa dominio propio.

## Capa gratuita por servicio (verificada el 12 dic 2026)

AWS cambió su capa gratuita el 15 de julio de 2025. Las cuentas nuevas reciben hasta 200 USD en créditos por 6 meses (plan gratuito) y conservan las ofertas "siempre gratis". Las ofertas "12 meses" solo aplican a cuentas creadas antes de esa fecha.

| Servicio | Oferta gratuita | Tipo |
|---|---|---|
| AWS Lambda | 1 M de solicitudes y 400 000 GB-s al mes | Siempre gratis |
| Amazon DynamoDB | 25 GB de almacenamiento (la capacidad gratuita es para modo provisionado; esta tabla es on-demand y paga por solicitud) | Siempre gratis |
| Amazon Cognito (plan Essentials) | 10 000 usuarios activos al mes | Siempre gratis |
| Amazon CloudFront | Plan Free de tarifa fija: 1 M de solicitudes y 100 GB al mes | Plan de tarifa fija, opcional |
| Amazon API Gateway (HTTP API) | 1 M de llamadas al mes | 12 meses, solo cuentas anteriores a julio de 2025 |
| Amazon Polly (voces neurales) | 1 M de caracteres al mes | 12 meses, solo cuentas anteriores a julio de 2025 |
| Amazon S3, AWS Amplify Hosting | Cuota inicial | 12 meses o créditos, según la cuenta |

Conclusión: Lambda, DynamoDB y Cognito son gratis para siempre a esta escala. API Gateway, Polly, S3 y Amplify se cubren con la capa de 12 meses o con los créditos, y después cuestan centavos con este tráfico porque cada carta se sintetiza una sola vez.

## Costo real

Cuenta de la demo, del 11 al 14 de diciembre de 2026, según AWS Cost Explorer el 14 de diciembre a las 11:00 (el día 14 todavía está incompleto). La tabla separa el uso real del monto pagado. La capa gratuita cubre Lambda, Cognito, Polly y CloudFront, por eso no tienen cargo. El resto se cobró y lo pagaron los créditos gratis de la cuenta: Cost Explorer muestra un crédito igual al cargo en cada servicio.

| Concepto | Uso (USD) |
|---|---|
| **El juego** | **0.249** |
| AWS Amplify, minutos de build en cada push (20.7 min) | 0.211 |
| Amazon API Gateway | 0.015 |
| AWS Secrets Manager (token de GitHub para Amplify) | 0.015 |
| Amazon S3, DynamoDB y Bedrock (Nova Lite) | 0.008 |
| Lambda, Cognito, Polly y CloudFront | 0.000 (los cubre la capa gratuita) |
| **Hacer el video y revisar costos** | **0.328** |
| Amazon EC2 c7i.4xlarge para renderizar el video (22 min) y su IP pública | 0.268 |
| Consultas a la API de Cost Explorer | 0.060 |
| **Uso total** | **0.577** |
| Créditos de AWS | −0.577 |
| **Pagado** | **0.00** |

Casi todo el costo del juego son los builds de Amplify, que se pagan por minuto de compilación y no por jugadores. Las partidas en sí (Lambda, DynamoDB, API Gateway, Polly) costaron menos de 2 centavos. Sin créditos, el juego habría costado unos 25 centavos de dólar en estos 4 días.

## Cómo reducir más

- Subir el intervalo de sondeo a 3 o 4 s.
- Pasar a WebSocket API si hay muchas salas simultáneas.
