import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { motion, AnimatePresence } from "framer-motion";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Scene, { drive } from "./Scene";
import { colors } from "./bike";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/space-grotesk/latin-700.css";
import "./style.css";
import { Showroom } from "./Showroom";
import {
  BIKES,
  CHAPTERS,
  PAINTS,
  LIGHTS,
  BikeModelId,
  PaintId,
  Chapter,
  ShowroomSection,
  LightMode,
  type BikeSpec,
  type ScrollTarget,
} from "./data/bikes";

gsap.registerPlugin(ScrollTrigger);

const chapterLabels: Record<Chapter, string> = {
  [Chapter.Overview]: "Overview",
  [Chapter.Powertrain]: "Powertrain",
  [Chapter.Aerodynamics]: "Aerodynamics",
  [Chapter.Cockpit]: "Cockpit",
  [Chapter.Collection]: "Collection",
};

const chapterHeadings: Record<
  | typeof Chapter.Powertrain
  | typeof Chapter.Aerodynamics
  | typeof Chapter.Cockpit,
  string
> = {
  [Chapter.Powertrain]: "Raw power",
  [Chapter.Aerodynamics]: "Airflow",
  [Chapter.Cockpit]: "Rider view",
};

const sectionIds: Record<ShowroomSection, string> = {
  [ShowroomSection.Lineup]: "lineup",
  [ShowroomSection.Compare]: "compare",
  [ShowroomSection.Design]: "design",
  [ShowroomSection.Viewing]: "viewing",
};

const menuEntries: readonly { target: ScrollTarget; label: string }[] = [
  ...CHAPTERS.map((c) => ({ target: c.id, label: c.label })),
  { target: ShowroomSection.Lineup, label: "Lineup" },
  { target: ShowroomSection.Compare, label: "Compare" },
  { target: ShowroomSection.Design, label: "Design" },
  { target: ShowroomSection.Viewing, label: "Viewing" },
];

const heroStats: readonly {
  key: keyof BikeSpec;
  label: string;
  unit: string;
}[] = [
  { key: "power", label: "Power", unit: "HP" },
  { key: "torque", label: "Torque", unit: "Nm" },
  { key: "weight", label: "Weight", unit: "kg" },
  { key: "zeroToHundred", label: "0–100 km/h", unit: "s" },
];

const powertrainStats: readonly { key: keyof BikeSpec; unit: string }[] = [
  { key: "power", unit: "HP" },
  { key: "torque", unit: "Nm" },
  { key: "redline", unit: "RPM redline" },
];

type PanelType = "" | "Chapters" | "Configure" | "Reserve a ride";

const paths = {
  arrow: "M4 12h16m-7-7 7 7-7 7",
  up: "M5 19 19 5M6 5h13v13",
  tune: "M2 7h5m4 0h11M2 17h11m4 0h5M7 4h4v6H7zM13 14h4v6h-4z",
  close: "M5 5l14 14M19 5 5 19",
  menu: "M2 8h20M2 16h20",
  expand: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
};
function Icon({ id }: { id: keyof typeof paths }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      width="19"
      height="19"
      stroke="currentColor"
      strokeWidth="1.6"
      fill="none"
    >
      <path d={paths[id]} />
    </svg>
  );
}
function NumberRoll({ value }: { value: number }) {
  const el = useRef<HTMLSpanElement>(null!);
  useEffect(() => {
    const o = { n: Number(el.current!.innerText) || 0 };
    const tween = gsap.to(o, {
      n: value,
      duration: 0.75,
      ease: "power3.out",
      onUpdate() {
        if (el.current) el.current.innerText = o.n.toFixed(value % 1 ? 1 : 0);
      },
    });
    return () => {
      tween.kill();
    };
  }, [value]);
  return <span ref={el} />;
}
function clampZoom(zoom: number) {
  return Math.min(1.45, Math.max(0.65, zoom));
}
function App() {
  const [visible, setVisible] = useState(true),
    [viewing, setViewing] = useState(false),
    [model, setModel] = useState<BikeModelId>(BikeModelId.V4R),
    [paint, setPaint] = useState<PaintId>(PaintId.RacingCrimson),
    [light, setLight] = useState<LightMode>(LightMode.DarkStudio),
    [act, setAct] = useState<Chapter>(Chapter.Overview),
    [panel, setPanel] = useState<PanelType>(""),
    [progress, setProgress] = useState(0),
    [saved, setSaved] = useState(""),
    [full, setFull] = useState(false),
    [autoRotate, setAutoRotate] = useState(false),
    [lightsOn, setLightsOn] = useState(true);
  const bike = BIKES[model],
    lenis = useRef<Lenis | null>(null),
    dialog = useRef<HTMLDialogElement>(null),
    stage = useRef<HTMLDivElement>(null),
    pointers = useRef<Map<number, { x: number; y: number }>>(new Map()),
    pinchDist = useRef<number | null>(null);
  useEffect(() => {
    const smooth = new Lenis({ autoRaf: true, lerp: 0.094 });
    lenis.current = smooth;
    smooth.on("scroll", ScrollTrigger.update);
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "100px" },
    );
    observer.observe(stage.current!);
    const trigger = ScrollTrigger.create({
      trigger: ".tour",
      start: "top top",
      end: "bottom bottom",
      onUpdate: (e) => {
        drive.scroll = e.progress * Chapter.Collection;
        setAct(Math.round(drive.scroll) as Chapter);
      },
    });
    const tl = gsap
      .timeline()
      .to(
        { n: 0 },
        {
          n: 100,
          duration: 1.32,
          ease: "power2.inOut",
          onUpdate: function () {
            setProgress(Math.floor(this.targets()[0].n));
          },
        },
      )
      .to(drive, { intro: 1, duration: 1.5, ease: "power2.out" });
    document.onfullscreenchange = () => setFull(!!document.fullscreenElement);
    return () => {
      smooth.destroy();
      observer.disconnect();
      trigger.kill();
      tl.kill();
    };
  }, []);
  useEffect(() => {
    if (panel) {
      dialog.current?.showModal();
      lenis.current?.stop();
    } else {
      dialog.current?.close();
      lenis.current?.start();
    }
  }, [panel]);
  useEffect(() => {
    drive.autoRotate = autoRotate;
  }, [autoRotate]);
  useEffect(() => {
    drive.lightsOn = lightsOn;
  }, [lightsOn]);
  function adjustZoom(delta: number) {
    drive.zoom = clampZoom(drive.zoom + delta);
  }
  function go(target: ScrollTarget) {
    setPanel("");
    const isSection = target > Chapter.Collection;
    lenis.current?.scrollTo(
      isSection
        ? document.getElementById(sectionIds[target as ShowroomSection])!
        : target * stage.current!.clientHeight,
      {
        duration:
          isSection ||
          window.scrollY > Chapter.Collection * stage.current!.clientHeight
            ? 0.85
            : 1.35,
        force: true,
        offset: isSection ? -64 : 0,
      },
    );
  }
  function change(i: number) {
    const next = ((i + BIKES.length) % BIKES.length) as BikeModelId;
    if (next === model) return;
    gsap.killTweensOf(drive, "whip");
    gsap.to(drive, {
      whip: 1,
      duration: 0.24,
      ease: "power3.in",
      onComplete() {
        setModel(next);
        setPaint(BIKES[next].paint);
        drive.whip = -1;
        gsap.to(drive, { whip: 0, duration: 0.65, ease: "power3.out" });
      },
    });
  }
  const label = bike.name + bike.suffix;
  function reserve() {
    setViewing(false);
    setSaved("");
    setPanel("Reserve a ride");
  }
  return (
    <main>
      <div className="tour">
        <div
          className={"sticky top-0 h-dvh studio light" + light}
          ref={stage}
          data-immersive={full && !document.fullscreenElement}
        >
          <div className="beams" />
          <div className="world" style={{ opacity: progress === 100 ? 1 : 0 }}>
            <Scene
              visible={visible}
              model={model}
              paint={paint}
              light={light}
            />
          </div>
          <div className="shade" />
          {act === Chapter.Aerodynamics && (
            <div className="wind">
              {Array.from({ length: 10 }, (_, i) => (
                <i
                  key={i}
                  style={{ top: i * 4 + "%", animationDelay: -i * 0.37 + "s" }}
                />
              ))}
            </div>
          )}
          {act === Chapter.Collection && (
            <div
              className="turn"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                pointers.current.set(e.pointerId, {
                  x: e.clientX,
                  y: e.clientY,
                });
                drive.dragging = true;
                if (pointers.current.size === 2) {
                  const [a, b] = Array.from(pointers.current.values());
                  pinchDist.current = Math.hypot(a.x - b.x, a.y - b.y);
                }
              }}
              onPointerMove={(e) => {
                if (!pointers.current.has(e.pointerId)) return;
                pointers.current.set(e.pointerId, {
                  x: e.clientX,
                  y: e.clientY,
                });
                if (pointers.current.size === 2) {
                  const [a, b] = Array.from(pointers.current.values());
                  const dist = Math.hypot(a.x - b.x, a.y - b.y);
                  if (pinchDist.current && dist > 0) {
                    drive.zoom = clampZoom(
                      drive.zoom * (pinchDist.current / dist),
                    );
                  }
                  pinchDist.current = dist;
                } else if (
                  pointers.current.size === 1 &&
                  e.currentTarget.hasPointerCapture(e.pointerId)
                ) {
                  drive.yaw -= e.movementX * 0.01;
                  drive.pitch = Math.min(
                    0.34,
                    Math.max(-1, drive.pitch - e.movementY * 0.008),
                  );
                }
              }}
              onPointerUp={(e) => {
                pointers.current.delete(e.pointerId);
                if (pointers.current.size < 2) pinchDist.current = null;
                if (pointers.current.size === 0) drive.dragging = false;
              }}
              onPointerCancel={(e) => {
                pointers.current.delete(e.pointerId);
                if (pointers.current.size < 2) pinchDist.current = null;
                if (pointers.current.size === 0) drive.dragging = false;
              }}
            />
          )}
          <header className="flex items-center justify-between">
            <button className="brand" onClick={() => go(Chapter.Overview)}>
              <svg width="45" height="32" viewBox="0 0 50 32" fill="#ff302e">
                <path d="M0 30 23 2h9L10 30zm16 0L34 7l16 23H38l-5-9-7 9z" />
              </svg>
              APEX<span>MOTO</span>
            </button>
            <nav className="flex gap-8">
              {CHAPTERS.map((chapter) => (
                <button
                  key={chapter.id}
                  className={act === chapter.id ? "on" : ""}
                  onClick={() => go(chapter.id)}
                >
                  {chapter.label}
                </button>
              ))}
            </nav>
            <button className="reserve" onClick={reserve}>
              Reserve a ride <Icon id="up" />
            </button>
            <button
              className="menu"
              aria-label="Menu"
              onClick={() => setPanel("Chapters")}
            >
              <Icon id="menu" />
            </button>
          </header>
          <AnimatePresence>
            <motion.article
              key={act}
              initial={{ opacity: 0.15, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.24 }}
              className={"act" + act}
            >
              <div className="eyebrow">
                {act === Chapter.Overview
                  ? "Apex " + bike.type
                  : label + " / " + chapterLabels[act]}
              </div>
              {act === Chapter.Overview || act === Chapter.Collection ? (
                <>
                  <motion.h1
                    key={label}
                    initial={{ opacity: 0, x: -32 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={model === BikeModelId.VoltX ? "long" : ""}
                  >
                    {bike.name}
                    <em>{bike.suffix}</em>
                  </motion.h1>
                  <div className="stats">
                    {heroStats.map(({ key, label: statLabel, unit }) => (
                      <div key={statLabel}>
                        <strong>
                          <NumberRoll value={bike.spec[key]} />{" "}
                          <small>{unit}</small>
                        </strong>
                        <p>{statLabel}</p>
                      </div>
                    ))}
                  </div>
                  {act === Chapter.Overview ? (
                    <button
                      className="cta"
                      onClick={() => go(ShowroomSection.Lineup)}
                    >
                      Explore collection <Icon id="up" />
                    </button>
                  ) : (
                    <div className="swatches">
                      {colors.map((c, i) => (
                        <button
                          key={c}
                          title={PAINTS[i]}
                          aria-label={PAINTS[i]}
                          aria-pressed={paint === i}
                          style={{ background: c }}
                          onClick={() => setPaint(i as PaintId)}
                        />
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <h2>
                    {chapterHeadings[act]}
                    <em>.</em>
                  </h2>
                  {act === Chapter.Powertrain ? (
                    <div className="data">
                      {powertrainStats.map(({ key, unit }, k) => (
                        <div key={key}>
                          <i id={"line" + k} />
                          <NumberRoll value={bike.spec[key]} /> {unit}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p>
                      {act === Chapter.Aerodynamics
                        ? model === BikeModelId.S9
                          ? "A low saddle and an open frame define the café silhouette."
                          : "Flow lines trace the screen, sculpted tank and raised tail."
                        : "Twin fork tops frame a compact digital shift display."}
                    </p>
                  )}
                  <button
                    className="cta"
                    onClick={() => go((act + 1) as ScrollTarget)}
                  >
                    {chapterLabels[(act + 1) as Chapter]} <Icon id="arrow" />
                  </button>
                </>
              )}
            </motion.article>
          </AnimatePresence>
          {act === Chapter.Collection && (
            <div className="orbitHint">
              <span className="orbitLabel">↔ &nbsp; Drag to orbit</span>
              <div className="orbitControls">
                <button
                  type="button"
                  aria-pressed={autoRotate}
                  onClick={() => setAutoRotate((v) => !v)}
                >
                  Auto-rotate
                </button>
                <button
                  type="button"
                  aria-pressed={lightsOn}
                  onClick={() => setLightsOn((v) => !v)}
                >
                  Lights
                </button>
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => adjustZoom(0.15)}
                >
                  Zoom -
                </button>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => adjustZoom(-0.15)}
                >
                  Zoom +
                </button>
                <button
                  type="button"
                  className="orbitReset"
                  onClick={() => {
                    drive.pitch = drive.yaw = 0;
                    drive.zoom = 1;
                  }}
                >
                  Reset
                </button>
              </div>
            </div>
          )}
          <footer className="flex items-center justify-between">
            <div className="switcher flex items-center">
              <button
                className="circle rotate-180"
                aria-label="Previous motorcycle"
                onClick={() => change(model - 1)}
              >
                <Icon id="arrow" />
              </button>
              <button
                className="circle"
                aria-label="Next motorcycle"
                onClick={() => change(model + 1)}
              >
                <Icon id="arrow" />
              </button>
              <b>0{model + 1}</b>
              <div className="meter">
                <i
                  style={{ width: ((model + 1) / BIKES.length) * 100 + "%" }}
                />
              </div>
              04
            </div>
            <button
              className="scrollcue"
              onClick={() => go((act + 1) as ScrollTarget)}
            >
              <span className="mouse" />
              {act === Chapter.Overview
                ? "Scroll to ignite"
                : act === Chapter.Collection
                  ? "See the lineup"
                  : "Scroll to explore"}
            </button>
            <div className="tools flex items-center">
              <button
                className="flex gap-3 items-center"
                onClick={() => setPanel("Configure")}
                aria-label="Configure"
              >
                <Icon id="tune" />
                <span>Configure</span>
              </button>
              <button
                aria-label="Toggle fullscreen"
                onClick={() => {
                  if (full && !document.fullscreenElement) setFull(false);
                  else if (document.fullscreenElement)
                    document.exitFullscreen();
                  else if (document.documentElement.requestFullscreen)
                    document.documentElement
                      .requestFullscreen()
                      .catch(() => setFull(!full));
                  else setFull(!full);
                }}
              >
                <Icon id={full ? "close" : "expand"} />
              </button>
            </div>
          </footer>
          <dialog
            ref={dialog}
            onCancel={() => setPanel("")}
            onClick={(e) => {
              if (e.target === dialog.current) setPanel("");
            }}
          >
            <section data-lenis-prevent>
              <button
                aria-label="Close"
                className="circle float-right"
                onClick={() => setPanel("")}
              >
                <Icon id="close" />
              </button>
              <div className="eyebrow">Apex Moto / {label}</div>
              <h3>{panel}</h3>
              {panel === "Chapters" ? (
                menuEntries.map((entry, i) => (
                  <button
                    key={entry.label}
                    className="row"
                    onClick={() => go(entry.target)}
                  >
                    0{i + 1} &nbsp; {entry.label}
                    <Icon id="arrow" />
                  </button>
                ))
              ) : panel === "Configure" ? (
                <>
                  <label>
                    Motorcycle
                    <select
                      value={model}
                      onChange={(e) => change(Number(e.target.value))}
                    >
                      {BIKES.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name + b.suffix} • {b.type}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>Finish / {PAINTS[paint]}</label>
                  <div className="swatches">
                    {colors.map((c, i) => (
                      <button
                        key={c}
                        aria-label={PAINTS[i]}
                        aria-pressed={paint === i}
                        style={{ background: c }}
                        onClick={() => setPaint(i as PaintId)}
                      />
                    ))}
                  </div>
                  <label>Studio lighting</label>
                  {LIGHTS.map((mode) => (
                    <button
                      key={mode.id}
                      className="row"
                      aria-pressed={light === mode.id}
                      onClick={() => setLight(mode.id)}
                    >
                      {mode.label} {light === mode.id ? "●" : "○"}
                    </button>
                  ))}
                  <button className="cta" onClick={() => setPanel("")}>
                    View motorcycle <Icon id="arrow" />
                  </button>
                </>
              ) : (
                panel &&
                (saved ? (
                  <>
                    <p>
                      Request prepared for {saved}. Save the details below for
                      your dealer. No booking has been sent.
                    </p>
                    <a
                      className="cta"
                      download="APEX-request.txt"
                      href={
                        "data:text/plain;charset=utf-8," +
                        encodeURIComponent(saved)
                      }
                    >
                      Download request
                    </a>
                  </>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setSaved(
                        Array.from(new FormData(e.currentTarget).values()).join(
                          " • ",
                        ),
                      );
                    }}
                  >
                    <label>
                      Motorcycle
                      <select name="Motorcycle" defaultValue={label}>
                        {BIKES.map((b) => (
                          <option key={b.id}>{b.name + b.suffix}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Experience
                      <select
                        name="Experience"
                        defaultValue={viewing ? "Private viewing" : "Test ride"}
                      >
                        <option>Test ride</option>
                        <option>Private viewing</option>
                      </select>
                    </label>
                    <label>
                      Full name
                      <input required name="Name" autoComplete="name" />
                    </label>
                    <label>
                      Email
                      <input
                        required
                        name="Email"
                        type="email"
                        autoComplete="email"
                      />
                    </label>
                    <label>
                      Preferred date
                      <input
                        required
                        name="Date"
                        type="date"
                        min={new Date(
                          Date.now() - new Date().getTimezoneOffset() * 60000,
                        )
                          .toISOString()
                          .slice(0, 10)}
                      />
                    </label>
                    <p>
                      Prepare a request to share with your dealer. Availability
                      requires dealer confirmation.
                    </p>
                    <button className="cta">
                      Prepare request <Icon id="arrow" />
                    </button>
                  </form>
                ))
              )}
            </section>
          </dialog>
          <AnimatePresence>
            {progress < 100 && (
              <motion.div
                className="loader"
                exit={{ opacity: 0 }}
                transition={{ duration: 0.56 }}
              >
                <div>
                  APEX MOTO &nbsp; / &nbsp; {progress}%
                  <div style={{ width: progress + "%" }} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <Showroom
        bikes={BIKES}
        model={model}
        jump={go}
        open={(nextModel, chapter) => {
          drive.yaw = drive.pitch = 0;
          gsap.killTweensOf(drive, "whip");
          drive.whip = 0;
          if (nextModel !== model) {
            setModel(nextModel);
            setPaint(BIKES[nextModel].paint);
          }
          go(chapter);
        }}
        reserve={() => {
          reserve();
          setViewing(true);
        }}
      />
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
