import * as React from "react"

import { cn } from "@/lib/utils"
import { useTextInputEvents } from "@/hooks/use-text-input-events"

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, onChange, onInput, ...props }, ref) => {
  const inputEvents = useTextInputEvents<HTMLTextAreaElement>(onChange, onInput)
  return (
    <textarea
      className={cn(
        "flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className
      )}
      ref={ref}
      {...props}
      {...inputEvents}
    />
  )
})
Textarea.displayName = "Textarea"

export { Textarea }
