/**
 * DADOS DE DEMONSTRAÇÃO — fictícios, usados somente no modo "Ver exemplo"
 * para visualizar o dashboard. Nada daqui vem do banco nem é salvo.
 */
export const DEMO = {
  summary: [
    { value: 3, label: 'compromissos hoje' },
    { value: 5, label: 'tarefas para hoje' },
    { value: 2, label: 'hábitos pendentes' },
  ],
  appointments: [
    { time: '09:00', title: 'Reunião de planejamento' },
    { time: '12:30', title: 'Almoço com cliente' },
    { time: '18:00', title: 'Revisão semanal' },
  ],
  tasks: [
    { title: 'Enviar relatório mensal', due: 'Hoje', priority: 'alta' as const },
    { title: 'Renovar documento do carro', due: 'Amanhã', priority: 'alta' as const },
    { title: 'Organizar arquivos do projeto', due: 'Sexta', priority: 'média' as const },
    { title: 'Comprar presente de aniversário', due: 'Sábado', priority: 'baixa' as const },
  ],
  habits: [
    { name: 'Ler por 20 minutos', time: '07:00' },
    { name: 'Caminhada', time: '18:30' },
    { name: 'Revisar o dia', time: '21:30' },
  ],
  goals: [
    { name: 'Economizar para a viagem', progress: 62 },
    { name: 'Concluir o curso de inglês', progress: 35 },
    { name: 'Ler 12 livros no ano', progress: 75 },
  ],
  projects: [
    { name: 'Reforma da sala', status: 'Em andamento', progress: 40 },
    { name: 'Site pessoal', status: 'Em andamento', progress: 70 },
    { name: 'Álbum de fotos da família', status: 'Planejado', progress: 10 },
  ],
  finance: { income: 5200, expenses: 2720 },
} as const
