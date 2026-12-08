import type { Citizen, Report } from './types';

export const demoCitizen: Citizen = {
  id: 'demo',
  name: 'Ana Martins',
  email: 'ana@exemplo.com',
  mode: 'demo',
};

export function seedReports(): Report[] {
  const day = 86_400_000;
  const start = new Date();
  start.setHours(9, 42, 0, 0);
  const examples: Array<
    Pick<
      Report,
      | 'title'
      | 'description'
      | 'category'
      | 'status'
      | 'address'
      | 'latitude'
      | 'longitude'
      | 'photo_url'
    >
  > = [
    {
      title: 'Buraco na pavimentação',
      description:
        'A pavimentação está danificada neste trecho da rua. O buraco dificulta a passagem de bicicletas e veículos, especialmente nos dias de chuva.',
      category: 'Infraestrutura',
      status: 'open',
      address: 'Rua das Flores, Centro',
      latitude: -25.4331,
      longitude: -49.2736,
      photo_url: '/images/asfalto.jpg',
    },
    {
      title: 'Iluminação com falhas',
      description:
        'As luminárias deste trecho apresentam falhas intermitentes à noite. É necessário verificar a fiação e as lâmpadas do poste.',
      category: 'Iluminação',
      status: 'review',
      address: 'Av. Sete de Setembro, Batel',
      latitude: -25.4458,
      longitude: -49.2862,
      photo_url: '/images/iluminacao.jpg',
    },
    {
      title: 'Descarte irregular de lixo',
      description:
        'Havia resíduos acumulados ao lado dos contêineres. A equipe de limpeza já realizou a coleta e liberou a passagem na calçada.',
      category: 'Limpeza urbana',
      status: 'resolved',
      address: 'Rua São Francisco, Centro',
      latitude: -25.4285,
      longitude: -49.2706,
      photo_url: '/images/limpeza.jpg',
    },
    {
      title: 'Calçada com desnível',
      description:
        'O piso da calçada apresenta um desnível que prejudica a acessibilidade. O local precisa de reparos para uma passagem segura.',
      category: 'Mobilidade',
      status: 'open',
      address: 'Rua XV de Novembro, Centro',
      latitude: -25.4318,
      longitude: -49.2651,
      photo_url: '/images/asfalto.jpg',
    },
    {
      title: 'Manutenção de luminária',
      description:
        'A luminária próxima à praça precisa de manutenção. O registro já está em análise para avaliação do reparo necessário.',
      category: 'Iluminação',
      status: 'review',
      address: 'Praça Osório, Centro',
      latitude: -25.4357,
      longitude: -49.2766,
      photo_url: '/images/iluminacao.jpg',
    },
    {
      title: 'Coleta de resíduos pendente',
      description:
        'Os contêineres estão cheios e os resíduos aguardam coleta. Solicito a limpeza do local para evitar o acúmulo na via.',
      category: 'Limpeza urbana',
      status: 'open',
      address: 'Rua Visconde de Nácar, Centro',
      latitude: -25.4328,
      longitude: -49.2797,
      photo_url: '/images/limpeza.jpg',
    },
  ];
  return examples.map((r, i) => ({
    ...r,
    id: `demo-${24 - i}`,
    user_id: 'demo',
    protocol: 24 - i,
    photo_path: null,
    created_at: new Date(start.getTime() - (i + 1) * day).toISOString(),
    updated_at: new Date(start.getTime() - (i + 1) * day).toISOString(),
  }));
}
