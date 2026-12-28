import { approvedLinks, safeEmail, safeHttps, safeResumePath, emailDraftUrl } from './public-profile';

describe('Public profile validation', () => {
  it('accepts valid HTTPS links', () => expect(safeHttps('https://example.com/profile')).toBe('https://example.com/profile'));
  it('rejects insecure, placeholder and credential-bearing URLs', () => {
    for (const url of ['http://example.com','javascript:alert(1)','YOUR_LINK','https://user:pass@example.com']) expect(safeHttps(url)).toBeNull();
  });
  it('filters invalid social links', () => expect(approvedLinks([{label:'Test',url:'#'}])).toEqual([]));
  it('accepts a valid email address', () => expect(safeEmail('test@example.com')).toBe('test@example.com'));
  it('rejects an injected email query', () => expect(safeEmail('test@example.com?subject=oops')).toBeNull());
  it('supports an approved local PDF path only', () => {
    expect(safeResumePath('/assets/resume/dsn.pdf')).toBe('/assets/resume/dsn.pdf');
    expect(safeResumePath('/assets/resume/../private.pdf')).toBeNull();
  });
  it('does not create an email link without a configured recipient', () => expect(emailDraftUrl(null,'Subject','Body')).toBeNull());
  it('encodes draft parameters', () => expect(emailDraftUrl('test@example.com','Hi & hello','Test?')).toBe('mailto:test@example.com?subject=Hi%20%26%20hello&body=Test%3F'));
});
