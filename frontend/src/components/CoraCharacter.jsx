import React from 'react';
import {CORA_EXPRESSIONS} from '@/utils/coraExperience';
import './CoraCharacter.css';
const ROOT='/branding/cora/motion/';
// All raster layers derive from the approved character. No generated assets per interaction.
export default function CoraCharacter({expression='calma',className=''}){
 const typing=expression==='digita';const pose=typing?'calma':CORA_EXPRESSIONS.includes(expression)?expression:'calma';
 return <span className={`cora-figure cora-figure-${typing?'digita':pose} ${className}`} aria-hidden="true" data-cora-pose={typing?'digita':pose}>
   <span className="cora-figure-ground"/>
   <img className="cora-figure-body" src={`${ROOT}${pose}.webp`} alt="" draggable="false"/>
   {typing&&<span className="cora-typing-props"><svg className="cora-keyboard" viewBox="0 0 120 44" xmlns="http://www.w3.org/2000/svg"><path d="M17 5Q19 2 24 2H96Q101 2 103 5L119 31Q121 40 113 42H7Q0 40 2 31Z" fill="#8b7286"/><path d="M17 4Q20 2 24 2H96Q101 2 103 4L115 30Q116 34 111 34H9Q4 34 5 30Z" fill="#e8d9e6" stroke="#aa90a4" strokeWidth="1"/>{[0,1,2].map(row=>Array.from({length:9},(_,col)=><rect key={`${row}-${col}`} x={21+col*9.1-row*1.6} y={7+row*7} width={6.7+row*.32} height={4.8} rx="1" fill="#a88fa4"/>))}<rect x="36" y="27" width="48" height="3.5" rx="1.5" fill="#aa90a4"/></svg><img className="cora-typing-hand cora-typing-left" src={`${ROOT}mao-esquerda.webp`} alt="" draggable="false"/><img className="cora-typing-hand cora-typing-right" src={`${ROOT}mao-direita.webp`} alt="" draggable="false"/></span>}
 </span>;
}
