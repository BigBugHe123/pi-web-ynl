"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/hooks/useI18n";
import { ConfigButton, ConfigDetailActions, ConfigDetailStack, ConfigField, ConfigSectionTitle } from "./SettingsUi";

import { PluginFilePicker } from "./PluginFilePicker";

export type PluginManifest = Record<string, unknown>;

const resourceFields = ["extensions", "skills", "prompts", "themes", "image", "video"] as const;
const advancedFields = ["description", "main", "type", "license"] as const;
const dependencyFields = ["dependencies", "optionalDependencies", "peerDependencies", "devDependencies"] as const;

function object(value: unknown): PluginManifest {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as PluginManifest : {};
}

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function withField(value: PluginManifest, key: string, field: unknown): PluginManifest {
  const next = { ...value };
  if (field === undefined || field === "") delete next[key];
  else next[key] = field;
  return next;
}

function StringRows({ label, values, busy, onChange }: {
  label: string;
  values: string[];
  busy: boolean;
  onChange: (values: string[]) => void;
}) {
  const { t } = useI18n();
  return (
    <ConfigField label={label}>
      <div className="mcp-key-value-editor">
        {values.map((value, index) => (
          <div className="plugin-package-rule" key={index}>
            <input className="mcp-add-input" aria-label={`${label} ${index + 1}`} spellCheck={false} value={value} disabled={busy}
              onChange={(event) => onChange(values.map((item, current) => current === index ? event.target.value : item))} />
            <ConfigButton size="small" variant="ghost" aria-label={t("i18n.remove")} disabled={busy}
              onClick={() => onChange(values.filter((_, current) => current !== index))}>×</ConfigButton>
          </div>
        ))}
        <ConfigButton size="small" className="mcp-key-value-add" disabled={busy} onClick={() => onChange([...values, ""])}>
          {t("plugins.addValue")}
        </ConfigButton>
      </div>
    </ConfigField>
  );
}

function StringMap({ label, value, busy, onChange }: {
  label: string;
  value: unknown;
  busy: boolean;
  onChange: (value: PluginManifest) => void;
}) {
  const { t } = useI18n();
  const fields = object(value);
  const entries = Object.entries(fields);
  return (
    <ConfigField label={label}>
      <div className="mcp-key-value-editor">
        {entries.map(([key, value], index) => (
          <div className="mcp-key-value-row" key={index}>
            <input className="mcp-add-input" aria-label={`${label} key ${index + 1}`} spellCheck={false} value={key} disabled={busy}
              onChange={(event) => {
                const name = event.target.value;
                if (name === key || Object.hasOwn(fields, name)) return;
                onChange(Object.fromEntries(entries.map(([previous, item]) => [previous === key ? name : previous, item])));
              }} />
            <input className="mcp-add-input mcp-key-value-value" aria-label={`${label} value ${index + 1}`} spellCheck={false} value={text(value)} disabled={busy}
              onChange={(event) => onChange({ ...fields, [key]: event.target.value })} />
            <ConfigButton size="small" variant="ghost" className="mcp-key-value-remove" aria-label={t("i18n.remove")} disabled={busy}
              onClick={() => onChange(Object.fromEntries(entries.filter((_, current) => current !== index)))}>×</ConfigButton>
          </div>
        ))}
        <ConfigButton size="small" className="mcp-key-value-add" disabled={busy || Object.hasOwn(fields, "")} onClick={() => onChange({ ...fields, "": "" })}>
          {t("plugins.addValue")}
        </ConfigButton>
      </div>
    </ConfigField>
  );
}

export function PluginPackageEditor({ initial, busy, canSave = true, allowUpload = false, error, onSave, onCancel }: {
  initial: PluginManifest;
  busy: boolean;
  canSave?: boolean;
  allowUpload?: boolean;
  error: string | null;
  onSave: (manifest: PluginManifest, file?: File) => void;
  onCancel?: () => void;
}) {
  const { t } = useI18n();
  const [json, setJson] = useState(() => JSON.stringify(initial, null, 2));
  const parsedManifest = useMemo(() => {
    try {
      const parsed: unknown = JSON.parse(json);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? object(parsed) : null;
    } catch {
      return null;
    }
  }, [json]);
  const invalidJson = parsedManifest === null;
  const manifest = parsedManifest ?? initial;
  const [file, setFile] = useState<File>();
  const fileTooLarge = file !== undefined && file.size > 50 * 1024 * 1024;
  const pi = object(manifest.pi);
  const native = Array.isArray(pi.native) ? pi.native.map(object) : [];

  function update(next: PluginManifest) {
    setJson(JSON.stringify(next, null, 2));
  }

  const locked = busy || invalidJson;
  const updatePi = (key: string, field: unknown) => update({ ...manifest, pi: withField(pi, key, field) });
  const updateNative = (index: number, key: string, field: unknown) =>
    updatePi("native", native.map((item, current) => current === index ? withField(item, key, field) : item));

  return (
    <ConfigDetailStack>
      {allowUpload && (
        <ConfigField label={t("plugins.nativeExecutable")}>
          <PluginFilePicker
            label={t("plugins.chooseExecutable")}
            emptyLabel={t("plugins.noFileSelected")}
            file={file}
            disabled={busy}
            onChange={(next) => {
              setFile(next);
              if (!next || invalidJson || next.size > 50 * 1024 * 1024) return;
              const previousCommand = file ? `./${file.name}` : null;
              const replaceCommand = native.length === 1 && native[0]?.command === previousCommand;
              if (native.length && !replaceCommand) return;
              const name = next.name.replace(/\.exe$/i, "");
              const keepName = manifest.name && manifest.name !== file?.name.replace(/\.exe$/i, "");
              update({
                ...manifest,
                name: keepName ? manifest.name : name,
                pi: { ...pi, native: [{ ...native[0], command: `./${next.name}` }] },
              });
          }} />
          {fileTooLarge && <span role="alert" className="config-add-source-error">{t("plugins.zipTooLarge")}</span>}
        </ConfigField>
      )}
      <ConfigField label="package.json">
        <textarea className="config-add-source-input is-multiline" aria-label="package.json" rows={9} spellCheck={false}
          value={json} disabled={busy} aria-invalid={invalidJson} onChange={(event) => setJson(event.target.value)} />
        {invalidJson && <span role="alert" className="config-add-source-error">{t("plugins.invalidManifestJson")}</span>}
      </ConfigField>
      {(["name", "version"] as const).map((field) => (
        <ConfigField key={field} label={field}>
          <input className="mcp-add-input" aria-label={field} value={text(manifest[field])} disabled={locked}
            onChange={(event) => update(withField(manifest, field, event.target.value))} />
        </ConfigField>
      ))}
      <ConfigSectionTitle>pi.native</ConfigSectionTitle>
      {native.map((entry, index) => (
        <ConfigDetailStack key={index}>
          <ConfigField label="command">
            <input className="mcp-add-input" aria-label={`pi.native[${index}].command`} value={text(entry.command)} disabled={locked}
              placeholder="./pi-ext-example" onChange={(event) => updateNative(index, "command", event.target.value)} />
          </ConfigField>
          <StringRows label="args" values={stringList(entry.args)} busy={locked} onChange={(value) => updateNative(index, "args", value)} />
          <StringMap label="env" value={entry.env} busy={locked} onChange={(value) => updateNative(index, "env", value)} />
          <ConfigDetailActions>
            <ConfigButton size="small" disabled={locked} onClick={() => updatePi("native", native.filter((_, current) => current !== index))}>
              {t("i18n.remove")}
            </ConfigButton>
          </ConfigDetailActions>
        </ConfigDetailStack>
      ))}
      <ConfigDetailActions>
        <ConfigButton size="small" disabled={locked} onClick={() => updatePi("native", [...native, { command: "" }])}>
          {t("plugins.addNative")}
        </ConfigButton>
      </ConfigDetailActions>
      <details>
        <summary>{t("plugins.advancedManifest")}</summary>
        <ConfigDetailStack>
          {advancedFields.map((field) => (
            <ConfigField key={field} label={field}>
              <input className="mcp-add-input" aria-label={field} value={text(manifest[field])} disabled={locked}
                onChange={(event) => update(withField(manifest, field, event.target.value))} />
            </ConfigField>
          ))}
          {resourceFields.map((field) => field === "image" || field === "video" ? (
            <ConfigField key={field} label={`pi.${field}`}>
              <input className="mcp-add-input" aria-label={`pi.${field}`} value={text(pi[field])} disabled={locked}
                onChange={(event) => updatePi(field, event.target.value)} />
            </ConfigField>
          ) : (
            <StringRows key={field} label={`pi.${field}`} values={stringList(pi[field])} busy={locked} onChange={(value) => updatePi(field, value)} />
          ))}
          {dependencyFields.map((field) => (
            <StringMap key={field} label={field} value={manifest[field]} busy={locked} onChange={(value) => update(withField(manifest, field, value))} />
          ))}
        </ConfigDetailStack>
      </details>
      {error && <span role="alert" className="config-add-source-error">{error}</span>}
      <ConfigDetailActions>
        {onCancel && <ConfigButton disabled={busy} onClick={onCancel}>{t("i18n.cancel")}</ConfigButton>}
        <ConfigButton variant="primary" disabled={locked || !canSave || (allowUpload && !file) || fileTooLarge || !text(manifest.name).trim()} onClick={() => onSave(manifest, file)}>
          {t(allowUpload ? (busy ? "i18n.installing" : "i18n.install") : (busy ? "i18n.saving" : "i18n.save"))}
        </ConfigButton>
      </ConfigDetailActions>
    </ConfigDetailStack>
  );
}
