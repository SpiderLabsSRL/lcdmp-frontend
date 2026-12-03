import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getSocket } from '@/lib/socket';
import { useAuth } from '@/contexts/AuthContext';
import { getLocalDateString } from '@/utils/DateUtils';
import { playAlertSound } from '@/utils/alertSound';
import type { UserRole } from '@/types';

// Solo producción y administración. Al vendedor no le avisamos: normalmente es
// quien acaba de registrar el pedido, y al de delivery todavía no le toca.
export const ALERTED_ROLES: UserRole[] = ['admin', 'baker', 'assembler', 'designer'];

// A dónde lleva el botón del aviso. En orden de etapa: quien tiene varios roles
// va a la primera etapa que le toque, porque es donde el pedido entra primero.
// El panel del administrador queda al final, como destino de quien no produce.
const ROLE_ROUTES: { role: UserRole; route: string }[] = [
  { role: 'baker', route: '/baking' },
  { role: 'assembler', route: '/assembly' },
  { role: 'designer', route: '/decoration' },
  { role: 'admin', route: '/admin/orders' },
];

/**
 * Avisa en vivo, con toast y sonido, cuando entra un pedido para el día de hoy.
 *
 * Se apoya en el evento `order:created` que el backend ya emite al room
 * `orders`: no hace falta ninguna petición extra. Solo cubre el caso de la app
 * abierta — con la pestaña dormida o cerrada el socket se corta y el evento no
 * llega al dispositivo; para eso haría falta Web Push.
 */
export const useNewOrderAlerts = (): void => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // El socket puede reenviar un evento tras reconectar: un pedido avisa una vez.
  const alerted = useRef<Set<string>>(new Set());

  const roles = (user?.roles || []).join(',');
  const userId = user?.id;

  useEffect(() => {
    const userRoles = roles ? (roles.split(',') as UserRole[]) : [];
    if (!userRoles.some(role => ALERTED_ROLES.includes(role))) return;

    const target = ROLE_ROUTES.find(({ role }) => userRoles.includes(role))?.route;
    // Si ya está en esa pantalla, el botón no tendría a dónde llevarlo: la lista
    // de esa pantalla se actualiza sola con el mismo evento.
    const route = target === pathname ? undefined : target;
    const socket = getSocket();

    const onOrderCreated = (raw: { id?: string; orderNumber?: string; customerName?: string; pickupDate?: string; pickupTime?: string; orderType?: string; createdBy?: string }) => {
      if (!raw?.id || alerted.current.has(raw.id)) return;
      // A quien registró el pedido no se le avisa de su propio pedido, tenga los
      // roles que tenga.
      if (raw.createdBy && raw.createdBy === userId) return;
      // pickupDate llega del backend como 'YYYY-MM-DD' en hora de Bolivia, la
      // misma zona de los dispositivos, así que basta comparar el texto.
      if (String(raw.pickupDate || '').slice(0, 10) !== getLocalDateString()) return;

      alerted.current.add(raw.id);
      playAlertSound();

      const isRestock = raw.orderType === 'restock';
      const description = [
        isRestock ? 'Reposición de vitrina' : raw.customerName,
        raw.pickupTime ? `Entrega ${raw.pickupTime}` : null,
      ].filter(Boolean).join(' · ');

      toast.info(`Pedido nuevo para hoy${raw.orderNumber ? ` #${raw.orderNumber}` : ''}`, {
        description: description || undefined,
        duration: 15000,
        action: route ? { label: 'Ver', onClick: () => navigate(route) } : undefined,
      });
    };

    socket.on('order:created', onOrderCreated);
    return () => {
      socket.off('order:created', onOrderCreated);
    };
  }, [roles, userId, pathname, navigate]);
};
