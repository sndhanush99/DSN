import { TECHNOLOGY_CATEGORIES } from './technologies.data';
import { TECHNOLOGY_STAGES, STAGE_LABELS } from '../models/technology.model';

describe('Toolkit data', () => {
  const technologies = TECHNOLOGY_CATEGORIES.flatMap(category => category.technologies);
  it('contains seven categories', () => expect(TECHNOLOGY_CATEGORIES.length).toBe(7));
  it('has unique category IDs', () => expect(new Set(TECHNOLOGY_CATEGORIES.map(category => category.id)).size).toBe(7));
  it('has unique technology IDs', () => expect(new Set(technologies.map(item => item.id)).size).toBe(technologies.length));
  it('has a name and valid stage for every item', () => {
    technologies.forEach(item => {
      expect(item.name.trim()).not.toBe('');
      expect(TECHNOLOGY_STAGES).toContain(item.stage);
      expect(STAGE_LABELS[item.stage]).toBeTruthy();
    });
  });
  it('does not present planned Supabase as hands-on experience', () => {
    expect(technologies.find(item => item.id === 'supabase')?.stage).toBe('planned');
  });
  it('includes Angular as used', () => {
    expect(technologies.find(item => item.id === 'angular')?.stage).toBe('used');
  });
  it('has no empty categories', () => {
    TECHNOLOGY_CATEGORIES.forEach(category => expect(category.technologies.length).toBeGreaterThan(0));
  });
});
