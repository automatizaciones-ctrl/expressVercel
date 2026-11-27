# expressVercel – API de reseñas de Carter's Uruguay

API que muestra y guarda las reseñas de clientes de carters.com.uy.

- **Código de la API:** `api/index.js` (Express + Mongoose).
- **Publicada en Vercel:** proyecto **carters-reviews** → https://carters-reviews.vercel.app
- **Base de datos:** MongoDB Atlas, cluster `Cluster0`, base `cartersDB`, colección `reviews`.
  La cadena de conexión está en Vercel como variable de entorno `MONGODB_URI` (nunca en el código).
- **Widget en la web:** `gtm.html` es una copia de la etiqueta de Google Tag Manager
  «Reseñas de Clientes - Widget» (contenedor GTM-M48FQTHT, activador *All Pages*).
  Si se cambia en GTM, actualizar también esta copia.

## Rutas

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/api/reviews/:sku` | Reseñas de 4 y 5 estrellas del producto, más nuevas primero (máx. 500). |
| POST | `/api/reviews` | Guarda una reseña nueva (`sku`, `reviewer_name`, `rating`, `title`, `body`). |
| GET | `/api/test` | Prueba que la API responde. |
| GET | `/api/testdb` | Prueba la conexión a la base. |

Solo acepta pedidos desde `carters.com.uy`, `www.carters.com.uy` y `cartuytest.fenicio.com.uy` (CORS).

## Reglas importantes

- No quitar los límites de conexión de `connectDB` (`maxPoolSize: 5`, `maxIdleTimeMS`):
  sin ellos la base gratuita (500 conexiones) se satura y la web deja de mostrar reseñas.
- Las reseñas importadas guardan `created_at` como texto `d/m/aaaa H:MM`; la API lo convierte a fecha.
- Un cambio en `main` publica automáticamente carters-reviews (si la conexión Git de Vercel está activa).
