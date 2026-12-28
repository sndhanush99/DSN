import { DOCUMENT } from '@angular/common';
import { AfterViewInit, Component, ElementRef, InjectionToken, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationService } from '../../core/navigation/navigation.service';
import { PUBLIC_PROFILE, approvedLinks, safeEmail, emailDraftUrl } from '../../core/content/public-profile';

export const OPEN_EMAIL_CLIENT = new InjectionToken<(url: string) => void>('Open email client', {
  providedIn: 'root',
  factory: () => {
    const document = inject(DOCUMENT);
    return (url: string) => {
      const view = document.defaultView;
      if (!view) throw new Error('Email client unavailable');
      view.location.href = url;
    };
  },
});

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact implements AfterViewInit, OnDestroy {
  @ViewChild('contactSection') private section!: ElementRef<HTMLElement>;
  private readonly navigation = inject(NavigationService);
  private readonly openEmailClient = inject(OPEN_EMAIL_CLIENT);
  private readonly fb = inject(NonNullableFormBuilder);
  private unregisterSection?: () => void;

  readonly email = safeEmail(PUBLIC_PROFILE.email);
  readonly emailLink = this.email ? 'mailto:' + encodeURIComponent(this.email).replace('%40', '@') : null;
  readonly links = approvedLinks(PUBLIC_PROFILE.socialLinks);
  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    message: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(1500)]],
  });
  readonly status = signal('');

  constructor() {
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.status.set(''));
  }

  ngAfterViewInit(): void {
    this.unregisterSection = this.navigation.registerSection('contact', this.section.nativeElement);
  }

  sendMessage(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.status.set('Please correct the highlighted fields.');
      return;
    }
    const { name, email, message } = this.form.getRawValue();
    const body = ['Name: ' + name.trim(), 'Email: ' + email.trim(), '', message.trim()]
      .join('\r\n');
    const url = emailDraftUrl(this.email, 'DSN portfolio enquiry', body);
    if (!url) {
      this.status.set('Email contact is currently unavailable.');
      return;
    }

    try {
      // Synchronous navigation preserves the user's submit gesture.
      this.openEmailClient(url);
      this.status.set('Complete sending in your email app. If it did not open, use the email address shown here.');
    } catch {
      this.status.set('Could not open your email app. Use the email address shown here.');
    }
  }

  ngOnDestroy(): void {
    this.unregisterSection?.();
  }
}
