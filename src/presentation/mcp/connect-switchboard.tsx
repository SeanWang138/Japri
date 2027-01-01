"use client";

import { useState } from "react";
import { CopyAction } from "@/presentation/app-shell/copy-action";
import {
  code as codeText,
  darkBlock,
  label as labelText,
  primaryAction,
} from "@/presentation/app-shell/styles";
import { Segmented } from "@/presentation/ui/segmented";

const config = `{
  "mcpServers": {
    "japri": {
      "command": "npx",
      "args": ["-y", "@japri/mcp"]
    }
  }
}`;

type System = "unix" | "windows";

const systems: { value: System; label: string }[] = [
  { value: "unix", label: "macOS / Linux" },
  { value: "windows", label: "Windows" },
];

type ClientId = "claude-code" | "cursor" | "claude-desktop";

type Client = {
  value: ClientId;
  label: string;
  code: string;
  copyLabel: string;
  paths: Record<System, string> | null;
};

const clients: Client[] = [
  {
    value: "claude-code",
    label: "Claude Code",
    code: "claude mcp add japri -- npx -y @japri/mcp",
    copyLabel: "Copy command",
    paths: null,
  },
  {
    value: "cursor",
    label: "Cursor",
    code: config,
    copyLabel: "Copy config",
    paths: {
      unix: "~/.cursor/mcp.json",
      windows: "%USERPROFILE%\\.cursor\\mcp.json",
    },
  },
  {
    value: "claude-desktop",
    label: "Claude Desktop",
    code: config,
    copyLabel: "Copy config",
    paths: {
      unix: "~/Library/Application Support/Claude/claude_desktop_config.json",
      windows: "%APPDATA%\\Claude\\claude_desktop_config.json",
    },
  },
];

const compact =
  "[&_label]:min-h-11 [&_label]:flex-auto [&_label]:justify-center [&_label]:px-2 [&_label]:text-sm";

export const ConnectSwitchboard = () => {
  const [client, setClient] = useState<ClientId>("claude-code");
  const [system, setSystem] = useState<System>("unix");
  const { label, code, copyLabel, paths } =
    clients.find(({ value }) => value === client) ?? clients[0];

  return (
    <div className="space-y-6">
      <div className={compact}>
        <Segmented
          name="mcp-client"
          legend="Agent app"
          options={clients}
          value={client}
          onChange={setClient}
        />
      </div>

      <div>
        {paths ? (
          <>
            <div className={compact}>
              <Segmented
                name="mcp-system"
                legend="Operating system"
                options={systems}
                value={system}
                onChange={setSystem}
              />
            </div>
            <p className={`${labelText} mt-6`}>Add this to</p>
            <p className={`${codeText} mt-1 wrap-anywhere`}>{paths[system]}</p>
          </>
        ) : (
          <p className={labelText}>Run this in your project folder</p>
        )}
        <pre
          role="region"
          aria-label={`${label} setup`}
          tabIndex={0}
          className={`${darkBlock} mt-3 overflow-x-auto text-[13px]! tracking-[-0.03em] scheme-dark`}
        >
          <code className="font-mono">{code}</code>
        </pre>
      </div>

      <CopyAction
        key={client}
        text={code}
        label={copyLabel}
        className={`${primaryAction} w-full`}
      />
    </div>
  );
};
