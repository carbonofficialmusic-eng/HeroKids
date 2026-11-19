import { useEffect, useRef, useCallback } from "react";
import { queryClient } from "@/lib/queryClient";
import confetti from "canvas-confetti";
import { toast } from "@/hooks/use-toast";

const DEV_TOKEN_KEY = "__hk_dev_token";

interface UseWebSocketOptions {
  onGoalCompleted?: (goalId: number, goalTitle: string) => void;
}

export function useWebSocket(familyName: string | null, mobileToken?: string, options?: UseWebSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const generationRef = useRef(0);
  const onGoalCompletedRef = useRef(options?.onGoalCompleted);
  onGoalCompletedRef.current = options?.onGoalCompleted;

  const connect = useCallback((generation: number, isReconnect = false) => {
    if (!familyName || generation !== generationRef.current) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (generation !== generationRef.current) {
          ws.close();
          return;
        }
        console.log("WebSocket connected");
        const joinMsg: Record<string, string> = { type: "join_family", familyName };
        if (mobileToken) {
          joinMsg.token = mobileToken;
        }
        if (import.meta.env.DEV) {
          const devToken = localStorage.getItem(DEV_TOKEN_KEY);
          if (devToken) joinMsg.devToken = devToken;
        }
        ws.send(JSON.stringify(joinMsg));

        // Initial page queries already fetch their own data. Reconcile only
        // after a real disconnect, avoiding a second full request burst on mount.
        if (isReconnect) {
          queryClient.refetchQueries({ type: "active" });
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          switch (data.type) {
            case "subscription-updated":
              // A webhook may activate a purchase while the dashboard is open.
              queryClient.invalidateQueries({ queryKey: ["/api/families/current"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
              break;

            case "factory_reset":
              // A factory reset replaces virtually all family/game state.
              // Remove every cached response and reload so other connected
              // devices cannot continue displaying pre-reset stars or skins.
              queryClient.clear();
              localStorage.removeItem("herokids_seen_paywall");
              localStorage.removeItem("herokids_seen_member_onboarding");
              window.location.replace("/");
              break;

            case "task_created":
            case "task_updated":
              queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
              // Invalidate tasks and pending count
              queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
              queryClient.invalidateQueries({ queryKey: ["/api/tasks/pending-count"] });
              queryClient.invalidateQueries({ queryKey: ["/api/tasks/completions/pending"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
              break;

            case "task_deleted":
              // Remove it synchronously so every connected client updates before
              // the reconciliation request completes.
              if (data.taskId) {
                queryClient.setQueryData<Array<{ id: string }>>(
                  ["/api/tasks"],
                  (current) => current?.filter((task) => task.id !== data.taskId) ?? []
                );
              }
              queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
              queryClient.invalidateQueries({ queryKey: ["/api/tasks/pending-count"] });
              queryClient.invalidateQueries({ queryKey: ["/api/tasks/completions/pending"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
              break;

            case "task_completed":
            case "task_daily_progress":
            case "task_completion_pending":
            case "task_completion_approved":
            case "task_completion_rejected":
              // Invalidate tasks, pending count, pending completions list, family members, and skins
              queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
              queryClient.invalidateQueries({ queryKey: ["/api/tasks/pending-count"] });
              queryClient.invalidateQueries({ queryKey: ["/api/tasks/completions/pending"] }); // Approvals list
              queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
              queryClient.invalidateQueries({ queryKey: ["/api/device-link/session"] }); // For device-linked users
              queryClient.invalidateQueries({ queryKey: ["/api/skins"] });
              break;

            case "reward_created":
            case "reward_updated":
            case "reward_deleted":
              queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
              break;

            case "reward_request_created":
            case "reward_request_updated":
              queryClient.invalidateQueries({ queryKey: ["/api/reward-requests"] });
              break;

            case "reward_redeemed":
            case "redemption_updated":
              // Invalidate family members (points changed) and reward redemptions
              queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
              queryClient.invalidateQueries({ queryKey: ["/api/device-link/session"] }); // For device-linked users
              queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions"] });
              queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions/pending-count"] });
              queryClient.invalidateQueries({ queryKey: ["/api/rewards"] }); // One-time rewards get deactivated on redeem
              break;

            case "member_joined":
            case "member_updated":
            case "member_deleted":
              queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members/real"] });
              queryClient.invalidateQueries({ queryKey: ["/api/device-link/session"] }); // For device-linked users
              break;

            case "settings_updated":
              // Invalidate family settings and current family data
              queryClient.invalidateQueries({ queryKey: ["/api/families/settings"] });
              queryClient.invalidateQueries({ queryKey: ["/api/families/current"] });
              break;

            case "skin_changed":
              // Invalidate family members and current member to update backgrounds
              queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
              queryClient.invalidateQueries({ queryKey: ["/api/skins"] });
              break;

            case "legacy-finale-changed":
            case "legacy_finale_changed":
              queryClient.invalidateQueries({ queryKey: ["/api/legacy-finale"] });
              break;

            case "skin_discovered":
              // Invalidate skins and family members (for star discovery updates)
              queryClient.invalidateQueries({ queryKey: ["/api/legacy-finale"] });
              queryClient.invalidateQueries({ queryKey: ["/api/skins"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
              break;

            case "family-poll-changed":
            case "family_poll_changed":
              // Prefix match covers every member-scoped poll cache.
              queryClient.invalidateQueries({ queryKey: ["/api/family-polls"] });
              break;

            case "chat_message":
              // Invalidate chat messages and unread count for instant badge update
              queryClient.invalidateQueries({ queryKey: ["/api/chat"] });
              queryClient.invalidateQueries({ queryKey: ["/api/chat/unread-count"] });
              break;

            case "achievement_earned":
              // Invalidate queries to refresh data
              queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
              queryClient.invalidateQueries({ queryKey: ["/api/achievements/awards"] });
              
              // Trigger confetti celebration
              {
                const duration = 3000;
                const animationEnd = Date.now() + duration;
                const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };
                const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

                const interval: any = setInterval(() => {
                  const timeLeft = animationEnd - Date.now();

                  if (timeLeft <= 0) {
                    return clearInterval(interval);
                  }

                  const particleCount = 50 * (timeLeft / duration);
                  
                  confetti({
                    ...defaults,
                    particleCount,
                    origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
                  });
                  confetti({
                    ...defaults,
                    particleCount,
                    origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
                  });
                }, 250);
                
                // Show toast notification for achievement
                toast({
                  title: `🏆 ${data.achievementTitle}`,
                  description: data.bonusPoints > 0 
                    ? `${data.memberName} hat +${data.bonusPoints} Bonuspunkte verdient!`
                    : `Herzlichen Glückwunsch, ${data.memberName}!`,
                  duration: 6000,
                });
              }
              break;

            case "achievement_created":
            case "achievement_updated":
            case "achievement_deleted":
              queryClient.invalidateQueries({ queryKey: ["/api/achievements"] });
              break;

            case "family-goal-created":
            case "family-goal-updated":
            case "family-goal-deleted":
            case "family-goal-contribution":
              // Invalidate family goals and family members (points changed)
              queryClient.invalidateQueries({ queryKey: ["/api/family-goals"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
              break;

            case "family-goal-completed":
              // Goal completed - show confetti celebration!
              queryClient.invalidateQueries({ queryKey: ["/api/family-goals"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
              
              {
                const duration = 3000;
                const animationEnd = Date.now() + duration;
                const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };
                const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

                const interval: any = setInterval(() => {
                  const timeLeft = animationEnd - Date.now();

                  if (timeLeft <= 0) {
                    return clearInterval(interval);
                  }

                  const particleCount = 50 * (timeLeft / duration);
                  
                  confetti({
                    ...defaults,
                    particleCount,
                    origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
                  });
                  confetti({
                    ...defaults,
                    particleCount,
                    origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
                  });
                }, 250);

                // Notify dashboard so it can show the celebration modal
                onGoalCompletedRef.current?.(data.goalId, data.goalTitle ?? '');
              }
              break;

            case "shopping_item_toggled":
            case "shopping_list_completed":
              // Force-refetch shopping items immediately for the specific task (push-triggered, not stale-time)
              if (data.taskId) {
                queryClient.refetchQueries({ queryKey: ["/api/tasks", data.taskId, "shopping-items"] });
              }
              queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
              break;

            case "pinboard_update":
              queryClient.invalidateQueries({ queryKey: ["/api/pinboard"] });
              break;

            case "notification_update":
              // Invalidate notification queries for real-time updates
              queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
              queryClient.invalidateQueries({ queryKey: ["/api/notifications/unread-count"] });
              break;

            case "reward_sharing_started":
            case "reward_sharing_joined":
            case "reward_sharing_finalized":
            case "reward_sharing_cancelled":
              // Invalidate shared rewards and redemptions for real-time updates
              queryClient.invalidateQueries({ queryKey: ["/api/rewards/shared"] });
              queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions"] });
              queryClient.invalidateQueries({ queryKey: ["/api/reward-redemptions/pending-count"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
              queryClient.invalidateQueries({ queryKey: ["/api/family-members/current"] });
              queryClient.invalidateQueries({ queryKey: ["/api/device-link/session"] }); // For device-linked users
              break;

            default:
              console.log("Unknown WebSocket message type:", data.type);
          }
        } catch (error) {
          console.error("Error parsing WebSocket message:", error);
        }
      };

      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
      };

      ws.onclose = () => {
        if (wsRef.current === ws) wsRef.current = null;
        // A closed socket from an unmounted page or previous member must never
        // schedule a replacement after the effect has cleaned up.
        if (generation !== generationRef.current) return;
        console.log("WebSocket disconnected, reconnecting in 3s...");
        
        // Attempt to reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          connect(generation, true);
        }, 3000);
      };
    } catch (error) {
      console.error("Error creating WebSocket connection:", error);
    }
  }, [familyName, mobileToken]);

  useEffect(() => {
    const generation = ++generationRef.current;
    connect(generation);

    return () => {
      ++generationRef.current;
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      if (wsRef.current) {
        const socket = wsRef.current;
        wsRef.current = null;
        socket.close();
      }
    };
  }, [connect]);

  return wsRef;
}
