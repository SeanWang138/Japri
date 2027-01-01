import { CopyAction } from "@/presentation/app-shell/copy-action";
import { code, label, primaryAction, textAction } from "@/presentation/app-shell/styles";
import { useCreate, useSentLink } from "@/presentation/create/use-create";

const closing = {
  claimed: "They have the money. Nothing is left to take back.",
  "taken-back": "You took this money back. The link no longer works.",
};

export const ReadyStep = () => {
  const link = useCreate((state) => state.prepared?.link);
  const startOver = useCreate((state) => state.startOver);
  const sent = useSentLink();

  if (!link) return null;
  if (sent !== "open") {
    return (
      <div className="space-y-6">
        <p className="leading-relaxed text-mist">{closing[sent]}</p>
        <button type="button" onClick={startOver} className={`${primaryAction} w-full`}>
          Create another link
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className={label}>Your link</p>
        <div className="mt-2 rounded-lg bg-paper p-4">
          <p className={`${code} line-clamp-3 break-all`}>{link}</p>
        </div>
      </div>
      <CopyAction text={link} label="Copy link" className={`${primaryAction} w-full`} />
      <button type="button" onClick={startOver} className={textAction}>
        Create another link
      </button>
    </div>
  );
};
