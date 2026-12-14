import React, { useState, useRef, useEffect } from 'react';

/**
 * Componente de Acordeão Animado
 * Expande/colapsa conteúdo com animação suave
 */
const AnimatedAccordion = ({ 
  isOpen, 
  children, 
  onOpenComplete,
  duration = 300 
}) => {
  const contentRef = useRef(null);
  const [height, setHeight] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (!contentRef.current) return;

    if (isOpen) {
      // Ao abrir: medir altura real do conteúdo
      const contentHeight = contentRef.current.scrollHeight;
      setHeight(contentHeight);
      setIsAnimating(true);

      // Após animação, scroll para conteúdo visível
      const timer = setTimeout(() => {
        setIsAnimating(false);
        if (onOpenComplete) {
          onOpenComplete();
        }
      }, duration);

      return () => clearTimeout(timer);
    } else {
      // Ao fechar: primeiro definir altura atual, depois animar para 0
      setHeight(0);
      setIsAnimating(true);

      const timer = setTimeout(() => {
        setIsAnimating(false);
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [isOpen, duration, onOpenComplete]);

  return (
    <div
      style={{
        overflow: 'hidden',
        transition: `height ${duration}ms ease-in-out, opacity ${duration}ms ease-in-out`,
        height: isOpen ? (isAnimating ? height : 'auto') : 0,
        opacity: isOpen ? 1 : 0,
      }}
    >
      <div ref={contentRef}>
        {children}
      </div>
    </div>
  );
};

export default AnimatedAccordion;
