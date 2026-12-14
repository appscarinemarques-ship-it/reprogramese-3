
import React, { useState } from 'react';
export default function RecipeImage({ src, alt, style }) {
  const [failedSource, setFailedSource] = useState(null);
  if (!src || /\.svg(?:$|\?)/i.test(src) || failedSource === src) return <div role="status" style={{ padding: 24, background: '#F5F2FA', color: '#5C5470' }}>Fotografia desta receita pendente</div>;
  return <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailedSource(src)} style={style} />;
}
