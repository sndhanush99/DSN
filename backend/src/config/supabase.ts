import { createClient } from '@supabase/supabase-js';
import type { AppConfig } from './env.js';
import {
  StaticPortfolioRepository, type PortfolioRepository
} from '../modules/portfolio/portfolio.repository.js';
import { SupabasePortfolioRepository } from '../modules/portfolio/portfolio.supabase.repository.js';

// Runtime composition root: exactly one repository per server instance.
export function createPortfolioRepository(config: AppConfig): PortfolioRepository {
  if (config.PORTFOLIO_DATA_SOURCE === 'static') {
    if (config.NODE_ENV === 'production') {
      throw new Error('Production requires PORTFOLIO_DATA_SOURCE=supabase');
    }
    return new StaticPortfolioRepository();
  }

  const url = config.SUPABASE_URL;
  const key = config.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    throw new Error('Invalid Supabase configuration');
  }

  const client = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false
    }
  });

  return new SupabasePortfolioRepository(client);
}
