import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

/** Local profile switch (same endpoint and cache handling as the dashboards). */
export function useFokusMemberSwitch() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const mutation = useMutation({
    mutationFn: async (params: { memberId: string | null; pinCode?: string }) => (await apiRequest("POST", "/api/family-members/switch", params)).json(),
    onSuccess: (data: any) => {
      if (data?.member) queryClient.setQueryData(["/api/family-members/current"], data.member);
      ["/api/family-members/current", "/api/family-members", "/api/tasks", "/api/skins", "/api/stars", "/api/reward-redemptions", "/api/rewards"]
        .forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
      navigate(data?.member?.role === "child" ? "/kid-dashboard" : "/dashboard");
      requestAnimationFrame(() => requestAnimationFrame(() => setOpen(false)));
    },
    onError: (error: any) => toast({ title: t("toast.failedSwitchMember"), description: error?.message || t("toast.unableSwitchMember"), variant: "destructive" }),
  });
  return { open, setOpen, switchTo: mutation.mutate, isPending: mutation.isPending };
}
