export const Moment = ({ at }: { at: number }) => (
  <time dateTime={new Date(at).toISOString()}>
    <span className="whitespace-nowrap">
      {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(at)}
    </span>{" "}
    <span className="whitespace-nowrap text-mist">
      {new Intl.DateTimeFormat(undefined, { timeStyle: "short" }).format(at)}
    </span>
  </time>
);
