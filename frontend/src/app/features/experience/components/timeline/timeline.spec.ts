import { TestBed } from '@angular/core/testing';
import { Timeline } from './timeline';
import { TimelineGroup } from '../../models/experience.model';
import { chronological } from '../../data/experience.data';

const group: TimelineGroup = {
  id: 'professional', heading: 'Test group', emptyMessage: 'No test entries.',
  entries: [
    { id:'test-current', kind:'professional', title:'Test role', organization:'Test organization', start:'2026-01', current:true, technologies:['TypeScript'] },
    { id:'test-past', kind:'professional', title:'Earlier test', organization:'Example', start:'2024', end:'2025', credentialUrl:'javascript:alert(1)' },
  ]
};

describe('Timeline', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Timeline] }).compileComponents();
  });
  it('renders an ordered list and present indicator', () => {
    const fixture = TestBed.createComponent(Timeline);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelectorAll('ol > li').length).toBe(2);
    expect(root.textContent).toContain('Present');
  });
  it('renders empty-state content without fabricated entries', () => {
    const fixture = TestBed.createComponent(Timeline);
    fixture.componentRef.setInput('group', { ...group, entries: [] });
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.textContent).toContain('No test entries.');
    expect(root.querySelector('ol')).toBeNull();
  });
  it('does not render an unsafe credential URL', () => {
    const fixture = TestBed.createComponent(Timeline);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a.credential')).toBeNull();
  });
  it('orders current roles first without mutating the input', () => {
    const input = [...group.entries].reverse();
    expect(chronological(input)[0].id).toBe('test-current');
    expect(input[0].id).toBe('test-past');
  });
});
