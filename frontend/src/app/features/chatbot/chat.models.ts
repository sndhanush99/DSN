export type ChatStatus = 'answered' | 'insufficient_context' | 'contact' | 'blocked' | 'unavailable' | 'rate_limited';
export interface ChatRequest {
  readonly question: string;
  readonly previous_questions: readonly string[];
  readonly needs_contact: boolean;
}
export interface ChatSource {
  readonly citation: number;
  readonly source_table: 'profiles' | 'profile_identities' | 'projects' | 'skills' | 'timeline_entries';
  readonly source_id: string;
  readonly section: 'profile' | 'projects' | 'skills' | 'experience' | 'education' | 'certifications';
  readonly title: string;
  readonly excerpt: string;
}
export interface ChatReply {
  readonly status: ChatStatus;
  readonly answer: string;
  readonly sources: readonly ChatSource[];
  readonly action: { readonly type: 'contact_section'; readonly target: 'contact'; readonly label: string } | null;
}
