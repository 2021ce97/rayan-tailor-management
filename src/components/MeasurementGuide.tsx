import React from 'react';

const guides: Record<string, string> = {
  length: 'M32 28V151', shoulder: 'M65 25H115', sleeve: 'M121 35L146 88',
  collar: 'M79 30Q90 49 101 30', chest: 'M65 65H115', side: 'M65 65L60 150',
  waist: 'M64 93H116', hem: 'M60 150H120', trouser: 'M126 153V201',
  cuff: 'M67 201H85', hip: 'M62 121H118', armhole: 'M120 35Q108 50 120 65',
};

export function MeasurementGuide({ vest, name, field, caption }: {
  vest: boolean; name: string; field: string; caption: string;
}) {
  const key = field.toLowerCase().replace(/waistcoat/g, '').trim();
  const match = Object.keys(guides).find(part => part !== 'length' && key.includes(part)) || (key.includes('length') ? 'length' : undefined);
  return <figure className="lg:sticky lg:top-4 rounded-xl border border-teal-200 bg-teal-50 p-3 text-center">
    <svg viewBox={vest ? '0 0 180 165' : '0 0 180 215'} role="img" aria-label={name} className="mx-auto h-52">
      {!vest && <path d="M65 135H115L112 201H95L90 161L85 201H67Z" fill="#ccdcd9" stroke="#57746e"/>}
      <path d={vest ? 'M80 28L65 34Q69 56 60 65L60 141L82 154L90 145L98 154L120 141L120 65Q111 55 115 34L101 28L90 58Z' : 'M80 28L62 34L34 88L48 95L65 65L60 150Q90 159 120 150L115 65L132 95L146 88L118 34L100 28Q90 43 80 28Z'} fill={vest ? '#819692' : '#fff'} stroke="#57746e" strokeWidth="2"/>
      <path d={vest ? 'M90 58V144' : 'M90 38V62'} stroke="#57746e"/>
      {match && <path d={guides[match]} fill="none" stroke="#bf4e17" strokeWidth="4" strokeLinecap="round" strokeDasharray="5 3"/>}
    </svg>
    <figcaption className="text-sm font-semibold text-teal-900">{caption || name}</figcaption>
  </figure>;
}
