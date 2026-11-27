import * as React from "react"

import { cn } from "@/lib/utils"
import { useTextInputEvents } from "@/hooks/use-text-input-events"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, onChange, onInput, ...props }, ref) => {
    const inputEvents = useTextInputEvents<HTMLInputElement>(onChange, onInput)
    const isTextInput = !type || ["text", "search", "email", "url", "tel", "password"].includes(type)
    // h-9 to match icon buttons and default buttons.
    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className
        )}
        ref={ref}
        {...props}
        {...(isTextInput ? inputEvents : { onChange, onInput })}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
