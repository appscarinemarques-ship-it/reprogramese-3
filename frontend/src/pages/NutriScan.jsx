import PackageScanner from '@/components/PackageScanner';
import {useEssential} from '@/components/FreemiumOffer';
import {getValidToken} from '@/utils/sanitize';
import {BehaviorLinks} from '@/components/BehaviorTools';
import { photoDraft, confirmedPhoto, PHOTO_FIELDS } from '@/utils/photoMealDraft';
import { mealThumbnail } from '@/utils/mealThumbnail';
import { accountStorage } from '@/utils/accountStorage';
import NutritionHistory from '@/components/NutritionHistory';
import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, Loader2, Apple, Flame, Droplet, Zap, AlertCircle, Check, X, History, BarChart3, ScanLine, TrendingUp, Target, Lightbulb, ChevronRight, User, Clock, Utensils } from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import NutritionProfile from '@/components/NutritionProfile';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

// Implementação canónica da página NutriScan.

// Componente de Gráfico Circular para Macros
const CircularProgress = ({ value, max, color, size = 80, strokeWidth = 8 }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const progress = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--rp-line)"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.5s ease' }}
      />
    </svg>
  );
};

export default function NutriScan({ afterScanner = null }) {
  const essential=useEssential();
  const [scanMode, setScanMode] = useState(essential?'search':'photo'); // 'photo' ou 'search'
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);
  const [savedPhoto,setSavedPhoto]=useState(false);
  const photoRequest=useRef(null);
  const savingPhoto=useRef(false);
  const photoOwner=useRef(null);
  const photoId=useRef(null);
  const [saving,setSaving]=useState(false);
  const photoMounted=useRef(true);
  useEffect(()=>{photoMounted.current=true;return()=>{photoMounted.current=false;photoRequest.current?.abort();};},[]);

  // Estados para busca manual
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedFood, setSelectedFood] = useState(null);
  const [foodQuantity, setFoodQuantity] = useState(100);

  // Perfil Nutricional das Calculadoras
  const [nutritionProfile, setNutritionProfile] = useState(() => {
    const saved = accountStorage.getItem('nutrition_profile');
    return saved ? JSON.parse(saved) : null;
  });
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Dados do dia
  const [todayData, setTodayData] = useState(() => {
    const saved = accountStorage.getItem('nutriscan_today');
    const today = new Date().toDateString();
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.date === today) return parsed;
    }
    return {
      date: today,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      meals: [],
      scans: 0
    };
  });

  // Histórico de refeições
  const [scanHistory, setScanHistory] = useState(() => {
    const saved = accountStorage.getItem('nutriscan_history');
    return saved ? JSON.parse(saved) : [];
  });

  // Metas diárias (usa perfil das calculadoras ou valores padrão)
  const goals = nutritionProfile ? {
    calories: nutritionProfile.targetCalories,
    protein: nutritionProfile.macros.protein,
    carbs: nutritionProfile.macros.carbs,
    fat: nutritionProfile.macros.fat
  } : {
    calories: 2000,
    protein: 75,
    carbs: 200,
    fat: 65
  };

  // Salvar dados no localStorage
  useEffect(() => {
    accountStorage.setItem('nutriscan_today', JSON.stringify(todayData));
  }, [todayData]);

  useEffect(() => {
    accountStorage.setItem('nutriscan_history', JSON.stringify(scanHistory));
  }, [scanHistory]);

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>5*1024*1024) {
      toast.error('Selecione uma foto JPEG, PNG ou WEBP de até 5 MB.');
      return;
    }

    photoRequest.current?.abort();
    setResult(null);setSavedPhoto(false);
    setSelectedImage(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const analyzeImage = async () => {
    if (!selectedImage || photoRequest.current || savingPhoto.current) return;
    const controller=new AbortController();photoRequest.current=controller;
    const owner=localStorage.getItem('menopausa_user_id');
    setAnalyzing(true);setResult(null);setSavedPhoto(false);
    try {
      const formData=new FormData();formData.append('image',selectedImage);
      const response=await fetch(`${API_URL}/api/nutriscan/analyze`,{method:'POST',body:formData,signal:controller.signal});
      if(!response.ok){if(response.status===429)toast.error(essential?'Limite de análise fotográfica gratuita atingido. A busca manual continua disponível.':'Limite mensal de análise atingido. Use a busca manual.');else toast.error('Análise indisponível. Tente outra foto ou use a busca manual.');return;}
      const data=photoDraft(await response.json());
      if(!photoMounted.current||controller.signal.aborted||owner!==localStorage.getItem('menopausa_user_id'))return;
      photoOwner.current=owner;photoId.current=globalThis.crypto?.randomUUID?.()||`photo-${Date.now()}-${Math.random()}`;
      setResult(data);toast.success('Estimativa pronta para revisar.');
    }catch(error){if(!controller.signal.aborted)toast.error('Não foi possível analisar. Use a busca manual ou tente novamente.');}
    finally{if(photoRequest.current===controller){photoRequest.current=null;setAnalyzing(false);}}
  };
  const confirmPhoto=async()=>{
    if(savingPhoto.current||savedPhoto||!result||!photoId.current||photoOwner.current!==localStorage.getItem('menopausa_user_id'))return;
    savingPhoto.current=true;setSaving(true);
    try{
      const entry=confirmedPhoto(result,photoId.current,await mealThumbnail(selectedImage));
      if(!photoMounted.current||photoOwner.current!==localStorage.getItem('menopausa_user_id'))return;
      // Write only on explicit confirmation. Do not persist the model's raw reply.
      const history=JSON.parse(accountStorage.getItem('nutriscan_history')||'[]');
      if(!Array.isArray(history))throw new Error('Histórico inválido');
      if(!history.some(m=>m.id===entry.id)){
        const next=[entry,...history];accountStorage.setItem('nutriscan_history',JSON.stringify(next));setScanHistory(next);
        setTodayData(prev=>{const date=new Date().toDateString();const base=prev.date===date?prev:{date,calories:0,protein:0,carbs:0,fat:0,meals:[],scans:0};return {...base,...Object.fromEntries(PHOTO_FIELDS.map(k=>[k,(Number(base[k])||0)+entry[k]])),meals:[...(Array.isArray(base.meals)?base.meals:[]),entry],scans:(Number(base.scans)||0)+1};});
      }
      setSavedPhoto(true);toast.success('Refeição registrada!');
      window.dispatchEvent(new Event('nutriscan:meal-registered'));
    }catch{toast.error('Não foi possível salvar. Revise os campos ou tente novamente.');}
    finally{savingPhoto.current=false;if(photoMounted.current)setSaving(false);}
  };
  const resetScan = () => {
    if(savingPhoto.current)return;
    photoRequest.current?.abort();photoRequest.current=null;setAnalyzing(false);
    setSelectedImage(null);setImagePreview(null);setResult(null);setSavedPhoto(false);photoId.current=null;photoOwner.current=null;
    if(fileInputRef.current)fileInputRef.current.value='';
    setSearchQuery('');setSearchResults([]);setSelectedFood(null);
  };

  // Base de dados de alimentos comuns (pode ser expandida ou conectada a uma API)
  const foodDatabase = [
    // Proteínas
    { id: 1, name: 'Peito de Frango Grelhado', calories: 165, protein: 31, carbs: 0, fat: 3.6, category: 'Proteínas', serving: '100g' },
    { id: 2, name: 'Ovo Cozido', calories: 155, protein: 13, carbs: 1.1, fat: 11, category: 'Proteínas', serving: '100g (2 ovos)' },
    { id: 3, name: 'Salmão Grelhado', calories: 206, protein: 22, carbs: 0, fat: 13, category: 'Proteínas', serving: '100g' },
    { id: 4, name: 'Filé Mignon', calories: 179, protein: 26, carbs: 0, fat: 8, category: 'Proteínas', serving: '100g' },
    { id: 5, name: 'Atum em Lata', calories: 116, protein: 26, carbs: 0, fat: 1, category: 'Proteínas', serving: '100g' },

    // Carboidratos
    { id: 6, name: 'Arroz Integral Cozido', calories: 112, protein: 2.6, carbs: 23, fat: 0.9, category: 'Carboidratos', serving: '100g' },
    { id: 7, name: 'Batata Doce Cozida', calories: 86, protein: 1.6, carbs: 20, fat: 0.1, category: 'Carboidratos', serving: '100g' },
    { id: 8, name: 'Pão Integral', calories: 247, protein: 13, carbs: 41, fat: 3.4, category: 'Carboidratos', serving: '100g' },
    { id: 9, name: 'Aveia', calories: 389, protein: 17, carbs: 66, fat: 7, category: 'Carboidratos', serving: '100g' },
    { id: 10, name: 'Macarrão Integral Cozido', calories: 124, protein: 5, carbs: 26, fat: 0.5, category: 'Carboidratos', serving: '100g' },

    // Vegetais
    { id: 11, name: 'Brócolis Cozido', calories: 35, protein: 2.4, carbs: 7, fat: 0.4, category: 'Vegetais', serving: '100g' },
    { id: 12, name: 'Espinafre Cru', calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, category: 'Vegetais', serving: '100g' },
    { id: 13, name: 'Tomate', calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, category: 'Vegetais', serving: '100g' },
    { id: 14, name: 'Cenoura Crua', calories: 41, protein: 0.9, carbs: 10, fat: 0.2, category: 'Vegetais', serving: '100g' },
    { id: 15, name: 'Alface', calories: 15, protein: 1.4, carbs: 2.9, fat: 0.2, category: 'Vegetais', serving: '100g' },

    // Frutas
    { id: 16, name: 'Banana', calories: 89, protein: 1.1, carbs: 23, fat: 0.3, category: 'Frutas', serving: '100g (1 média)' },
    { id: 17, name: 'Maçã', calories: 52, protein: 0.3, carbs: 14, fat: 0.2, category: 'Frutas', serving: '100g (1 média)' },
    { id: 18, name: 'Morango', calories: 32, protein: 0.7, carbs: 7.7, fat: 0.3, category: 'Frutas', serving: '100g' },
    { id: 19, name: 'Abacate', calories: 160, protein: 2, carbs: 8.5, fat: 15, category: 'Frutas', serving: '100g' },
    { id: 20, name: 'Laranja', calories: 47, protein: 0.9, carbs: 12, fat: 0.1, category: 'Frutas', serving: '100g (1 média)' },

    // Gorduras Saudáveis
    { id: 21, name: 'Azeite de Oliva', calories: 884, protein: 0, carbs: 0, fat: 100, category: 'Gorduras', serving: '100ml (7 colheres)' },
    { id: 22, name: 'Castanha do Pará', calories: 656, protein: 14, carbs: 12, fat: 66, category: 'Gorduras', serving: '100g' },
    { id: 23, name: 'Amendoim', calories: 567, protein: 26, carbs: 16, fat: 49, category: 'Gorduras', serving: '100g' },
    { id: 24, name: 'Amêndoas', calories: 579, protein: 21, carbs: 22, fat: 50, category: 'Gorduras', serving: '100g' },

    // Laticínios
    { id: 25, name: 'Iogurte Natural Desnatado', calories: 56, protein: 5.7, carbs: 7.7, fat: 0.2, category: 'Laticínios', serving: '100g' },
    { id: 26, name: 'Queijo Cottage', calories: 98, protein: 11, carbs: 3.4, fat: 4.3, category: 'Laticínios', serving: '100g' },
    { id: 27, name: 'Leite Desnatado', calories: 34, protein: 3.4, carbs: 5, fat: 0.1, category: 'Laticínios', serving: '100ml' },
  ];

  const searchFoods = (query) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }

    const results = foodDatabase.filter(food =>
      food.name.toLowerCase().includes(query.toLowerCase()) ||
      food.category.toLowerCase().includes(query.toLowerCase())
    );

    setSearchResults(results);
  };

  const handleFoodSelect = (food) => {
    setSelectedFood(food);
    setFoodQuantity(100);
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

    // Adicionar ao histórico
    const newMeal = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      image: null,
      manual: true,
      ...foodData
    };

    setScanHistory(prev => [newMeal, ...prev]);

    // Atualizar dados do dia
    setTodayData(prev => ({
      ...prev,
      calories: prev.calories + foodData.calories,
      protein: prev.protein + foodData.protein,
      carbs: prev.carbs + foodData.carbs,
      fat: prev.fat + foodData.fat,
      meals: [...prev.meals, newMeal],
      scans: prev.scans + 1
    }));

    toast.success('Alimento adicionado!');
    resetScan();
  };

  const handleProfileSave = (profile) => {
    setNutritionProfile(profile);
    accountStorage.setItem('nutrition_profile', JSON.stringify(profile));
    setShowProfileModal(false);
    toast.success('Perfil atualizado!');
  };

  const todayMeals = scanHistory.filter(meal => {
    const mealDate = new Date(meal.timestamp).toDateString();
    return mealDate === new Date().toDateString();
  });

  return (
    <div className="rp-nutriscan-layout" style={{
      minHeight: '100vh',
      background: 'var(--rp-bg)',
      paddingBottom: '6rem'
    }}>
      <div style={{
        maxWidth: '1100px',
        margin: '0 auto',
        padding: '1.5rem'
      }}>
        {essential&&<p role="status" className="rp-freemium">Busca manual gratuita. O Essencial inclui até uma tentativa de análise por foto por conta, sem renovação mensal, quando o serviço estiver disponível. Revise sempre as estimativas.</p>}
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.5rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, var(--rp-plum) 0%, #6F3AA0 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <ScanLine size={22} color="white" />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--rp-muted)', textTransform: 'capitalize' }}>
                {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric' })} de {new Date().toLocaleDateString('pt-BR', { month: 'long' })}
              </p>
              <h1 style={{
                margin: 0,
                fontSize: '1.75rem',
                fontWeight: 700,
                color: 'var(--rp-plum)',
                fontFamily: "'Fraunces', serif"
              }}>
                NutriScan
              </h1>
            </div>
          </div>

          {/* Botão Perfil */}
          <button
            onClick={() => setShowProfileModal(true)}
            style={{
              padding: '0.65rem 1.25rem',
              borderRadius: '12px',
              border: '1px solid var(--rp-line)',
              background: 'var(--rp-surface)',
              color: 'var(--rp-plum)',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s ease',
              boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.05)';
            }}
          >
            <User size={18} />
            Perfil
          </button>
        </div>

        <div style={{ marginBottom: '1.5rem' }} data-testid="nutriscan-scanner-first">
            <PackageScanner/>
            {/* Botões de Alternância entre Scanner e Busca */}
            <div style={{
              display: 'flex',
              gap: '0.75rem',
              marginBottom: '1.5rem',
              background: 'var(--rp-surface)',
              padding: '0.5rem',
              borderRadius: '12px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
            }}>
              <button
                disabled={saving} onClick={() => { setScanMode('photo'); resetScan(); }}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: scanMode === 'photo' ? 'linear-gradient(135deg, var(--rp-plum) 0%, #6F3AA0 100%)' : 'transparent',
                  color: scanMode === 'photo' ? 'white' : 'var(--rp-muted)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.2s ease'
                }}
              >
                <Camera size={18} />
                Scanner por Foto
              </button>
              <button
                disabled={saving} onClick={() => { setScanMode('search'); resetScan(); }}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: scanMode === 'search' ? 'linear-gradient(135deg, var(--rp-plum) 0%, #6F3AA0 100%)' : 'transparent',
                  color: scanMode === 'search' ? 'white' : 'var(--rp-muted)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.2s ease'
                }}
              >
                <BarChart3 size={18} />
                Busca Manual
              </button>
            </div>

            {/* Card de Scanner ou Busca */}
            {scanMode === 'photo' ? (
              // SCANNER POR FOTO
              <div style={{
                background: 'linear-gradient(135deg, #46356B 0%, var(--rp-plum) 100%)',
                borderRadius: '16px',
                padding: '3rem 2rem',
                marginBottom: '1.5rem',
                textAlign: 'center',
                boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
                cursor: !imagePreview ? 'pointer' : 'default',
                transition: 'all 0.2s ease',
                position: 'relative',
                overflow: 'hidden'
              }}
              onClick={() => !imagePreview && fileInputRef.current?.click()}
              onMouseEnter={(e) => !imagePreview && (e.currentTarget.style.transform = 'translateY(-4px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageSelect}
                  style={{ display: 'none' }}
                />

                {!imagePreview ? (
                  <>
                    <div style={{
                      width: '80px',
                      height: '80px',
                      borderRadius: '50%',
                      background: 'rgba(255,255,255,0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 1.5rem',
                      backdropFilter: 'blur(10px)'
                    }}>
                      <Camera size={36} color="white" />
                    </div>
                    <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.25rem', color: 'white', fontWeight: 600 }}>
                      Toque para escanear
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)' }}>
                      Tire uma foto da sua refeição
                    </p>
                  </>
                ) : (
                  <>
                    <img
                      src={imagePreview}
                      alt="Foto da refeição selecionada"
                      style={{
                        width: '100%',
                        maxHeight: '200px',
                        objectFit: 'cover',
                        borderRadius: '12px',
                        marginBottom: '1rem'
                      }}
                    />
                    {!result ? (
                      <>
                      <p style={{fontSize:13,color:'white',marginBottom:12}}>Ao analisar, a foto será enviada ao serviço de IA. Evite incluir pessoas, documentos ou informações pessoais. Se preferir, use a busca manual.</p>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          analyzeImage();
                        }}
                        disabled={analyzing}
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          borderRadius: '10px',
                          border: 'none',
                          background: analyzing ? 'var(--rp-muted)' : '#6F3AA0',
                          color: 'white',
                          fontWeight: 600,
                          cursor: analyzing ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.5rem'
                        }}
                      >
                        {analyzing ? (
                          <>
                            <Loader2 size={18} className="animate-spin" />
                            Analisando...
                          </>
                        ) : (
                          <>
                            <ScanLine size={18} />
                            Analisar Imagem
                          </>
                        )}
                      </button>
                      </>
                    ) : (
                      <div style={{ textAlign: 'left' }}>
                        {savedPhoto ? <div role="status" style={{color:'white',marginBottom:'1rem'}}>Refeição registrada. <button type="button" onClick={()=>window.dispatchEvent(new Event('reprograme:open-cora'))} style={{display:'block',marginTop:8,padding:10,borderRadius:8,background:'white',color:'#48324F'}}>Conversar com Cora</button></div> : <div style={{background:'var(--rp-surface)',color:'var(--rp-ink)',padding:'1rem',borderRadius:12,marginBottom:12}}>
                          <h4 style={{margin:'0 0 8px'}}>Revise sua refeição</h4>
                          <p style={{fontSize:14}}>Estimativa por foto, não uma medição. Óleos, ingredientes e porções podem não ser identificados. Ajuste se souber os valores ou use a busca manual.</p>
                          <label style={{display:'block',marginBottom:8}}>Nome da refeição<input value={result.foodName} maxLength={120} disabled={saving} onChange={e=>setResult(r=>({...r,foodName:e.target.value}))} style={{display:'block',width:'100%',minHeight:44,border:'1px solid var(--rp-line)',borderRadius:8,padding:8,background:'var(--rp-bg)',color:'var(--rp-ink)'}}/></label>
                          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,120px),1fr))',gap:8}}>{[['calories','Energia (kcal)'],['protein','Proteínas (g)'],['carbs','Carboidratos (g)'],['fat','Gorduras (g)']].map(([key,label])=><label key={key} style={{minWidth:0,fontSize:14}}>{label}<input type="number" min="0" step="any" inputMode="decimal" disabled={saving} value={result[key]} onChange={e=>setResult(r=>({...r,[key]:e.target.value}))} style={{display:'block',width:'100%',minHeight:44,border:'1px solid var(--rp-line)',borderRadius:8,padding:8,background:'var(--rp-bg)',color:'var(--rp-ink)'}}/></label>)}</div>
                          <button type="button" disabled={saving} onClick={confirmPhoto} style={{width:'100%',minHeight:44,marginTop:12,borderRadius:8,background:'var(--rp-plum)',color:'var(--rp-on-plum, white)',fontWeight:600}}>{saving?'Salvando…':'Confirmar refeição'}</button>
                        </div>}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            resetScan();
                          }}
                          disabled={saving}
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            borderRadius: '10px',
                            border: 'none',
                            background: 'rgba(255,255,255,0.2)',
                            color: 'white',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          {savedPhoto?'Nova análise':'Descartar estimativa'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              // BUSCA MANUAL
              <div style={{
                background: 'var(--rp-surface)',
                borderRadius: '16px',
                padding: '1.5rem',
                marginBottom: '1.5rem',
                boxShadow: '0 4px 16px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{ margin: '0 0 1rem', fontSize: '1.1rem', color: 'var(--rp-plum)', fontWeight: 600 }}>
                  Buscar Alimento
                </h3>

                {/* Campo de Busca */}
                <input
                  type="text"
                  placeholder="Digite o nome do alimento..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    searchFoods(e.target.value);
                  }}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '10px',
                    border: '1px solid var(--rp-line)',
                    fontSize: '0.95rem',
                    marginBottom: '1rem'
                  }}
                />

                {/* Resultados da Busca */}
                {searchResults.length > 0 && !selectedFood && (
                  <div style={{
                    maxHeight: '300px',
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                  }}>
                    {searchResults.map(food => (
                      <div
                        key={food.id}
                        onClick={() => handleFoodSelect(food)}
                        style={{
                          padding: '0.75rem',
                          borderRadius: '8px',
                          background: 'var(--rp-bg)',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--rp-line)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'var(--rp-bg)'}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                          <span style={{ fontWeight: 600, color: 'var(--rp-plum)', fontSize: '0.9rem' }}>{food.name}</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--rp-muted)' }}>{food.category}</span>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--rp-muted)' }}>
                          {food.calories} kcal • P: {food.protein}g • C: {food.carbs}g • G: {food.fat}g • {food.serving}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Alimento Selecionado */}
                {selectedFood && (
                  <div style={{
                    background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)',
                    padding: '1.25rem',
                    borderRadius: '12px',
                    border: '1px solid #BCA7D820'
                  }}>
                    <h4 style={{ margin: '0 0 0.75rem', color: 'var(--rp-plum)', fontWeight: 600 }}>{selectedFood.name}</h4>

                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--rp-plum)', marginBottom: '0.5rem', fontWeight: 600 }}>
                        Quantidade (g):
                      </label>
                      <input
                        type="number"
                        value={foodQuantity}
                        onChange={(e) => setFoodQuantity(Math.max(1, parseInt(e.target.value) || 0))}
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          borderRadius: '8px',
                          border: '1px solid #BCA7D8',
                          fontSize: '0.95rem'
                        }}
                      />
                    </div>

                    <div style={{
                      background: 'var(--rp-surface)',
                      padding: '1rem',
                      borderRadius: '8px',
                      marginBottom: '1rem'
                    }}>
                      <p style={{ margin: '0 0 0.5rem', fontSize: '0.85rem', color: 'var(--rp-muted)', fontWeight: 600 }}>
                        Valores Nutricionais ({foodQuantity}g):
                      </p>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.8rem' }}>
                        <div><span style={{ color: '#6F3AA0' }}>Calorias:</span> <strong>{Math.round(selectedFood.calories * (foodQuantity / 100))} kcal</strong></div>
                        <div><span style={{ color: 'var(--rp-plum)' }}>Proteína:</span> <strong>{Math.round(selectedFood.protein * (foodQuantity / 100))}g</strong></div>
                        <div><span style={{ color: 'var(--rp-plum)' }}>Carboidratos:</span> <strong>{Math.round(selectedFood.carbs * (foodQuantity / 100))}g</strong></div>
                        <div><span style={{ color: 'var(--rp-sage)' }}>Gordura:</span> <strong>{Math.round(selectedFood.fat * (foodQuantity / 100))}g</strong></div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={resetScan}
                        style={{
                          flex: 1,
                          padding: '0.75rem',
                          borderRadius: '8px',
                          border: '1px solid #BCA7D8',
                          background: 'var(--rp-surface)',
                          color: 'var(--rp-plum)',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={addManualFood}
                        style={{
                          flex: 1,
                          padding: '0.75rem',
                          borderRadius: '8px',
                          border: 'none',
                          background: 'var(--rp-plum)',
                          color: 'white',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.5rem'
                        }}
                      >
                        <Check size={18} />
                        Adicionar
                      </button>
                    </div>
                  </div>
                )}

                {searchQuery && searchResults.length === 0 && !selectedFood && (
                  <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--rp-muted)' }}>
                    <AlertCircle size={32} style={{ margin: '0 auto 0.5rem' }} />
                    <p style={{ margin: 0, fontSize: '0.9rem' }}>Nenhum alimento encontrado</p>
                  </div>
                )}

                {!searchQuery && !selectedFood && (
                  <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--rp-muted)' }}>
                    <BarChart3 size={32} style={{ margin: '0 auto 0.5rem' }} />
                    <p style={{ margin: 0, fontSize: '0.9rem' }}>Digite para buscar alimentos</p>
                  </div>
                )}
              </div>
            )}

            {/* Card Dica Rápida */}
            <div style={{
              background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)',
              borderRadius: '16px',
              padding: '1.5rem',
              border: '1px solid #BCA7D820',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  background: 'var(--rp-surface)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Lightbulb size={20} color="#6F3AA0" />
                </div>
                <div>
                  <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.95rem', color: 'var(--rp-plum)', fontWeight: 600 }}>
                    💡 Dica rápida
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--rp-plum)', lineHeight: 1.5 }}>
                    Para obter melhores resultados, tire fotos nítidas e bem iluminadas.
                  </p>
                </div>
              </div>
            </div>

            {/* Metas do Dia */}
            <div style={{
              background: 'var(--rp-surface)',
              borderRadius: '16px',
              padding: '1.5rem',
              marginTop: '1.5rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ margin: '0 0 0.25rem', fontSize: '0.8rem', color: 'var(--rp-muted)' }}>Meta diária</p>
                  <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: 'var(--rp-plum)' }}>
                    {goals.calories} <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>kcal</span>
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ margin: '0 0 0.25rem', fontSize: '0.8rem', color: 'var(--rp-muted)' }}>Restante</p>
                  <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: 'var(--rp-sage)' }}>
                    {Math.max(0, goals.calories - todayData.calories)}
                  </p>
                </div>
              </div>
            </div>
          {afterScanner}
        </div>
        <BehaviorLinks place="nutrition"/>
        <NutritionHistory history={scanHistory} goals={goals} />
        {/* Cards de Resumo */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem'
        }}>
          {/* Calorias de hoje */}
          <div style={{
            background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)',
            borderRadius: '16px',
            padding: '1.5rem',
            border: '1px solid #6F3AA020',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Flame size={20} color="var(--rp-plum)" />
              <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--rp-plum)', fontWeight: 600 }}>Calorias de hoje</h3>
            </div>
            <div>
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--rp-plum)', marginBottom: '0.5rem' }}>
                Meta: {goals.calories} kcal
                {todayData.nutritionIncomplete && <p>Totais parciais. Há registros com informação nutricional não disponível.</p>}
              </p>
              <p style={{ margin: 0, fontSize: '2.5rem', fontWeight: 700, color: 'var(--rp-plum)', lineHeight: 1 }}>
                {Math.round(todayData.calories)}
                <span style={{ fontSize: '1rem', fontWeight: 500, marginLeft: '0.25rem' }}>kcal</span>
              </p>
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.8rem', color: 'var(--rp-plum)' }}>
                Restam {Math.max(0, goals.calories - todayData.calories)} kcal
              </p>
            </div>
          </div>

          {/* Refeições de hoje */}
          <div style={{
            background: 'linear-gradient(135deg, #E7F5F1 0%, #C7E3DA 100%)',
            borderRadius: '16px',
            padding: '1.5rem',
            border: '1px solid var(--rp-sage)20',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Utensils size={20} color="#3D806E" />
              <h3 style={{ margin: 0, fontSize: '0.9rem', color: '#2F5E54', fontWeight: 600 }}>Refeições de hoje</h3>
            </div>
            <div>
              <p style={{ margin: 0, fontSize: '3rem', fontWeight: 700, color: '#2F5E54', lineHeight: 1 }}>
                {todayMeals.length}
              </p>
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.8rem', color: '#3D806E' }}>
                Refeições registradas
              </p>
            </div>
          </div>

          {/* Total de varreduras */}
          <div style={{
            background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)',
            borderRadius: '16px',
            padding: '1.5rem',
            border: '1px solid var(--rp-plum)20',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <TrendingUp size={20} color="#6F3AA0" />
              <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--rp-plum)', fontWeight: 600 }}>Total de varreduras</h3>
            </div>
            <div>
              <p style={{ margin: 0, fontSize: '3rem', fontWeight: 700, color: 'var(--rp-plum)', lineHeight: 1 }}>
                {todayData.scans}
              </p>
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.8rem', color: 'var(--rp-plum)' }}>
                Análises realizadas
              </p>
            </div>
          </div>
        </div>

        {/* Macroeconomia de hoje */}
        <div style={{
          background: 'var(--rp-surface)',
          borderRadius: '16px',
          padding: '1.5rem',
          marginBottom: '1.5rem',
          boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
        }}>
          <h3 style={{
            margin: '0 0 1.5rem',
            fontSize: '1.1rem',
            color: 'var(--rp-plum)',
            fontWeight: 600,
            fontFamily: "'Fraunces', serif"
          }}>
            Macroeconomia de hoje
          </h3>

          <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', flexWrap: 'wrap', gap: '2rem' }}>
            {/* Proteína */}
            <div style={{ textAlign: 'center' }}>
              <div style={{ position: 'relative', display: 'inline-block', marginBottom: '0.75rem' }}>
                <CircularProgress value={todayData.protein} max={goals.protein} color="var(--rp-plum)" />
                <div style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  textAlign: 'center'
                }}>
                  <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: 'var(--rp-plum)' }}>
                    {Math.round(todayData.protein)}
                  </p>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--rp-plum)', fontWeight: 600 }}>Proteína</p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: 'var(--rp-muted)' }}>
                {Math.round(todayData.protein)}g / {goals.protein}g
              </p>
            </div>

            {/* Carboidratos */}
            <div style={{ textAlign: 'center' }}>
              <div style={{ position: 'relative', display: 'inline-block', marginBottom: '0.75rem' }}>
                <CircularProgress value={todayData.carbs} max={goals.carbs} color="var(--rp-plum)" />
                <div style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  textAlign: 'center'
                }}>
                  <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: 'var(--rp-plum)' }}>
                    {Math.round(todayData.carbs)}
                  </p>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--rp-plum)', fontWeight: 600 }}>Carboidratos</p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: 'var(--rp-muted)' }}>
                {Math.round(todayData.carbs)}g / {goals.carbs}g
              </p>
            </div>

            {/* Gordura */}
            <div style={{ textAlign: 'center' }}>
              <div style={{ position: 'relative', display: 'inline-block', marginBottom: '0.75rem' }}>
                <CircularProgress value={todayData.fat} max={goals.fat} color="var(--rp-sage)" />
                <div style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  textAlign: 'center'
                }}>
                  <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: 'var(--rp-sage)' }}>
                    {Math.round(todayData.fat)}
                  </p>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--rp-plum)', fontWeight: 600 }}>Gordura</p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: 'var(--rp-muted)' }}>
                {Math.round(todayData.fat)}g / {goals.fat}g
              </p>
            </div>
          </div>
        </div>

        {/* Grid com 2 colunas */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
          {/* Coluna Esquerda - Detalhes dos Macros + Refeições Recentes */}
          <div>
            {/* Detalhes dos Macros */}
            <div style={{
              background: 'var(--rp-surface)',
              borderRadius: '16px',
              padding: '1.5rem',
              marginBottom: '1.5rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.75rem', borderBottom: '1px solid var(--rp-line)' }}>
                  <span style={{ fontSize: '0.9rem', color: 'var(--rp-muted)' }}>Proteína</span>
                  <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--rp-plum)' }}>{Math.round(todayData.protein)} g</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.75rem', borderBottom: '1px solid var(--rp-line)' }}>
                  <span style={{ fontSize: '0.9rem', color: 'var(--rp-muted)' }}>Carboidratos</span>
                  <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--rp-plum)' }}>{Math.round(todayData.carbs)} g</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.9rem', color: 'var(--rp-muted)' }}>Gordura</span>
                  <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--rp-sage)' }}>{Math.round(todayData.fat)} g</span>
                </div>
              </div>
            </div>

            {/* Refeições Recentes */}
            <div style={{
              background: 'var(--rp-surface)',
              borderRadius: '16px',
              padding: '1.5rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--rp-plum)', fontWeight: 600, fontFamily: "'Fraunces', serif" }}>
                  Refeições recentes
                </h3>
                <button style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--rp-plum)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem'
                }}>
                  Ver tudo <ChevronRight size={16} />
                </button>
              </div>

              {todayMeals.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                  <div style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    background: 'var(--rp-bg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 1rem'
                  }}>
                    <Utensils size={28} color="var(--rp-muted)" />
                  </div>
                  <p style={{ margin: 0, color: 'var(--rp-muted)', fontSize: '0.9rem' }}>
                    Nenhuma refeição escaneada ainda
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {todayMeals.slice(0, 3).map((meal, idx) => (
                    <div key={meal.id} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.75rem',
                      borderRadius: '12px',
                      background: 'var(--rp-bg)',
                      transition: 'all 0.2s ease',
                      cursor: 'pointer'
                    }}>
                      {meal.image && <img
                        src={meal.image}
                        alt="Refeição"
                        style={{
                          width: '50px',
                          height: '50px',
                          borderRadius: '8px',
                          objectFit: 'cover'
                        }}
                      />}
                      <div style={{ flex: 1 }}>
                        <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: 600, color: 'var(--rp-plum)' }}>
                          {meal.foodName || 'Refeição'}
                        </p>
                        <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: 'var(--rp-muted)' }}>
                          {meal.calories == null ? 'Informação nutricional não disponível' : Math.round(meal.calories) + ' kcal'}
                        </p>
                      </div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--rp-muted)' }}>
                        {new Date(meal.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Modal de Perfil */}
      {showProfileModal && (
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
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: 'var(--rp-surface)',
            borderRadius: '16px',
            maxWidth: '500px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            <NutritionProfile
              onSave={handleProfileSave}
              onClose={() => setShowProfileModal(false)}
              profile={nutritionProfile}
              onImportMeasurements={async()=>{
                const owner=localStorage.getItem('menopausa_user_id'),token=getValidToken();
                if(!owner||!token)throw Error('Sessão indisponível.');
                const res=await fetch(API_URL+'/api/configuracao/referencia-medidas/'+encodeURIComponent(owner),{cache:'no-store',headers:{Authorization:'Bearer '+token}});
                if(!res.ok||owner!==localStorage.getItem('menopausa_user_id')||token!==getValidToken())throw Error('Não foi possível consultar suas medidas.');
                return res.json();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
