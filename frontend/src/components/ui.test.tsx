// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { ConfirmDialog } from "./Dialog";
import { Select } from "./Select";
import { TaskForm } from "./TaskForm";
import { ToastProvider, useToast } from "./Toast";

beforeAll(() => { // jsdom has no modal support
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

it("confirms once, and blocks cancel while working", () => {
  const onConfirm = vi.fn(() => new Promise(() => {})), onCancel = vi.fn();
  render(<ConfirmDialog title="Delete task?" message="x" confirmLabel="Delete" onConfirm={onConfirm} onCancel={onCancel} />);
  const button = screen.getByText("Delete");
  fireEvent.click(button); fireEvent.click(button);
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(onCancel).not.toHaveBeenCalled();
});

it("cancels on Escape", () => {
  const onCancel = vi.fn();
  render(<ConfirmDialog title="t" message="x" confirmLabel="ok" onConfirm={vi.fn()} onCancel={onCancel} />);
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(onCancel).toHaveBeenCalled();
});

it("rejects a blank title and reports unsaved changes", () => {
  const onSubmit = vi.fn(), onDirty = vi.fn();
  render(<TaskForm submitLabel="Save" onSubmit={onSubmit} onDirty={onDirty} />);
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "  " } });
  fireEvent.click(screen.getByText("Save"));
  expect(screen.getByRole("alert").textContent).toBe("Enter a task title.");
  expect(onSubmit).not.toHaveBeenCalled();
  expect(onDirty).toHaveBeenLastCalledWith(true);
});

it("auto-dismisses success but keeps errors", () => {
  vi.useFakeTimers();
  function Demo() {
    const toast = useToast();
    return <button onClick={() => { toast("success", "Saved"); toast("error", "Failed"); }}>go</button>;
  }
  render(<ToastProvider><Demo /></ToastProvider>);
  fireEvent.click(screen.getByText("go"));
  act(() => { vi.advanceTimersByTime(5000); });
  expect(screen.queryByText("Saved")).toBeNull();
  expect(screen.getByText("Failed")).toBeTruthy();
});

it("keeps the native select accessible behind the custom chevron", () => {
  const onChange = vi.fn();
  const { container } = render(<Select aria-label="Status" defaultValue="a" onChange={onChange}><option value="a">A</option><option value="b">B</option></Select>);
  fireEvent.change(screen.getByRole("combobox", { name: "Status" }), { target: { value: "b" } });
  expect(onChange).toHaveBeenCalled();
  expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
});
