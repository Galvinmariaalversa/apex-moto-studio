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

gsap.registerPlugin(ScrollTrigger);
const bikes = [
  {
    name: "V4",
    suffix: "R",
    type: "Superbike",
    spec: [218, 124, 172, 2.8, 15500],
    paint: 1,
  },
  {
    name: "C",
    suffix: "12",
    type: "Carbon Track Edition",
    spec: [231, 129, 165, 2.6, 16200],
    paint: 0,
  },
  {
    name: "S",
    suffix: "9",
    type: "Stealth Café Racer",
    spec: [116, 98, 188, 3.5, 10500],
    paint: 2,
  },
  {
    name: "Volt",
    suffix: "X",
    type: "Electric Hyperbike",
    spec: [246, 230, 209, 2.4, 18000],
    paint: 3,
  },
];
const chapters = [
  "Overview",
  "Powertrain",
  "Aerodynamics",
  "Cockpit",
  "Collection",
];
const paints = [
  "Matte Carbon",
  "Racing Crimson",
  "Liquid Titanium",
  "Ghost White",
];
const lights = ["Dark Studio", "Cyber Rain", "Golden Hour"];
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
function App() {
  const [visible, setVisible] = useState(true),
    [viewing, setViewing] = useState(false),
    [model, setModel] = useState(0),
    [paint, setPaint] = useState(1),
    [light, setLight] = useState(0),
    [act, setAct] = useState(0),
    [panel, setPanel] = useState(""),
    [progress, setProgress] = useState(0),
    [saved, setSaved] = useState(""),
    [full, setFull] = useState(false);
  const bike = bikes[model],
    lenis = useRef<Lenis | null>(null),
    dialog = useRef<HTMLDialogElement>(null),
    stage = useRef<HTMLDivElement>(null);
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
        drive.scroll = e.progress * 4;
        setAct(Math.round(drive.scroll));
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
  function go(i: number) {
    setPanel("");
    lenis.current?.scrollTo(
      i < 5
        ? i * stage.current!.clientHeight
        : document.getElementById(
            ["lineup", "compare", "design", "viewing"][i - 5],
          )!,
      {
        duration:
          i >= 5 || window.scrollY > 4 * stage.current!.clientHeight
            ? 0.85
            : 1.35,
        force: true,
        offset: i >= 5 ? -64 : 0,
      },
    );
  }
  function change(i: number) {
    const next = (i + 4) % 4;
    if (next === model) return;
    gsap.killTweensOf(drive, "whip");
    gsap.to(drive, {
      whip: 1,
      duration: 0.24,
      ease: "power3.in",
      onComplete() {
        setModel(next);
        setPaint(bikes[next].paint);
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
          {act === 2 && (
            <div className="wind">
              {Array.from({ length: 10 }, (_, i) => (
                <i
                  key={i}
                  style={{ top: i * 4 + "%", animationDelay: -i * 0.37 + "s" }}
                />
              ))}
            </div>
          )}
          {act === 4 && (
            <div
              className="turn"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  drive.yaw -= e.movementX * 0.01;
                  drive.pitch = Math.min(
                    0.34,
                    Math.max(-1, drive.pitch - e.movementY * 0.008),
                  );
                }
              }}
            />
          )}
          <header className="flex items-center justify-between">
            <button className="brand" onClick={() => go(0)}>
              <svg width="45" height="32" viewBox="0 0 50 32" fill="#ff302e">
                <path d="M0 30 23 2h9L10 30zm16 0L34 7l16 23H38l-5-9-7 9z" />
              </svg>
              APEX<span>MOTO</span>
            </button>
            <nav className="flex gap-8">
              {chapters.map((n, i) => (
                <button
                  key={n}
                  className={act === i ? "on" : ""}
                  onClick={() => go(i)}
                >
                  {n}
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
                {act === 0
                  ? "Apex " + bike.type
                  : label + " / " + chapters[act]}
              </div>
              {act === 0 || act === 4 ? (
                <>
                  <motion.h1
                    key={label}
                    initial={{ opacity: 0, x: -32 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={model === 3 ? "long" : ""}
                  >
                    {bike.name}
                    <em>{bike.suffix}</em>
                  </motion.h1>
                  <div className="stats">
                    {["Power", "Torque", "Weight", "0–100 km/h"].map(
                      (name, i) => (
                        <div key={name}>
                          <strong>
                            <NumberRoll value={bike.spec[i]} />{" "}
                            <small>{["HP", "Nm", "kg", "s"][i]}</small>
                          </strong>
                          <p>{name}</p>
                        </div>
                      ),
                    )}
                  </div>
                  {act === 0 ? (
                    <button className="cta" onClick={() => go(5)}>
                      Explore collection <Icon id="up" />
                    </button>
                  ) : (
                    <div className="swatches">
                      {colors.map((c, i) => (
                        <button
                          key={c}
                          title={paints[i]}
                          aria-label={paints[i]}
                          aria-pressed={paint === i}
                          style={{ background: c }}
                          onClick={() => setPaint(i)}
                        />
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <h2>
                    {["", "Raw power", "Airflow", "Rider view"][act]}
                    <em>.</em>
                  </h2>
                  {act === 1 ? (
                    <div className="data">
                      {[0, 1, 4].map((i, k) => (
                        <div key={i}>
                          <i id={"line" + k} />
                          <NumberRoll value={bike.spec[i]} />{" "}
                          {i === 0 ? "HP" : i === 1 ? "Nm" : "RPM redline"}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p>
                      {act === 2
                        ? model === 2
                          ? "A low saddle and an open frame define the café silhouette."
                          : "Flow lines trace the screen, sculpted tank and raised tail."
                        : "Twin fork tops frame a compact digital shift display."}
                    </p>
                  )}
                  <button className="cta" onClick={() => go(act + 1)}>
                    {chapters[act + 1]} <Icon id="arrow" />
                  </button>
                </>
              )}
            </motion.article>
          </AnimatePresence>
          {act === 4 && (
            <div className="orbitHint">
              ↔ &nbsp; Drag to orbit{" "}
              <button
                onClick={() => {
                  drive.pitch = drive.yaw = 0;
                  drive.zoom = 1;
                }}
              >
                Reset
              </button>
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
                <i style={{ width: (model + 1) * 25 + "%" }} />
              </div>
              04
            </div>
            <button className="scrollcue" onClick={() => go(act + 1)}>
              <span className="mouse" />
              {act === 0
                ? "Scroll to ignite"
                : act === 4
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
                [...chapters, "Lineup", "Compare", "Design", "Viewing"].map(
                  (c, i) => (
                    <button key={c} className="row" onClick={() => go(i)}>
                      0{i + 1} &nbsp; {c}
                      <Icon id="arrow" />
                    </button>
                  ),
                )
              ) : panel === "Configure" ? (
                <>
                  <label>
                    Motorcycle
                    <select
                      value={model}
                      onChange={(e) => change(+e.target.value)}
                    >
                      {bikes.map((b, i) => (
                        <option key={i} value={i}>
                          {b.name + b.suffix} • {b.type}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>Finish / {paints[paint]}</label>
                  <div className="swatches">
                    {colors.map((c, i) => (
                      <button
                        key={c}
                        aria-label={paints[i]}
                        aria-pressed={paint === i}
                        style={{ background: c }}
                        onClick={() => setPaint(i)}
                      />
                    ))}
                  </div>
                  <label>Studio lighting</label>
                  {lights.map((l, i) => (
                    <button
                      key={l}
                      className="row"
                      aria-pressed={light === i}
                      onClick={() => setLight(i)}
                    >
                      {l} {light === i ? "●" : "○"}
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
                        {bikes.map((b) => (
                          <option key={b.name}>{b.name + b.suffix}</option>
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
        bikes={bikes}
        model={model}
        jump={go}
        open={(i, chapter) => {
          drive.yaw = drive.pitch = 0;
          gsap.killTweensOf(drive, "whip");
          drive.whip = 0;
          if (i !== model) {
            setModel(i);
            setPaint(bikes[i].paint);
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
