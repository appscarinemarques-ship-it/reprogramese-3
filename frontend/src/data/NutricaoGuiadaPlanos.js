// Dados recuperados selectivamente do fluxo original da aplicação-mãe.
export const COMPRAS_SEMANA_1 = [
    {
      id: 'hortifruti',
      titulo: 'HORTIFRUTI (Base do Plano)',
      emoji: '🥬',
      cor: '#ECFDF5',
      corTexto: '#10B981',
      itens: [
        'Pepino', 'Limão', 'Maçã verde', 'Gengibre', 'Espinafre ou couve',
        'Beterraba', 'Cenoura', 'Abóbora (cabotiá/japonesa)', 'Abobrinha',
        'Brócolis', 'Cebola', 'Alho', 'Hortelã', 'Abacate', 'Rúcula'
      ],
      dica: 'Escolha folhas firmes e bem verdes. Quanto mais fresco, mais nutritivo. Se puder, compre folhas 2x por semana.'
    },
    {
      id: 'proteinas',
      titulo: 'PROTEÍNAS (escolha 1 ou 2)',
      emoji: '🥚',
      cor: '#FEF2F2',
      corTexto: '#E87A7A',
      itens: [
        'Salmão (se couber no orçamento)',
        'Sardinha (melhor custo-benefício)',
        'Tilápia',
        'Frango',
        'Ovos'
      ],
      substituicoes: [
        { de: 'Salmão', para: 'sardinha ou 1 colher de chia/linhaça no dia' }
      ],
      dica: 'Se não usar salmão, inclua 1 colher de chia ou linhaça no dia para equilibrar as gorduras boas.'
    },
    {
      id: 'sementes',
      titulo: 'SEMENTES E COMPLEMENTOS',
      emoji: '🌱',
      cor: '#F0FDF4',
      corTexto: '#16A34A',
      itens: [
        'Chia ou linhaça',
        'Semente de girassol',
        'Castanhas (pará, caju, amêndoas)'
      ],
      dica: 'Compre linhaça já moída ou triture em casa. Inteira passa pelo intestino sem absorção total.'
    },
    {
      id: 'liquidos',
      titulo: 'LÍQUIDOS E BASE',
      emoji: '🥛',
      cor: '#F0F9FF',
      corTexto: '#0EA5E9',
      itens: [
        'Água de coco',
        'Leite vegetal (aveia ou coco)',
        'Leite de coco light',
        'Caldo de legumes (ou faça caseiro)'
      ],
      dica: 'Quanto menos ingredientes, melhor. Evite versões com açúcar, maltodextrina ou óleo de soja.'
    },
    {
      id: 'temperos',
      titulo: 'TEMPEROS FUNCIONAIS',
      emoji: '🌿',
      cor: '#EDE9FE',
      corTexto: '#8E6BBF',
      itens: [
        'Cúrcuma (açafrão)',
        'Canela',
        'Pimenta-do-reino',
        'Azeite extra virgem',
        'Sal e pimenta',
        'Salsa fresca',
        'Coentro'
      ],
      dica: 'Use cúrcuma e pimenta conforme a sua preferência; são temperos e não substituem cuidados de saúde.'
    },
    {
      id: 'conservas',
      titulo: 'CONSERVA INTELIGENTE',
      emoji: '🥫',
      cor: '#FEF3C7',
      corTexto: '#F59E0B',
      itens: [
        'Sardinha em lata (em água ou azeite)',
        'Atum em lata (em água ou azeite)'
      ],
      dica: 'Prefira "em água" ou "em azeite". Evite "óleo de soja".'
    },
    {
      id: 'chas',
      titulo: 'CHÁS E INFUSÕES',
      emoji: '🫖',
      cor: '#FDF2F8',
      corTexto: '#DB2777',
      itens: [
        'Chá de cavalinha',
        'Chá de hibisco',
        'Chá verde',
        'Chá de erva-doce',
        'Chá de hortelã'
      ]
    },
    {
      id: 'frutas',
      titulo: 'FRUTAS BAIXO ÍNDICE',
      emoji: '🍓',
      cor: '#FEE2E2',
      corTexto: '#DC2626',
      itens: [
        'Morango',
        'Mirtilo (blueberry)',
        'Maçã verde',
        'Kiwi',
        'Laranja',
        'Banana'
      ]
    }
  ];

export const PLANO_SEMANA_1 = {
    1: {
      titulo: 'Dia 1 - Início Suave',
      foco: 'Incluir bebidas simples e variar sabores',
      refeicoes: {
        manha: {
          principal: 'Água com limão em jejum',
          substituicoes: [
            { nome: 'Água morna com gengibre', beneficio: 'Bebida aromática; não acelera o metabolismo por si só' },
            { nome: 'Chá de erva-doce', beneficio: 'Infusão aromática' },
            { nome: 'Água de coco natural', beneficio: 'Hidratação rica em potássio' }
          ]
        },
        cafe: {
          principal: 'Suco Verde',
          receitaId: '13',
          substituicoes: [
            { nome: 'Smoothie de frutas vermelhas', receitaId: '16', beneficio: 'Antioxidante' },
            { nome: 'Vitamina de banana com aveia', beneficio: 'Energia sustentada' },
            { nome: 'Iogurte natural com chia', beneficio: 'Pode combinar culturas do iogurte e fibras da chia, conforme o produto' }
          ]
        },
        almoco: {
          principal: 'Salada Arco-Íris + Proteína leve',
          receitaId: '15',
          substituicoes: [
            { nome: 'Bowl de quinoa com vegetais', receitaId: '5', beneficio: 'Proteína completa' },
            { nome: 'Wrap de folhas com frango', beneficio: 'Leve e nutritivo' },
            { nome: 'Sopa de legumes com frango', beneficio: 'Reconfortante' }
          ]
        },
        lanche: {
          principal: 'Água saborizada + Castanhas',
          receitaId: '17',
          substituicoes: [
            { nome: 'Frutas frescas + amêndoas', beneficio: 'Fibras + gordura boa' },
            { nome: 'Cenoura baby com homus', beneficio: 'Combinação de hortícola e leguminosa' },
            { nome: 'Chá verde + uvas', beneficio: 'Antioxidantes' }
          ]
        },
        jantar: {
          principal: 'Caldo Verde Nutritivo',
          receitaId: '18',
          substituicoes: [
            { nome: 'Sopa de abóbora com gengibre', receitaId: '38', beneficio: 'Sabor aromático numa alimentação variada' },
            { nome: 'Omelete de legumes', beneficio: 'Proteína leve' },
            { nome: 'Salada morna de grão-de-bico', beneficio: 'Leguminosa numa preparação morna' }
          ]
        }
      }
    },
    2: {
      titulo: 'Dia 2 - Intensificar',
      foco: 'Aumentar vegetais e reduzir processados',
      refeicoes: {
        manha: {
          principal: 'Chá de Cúrcuma Dourado',
          receitaId: '14',
          substituicoes: [
            { nome: 'Shot de gengibre com limão', beneficio: 'Tempero aromático; sem efeito isolado garantido' },
            { nome: 'Chá de hibisco gelado', beneficio: 'Bebida sem açúcar; uma mudança de líquidos não representa perda de gordura' },
            { nome: 'Água com vinagre de maçã', beneficio: 'Opção com frutas e folhas' }
          ]
        },
        cafe: {
          principal: 'Ovos mexidos com espinafre',
          substituicoes: [
            { nome: 'Tapioca com pasta de amendoim', beneficio: 'Energia e proteína' },
            { nome: 'Panqueca de banana e aveia', beneficio: 'Sem glúten, nutritiva' },
            { nome: 'Mingau de aveia com frutas', beneficio: 'Fibras solúveis' }
          ]
        },
        almoco: {
          principal: 'Peixe grelhado + Legumes no vapor',
          substituicoes: [
            { nome: 'Frango desfiado com salada', beneficio: 'Proteína magra' },
            { nome: 'Tofu grelhado com vegetais', beneficio: 'Opção vegana' },
            { nome: 'Sardinha com purê de batata doce', beneficio: 'Ômega 3' }
          ]
        },
        lanche: {
          principal: 'Abacate com limão e chia',
          substituicoes: [
            { nome: 'Banana com pasta de castanhas', beneficio: 'Energia rápida' },
            { nome: 'Mix de oleaginosas', beneficio: 'Gorduras boas' },
            { nome: 'Maçã com canela', beneficio: 'Combinação de fruta e especiaria; a resposta individual varia' }
          ]
        },
        jantar: {
          principal: 'Sopa de abóbora com gengibre',
          receitaId: '38',
          substituicoes: [
            { nome: 'Caldo de legumes com frango', beneficio: 'Nutritivo e leve' },
            { nome: 'Purê de couve-flor com ervas', beneficio: 'Low carb' },
            { nome: 'Creme de brócolis', beneficio: 'Rico em vitamina C' }
          ]
        }
      }
    },
    3: {
      titulo: 'Dia 3 - Consolidar',
      foco: 'Manter hidratação e variar as cores',
      refeicoes: {
        manha: {
          principal: 'Água morna com limão e gengibre',
          substituicoes: [
            { nome: 'Chá de dente-de-leão', beneficio: 'Infusão aromática; não é necessário fazer qualquer detox' },
            { nome: 'Shot de chlorella', beneficio: 'Suplementos exigem avaliação; prefira uma bebida habitual se desejar' },
            { nome: 'Água de coco com limão', beneficio: 'Eletrólitos naturais' }
          ]
        },
        cafe: {
          principal: 'Smoothie de Frutas Vermelhas',
          receitaId: '16',
          substituicoes: [
            { nome: 'Açaí bowl sem açúcar', beneficio: 'Fruta numa preparação sem açúcar adicionado' },
            { nome: 'Vitamina verde com couve', beneficio: 'Clorofila' },
            { nome: 'Iogurte grego com granola caseira', beneficio: 'Proteína + fibras' }
          ]
        },
        almoco: {
          principal: 'Bowl de Quinoa com Vegetais',
          receitaId: '5',
          substituicoes: [
            { nome: 'Salada mediterrânea com grão-de-bico', beneficio: 'Fibras + proteína' },
            { nome: 'Wrap de alface com atum', beneficio: 'Ômega 3 + leve' },
            { nome: 'Poke bowl caseiro', beneficio: 'Completo e saudável' }
          ]
        },
        lanche: {
          principal: 'Chá de hibisco + Damascos',
          substituicoes: [
            { nome: 'Água saborizada + tâmaras', beneficio: 'Doçura natural' },
            { nome: 'Pepino com cream cheese light', beneficio: 'Refrescante' },
            { nome: 'Morangos com chocolate 70%', beneficio: 'Antioxidantes' }
          ]
        },
        jantar: {
          principal: 'Omelete de legumes variados',
          substituicoes: [
            { nome: 'Caldo verde nutritivo', receitaId: '18', beneficio: 'Reconfortante' },
            { nome: 'Salada de grão-de-bico morna', beneficio: 'Leguminosa e vegetais numa preparação morna' },
            { nome: 'Legumes assados com ervas', beneficio: 'Simples e nutritivo' }
          ]
        }
      }
    },
    4: {
      titulo: 'Dia 4 - Variar',
      foco: 'Experimentar novos sabores e alimentos variados',
      refeicoes: {
        manha: {
          principal: 'Shot de gengibre com cúrcuma',
          substituicoes: [
            { nome: 'Água com pepino e hortelã', beneficio: 'Refrescante' },
            { nome: 'Chá de cavalinha', beneficio: 'Infusão aromática; não é estratégia de perda de gordura' },
            { nome: 'Kombucha natural', beneficio: 'Bebida fermentada; confira a composição e a tolerância' }
          ]
        },
        cafe: {
          principal: 'Tapioca com pasta de amendoim',
          substituicoes: [
            { nome: 'Crepioca com queijo cottage', beneficio: 'Proteína + carboidrato' },
            { nome: 'Pão de queijo de batata doce', beneficio: 'Sem glúten' },
            { nome: 'Wrap de couve com ovos', beneficio: 'Low carb' }
          ]
        },
        almoco: {
          principal: 'Frango com curry e arroz integral',
          substituicoes: [
            { nome: 'Peixe ao molho de maracujá', beneficio: 'Ômega 3 + vitamina C' },
            { nome: 'Strogonoff de cogumelos', beneficio: 'Opção vegana' },
            { nome: 'Moqueca de legumes', beneficio: 'Preparação brasileira com vegetais' }
          ]
        },
        lanche: {
          principal: 'Maçã assada com canela',
          substituicoes: [
            { nome: 'Pera com cottage', beneficio: 'Fibras + proteína' },
            { nome: 'Kiwi com sementes de girassol', beneficio: 'Vitamina C + E' },
            { nome: 'Chips de batata doce caseiros', beneficio: 'Preparação crocante feita em casa' }
          ]
        },
        jantar: {
          principal: 'Sopa de lentilha com especiarias',
          substituicoes: [
            { nome: 'Creme de aspargos', beneficio: 'Prebiótico' },
            { nome: 'Quiche de legumes sem massa', beneficio: 'Proteico' },
            { nome: 'Ratatouille', beneficio: 'Mediterrâneo' }
          ]
        }
      }
    },
    5: {
      titulo: 'Dia 5 - Aprofundar',
      foco: 'Explorar sabores e variar os alimentos ao longo do dia',
      refeicoes: {
        manha: {
          principal: 'Chá de gengibre com limão',
          substituicoes: [
            { nome: 'Golden milk (leite dourado)', beneficio: 'Combinação de especiarias; sem efeito isolado garantido' },
            { nome: 'Água com aloe vera', beneficio: 'Opção de bebida; confirme a composição e a tolerância' },
            { nome: 'Suco de couve com maçã', beneficio: 'Opção com frutas e folhas' }
          ]
        },
        cafe: {
          principal: 'Omelete de claras com ervas',
          substituicoes: [
            { nome: 'Panqueca de espinafre', beneficio: 'Ferro + proteína' },
            { nome: 'Mingau de chia com frutas', beneficio: 'Ômega 3 vegetal' },
            { nome: 'Tofu mexido com vegetais', beneficio: 'Proteína vegetal' }
          ]
        },
        almoco: {
          principal: 'Salmão grelhado com legumes',
          substituicoes: [
            { nome: 'Atum selado com gergelim', beneficio: 'Ômega 3' },
            { nome: 'Frango ao limão siciliano', beneficio: 'Vitamina C + proteína' },
            { nome: 'Hambúrguer de grão-de-bico', beneficio: 'Opção vegana' }
          ]
        },
        lanche: {
          principal: 'Iogurte com sementes de chia',
          substituicoes: [
            { nome: 'Kefir com frutas vermelhas', beneficio: 'Alimento fermentado; confira a composição e a tolerância' },
            { nome: 'Pudim de chia com cacau', beneficio: 'Antioxidante' },
            { nome: 'Smoothie de abacate', beneficio: 'Gordura boa' }
          ]
        },
        jantar: {
          principal: 'Creme de couve-flor com cúrcuma',
          substituicoes: [
            { nome: 'Sopa de tomate com manjericão', beneficio: 'Licopeno' },
            { nome: 'Purê de ervilha com hortelã', beneficio: 'Proteína vegetal' },
            { nome: 'Caldo de vegetais', beneficio: 'Preparação simples com vegetais, sem efeito de limpeza ou detox' }
          ]
        }
      }
    },
    6: {
      titulo: 'Dia 6 - Celebrar',
      foco: 'Comemorar as conquistas com escolhas conscientes',
      refeicoes: {
        manha: {
          principal: 'Água aromatizada com frutas',
          receitaId: '17',
          substituicoes: [
            { nome: 'Suco natural de melancia', beneficio: 'Bebida sem açúcar; uma mudança de líquidos não representa perda de gordura' },
            { nome: 'Chá gelado de frutas', beneficio: 'Refrescante' },
            { nome: 'Smoothie tropical', beneficio: 'Vitaminas' }
          ]
        },
        cafe: {
          principal: 'Brunch saudável completo',
          substituicoes: [
            { nome: 'Ovos beneditinos fit', beneficio: 'Especial de fim de semana' },
            { nome: 'Waffles de aveia com frutas', beneficio: 'Doce saudável' },
            { nome: 'Shakshuka (ovos no molho)', beneficio: 'Proteína + vegetais' }
          ]
        },
        almoco: {
          principal: 'Prato colorido livre',
          substituicoes: [
            { nome: 'Buddha bowl personalizado', beneficio: 'Escolha seus favoritos' },
            { nome: 'Salada especial com proteína', beneficio: 'Leve e completo' },
            { nome: 'Risoto de cogumelos', beneficio: 'Comfort food saudável' }
          ]
        },
        lanche: {
          principal: 'Sobremesa consciente',
          substituicoes: [
            { nome: 'Mousse de chocolate 70%', beneficio: 'Antioxidante' },
            { nome: 'Sorvete de banana caseiro', beneficio: 'Sem açúcar' },
            { nome: 'Frutas com fondue de chocolate', beneficio: 'Delícia saudável' }
          ]
        },
        jantar: {
          principal: 'Refeição leve de celebração',
          substituicoes: [
            { nome: 'Tábua de queijos e frutas', beneficio: 'Social e saudável' },
            { nome: 'Fondue de vegetais', beneficio: 'Compartilhar' },
            { nome: 'Espetinhos de frango com legumes', beneficio: 'Divertido' }
          ]
        }
      }
    },
    7: {
      titulo: 'Dia 7 - Renovar',
      foco: 'Preparar corpo e mente para o próximo ciclo',
      refeicoes: {
        manha: {
          principal: 'Ritual de hidratação matinal',
          substituicoes: [
            { nome: 'Água com limão + meditação', beneficio: 'Corpo e mente' },
            { nome: 'Chá de ervas + journaling', beneficio: 'Uma pausa para reflexão' },
            { nome: 'Água morna + gratidão', beneficio: 'Mindfulness' }
          ]
        },
        cafe: {
          principal: 'Café da manhã intuitivo',
          substituicoes: [
            { nome: 'Escolha o que seu corpo pedir', beneficio: 'Escuta corporal' },
            { nome: 'Receita favorita da semana', beneficio: 'Autonomia' },
            { nome: 'Experimentar algo novo', beneficio: 'Curiosidade' }
          ]
        },
        almoco: {
          principal: 'Prato Serena equilibrado',
          substituicoes: [
            { nome: '½ vegetais + ¼ proteína + ¼ carb', beneficio: 'Equilíbrio' },
            { nome: 'Bowl completo personalizado', beneficio: 'Criatividade' },
            { nome: 'Sua combinação favorita', beneficio: 'Prazer + nutrição' }
          ]
        },
        lanche: {
          principal: 'Pausa consciente',
          substituicoes: [
            { nome: 'Chá + momento de silêncio', beneficio: 'Autocuidado' },
            { nome: 'Frutas + leitura', beneficio: 'Nutrição dupla' },
            { nome: 'Caminhada + água', beneficio: 'Movimento suave' }
          ]
        },
        jantar: {
          principal: 'Encerramento suave',
          substituicoes: [
            { nome: 'Sopa leve favorita', beneficio: 'Conforto' },
            { nome: 'Salada morna completa', beneficio: 'Satisfação' },
            { nome: 'Chá + reflexão da semana', beneficio: 'Gratidão' }
          ]
        }
      }
    }
  };
