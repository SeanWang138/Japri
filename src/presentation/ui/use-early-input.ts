import { useEffect, useEffectEvent, type RefObject } from "react";
import { amountIn, draftNetCents, type AmountUnit, type Draft } from "@/domain/handoff";

export const useEarlyInput = (
  form: RefObject<HTMLFormElement | null>,
  draft: Draft,
  editDraft: (changes: Partial<Draft>) => void,
) => {
  const adopt = useEffectEvent((fields: FormData) => {
    const amount = String(fields.get("amount") ?? draft.amount);
    const unit = (fields.get("amount-unit") ?? draft.unit) as AmountUnit;
    const locked = fields.has("locked");
    if (amount === draft.amount && unit === draft.unit && locked === draft.locked) return;

    const netCents = draftNetCents(draft);
    const converted = amount === draft.amount && unit !== draft.unit && netCents !== null;
    editDraft({ unit, locked, amount: converted ? amountIn(unit, netCents) : amount });
  });

  useEffect(() => {
    if (form.current) adopt(new FormData(form.current));
  }, [form]);
};
