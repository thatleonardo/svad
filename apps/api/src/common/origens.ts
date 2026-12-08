/**
 * Origens permitidas no CORS da API e do WebSocket (WEB_ORIGIN, separadas por vírgula).
 * Na hospedagem (Render) o front é servido pela própria API; sem WEB_ORIGIN vale a URL pública
 * do serviço, que o Render define em RENDER_EXTERNAL_URL.
 */
export function origensPermitidas() {
  return (process.env.WEB_ORIGIN || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173').split(',');
}
