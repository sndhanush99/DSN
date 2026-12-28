import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Contact, OPEN_EMAIL_CLIENT } from './contact';
import { NavigationService } from '../../core/navigation/navigation.service';
import { PUBLIC_PROFILE, safeEmail } from '../../core/content/public-profile';

describe('Contact', () => {
  let fixture: ComponentFixture<Contact>;
  let component: Contact;
  let unregister: ReturnType<typeof vi.fn>;
  let openMail: ReturnType<typeof vi.fn>;
  let navigation: { registerSection: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    unregister = vi.fn();
    openMail = vi.fn();
    navigation = { registerSection: vi.fn(() => unregister) };
    await TestBed.configureTestingModule({
      imports: [Contact],
      providers: [
        { provide: NavigationService, useValue: navigation },
        { provide: OPEN_EMAIL_CLIENT, useValue: openMail },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(Contact);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('registers contact with the shared service', () => {
    expect(navigation.registerSection).toHaveBeenCalledWith('contact', fixture.nativeElement.querySelector('#contact'));
  });
  it('cleans up registration on destruction', () => {
    fixture.destroy();
    expect(unregister).toHaveBeenCalledOnce();
  });
  it('rejects invalid submissions without opening mail', () => {
    component.sendMessage();
    expect(openMail).not.toHaveBeenCalled();
    expect(component.form.controls.name.touched).toBe(true);
  });
  it('rejects whitespace-only messages', () => {
    component.form.setValue({ name: 'Test', email: 'test@example.com', message: '   ' });
    component.sendMessage();
    expect(component.form.invalid).toBe(true);
    expect(openMail).not.toHaveBeenCalled();
  });
  it('opens the configured recipient with the submitted name, email and message', () => {
    component.form.setValue({ name: 'Test & Friend', email: 'test@example.com', message: 'Hello? #DSN' });
    const recipient = safeEmail(PUBLIC_PROFILE.email);
    component.sendMessage();
    if (!recipient) {
      expect(openMail).not.toHaveBeenCalled();
      expect(component.status()).toContain('unavailable');
      return;
    }
    expect(openMail).toHaveBeenCalledOnce();
    const url = new URL(openMail.mock.calls[0][0]);
    expect(url.protocol).toBe('mailto:');
    expect(decodeURIComponent(url.pathname)).toBe(recipient);
    expect(url.searchParams.get('subject')).toBe('DSN portfolio enquiry');
    expect(url.searchParams.get('body')).toBe('Name: Test & Friend\r\nEmail: test@example.com\r\n\r\nHello? #DSN');
    expect(component.status()).not.toContain('Message sent');
  });
  it('clears status when the user edits the form', () => {
    component.sendMessage();
    expect(component.status()).not.toBe('');
    component.form.controls.message.setValue('Updated message');
    expect(component.status()).toBe('');
  });
  it('renders visible form labels and the Send Message action', () => {
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('label[for="contact-name"]')).not.toBeNull();
    expect(root.querySelector('label[for="contact-email"]')).not.toBeNull();
    expect(root.querySelector('label[for="contact-message"]')).not.toBeNull();
    expect(root.querySelector('button[type="submit"]')?.textContent).toContain('Send Message');
    expect(root.querySelector('#contact-draft')).toBeNull();
  });
  it('dispatches the mail action from the form submit event', () => {
    const send = vi.spyOn(component, 'sendMessage');
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(send).toHaveBeenCalledOnce();
  });
});
