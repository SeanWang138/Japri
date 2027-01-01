"use client";

import { useState, type FormEvent } from "react";
import { encodePayload, payloadFromLink } from "@/domain/vault";
import { inputField, label, primaryAction } from "@/presentation/app-shell/styles";

export const LinkForm = () => {
  const [link, setLink] = useState("");
  const [rejected, setRejected] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const payload = payloadFromLink(link.trim());
    if (!payload) return setRejected(true);
    location.hash = encodePayload(payload);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <div>
        <label htmlFor="claim-link" className={label}>
          Japri link
        </label>
        <input
          id="claim-link"
          type="url"
          value={link}
          onChange={(event) => {
            setLink(event.target.value);
            setRejected(false);
          }}
          placeholder="Paste your link"
          autoComplete="off"
          aria-invalid={rejected}
          aria-describedby={rejected ? "claim-link-error" : undefined}
          className={`${inputField} mt-2`}
        />
        {rejected && (
          <p id="claim-link-error" role="alert" className="mt-2 text-sm text-signal-text">
            That is not a complete Japri link. Copy the whole link and paste it again.
          </p>
        )}
      </div>
      <button type="submit" className={`${primaryAction} w-full`}>
        Open link
      </button>
    </form>
  );
};
