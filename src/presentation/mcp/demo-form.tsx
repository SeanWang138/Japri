"use client";

import type { FormEvent } from "react";
import { inputField, label, primaryAction, quietAction } from "@/presentation/app-shell/styles";
import { failureId } from "./demo-terminal";
import { useMcpDemo } from "./use-mcp-demo";

const AnswerForm = ({ question }: { question: string }) => {
  const { phase, entries, answer } = useMcpDemo();
  const last = entries.at(-1);
  const wrong = last?.kind === "failure" && last.reason === "wrong-answer";

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void answer(String(new FormData(event.currentTarget).get("answer")));
  };

  return (
    <form onSubmit={submit} className="rise-in">
      <p className={label}>The sender asks</p>
      <label htmlFor="mcp-answer" className="mt-1 block wrap-anywhere">
        {question}
      </label>
      <input
        id="mcp-answer"
        name="answer"
        required
        autoFocus
        autoComplete="off"
        readOnly={phase === "running"}
        aria-invalid={wrong}
        aria-describedby={wrong ? failureId : undefined}
        className={`${inputField} mt-2`}
      />
      <button
        type="submit"
        disabled={phase === "running"}
        className={`${primaryAction} mt-3 w-full`}
      >
        Send answer
      </button>
    </form>
  );
};

export const DemoForm = () => {
  const { phase, link, payload, entries, editLink, run, runSample } = useMcpDemo();
  const running = phase === "running";
  const last = entries.at(-1);
  const damaged = last?.kind === "failure" && last.reason === "damaged";
  const asking =
    payload?.lock === 1 &&
    (phase === "locked" || (running && entries.some((entry) => entry.kind === "call" && entry.answered)));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run();
  };

  return (
    <>
      <form onSubmit={submit}>
        <label htmlFor="mcp-link" className={label}>
          Japri link
        </label>
        <input
          id="mcp-link"
          value={link}
          onChange={(event) => editLink(event.target.value)}
          readOnly={running}
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Paste a link"
          aria-invalid={damaged}
          aria-describedby={damaged ? failureId : undefined}
          className={`${inputField} mt-2`}
        />
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <button
            type="submit"
            disabled={running}
            className={asking ? quietAction : primaryAction}
          >
            Run claim
          </button>
          <button type="button" onClick={runSample} disabled={running} className={quietAction}>
            Use a sample link
          </button>
        </div>
      </form>
      {asking && <AnswerForm question={payload.q ?? "Answer"} />}
    </>
  );
};
