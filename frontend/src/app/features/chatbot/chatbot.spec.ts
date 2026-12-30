import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { PORTFOLIO_FIXTURES } from '../../core/api/portfolio.fixtures';
import type { ChatSource } from './chat.models';
import { vi } from 'vitest';
import { Chatbot } from './chatbot';

const reply = {
  success: true, requestId: 'test-id',
  data: { status: 'answered', answer: 'Public <script> text [1]', action: null,
    sources: [{ citation: 1, source_table: 'projects', source_id: 'demo',
      section: 'projects', title: 'Demo', excerpt: 'A public project.' }] },
};

describe('Chatbot', () => {
  let fixture: ComponentFixture<Chatbot>;
  let http: HttpTestingController;
  beforeEach(async () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true })));
    await TestBed.configureTestingModule({
      imports: [Chatbot],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(Chatbot);
    fixture.detectChanges();
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    fixture.destroy();
    http.verify();
    vi.unstubAllGlobals();
  });

  it('mounts without consuming AI quota and opens an accessible dialog', () => {
    http.expectNone('/api/v1/chat');
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
    dialog.close = vi.fn(() => dialog.removeAttribute('open'));
    const launcher: HTMLButtonElement = fixture.nativeElement.querySelector('.chat-launcher');
    launcher.click();
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-labelledby')).toBe('dsn-chat-title');
    fixture.componentInstance.close(true);
    expect(dialog.open).toBe(false);
  });

  it('uses the compact reference welcome and expands only for conversation', () => {
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    expect(dialog.classList.contains('chat-empty')).toBe(true);
    expect(dialog.querySelector('.welcome')?.textContent).toContain('How may I assist you today?');
    const prompt: HTMLButtonElement = fixture.nativeElement.querySelector('.suggestions button');
    expect(prompt.textContent).toContain('Explore software projects');
    prompt.click();
    fixture.detectChanges();
    expect(dialog.classList.contains('chat-empty')).toBe(false);
    const request = http.expectOne('/api/v1/chat');
    expect(request.request.body.question).toBe('What are Dhanush’s software projects?');
    request.flush(reply);
    fixture.componentInstance.clear();
    fixture.detectChanges();
    expect(dialog.classList.contains('chat-empty')).toBe(true);
  });

  it('sends one typed request, renders plain text and grounded citations', () => {
    fixture.componentInstance.send(' Tell me about projects ');
    expect(fixture.componentInstance.pending()).toBe(true);
    http.expectOne('/api/v1/chat').flush(reply);
    fixture.detectChanges();
    expect(fixture.componentInstance.pending()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Public <script> text');
    expect(fixture.nativeElement.querySelector('script')).toBeNull();
    const citations: HTMLDetailsElement = fixture.nativeElement.querySelector('.citations');
    expect(citations.open).toBe(false);
    expect(citations.querySelector('summary')?.textContent).toContain('Portfolio sources (1)');
    expect(citations.textContent).toContain('Demo');
    citations.querySelector('summary')!.click();
    expect(citations.open).toBe(true);
    expect(citations.querySelector('a')?.textContent).toContain('Demo');
    citations.querySelector('summary')!.click();
    expect(citations.open).toBe(false);
    http.expectNone('/api/v1/chat');
  });

  it.each(['Hello', 'Hi DOT', 'Hello DOT'])('renders a source-free professional greeting: %s', (question) => {
    const answer = "Hello. I am DSN's portfolio assistant. I can help you explore Dhanush's public projects, skills, professional experience, education and certifications. How may I assist you?";
    fixture.componentInstance.send(question);
    const req = http.expectOne('/api/v1/chat');
    expect(req.request.body.question).toBe(question);
    req.flush({ ...reply, data: {
      status: 'answered', answer, sources: [], action: null
    } });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.assistant-message').textContent).toContain("I am DOT, Dhanush's portfolio assistant.");
    expect(fixture.componentInstance.turns()[0].reply?.answer).toBe(answer);
    expect(fixture.nativeElement.querySelector('.citations')).toBeNull();
    expect(fixture.nativeElement.querySelector('.contact-action')).toBeNull();
  });

  it('renders all 48 structured citation links without inline markers', () => {
    fixture.componentInstance.send('Explain his software projects');
    const sources = Array.from({ length: 48 }, (_, index) => ({
      ...reply.data.sources[0]!, citation: index + 1, title: 'Verified source ' + (index + 1)
    }));
    http.expectOne('/api/v1/chat').flush({ ...reply, data: {
      ...reply.data, answer: 'The verified portfolio describes these projects.', sources
    } });
    fixture.detectChanges();
    const links = fixture.nativeElement.querySelectorAll('.citations a');
    expect(links.length).toBe(48);
    expect(links[47].textContent).toContain('[48] Verified source 48');
    expect(links[47].getAttribute('href')).toBe('/#work');
    expect(fixture.nativeElement.querySelector('.contact-action')).toBeNull();
  });

  it.each([
    ['profile', '/#about'], ['skills', '/#toolkit'], ['experience', '/#experience'],
    ['education', '/education'], ['certifications', '/certifications'],
  ] as const)('maps %s citations to the existing portfolio destination', (section, href) => {
    const source = { ...reply.data.sources[0], section } as ChatSource;
    expect(fixture.componentInstance.citationHref(source)).toBe(href);
  });

  it('opens the exact project detail even when the public project cache is initially empty', async () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const source = { ...reply.data.sources[0], source_id: 'dsn-beyond-the-code' } as ChatSource;
    const event = new MouseEvent('click', { button: 0, cancelable: true });
    const navigation = fixture.componentInstance.followCitation(event, source);
    expect(event.defaultPrevented).toBe(true);
    http.expectOne('/api/v1/projects').flush({
      success: true, data: PORTFOLIO_FIXTURES.projects, requestId: 'test-projects',
    });
    fixture.detectChanges();
    await navigation;
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(router.serializeUrl(navigate.mock.calls[0]![0] as ReturnType<Router['createUrlTree']>))
      .toBe('/work/software/dsn-beyond-the-code');
    await fixture.componentInstance.followCitation(new MouseEvent('click', { cancelable: true }), source);
    http.expectNone('/api/v1/projects');
    http.expectNone('/api/v1/chat');
  });

  it('scrolls and focuses a repeated Skills citation even when Angular already has the same URL', async () => {
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'url', 'get').mockReturnValue('/#toolkit');
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const section = document.createElement('section');
    section.id = 'toolkit';
    section.scrollIntoView = vi.fn();
    const focus = vi.spyOn(section, 'focus');
    document.body.appendChild(section);
    try {
      const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
      dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
      dialog.close = vi.fn(() => dialog.removeAttribute('open'));
      fixture.componentInstance.open();
      fixture.componentInstance.send('What skills?');
      http.expectOne('/api/v1/chat').flush({ ...reply, data: {
        ...reply.data, sources: [{ ...reply.data.sources[0], source_table: 'skills', section: 'skills' }],
      } });
      fixture.detectChanges();
      const details: HTMLDetailsElement = fixture.nativeElement.querySelector('.citations');
      details.open = true;
      const link = details.querySelector('a')!;
      expect(link.getAttribute('href')).toBe('/#toolkit');
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      link.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(dialog.open).toBe(false);
      expect(navigate).not.toHaveBeenCalled();
      await vi.waitFor(() => expect(section.scrollIntoView).toHaveBeenCalled());
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
      expect(section.tabIndex).toBe(-1);
    } finally {
      section.remove();
    }
  });

  it('preserves modified citation clicks for opening in a new tab', async () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const event = new MouseEvent('click', { ctrlKey: true, cancelable: true });
    await fixture.componentInstance.followCitation(event, reply.data.sources[0] as ChatSource);
    expect(event.defaultPrevented).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
    http.expectNone('/api/v1/projects');
  });

  it('renders clarification without an unsolicited contact action', () => {
    fixture.componentInstance.send('Tell me more');
    const answer = 'Could you please specify which project, skill, experience, education entry or certification you would like me to explain?';
    http.expectOne('/api/v1/chat').flush({ ...reply, data: {
      status: 'insufficient_context', answer, sources: [], action: null
    } });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.assistant-message').textContent).toContain(answer);
    expect(fixture.nativeElement.querySelector('.contact-action')).toBeNull();
  });

  it('retains an explicit contact action for insufficient context', () => {
    fixture.componentInstance.send('Unknown detail');
    http.expectOne('/api/v1/chat').flush({ ...reply, data: {
      status: 'insufficient_context', answer: 'This is not in the public portfolio.', sources: [],
      action: { type: 'contact_section', target: 'contact', label: 'Contact Dhanush' }
    } });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.contact-action').getAttribute('href')).toBe('/#contact');
  });

  it('moves privacy guidance out of the welcome panel into a closed footer disclosure', () => {
    const welcome = fixture.nativeElement.querySelector('.welcome');
    const privacy: HTMLDetailsElement = fixture.nativeElement.querySelector('.chat-footer details.chat-privacy');
    expect(welcome.textContent).not.toContain('confidential');
    expect(privacy.open).toBe(false);
    expect(privacy.querySelector('summary')?.textContent).toBe('Privacy');
    expect(privacy.querySelector('p')?.textContent).toContain('Avoid sharing personal or confidential details.');
  });

  it('prevents duplicate submission and bounds previous questions', () => {
    for (const question of ['First', 'Second', 'Third']) {
      fixture.componentInstance.send(question);
      fixture.componentInstance.send('Duplicate');
      http.expectOne('/api/v1/chat').flush(reply);
    }
    fixture.componentInstance.send('Follow-up');
    const req = http.expectOne('/api/v1/chat');
    expect(req.request.body).toEqual({ question: 'Follow-up', previous_questions: ['Second', 'Third'], needs_contact: false });
    req.flush(reply);
  });

  it('reports timeout, supports manual retry and clears pending requests', () => {
    fixture.componentInstance.send('Question');
    http.expectOne('/api/v1/chat').flush({}, { status: 504, statusText: 'Timeout' });
    expect(fixture.componentInstance.turns()[0].error).toContain('too long');
    fixture.componentInstance.retry(fixture.componentInstance.turns()[0].id);
    const pending = http.expectOne('/api/v1/chat');
    fixture.componentInstance.clear();
    expect(pending.cancelled).toBe(true);
    expect(fixture.componentInstance.turns()).toEqual([]);
  });

  it('blocks resubmission during quota cooldown', () => {
    fixture.componentInstance.send('Question');
    http.expectOne('/api/v1/chat').flush({}, {
      status: 429, statusText: 'Too Many Requests', headers: { 'Retry-After': '61' },
    });
    expect(fixture.componentInstance.cooldown()).toBe(true);
    fixture.componentInstance.send('Another');
    http.expectNone('/api/v1/chat');
  });

  function typeDraft(text: string): HTMLTextAreaElement {
    const field: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea');
    field.value = text;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    return field;
  }

  function pressEnter(field: HTMLTextAreaElement, options: KeyboardEventInit = {}): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...options });
    field.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  }

  it('submits exactly once on Enter, including legacy Ctrl/Meta Enter', () => {
    const field = typeDraft('Question one');
    expect(pressEnter(field).defaultPrevented).toBe(true);
    pressEnter(field, { repeat: true });
    const first = http.expectOne('/api/v1/chat');
    expect(first.request.body.question).toBe('Question one');
    first.flush(reply);
    typeDraft('Question two');
    expect(pressEnter(field, { ctrlKey: true }).defaultPrevented).toBe(true);
    http.expectOne('/api/v1/chat').flush(reply);
  });

  it('keeps Shift+Enter native and preserves multiline input', () => {
    const field = typeDraft('First line');
    expect(field.rows).toBe(1);
    expect(pressEnter(field, { shiftKey: true }).defaultPrevented).toBe(false);
    http.expectNone('/api/v1/chat');
    typeDraft('First line\nSecond line');
    expect(field.rows).toBe(2);
    pressEnter(field);
    const req = http.expectOne('/api/v1/chat');
    expect(req.request.body.question).toBe('First line\nSecond line');
    req.flush(reply);
  });

  it('does not submit an IME composition or a composing Enter key', () => {
    const field = typeDraft('テスト');
    field.dispatchEvent(new Event('compositionstart', { bubbles: true }));
    expect(pressEnter(field).defaultPrevented).toBe(false);
    http.expectNone('/api/v1/chat');
    field.dispatchEvent(new Event('compositionend', { bubbles: true }));
    expect(pressEnter(field, { isComposing: true }).defaultPrevented).toBe(false);
    http.expectNone('/api/v1/chat');
    pressEnter(field);
    const req = http.expectOne('/api/v1/chat');
    expect(req.request.body.question).toBe('テスト');
    req.flush(reply);
  });

  it('clears locally and sends subsequent questions without the previous context', () => {
    fixture.componentInstance.send('Initial question');
    http.expectOne('/api/v1/chat').flush(reply);
    const field = typeDraft('  CLEAR conversation! ');
    pressEnter(field);
    http.expectNone('/api/v1/chat');
    expect(fixture.componentInstance.turns()).toEqual([]);
    expect(fixture.componentInstance.draft()).toBe('');
    expect(fixture.nativeElement.querySelector('.suggestions')).not.toBeNull();
    fixture.componentInstance.send('Next question');
    const req = http.expectOne('/api/v1/chat');
    expect(req.request.body.previous_questions).toEqual([]);
    req.flush(reply);
  });

  it('allows local clear while pending and cancels the client request', () => {
    fixture.componentInstance.send('Pending question');
    const req = http.expectOne('/api/v1/chat');
    const field = typeDraft('/clear');
    expect(fixture.componentInstance.canSend()).toBe(true);
    pressEnter(field);
    expect(req.cancelled).toBe(true);
    expect(fixture.componentInstance.pending()).toBe(false);
    expect(fixture.componentInstance.turns()).toEqual([]);
    http.expectNone('/api/v1/chat');
  });

  it('opens and closes privacy locally without adding messages', () => {
    const details: HTMLDetailsElement = fixture.nativeElement.querySelector('.chat-privacy');
    const field = typeDraft('Privacy section');
    pressEnter(field);
    expect(details.open).toBe(true);
    expect(fixture.componentInstance.turns()).toEqual([]);
    expect(fixture.componentInstance.draft()).toBe('');
    typeDraft('close privacy');
    pressEnter(field);
    expect(details.open).toBe(false);
    http.expectNone('/api/v1/chat');
  });

  it('does not intercept genuine portfolio questions mentioning privacy', () => {
    fixture.componentInstance.send('Does the portfolio describe a privacy project?');
    const req = http.expectOne('/api/v1/chat');
    expect(req.request.body.question).toBe('Does the portfolio describe a privacy project?');
    req.flush(reply);
  });

  it('retains rate-limit cooldown when local commands are used', () => {
    fixture.componentInstance.send('Question');
    http.expectOne('/api/v1/chat').flush({}, {
      status: 429, statusText: 'Too Many Requests', headers: { 'Retry-After': '61' },
    });
    pressEnter(typeDraft('privacy'));
    expect(fixture.nativeElement.querySelector('.chat-privacy').open).toBe(true);
    pressEnter(typeDraft('clear conversation'));
    expect(fixture.componentInstance.cooldown()).toBe(true);
    expect(fixture.componentInstance.turns()).toEqual([]);
    pressEnter(typeDraft('Another question'));
    http.expectNone('/api/v1/chat');
  });

  it('brands the launcher, header and response with DOT and updates companion mood', () => {
    const launcher: HTMLButtonElement = fixture.nativeElement.querySelector('.chat-launcher');
    expect(launcher.textContent).toContain('Ask DOT');
    expect(launcher.getAttribute('aria-label')).toContain('DOT');
    expect(fixture.nativeElement.querySelector('#dsn-chat-title').textContent).toBe('DOT');
    expect(fixture.nativeElement.querySelector('.dot-perch app-dot-companion svg')).not.toBeNull();
    expect(fixture.componentInstance.dotMood()).toBe('idle');
    fixture.componentInstance.send('Question');
    expect(fixture.componentInstance.dotMood()).toBe('thinking');
    http.expectOne('/api/v1/chat').flush(reply);
    fixture.detectChanges();
    expect(fixture.componentInstance.dotMood()).toBe('happy');
    expect(fixture.nativeElement.querySelector('.assistant-message .message-label').textContent).toBe('DOT');
    fixture.componentInstance.clear();
    expect(fixture.componentInstance.dotMood()).toBe('idle');
  });

  it('has an accessible pause/resume control without calling the API', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.motion-toggle');
    button.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.motionPaused()).toBe(true);
    expect(button.textContent).toContain('Resume DOT motion');
    button.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.motionPaused()).toBe(false);
    http.expectNone('/api/v1/chat');
  });

  it('closes on Escape and restores focus to the launcher', () => {
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
    dialog.close = vi.fn(() => dialog.removeAttribute('open'));
    const launcher: HTMLButtonElement = fixture.nativeElement.querySelector('.chat-launcher');
    const focus = vi.spyOn(launcher, 'focus');
    launcher.click();
    fixture.detectChanges();
    const cancel = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancel);
    fixture.detectChanges();
    expect(cancel.defaultPrevented).toBe(true);
    expect(dialog.open).toBe(false);
    expect(focus).toHaveBeenCalled();
  });
});
