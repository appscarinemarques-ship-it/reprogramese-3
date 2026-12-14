import React, { useState, useEffect } from 'react';
import { Calendar, TrendingUp, CheckCircle, Clock, Award, ArrowRight, Trophy, Target } from 'lucide-react';
import { toast } from '@/components/ui/sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const DashboardFase = ({ userId }) => {
  const [faseAtual, setFaseAtual] = useState(null);
  const [diasNaFase, setDiasNaFase] = useState(0);
  const [progressoFase, setProgressoFase] = useState(0);
  const [historicoFases, setHistoricoFases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    carregarDadosFase();
  }, [userId]);

  const carregarDadosFase = async () => {
    try {
      setLoading(true);

      // Buscar fase atual
      const response = await fetch(`${API_URL}/api/metodo-4r/fase/${userId}`);
      if (response.ok) {
        const data = await response.json();

        if (data.has_fase) {
          setFaseAtual(data.fase);

          // Calcular dias na fase
          if (data.data_inicio) {
            const inicio = new Date(data.data_inicio);
            const hoje = new Date();
            const diffTime = Math.abs(hoje - inicio);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            setDiasNaFase(diffDays);

            // Calcular progresso (baseado em 14 dias = 100%)
            const progresso = Math.min((diffDays / 14) * 100, 100);
            setProgressoFase(Math.round(progresso));
          }

          // Buscar histórico (simulado - pode ser implementado no backend)
          setHistoricoFases([
            // Exemplo: { fase: 1, nome: 'Desinflamar', dataInicio: '2024-01-01', dataFim: '2024-01-15', concluida: true }
          ]);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar dados da fase:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConcluirFase = async () => {
    if (!faseAtual) return;

    const confirmacao = window.confirm(
      `Você tem certeza que deseja concluir a Fase ${faseAtual.numero} - ${faseAtual.nome}?\n\n` +
      `Isso significa que você se sente pronta para avançar para a próxima fase. ` +
      `Você poderá refazer o diagnóstico a qualquer momento.`
    );

    if (!confirmacao) return;

    try {
      toast.loading('Concluindo fase...');

      // Marcar fase como concluída e resetar para permitir novo diagnóstico
      const response = await fetch(`${API_URL}/api/metodo-4r/concluir-fase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          fase_concluida: faseAtual.numero
        })
      });

      if (response.ok) {
        toast.success('Parabéns! Fase concluída. Refaça o diagnóstico para avançar.');
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      } else {
        toast.error('Erro ao concluir fase');
      }
    } catch (error) {
      console.error('Erro:', error);
      toast.error('Erro ao conectar com servidor');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-gray-200">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="h-20 bg-gray-100 rounded"></div>
        </div>
      </div>
    );
  }

  if (!faseAtual) {
    return (
      <div className="bg-amber-50 rounded-2xl p-8 border border-amber-200 text-center">
        <Target size={48} className="mx-auto text-amber-600 mb-4" />
        <h3 className="text-xl font-bold text-gray-900 mb-2">
          Complete o Diagnóstico
        </h3>
        <p className="text-gray-700">
          Você ainda não foi classificada em nenhuma fase do Método 4R®.
          Complete o diagnóstico para receber sua estratégia personalizada.
        </p>
      </div>
    );
  }

  const fasesCores = {
    1: '#6A3A9F',
    2: '#7C3FB0',
    3: '#6F3AA0',
    4: '#5A9E8C'
  };

  const faseCor = fasesCores[faseAtual.numero];
  const prontoParaProximaFase = diasNaFase >= 14 || progressoFase >= 100;

  return (
    <div className="space-y-6">
      {/* Header com Fase Atual */}
      <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl p-8 border-2" style={{ borderColor: faseCor }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-gray-600 text-sm font-medium mb-1">Sua Fase Atual</p>
            <h2 className="text-3xl font-bold text-gray-900">
              Fase {faseAtual.numero} - {faseAtual.nome}
            </h2>
            <p className="text-gray-600 mt-1">{faseAtual.descricao}</p>
          </div>
          <div className="w-20 h-20 rounded-full flex items-center justify-center text-white text-3xl font-bold" style={{ backgroundColor: faseCor }}>
            {faseAtual.numero}
          </div>
        </div>

        {/* Contador de Dias */}
        <div className="bg-white rounded-xl p-6 mb-6 border border-gray-200">
          <div className="flex items-center gap-4 mb-4">
            <Calendar size={32} style={{ color: faseCor }} />
            <div className="flex-1">
              <p className="text-gray-600 text-sm font-medium">Tempo nesta fase</p>
              <p className="text-4xl font-bold text-gray-900">
                {diasNaFase} {diasNaFase === 1 ? 'dia' : 'dias'}
              </p>
            </div>
          </div>

          {/* Barra de Progresso */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Progresso da Fase</span>
              <span className="text-sm font-bold" style={{ color: faseCor }}>{progressoFase}%</span>
            </div>
            <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-500 rounded-full"
                style={{
                  width: `${progressoFase}%`,
                  backgroundColor: faseCor
                }}
              />
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Meta sugerida: 14 dias (pode variar conforme sua adaptação)
            </p>
          </div>
        </div>

        {/* Notificação de Progresso */}
        {prontoParaProximaFase && (
          <div className="bg-green-50 rounded-xl p-4 border border-green-200 mb-4">
            <div className="flex items-start gap-3">
              <Trophy size={24} className="text-green-600 flex-shrink-0" />
              <div className="flex-1">
                <p className="font-bold text-green-900 mb-1">
                  🎉 Você está pronta para a próxima fase!
                </p>
                <p className="text-sm text-green-800">
                  Você completou {diasNaFase} dias nesta fase. Quando se sentir preparada,
                  você pode concluir esta fase e avançar para o próximo nível do Método 4R®.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Botão de Conclusão */}
        <div className="flex gap-4">
          <button
            onClick={handleConcluirFase}
            disabled={!prontoParaProximaFase}
            className={`flex-1 py-4 rounded-xl font-bold text-lg transition-all flex items-center justify-center gap-3 ${
              prontoParaProximaFase
                ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:from-green-700 hover:to-emerald-700 shadow-lg hover:shadow-xl'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            <CheckCircle size={24} />
            CONCLUÍ ESTA FASE
            <ArrowRight size={24} />
          </button>
        </div>

        {!prontoParaProximaFase && (
          <p className="text-center text-gray-500 text-sm mt-3">
            Continue aplicando as estratégias da sua fase atual.
            O botão será liberado quando você atingir o tempo sugerido.
          </p>
        )}
      </div>

      {/* Histórico de Fases (se houver) */}
      {historicoFases.length > 0 && (
        <div className="bg-white rounded-2xl p-6 border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Award size={20} className="text-purple-600" />
            Histórico de Fases Completadas
          </h3>
          <div className="space-y-3">
            {historicoFases.map((fase, idx) => (
              <div key={idx} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle size={20} className="text-green-600" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">Fase {fase.fase} - {fase.nome}</p>
                  <p className="text-sm text-gray-600">
                    {new Date(fase.dataInicio).toLocaleDateString('pt-BR')} - {new Date(fase.dataFim).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                <Trophy size={20} className="text-amber-500" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardFase;
