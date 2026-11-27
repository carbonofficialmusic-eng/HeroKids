import { useRef, type ChangeEvent, type ChangeEventHandler, type FormEventHandler } from "react";

/**
 * Also consume the browser's input event. Keyboard replacements can arrive
 * without React's value-tracker producing an onChange notification.
 * Deduplicate by native event, not value, so intentional repeated edits and
 * composition events still reach the caller. Never synthesize text or move
 * the selection: the browser owns the replacement range.
 */
export function useTextInputEvents<T extends HTMLInputElement | HTMLTextAreaElement>(
  onChange?: ChangeEventHandler<T>,
  onInput?: FormEventHandler<T>,
) {
  const lastChangeEvent = useRef<Event | null>(null);
  const notifyChange = (event: ChangeEvent<T>) => {
    if (lastChangeEvent.current === event.nativeEvent) return;
    lastChangeEvent.current = event.nativeEvent;
    onChange?.(event);
  };
  return {
    onChange: notifyChange,
    onInput: ((event) => {
      onInput?.(event);
      // Both React event forms refer to the same input element and native
      // event. Forward while currentTarget is live, before React restores a
      // controlled value after event processing.
      notifyChange(event as ChangeEvent<T>);
    }) satisfies FormEventHandler<T>,
  };
}
