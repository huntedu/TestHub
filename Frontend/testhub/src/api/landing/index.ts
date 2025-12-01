import { api } from '@/api/client';
import type {
    LandingOverviewReponse
}from './types';

export async function getLandingOverview(): Promise<LandingOverviewReponse> {
  const { data } = await api.get('/public/landing/overview');
  return data;
}