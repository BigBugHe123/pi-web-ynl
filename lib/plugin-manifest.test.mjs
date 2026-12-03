import assert from "node:assert/strict";
import test from "node:test";

import { setPluginFile } from "./plugin-manifest.ts";

test("selecting a dynamic library declares a package-relative extension path", () => {
  for (const [file, name] of [["todo.so", "todo"], ["libtodo.dylib", "libtodo"], ["todo.DLL", "todo"]]) {
    assert.deepEqual(setPluginFile({ version: "0.1.0" }, file), {
      name, version: "0.1.0", pi: { extensions: [`./${file}`] },
    });
  }
});

test("switching between executable and library preserves unrelated manifest entries", () => {
  const original = {
    name: "custom",
    pi: {
      extensions: ["src/index.ts"],
      native: [{ command: "./pi-ext-todo", args: ["--verbose"] }, { command: "./pi-ext-custom" }],
    },
  };
  const executable = setPluginFile(original, "pi-ext-todo.exe", "pi-ext-todo");
  assert.deepEqual(executable.pi.native[0], { command: "./pi-ext-todo.exe", args: ["--verbose"] });

  const library = setPluginFile(executable, "todo.dll", "pi-ext-todo.exe");
  assert.deepEqual(library, {
    name: "custom",
    pi: { extensions: ["src/index.ts", "./todo.dll"], native: [{ command: "./pi-ext-custom" }] },
  });
  assert.deepEqual(setPluginFile(library, "pi-ext-todo", "todo.dll"), {
    name: "custom",
    pi: { extensions: ["src/index.ts"], native: [{ command: "./pi-ext-custom" }, { command: "./pi-ext-todo" }] },
  });
});
