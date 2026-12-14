import { mealThumbnail } from '@/utils/mealThumbnail';
import { accountStorage } from '@/utils/accountStorage';
import NutritionHistory from '@/components/NutritionHistory';
import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, Loader2, Apple, Flame, Droplet, Zap, Check, X, History, ScanLine, User, ChevronDown, HelpCircle } from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { migrateNutriScanStorage } from '@/utils/migrateNutriScanStorage';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

// Componente de Gráfico Circular
const CircularProgress = ({ value, max, color, size = 80, strokeWidth = 8 }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const progress = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--rp-line)" strokeWidth={strokeWidth} />
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={strokeWidth}
        strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.5s ease' }} />
    </svg>
  );
};

export default function NutriScanEmbed() {
  // Implementação canónica dos embeds: análise por foto, busca manual e histórico.
  const [scanMode, setScanMode] = useState(() => {
    migrateNutriScanStorage();
    return 'photo';
  });
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);
  const [infoExpanded, setInfoExpanded] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedFood, setSelectedFood] = useState(null);
  const [foodQuantity, setFoodQuantity] = useState(100);

  const [todayData, setTodayData] = useState(() => {
    const saved = accountStorage.getItem('nutriscan_today');
    const parsed = saved ? JSON.parse(saved) : null;
    return parsed?.date === new Date().toDateString() ? parsed : {
      date: new Date().toDateString(), calories: 0, protein: 0, carbs: 0, fat: 0, scans: 0, meals: []
    };
  });

  const [scanHistory, setScanHistory] = useState(() => {
    const saved = accountStorage.getItem('nutriscan_history');
    return saved ? JSON.parse(saved) : [];
  });

  const goals = (() => { try { const p = JSON.parse(accountStorage.getItem('nutrition_profile')); if (p?.macros) return { calories: p.targetCalories, ...p.macros }; } catch {} return { calories: 2000, protein: 75, carbs: 200, fat: 65 }; })();

  useEffect(() => {
    accountStorage.setItem('nutriscan_today', JSON.stringify(todayData));
  }, [todayData]);

  useEffect(() => {
    accountStorage.setItem('nutriscan_history', JSON.stringify(scanHistory));
  }, [scanHistory]);

  const FOOD_DATABASE = [
    // Proteínas
    { name: 'Peito de frango grelhado', category: 'Proteína', calories: 165, protein: 31, carbs: 0, fat: 3.6 },
    { name: 'Ovo cozido', category: 'Proteína', calories: 155, protein: 13, carbs: 1.1, fat: 11 },
    { name: 'Salmão grelhado', category: 'Proteína', calories: 206, protein: 22, carbs: 0, fat: 13 },
    // Carboidratos
    { name: 'Arroz integral cozido', category: 'Carboidrato', calories: 111, protein: 2.6, carbs: 23, fat: 0.9 },
    { name: 'Batata doce cozida', category: 'Carboidrato', calories: 86, protein: 1.6, carbs: 20, fat: 0.1 },
    { name: 'Aveia', category: 'Carboidrato', calories: 389, protein: 16.9, carbs: 66, fat: 6.9 },
    // Vegetais
    { name: 'Brócolis cozido', category: 'Vegetal', calories: 35, protein: 2.4, carbs: 7, fat: 0.4 },
    { name: 'Espinafre cru', category: 'Vegetal', calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4 },
    // Frutas
    { name: 'Banana', category: 'Fruta', calories: 89, protein: 1.1, carbs: 23, fat: 0.3 },
    { name: 'Maçã', category: 'Fruta', calories: 52, protein: 0.3, carbs: 14, fat: 0.2 },
    // Gorduras
    { name: 'Azeite de oliva', category: 'Gordura', calories: 884, protein: 0, carbs: 0, fat: 100 },
    { name: 'Abacate', category: 'Gordura', calories: 160, protein: 2, carbs: 8.5, fat: 15 },
  ];

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
      setResult(null);
    }
  };

  const handleScan = async () => {
    if (!selectedImage) {
      toast.error('Selecione uma imagem primeiro');
      return;
    }

    setAnalyzing(true);
    const formData = new FormData();
    formData.append('image', selectedImage);

    try {
      const response = await fetch(`${API_URL}/api/nutriscan/analyze`, {
        method: 'POST',
        body: formData
      });

      const raw = await response.json();
      const data = raw.analysis ? raw : {success:response.ok,analysis:raw};

      if (response.ok && data.success) {
        setResult(data.analysis);

        const newMeal = {
          id: Date.now(),
          timestamp: new Date().toISOString(),
          image: await mealThumbnail(selectedImage),
          ...data.analysis
        };

        setScanHistory(prev => [newMeal, ...prev]);

        setTodayData(prev => ({
          ...prev, date: new Date().toDateString(),
          calories: prev.calories + data.analysis.calories,
          protein: prev.protein + data.analysis.protein,
          carbs: prev.carbs + data.analysis.carbs,
          fat: prev.fat + data.analysis.fat,
          scans: prev.scans + 1,
          meals: [...prev.meals, newMeal]
        }));

        toast.success('Análise concluída!');
      } else {
        toast.error('Erro ao analisar imagem');
      }
    } catch (error) {
      console.error('Erro:', error);
      toast.error('Erro ao conectar com servidor');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    const results = FOOD_DATABASE.filter(food =>
      food.name.toLowerCase().includes(query.toLowerCase()) ||
      food.category.toLowerCase().includes(query.toLowerCase())
    );

    setSearchResults(results);
  };

  const addManualFood = () => {
    if (!selectedFood) return;

    const multiplier = foodQuantity / 100;
    const foodData = {
      foodName: `${selectedFood.name} (${foodQuantity}g)`,
      calories: Math.round(selectedFood.calories * multiplier),
      protein: Math.round(selectedFood.protein * multiplier),
      carbs: Math.round(selectedFood.carbs * multiplier),
      fat: Math.round(selectedFood.fat * multiplier)
    };

    const newMeal = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      image: null,
      manual: true,
      ...foodData
    };

    setScanHistory(prev => [newMeal, ...prev]);

    setTodayData(prev => ({
          ...prev, date: new Date().toDateString(),
      calories: prev.calories + foodData.calories,
      protein: prev.protein + foodData.protein,
      carbs: prev.carbs + foodData.carbs,
      fat: prev.fat + foodData.fat,
      scans: prev.scans + 1,
      meals: [...prev.meals, newMeal]
    }));

    toast.success('Alimento adicionado!');
    setSelectedFood(null);
    setSearchQuery('');
    setSearchResults([]);
  };

  return (
    <div>
      {/* Caixa Clicável - Por que é importante conhecer suas calorias */}
        <div
          onClick={() => setInfoExpanded(!infoExpanded)}
          style={{
            background: 'linear-gradient(135deg, #FEFCE8 0%, #FEF9C3 100%)',
            borderRadius: '16px',
            padding: '1.25rem 1.5rem',
            marginBottom: '1.5rem',
            boxShadow: '0 2px 8px rgba(234, 179, 8, 0.1)',
            border: '2px solid #DCC9F0',
            cursor: 'pointer',
            transition: 'all 0.3s ease'
          }}
        >
          {/* Header clicável */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{
                width: '40px',
                height: '40px',
                background: 'rgba(251, 191, 36, 0.2)',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <HelpCircle size={22} color="var(--rp-plum)" />
              </div>
              <h3 style={{
                margin: 0,
                fontSize: '1rem',
                fontWeight: 600,
                color: 'var(--rp-plum)',
                fontFamily: "'Fraunces', serif"
              }}>
                Por que é importante conhecer suas calorias diárias?
              </h3>
            </div>
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              background: infoExpanded ? 'var(--rp-plum)' : 'rgba(251, 191, 36, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.3s ease',
              transform: infoExpanded ? 'rotate(180deg)' : 'rotate(0deg)'
            }}>
              <ChevronDown size={18} color={infoExpanded ? 'white' : 'var(--rp-plum)'} />
            </div>
          </div>

          {/* Conteúdo expansível */}
          <div style={{
            maxHeight: infoExpanded ? '600px' : '0',
            overflow: 'hidden',
            transition: 'all 0.4s ease',
            opacity: infoExpanded ? 1 : 0
          }}>
            <div style={{ paddingTop: '1.25rem' }}>
              <p style={{ margin: '0 0 1rem', fontSize: '0.95rem', lineHeight: 1.7, color: 'var(--rp-muted)' }}>
                Após os 40 anos, o metabolismo tende a ficar mais sensível a picos glicêmicos, restrições extremas e sedentarismo. Estratégias que funcionavam antes podem não gerar o mesmo efeito agora.
              </p>

              <p style={{ margin: '0 0 0.5rem', fontSize: '0.95rem', fontWeight: 600, color: 'var(--rp-plum)' }}>
                Ter uma referência clara ajuda você a:
              </p>

              <ul style={{ margin: '0 0 1rem', paddingLeft: '1.5rem', fontSize: '0.9rem', lineHeight: 1.8, color: 'var(--rp-muted)' }}>
                <li>Evitar dietas excessivamente restritivas</li>
                <li>Proteger massa muscular</li>
                <li>Controlar oscilações de glicemia</li>
                <li>Reduzir inflamação metabólica</li>
              </ul>

              <p style={{
                margin: '0 0 1rem', fontSize: '0.9rem', fontStyle: 'italic',
                padding: '0.85rem', background: 'rgba(255,255,255,0.6)', borderLeft: '3px solid var(--rp-plum)',
                borderRadius: '8px', color: 'var(--rp-plum)'
              }}>
                O que não é monitorado dificilmente é ajustado com precisão.
              </p>

              <div style={{
                background: 'linear-gradient(135deg, #F3E8FF 0%, #E9D5FF 100%)',
                padding: '1rem', borderRadius: '10px', border: '1px solid #C084FC20'
              }}>
                <p style={{ margin: '0 0 0.5rem', fontSize: '0.9rem', fontWeight: 600, color: 'var(--rp-plum)' }}>
                  O sistema estima:
                </p>
                <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.85rem', lineHeight: 1.7, color: 'var(--rp-plum)' }}>
                  <li><strong>Quantidade de calorias diárias</strong></li>
                  <li><strong>Meta proteica</strong></li>
                  <li><strong>Distribuição de macronutrientes</strong></li>
                  <li><strong>Direcionamento estratégico</strong></li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Cards de Resumo */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>

          <div style={{ background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)', borderRadius: '16px', padding: '1.5rem', border: '1px solid #6F3AA020', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Flame size={20} color="var(--rp-plum)" />
              <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--rp-plum)', fontWeight: 600 }}>Calorias de hoje</h3>
            </div>
            <div>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#B45309', marginBottom: '0.5rem' }}>Meta: {goals.calories} kcal</p>
              <p style={{ margin: 0, fontSize: '2rem', fontWeight: 700, color: 'var(--rp-plum)' }}>{todayData.calories}</p>
              <div style={{ background: '#FCD34D', borderRadius: '8px', height: '6px', marginTop: '0.75rem', overflow: 'hidden' }}>
                <div style={{ background: 'var(--rp-plum)', height: '100%', width: `${Math.min((todayData.calories / goals.calories) * 100, 100)}%`, transition: 'width 0.5s ease' }}></div>
              </div>
            </div>
          </div>

          <div style={{ background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)', borderRadius: '16px', padding: '1.5rem', border: '1px solid var(--rp-plum)20', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Droplet size={20} color="var(--rp-plum)" />
              <h3 style={{ margin: 0, fontSize: '0.9rem', color: '#1E3A8A', fontWeight: 600 }}>Proteína</h3>
            </div>
            <div>
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--rp-plum)', marginBottom: '0.5rem' }}>Meta: {goals.protein}g</p>
              <p style={{ margin: 0, fontSize: '2rem', fontWeight: 700, color: 'var(--rp-plum)' }}>{todayData.protein}g</p>
              <div style={{ background: '#93C5FD', borderRadius: '8px', height: '6px', marginTop: '0.75rem', overflow: 'hidden' }}>
                <div style={{ background: 'var(--rp-plum)', height: '100%', width: `${Math.min((todayData.protein / goals.protein) * 100, 100)}%`, transition: 'width 0.5s ease' }}></div>
              </div>
            </div>
          </div>

          <div style={{ background: 'linear-gradient(135deg, #FCE7F3 0%, #FBCFE8 100%)', borderRadius: '16px', padding: '1.5rem', border: '1px solid #6F3AA020', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Apple size={20} color="#BE185D" />
              <h3 style={{ margin: 0, fontSize: '0.9rem', color: '#9F1239', fontWeight: 600 }}>Carboidratos</h3>
            </div>
            <div>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#BE185D', marginBottom: '0.5rem' }}>Meta: {goals.carbs}g</p>
              <p style={{ margin: 0, fontSize: '2rem', fontWeight: 700, color: '#BE185D' }}>{todayData.carbs}g</p>
              <div style={{ background: '#F9A8D4', borderRadius: '8px', height: '6px', marginTop: '0.75rem', overflow: 'hidden' }}>
                <div style={{ background: '#BE185D', height: '100%', width: `${Math.min((todayData.carbs / goals.carbs) * 100, 100)}%`, transition: 'width 0.5s ease' }}></div>
              </div>
            </div>
          </div>

          <div style={{ background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)', borderRadius: '16px', padding: '1.5rem', border: '1px solid #6F3AA020', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Zap size={20} color="var(--rp-plum)" />
              <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--rp-plum)', fontWeight: 600 }}>Gordura</h3>
            </div>
            <div>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#B45309', marginBottom: '0.5rem' }}>Meta: {goals.fat}g</p>
              <p style={{ margin: 0, fontSize: '2rem', fontWeight: 700, color: 'var(--rp-plum)' }}>{todayData.fat}g</p>
              <div style={{ background: '#FCD34D', borderRadius: '8px', height: '6px', marginTop: '0.75rem', overflow: 'hidden' }}>
                <div style={{ background: 'var(--rp-plum)', height: '100%', width: `${Math.min((todayData.fat / goals.fat) * 100, 100)}%`, transition: 'width 0.5s ease' }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Modo de Scanner */}
        <div style={{ background: 'var(--rp-surface)', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', border: '1px solid var(--rp-line)', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <button
              onClick={() => setScanMode('photo')}
              style={{
                flex: 1, padding: '0.75rem', borderRadius: '12px',
                border: scanMode === 'photo' ? '2px solid var(--rp-plum)' : '1px solid var(--rp-line)',
                background: scanMode === 'photo' ? '#F3E8FF' : 'white',
                color: scanMode === 'photo' ? 'var(--rp-plum)' : '#6B7280',
                fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'
              }}
            >
              <Camera size={18} />
              Foto
            </button>
            <button
              onClick={() => setScanMode('search')}
              style={{
                flex: 1, padding: '0.75rem', borderRadius: '12px',
                border: scanMode === 'search' ? '2px solid var(--rp-plum)' : '1px solid var(--rp-line)',
                background: scanMode === 'search' ? '#F3E8FF' : 'white',
                color: scanMode === 'search' ? 'var(--rp-plum)' : '#6B7280',
                fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'
              }}
            >
              <Apple size={18} />
              Buscar
            </button>
          </div>

          {scanMode === 'photo' && (
            <div>
              {!imagePreview ? (
                <div
                  onClick={() => fileInputRef.current.click()}
                  style={{
                    border: '2px dashed #C084FC', borderRadius: '16px', padding: '3rem',
                    textAlign: 'center', cursor: 'pointer', background: 'var(--rp-surface)',
                    transition: 'all 0.3s ease'
                  }}
                >
                  <Upload size={48} color="var(--rp-plum)" style={{ margin: '0 auto 1rem' }} />
                  <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--rp-plum)' }}>
                    Clique para adicionar foto
                  </p>
                  <p style={{ margin: '0.5rem 0 0', fontSize: '0.9rem', color: '#6B7280' }}>
                    Tire uma foto da sua refeição
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleImageSelect}
                    style={{ display: 'none' }}
                  />
                </div>
              ) : (
                <div>
                  <div style={{ position: 'relative', marginBottom: '1rem' }}>
                    <img
                      src={imagePreview}
                      alt="Preview"
                      style={{ width: '100%', borderRadius: '12px', maxHeight: '300px', objectFit: 'cover' }}
                    />
                    <button
                      onClick={() => {
                        setImagePreview(null);
                        setSelectedImage(null);
                        setResult(null);
                      }}
                      style={{
                        position: 'absolute', top: '0.75rem', right: '0.75rem',
                        background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%',
                        width: '32px', height: '32px', display: 'flex', alignItems: 'center',
                        justifyContent: 'center', cursor: 'pointer'
                      }}
                    >
                      <X size={18} color="white" />
                    </button>
                  </div>

                  <button
                    onClick={handleScan}
                    disabled={analyzing}
                    style={{
                      width: '100%', padding: '1rem', borderRadius: '12px',
                      background: analyzing ? '#E9E2F2' : 'linear-gradient(135deg, var(--rp-plum) 0%, #6F3AA0 100%)',
                      color: 'white', border: 'none', fontWeight: 700, fontSize: '1rem',
                      cursor: analyzing ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'
                    }}
                  >
                    {analyzing ? <Loader2 size={20} className="animate-spin" /> : <ScanLine size={20} />}
                    {analyzing ? 'Analisando...' : 'Analisar Refeição'}
                  </button>
                </div>
              )}
            </div>
          )}

          {scanMode === 'search' && (
            <div>
              <input
                type="text"
                placeholder="Buscar alimento (ex: frango, arroz, banana...)"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                style={{
                  width: '100%', padding: '0.75rem 1rem', borderRadius: '12px',
                  border: '1px solid var(--rp-line)', fontSize: '1rem',
                  marginBottom: '1rem'
                }}
              />

              {searchResults.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                  {searchResults.map((food, idx) => (
                    <div
                      key={idx}
                      onClick={() => setSelectedFood(food)}
                      style={{
                        padding: '0.75rem', borderRadius: '8px',
                        border: selectedFood?.name === food.name ? '2px solid var(--rp-plum)' : '1px solid var(--rp-line)',
                        background: selectedFood?.name === food.name ? '#F3E8FF' : 'white',
                        cursor: 'pointer'
                      }}
                    >
                      <p style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--rp-plum)' }}>{food.name}</p>
                      <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: '#6B7280' }}>
                        {food.calories}kcal | P: {food.protein}g | C: {food.carbs}g | G: {food.fat}g
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {selectedFood && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--rp-plum)', fontWeight: 600, marginBottom: '0.5rem' }}>
                    Quantidade (gramas):
                  </label>
                  <input
                    type="number"
                    value={foodQuantity}
                    onChange={(e) => setFoodQuantity(Math.max(1, parseInt(e.target.value) || 100))}
                    style={{
                      width: '100%', padding: '0.75rem', borderRadius: '8px',
                      border: '1px solid var(--rp-line)', fontSize: '1rem', marginBottom: '1rem'
                    }}
                  />

                  <button
                    onClick={addManualFood}
                    style={{
                      width: '100%', padding: '1rem', borderRadius: '12px',
                      background: 'linear-gradient(135deg, var(--rp-sage) 0%, #3D806E 100%)',
                      color: 'white', border: 'none', fontWeight: 700, fontSize: '1rem',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'
                    }}
                  >
                    <Check size={20} />
                    Adicionar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <NutritionHistory history={scanHistory} goals={goals} />
        {/* Histórico de Refeições */}
        {scanHistory.length > 0 && (
          <div style={{ background: 'var(--rp-surface)', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', border: '1px solid var(--rp-line)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <History size={20} color="var(--rp-plum)" />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--rp-plum)' }}>
                Histórico de Refeições
              </h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {scanHistory.slice(0, 10).map((meal) => (
                <div
                  key={meal.id}
                  style={{
                    padding: '1rem', borderRadius: '12px', border: '1px solid var(--rp-line)',
                    background: 'var(--rp-surface)', display: 'flex', gap: '1rem', alignItems: 'center'
                  }}
                >
                  {meal.image && (
                    <img
                      src={meal.image}
                      alt="Refeição"
                      style={{ width: '60px', height: '60px', borderRadius: '8px', objectFit: 'cover' }}
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: 'var(--rp-plum)' }}>
                      {meal.foodName || 'Refeição'}
                    </p>
                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: '#6B7280' }}>
                      {meal.calories}kcal | P: {meal.protein}g | C: {meal.carbs}g | G: {meal.fat}g
                    </p>
                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: 'var(--rp-muted)' }}>
                      {new Date(meal.timestamp).toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
  );
}
