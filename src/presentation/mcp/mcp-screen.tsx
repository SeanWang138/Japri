import { Panel } from "@/presentation/app-shell/boxes";
import { note, title } from "@/presentation/app-shell/styles";
import { ConnectSwitchboard } from "./connect-switchboard";
import { DemoForm } from "./demo-form";
import { DemoTerminal } from "./demo-terminal";
import { KeyBoundary } from "./key-boundary";

const intro = "mt-3 leading-relaxed text-mist";

export const McpScreen = () => (
  <div className="mx-auto grid w-full max-w-[1000px] grid-cols-1 gap-4">
    <Panel className="grid gap-x-16 gap-y-14 md:grid-cols-2">
      <div className="min-w-0 space-y-6">
        <div>
          <h1 className={title}>Connect your AI agent</h1>
          <p className={intro}>
            Add Japri once, then give your agent a link. It claims into its own wallet, and the keys
            stay on your machine.
          </p>
        </div>
        <ConnectSwitchboard />
        <p className={note}>
          Preview, not published yet. The @japri/mcp package is not out, so this setup will not run
          today.
        </p>
      </div>
      <div className="min-w-0 space-y-6">
        <div>
          <h2 className={title}>Try it</h2>
          <p className={intro}>
            See what your agent would do with one Japri link. This runs in your browser with
            simulated funds.
          </p>
        </div>
        <DemoForm />
        <DemoTerminal />
      </div>
    </Panel>
    <KeyBoundary />
  </div>
);
