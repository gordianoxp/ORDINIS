import { useState } from 'react'
import { Bell } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { useToast } from '@/components/shared/Toast'

type Permission = NotificationPermission | 'unsupported'

function currentPermission(): Permission {
  return 'Notification' in window ? Notification.permission : 'unsupported'
}

/** Notificações do navegador para os lembretes (funcionam enquanto o Ordinis estiver aberto). */
export function NotificationsCard() {
  const [permission, setPermission] = useState<Permission>(currentPermission)
  const { toast } = useToast()

  async function enable() {
    const result = await Notification.requestPermission()
    setPermission(result)
    if (result === 'granted') {
      new Notification('Ordinis', { body: 'Pronto! Os lembretes também aparecerão como notificação.' })
    } else {
      toast('As notificações não foram ativadas. Os lembretes continuam aparecendo dentro do app.', 'error')
    }
  }

  return (
    <Card>
      <CardHeader
        title="Lembretes"
        description="Os lembretes de tarefas e eventos aparecem dentro do app e, se você permitir, também como notificação do navegador. Eles funcionam enquanto o Ordinis estiver aberto."
      />
      {permission === 'unsupported' && <p className="text-sm text-muted">Este navegador não oferece notificações. Os avisos aparecem apenas dentro do app.</p>}
      {permission === 'granted' && <p className="text-sm text-text">Notificações do navegador ativadas.</p>}
      {permission === 'denied' && (
        <p className="text-sm text-muted">As notificações estão bloqueadas neste navegador. Para ativar, altere a permissão do site nas configurações do navegador.</p>
      )}
      {permission === 'default' && (
        <Button variant="secondary" onClick={enable}>
          <Bell className="size-4" aria-hidden="true" />
          Ativar notificações do navegador
        </Button>
      )}
    </Card>
  )
}
