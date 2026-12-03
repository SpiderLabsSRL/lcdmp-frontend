import { useNewOrderAlerts } from '@/hooks/useNewOrderAlerts';

/**
 * Monta el aviso de pedidos nuevos para hoy una sola vez, para toda la app.
 * No dibuja nada: el aviso sale por el toast global.
 */
export function NewOrderAlerts() {
  useNewOrderAlerts();
  return null;
}
