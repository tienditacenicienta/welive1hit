# ONE HIT — Pedidos y Mercado Pago

## Configuración de producción en Cloudflare

En Workers & Pages → `welive1hit` → Settings → Variables and Secrets → Production deben existir:

- `MP_ACCESS_TOKEN`: Access Token de **Producción** de la aplicación ONE HIT.
- `MP_WEBHOOK_SECRET`: Firma secreta de **Producción** de los Webhooks de esa misma aplicación.
- `DB`: binding a la base D1 de pedidos.
- `ADMIN_PASSWORD`: clave del panel administrativo.

No copiar credenciales de prueba a Production. Nunca publicar ni compartir los valores de estos secretos.

## Webhook de órdenes — Producción

En Mercado Pago Developers → aplicación ONE HIT → Webhooks, seleccionar el entorno **Producción** y configurar:

- URL: `https://welive1hit.pages.dev/api/webhook`
- Evento: **Order (Mercado Pago)**.
- Guardar y copiar la firma secreta de Producción a Cloudflare como `MP_WEBHOOK_SECRET`.

La ruta alternativa `/api/mp-webhook` también está disponible, pero se recomienda registrar una sola URL para evitar configuraciones duplicadas. Si la aplicación ya tiene registrada esa ruta, se puede conservar: ambas validan la firma y consultan la orden en Mercado Pago antes de actualizar el pedido.

Después de guardar la configuración, utilizar **Simular notificación** en el entorno Producción solo si el panel permite una simulación compatible; una simulación no sustituye una compra real y no debe marcar un pedido como pagado si la orden no existe.

## Flujo de compra

1. `POST /api/create-order`: valida el carrito, calcula el total y guarda el pedido como pendiente.
2. Crea una Order en Mercado Pago con las URLs de retorno de éxito, rechazo y pendiente.
3. Mercado Pago notifica el evento Order al webhook.
4. El webhook consulta la orden directamente en Mercado Pago y marca el pedido como pagado únicamente cuando `status=processed` y `status_detail=accredited`.
5. Al regresar a ONE HIT, la página consulta `GET /api/order-status?reference=...` hasta recibir la confirmación.
6. Tras confirmar el pago, muestra el resumen y el mensaje para registrar los datos de envío; después ofrece y redirige al formulario de LATAM5S.

## Endpoints

- `POST /api/create-order`: crea el pedido y la orden de Mercado Pago.
- `POST /api/webhook`: recibe y valida notificaciones Order.
- `GET /api/webhook`: comprobación de disponibilidad del webhook.
- `POST /api/mp-webhook`: ruta alternativa de notificaciones Order.
- `GET /api/mp-webhook`: comprobación de disponibilidad de la ruta alternativa.
- `GET /api/order-status?reference=...`: consulta el estado y resumen del pedido.
- `POST /api/lookup-orders`: consulta pedidos por el celular registrado.

## Prueba temporal ONE HIT

El producto `SAKURA JPN` está temporalmente configurado a S/3 con envío gratis para la prueba de pago. Restaurar el precio comercial y la regla temporal de envío una vez terminada la prueba. No marcar manualmente un pedido como pagado.
