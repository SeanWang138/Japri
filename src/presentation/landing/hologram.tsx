const layers = ["hologram-ghost-cool", "hologram-ghost-warm", "hologram-fill", "hologram-edge"];

export const Hologram = () => (
  <>
    <div data-motion="hologram-beam" className="hologram-beam" />
    <div data-motion="hologram" className="hologram">
      {layers.map((layer) => (
        <span key={layer} data-layer={layer} className={`hologram-layer ${layer}`}>
          JAPRI
        </span>
      ))}
      <div data-layer="scan" className="hologram-scan" />
    </div>
  </>
);
