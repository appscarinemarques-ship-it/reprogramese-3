import React, { useEffect } from 'react';
import { X, Sparkles, Trophy } from 'lucide-react';
import { Button } from './ui/button';

const AchievementModal = ({ achievement, isOpen, onClose }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen || !achievement) return null;

  const getRarityConfig = (rarity) => {
    const configs = {
      common: {
        color: 'from-gray-400 to-gray-500',
        textColor: 'text-gray-600',
        bgColor: 'bg-gray-50',
        label: 'Comum',
      },
      rare: {
        color: 'from-blue-500 to-blue-600',
        textColor: 'text-blue-600',
        bgColor: 'bg-blue-50',
        label: 'Raro',
      },
      epic: {
        color: 'from-purple-500 to-purple-600',
        textColor: 'text-purple-600',
        bgColor: 'bg-purple-50',
        label: 'Épico',
      },
      legendary: {
        color: 'from-amber-500 to-amber-600',
        textColor: 'text-amber-600',
        bgColor: 'bg-amber-50',
        label: 'Lendário',
      },
    };
    return configs[rarity] || configs.rare;
  };

  const config = getRarityConfig(achievement.rarity);

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
        onClick={onClose}
        style={{ animation: 'fadeIn 0.3s ease-out' }}
        data-testid="achievement-modal-overlay"
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div
          className="bg-white rounded-2xl shadow-2xl max-w-md w-full pointer-events-auto relative overflow-hidden"
          onClick={(e) => e.stopPropagation()}
          style={{ animation: 'scaleIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
          data-testid="achievement-modal"
        >
          {/* Confetti Background Effect */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="confetti-container">
              {[...Array(30)].map((_, i) => (
                <div
                  key={i}
                  className="confetti"
                  style={{
                    left: `${Math.random() * 100}%`,
                    animationDelay: `${Math.random() * 2}s`,
                    animationDuration: `${2 + Math.random() * 2}s`,
                    backgroundColor: ['#5A4D8B', '#A8D651', '#FFD700', '#FF69B4'][
                      Math.floor(Math.random() * 4)
                    ],
                  }}
                />
              ))}
            </div>
          </div>

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition-colors z-10"
            data-testid="achievement-modal-close"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>

          {/* Content */}
          <div className="relative p-8 text-center">
            {/* Icon with Glow */}
            <div className="mb-6" style={{ animation: 'bounce-slow 2s ease-in-out infinite' }}>
              <div
                className={`w-24 h-24 mx-auto rounded-full bg-gradient-to-br ${config.color} flex items-center justify-center shadow-2xl relative`}
              >
                <div 
                  className="absolute inset-0 rounded-full bg-white/20"
                  style={{ animation: 'ping-slow 2s cubic-bezier(0, 0, 0.2, 1) infinite' }}
                />
                <Trophy className="w-12 h-12 text-white relative z-10" />
              </div>
            </div>

            {/* Badge */}
            <div className="mb-4">
              <span className={`inline-flex items-center gap-1 px-4 py-1.5 rounded-full ${config.bgColor} ${config.textColor} text-sm font-semibold uppercase tracking-wide`}>
                <Sparkles className="w-4 h-4" />
                {config.label}
              </span>
            </div>

            {/* Title */}
            <h2 className="text-3xl font-serif font-bold text-[#5A4D8B] mb-3">
              Conquista Desbloqueada!
            </h2>

            {/* Achievement Info */}
            <div className={`${config.bgColor} rounded-xl p-6 mb-6`}>
              <h3 className="text-xl font-semibold text-[#5A4D8B] mb-2">
                {achievement.title}
              </h3>
              <p className="text-gray-600 text-sm">{achievement.description}</p>
            </div>

            {/* Points Reward */}
            <div className="bg-gradient-to-r from-[#5A4D8B] to-[#4A3D7B] rounded-xl p-4 mb-6">
              <p className="text-white/80 text-sm mb-1">Você ganhou</p>
              <p className="text-4xl font-bold text-[#A8D651]">+{achievement.points || 50} pts</p>
            </div>

            {/* CTA */}
            <Button
              onClick={onClose}
              className="w-full bg-[#5A4D8B] hover:bg-[#4A3D7B] text-white py-6 text-lg"
              data-testid="achievement-modal-continue"
            >
              Continuar Evoluindo
            </Button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes scaleIn {
          from { transform: scale(0.8); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }

        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }

        @keyframes ping-slow {
          0% { transform: scale(1); opacity: 0.8; }
          100% { transform: scale(1.5); opacity: 0; }
        }

        @keyframes confetti-fall {
          0% { transform: translateY(-100%) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(360deg); opacity: 0; }
        }

        .confetti-container {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          pointer-events: none;
        }

        .confetti {
          position: absolute;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          animation: confetti-fall linear infinite;
          opacity: 0.8;
        }
      `}</style>
    </>
  );
};

export default AchievementModal;
