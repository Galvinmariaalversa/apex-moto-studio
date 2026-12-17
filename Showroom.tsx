import { useState } from "react";
import { motion } from "framer-motion";
import "./showroom.css";

export const BikeModelId = {
  V4R: 0,
  C12: 1,
  S9: 2,
  VoltX: 3,
} as const;
export type BikeModelId = (typeof BikeModelId)[keyof typeof BikeModelId];

export const PaintId = {
  MatteCarbon: 0,
  RacingCrimson: 1,
  LiquidTitanium: 2,
  GhostWhite: 3,
} as const;
export type PaintId = (typeof PaintId)[keyof typeof PaintId];

export const Chapter = {
  Overview: 0,
  Powertrain: 1,
  Aerodynamics: 2,
  Cockpit: 3,
  Collection: 4,
} as const;
export type Chapter = (typeof Chapter)[keyof typeof Chapter];

export const ShowroomSection = {
  Lineup: 5,
  Compare: 6,
  Design: 7,
  Viewing: 8,
} as const;
export type ShowroomSection =
  (typeof ShowroomSection)[keyof typeof ShowroomSection];

export type ScrollTarget = Chapter | ShowroomSection;

export const LightMode = {
  DarkStudio: 0,
  CyberRain: 1,
  GoldenHour: 2,
} as const;
export type LightMode = (typeof LightMode)[keyof typeof LightMode];

export interface BikeSpec {
  power: number;
  torque: number;
  weight: number;
  zeroToHundred: number;
  redline: number;
}

export interface BikeModel {
  id: BikeModelId;
  name: string;
  suffix: string;
  type: string;
  spec: BikeSpec;
  paint: PaintId;
}

type SpecKey = keyof BikeSpec;

const pictures = import.meta.glob("./stills/*.webp", {
  eager: true,
  import: "default",
}) as Record<string, string>;
const photo = (i: number) => pictures["./stills/" + i + ".webp"];

interface EngineeringDetail {
  title: string;
  bikeLabel: string;
  copy: string;
  model: BikeModelId;
  chapter: Chapter;
  stillIndex: number;
}

const details: readonly EngineeringDetail[] = [
  {
    title: "Light signature",
    bikeLabel: "V4R",
    copy: "Twin LED strips follow the leading edge of the fairing. Look below them for the stacked winglets that frame the front wheel.",
    model: BikeModelId.V4R,
    chapter: Chapter.Overview,
    stillIndex: 4,
  },
  {
    title: "Exposed engine",
    bikeLabel: "S9",
    copy: "With the side panels stripped back, you can follow four polished pipes from the cylinder heads to the exhaust.",
    model: BikeModelId.S9,
    chapter: Chapter.Powertrain,
    stillIndex: 5,
  },
  {
    title: "Rider controls",
    bikeLabel: "V4R",
    copy: "Clip-on handlebars sit either side of a narrow shift display. A row of lights above the gear indicator marks the rev range.",
    model: BikeModelId.V4R,
    chapter: Chapter.Cockpit,
    stillIndex: 6,
  },
];

interface MetricMeta {
  key: SpecKey;
  label: string;
  unit: string;
  leaderNote: string;
  lowerIsBetter?: boolean;
}

const metrics: readonly MetricMeta[] = [
  { key: "power", label: "Power", unit: "HP", leaderNote: "highest power" },
  { key: "torque", label: "Torque", unit: "Nm", leaderNote: "highest torque" },
  {
    key: "weight",
    label: "Weight",
    unit: "kg",
    leaderNote: "lowest weight",
    lowerIsBetter: true,
  },
  {
    key: "zeroToHundred",
    label: "0–100 km/h",
    unit: "s",
    leaderNote: "quickest acceleration",
    lowerIsBetter: true,
  },
  {
    key: "redline",
    label: "Redline",
    unit: "rpm",
    leaderNote: "highest redline",
  },
];

const subnavLinks: readonly { label: string; target: ShowroomSection }[] = [
  { label: "Lineup", target: ShowroomSection.Lineup },
  { label: "Compare", target: ShowroomSection.Compare },
  { label: "Design", target: ShowroomSection.Design },
  { label: "Viewing", target: ShowroomSection.Viewing },
];

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.08 },
  transition: { duration: 0.6 },
};

interface Props {
  bikes: readonly BikeModel[];
  model: BikeModelId;
  open: (model: BikeModelId, act: Chapter) => void;
  jump: (target: ScrollTarget) => void;
  reserve: () => void;
}

export function Showroom({ bikes, model, open, jump, reserve }: Props) {
  const [metric, setMetric] = useState<SpecKey>("power"),
    [detail, setDetail] = useState(0);
  const currentMetric = metrics.find((m) => m.key === metric) ?? metrics[0];
  const name = (i: number) => bikes[i].name + bikes[i].suffix;
  const values = bikes.map((b) => b.spec[metric]);
  const leader = values.indexOf(
    currentMetric.lowerIsBetter ? Math.min(...values) : Math.max(...values),
  );
  const activeDetail = details[detail];
  return (
    <div className="catalog">
      <div className="subnav">
        <button onClick={() => jump(Chapter.Overview)} className="brand">
          <svg width="36" height="26" viewBox="0 0 50 32" fill="#ff302e">
            <path d="M0 30 23 2h9L10 30zm16 0L34 7l16 23H38l-5-9-7 9z" />
          </svg>
          APEX<span>MOTO</span>
        </button>
        <div>
          {subnavLinks.map(({ label, target }) => (
            <button key={label} onClick={() => jump(target)}>
              {label}
            </button>
          ))}
        </div>
        <button onClick={() => jump(Chapter.Collection)}>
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
              key={b.id}
              onClick={() => open(b.id, Chapter.Collection)}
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
                  {b.spec.power} HP &nbsp; / &nbsp; {b.spec.weight} KG
                </span>
                <span>{model === b.id ? "● In studio" : "View in 3D"}</span>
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
            {metrics.map((m) => (
              <button
                key={m.key}
                aria-pressed={metric === m.key}
                onClick={() => setMetric(m.key)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            {values.map((val, i) => (
              <button
                className={"reading " + (leader === i ? "leader" : "")}
                key={bikes[i].id}
                onClick={() => open(bikes[i].id, Chapter.Collection)}
                aria-label={
                  name(i) +
                  " " +
                  val +
                  " " +
                  currentMetric.unit +
                  ", view in studio"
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
                  {val.toLocaleString("en-US")}{" "}
                  <small>{currentMetric.unit}</small>
                </strong>
                <span>
                  <Arrow />
                </span>
              </button>
            ))}
          </div>
          <p className="caption">
            Concept specifications. Red marks the {currentMetric.leaderNote}.
          </p>
        </motion.div>
      </div>
      <div className="block-inner design" id="design">
        <div>
          <div className="eyebrow">03 / Engineering</div>
          <h2>
            In detail<em>.</em>
          </h2>
          {details.map((item, i) => (
            <div key={item.title} className="feature">
              <button aria-expanded={detail === i} onClick={() => setDetail(i)}>
                <span>0{i + 1}</span>
                {item.title}
                <b>{detail === i ? "−" : "+"}</b>
              </button>
              {detail === i && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <p>{item.copy}</p>
                  <button
                    className="deep"
                    onClick={() => open(item.model, item.chapter)}
                  >
                    Explore {item.bikeLabel} in 3D <Arrow />
                  </button>
                </motion.div>
              )}
            </div>
          ))}
        </div>
        <div className="macro">
          <motion.img
            src={photo(activeDetail.stillIndex)}
            alt={activeDetail.title}
            key={detail}
            initial={{ scale: 1.12, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.7 }}
          />
          <span>
            {activeDetail.bikeLabel} &nbsp; / &nbsp; 0{detail + 1} — 03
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
        <button onClick={() => jump(Chapter.Overview)} className="brand">
          APEX<span>MOTO</span>
        </button>
        <p>Independent motorcycle design concept</p>
        <button onClick={() => jump(Chapter.Overview)}>Back to top ↑</button>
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
