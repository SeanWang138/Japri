import { inputField, label } from "@/presentation/app-shell/styles";
import { useCreate } from "@/presentation/create/use-create";

export const LockFields = () => {
  const { draft, error, editDraft } = useCreate();
  const invalid = error?.source === "lock";

  return (
    <div>
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          name="locked"
          checked={draft.locked}
          onChange={(event) => editDraft({ locked: event.target.checked })}
          className="size-5 accent-beam"
        />
        Lock with a question
      </label>
      {draft.locked && (
        <div className="rise-in mt-2 space-y-4">
          <div>
            <label htmlFor="question" className={label}>
              Question
            </label>
            <input
              id="question"
              autoComplete="off"
              maxLength={200}
              placeholder="Where did we first meet?"
              value={draft.question}
              onChange={(event) => editDraft({ question: event.target.value })}
              aria-invalid={invalid && !draft.question.trim()}
              aria-describedby="lock-hint"
              className={`${inputField} mt-2`}
            />
          </div>
          <div>
            <label htmlFor="answer" className={label}>
              Answer
            </label>
            <input
              id="answer"
              autoComplete="off"
              value={draft.answer}
              onChange={(event) => editDraft({ answer: event.target.value })}
              aria-invalid={invalid && !draft.answer.trim()}
              aria-describedby="lock-hint"
              className={`${inputField} mt-2`}
            />
          </div>
          <p
            id="lock-hint"
            role={invalid ? "alert" : undefined}
            className={`text-sm leading-normal ${invalid ? "text-signal-text" : "text-mist"}`}
          >
            {invalid
              ? error.message
              : "Only the question travels with the link. Capital letters in the answer do not matter."}
          </p>
        </div>
      )}
    </div>
  );
};
