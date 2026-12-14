import { useCallback } from 'react';
import { toast } from 'sonner';

/**
 * Hook para gerenciar notificações de conquistas
 * Integra com sistema de toast e modal celebrativo
 */
export const useAchievementNotifications = (onUnlock) => {
  
  /**
   * Mostra notificação toast para conquista comum
   */
  const showToastNotification = useCallback((achievement) => {
    toast.success(
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-[#A8D651] rounded-full flex items-center justify-center flex-shrink-0">
          <span className="text-xl text-white font-bold">+</span>
        </div>
        <div>
          <p className="font-semibold text-[#5A4D8B]">{achievement.title}</p>
          <p className="text-xs text-gray-600">{achievement.description}</p>
        </div>
      </div>,
      {
        duration: 4000,
        style: {
          background: '#FFF5F7',
          border: '2px solid #A8D651',
        },
      }
    );
  }, []);

  /**
   * Mostra modal celebrativo para conquistas raras/épicas/lendárias
   */
  const showCelebrationModal = useCallback((achievement) => {
    if (onUnlock) {
      onUnlock(achievement);
    }
  }, [onUnlock]);

  /**
   * Decide qual tipo de notificação mostrar baseado na raridade
   */
  const notifyAchievement = useCallback((achievement) => {
    const isSpecial = ['rare', 'epic', 'legendary'].includes(achievement.rarity);
    
    if (isSpecial) {
      showCelebrationModal(achievement);
    } else {
      showToastNotification(achievement);
    }

    // Som de celebração (opcional)
    try {
      const audio = new Audio('/celebration-sound.mp3');
      audio.volume = 0.3;
      audio.play().catch(() => {
        // Silenciosamente falhar se não houver permissão de áudio
      });
    } catch (e) {
      // Ignorar se áudio não disponível
    }
  }, [showToastNotification, showCelebrationModal]);

  /**
   * Notifica sobre novo nível alcançado
   */
  const notifyLevelUp = useCallback((level) => {
    toast.success(
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-br from-[#5A4D8B] to-[#4A3D7B] rounded-full flex items-center justify-center flex-shrink-0">
          <span className="text-xl text-yellow-400">★</span>
        </div>
        <div>
          <p className="font-semibold text-[#5A4D8B]">Novo Nível Alcançado!</p>
          <p className="text-xs text-gray-600">Você chegou ao nível {level}</p>
        </div>
      </div>,
      {
        duration: 5000,
        style: {
          background: 'linear-gradient(135deg, #FFF5F7 0%, #FFE8EE 100%)',
          border: '2px solid #5A4D8B',
        },
      }
    );
  }, []);

  /**
   * Notifica sobre pontos ganhos
   */
  const notifyPoints = useCallback((points, action) => {
    toast(
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-[#A8D651] rounded-full flex items-center justify-center flex-shrink-0">
          <span className="text-sm font-bold text-[#5A4D8B]">+{points}</span>
        </div>
        <div>
          <p className="text-sm text-gray-700">{action}</p>
        </div>
      </div>,
      {
        duration: 3000,
        style: {
          background: 'white',
          border: '1px solid #E5E7EB',
        },
      }
    );
  }, []);

  /**
   * Notifica sobre sequência (streak)
   */
  const notifyStreak = useCallback((days) => {
    const milestones = [7, 14, 30, 60, 90, 100];
    
    if (milestones.includes(days)) {
      toast.success(
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-xl">🔥</span>
          </div>
          <div>
            <p className="font-semibold text-[#5A4D8B]">{days} Dias de Sequência!</p>
            <p className="text-xs text-gray-600">Você está incrível! Continue assim.</p>
          </div>
        </div>,
        {
          duration: 5000,
          style: {
            background: 'linear-gradient(135deg, #FFF5F7 0%, #FFFBEB 100%)',
            border: '2px solid #F59E0B',
          },
        }
      );
    }
  }, []);

  return {
    notifyAchievement,
    notifyLevelUp,
    notifyPoints,
    notifyStreak,
  };
};

export default useAchievementNotifications;
