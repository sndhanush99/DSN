import { DOCUMENT, Location } from '@angular/common';
import { Component, ElementRef, OnDestroy, ViewChild, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, firstValueFrom, timeout } from 'rxjs';
import type { Subscription } from 'rxjs';
import type { gsap } from 'gsap';
import { prefersReducedMotion } from '../../animations/motion.utils';
import { MOTION_EASE, MOTION_DURATION } from '../../animations/motion.config';
import { PortfolioStore } from '../../core/api/portfolio.store';
import { isPlainClick } from '../../core/navigation/navigation.service';
import { projectGroup } from '../work/models/project.model';
import { ChatApi, chatFailure } from './chat.api';
import { DotCompanion, type DotMood } from './dot-companion';
import type { ChatRequest, ChatReply, ChatSource } from './chat.models';

interface CitationDestination {
  commands: string[];
  fragment?: string;
}

interface ChatTurn {
  readonly id: number;
  readonly request: ChatRequest;
  readonly reply?: ChatReply;
  readonly error?: string;
}

const MAX_TURNS = 6;
const SERVICE_GREETING = "Hello. I am DSN's portfolio assistant. I can help you explore Dhanush's public projects, skills, professional experience, education and certifications. How may I assist you?";

type LocalCommand = 'clear' | 'privacy' | 'close-privacy';

function localCommand(value: string): LocalCommand | undefined {
  // Exact commands only: normal portfolio questions still go through the existing API.
  const command = value.trim().toLowerCase().replace(/[.!?]+$/, '').trim().replace(/\s+/g, ' ');
  if (['clear conversation', 'clear chat', '/clear'].includes(command)) return 'clear';
  if (['privacy', 'privacy section', 'show privacy', 'open privacy', '/privacy'].includes(command)) return 'privacy';
  if (['close privacy', 'hide privacy', '/privacy close'].includes(command)) return 'close-privacy';
  return undefined;
}

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [DotCompanion],
  templateUrl: './chatbot.html',
  styleUrl: './chatbot.css',
})
export class Chatbot implements OnDestroy {
  private readonly api = inject(ChatApi);
  private readonly store = inject(PortfolioStore);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly projectsStatus$ = toObservable(this.store.projects.status);
  private readonly document = inject(DOCUMENT);
  @ViewChild('panel', { static: true }) private panel!: ElementRef<HTMLDialogElement>;
  @ViewChild('launcher', { static: true }) private launcher!: ElementRef<HTMLButtonElement>;
  @ViewChild('question', { static: true }) private question!: ElementRef<HTMLTextAreaElement>;
  @ViewChild('transcript', { static: true }) private transcript!: ElementRef<HTMLElement>;

  @ViewChild('privacy', { static: true }) private privacy!: ElementRef<HTMLDetailsElement>;

  readonly isOpen = signal(false);
  readonly launcherHovered = signal(false);
  readonly motionPaused = signal(false);
  readonly localNotice = signal('');
  readonly draft = signal('');
  readonly turns = signal<readonly ChatTurn[]>([]);
  readonly pending = signal(false);
  readonly cooldown = signal(false);
  readonly retrySeconds = signal(0);
  readonly canSend = computed(() => {
    const text = this.draft().trim();
    return !!text && text.length <= 500 &&
      (!!localCommand(text) || (!this.pending() && !this.cooldown()));
  });
  readonly dotMood = computed<DotMood>(() => {
    if (this.pending()) return 'thinking';
    return this.turns().at(-1)?.reply?.status === 'answered' ? 'happy' : 'idle';
  });
  readonly suggestions = [
    { label: 'Explore software projects', question: 'What are Dhanush’s software projects?' },
    { label: 'Discover technical skills', question: 'Which technologies does Dhanush use?' },
    { label: 'Professional experience', question: 'What is Dhanush’s professional experience?' },
  ];

  readonly composerRows = computed(() => Math.min(3, this.draft().split('\n').length));

  private subscription?: Subscription;
  private timer?: ReturnType<typeof setTimeout>;
  private scrollFrame?: number;
  private animation?: gsap.core.Tween;
  private motionVersion = 0;
  private sequence = 0;
  private destroyed = false;
  private composing = false;
  private navigationSequence = 0;

  open(): void {
    if (this.isOpen()) return;
    this.launcherHovered.set(false);
    this.panel.nativeElement.showModal();
    this.isOpen.set(true);
    this.question.nativeElement.focus();
    void this.animate(true);
    this.scrollToLatest();
  }

  close(instant = false): void {
    if (!this.isOpen()) return;
    if (instant || prefersReducedMotion()) {
      this.finishClose();
    } else {
      void this.animate(false);
    }
  }

  onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  restoreFocus(): void {
    const wasOpen = this.isOpen();
    this.isOpen.set(false);
    this.composing = false;
    this.launcherHovered.set(false);
    // A native close event can arrive after the explicit close. Do not steal
    // focus back from the newly navigated source section.
    if (wasOpen) this.launcher.nativeElement.focus({ preventScroll: true });
  }

  private finishClose(): void {
    this.motionVersion++;
    this.animation?.kill();
    this.animation = undefined;
    if (this.panel.nativeElement.open) this.panel.nativeElement.close();
    this.restoreFocus();
  }

  private async animate(entering: boolean): Promise<void> {
    const version = ++this.motionVersion;
    this.animation?.kill();
    if (prefersReducedMotion()) {
      if (!entering) this.finishClose();
      return;
    }
    try {
      const { gsap } = await import('gsap');
      if (this.destroyed || version !== this.motionVersion) return;
      if (prefersReducedMotion()) {
        if (!entering) this.finishClose();
        return;
      }
      const panel = this.panel.nativeElement;
      this.animation = entering
        ? gsap.fromTo(panel, { y: 12, opacity: .65 }, {
            y: 0, opacity: 1, duration: MOTION_DURATION.fast,
            ease: MOTION_EASE.entrance, clearProps: 'opacity,transform',
          })
        : gsap.to(panel, {
            y: 10, opacity: .65, duration: MOTION_DURATION.fast,
            clearProps: 'opacity,transform', onComplete: () => {
              if (version === this.motionVersion) this.finishClose();
            },
          });
    } catch {
      if (!entering && version === this.motionVersion && !this.destroyed) this.finishClose();
    }
  }

  updateDraft(event: Event): void {
    this.draft.set((event.target as HTMLTextAreaElement).value);
  }

  submit(event?: Event): void {
    event?.preventDefault();
    if (!this.composing && this.canSend()) this.send(this.draft());
  }

  onQuestionKey(event: KeyboardEvent): void {
    // Shift+Enter preserves native multiline editing. During IME composition,
    // Enter must commit the composed character rather than submitting a question.
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing ||
        this.composing || event.keyCode === 229) return;
    event.preventDefault();
    if (!event.repeat) this.submit();
  }

  onCompositionStart(): void {
    this.composing = true;
  }

  onCompositionEnd(event: Event): void {
    this.composing = false;
    this.updateDraft(event);
  }

  toggleMotion(): void {
    this.motionPaused.update(paused => !paused);
  }

  displayAnswer(reply: ChatReply): string {
    // Presentation-only alias for the known, source-free service greeting.
    // Never rewrite factual answers or change the stored API response.
    if (reply.status === 'answered' && !reply.sources.length && reply.action === null &&
        reply.answer === SERVICE_GREETING) {
      return reply.answer.replace("I am DSN's portfolio assistant.", "I am DOT, Dhanush's portfolio assistant.");
    }
    return reply.answer;
  }

  send(text: string): void {
    const question = text.trim();
    if (!question || question.length > 500) return;
    const command = localCommand(question);
    if (command === 'clear') {
      this.clear();
      return;
    }
    if (command === 'privacy' || command === 'close-privacy') {
      const details = this.privacy.nativeElement;
      details.open = command === 'privacy';
      this.draft.set('');
      this.localNotice.set(details.open ? 'Privacy information opened.' : 'Privacy information closed.');
      if (details.open) details.querySelector('summary')?.focus();
      else this.question.nativeElement.focus();
      return;
    }
    if (this.pending() || this.cooldown()) return;
    this.localNotice.set('');
    const previous = this.turns().filter(turn => turn.reply?.status === 'answered')
      .slice(-2).map(turn => turn.request.question.slice(0, 250));
    const turn: ChatTurn = { id: ++this.sequence, request: { question, previous_questions: previous, needs_contact: false } };
    this.turns.update(turns => [...turns, turn].slice(-MAX_TURNS));
    this.draft.set('');
    this.execute(turn);
  }

  retry(id: number): void {
    if (this.pending() || this.cooldown()) return;
    const last = this.turns().at(-1);
    if (!last || last.id !== id || !last.error) return;
    this.execute(last);
  }

  private execute(turn: ChatTurn): void {
    this.pending.set(true);
    this.replace(turn.id, { id: turn.id, request: turn.request });
    this.scrollToLatest();
    this.subscription = this.api.ask(turn.request).subscribe({
      next: reply => {
        this.replace(turn.id, { id: turn.id, request: turn.request, reply });
        if (reply.status === 'rate_limited') this.startCooldown(60);
        this.pending.set(false);
        this.scrollToLatest();
      },
      error: error => {
        const failure = chatFailure(error);
        this.replace(turn.id, { id: turn.id, request: turn.request, error: failure.message });
        this.startCooldown(failure.retrySeconds);
        this.pending.set(false);
        this.scrollToLatest();
      },
    });
  }

  private replace(id: number, next: ChatTurn): void {
    this.turns.update(turns => turns.map(turn => turn.id === id ? next : turn));
  }

  private startCooldown(seconds: number): void {
    if (!seconds) return;
    clearTimeout(this.timer);
    this.retrySeconds.set(seconds);
    this.cooldown.set(true);
    this.timer = setTimeout(() => {
      this.cooldown.set(false);
      this.retrySeconds.set(0);
    }, seconds * 1000);
  }

  clear(): void {
    // Abandon the client subscription, but do not reset server quota/cooldown.
    this.subscription?.unsubscribe();
    this.pending.set(false);
    this.turns.set([]);
    this.composing = false;
    this.draft.set('');
    this.privacy.nativeElement.open = false;
    this.localNotice.set('Conversation cleared.');
    this.question.nativeElement.focus();
    this.scrollToLatest();
  }

  citationTarget(source: ChatSource): CitationDestination {
    switch (source.section) {
      case 'education': return { commands: ['/education'] };
      case 'certifications': return { commands: ['/certifications'] };
      case 'experience': return { commands: ['/'], fragment: 'experience' };
      case 'skills': return { commands: ['/'], fragment: 'toolkit' };
      case 'profile': return { commands: ['/'], fragment: 'about' };
      case 'projects': {
        const project = this.store.projects.data()?.find(item => item.id === source.source_id);
        return project
          ? { commands: ['/work', projectGroup(project.category), project.id] }
          : { commands: ['/'], fragment: 'work' };
      }
      default: return { commands: ['/'], fragment: 'work' };
    }
  }

  citationHref(source: ChatSource): string {
    return this.destinationHref(this.citationTarget(source));
  }

  contactHref(): string {
    return this.destinationHref({ commands: ['/'], fragment: 'contact' });
  }

  private destinationHref(target: CitationDestination): string {
    return this.location.prepareExternalUrl(this.router.serializeUrl(
      this.router.createUrlTree(target.commands, { fragment: target.fragment }),
    ));
  }

  async followCitation(event: MouseEvent, source: ChatSource): Promise<void> {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    const sequence = ++this.navigationSequence;

    // A visitor may open DOT directly on Education or Certifications before
    // the projects cache is initialized. Resolve from the existing public API.
    if (source.section === 'projects' && this.store.projects.status() !== 'ready') {
      this.store.projects.ensure();
      if (this.store.projects.status() === 'loading') {
        try {
          await firstValueFrom(this.projectsStatus$.pipe(
            filter(status => status === 'ready' || status === 'error'),
            timeout(16000),
          ));
        } catch {
          // A failed lookup falls back to the verified Work section.
        }
      }
    }
    if (!this.destroyed && sequence === this.navigationSequence) {
      await this.navigateToDestination(this.citationTarget(source), sequence);
    }
  }

  async followContact(event: MouseEvent): Promise<void> {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    await this.navigateToDestination(
      { commands: ['/'], fragment: 'contact' }, ++this.navigationSequence,
    );
  }

  private async navigateToDestination(target: CitationDestination, sequence: number): Promise<void> {
    this.close(true);
    try {
      const tree = this.router.createUrlTree(target.commands, { fragment: target.fragment });
      const url = this.router.serializeUrl(tree);
      // A repeated click on the same fragment is a scroll action, not a new route.
      const completed = this.router.url === url || await this.router.navigateByUrl(tree);
      if (!completed || this.destroyed || sequence !== this.navigationSequence) return;

      if (target.fragment) {
        // Wait until the routed homepage has rendered. This also covers the
        // Toolkit and Experience sections absent from the header's navigation list.
        const scroll = (): void => {
          if (this.destroyed || sequence !== this.navigationSequence || this.router.url !== url) return;
          const section = this.document.getElementById(target.fragment!);
          if (!section) return;
          section.scrollIntoView?.({ behavior: prefersReducedMotion() ? 'instant' : 'smooth', block: 'start' });
          if (!section.hasAttribute('tabindex')) section.tabIndex = -1;
          section.focus({ preventScroll: true });
        };
        const view = this.document.defaultView;
        if (view?.requestAnimationFrame) view.requestAnimationFrame(scroll);
        else scroll();
      }
    } catch {
      // A failed router transition must not leave an unhandled promise.
      if (!this.destroyed && sequence === this.navigationSequence) {
        this.open();
        this.localNotice.set('The portfolio source could not be opened. Please try again.');
      }
    }
  }

  private scrollToLatest(): void {
    const view = this.document.defaultView;
    if (!view?.requestAnimationFrame) return;
    if (this.scrollFrame !== undefined) view.cancelAnimationFrame(this.scrollFrame);
    this.scrollFrame = view.requestAnimationFrame(() => {
      this.scrollFrame = undefined;
      const log = this.transcript.nativeElement;
      log.scrollTop = log.scrollHeight;
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.motionVersion++;
    this.animation?.kill();
    this.subscription?.unsubscribe();
    clearTimeout(this.timer);
    if (this.scrollFrame !== undefined) this.document.defaultView?.cancelAnimationFrame(this.scrollFrame);
  }
}
