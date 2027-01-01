"use client";

import { useRef, useState } from "react";
import type { VaultAction } from "@/application/recover-store";
import { formatUsd } from "@/domain/handoff";
import { planRevoke, shorten, type Vault } from "@/domain/vault";
import { Disclosure } from "@/presentation/app-shell/disclosure";
import { Moment } from "@/presentation/app-shell/moment";
import {
  code,
  dangerAction,
  numeric,
  payAction,
  primaryAction,
} from "@/presentation/app-shell/styles";
import { VaultStatusBadge } from "@/presentation/app-shell/vault-status";
import { Row } from "./row";
import { useRecover } from "./use-recover";
import { RevokeConfirm, SweepForm } from "./vault-actions";

const runningMessage: Record<VaultAction, string> = {
  revoke: "Swapping the balance back to ZEC. Keep this page open.",
  shield: "Moving the ZEC into your shielded balance.",
  sweep: "Sending the balance to your address.",
};

const describe = (vault: Vault, expired: boolean): string => {
  switch (vault.status) {
    case "prepared":
      return "This link was never paid for, so there is nothing to take back.";
    case "funding":
      return "The money is still on its way to this link. Scan again in a moment.";
    case "claimed":
      return "Someone claimed this link, so it can no longer be taken back.";
    case "swept":
      return "The remaining balance was sent to your 0x address.";
    case "returned":
      return vault.revoke?.receiver === "transparent"
        ? "The ZEC landed in a public address, where anyone can see the balance. Shield it to make it private again."
        : "The ZEC is in your shielded balance. Nothing left to do.";
    case "active":
      if (planRevoke(vault.balanceCents).kind === "empty") {
        return "The balance does not cover the fee, so there is nothing to take back.";
      }
      return expired
        ? "This link has expired. You can still take the money back."
        : "Nobody has claimed this link yet. You can take the money back.";
  }
};

const nextAction = (vault: Vault): VaultAction | null => {
  if (vault.revoke?.receiver === "transparent") return "shield";
  if (vault.status !== "active") return null;
  const { kind } = planRevoke(vault.balanceCents);
  return kind === "swap" ? "revoke" : kind === "sweep" ? "sweep" : null;
};

const Facts = ({ vault, expired }: { vault: Vault; expired: boolean }) => {
  const receipt = vault.sweep ?? vault.claim;

  return (
    <dl className="grid gap-x-10 gap-y-2 lg:grid-cols-2">
      <Row label="Balance left">{formatUsd(vault.balanceCents)}</Row>
      <Row label="Created">
        <Moment at={vault.createdAt} />
      </Row>
      <Row label="Vault address">
        <span className={code}>{shorten(vault.address)}</span>
      </Row>
      {(vault.status === "active" || vault.status === "funding") && (
        <Row label={expired ? "Expired" : "Expires"}>
          <Moment at={vault.expiresAt} />
        </Row>
      )}
      {receipt && (
        <>
          <Row label="Sent to">
            <span className={code}>{shorten(receipt.recipient)}</span>
          </Row>
          <Row label="Simulated transaction">
            <span className={code}>{shorten(receipt.txHash)}</span>
          </Row>
        </>
      )}
      {vault.revoke && (
        <Row label="Simulated ZEC transaction">
          <span className={code}>{shorten(vault.revoke.zecTxId)}</span>
        </Row>
      )}
      {vault.question && (
        <div className="lg:col-span-full">
          <Row label="Lock question">{vault.question}</Row>
        </div>
      )}
    </dl>
  );
};

export const VaultRow = ({ vault, order }: { vault: Vault; order: number }) => {
  const job = useRecover((state) => state.jobs[vault.address]);
  const expired = useRecover((state) => vault.expiresAt <= state.checkedAt);
  const revoke = useRecover((state) => state.revoke);
  const shield = useRecover((state) => state.shield);
  const [open, setOpen] = useState(false);
  const row = useRef<HTMLLIElement>(null);

  const closed =
    vault.status === "claimed" ||
    vault.status === "swept" ||
    vault.revoke?.receiver === "shielded";
  const running = job?.phase === "running";
  const action = nextAction(vault);
  const plan = planRevoke(vault.balanceCents);
  const amountId = `amount-${vault.address}`;

  const toggle = (next: boolean) => {
    row.current?.focus();
    setOpen(next);
  };

  return (
    <li
      ref={row}
      tabIndex={-1}
      aria-labelledby={amountId}
      style={{ animationDelay: `${Math.min(order, 10) * 60}ms` }}
      className={`rise-in first:pt-0 last:pb-0 ${closed ? "py-6" : "py-8"}`}
    >
      <div className="grid gap-x-10 gap-y-5 md:grid-cols-[minmax(0,1fr)_220px]">
        <div className={closed ? "md:col-span-full" : ""}>
          <div className="flex items-center gap-3 max-md:justify-between">
            <h3
              id={amountId}
              className={`${numeric} leading-tight ${closed ? "text-xl" : "text-[32px]"}`}
            >
              {formatUsd(vault.netCents)} <span className="text-base text-mist">USDT</span>
            </h3>
            <VaultStatusBadge status={vault.status} />
          </div>
          {!closed && (
            <div className="mt-5">
              <Facts vault={vault} expired={expired} />
            </div>
          )}
          <p
            role="status"
            className={`leading-relaxed text-pretty ${closed ? "mt-1 text-mist" : "mt-5"}`}
          >
            {running ? runningMessage[job.action] : describe(vault, expired)}
          </p>
          {closed && (
            <div className="mt-1 -mb-4 [&>details]:border-0">
              <Disclosure summary="Details">
                <Facts vault={vault} expired={expired} />
              </Disclosure>
            </div>
          )}
        </div>

        {action === "revoke" && !open && !running && (
          <button type="button" onClick={() => toggle(true)} className={`${dangerAction} w-full`}>
            Revoke to ZEC
          </button>
        )}
        {action === "sweep" && !open && (
          <button type="button" onClick={() => toggle(true)} className={`${primaryAction} w-full`}>
            <span>
              Sweep to <span className="normal-case">0x</span>
            </span>
          </button>
        )}
        {action === "shield" && (
          <button
            type="button"
            onClick={() => {
              row.current?.focus();
              void shield(vault.address);
            }}
            disabled={running}
            className={`${payAction} w-full`}
          >
            {running ? "Shielding" : "Shield in NoirWallet"}
          </button>
        )}
      </div>

      {open && action === "revoke" && plan.kind === "swap" && (
        <RevokeConfirm
          vault={vault}
          swapCents={plan.swapCents}
          onConfirm={() => {
            toggle(false);
            void revoke(vault.address);
          }}
          onCancel={() => toggle(false)}
        />
      )}
      {open && action === "sweep" && plan.kind === "sweep" && (
        <SweepForm
          vault={vault}
          sweepCents={plan.sweepCents}
          running={running}
          onLeave={() => row.current?.focus()}
          onCancel={() => toggle(false)}
        />
      )}
      {job?.phase === "failed" && job.action === action && (
        <p role="alert" className="mt-4 text-[15px] text-signal-text">
          That did not go through. Try again.
        </p>
      )}
    </li>
  );
};
