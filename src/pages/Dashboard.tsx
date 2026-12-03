import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  ShoppingCart, 
  Package, 
  TrendingUp, 
  Clock, 
  Cake, 
  AlertTriangle,
  CheckCircle,
  Truck,
  CalendarHeart
} from 'lucide-react';
import { RecentOrders, TodaysResume } from '@/types';

const statusColors: Record<string, string> = {
  pending: 'bg-status-pending',
  baking: 'bg-status-baking',
  assembling: 'bg-status-assembling',
  decorating: 'bg-status-decorating',
  ready: 'bg-status-ready',
  delivered: 'bg-status-delivered',
};

const statusLabels: Record<string, string> = {
  pending: 'Pendiente',
  baking: 'Horneando',
  assembling: 'Armando',
  decorating: 'Decorando',
  ready: 'Listo',
  delivered: 'Entregado',
};

export default function Dashboard() {
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();

  return (
    <MainLayout>
      <div className="space-y-4 sm:space-y-6 animate-fade-in">
        {/* Header - Mobile first typography */}
        <div className="px-4 sm:px-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
            ¡Buen día, {user?.name.split(' ')[0]}!
          </h1>
          <p className="text-sm sm:text-base  mt-1">
            Aquí tienes el resumen de hoy
          </p>
        </div> 

        {/* Quick Actions - Mobile: 1 columna, Tablet: 2 columnas, Desktop: 4 columnas */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4 px-4 sm:px-0">
          {hasRole('seller') && (
            <Card 
              className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-transparent hover:border-primary/20"
              onClick={() => navigate('/sales')}
            >
              <CardHeader className="p-4 sm:p-6">
                <div className="flex items-center gap-3 sm:gap-3">
                  <div className="p-1.5 sm:p-2 rounded-lg bg-primary/10 flex-shrink-0">
                    <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="text-base sm:text-lg truncate">Nueva Venta</CardTitle>
                    <CardDescription className="text-xs sm:text-sm truncate">Registrar una venta rápida</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          )}

          {hasRole('seller') && (
            <Card 
              className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-transparent hover:border-primary/20"
              onClick={() => navigate('/orders')}
            >
              <CardHeader className="p-4 sm:p-6">
                <div className="flex items-center gap-3 sm:gap-3">
                  <div className="p-1.5 sm:p-2 rounded-lg bg-accent/20 flex-shrink-0">
                    <Package className="h-4 w-4 sm:h-5 sm:w-5 text-accent-foreground" />
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="text-base sm:text-lg truncate">Nuevo Pedido</CardTitle>
                    <CardDescription className="text-xs sm:text-sm truncate">Crear pedido personalizado</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          )}

          {hasRole('baker') && (
            <Card 
              className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-transparent hover:border-primary/20"
              onClick={() => navigate('/baking')}
            >
              <CardHeader className="p-4 sm:p-6">
                <div className="flex items-center gap-3 sm:gap-3">
                  <div className="p-1.5 sm:p-2 rounded-lg bg-status-baking/20 flex-shrink-0">
                    <Cake className="h-4 w-4 sm:h-5 sm:w-5 text-status-baking" />
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="text-base sm:text-lg truncate">Ver Hornos</CardTitle>
                    <CardDescription className="text-xs sm:text-sm truncate">Productos por hornear</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          )}

          {hasRole('seller') && (
            <Card 
              className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-transparent hover:border-primary/20"
              onClick={() => navigate('/special-menus')}
            >
              <CardHeader className="p-4 sm:p-6">
                <div className="flex items-center gap-3 sm:gap-3">
                  <div className="p-1.5 sm:p-2 rounded-lg bg-destructive/10 flex-shrink-0">
                    <CalendarHeart className="h-4 w-4 sm:h-5 sm:w-5 text-destructive" />
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="text-base sm:text-lg truncate">Menús Especiales</CardTitle>
                    <CardDescription className="text-xs sm:text-sm truncate">Eventos y promociones</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          )}
        </div>
      </div>
    </MainLayout>
  );
}