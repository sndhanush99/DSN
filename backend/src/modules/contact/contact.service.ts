import { AppError } from '../../utils/app-error.js';
import type { ContactAccepted, ContactRequest } from './contact.schema.js';
import type { ContactProvider } from './contact.provider.js';

export class ContactService {
  private readonly provider: ContactProvider | undefined;

  constructor(provider?: ContactProvider) {
    this.provider = provider;
  }

  async submit(input: ContactRequest): Promise<ContactAccepted> {
    if (!this.provider) {
      throw new AppError(503, 'CONTACT_DISABLED', 'Online contact delivery is not configured');
    }
    const result = await this.provider.send({
      name: input.name,
      email: input.email,
      message: input.message
    });
    return { status: 'accepted', messageId: result.id };
  }
}
