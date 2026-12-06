import { describe, expect, it } from 'vitest';
import { DESSERT_ICON_IDS } from '../../src/data/dessertIcons.tsx';
import { DESSERTS } from '../../src/data/desserts.ts';

describe('dessertIcons coverage', () => {
  it('provides a dedicated SVG icon for every one of the 24 desserts', () => {
    const dessertIds = DESSERTS.map((d) => d.id).sort();
    const iconIds = [...DESSERT_ICON_IDS].sort();

    expect(iconIds).toHaveLength(24);
    expect(iconIds).toEqual(dessertIds);
  });
});
