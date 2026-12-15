import { useForm } from "react-hook-form";
import { zod4Resolver } from "@/lib/zod4-resolver";
import { insertTaskSchema, type Task, type FamilyMember } from "@shared/schema";
import { z } from "zod/v4";
import { useEffect, useState, useRef, useMemo } from "react";
import { scrollFieldIntoView } from "@/lib/keyboard-scroll";
import { useTranslation } from "react-i18next";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Sparkles, RotateCcw, CalendarIcon, X, Lock, Plus, ShoppingCart, Check, ChevronUp, ChevronDown, Pin } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest, getDevHeaders } from "@/lib/queryClient";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format, parse, type Locale } from "date-fns";
import { de, enUS, fr, es, ja, zhCN, ko, sv } from "date-fns/locale";
import { getAvatarUrl } from "@/lib/skins";

const dateFnsLocales: Record<string, Locale> = {
  de, en: enUS, fr, es, ja, zh: zhCN, ko, sv,
};

const taskFormSchema = insertTaskSchema.extend({
  recurrenceDays: z.number().int().min(1).max(365).optional(),
  maxCompletions: z.number().int().min(2).max(20).optional(),
  isSharedTask: z.boolean().optional(),
  sharedMemberIds: z.array(z.string()).optional(),
  dueDate: z.string().optional().nullable(),
  dueTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().nullable(),
  durationMinutes: z.number().int().min(1).max(1440).optional().nullable(),
  dailyTarget: z.number().int().min(1).max(3).default(1),
});

type TaskFormData = z.infer<typeof taskFormSchema>;

interface TaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: TaskFormData) => void;
  isSubmitting?: boolean;
  familyName: string;
  createdBy: string;
  editingTask?: Task | null;
  familyMembers?: (FamilyMember & { isOverLimit?: boolean })[];
  subscriptionTier?: string;
  trialEndsAt?: string | null;
  categoryNames?: { household?: string; school?: string; selfCare?: string; other?: string } | null;
  calendarDetailsReadOnly?: boolean;
}

// Emoji categories for task icons (4 categories, 3 emojis each)
const emojiCategories = {
  household: {
    label: "tasks.emojiCategory.household",
    emojis: ["🧹", "🍽️", "🧺", "🧽"]
  },
  school: {
    label: "tasks.emojiCategory.school",
    emojis: ["📚", "✏️", "🎒", "🧮"]
  },
  selfCare: {
    label: "tasks.emojiCategory.selfCare",
    emojis: ["🦷", "🛏️", "👕", "🧼"]
  },
  other: {
    label: "tasks.emojiCategory.other",
    emojis: ["⭐", "🎯", "🛒", "🎨"]
  }
};
type EmojiCategoryKey = keyof typeof emojiCategories;


export function TaskDialog({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting = false,
  familyName,
  createdBy,
  editingTask,
  familyMembers = [],
  subscriptionTier = "free",
  trialEndsAt,
  categoryNames,
  calendarDetailsReadOnly = false,
}: TaskDialogProps) {
  const isOnTrial = !!(trialEndsAt && new Date(trialEndsAt) > new Date());
  const canAssignMembers = subscriptionTier !== "free" || isOnTrial;
  const canUseDailyMultiTask = subscriptionTier !== "free" || isOnTrial;
  const canUseShoppingList = subscriptionTier !== "free" || isOnTrial;
  const canUsePhotoProof = subscriptionTier !== "free" || isOnTrial;
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showResetDialog, setShowResetDialog] = useState(false);
  
  // Calculate total number of family members (parents + children)
  const totalMemberCount = useMemo(() => {
    return familyMembers.length;
  }, [familyMembers]);
  
  // Predefined task templates
  const taskTemplates = [
    {
      id: "clean-room",
      title: t('taskTemplates.cleanRoom.title'),
      description: t('taskTemplates.cleanRoom.description'),
      points: 30,
      iconEmoji: "🧹",
      requiresProof: true,
    },
    {
      id: "homework",
      title: t('taskTemplates.homework.title'),
      description: t('taskTemplates.homework.description'),
      points: 40,
      iconEmoji: "📚",
      requiresProof: false,
      recurrence: "weekdays" as const,
    },
    {
      id: "brush-teeth",
      title: t('taskTemplates.brushTeeth.title'),
      description: t('taskTemplates.brushTeeth.description'),
      points: 10,
      iconEmoji: "🦷",
      requiresProof: false,
      recurrence: "daily" as const,
      dailyTarget: 2,
    },
    {
      id: "shopping-list",
      title: t('taskTemplates.shoppingList.title'),
      description: "",
      points: 20,
      iconEmoji: "🛒",
      requiresProof: false,
      isShoppingList: true,
    },
    {
      id: "tidy-desk",
      title: t('taskTemplates.tidyDesk.title'),
      description: t('taskTemplates.tidyDesk.description'),
      points: 20,
      iconEmoji: "🧽",
      requiresProof: false,
      recurrence: "weekly" as const,
    },
    {
      id: "put-away-toys",
      title: t('taskTemplates.putAwayToys.title'),
      description: t('taskTemplates.putAwayToys.description'),
      points: 20,
      iconEmoji: "🧺",
      requiresProof: false,
      recurrence: "daily" as const,
      dailyTarget: 1,
    },
  ];
  
  // Track which recurrence mode is selected
  const [recurrenceMode, setRecurrenceMode] = useState<"standard" | "custom" | "immediate">("standard");
  
  // Shopping list state
  const [isImportant, setIsImportant] = useState(false);
  const [isShoppingList, setIsShoppingList] = useState(false);
  const [shoppingItems, setShoppingItems] = useState<{ text: string }[]>([]);
  const [newItemText, setNewItemText] = useState("");
  const shoppingItemInputRef = useRef<HTMLInputElement>(null);
  // Ref to avoid overwriting user edits with stale query re-fetches
  const shoppingItemsInitialized = useRef(false);

  const addShoppingItem = () => {
    const text = newItemText.trim();
    if (!text) return;

    setShoppingItems(prev => [...prev, { text }]);
    setNewItemText("");

    // Keep mobile keyboards open and place the cursor back into the emptied
    // field so the next product can be entered immediately.
    shoppingItemInputRef.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (!shoppingItemInputRef.current) return;
      shoppingItemInputRef.current.focus({ preventScroll: true });
      scrollFieldIntoView(shoppingItemInputRef.current);
    });
  };

  // Fetch existing shopping list items when editing a shopping-list task
  const { data: editingShoppingItems } = useQuery<any[]>({
    queryKey: ["/api/tasks", editingTask?.id, "shopping-items"],
    queryFn: async () => {
      const res = await fetch(`/api/tasks/${editingTask!.id}/shopping-items`, { headers: getDevHeaders() });
      if (!res.ok) throw new Error("Failed to fetch shopping items");
      return res.json();
    },
    enabled: !!(editingTask?.id && (editingTask as any).isShoppingList && open),
    staleTime: 0,
  });

  // State for assigned member selection
  const [selectedSharedMembers, setSelectedSharedMembers] = useState<string[]>([]);
  // A task assigned to multiple members can either track each person
  // independently or require every selected team member to contribute.
  // Existing shared tasks load as team tasks for backwards compatibility.
  const [assignmentMode, setAssignmentMode] = useState<"individual" | "team">("individual");
  const [showAllMembers, setShowAllMembers] = useState(false);
  const [activeCategory, setActiveCategory] = useState<EmojiCategoryKey>("household");
  
  // All family members can be assigned to shared tasks (parents and children)
  const allMembers = useMemo(() => {
    return familyMembers;
  }, [familyMembers]);

  useEffect(() => {
    if (open) {
      // Refresh the chooser when reopening it after members were paused or reactivated.
      queryClient.invalidateQueries({ queryKey: ["/api/family-members"] });
    }
  }, [open, queryClient]);

  useEffect(() => {
    if (!open || editingTask) return;
    // A member paused while a new task is being composed must not stay selected.
    setSelectedSharedMembers(ids => ids.filter(id =>
      allMembers.some(member => member.id === id && !member.isPaused && !member.isOverLimit)
    ));
  }, [open, editingTask, allMembers]);

  const visibleMembers = useMemo(() => {
    if (showAllMembers || allMembers.length <= 6) return allMembers;
    const selectedMembers = allMembers.filter((member) => selectedSharedMembers.includes(member.id));
    const unselectedMembers = allMembers.filter((member) => !selectedSharedMembers.includes(member.id));
    return [...selectedMembers, ...unselectedMembers].slice(0, Math.max(6, selectedMembers.length));
  }, [allMembers, selectedSharedMembers, showAllMembers]);
  
  const form = useForm<TaskFormData>({
    resolver: zod4Resolver(taskFormSchema),
    defaultValues: {
      familyName,
      createdBy,
      title: "",
      description: "",
      points: 10,
      recurrence: "none",
      recurrenceDays: undefined,
      status: "active",
      requiresProof: false,
      requiresApproval: true,
      iconEmoji: "🧹",
      maxCompletions: undefined,
      isSharedTask: false,
      sharedMemberIds: [],
      dueDate: undefined,
      dailyTarget: 1,
    },
  });
  const displayedPoints = form.watch("points");
  const selectedDueDate = form.watch("dueDate");
  const hasFixedAppointment = recurrenceMode === "standard"
    && form.watch("recurrence") === "none"
    && Boolean(selectedDueDate);

  // Reset form when dialog opens or editingTask changes
  useEffect(() => {
    if (open) {
      setShowAllMembers(false);
      const savedIcon = editingTask?.iconEmoji;
      const savedCategory = (Object.entries(emojiCategories).find(([, category]) =>
        category.emojis.includes(savedIcon || "")
      )?.[0] as EmojiCategoryKey | undefined) || "household";
      setActiveCategory(savedCategory);
      if (editingTask) {
        // Determine mode based on which field has a value
        if (editingTask.recurrence === "immediate") {
          setRecurrenceMode("immediate");
        } else if (editingTask.recurrenceDays) {
          setRecurrenceMode("custom");
        } else {
          setRecurrenceMode("standard");
        }
        
        form.reset({
          familyName: editingTask.familyName,
          createdBy: editingTask.createdBy,
          title: editingTask.title,
          description: editingTask.description || "",
          points: editingTask.points,
          recurrence: editingTask.recurrence,
          recurrenceDays: editingTask.recurrenceDays || undefined,
          status: editingTask.status,
          requiresProof: editingTask.requiresProof,
          requiresApproval: editingTask.requiresApproval ?? true,
          iconEmoji: editingTask.iconEmoji || "🧹",
          maxCompletions: undefined,
          isSharedTask: editingTask.isSharedTask || false,
          sharedMemberIds: editingTask.sharedMemberIds || [],
          dueDate: editingTask.dueDate || undefined,
          dueTime: editingTask.dueTime || undefined,
          durationMinutes: editingTask.durationMinutes || undefined,
          dailyTarget: editingTask.dailyTarget || 1,
        });
        // Sync assigned members state
        setSelectedSharedMembers(editingTask.sharedMemberIds || []);
         setAssignmentMode(editingTask.isSharedTask ? "team" : "individual");
        // Sync shopping list state — items loaded separately via editingShoppingItems query
        setIsImportant((editingTask as any).isImportant || false);
        setIsShoppingList((editingTask as any).isShoppingList || false);
        shoppingItemsInitialized.current = false; // Reset so the query effect can re-populate
        setShoppingItems([]);
        setNewItemText("");
      } else {
        setRecurrenceMode("standard");
        form.reset({
          familyName,
          createdBy,
          title: "",
          description: "",
          points: 10,
          recurrence: "none",
          recurrenceDays: undefined,
          status: "active",
          requiresProof: false,
          requiresApproval: true,
          iconEmoji: "🧹",
          maxCompletions: undefined,
          isSharedTask: false,
          sharedMemberIds: [],
          dueDate: undefined,
          dueTime: undefined,
          durationMinutes: undefined,
          dailyTarget: 1,
        });
        // Clear assigned members state
        setSelectedSharedMembers([]);
        setAssignmentMode("individual");
        // Clear important + shopping list state
        setIsImportant(false);
        setIsShoppingList(false);
        shoppingItemsInitialized.current = false;
        setShoppingItems([]);
        setNewItemText("");
      }
    }
  }, [open, editingTask, familyName, createdBy, totalMemberCount]);

  // When existing shopping items load (edit mode), initialize the items state once
  useEffect(() => {
    if (
      open &&
      editingTask &&
      (editingTask as any).isShoppingList &&
      editingShoppingItems !== undefined &&
      !shoppingItemsInitialized.current
    ) {
      shoppingItemsInitialized.current = true;
      // Only load unchecked items for editing — checked items are "in progress" and must not be re-submitted
      setShoppingItems(
        editingShoppingItems
          .filter((item: any) => !item.completedAt)
          .map((item: any) => ({ text: item.text }))
      );
    }
  }, [open, editingTask, editingShoppingItems]);

  const updateItemsMutation = useMutation({
    mutationFn: async (items: { text: string; sortOrder: number }[]) => {
      const res = await apiRequest("PATCH", `/api/tasks/${editingTask!.id}/shopping-items`, { items });
      return res.json();
    },
  });

  const handleSubmit = async (data: TaskFormData) => {
    const submitData: any = { ...data };
    if (recurrenceMode === "immediate") {
      submitData.recurrence = "immediate";
      submitData.recurrenceDays = undefined;
      submitData.requiresApproval = true;
      submitData.dueDate = null;
      submitData.dueTime = null;
      submitData.durationMinutes = null;
    } else if (recurrenceMode === "standard") {
      submitData.recurrenceDays = undefined;
      if (submitData.recurrence !== "none") {
        submitData.dueDate = null;
        submitData.dueTime = null;
        submitData.durationMinutes = null;
      }
    } else {
      submitData.recurrence = "none";
      submitData.dueDate = null;
      submitData.dueTime = null;
      submitData.durationMinutes = null;
    }
    if (!submitData.dueDate) {
      submitData.dueTime = null;
      submitData.durationMinutes = null;
    }
    if (submitData.recurrence !== "daily") submitData.dailyTarget = 1;
    
    // Keep the selected members for both modes. `isSharedTask` is the mode
    // discriminator: only a multi-member team task uses the legacy shared
    // completion semantics. A zero/one-member assignment is always individual.
    // Preserve an unchanged historical assignment when editing other task
    // fields; newly selected members must always be active.
    const existingIds = editingTask?.sharedMemberIds || [];
    const unchangedAssignment = !!editingTask
      && selectedSharedMembers.length === existingIds.length
      && selectedSharedMembers.every(id => existingIds.includes(id))
      && (selectedSharedMembers.length < 2 || (assignmentMode === "team") === !!editingTask.isSharedTask);
    if (!unchangedAssignment && selectedSharedMembers.some(id => {
      const member = allMembers.find(member => member.id === id);
      return !member || member.isPaused || member.isOverLimit;
    })) {
      toast({
        title: t("settings.deactivated"),
        description: t("tasks.inactiveAssignmentHint", "Remove inactive members from the assignment before saving."),
        variant: "destructive",
      });
      return;
    }
    submitData.sharedMemberIds = selectedSharedMembers;
    submitData.isSharedTask = selectedSharedMembers.length >= 2 && assignmentMode === "team";
    
    submitData.maxCompletions = undefined;
    
    // Add shopping list data
    const canBeShoppingList = recurrenceMode === "standard" && submitData.recurrence === "none";
    const alreadyShoppingList = editingTask && (editingTask as any).isShoppingList;
    if (canBeShoppingList && isShoppingList && (shoppingItems.length > 0 || alreadyShoppingList)) {
      submitData.isShoppingList = true;
      if (alreadyShoppingList) {
        // Editing existing shopping list: update items via dedicated PATCH endpoint
        await updateItemsMutation.mutateAsync(
          shoppingItems.map((item, idx) => ({ text: item.text, sortOrder: idx }))
        );
        // Don't pass shoppingItems through PUT to avoid double-processing
        submitData.shoppingItems = undefined;
      } else {
        submitData.shoppingItems = shoppingItems.map((item, idx) => ({
          text: item.text,
          sortOrder: idx,
        }));
      }
    } else {
      submitData.isShoppingList = false;
      submitData.shoppingItems = [];
    }
    
    submitData.isImportant = isImportant;
    
    onSubmit(submitData);
  };
  
  const handleRecurrenceModeChange = (mode: "standard" | "custom" | "immediate") => {
    setRecurrenceMode(mode);
    if (mode === "immediate") {
      form.setValue("recurrence", "immediate");
      form.setValue("recurrenceDays", undefined);
      form.setValue("requiresApproval", true);
      form.setValue("dueDate", undefined);
      form.setValue("dueTime", undefined);
      form.setValue("durationMinutes", undefined);
    } else if (mode === "standard") {
      form.setValue("recurrenceDays", undefined);
      form.setValue("recurrence", "none");
    } else {
      form.setValue("recurrence", "none");
      form.setValue("recurrenceDays", undefined);
      form.setValue("dueDate", undefined);
      form.setValue("dueTime", undefined);
      form.setValue("durationMinutes", undefined);
    }
  };

  const applyTemplate = (template: typeof taskTemplates[0]) => {
    if ((template as any).isShoppingList && !canUseShoppingList) return;
    form.setValue("title", template.title);
    form.setValue("description", template.description);
    form.setValue("points", template.points);
    form.setValue("iconEmoji", template.iconEmoji);
    const templateCategory = (Object.entries(emojiCategories).find(([, category]) =>
      category.emojis.includes(template.iconEmoji)
    )?.[0] as EmojiCategoryKey | undefined);
    if (templateCategory) setActiveCategory(templateCategory);
    form.setValue("requiresProof", template.requiresProof && canUsePhotoProof);
    if ((template as any).recurrence) {
      form.setValue("recurrence", (template as any).recurrence);
    }
    if ((template as any).dailyTarget) {
      form.setValue("dailyTarget", canUseDailyMultiTask ? (template as any).dailyTarget : 1);
    }
    if ((template as any).isShoppingList) {
      setIsShoppingList(true);
    }
  };

  // Manual task reset mutation
  const resetTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      return await apiRequest("POST", `/api/tasks/${taskId}/reset`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      setShowResetDialog(false);
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: t('tasks.resetError'),
        description: error.message || t('tasks.resetErrorDesc'),
        variant: "destructive",
      });
    },
  });

  const handleResetClick = () => {
    if (editingTask) {
      resetTaskMutation.mutate(editingTask.id);
    }
  };

  // Check if task is recurring (for showing reset button)
  const isRecurringTask = editingTask && (
    editingTask.recurrence !== "none" || 
    (editingTask.recurrenceDays && editingTask.recurrenceDays > 0)
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`lc-task-dialog ${editingTask ? "is-editing" : "is-creating"} max-w-2xl overflow-hidden [&>button.absolute]:hidden`}
        data-testid="dialog-create-task"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="lc-task-dialog-header">
          <DialogTitle className="text-2xl font-accent">
            {editingTask ? t('tasks.editTask') : t('tasks.createTask')}
          </DialogTitle>
          <DialogDescription>
            {editingTask ? t('tasks.updateDetails') : t('tasks.setupNewTask')}
          </DialogDescription>
          {calendarDetailsReadOnly && (
            <div className="mt-3 rounded-lg border border-blue-400/40 bg-blue-500/10 p-3 text-left text-sm text-muted-foreground">
              <strong className="block text-foreground">
                {t("calendar.googleEvent", { defaultValue: "Google-Kalendertermin" })}
              </strong>
              {t("calendar.googleEventEditHint", {
                defaultValue: "Titel, Beschreibung, Datum und Uhrzeit werden in Google Kalender geändert. Hier kannst du Zuweisung, Punkte und den Little-Champs-Ablauf bearbeiten.",
              })}
            </div>
          )}
        </DialogHeader>

        <Form {...form}>
          <form id="task-dialog-form" onSubmit={form.handleSubmit(handleSubmit)} className="lc-task-dialog-form space-y-6">

            {/* Quick Templates Section - Only show when creating */}
            {!editingTask && (
            <>
              <div className="lc-task-dialog-top-divider relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">{t('tasks.orChooseTemplate')}</span>
                </div>
              </div>
              
              <div className="lc-task-dialog-templates space-y-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <h3 className="font-semibold text-sm">{t('tasks.quickTemplates')}</h3>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {taskTemplates.map((template) => {
                    const isLocked = (template as any).isShoppingList && !canUseShoppingList;
                    return (
                      <Card
                        key={template.id}
                        className={`lc-task-dialog-template lc-task-dialog-template-${template.id} p-2 transition-all ${isLocked ? "is-locked opacity-60 cursor-not-allowed" : "cursor-pointer hover-elevate active-elevate-2"}`}
                        onClick={() => applyTemplate(template)}
                        data-testid={`template-${template.id}`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-lg">{template.iconEmoji}</span>
                          <span className="font-medium text-xs truncate">{template.title}</span>
                          {isLocked && <Lock className="h-3 w-3 text-muted-foreground ml-auto shrink-0" />}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>

              <div className="lc-task-dialog-top-divider relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">{t('tasks.orCustomize')}</span>
                </div>
              </div>
            </>
            )}

            <div className="lc-task-dialog-section-heading lc-task-dialog-first-heading">
              <span className="lc-task-dialog-section-number">1</span>
              <h3>{t("tasks.sectionTaskDetails")}</h3>
            </div>
            <FormField
              control={form.control}
              name="iconEmoji"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{hasFixedAppointment ? t("tasks.appointmentCategory") : t('tasks.category')}</FormLabel>
                  {hasFixedAppointment ? (
                    <div className="flex items-start gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-3 py-2 text-sm" data-testid="notice-appointment-category">
                      <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-300" />
                      <span>{t("tasks.appointmentCategoryDesc")}</span>
                    </div>
                  ) : (
                    <div className="lc-task-dialog-category-tabs">
                    {(Object.entries(emojiCategories) as [EmojiCategoryKey, typeof emojiCategories[EmojiCategoryKey]][]).map(([categoryKey, category]) => (
                      <button
                        key={categoryKey}
                        type="button"
                        role="tab"
                        aria-selected={activeCategory === categoryKey}
                        aria-controls="task-category-symbols"
                        className={`lc-task-dialog-category-tab ${activeCategory === categoryKey ? "is-active" : ""}`}
                        onClick={() => {
                          setActiveCategory(categoryKey);
                          if (!category.emojis.includes(field.value || "")) {
                            field.onChange(category.emojis[0]);
                          }
                        }}
                      >
                        {categoryNames?.[categoryKey as keyof typeof categoryNames] || t(category.label)}
                      </button>
                    ))}
                    </div>
                  )}
                  <div id="task-category-symbols" role="tabpanel" className="lc-task-dialog-symbol-row">
                    {emojiCategories[activeCategory].emojis.map((icon) => (
                      <Button
                        key={icon}
                        type="button"
                        variant={field.value === icon ? "default" : "outline"}
                        size="icon"
                        className={`lc-task-dialog-symbol ${field.value === icon ? "is-selected" : ""}`}
                        onClick={() => field.onChange(icon)}
                        disabled={calendarDetailsReadOnly}
                        data-testid={`button-icon-${icon}`}
                      >
                        {icon}
                      </Button>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('tasks.taskTitle')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('tasks.taskTitlePlaceholder')}
                      {...field}
                      onFocus={(e) => scrollFieldIntoView(e.currentTarget)}
                      data-testid="input-task-title"
                      disabled={calendarDetailsReadOnly}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('tasks.descriptionOptional')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('tasks.descriptionPlaceholder')}
                      {...field}
                      value={field.value || ""}
                      maxLength={100}
                      onFocus={(e) => scrollFieldIntoView(e.currentTarget)}
                      data-testid="input-task-description"
                      disabled={calendarDetailsReadOnly}
                    />
                  </FormControl>
                  <FormDescription className="text-xs text-right">
                    {t('tasks.charactersCount', { count: (field.value || "").length })}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="lc-task-dialog-section-heading">
              <span className="lc-task-dialog-section-number">2</span>
              <h3>{t("tasks.sectionPointsPeople")}</h3>
            </div>
            <FormField
              control={form.control}
              name="points"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('tasks.pointsValue', { value: field.value })}</FormLabel>
                  <FormControl>
                    <Slider
                      min={5}
                      max={400}
                      step={5}
                      value={[field.value || 5]}
                      onValueChange={(vals) => field.onChange(vals[0])}
                      data-testid="slider-task-points"
                    />
                  </FormControl>
                  <FormDescription>
                    {t('tasks.pointsQuestion')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Task Assignment Section */}
            <FormField
              control={form.control}
              name="isSharedTask"
              render={({ field }) => {
                const hasMembers = allMembers.length > 0;
                
                return (
                  <FormItem className="space-y-3">
                    <div className="flex items-center gap-2">
                      <FormLabel>{t('tasks.assignedToLabel')}</FormLabel>
                      {!canAssignMembers && (
                        <Badge variant="secondary" className="text-xs gap-1">
                          <Lock className="w-3 h-3" />
                          Family
                        </Badge>
                      )}
                    </div>
                    <FormDescription style={{ whiteSpace: "pre-line" }}>
                      {t('tasks.assignedToDescAll')}
                    </FormDescription>
                    
                    {!canAssignMembers ? (
                      <div className="rounded-md border border-dashed p-3 text-sm text-muted-foreground flex items-center gap-2">
                        <Lock className="w-4 h-4 shrink-0" />
                        <span>{t('tasks.assignmentLockedDesc', 'Upgrade to Family to assign tasks to specific members.')}</span>
                      </div>
                    ) : hasMembers ? (
                      <div className="lc-task-dialog-members-wrap">
                        <div id="task-member-selection" className="lc-task-dialog-members">
                        {visibleMembers.map((member) => {
                          const isSelected = selectedSharedMembers.includes(member.id);
                          const isInactive = !!(member.isPaused || member.isOverLimit);
                          return (
                            <button
                              type="button"
                              key={member.id}
                              aria-pressed={isSelected}
                              disabled={isInactive && !isSelected}
                              title={isInactive ? t("settings.deactivated") : undefined}
                              className={`lc-task-dialog-member ${isSelected ? "is-selected" : ""} ${isInactive ? "is-inactive" : ""}`}
                              onClick={() => {
                                let newSelection: string[];
                                if (isSelected) {
                                  newSelection = selectedSharedMembers.filter(id => id !== member.id);
                                } else {
                                  newSelection = [...selectedSharedMembers, member.id];
                                }
                                setSelectedSharedMembers(newSelection);
                                if (newSelection.length < 2) {
                                  setAssignmentMode("individual");
                                }
                                field.onChange(newSelection.length > 0);
                              }}
                              data-testid={`badge-assign-${member.id}`}
                            >
                              <Avatar className="lc-task-dialog-member-avatar">
                                <AvatarImage src={getAvatarUrl(member.activeSkinId, member.avatarUrl, member.useCustomAvatar, member.updatedAt)} alt="" />
                                <AvatarFallback>{member.displayName.slice(0, 1).toUpperCase()}</AvatarFallback>
                              </Avatar>
                              <span>{member.displayName}</span>
                              {isInactive && <span className="lc-task-dialog-member-status">{t("settings.deactivated")}</span>}
                              {isSelected && <Check className="lc-task-dialog-member-check" />}
                            </button>
                          );
                        })}
                        </div>
                        {allMembers.length > 6 && (
                          <button
                            type="button"
                            className="lc-task-dialog-show-more"
                            aria-expanded={showAllMembers}
                            aria-controls="task-member-selection"
                            onClick={() => setShowAllMembers((value) => !value)}
                          >
                            {showAllMembers ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            {showAllMembers ? t("common.showLess", { defaultValue: "Show less" }) : t("common.showMore", { defaultValue: "Show more" })}
                            {!showAllMembers && ` (${allMembers.length - 6})`}
                          </button>
                        )}
                        {selectedSharedMembers.length >= 2 && (
                          <div className="rounded-md border p-3 space-y-2" data-testid="assignment-mode">
                            <FormLabel className="text-sm">{t("tasks.multiMemberModeLabel")}</FormLabel>
                            <RadioGroup
                              value={assignmentMode}
                              onValueChange={(value) => {
                                if (value === "individual" || value === "team") {
                                  setAssignmentMode(value);
                                  field.onChange(value === "team");
                                }
                              }}
                              className="gap-2"
                            >
                              <label className="flex items-start gap-2 cursor-pointer">
                                <RadioGroupItem value="individual" className="mt-0.5" data-testid="radio-mode-individual" />
                                <span className="space-y-0.5">
                                  <span className="block text-sm font-medium">{t("tasks.multiMemberModeIndividual")}</span>
                                  <span className="block text-xs text-muted-foreground">{t("tasks.multiMemberModeIndividualDesc", { points: displayedPoints })}</span>
                                </span>
                              </label>
                              <label className="flex items-start gap-2 cursor-pointer">
                                <RadioGroupItem value="team" className="mt-0.5" data-testid="radio-mode-team" />
                                <span className="space-y-0.5">
                                  <span className="block text-sm font-medium">{t("tasks.multiMemberModeTeam")}</span>
                                  <span className="block text-xs text-muted-foreground">{t("tasks.multiMemberModeTeamDesc", { points: displayedPoints })}</span>
                                </span>
                              </label>
                            </RadioGroup>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {t('tasks.noMembersToAssign')}
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                );
              }}
            />

            <fieldset disabled={calendarDetailsReadOnly} className={calendarDetailsReadOnly ? "opacity-60" : ""}>
            <div className="lc-task-dialog-section-heading">
              <span className="lc-task-dialog-section-number">3</span>
              <h3>{t("tasks.sectionSchedule")}</h3>
            </div>
            <div className="space-y-4">
              <div>
                <FormLabel>{t('tasks.recurrenceType')}</FormLabel>
                <RadioGroup
                  value={recurrenceMode}
                  onValueChange={handleRecurrenceModeChange}
                  className="flex flex-wrap gap-x-4 gap-y-2 mt-2"
                  data-testid="radio-recurrence-mode"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="standard" id="standard" data-testid="radio-standard" />
                    <label
                      htmlFor="standard"
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                    >
                      {t('tasks.standardRecurrence')}
                    </label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="immediate" id="immediate-mode" data-testid="radio-immediate" />
                    <label
                      htmlFor="immediate-mode"
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                    >
                      {t('tasks.immediate')}
                    </label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="custom" id="custom" data-testid="radio-custom" />
                    <label
                      htmlFor="custom"
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                    >
                      {t('tasks.customDaysRecurrence')}
                    </label>
                  </div>
                </RadioGroup>
                <p className="text-sm text-muted-foreground mt-2">
                  {recurrenceMode === "standard" && t('tasks.standardRecurrenceDesc')}
                  {recurrenceMode === "immediate" && t('tasks.immediateRecurrenceDesc')}
                  {recurrenceMode === "custom" && t('tasks.customDaysDesc')}
                </p>
              </div>

              {recurrenceMode === "standard" && (
                <FormField
                  control={form.control}
                  name="recurrence"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('tasks.repeatSchedule')}</FormLabel>
                      <div className="space-y-3">
                        {/* Main recurrence options as tiles */}
                        <div className="space-y-2">
                          <div className="grid grid-cols-6 gap-2">
                            {[
                              { value: "none", label: t('tasks.oneTime') },
                              { value: "daily", label: t('tasks.recurrenceDailyBtn') },
                              { value: "weekly", label: t('tasks.weekly') },
                            ].map((option) => {
                              const isActive = option.value === "daily"
                                ? (field.value === "daily" || field.value === "weekdays")
                                : field.value === option.value;
                              return (
                                <button
                                  key={option.value}
                                  type="button"
                                  onClick={() => {
                                    if (option.value === "daily") {
                                      if (field.value !== "daily" && field.value !== "weekdays") {
                                        field.onChange("daily");
                                      }
                                    } else {
                                      field.onChange(option.value);
                                    }
                                  }}
                                  className={`col-span-2 px-2 py-2 text-xs font-medium rounded-md border transition-colors ${
                                    isActive
                                      ? "bg-primary text-primary-foreground border-primary"
                                      : "bg-background hover-elevate border-input"
                                  }`}
                                  data-testid={`btn-recurrence-${option.value}`}
                                >
                                  {option.label}
                                </button>
                              );
                            })}
                          </div>
                          <div className="grid grid-cols-6 gap-2">
                            {[
                              { value: "monthly", label: t('tasks.monthly') },
                              { value: "yearly", label: t('tasks.yearly') },
                            ].map((option, i) => {
                              const isActive = field.value === option.value;
                              return (
                                <button
                                  key={option.value}
                                  type="button"
                                  onClick={() => field.onChange(option.value)}
                                  className={`col-span-2 ${i === 0 ? "col-start-2" : ""} px-2 py-2 text-xs font-medium rounded-md border transition-colors ${
                                    isActive
                                      ? "bg-primary text-primary-foreground border-primary"
                                      : "bg-background hover-elevate border-input"
                                  }`}
                                  data-testid={`btn-recurrence-${option.value}`}
                                >
                                  {option.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        {/* Sub-options when Täglich is selected */}
                        {(field.value === "daily" || field.value === "weekdays") && (
                          <div className="flex justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => field.onChange("daily")}
                              className={`px-2 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                                field.value === "daily"
                                  ? "bg-primary/20 text-primary border-primary/50"
                                  : "bg-background hover-elevate border-input"
                              }`}
                              data-testid="btn-recurrence-sub-daily"
                            >
                              {t('tasks.dailySubAllDays')}
                            </button>
                            <button
                              type="button"
                              onClick={() => field.onChange("weekdays")}
                              className={`px-2 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                                field.value === "weekdays"
                                  ? "bg-primary/20 text-primary border-primary/50"
                                  : "bg-background hover-elevate border-input"
                              }`}
                              data-testid="btn-recurrence-sub-weekdays"
                            >
                              {t('tasks.dailySubWeekdays')}
                            </button>
                          </div>
                        )}
                        {/* Dynamic description based on selection */}
                        <p className="text-sm text-muted-foreground">
                          {field.value === "none" && t('tasks.recurrenceDescNone')}
                          {field.value === "daily" && t('tasks.recurrenceDescDaily')}
                          {field.value === "weekdays" && t('tasks.recurrenceDescWeekdays')}
                          {field.value === "weekly" && t('tasks.recurrenceDescWeekly')}
                          {field.value === "monthly" && t('tasks.recurrenceDescMonthly')}
                          {field.value === "yearly" && t('tasks.recurrenceDescYearly')}
                        </p>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              {recurrenceMode === "standard" && form.watch("recurrence") === "daily" && (
                <FormField
                  control={form.control}
                  name="dailyTarget"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center gap-2">
                        <FormLabel>{t("tasks.dailyTarget")}</FormLabel>
                        {!canUseDailyMultiTask && (
                          <Badge variant="secondary" className="text-xs gap-1">
                            <Lock className="w-3 h-3" />
                            Family
                          </Badge>
                        )}
                      </div>
                      <Select
                        value={String(canUseDailyMultiTask ? (field.value || 1) : 1)}
                        onValueChange={(value) => field.onChange(Number(value))}
                        disabled={!canUseDailyMultiTask}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-daily-target">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {(canUseDailyMultiTask ? [1, 2, 3] : [1]).map((count) => (
                            <SelectItem key={count} value={String(count)}>
                              {t("tasks.dailyTargetOption", { count })}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>{t("tasks.dailyTargetDesc")}</FormDescription>
                    </FormItem>
                  )}
                />
              )}

              {recurrenceMode === "custom" && (
                <FormField
                  control={form.control}
                  name="recurrenceDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('tasks.repeatEveryDays')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          max="365"
                          placeholder={t('tasks.repeatEveryPlaceholder')}
                          {...field}
                          value={field.value ?? ""}
                          onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                          onFocus={(e) => scrollFieldIntoView(e.currentTarget)}
                          data-testid="input-recurrence-days"
                        />
                      </FormControl>
                      <FormDescription>
                        {t('tasks.repeatEveryDesc')}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            {!calendarDetailsReadOnly && recurrenceMode === "standard" && form.watch("recurrence") === "none" && (
              <FormField
                control={form.control}
                name="dueDate"
                render={({ field }) => {
                  const langKey = i18n.language.split(/[-_]/)[0];
                  const currentLocale = dateFnsLocales[langKey] || enUS;
                  const rawValue = field.value;
                  let selectedDate: Date | undefined;
                  if (rawValue && typeof rawValue === "string" && rawValue.trim() !== "") {
                    try {
                      const dateStr = rawValue.substring(0, 10);
                      selectedDate = parse(dateStr, "yyyy-MM-dd", new Date());
                      if (isNaN(selectedDate.getTime())) selectedDate = undefined;
                    } catch {
                      selectedDate = undefined;
                    }
                  }

                  return (
                    <FormItem className="lc-task-dialog-compact-top">
                      <FormLabel>{t('tasks.dueDateDesc')}</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={`w-full justify-start text-left font-normal ${
                                !selectedDate ? "text-muted-foreground" : ""
                              }`}
                              data-testid="button-due-date"
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {selectedDate
                                ? format(selectedDate, "EEEE, d. MMMM yyyy", { locale: currentLocale })
                                : t('tasks.noDueDate')}
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={(date) => {
                              if (date) {
                                field.onChange(format(date, "yyyy-MM-dd"));
                              } else {
                                field.onChange(undefined);
                              }
                            }}
                            defaultMonth={selectedDate || new Date()}
                            locale={currentLocale}
                            initialFocus
                            data-testid="calendar-due-date"
                          />
                        </PopoverContent>
                      </Popover>
                      {selectedDate && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="mt-1"
                          onClick={() => field.onChange(undefined)}
                          data-testid="button-clear-due-date"
                        >
                          <X className="mr-1 h-3 w-3" />
                          {t('tasks.clearDueDate')}
                        </Button>
                      )}
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />
            )}

            {recurrenceMode === "standard" && form.watch("recurrence") === "none" && form.watch("dueDate") && (
              <div className="grid min-w-0 max-w-full grid-cols-1 gap-3 overflow-hidden sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="dueTime"
                  render={({ field }) => (
                    <FormItem className="min-w-0">
                      <FormLabel>{t("tasks.startTime", { defaultValue: "Startzeit (optional)" })}</FormLabel>
                      <FormControl>
                        <Input
                          type="time"
                          className="block w-full min-w-0 max-w-full"
                          value={field.value || ""}
                          onChange={(event) => field.onChange(event.target.value || undefined)}
                          onFocus={(event) => scrollFieldIntoView(event.currentTarget)}
                          data-testid="input-due-time"
                        />
                      </FormControl>
                      {field.value && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="mt-1"
                          onClick={() => {
                            field.onChange(undefined);
                            form.setValue("durationMinutes", undefined);
                          }}
                          data-testid="button-clear-due-time"
                        >
                          <X className="mr-1 h-3 w-3" />
                          {t("tasks.clearStartTime", { defaultValue: "Uhrzeit entfernen" })}
                        </Button>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="durationMinutes"
                  render={({ field }) => (
                    <FormItem className="min-w-0">
                      <FormLabel className="block leading-snug">{t("tasks.durationMinutes", { defaultValue: "Dauer in Minuten (optional)" })}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          inputMode="numeric"
                          className="block w-full min-w-0 max-w-full"
                          min="1"
                          max="1440"
                          step="1"
                          placeholder="60"
                          value={field.value ?? ""}
                          onChange={(event) => {
                            const raw = event.target.value.trim();
                            if (!raw) {
                              field.onChange(undefined);
                              return;
                            }
                            const parsed = Number(raw);
                            field.onChange(Number.isFinite(parsed) ? parsed : undefined);
                          }}
                          onFocus={(event) => scrollFieldIntoView(event.currentTarget)}
                          data-testid="input-duration-minutes"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}
            </fieldset>

            {/* Shopping List Toggle - only for one-time tasks */}
            {!calendarDetailsReadOnly && recurrenceMode === "standard" && form.watch("recurrence") === "none" && (
              <div className="lc-task-dialog-compact-top space-y-3">
                <div className={`flex items-center justify-between rounded-lg border p-4 ${!canUseShoppingList ? "opacity-60" : ""}`}>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <ShoppingCart className="h-4 w-4 text-primary" />
                      <FormLabel className="text-base cursor-pointer">
                        {t('tasks.shoppingList', { defaultValue: 'Einkaufsliste' })}
                      </FormLabel>
                      {!canUseShoppingList && (
                        <Badge variant="secondary" className="text-xs gap-1">
                          <Lock className="w-3 h-3" />
                          Family
                        </Badge>
                      )}
                    </div>
                    <FormDescription>
                      {canUseShoppingList
                        ? t('tasks.shoppingListDesc', { defaultValue: 'Artikel können von allen Familienmitgliedern abgehakt werden. Punkte werden aufgeteilt.' })
                        : t('tasks.shoppingListLockedDesc', { defaultValue: 'Upgrade auf Family, um Einkaufslisten-Aufgaben zu erstellen.' })}
                    </FormDescription>
                  </div>
                  <Switch
                    checked={isShoppingList}
                    disabled={!canUseShoppingList && !isShoppingList}
                    onCheckedChange={(checked) => {
                      if (checked && !canUseShoppingList) return;
                      setIsShoppingList(checked);
                      if (checked) {
                        form.setValue("iconEmoji", "🛒");
                        setActiveCategory("other");
                        form.setValue("title", t('taskTemplates.shoppingList.title'));
                      }
                    }}
                    data-testid="switch-shopping-list"
                  />
                </div>

                {isShoppingList && (
                  <div className="rounded-lg border p-4 space-y-3">
                    <p className="text-sm font-medium text-muted-foreground">
                      {t('tasks.shoppingItems', { defaultValue: 'Artikel' })}
                      {(shoppingItems.length + (editingShoppingItems?.filter((i: any) => i.completedAt).length ?? 0)) > 0 && ` (${shoppingItems.length + (editingShoppingItems?.filter((i: any) => i.completedAt).length ?? 0)})`}
                    </p>

                    {/* Checked items — read-only */}
                    {editingTask && (editingShoppingItems?.filter((i: any) => i.completedAt) ?? []).length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-xs text-muted-foreground">{t('tasks.shoppingCheckedItems', { defaultValue: 'Already checked (read-only)' })}</p>
                        {(editingShoppingItems?.filter((i: any) => i.completedAt) ?? []).map((item: any) => (
                          <div key={item.id} className="flex items-center gap-2 opacity-60">
                            <div className="flex items-center justify-center h-5 w-5 rounded-full bg-primary/20 shrink-0">
                              <Check className="h-3 w-3 text-primary" />
                            </div>
                            <div className="flex-1 text-sm border rounded-md px-3 py-2 bg-muted/20 line-through text-muted-foreground">
                              {item.text}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Unchecked items — editable with reorder controls */}
                    <div className="space-y-2">
                      {shoppingItems.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-1">
                          <div className="flex flex-col gap-0.5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-5 w-5"
                              disabled={idx === 0}
                              onClick={() => setShoppingItems(prev => {
                                const next = [...prev];
                                [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                return next;
                              })}
                              data-testid={`button-move-up-${idx}`}
                            >
                              <ChevronUp className="h-3 w-3" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-5 w-5"
                              disabled={idx === shoppingItems.length - 1}
                              onClick={() => setShoppingItems(prev => {
                                const next = [...prev];
                                [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                                return next;
                              })}
                              data-testid={`button-move-down-${idx}`}
                            >
                              <ChevronDown className="h-3 w-3" />
                            </Button>
                          </div>
                          <div className="flex-1 text-sm border rounded-md px-3 py-2 bg-muted/30">
                            {item.text}
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setShoppingItems(prev => prev.filter((_, i) => i !== idx))}
                            data-testid={`button-remove-item-${idx}`}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        ref={shoppingItemInputRef}
                        value={newItemText}
                        onChange={(e) => setNewItemText(e.target.value)}
                        placeholder={t('tasks.shoppingItemPlaceholder', { defaultValue: 'z.B. Milch, Brot, Eier...' })}
                        onFocus={(e) => scrollFieldIntoView(e.currentTarget)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addShoppingItem();
                          }
                        }}
                        data-testid="input-shopping-item"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={addShoppingItem}
                        data-testid="button-add-shopping-item"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    {shoppingItems.length === 0 && (
                      <p className="text-xs text-muted-foreground text-center py-1">
                        {t('tasks.shoppingItemsEmpty', { defaultValue: 'Noch keine Artikel — gib oben einen ein und drücke Enter.' })}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="lc-task-dialog-section-heading">
              <span className="lc-task-dialog-section-number">4</span>
              <h3>{t("tasks.sectionExtraOptions")}</h3>
            </div>
            <FormField
              control={form.control}
              name="requiresProof"
              render={({ field }) => (
                <FormItem className={`lc-task-dialog-option flex items-center justify-between rounded-lg border p-4 ${!canUsePhotoProof ? "opacity-60" : ""}`}>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <FormLabel className="text-base">{t('tasks.photoProof')}</FormLabel>
                      {!canUsePhotoProof && (
                        <Badge variant="secondary" className="text-xs gap-1">
                          <Lock className="w-3 h-3" />
                          Family
                        </Badge>
                      )}
                    </div>
                    <FormDescription>
                      {canUsePhotoProof
                        ? t('tasks.photoProofDesc')
                        : t('tasks.photoProofLockedDesc', { defaultValue: 'Upgrade auf Family, um Foto-Nachweis zu nutzen.' })}
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      disabled={!canUsePhotoProof}
                      onCheckedChange={(checked) => {
                        if (!canUsePhotoProof) return;
                        field.onChange(checked);
                      }}
                      data-testid="switch-requires-proof"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="requiresApproval"
              render={({ field }) => {
                const recurrence = form.watch("recurrence");
                const isImmediate = recurrence === "immediate";
                
                // Force approval on for immediate recurrence tasks
                if (isImmediate && !field.value) {
                  field.onChange(true);
                }
                
                return (
                  <FormItem className="lc-task-dialog-option flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">{t('tasks.parentApproval')}</FormLabel>
                      <FormDescription>
                        {isImmediate 
                          ? t('tasks.immediateDesc')
                          : t('tasks.parentApprovalDesc')}
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={isImmediate ? true : field.value}
                        onCheckedChange={field.onChange}
                        disabled={isImmediate}
                        data-testid="switch-requires-approval"
                      />
                    </FormControl>
                  </FormItem>
                );
              }}
            />

            {/* Important Task Toggle */}
            <div className="lc-task-dialog-option flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Pin className="h-4 w-4 text-amber-500" />
                  <FormLabel className="text-base cursor-pointer">
                    {t('tasks.important', { defaultValue: 'Wichtig' })}
                  </FormLabel>
                </div>
                <FormDescription>
                  {t('tasks.importantDesc', { defaultValue: 'Wichtige Aufgaben werden immer oben angezeigt, unabhängig vom aktiven Filter.' })}
                </FormDescription>
              </div>
              <Switch
                checked={isImportant}
                onCheckedChange={setIsImportant}
                data-testid="switch-important"
              />
            </div>

            {editingTask && (
              <div className="pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => setShowResetDialog(true)}
                  data-testid="button-reset-task"
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  {t('tasks.resetTask')}
                </Button>
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  {t('tasks.resetTaskDesc')}
                </p>
              </div>
            )}

          </form>
        </Form>
        <div className="lc-task-dialog-actions flex gap-3">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => onOpenChange(false)}
            data-testid="button-cancel-task"
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            form="task-dialog-form"
            className="flex-1"
            disabled={isSubmitting}
            data-testid="button-submit-task"
          >
            {isSubmitting ? (editingTask ? t('tasks.updating') : t('tasks.creating')) : editingTask ? t('tasks.updateTaskButton') : t('tasks.createTaskButton')}
          </Button>
        </div>
      </DialogContent>

      {/* Reset Confirmation Dialog */}
      <AlertDialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <AlertDialogContent data-testid="dialog-reset-confirmation">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('tasks.resetTaskConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('tasks.resetTaskConfirmDesc')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-reset">
              {t('common.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleResetClick}
              disabled={resetTaskMutation.isPending}
              data-testid="button-confirm-reset"
            >
              {resetTaskMutation.isPending ? t('tasks.resetting') : t('tasks.resetConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
