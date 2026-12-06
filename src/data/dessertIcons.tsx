import type { ReactNode } from 'react';

const ICON_MAP: Record<string, () => ReactNode> = {
  // Easy (6) - 草莓奶酪系
  'strawberry-panna-cotta': () => (
    <>
      <ellipse cx="40" cy="65" rx="26" ry="7" fill="#F2E2D0" />
      <path d="M22 40 C22 57 28 63 40 63 C52 63 58 57 58 40 Z" fill="#FFFDF9" stroke="#E6C9A8" strokeWidth="2" />
      <path d="M22 40 C26 33 54 33 58 40 C55 46 49 43 45 46 C40 49 36 43 30 46 C26 48 23 44 22 40 Z" fill="#FF8FAB" />
      <path d="M35 23 C35 17 45 17 45 23 C45 30 41 34 40 34 C39 34 35 30 35 23 Z" fill="#E63963" />
      <ellipse cx="40" cy="18" rx="6" ry="2.6" fill="#7BC47F" />
      <circle cx="38" cy="24" r="1" fill="#FFF8F0" />
      <circle cx="42" cy="26" r="1" fill="#FFF8F0" />
    </>
  ),
  'whipped-cream-crepe': () => (
    <>
      <path d="M20 26 L40 68 L60 26 Z" fill="#F5D39E" stroke="#D9A86C" strokeWidth="2" strokeLinejoin="round" />
      <path d="M22 26 Q40 16 58 26 Q40 36 22 26 Z" fill="#FFFDF9" stroke="#E6C9A8" strokeWidth="1.5" />
      <circle cx="33" cy="24" r="6" fill="#FF8FAB" />
      <circle cx="46" cy="25" r="5" fill="#FF6B8E" />
      <path d="M38 14 C35 19 45 19 42 14 Z" fill="#A8D5BA" />
      <path d="M29 42 L47 46 M34 52 L45 55" stroke="#D9A86C" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  'vanilla-ice-cream': () => (
    <>
      <path d="M29 42 L40 70 L51 42 Z" fill="#E8B878" stroke="#C58E4B" strokeWidth="2" />
      <line x1="33" y1="49" x2="47" y2="49" stroke="#C58E4B" strokeWidth="1.4" />
      <line x1="36" y1="57" x2="44" y2="57" stroke="#C58E4B" strokeWidth="1.4" />
      <circle cx="40" cy="33" r="14" fill="#FFF3D6" stroke="#E6C9A8" strokeWidth="2" />
      <circle cx="34" cy="41" r="4.5" fill="#FFF3D6" />
      <circle cx="46" cy="41" r="4.5" fill="#FFF3D6" />
      <circle cx="40" cy="18" r="4.5" fill="#FF5D8F" />
      <circle cx="35" cy="30" r="1" fill="#8C6A4D" />
      <circle cx="43" cy="34" r="1" fill="#8C6A4D" />
      <circle cx="39" cy="38" r="1" fill="#8C6A4D" />
    </>
  ),
  'milk-pudding-cup': () => (
    <>
      <ellipse cx="40" cy="64" rx="23" ry="6" fill="#EAD7C3" />
      <path d="M24 31 L28 60 C29 63 51 63 52 60 L56 31 Z" fill="#FFFBF2" stroke="#D8C2A8" strokeWidth="2" />
      <ellipse cx="40" cy="31" rx="16" ry="5" fill="#FFF0D6" stroke="#D8C2A8" strokeWidth="1.5" />
      <path d="M26 42 Q40 46 54 42 L53 47 Q40 51 27 47 Z" fill="#A8D5BA" opacity="0.55" />
      <rect x="44" y="16" width="3" height="16" rx="1.5" fill="#FF8FAB" transform="rotate(14 44 16)" />
      <circle cx="34" cy="30" r="2.2" fill="#FF8FAB" />
    </>
  ),
  'pink-marshmallow-roll': () => (
    <>
      <ellipse cx="40" cy="63" rx="26" ry="7" fill="#F0DFCD" />
      <rect x="20" y="34" width="40" height="24" rx="12" fill="#FFB3C6" stroke="#E589A0" strokeWidth="2" />
      <circle cx="46" cy="46" r="12" fill="#FFE3EB" stroke="#E589A0" strokeWidth="1.8" />
      <path d="M46 46 m-7 0 a7 7 0 1 0 14 0 a5 5 0 1 0 -10 0 a3 3 0 1 0 6 0" fill="none" stroke="#FFFDF9" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="28" cy="38" r="2.5" fill="#FFFDF9" />
      <circle cx="34" cy="35" r="2" fill="#FF8FAB" />
    </>
  ),
  'honey-pancake-stack': () => (
    <>
      <ellipse cx="40" cy="64" rx="28" ry="7" fill="#EBD8C3" />
      <rect x="19" y="51" width="42" height="10" rx="5" fill="#E9B472" stroke="#C78A42" strokeWidth="1.8" />
      <rect x="21" y="42" width="38" height="10" rx="5" fill="#F0BF7D" stroke="#C78A42" strokeWidth="1.8" />
      <rect x="23" y="33" width="34" height="10" rx="5" fill="#F5CA8B" stroke="#C78A42" strokeWidth="1.8" />
      <path d="M27 33 Q40 38 53 33 L51 41 Q47 45 45 39 Q40 46 37 39 Q32 45 29 39 Z" fill="#F4A261" />
      <rect x="34" y="26" width="12" height="7" rx="2" fill="#FFE680" stroke="#E0BC40" strokeWidth="1.4" />
    </>
  ),

  // Medium (6) - 抹茶泡芙系
  'uji-matcha-puff': () => (
    <>
      <ellipse cx="40" cy="64" rx="26" ry="7" fill="#E8D8C3" />
      <path d="M20 46 C20 34 60 34 60 46 C60 56 52 60 40 60 C28 60 20 56 20 46 Z" fill="#D8A76E" stroke="#B58044" strokeWidth="2" />
      <path d="M22 44 Q31 48 40 44 Q49 48 58 44" fill="none" stroke="#84B899" strokeWidth="5" strokeLinecap="round" />
      <path d="M22 39 C23 26 57 26 58 39 C50 35 30 35 22 39 Z" fill="#70A887" stroke="#518466" strokeWidth="1.8" />
      <circle cx="34" cy="30" r="1.6" fill="#E9F5EC" />
      <circle cx="44" cy="28" r="1.6" fill="#E9F5EC" />
      <circle cx="49" cy="33" r="1.4" fill="#E9F5EC" />
    </>
  ),
  'azuki-cream-roll': () => (
    <>
      <ellipse cx="40" cy="63" rx="26" ry="7" fill="#EAD7C3" />
      <rect x="19" y="33" width="42" height="25" rx="12" fill="#82B696" stroke="#5A8B6D" strokeWidth="2" />
      <circle cx="46" cy="45.5" r="12.5" fill="#FFF9F2" stroke="#5A8B6D" strokeWidth="1.8" />
      <circle cx="43" cy="43" r="2.2" fill="#7D3B46" />
      <circle cx="49" cy="46" r="2.2" fill="#7D3B46" />
      <circle cx="44" cy="50" r="2" fill="#7D3B46" />
      <circle cx="38" cy="46" r="1.8" fill="#7D3B46" />
    </>
  ),
  'pistachio-macaron': () => (
    <>
      <ellipse cx="40" cy="64" rx="25" ry="6" fill="#EAD7C3" />
      <path d="M21 36 C21 24 59 24 59 36 Z" fill="#A8D5BA" stroke="#6FA384" strokeWidth="2" />
      <rect x="20" y="36" width="40" height="5" rx="2.5" fill="#8FC5A5" />
      <rect x="22" y="41" width="36" height="7" rx="3" fill="#FFF3D6" stroke="#DEC596" strokeWidth="1.5" />
      <rect x="20" y="48" width="40" height="5" rx="2.5" fill="#8FC5A5" />
      <path d="M21 53 C21 60 59 60 59 53 Z" fill="#A8D5BA" stroke="#6FA384" strokeWidth="2" />
      <circle cx="35" cy="30" r="1.4" fill="#EBF7EE" />
      <circle cx="44" cy="29" r="1.4" fill="#EBF7EE" />
    </>
  ),
  'matcha-mille-crepe': () => (
    <>
      <ellipse cx="40" cy="64" rx="27" ry="6.5" fill="#EAD7C3" />
      <path d="M18 56 L60 56 L58 34 L22 39 Z" fill="#FFF8EC" stroke="#6C9E7E" strokeWidth="2" strokeLinejoin="round" />
      <line x1="20" y1="43" x2="58" y2="39" stroke="#84B899" strokeWidth="2.5" />
      <line x1="19" y1="48" x2="59" y2="45" stroke="#84B899" strokeWidth="2.5" />
      <line x1="18.5" y1="53" x2="59.5" y2="51" stroke="#84B899" strokeWidth="2.5" />
      <path d="M22 39 L58 34 L55 30 L24 35 Z" fill="#5E9974" />
      <circle cx="48" cy="29" r="3.2" fill="#FF8FAB" />
    </>
  ),
  'sesame-daifuku': () => (
    <>
      <ellipse cx="40" cy="63" rx="25" ry="6.5" fill="#E6D5C3" />
      <path d="M18 47 C18 30 62 30 62 47 C62 57 54 60 40 60 C26 60 18 57 18 47 Z" fill="#F8F5F2" stroke="#D1C7BE" strokeWidth="2" />
      <circle cx="40" cy="46" r="10" fill="#5C555B" opacity="0.22" />
      <ellipse cx="36" cy="39" rx="1.2" ry="1.8" fill="#4A4248" transform="rotate(-15 36 39)" />
      <ellipse cx="44" cy="37" rx="1.2" ry="1.8" fill="#4A4248" transform="rotate(20 44 37)" />
      <ellipse cx="40" cy="42" rx="1.2" ry="1.8" fill="#4A4248" />
      <ellipse cx="34" cy="46" rx="1.2" ry="1.8" fill="#4A4248" />
    </>
  ),
  'genmaicha-financier': () => (
    <>
      <ellipse cx="40" cy="63" rx="26" ry="6.5" fill="#EAD7C3" />
      <path d="M21 40 L26 28 L54 28 L59 40 L55 57 L25 57 Z" fill="#D4AC6E" stroke="#A67D42" strokeWidth="2" strokeLinejoin="round" />
      <rect x="27" y="32" width="26" height="19" rx="4" fill="#E5C083" />
      <circle cx="34" cy="39" r="1.5" fill="#FFF3D6" />
      <circle cx="42" cy="43" r="1.5" fill="#FFF3D6" />
      <circle cx="46" cy="37" r="1.5" fill="#FFF3D6" />
      <ellipse cx="40" cy="27" rx="7" ry="3" fill="#7FB58E" />
    </>
  ),

  // Hard (6) - 焦糖布丁系
  'crispy-caramel-pudding': () => (
    <>
      <ellipse cx="40" cy="64" rx="26" ry="6.5" fill="#EAD7C3" />
      <path d="M23 59 L28 31 C29 27 51 27 52 31 L57 59 Z" fill="#FFE08C" stroke="#D99B38" strokeWidth="2" />
      <path d="M27 33 C28 26 52 26 53 33 C49 36 47 42 44 36 C41 32 39 40 36 35 C33 32 30 37 27 33 Z" fill="#8F481E" />
      <ellipse cx="36" cy="45" rx="2" ry="5" fill="#FFF8DC" opacity="0.65" />
    </>
  ),
  'creme-brulee': () => (
    <>
      <ellipse cx="40" cy="63" rx="27" ry="7" fill="#EAD7C3" />
      <path d="M18 42 L22 57 C24 61 56 61 58 57 L62 42 Z" fill="#FFFDF9" stroke="#C9A882" strokeWidth="2" />
      <ellipse cx="40" cy="42" rx="22" ry="7" fill="#B5652B" stroke="#854216" strokeWidth="2" />
      <path d="M28 41 L35 44 L43 39 L51 43" fill="none" stroke="#F4C07A" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="40" cy="34" r="3.5" fill="#E63963" />
      <ellipse cx="45" cy="33" rx="4" ry="2" fill="#7BC47F" />
    </>
  ),
  'tiramisu-cup': () => (
    <>
      <ellipse cx="40" cy="64" rx="22" ry="6" fill="#E6D2BE" />
      <path d="M23 28 L27 59 C28 62 52 62 53 59 L57 28 Z" fill="#FFFDF9" stroke="#C5A282" strokeWidth="2" />
      <rect x="27" y="47" width="26" height="8" rx="2" fill="#7B4E34" />
      <rect x="26" y="38" width="28" height="9" rx="2" fill="#FFF3DD" />
      <ellipse cx="40" cy="30" rx="16" ry="5" fill="#683E26" />
      <circle cx="34" cy="29" r="1.4" fill="#9E6A4B" />
      <circle cx="44" cy="31" r="1.4" fill="#9E6A4B" />
    </>
  ),
  'sea-salt-caramel-tart': () => (
    <>
      <ellipse cx="40" cy="64" rx="26" ry="6.5" fill="#EAD7C3" />
      <path d="M18 44 L23 58 L57 58 L62 44 Z" fill="#D9A366" stroke="#A67139" strokeWidth="2" strokeLinejoin="round" />
      <ellipse cx="40" cy="44" rx="22" ry="6" fill="#C97B4B" stroke="#964F27" strokeWidth="2" />
      <path d="M30 43 Q40 47 50 43" fill="none" stroke="#8F481E" strokeWidth="2" />
      <rect x="35" y="39" width="3" height="3" fill="#FFFDF9" transform="rotate(15 35 39)" />
      <rect x="43" y="40" width="3" height="3" fill="#FFFDF9" transform="rotate(-10 43 40)" />
    </>
  ),
  'cinnamon-apple-pie': () => (
    <>
      <ellipse cx="40" cy="64" rx="28" ry="6.5" fill="#EAD7C3" />
      <path d="M16 45 L22 58 L58 58 L64 45 Z" fill="#E3B174" stroke="#B37D3E" strokeWidth="2" />
      <ellipse cx="40" cy="44" rx="24" ry="8" fill="#D97254" stroke="#B37D3E" strokeWidth="2" />
      <line x1="23" y1="41" x2="57" y2="41" stroke="#F1C78C" strokeWidth="3" strokeLinecap="round" />
      <line x1="25" y1="46" x2="55" y2="46" stroke="#F1C78C" strokeWidth="3" strokeLinecap="round" />
      <line x1="33" y1="37" x2="33" y2="51" stroke="#E8B878" strokeWidth="3" strokeLinecap="round" />
      <line x1="47" y1="37" x2="47" y2="51" stroke="#E8B878" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  'chestnut-mont-blanc': () => (
    <>
      <ellipse cx="40" cy="64" rx="26" ry="6.5" fill="#EAD7C3" />
      <rect x="23" y="51" width="34" height="8" rx="4" fill="#D9B282" stroke="#AD824F" strokeWidth="1.8" />
      <path d="M22 52 C24 31 32 23 40 23 C48 23 56 31 58 52 Z" fill="#A67C52" stroke="#7A5634" strokeWidth="2" />
      <path d="M26 48 Q40 44 54 48 M28 42 Q40 38 52 42 M31 35 Q40 32 49 35" fill="none" stroke="#C79D72" strokeWidth="2" strokeLinecap="round" />
      <circle cx="40" cy="21" r="4.5" fill="#7D4C29" />
      <circle cx="38.5" cy="19.5" r="1.2" fill="#FFFDF9" opacity="0.6" />
    </>
  ),

  // Expert (6) - 黑森林塔系
  'cherry-black-forest': () => (
    <>
      <ellipse cx="40" cy="64" rx="27" ry="6.5" fill="#DFD1C4" />
      <rect x="20" y="34" width="40" height="25" rx="4" fill="#4E2F26" stroke="#361E17" strokeWidth="2" />
      <rect x="20" y="44" width="40" height="5" fill="#FFF7F0" />
      <circle cx="29" cy="34" r="4" fill="#FFF7F0" />
      <circle cx="40" cy="33" r="4.5" fill="#FFF7F0" />
      <circle cx="51" cy="34" r="4" fill="#FFF7F0" />
      <circle cx="40" cy="24" r="5" fill="#B51E42" />
      <path d="M40 19 Q44 13 48 15" fill="none" stroke="#6FA384" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  'dark-chocolate-tart': () => (
    <>
      <ellipse cx="40" cy="64" rx="27" ry="6.5" fill="#DFD1C4" />
      <path d="M18 44 L23 58 L57 58 L62 44 Z" fill="#8C6450" stroke="#5E4032" strokeWidth="2" />
      <ellipse cx="40" cy="44" rx="22" ry="6.5" fill="#42251D" stroke="#2D1812" strokeWidth="2" />
      <path d="M30 42 Q40 46 50 42" fill="none" stroke="#7A4C3E" strokeWidth="2" strokeLinecap="round" />
      <rect x="35" y="34" width="10" height="7" rx="1" fill="#D4AF37" transform="rotate(-12 40 37)" />
    </>
  ),
  'opera-cake': () => (
    <>
      <ellipse cx="40" cy="64" rx="27" ry="6.5" fill="#DFD1C4" />
      <rect x="20" y="32" width="40" height="27" rx="2" fill="#E3C396" stroke="#5C3A2E" strokeWidth="2" />
      <rect x="20" y="32" width="40" height="5" fill="#3D221A" />
      <rect x="20" y="41" width="40" height="4" fill="#6D4132" />
      <rect x="20" y="49" width="40" height="4" fill="#3D221A" />
      <circle cx="40" cy="30" r="2.2" fill="#E8C547" />
    </>
  ),
  'hazelnut-praline-mille': () => (
    <>
      <ellipse cx="40" cy="64" rx="27" ry="6.5" fill="#E5D4C3" />
      <rect x="20" y="50" width="40" height="7" rx="3" fill="#C9945B" stroke="#966636" strokeWidth="1.6" />
      <rect x="22" y="43" width="36" height="7" rx="3.5" fill="#EDD0A3" />
      <rect x="20" y="36" width="40" height="7" rx="3" fill="#C9945B" stroke="#966636" strokeWidth="1.6" />
      <circle cx="40" cy="29" r="5" fill="#8C532B" stroke="#61371A" strokeWidth="1.5" />
      <path d="M36 28 Q40 24 44 28" fill="#C49A6C" />
    </>
  ),
  'molten-chocolate-souffle': () => (
    <>
      <ellipse cx="40" cy="64" rx="24" ry="6" fill="#DFD1C4" />
      <path d="M22 39 L26 59 C27 61 53 61 54 59 L58 39 Z" fill="#FFFDF9" stroke="#C5A894" strokeWidth="2" />
      <path d="M23 39 C23 26 57 26 57 39 Z" fill="#5E352B" stroke="#3E2019" strokeWidth="2" />
      <path d="M35 31 Q40 37 45 31 L43 44 Q40 48 37 44 Z" fill="#8B3A2B" />
      <circle cx="31" cy="33" r="1.4" fill="#FFFDF9" />
      <circle cx="48" cy="34" r="1.4" fill="#FFFDF9" />
    </>
  ),
  'blueberry-earl-grey-mousse': () => (
    <>
      <ellipse cx="40" cy="64" rx="26" ry="6.5" fill="#DFD1C4" />
      <path d="M21 57 C21 34 59 34 59 57 Z" fill="#9E9CC7" stroke="#6D6B99" strokeWidth="2" />
      <path d="M21 54 L59 54 L57 59 L23 59 Z" fill="#5D4842" />
      <circle cx="36" cy="34" r="4.5" fill="#4B4E8A" />
      <circle cx="45" cy="35" r="4" fill="#595D9E" />
      <ellipse cx="41" cy="29" rx="5" ry="2.2" fill="#7FB58E" />
    </>
  ),
};

export const DESSERT_ICON_IDS: readonly string[] = Object.keys(ICON_MAP);

export interface DessertIconProps {
  dessertId: string;
  locked?: boolean;
  size?: number;
  className?: string;
}

export function DessertIcon({
  dessertId,
  locked = false,
  size = 64,
  className = '',
}: DessertIconProps) {
  const renderArt = ICON_MAP[dessertId];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      aria-hidden="true"
      className={`dessert-icon ${locked ? 'dessert-icon-locked' : ''} ${className}`.trim()}
    >
      {renderArt ? (
        renderArt()
      ) : (
        <circle cx="40" cy="40" r="24" fill="#FF8FAB" />
      )}
    </svg>
  );
}
