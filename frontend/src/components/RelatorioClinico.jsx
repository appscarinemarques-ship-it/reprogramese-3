import React, { useState } from 'react';
import { FileText, Download, X, AlertTriangle, Loader2 } from 'lucide-react';
import jsPDF from 'jspdf';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const RelatorioClinico = ({ userId = 'default_user', nomeUsuario = 'Paciente' }) => {
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState(null);
  const [modalAberto, setModalAberto] = useState(false);

  const gerarPDF = async () => {
    setGerando(true);
    setErro(null);

    try {
      // Validar primeiro
      const validacao = await fetch(`${API_URL}/api/relatorio/validar/${userId}`);
      const validData = await validacao.json();

      if (!validData.pode_gerar) {
        setErro(validData.motivo);
        setGerando(false);
        return;
      }

      // Buscar dados completos
      const response = await fetch(`${API_URL}/api/relatorio/dados/${userId}?dias=30`);
      const dados = await response.json();

      if (!dados.suficiente) {
        setErro(dados.mensagem);
        setGerando(false);
        return;
      }

      // Criar PDF
      const doc = new jsPDF();
      let y = 20;
      const marginLeft = 20;
      const pageWidth = 170;

      // Título
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('RELATORIO DE ACOMPANHAMENTO', marginLeft, y);
      y += 7;
      doc.text('NUTRICIONAL E SINTOMATOLOGICO', marginLeft, y);
      y += 15;

      // Linha separadora
      doc.setLineWidth(0.5);
      doc.line(marginLeft, y, marginLeft + pageWidth, y);
      y += 10;

      // 1. Identificação
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('1. IDENTIFICACAO DA PACIENTE', marginLeft, y);
      y += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Nome: ${nomeUsuario}`, marginLeft, y); y += 6;
      doc.text(`Idade: ${dados.antropometricos?.idade || '-'} anos`, marginLeft, y); y += 6;
      doc.text(`Data do Relatorio: ${new Date().toLocaleDateString('pt-BR')}`, marginLeft, y); y += 6;
      doc.text(`Periodo Analisado: ${dados.identificacao?.dias_analisados || 30} dias`, marginLeft, y);
      y += 12;

      // 2. Dados Antropométricos
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('2. DADOS ANTROPOMETRICOS', marginLeft, y);
      y += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      if (dados.antropometricos) {
        doc.text(`Peso Inicial: ${dados.antropometricos.peso_inicial?.toFixed(1) || '-'} kg`, marginLeft, y); y += 6;
        doc.text(`Peso Atual: ${dados.antropometricos.peso_atual?.toFixed(1) || '-'} kg`, marginLeft, y); y += 6;
        doc.text(`Peso Desejado: ${dados.antropometricos.peso_desejado?.toFixed(1) || '-'} kg`, marginLeft, y); y += 6;
        doc.text(`Variacao Total: ${dados.antropometricos.variacao_total?.toFixed(1) || '0'} kg`, marginLeft, y); y += 6;
        if (dados.antropometricos.imc_atual) {
          doc.text(`IMC Atual: ${dados.antropometricos.imc_atual.valor} (${dados.antropometricos.imc_atual.classificacao})`, marginLeft, y); y += 6;
        }
        doc.text(`Altura: ${dados.antropometricos.altura || '-'} cm`, marginLeft, y);
      }
      y += 12;

      // 3. Metas Nutricionais
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('3. METAS NUTRICIONAIS', marginLeft, y);
      y += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      if (dados.metas_nutricionais) {
        doc.text(`TMB Calculada: ${dados.metas_nutricionais.tmb || '-'} kcal`, marginLeft, y); y += 6;
        doc.text(`Calorias Diarias Recomendadas: ${dados.metas_nutricionais.calorias_diarias || '-'} kcal`, marginLeft, y); y += 6;
        doc.text(`Proteina Diaria Recomendada: ${dados.metas_nutricionais.proteina_diaria || '-'} g`, marginLeft, y); y += 6;
        doc.text(`Meta Hidrica Diaria: ${dados.metas_nutricionais.agua_diaria || '-'} L`, marginLeft, y);
      }
      y += 12;

      // Nova página se necessário
      if (y > 240) {
        doc.addPage();
        y = 20;
      }

      // 4. Evolução Clínica
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('4. EVOLUCAO CLINICA', marginLeft, y);
      y += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      if (dados.evolucao_clinica) {
        doc.text(`Total de Registros: ${dados.evolucao_clinica.total_registros}`, marginLeft, y); y += 6;
        doc.text(`Dias com Registro: ${dados.evolucao_clinica.dias_com_registro}`, marginLeft, y); y += 6;
        doc.text(`Aderencia ao Acompanhamento: ${dados.evolucao_clinica.aderencia_percentual}%`, marginLeft, y); y += 6;
        doc.text(`Score Medio Geral: ${dados.evolucao_clinica.score_medio}/5`, marginLeft, y);
        y += 10;

        // Tabela de indicadores
        doc.setFont('helvetica', 'bold');
        doc.text('Indicadores (Media do Periodo):', marginLeft, y);
        y += 6;
        doc.setFont('helvetica', 'normal');

        const indicadores = dados.evolucao_clinica.indicadores;
        if (indicadores) {
          const nomes = {
            'inchaco': 'Inchaco',
            'sono': 'Sono',
            'energia': 'Energia',
            'clareza_mental': 'Clareza Mental',
            'humor': 'Humor'
          };

          Object.entries(indicadores).forEach(([key, val]) => {
            const tendencia = val.tendencia?.tendencia || 'estavel';
            const tendenciaTexto = tendencia === 'melhora' ? '(melhora)' : tendencia === 'regressao' ? '(queda)' : '(estavel)';
            doc.text(`  - ${nomes[key]}: ${val.media}/5 ${tendenciaTexto}`, marginLeft, y);
            y += 5;
          });
        }
      }
      y += 10;

      // Nova página se necessário
      if (y > 220) {
        doc.addPage();
        y = 20;
      }

      // 5. Evolução Semanal (tabela simples)
      if (dados.evolucao_clinica?.evolucao_semanal?.length > 0) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('5. EVOLUCAO SEMANAL', marginLeft, y);
        y += 8;

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text('Sem | Reg | Inch | Sono | Energ | Clar | Humor | Score', marginLeft, y);
        y += 5;
        doc.setFont('helvetica', 'normal');

        dados.evolucao_clinica.evolucao_semanal.slice(-4).forEach(sem => {
          doc.text(
            `  ${sem.semana}  |  ${sem.registros}  |  ${sem.inchaco_medio}  |  ${sem.sono_medio}  |  ${sem.energia_medio}  |  ${sem.clareza_medio}  |  ${sem.humor_medio}  |  ${sem.score_medio}`,
            marginLeft, y
          );
          y += 5;
        });
        y += 10;
      }

      // 6. Observações Clínicas
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('6. OBSERVACOES CLINICAS', marginLeft, y);
      y += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      if (dados.observacoes) {
        dados.observacoes.forEach(obs => {
          const lines = doc.splitTextToSize(`- ${obs}`, pageWidth);
          lines.forEach(line => {
            if (y > 270) {
              doc.addPage();
              y = 20;
            }
            doc.text(line, marginLeft, y);
            y += 5;
          });
        });
      }

      // Rodapé
      y += 15;
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      const rodape = doc.splitTextToSize(dados.rodape || '', pageWidth);
      rodape.forEach(line => {
        doc.text(line, marginLeft, y);
        y += 4;
      });

      // Salvar
      const dataAtual = new Date().toISOString().split('T')[0].replace(/-/g, '');
      doc.save(`relatorio_clinico_${dataAtual}.pdf`);
      setModalAberto(false);

    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      setErro('Erro ao gerar relatório. Tente novamente.');
    } finally {
      setGerando(false);
    }
  };

  return (
    <>
      {/* Botão discreto */}
      <button
        onClick={() => setModalAberto(true)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.6rem 1rem',
          background: '#FBFAFD',
          border: '1px solid #DED4ED',
          borderRadius: '8px',
          color: '#5C5470',
          fontSize: '0.8rem',
          fontWeight: 500,
          cursor: 'pointer',
          marginTop: '1rem'
        }}
      >
        <FileText size={16} />
        Gerar Relatorio Clinico
      </button>

      {/* Modal de confirmação */}
      {modalAberto && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '1.5rem',
            maxWidth: '400px',
            width: '100%'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>
                Relatorio Clinico
              </h3>
              <button
                onClick={() => setModalAberto(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <X size={20} color="#5D5870" />
              </button>
            </div>

            <p style={{ fontSize: '0.85rem', color: '#5C5470', marginBottom: '1rem' }}>
              O relatorio incluira dados antropometricos, metas nutricionais, evolucao dos indicadores e observacoes clinicas dos ultimos 30 dias.
            </p>

            {erro && (
              <div style={{
                background: '#F0E9F8',
                borderRadius: '8px',
                padding: '0.75rem',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.5rem'
              }}>
                <AlertTriangle size={16} color="#5C3B87" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span style={{ fontSize: '0.8rem', color: '#991B1B' }}>{erro}</span>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setModalAberto(false)}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  borderRadius: '10px',
                  border: '1px solid #DED4ED',
                  background: 'white',
                  color: '#5C5470',
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
              >
                Cancelar
              </button>
              <button
                onClick={gerarPDF}
                disabled={gerando}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  borderRadius: '10px',
                  border: 'none',
                  background: gerando ? '#81788F' : '#5C3B87',
                  color: 'white',
                  fontWeight: 600,
                  cursor: gerando ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                {gerando ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Gerando...
                  </>
                ) : (
                  <>
                    <Download size={16} />
                    Baixar PDF
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .animate-spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
};

export default RelatorioClinico;
