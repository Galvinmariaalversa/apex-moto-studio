import { useState } from "react";
import { motion } from "framer-motion";
import "./showroom.css";
const pictures = import.meta.glob("./stills/*.webp", {
  eager: true,
  import: "default",
}) as Record<string, string>;
const photo = (i: number) => pictures["./stills/" + i + ".webp"];
const details = [
  [
    "Light signature",
    "V4R",
    "Twin LED strips follow the leading edge of the fairing. Look below them for the stacked winglets that frame the front wheel.",
  ],
  [
    "Exposed engine",
    "S9",
    "With the side panels stripped back, you can follow four polished pipes from the cylinder heads to the exhaust.",
  ],
  [
    "Rider controls",
    "V4R",
    "Clip-on handlebars sit either side of a narrow shift display. A row of lights above the gear indicator marks the rev range.",
  ],
];
const measures = ["Power", "Torque", "Weight", "0–100 km/h", "Redline"];
const units = ["HP", "Nm", "kg", "s", "rpm"];
const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.08 },
  transition: { duration: 0.6 },
};
interface Props {
  bikes: { name: string; suffix: string; type: string; spec: number[] }[];
  model: number;
  open: (i: number, act: number) => void;
  jump: (i: number) => void;
  reserve: () => void;
}
export function Showroom({ bikes, model, open, jump, reserve }: Props) {
  const [metric, setMetric] = useState(0),
    [detail, setDetail] = useState(0);
  const name = (i: number) => bikes[i].name + bikes[i].suffix;
  const values = bikes.map((b) => b.spec[metric]);
  const leader = values.indexOf(
    [2, 3].includes(metric) ? Math.min(...values) : Math.max(...values),
  );
  return (
    <div className="catalog">
      <div className="subnav">
        <button onClick={() => jump(0)} className="brand">
          <svg width="36" height="26" viewBox="0 0 50 32" fill="#ff302e">
            <path d="M0 30 23 2h9L10 30zm16 0L34 7l16 23H38l-5-9-7 9z" />
          </svg>
          APEX<span>MOTO</span>
        </button>
        <div>
          {["Lineup", "Compare", "Design", "Viewing"].map((s, i) => (
            <button key={s} onClick={() => jump(i + 5)}>
              {s}
            </button>
          ))}
        </div>
        <button onClick={() => jump(4)}>
          3D studio <Arrow />
        </button>
      </div>
      <div className="block-inner" id="lineup">
        <motion.div {...reveal} className="lead">
          <div>
            <div className="eyebrow">01 / Motorcycles</div>
            <h2>
              The lineup<em>.</em>
            </h2>
          </div>
          <p>
            Select a motorcycle to rotate it in the studio and try different
            finishes.
          </p>
        </motion.div>
        <div className="tiles">
          {bikes.map((b, i) => (
            <motion.button
              {...reveal}
              className={"tile t" + i}
              key={i}
              onClick={() => open(i, 4)}
              aria-label={"View " + name(i) + " in 3D"}
            >
              <div className="tile-head">
                <div>
                  <h3>
                    {b.name}
                    <em>{b.suffix}</em>
                  </h3>
                  <p>{b.type}</p>
                </div>
                <span className="circle">
                  <Arrow />
                </span>
              </div>
              <img
                src={photo(i)}
                alt={b.type}
                loading="lazy"
                width="840"
                height="480"
              />
              <div className="tile-foot">
                <span>
                  {b.spec[0]} HP &nbsp; / &nbsp; {b.spec[2]} KG
                </span>
                <span>{model === i ? "● In studio" : "View in 3D"}</span>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
      <div id="compare" className="block-inner paper">
        <motion.div {...reveal}>
          <div className="eyebrow">02 / Model comparison</div>
          <h2>
            By the numbers<em>.</em>
          </h2>
          <div className="metrics">
            {measures.map((m, i) => (
              <button
                key={m}
                aria-pressed={metric === i}
                onClick={() => setMetric(i)}
              >
                {m}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            {values.map((val, i) => (
              <button
                className={"reading " + (leader === i ? "leader" : "")}
                key={i}
                onClick={() => open(i, 4)}
                aria-label={
                  name(i) + " " + val + " " + units[metric] + ", view in studio"
                }
              >
                <b>{name(i)}</b>
                <div>
                  <motion.i
                    initial={{ width: 0 }}
                    whileInView={{
                      width: (val / Math.max(...values)) * 100 + "%",
                    }}
                    transition={{ duration: 0.65 }}
                  />
                </div>
                <strong>
                  {val.toLocaleString("en-US")} <small>{units[metric]}</small>
                </strong>
                <span>
                  <Arrow />
                </span>
              </button>
            ))}
          </div>
          <p className="caption">
            Concept specifications. Red marks the{" "}
            {
              [
                "highest power",
                "highest torque",
                "lowest weight",
                "quickest acceleration",
                "highest redline",
              ][metric]
            }
            .
          </p>
        </motion.div>
      </div>
      <div className="block-inner design" id="design">
        <div>
          <div className="eyebrow">03 / Engineering</div>
          <h2>
            In detail<em>.</em>
          </h2>
          {details.map(([title, bike, copy], i) => (
            <div key={title} className="feature">
              <button aria-expanded={detail === i} onClick={() => setDetail(i)}>
                <span>0{i + 1}</span>
                {title}
                <b>{detail === i ? "−" : "+"}</b>
              </button>
              {detail === i && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <p>{copy}</p>
                  <button
                    className="deep"
                    onClick={() => open(i === 1 ? 2 : 0, [0, 1, 3][i])}
                  >
                    Explore {bike} in 3D <Arrow />
                  </button>
                </motion.div>
              )}
            </div>
          ))}
        </div>
        <div className="macro">
          <motion.img
            src={photo(detail + 4)}
            alt={details[detail][0]}
            key={detail}
            initial={{ scale: 1.12, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.7 }}
          />
          <span>
            {details[detail][1]} &nbsp; / &nbsp; 0{detail + 1} — 03
          </span>
        </div>
      </div>
      <div className="invite block-inner" id="viewing">
        <img
          src={photo(7)}
          loading="lazy"
          alt="Rear three-quarter view of the crimson V4R"
        />
        <motion.div {...reveal}>
          <div className="eyebrow">04 / Private viewing</div>
          <h2>
            Take the
            <br />
            rider’s seat<em>.</em>
          </h2>
          <p>
            Choose a private viewing or test ride. Prepare a request with your
            preferred date to share with your dealer.
          </p>
          <button className="cta" onClick={reserve}>
            Request a viewing{" "}
            <span>
              <Arrow />
            </span>
          </button>
        </motion.div>
      </div>
      <div className="end">
        <button onClick={() => jump(0)} className="brand">
          APEX<span>MOTO</span>
        </button>
        <p>Independent motorcycle design concept</p>
        <button onClick={() => jump(0)}>Back to top ↑</button>
      </div>
    </div>
  );
}

function Arrow() {
  return (
    <svg
      aria-hidden="true"
      width="1.18em"
      height="1.18em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      style={{ display: "inline-block", verticalAlign: "middle" }}
    >
      <path d="M5 19 19 5M6 5h13v13" />
    </svg>
  );
}
