"use client";

import { useRef } from "react";
import { ConfigButton } from "./SettingsUi";

export function PluginFilePicker({ label, emptyLabel, file, accept, disabled, onChange }: {
  label: string;
  emptyLabel: string;
  file: File | null | undefined;
  accept?: string;
  disabled: boolean;
  onChange: (file: File | undefined) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="plugin-file-picker">
      <input ref={input} type="file" accept={accept} hidden disabled={disabled}
        onChange={(event) => {
          onChange(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }} />
      <ConfigButton variant="primary" disabled={disabled} onClick={() => input.current?.click()}>
        {label}
      </ConfigButton>
      <span className="plugin-file-picker-name" aria-live="polite">{file?.name ?? emptyLabel}</span>
    </div>
  );
}
