import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { User, UserRole } from '@/types';

const mockSocket = { on: vi.fn(), off: vi.fn(), connected: true };
vi.mock('@/lib/socket', () => ({ getSocket: () => mockSocket }));

vi.mock('sonner', () => ({ toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() } }));

const navigate = vi.fn();
let currentPath = '/dashboard';
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ pathname: currentPath }),
}));

const playAlertSound = vi.fn();
vi.mock('@/utils/alertSound', () => ({ playAlertSound: () => playAlertSound() }));

let currentUser: User | null = null;
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: currentUser }) }));

import { toast } from 'sonner';
import { useNewOrderAlerts } from '../useNewOrderAlerts';
import { getLocalDateString } from '@/utils/DateUtils';

const TODAY = getLocalDateString();
const TOMORROW = getLocalDateString(new Date(Date.now() + 24 * 60 * 60 * 1000));

const asUser = (roles: UserRole[], id = 'u1'): User => ({ id, username: 'ana', name: 'Ana', roles } as User);

const emitOrderCreated = (order: Record<string, unknown>) => {
  const call = mockSocket.on.mock.calls.find(c => c[0] === 'order:created');
  if (!call) throw new Error('El hook no se suscribió a order:created');
  (call[1] as (raw: unknown) => void)(order);
};

const newOrder = (overrides: Record<string, unknown> = {}) => ({
  id: 'o1',
  orderNumber: 'ORD-10',
  customerName: 'Juan',
  pickupDate: TODAY,
  pickupTime: '15:30',
  orderType: 'cake',
  createdBy: 'otro-usuario',
  ...overrides,
});

const render = (roles: UserRole[] | null) => {
  currentUser = roles ? asUser(roles) : null;
  return renderHook(() => useNewOrderAlerts());
};

describe('useNewOrderAlerts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentUser = null;
    currentPath = '/dashboard';
  });

  it('avisa, con sonido, de un pedido para hoy', () => {
    render(['baker']);

    emitOrderCreated(newOrder());

    expect(playAlertSound).toHaveBeenCalledTimes(1);
    expect(toast.info).toHaveBeenCalledWith(
      'Pedido nuevo para hoy #ORD-10',
      expect.objectContaining({ description: 'Juan · Entrega 15:30' })
    );
  });

  it('no avisa a quien registró el pedido, tenga los roles que tenga', () => {
    render(['admin', 'baker', 'assembler', 'designer']);

    emitOrderCreated(newOrder({ createdBy: 'u1' }));

    expect(toast.info).not.toHaveBeenCalled();
    expect(playAlertSound).not.toHaveBeenCalled();
  });

  it('avisa a los demás del pedido que registró otro, con los mismos roles', () => {
    render(['admin', 'baker', 'assembler', 'designer']);

    emitOrderCreated(newOrder({ createdBy: 'u2' }));

    expect(toast.info).toHaveBeenCalled();
  });

  it('no avisa de un pedido para otro día', () => {
    render(['baker']);

    emitOrderCreated(newOrder({ pickupDate: TOMORROW }));

    expect(toast.info).not.toHaveBeenCalled();
    expect(playAlertSound).not.toHaveBeenCalled();
  });

  it('avisa una sola vez del mismo pedido, aunque el socket reenvíe el evento', () => {
    render(['baker']);

    emitOrderCreated(newOrder());
    emitOrderCreated(newOrder());

    expect(toast.info).toHaveBeenCalledTimes(1);
  });

  it('nombra la reposición de vitrina en vez de un cliente', () => {
    render(['baker']);

    emitOrderCreated(newOrder({ orderType: 'restock', customerName: undefined }));

    expect(toast.info).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ description: 'Reposición de vitrina · Entrega 15:30' })
    );
  });

  it.each([
    ['seller' as UserRole],
    ['delivery' as UserRole],
  ])('no se suscribe para el rol %s', (role) => {
    render([role]);

    expect(mockSocket.on).not.toHaveBeenCalled();
  });

  it('no se suscribe sin sesión', () => {
    render(null);

    expect(mockSocket.on).not.toHaveBeenCalled();
  });

  it.each([
    [['admin'] as UserRole[], '/admin/orders'],
    [['baker'] as UserRole[], '/baking'],
    [['assembler'] as UserRole[], '/assembly'],
    [['designer'] as UserRole[], '/decoration'],
    // Con varios roles va a la primera etapa que le toque, no al panel de admin
    [['designer', 'admin'] as UserRole[], '/decoration'],
    [['admin', 'baker', 'assembler', 'designer'] as UserRole[], '/baking'],
    [['assembler', 'designer'] as UserRole[], '/assembly'],
  ])('el botón del aviso lleva a la pantalla de %s', (roles, route) => {
    render(roles);

    emitOrderCreated(newOrder());

    const options = (toast.info as ReturnType<typeof vi.fn>).mock.calls[0][1] as { action: { onClick: () => void } };
    options.action.onClick();

    expect(navigate).toHaveBeenCalledWith(route);
  });

  it('no ofrece el botón cuando ya está en esa pantalla', () => {
    currentPath = '/baking';
    render(['baker']);

    emitOrderCreated(newOrder());

    const options = (toast.info as ReturnType<typeof vi.fn>).mock.calls[0][1] as { action?: unknown };
    expect(toast.info).toHaveBeenCalled();
    expect(options.action).toBeUndefined();
  });

  it('se desuscribe al desmontar', () => {
    const { unmount } = render(['baker']);

    unmount();

    expect(mockSocket.off).toHaveBeenCalledWith('order:created', expect.any(Function));
  });
});
