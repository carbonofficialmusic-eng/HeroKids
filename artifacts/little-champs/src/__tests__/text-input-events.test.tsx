// @vitest-environment jsdom
import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";

afterEach(cleanup);

it("leaves checkbox input semantics unchanged", () => {
  const change = vi.fn();
  render(<Input type="checkbox" aria-label="Auswahl" onChange={change} />);
  fireEvent.click(screen.getByRole("checkbox"));
  expect(change).toHaveBeenCalledTimes(1);
});

for (const [name, Component] of [["input", Input], ["textarea", Textarea]] as const) {
  describe(`${name} keyboard input`, () => {
    function Editor({ onEdit, onInput }: { onEdit: (value: string) => void; onInput?: () => void }) {
      const [value, setValue] = useState("Hallo Wel");
      const [updates, setUpdates] = useState(0);
      return <>
        <Component aria-label="Text" value={value} onInput={onInput} onChange={event => {
          setValue(event.currentTarget.value);
          setUpdates(count => count + 1);
          onEdit(event.currentTarget.value);
        }} />
        <output>{value}</output>
        <span data-testid="updates">{updates}</span>
      </>;
    }

    it("preserves ordinary typing without duplicate change callbacks", () => {
      const edit = vi.fn();
      const input = vi.fn();
      render(<Editor onEdit={edit} onInput={input} />);
      fireEvent.input(screen.getByRole("textbox"), { target: { value: "Hallo Welt" }, inputType: "insertText", data: "t" });
      expect(edit).toHaveBeenCalledExactlyOnceWith("Hallo Welt");
      expect(input).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId("updates").textContent).toBe("1");
    });

    it("keeps a replacement even when React's value tracker already saw its DOM value", () => {
      const edit = vi.fn();
      render(<Editor onEdit={edit} />);
      const field = screen.getByRole("textbox") as HTMLInputElement | HTMLTextAreaElement;
      // Exercise the fallback: React's synthetic onChange won't report this
      // event because its tracker already equals the replacement value.
      field.value = "Hallo Welt";
      fireEvent.input(field, { inputType: "insertReplacementText", data: "Welt" });
      expect(edit).toHaveBeenCalledExactlyOnceWith("Hallo Welt");
      expect(screen.getByRole("status").textContent).toBe("Hallo Welt");
      expect(field.value).toBe("Hallo Welt");
    });

    it("accepts a word suggestion after its first letter without replacing surrounding text", () => {
      const edit = vi.fn();
      render(<Editor onEdit={edit} />);
      const field = screen.getByRole("textbox") as HTMLInputElement | HTMLTextAreaElement;
      fireEvent.input(field, { target: { value: "Hallo W heute" }, inputType: "insertText", data: "W" });
      field.setSelectionRange(7, 7);
      // The keyboard owns the word boundary and supplies the resulting DOM
      // value. Keep both surrounding text and its chosen cursor position.
      field.value = "Hallo Welt heute";
      field.setSelectionRange(10, 10);
      fireEvent.input(field, { inputType: "insertReplacementText", data: "Welt" });
      expect(screen.getByRole("status").textContent).toBe("Hallo Welt heute");
      expect(field.selectionStart).toBe(10);
      expect(field.selectionEnd).toBe(10);
      expect(edit).toHaveBeenCalledTimes(2);
    });

    it("does not drop composition input or subsequent edits", () => {
      const edit = vi.fn();
      render(<Editor onEdit={edit} />);
      const field = screen.getByRole("textbox");
      fireEvent.compositionStart(field);
      fireEvent.input(field, { target: { value: "日本" }, inputType: "insertCompositionText", isComposing: true });
      fireEvent.compositionEnd(field);
      fireEvent.input(field, { target: { value: "日本語" }, inputType: "insertText", data: "語" });
      expect(screen.getByRole("status").textContent).toBe("日本語");
      expect(edit).toHaveBeenCalledTimes(2);
    });
  });
}
