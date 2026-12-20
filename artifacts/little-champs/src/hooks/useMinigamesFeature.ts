import { useQuery } from "@tanstack/react-query";
import { getDevHeaders } from "@/lib/queryClient";

export interface PublicFeatureFlags {
  review_prompt_enabled: boolean;
  minigames_enabled: boolean;
  adaptive_glass_enabled: boolean;
  kid_hub_enabled: boolean;
  kid_hub_v2_enabled: boolean;
}

export function useFeatureFlags() {
  return useQuery<PublicFeatureFlags>({
    queryKey: ["/api/feature-flags"],
    queryFn: async () => {
      const res = await fetch("/api/feature-flags", {
        credentials: "include",
        headers: getDevHeaders(),
      });
      if (!res.ok) {
        return {
          review_prompt_enabled: false,
          minigames_enabled: false,
          adaptive_glass_enabled: false,
          kid_hub_enabled: false,
          kid_hub_v2_enabled: false,
        };
      }
      const data = await res.json();
      return {
        review_prompt_enabled: data?.review_prompt_enabled === true,
        minigames_enabled: data?.minigames_enabled === true,
        adaptive_glass_enabled: data?.adaptive_glass_enabled === true,
        kid_hub_enabled: data?.kid_hub_enabled === true,
        kid_hub_v2_enabled: data?.kid_hub_v2_enabled === true,
      };
    },
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
}

export function useMinigamesVisibility(options: {
  fokusActive: boolean;
  familyMinigamesEnabled?: boolean | null;
}) {
  const { data, isLoading } = useFeatureFlags();
  const adminEnabled = data?.minigames_enabled === true;
  const visible =
    adminEnabled &&
    !options.fokusActive &&
    options.familyMinigamesEnabled === true;
  return {
    adminEnabled,
    visible,
    isLoading,
  };
}
