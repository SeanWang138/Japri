import { TypedOnce } from "@/presentation/motion/typed";
import { CopyButton } from "@/presentation/ui/copy-button";

const config = `{
  "mcpServers": {
    "japri": {
      "command": "npx",
      "args": ["-y", "@japri/mcp"]
    }
  }
}`;

export const McpSetup = () => (
  <section
    id="mcp"
    className="mx-auto grid max-w-6xl items-center gap-12 px-6 pt-32 md:pt-48 lg:grid-cols-2 lg:gap-20"
  >
    <div>
      <h2 data-motion="words" className="display">
        Give your agent a link, not your wallet.
      </h2>
      <p className="mt-4 text-lg text-mist">Moving ZEC always needs your approval.</p>
    </div>
    <div data-motion="panel" className="min-w-0">
      <div className="relative rounded-2xl bg-soft">
        <div className="absolute top-3 right-3">
          <CopyButton text={config} />
        </div>
        <pre className="overflow-x-auto p-6 font-mono text-sm leading-relaxed">
          <TypedOnce text={config} />
        </pre>
      </div>
      <p className="mt-3 text-sm text-mist">Preview. Not published yet.</p>
    </div>
  </section>
);
