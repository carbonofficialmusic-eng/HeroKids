import { useQuery } from '@tanstack/react-query';
import { api } from './use-tv-data';

export interface TvFamilyOverview {
  date: string;
  completedToday: number;
  members: Array<{
    memberId: string; completedToday: number;
    totalPoints?: number; starsFound?: number; totalStars?: number;
  }>;
  goals: Array<{
    id: string; title: string;
    currentPoints: number; targetPoints: number; completed: boolean;
  }>;
}

export function useTvFamilyOverview(enabled: boolean) {
  return useQuery({
    queryKey: ['tv-family-overview'],
    queryFn: () => api<TvFamilyOverview>('/api/tv/family-overview'),
    enabled,
    refetchInterval: enabled ? 30000 : false,
    staleTime: 10000,
    retry: 1,
  });
}
