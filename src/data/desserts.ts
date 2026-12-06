import type { Difficulty } from '../engine/types.ts';

export interface DessertItem {
  id: string;
  name: string;
  difficulty: Difficulty;
  tierLabel: string;
  quote: string;
  accentColor: string;
}

export interface DifficultyMeta {
  label: string;
  dessertName: string;
  stars: number;
}

export const DIFFICULTY_META: Record<Difficulty, DifficultyMeta> = {
  easy: { label: '簡單', dessertName: '草莓奶酪', stars: 1 },
  medium: { label: '普通', dessertName: '抹茶泡芙', stars: 2 },
  hard: { label: '困難', dessertName: '焦糖布丁', stars: 3 },
  expert: { label: '專家', dessertName: '黑森林塔', stars: 4 },
};

export const DESSERTS: readonly DessertItem[] = [
  // Easy (6) - 草莓奶酪系
  {
    id: 'strawberry-panna-cotta',
    name: '草莓奶酪',
    difficulty: 'easy',
    tierLabel: '簡單・初心甜品',
    quote: '香濃鮮奶遇上酸甜草莓醬，像剛開始解題時一樣輕鬆愉悅。',
    accentColor: '#FF8FAB',
  },
  {
    id: 'whipped-cream-crepe',
    name: '鮮奶油可麗餅',
    difficulty: 'easy',
    tierLabel: '簡單・初心甜品',
    quote: '柔嫩餅皮包著雲朵般的鮮奶油，每一口都是溫柔的序曲。',
    accentColor: '#FFB3C6',
  },
  {
    id: 'vanilla-ice-cream',
    name: '香草冰淇淋球',
    difficulty: 'easy',
    tierLabel: '簡單・初心甜品',
    quote: '單純清甜的香草籽香氣，把複雜的心情慢慢冰鎮融化。',
    accentColor: '#FFE5B4',
  },
  {
    id: 'milk-pudding-cup',
    name: '牛奶布丁杯',
    difficulty: 'easy',
    tierLabel: '簡單・初心甜品',
    quote: '滑溜溜的奶香在湯匙上輕輕晃動，一口就讓人露出微笑。',
    accentColor: '#FFD6A5',
  },
  {
    id: 'pink-marshmallow-roll',
    name: '粉紅棉花糖捲',
    difficulty: 'easy',
    tierLabel: '簡單・初心甜品',
    quote: '蓬鬆軟綿的粉紅海綿蛋糕，像下午茶時光的一片粉紅雲朵。',
    accentColor: '#FF9EBB',
  },
  {
    id: 'honey-pancake-stack',
    name: '蜂蜜鬆餅塔',
    difficulty: 'easy',
    tierLabel: '簡單・初心甜品',
    quote: '金黃鬆餅疊上暖呼呼的蜂蜜與奶油，替思緒注入滿滿元氣。',
    accentColor: '#F4A261',
  },

  // Medium (6) - 抹茶泡芙系
  {
    id: 'uji-matcha-puff',
    name: '宇治抹茶泡芙',
    difficulty: 'medium',
    tierLabel: '普通・茶香午後',
    quote: '酥脆外殼咬下瞬間爆出微苦回甘的抹茶卡士達，節奏剛剛好。',
    accentColor: '#84B899',
  },
  {
    id: 'azuki-cream-roll',
    name: '紅豆生乳捲',
    difficulty: 'medium',
    tierLabel: '普通・茶香午後',
    quote: '綿密蜜紅豆點綴在生乳餡裡，層次分明卻不失和諧。',
    accentColor: '#E07A8B',
  },
  {
    id: 'pistachio-macaron',
    name: '開心果馬卡龍',
    difficulty: 'medium',
    tierLabel: '普通・茶香午後',
    quote: '薄脆杏仁餅殼與堅果甘納許，需要恰到好處的火候才能成形。',
    accentColor: '#A8D5BA',
  },
  {
    id: 'matcha-mille-crepe',
    name: '抹茶千層派',
    difficulty: 'medium',
    tierLabel: '普通・茶香午後',
    quote: '二十層薄餅與茶香鮮奶油層層堆疊，像推敲行列交叉般細膩。',
    accentColor: '#74B49B',
  },
  {
    id: 'sesame-daifuku',
    name: '芝麻大福',
    difficulty: 'medium',
    tierLabel: '普通・茶香午後',
    quote: '軟糯麻糬裹著濃郁黑芝麻餡，溫厚內斂卻令人回味再三。',
    accentColor: '#8D818C',
  },
  {
    id: 'genmaicha-financier',
    name: '玄米茶費南雪',
    difficulty: 'medium',
    tierLabel: '普通・茶香午後',
    quote: '焦化奶油混著烘焙玄米清香，小巧金磚裡藏著沉穩韻味。',
    accentColor: '#C9A66B',
  },

  // Hard (6) - 焦糖布丁系
  {
    id: 'crispy-caramel-pudding',
    name: '脆皮焦糖布丁',
    difficulty: 'hard',
    tierLabel: '困難・職人工坊',
    quote: '輕敲脆糖薄殼聽見清脆聲響，微苦焦糖正襯托推理的深意。',
    accentColor: '#D9822B',
  },
  {
    id: 'creme-brulee',
    name: '法式烤布蕾',
    difficulty: 'hard',
    tierLabel: '困難・職人工坊',
    quote: '炙燒焦糖與絲絨蛋奶香交織，耐心等待才能品嚐最完美的濃郁。',
    accentColor: '#E09F3E',
  },
  {
    id: 'tiramisu-cup',
    name: '提拉米蘇杯',
    difficulty: 'hard',
    tierLabel: '困難・職人工坊',
    quote: '濃縮咖啡浸潤手指餅乾與馬斯卡彭乳酪，帶來清醒而柔和的餘韻。',
    accentColor: '#8B5E3C',
  },
  {
    id: 'sea-salt-caramel-tart',
    name: '海鹽焦糖塔',
    difficulty: 'hard',
    tierLabel: '困難・職人工坊',
    quote: '一撮海鹽點亮焦糖的甜與苦，就像在數對裡一眼看穿關鍵線索。',
    accentColor: '#C97B4B',
  },
  {
    id: 'cinnamon-apple-pie',
    name: '肉桂蘋果派',
    difficulty: 'hard',
    tierLabel: '困難・職人工坊',
    quote: '編織酥皮底下藏著肉桂蜜煮蘋果丁，香氣滿溢整間甜點工坊。',
    accentColor: '#D46A4C',
  },
  {
    id: 'chestnut-mont-blanc',
    name: '栗子蒙布朗',
    difficulty: 'hard',
    tierLabel: '困難・職人工坊',
    quote: '細密栗子泥盤繞成優雅山峰，唯有層層抽絲剝繭方能登頂。',
    accentColor: '#A67C52',
  },

  // Expert (6) - 黑森林塔系
  {
    id: 'cherry-black-forest',
    name: '櫻桃黑森林塔',
    difficulty: 'expert',
    tierLabel: '專家・殿堂傑作',
    quote: '深邃黑可可與酒漬櫻桃碰撞出華麗樂章，獻給最執著的解謎者。',
    accentColor: '#9E2A48',
  },
  {
    id: 'dark-chocolate-tart',
    name: '70% 生巧克力塔',
    difficulty: 'expert',
    tierLabel: '專家・殿堂傑作',
    quote: '純粹苦甜的絲滑可可脂在舌尖綻放，展現極致精煉的邏輯之美。',
    accentColor: '#5C3A2E',
  },
  {
    id: 'opera-cake',
    name: '歌劇院蛋糕',
    difficulty: 'expert',
    tierLabel: '專家・殿堂傑作',
    quote: '咖啡糖漿、甘納許與杏仁海綿精密交疊，宛如無懈可擊的邏輯鏈。',
    accentColor: '#7A5440',
  },
  {
    id: 'hazelnut-praline-mille',
    name: '榛果帕林內千層',
    difficulty: 'expert',
    tierLabel: '專家・殿堂傑作',
    quote: '焦糖榛果脆餅夾著絲綢奶油餡，每一步交叉驗證都準確而優雅。',
    accentColor: '#B57C4A',
  },
  {
    id: 'molten-chocolate-souffle',
    name: '熔岩巧克力舒芙蕾',
    difficulty: 'expert',
    tierLabel: '專家・殿堂傑作',
    quote: '出爐瞬間蓬鬆挺立，切開流出溫熱可可漿——高難度破關的最佳獎賞。',
    accentColor: '#6D3B32',
  },
  {
    id: 'blueberry-earl-grey-mousse',
    name: '藍莓伯爵茶慕斯',
    difficulty: 'expert',
    tierLabel: '專家・殿堂傑作',
    quote: '佛手柑茶香襯托酸甜野生藍莓，在沉靜思索後迎來豁然開朗。',
    accentColor: '#6C6EA0',
  },
];

const DESSERT_BY_ID = new Map<string, DessertItem>(DESSERTS.map((d) => [d.id, d]));

export function getDessertsByDifficulty(difficulty: Difficulty): readonly DessertItem[] {
  return DESSERTS.filter((d) => d.difficulty === difficulty);
}

export function getDessertById(id: string): DessertItem | undefined {
  return DESSERT_BY_ID.get(id);
}
