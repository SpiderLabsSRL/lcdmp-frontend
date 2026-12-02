import { useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { isAlertMuted, setAlertMuted, playAlertSound } from '@/utils/alertSound';

/**
 * Silencia o reactiva el sonido de los avisos en este dispositivo.
 */
export function AlertMuteToggle() {
  const [muted, setMuted] = useState(isAlertMuted);

  const toggle = () => {
    const next = !muted;
    setAlertMuted(next);
    setMuted(next);
    // Al reactivarlo suena una vez: confirma que se escucha y, de paso, este
    // clic es el gesto del usuario que el navegador exige para habilitar el
    // audio, así el primer aviso real ya suena sin quedarse mudo.
    if (!next) playAlertSound();
  };

  return (
    <Button
      variant="ghost"
      className="w-full justify-start text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent"
      onClick={toggle}
      aria-pressed={muted}
      aria-label={muted ? 'Activar sonido de los avisos' : 'Silenciar los avisos'}
    >
      {muted ? <BellOff className="h-4 w-4 mr-2" /> : <Bell className="h-4 w-4 mr-2" />}
      {muted ? 'Avisos silenciados' : 'Avisos con sonido'}
    </Button>
  );
}
