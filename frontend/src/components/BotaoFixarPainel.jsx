import React, { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

/**
 * Botão para fixar item no Acesso Rápido da Semana
 *
 * @param {Object} props
 * @param {string} props.tipoItem - Tipo: receita, modulo, ferramenta, protocolo
 * @param {string} props.idItem - ID único do item
 * @param {string} props.titulo - Título do item
 * @param {string} props.subtitulo - Subtítulo opcional
 * @param {string} props.icone - Emoji ou nome do ícone
 * @param {string} props.cor - Cor em hex
 * @param {string} props.secao - Seção para navegação
 */
const BotaoFixarPainel = ({
  tipoItem,
  idItem,
  titulo,
  subtitulo = null,
  icone = '⭐',
  cor = '#5D5870',
  secao
}) => {
  const [isFixado, setIsFixado] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const userId = localStorage.getItem('menopausa_user_id');

  // Verificar se já está fixado
  useEffect(() => {
    const verificarSeFixado = async () => {
      if (!userId) return;

      try {
        const response = await fetch(`${API_URL}/api/painel/acessos-rapidos/${userId}`);
        if (response.ok) {
          const data = await response.json();
          const jaFixado = data.itens.some(item =>
            item.id_item === idItem && item.tipo_item === tipoItem
          );
          setIsFixado(jaFixado);
        }
      } catch (error) {
        console.error('Erro ao verificar fixação:', error);
      }
    };

    verificarSeFixado();
  }, [userId, idItem, tipoItem]);

  const handleFixar = async (e) => {
    e.stopPropagation();
    e.preventDefault();

    if (!userId) {
      toast.error('Faça login para usar esta funcionalidade');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/painel/fixar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          tipo_item: tipoItem,
          id_item: idItem,
          titulo,
          subtitulo,
          icone,
          cor,
          secao
        })
      });

      const data = await response.json();

      if (response.ok) {
        if (data.already_exists) {
          toast.info('Item já está no Acesso Rápido');
        } else {
          setIsFixado(true);
          toast.success('✨ Adicionado ao seu Acesso Rápido da Semana!');
        }
      } else {
        toast.error(data.detail || 'Erro ao fixar item');
      }
    } catch (error) {
      console.error('Erro ao fixar:', error);
      toast.error('Erro ao fixar item. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleFixar}
      disabled={isLoading || isFixado}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0.75rem 1.25rem',
        background: isFixado
          ? 'linear-gradient(135deg, #6F3AA0 0%, #5C3B87 100%)'
          : 'linear-gradient(135deg, #FFFFFF 0%, #FBFAFD 100%)',
        color: isFixado ? 'white' : '#5C3B87',
        border: isFixado ? 'none' : '2px solid #DED4ED',
        borderRadius: '12px',
        fontSize: '0.9rem',
        fontWeight: 600,
        cursor: isLoading ? 'wait' : (isFixado ? 'default' : 'pointer'),
        boxShadow: isFixado
          ? '0 4px 12px rgba(245, 158, 11, 0.3)'
          : '0 2px 8px rgba(0, 0, 0, 0.08)',
        transition: 'all 0.2s ease',
        opacity: isLoading ? 0.6 : 1
      }}
      onMouseOver={(e) => {
        if (!isFixado && !isLoading) {
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.12)';
        }
      }}
      onMouseOut={(e) => {
        if (!isFixado && !isLoading) {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.08)';
        }
      }}
    >
      <Star
        size={18}
        fill={isFixado ? 'white' : 'none'}
        color={isFixado ? 'white' : '#6F3AA0'}
        strokeWidth={2}
      />
      {isLoading ? 'Fixando...' : (isFixado ? 'Fixado no Painel' : 'Fixar no Painel')}
    </button>
  );
};

export default BotaoFixarPainel;
