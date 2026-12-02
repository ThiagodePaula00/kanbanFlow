"use client";

import { useRef, useState, type FormEvent } from "react";
import { Modal } from "@/src/components/ui/Modal";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";

type PromptDialogProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (value: string) => void;
  title?: string;
  description?: string;
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  submitLabel?: string;
};

export function PromptDialog({
  open,
  onClose,
  onSubmit,
  title = "Add",
  description,
  label,
  placeholder,
  defaultValue = "",
  submitLabel = "Add",
}: PromptDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
    >
      {open && (
        <PromptForm
          key={defaultValue}
          defaultValue={defaultValue}
          label={label}
          placeholder={placeholder}
          submitLabel={submitLabel}
          onCancel={onClose}
          onSubmit={onSubmit}
        />
      )}
    </Modal>
  );
}

function PromptForm({
  defaultValue,
  label,
  placeholder,
  submitLabel,
  onCancel,
  onSubmit,
}: {
  defaultValue: string;
  label?: string;
  placeholder?: string;
  submitLabel: string;
  onCancel: () => void;
  onSubmit: (value: string) => void;
}) {
  const [value, setValue] = useState(defaultValue);
  const submitted = useRef(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || submitted.current) return;
    submitted.current = true;
    onSubmit(trimmed);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input
        label={label}
        placeholder={placeholder}
        autoFocus
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!value.trim()}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
