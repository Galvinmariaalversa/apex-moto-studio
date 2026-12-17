import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
type V = [number, number, number];
const pi = Math.PI,
  v = (p: V) => new T.Vector3(...p);
export const colors = ["#25262b", "#df0b19", "#999ca2", "#eeeeed"];
export function motorcycle(model: number, finish: number) {
  const cafe = model === 2,
    electric = model === 3,
    track = model === 1;
  const group = new T.Group();
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  const metal = (color: string, roughness = 0.36, metalness = 0.68) =>
    new T.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      side: T.DoubleSide,
    });
  const paint = metal(colors[finish], finish === 0 ? 0.47 : 0.22, 0.44),
    black = metal("#18191c"),
    tire = metal("#101013", 0.58, 0.08),
    steel = metal("#979698", 0.24, 0.92),
    alloy = metal("#46454a"),
    gold = metal("#ec9c3a", 0.24),
    glass = metal("#12141a", 0.11),
    red = metal("#d9091c"),
    voids = metal("#030305", 0.85, 0.1);
  const led = new T.MeshBasicMaterial({ color: new T.Color(4, 5, 6) }),
    lamp = new T.MeshBasicMaterial({ color: new T.Color(5, 0.01, 0.01) }),
    accent = electric
      ? new T.MeshBasicMaterial({ color: new T.Color(0.1, 2, 3) })
      : finish === 1
        ? black
        : red;
  led.name = "ignition";
  function add(
    g: T.BufferGeometry,
    m: T.Material,
    p: V = [0, 0, 0],
    r: V = [0, 0, 0],
  ) {
    g.rotateX(r[0]);
    g.rotateY(r[1]);
    g.rotateZ(r[2]);
    g.translate(...p);
    const geo = g.index ? g.toNonIndexed() : g;
    geo.deleteAttribute("uv");
    if (!batches.has(m)) batches.set(m, []);
    batches.get(m)!.push(geo);
  }
  function rod(a: V, b: V, r: number, m: T.Material, r2 = r, n = 16) {
    const d = v(b).sub(v(a)),
      g = new T.CylinderGeometry(r2, r, d.length(), n);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        d.normalize(),
      ),
    );
    add(g, m, v(a).lerp(v(b), 0.5).toArray());
  }
  const pipe = (pts: V[], r: number, m: T.Material) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v)), 24, r, 8), m);
  const box = (p: V, d: V, m: T.Material, z = 0) =>
    add(new T.BoxGeometry(...d), m, p, [0, 0, z]);
  const ring = (
    x: number,
    y: number,
    z: number,
    r: number,
    w: number,
    m: T.Material,
    a = 2 * pi,
    rot = 0,
  ) => add(new T.TorusGeometry(r, w, 10, 64, a), m, [x, y, z], [0, 0, rot]);
  // Cross sections run from the nose to the tail. Each station defines lower and upper edges and outer width.
  function shell(rows: number[][], m: T.Material) {
    const pos: number[] = [],
      ids: number[] = [];
    rows.forEach(([x, l, h, w], i) => {
      for (let j = 0; j < 20; j++) {
        let a = (j * pi) / 10,
          f = (n: number) => Math.sign(n) * Math.abs(n) ** 0.68;
        pos.push(
          x,
          (h + l) / 2 + ((h - l) / 2) * f(Math.cos(a)),
          w * f(Math.sin(a)),
        );
        let k = i * 20 + j,
          t = i * 20 + ((j + 1) % 20);
        if (i) ids.push(k - 20, t - 20, k, t - 20, t, k);
      }
    });
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(ids);
    g.computeVertexNormals();
    add(g, m);
  }
  // Faceted side panels with a raised central crease
  function panel(points: V[], center: V, m: T.Material) {
    for (const s of [-1, 1]) {
      const pos: number[] = [];
      points.forEach((a, i) => {
        for (const [x, y, z] of [a, points[(i + 1) % points.length], center])
          pos.push(x, y, z * s);
      });
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      add(g, m);
    }
  }
  for (const x of [-1.46, 1.46]) {
    const front = x < 0,
      w = front ? 0.137 : 0.19,
      y = 0.65;
    add(new T.TorusGeometry(0.51, 0.14, 24, 80).scale(1, 1, w / 0.14), tire, [
      x,
      y,
      0,
    ]);
    rod([x, y, -w], [x, y, w], 0.125, alloy);
    for (const s of [-1, 1]) {
      ring(x, y, s * w * 0.74, 0.423, 0.028, black);
      ring(x, y, s * w * 0.87, 0.432, 0.006, finish === 1 ? red : steel);
      ring(x, y, s * w * 0.82, 0.45, 0.004, alloy);
      ring(x, y, s * w * 0.52, 0.395, 0.023, alloy);
      const point = (a: number, r: number, z: number): V => [
        x + Math.cos(a) * r,
        y + Math.sin(a) * r,
        z * s,
      ];
      for (let i = 0; i < 5; i++) {
        let a = i * pi * 0.4;
        for (let n of [-1, 1])
          rod(
            point(a, 0.077, 0.047),
            point(a + n * 0.26, 0.4, w * 0.62),
            0.038,
            black,
            0.019,
            6,
          );
      }
      if (front || s === 1) {
        const z = w + 0.007;
        add(new T.RingGeometry(0.235, 0.313, 64), steel, [x, y, z * s]);
        for (let i = 0; i < 32; i++) {
          let a = (i * pi) / 16;
          if (i % 4 === 0) {
            rod(
              point(a, 0.09, z),
              point(a + 0.21, 0.244, z),
              0.028,
              alloy,
              0.033,
              5,
            );
            rod(
              point(a + 0.21, 0.24, z),
              point(a + 0.21, 0.24, z + 0.012),
              0.014,
              gold,
            );
          }
          for (let r of [0.262, 0.292])
            rod(
              point(a + r * 2, r, z),
              point(a + r * 2, r, z + 0.003),
              0.009,
              voids,
              0.009,
              6,
            );
        }
      }
      for (let i = 0; i < 40; i++) {
        let a = (i * pi) / 20;
        pipe(
          [
            point(a, 0.647, w * 0.22),
            point(a + 0.055, 0.62, w * 0.63),
            point(a + 0.15, 0.563, w * 0.93),
          ],
          0.005,
          voids,
        );
      }
      rod([x, y, s * w], [x, y, s * 0.265], 0.065, steel);
      rod([x, y, s * 0.265], [x, y, s * 0.276], 0.037, black, 0.037, 6);
    }
  }
  for (let s of [-1, 1]) {
    const p = (x: number, y: number, z: number): V => [x, y, z * s];
    const bar = (a: number, b: number, r: number, m: T.Material) =>
      rod(
        p(-1.46 + (a - 0.65) * 0.42, a, 0.204),
        p(-1.46 + (b - 0.65) * 0.42, b, 0.204),
        r,
        m,
      );
    bar(0.6, 1.89, 0.045, steel);
    bar(1.05, 1.94, 0.064, cafe ? black : gold);
    bar(0.59, 0.86, 0.066, alloy);
    for (let y of [1.05, 1.1, 1.72, 1.87]) bar(y, y + 0.033, 0.074, black);
    for (let j = 0; j < 3; j++) {
      const x = -1.24 + 0.023 * j,
        y = 0.8 - j * 0.063;
      rod(p(x, y, 0.144), p(x, y, 0.222), 0.065, track ? red : gold, 0.052);
      rod(p(x, y, 0.221), p(x, y, 0.233), 0.02, black, 0.018, 6);
    }
    pipe(
      [
        p(-1.24, 0.83, 0.191),
        p(-1.33, 1.09, 0.25),
        p(-1.16, 1.56, 0.22),
        p(-0.88, 1.89, 0.28),
      ],
      0.008,
      tire,
    );
    rod(p(-0.92, 1.91, 0.204), p(-0.92, 1.967, 0.204), 0.052, alloy);
    rod(p(-0.92, 1.967, 0.204), p(-0.92, 1.98, 0.204), 0.032, steel, 0.032, 6);
    for (let j = 0; j < 9; j++)
      rod(
        p(-0.813 + j * 0.01, 1.868 - j * 0.002, 0.392 + j * 0.02),
        p(-0.81 + j * 0.01, 1.868 - j * 0.002, 0.398 + j * 0.02),
        0.045,
        black,
      );
    if (!electric)
      for (let j = 0; j < 4; j++)
        rod(
          p(0.87 + j * 0.175, 0.518 + j * 0.089, 0.322 + j * 0.009),
          p(0.893 + j * 0.175, 0.53 + j * 0.089, 0.323 + j * 0.009),
          0.099 + j * 0.007,
          electric ? voids : steel,
        );

    rod(p(0.24, 0.86, 0.209), p(1.46, 0.65, 0.21), 0.142, alloy, 0.062, 6);
    rod(p(0.25, 0.59, 0.225), p(1.46, 0.65, 0.225), 0.065, black);
    rod(p(-0.86, 1.69, 0.2), p(0.28, 0.77, 0.225), 0.085, black);
    rod(p(0.15, 0.85, 0.21), p(1.41, 1.59, 0.145), 0.042, alloy);
    rod(p(0.24, 1.43, 0.18), p(1.42, 1.59, 0.14), 0.048, black);
    rod(p(0.34, 0.85, 0.25), p(0.58, 0.67, 0.35), 0.038, steel);
    rod(p(0.58, 0.67, 0.3), p(0.58, 0.67, 0.47), 0.025, alloy);
    // clip-ons, levers and controls
    rod(p(-0.95, 1.89, 0.1), p(-0.72, 1.85, 0.59), 0.029, steel);
    rod(p(-0.82, 1.87, 0.37), p(-0.72, 1.85, 0.59), 0.044, tire);
    rod(p(-0.85, 1.88, 0.31), p(-0.82, 1.87, 0.38), 0.063, black);
    box(p(-0.819, 1.924, 0.345), [0.051, 0.033, 0.052], red);
    pipe(
      [p(-0.85, 1.88, 0.31), p(-0.95, 1.87, 0.44), p(-0.88, 1.84, 0.61)],
      0.013,
      steel,
    );
    pipe(
      [p(-0.84, 1.87, 0.34), p(-0.96, 2, 0.14), p(-1, 1.55, 0.07)],
      0.012,
      black,
    );
    if (!electric) {
      for (let j = 0; j < 2; j++)
        pipe(
          [
            p(-0.53, 1.04, 0.075 + j * 0.134),
            p(-0.68, 0.77, 0.075 + j * 0.134),
            p(-0.39, 0.32, 0.075 + j * 0.134),
            p(0.51, 0.32, 0.17 + j * 0.11),
            p(0.94, 0.52, 0.32),
          ],
          0.055,
          steel,
        );
      rod(
        p(0.7, 0.43, 0.32),
        p(1.53, 0.86, 0.355),
        0.085,
        cafe ? steel : alloy,
        0.119,
      );
      rod(p(1.45, 0.82, 0.353), p(1.55, 0.87, 0.356), 0.123, steel, 0.098);
      rod(p(1.55, 0.87, 0.356), p(1.565, 0.879, 0.357), 0.078, voids);
    }
    for (let [x, y, r] of [
      [-0.15, 0.78, 0.245],
      [0.2, 0.91, 0.146],
      [0.25, 0.64, 0.092],
    ]) {
      rod(p(x, y, 0.19), p(x, y, 0.326), r, black, r * 0.93, 32);
      ring(x, y, 0.33 * s, r * 0.86, 0.012, alloy);
      ring(x, y, 0.354 * s, r * 0.495, 0.005, black);
      if (r > 0.2) {
        for (let k = 0; k < 24; k++) {
          const a = (k * Math.PI) / 12;
          rod(
            p(x + 0.152 * Math.cos(a), y + 0.152 * Math.sin(a), 0.332),
            p(
              x + 0.193 * Math.cos(a + 0.095),
              y + 0.193 * Math.sin(a + 0.095),
              0.332,
            ),
            0.008,
            alloy,
            0.006,
            5,
          );
        }
      }
      rod(
        p(x, y, 0.33),
        p(x, y, 0.35),
        r * 0.63,
        electric ? accent : alloy,
        r * 0.56,
        32,
      );
      for (let i = 0; i < 8; i++) {
        let a = (i * pi) / 4;
        rod(
          p(x + r * 0.8 * Math.cos(a), y + r * 0.8 * Math.sin(a), 0.33),
          p(x + r * 0.8 * Math.cos(a), y + r * 0.8 * Math.sin(a), 0.35),
          0.012,
          steel,
          0.012,
          6,
        );
      }
    }
  }

  box([-0.12, 1, 0], [0.89, 0.78, 0.46], black);
  for (let d of [-1, 1])
    for (let i = 0; i < 10; i++)
      box(
        [-0.135 + d * (0.19 + i * 0.014), 1.03 + i * 0.044, 0],
        [0.35, 0.021, 0.55],
        i % 3 ? alloy : steel,
        -d * 0.32,
      );
  rod([0.55, 0.85, 0], [0.55, 1.48, 0], 0.048, steel);
  for (let i = 0; i < 12; i++)
    add(
      new T.TorusGeometry(0.084, 0.015, 8, 24),
      red,
      [0.55, 1.03 + i * 0.029, 0],
      [pi / 2, 0, 0],
    );
  // tank, stepped saddle, subframe and tail
  shell(
    [
      [-0.91, 1.66, 1.69, 0.08],
      [-0.76, 1.51, 1.89, 0.25],
      [-0.51, 1.45, 2.015, 0.373],
      [-0.18, 1.46, 2.04, 0.39],
      [0.11, 1.48, 1.97, 0.34],
      [0.39, 1.5, 1.65, 0.208],
      [0.45, 1.54, 1.55, 0.14],
    ],
    paint,
  );
  rod([-0.34, 2.02, 0], [-0.34, 2.042, 0], 0.092, steel);
  rod([-0.34, 2.042, 0], [-0.34, 2.048, 0], 0.073, black);
  const lift = cafe ? 0 : 0.32;
  shell(
    [
      [0.15, 1.48, 1.58, 0.18],
      [0.4, 1.42, 1.605, 0.224],
      [0.77, 1.46, 1.62, 0.222],
      [1, 1.53, 1.63 + lift * 0.69, 0.209],
      [1.42, 1.55 + lift, 1.64 + lift, 0.124],
      [1.65, 1.59 + lift, 1.6 + lift, 0.04],
    ],
    tire,
  );
  shell(
    [
      [0.19, 1.31, 1.43, 0.13],
      [0.71, 1.37, 1.5, 0.23],
      [1, 1.49, 1.6 + lift * 0.65, 0.246],
      [1.45, 1.53 + lift, 1.66 + lift, 0.174],
      [1.86, 1.67 + lift, 1.69 + lift, 0.024],
    ],
    paint,
  );
  pipe(
    [
      [1.49, 1.57 + lift, -0.16],
      [1.85, 1.68 + lift, 0],
      [1.49, 1.57 + lift, 0.16],
    ],
    0.019,
    lamp,
  );
  shell(
    [
      [-2, 1, 1.01, 0.015],
      [-1.82, 1.19, 1.245, 0.125],
      [-1.53, 1.308, 1.37, 0.175],
      [-1.25, 1.26, 1.34, 0.156],
      [-0.99, 1.093, 1.1, 0.04],
    ],
    paint,
  );
  box([-1.065, 1.972, 0], [0.068, 0.208, 0.334], black, 0.55);
  box([-1.026, 1.998, 0], [0.012, 0.163, 0.29], glass, 0.55);
  // Local typography maps keep the instrument cluster and badges self-contained.
  function decal(text: string, p: V, r: V, w: number, h: number, dash = false) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    if (dash) {
      ctx.fillStyle = "#090b12";
      ctx.fillRect(0, 0, 512, 256);
      for (let j = 0; j < 25; j++) {
        ctx.fillStyle = j < 19 ? "#efefef" : "#ff2828";
        ctx.fillRect(16 + j * 19, 57 - j, 15, 12 + j);
      }
      ctx.fillStyle = "#fff";
      ctx.font = "bold 28px monospace";
      ctx.fillText("0 KM/H      92°C", 22, 230);
      ctx.fillStyle = "#68ffaa";
      ctx.font = "bold 100px sans-serif";
      ctx.fillText("N", 390, 172);
    }
    ctx.fillStyle = dash ? "white" : finish === 3 ? "#17181b" : "#f7f7f7";
    ctx.font = dash
      ? "italic 800 75px sans-serif"
      : "italic 1000 156px sans-serif";
    ctx.fillText(text, 8, dash ? 165 : 185, dash ? 330 : 494);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true }),
    );
    mesh.position.set(...p);
    mesh.rotation.set(...r, "ZYX");
    group.add(mesh);
  }
  decal("APEX", [-1.013, 2.003, 0], [0, pi / 2, 0.55], 0.29, 0.152, true);
  decal("APEX", [-0.15, 0.78, 0.36], [0, 0, 0], 0.173, 0.079);
  decal("APEX", [-0.33, 1.803, 0.389], [-0.14, 0.038, 0.04], 0.35, 0.147);
  if (!cafe) {
    decal(
      ["V4R", "C12", "S9", "VOLT X"][model],
      [-0.814, 1.551, 0.447],
      [0, 0.075, 0.09],
      0.237,
      0.104,
    );
    for (let j = 0; j < 3; j++)
      panel(
        [
          [-0.71 + j * 0.056, 1.14, 0.41],
          [-0.668 + j * 0.056, 1.14, 0.413],
          [-0.75 + j * 0.056, 0.94, 0.411],
        ],
        [-0.742 + j * 0.056, 0.95, 0.422],
        black,
      );
  }

  if (cafe) {
    rod([-1.12, 1.69, 0], [-1.41, 1.69, 0], 0.205, black);
    rod([-1.41, 1.69, 0], [-1.43, 1.69, 0], 0.179, steel);
    for (let i of [-1, 1])
      rod(
        [-1.445, 1.69 + i * 0.046, -0.145],
        [-1.445, 1.69 + i * 0.046, 0.145],
        0.02,
        led,
      );
  } else {
    shell(
      [
        [-1.69, 1.55, 1.575, 0.039],
        [-1.53, 1.51, 1.8, 0.284],
        [-1.295, 1.6, 1.956, 0.359],
        [-1.05, 1.55, 1.93, 0.301],
        [-0.82, 1.55, 1.71, 0.13],
      ],
      paint,
    );
    shell(
      [
        [-1.53, 1.775, 1.798, 0.089],
        [-1.34, 1.88, 1.984, 0.223],
        [-1.09, 2, 2.149, 0.229],
        [-0.884, 2.23, 2.24, 0.167],
      ],
      glass,
    );
    panel(
      [
        [-1.67, 1.551, 0.07],
        [-1.48, 1.746, 0.276],
        [-1.129, 1.866, 0.366],
        [-1.28, 1.61, 0.36],
        [-1.48, 1.52, 0.29],
      ],
      [-1.481, 1.644, 0.347],
      voids,
    );
    for (let s of [-1, 1]) {
      pipe(
        [
          [-1.662, 1.617, 0.089 * s],
          [-1.5, 1.69, 0.32 * s],
          [-1.219, 1.811, 0.372 * s],
        ],
        0.016,
        led,
      );
      pipe(
        [
          [-1.621, 1.585, 0.123 * s],
          [-1.51, 1.63, 0.306 * s],
          [-1.424, 1.685, 0.358 * s],
        ],
        0.009,
        led,
      );
    }
    panel(
      [
        [-1.5, 1.49, 0.256],
        [-1.12, 1.85, 0.35],
        [-0.69, 1.776, 0.326],
        [0.17, 1.34, 0.315],
        [-0.56, 0.49, 0.31],
        [-0.763, 1.14, 0.337],
      ],
      [-0.86, 1.46, 0.426],
      black,
    );
    panel(
      [
        [-1.59, 1.51, 0.21],
        [-1.224, 1.661, 0.372],
        [-0.773, 1.815, 0.343],
        [0.113, 1.49, 0.345],
        [-0.7, 1.283, 0.404],
        [-1.01, 1.5, 0.397],
      ],
      [-0.85, 1.574, 0.445],
      paint,
    );
    panel(
      [
        [-0.89, 1.48, 0.36],
        [-0.65, 1.28, 0.411],
        [electric ? 0.34 : -0.23, 1.2, 0.366],
        [-0.59, 0.69, 0.367],
        [-0.25, 0.241, 0.31],
        [-0.68, 0.33, 0.293],
      ],
      [-0.782, 1.12, 0.4],
      paint,
    );
    panel(
      [
        [-0.72, 0.469, 0.299],
        [-0.4, 0.52, 0.381],
        [0.65, 0.402, 0.343],
        [0.47, 0.235, 0.209],
        [-0.43, 0.231, 0.25],
      ],
      [-0.3, 0.33, 0.362],
      paint,
    );
    panel(
      [
        [-0.79, 0.497, 0.31],
        [-0.32, 0.414, 0.389],
        [0.56, 0.39, 0.356],
        [-0.3, 0.313, 0.362],
      ],
      [-0.45, 0.375, 0.399],
      accent,
    );
    for (let i = 0; i < (track ? 4 : 2); i++)
      panel(
        [
          [-1.43, 1.49 - i * 0.075, 0.28],
          [-0.94, 1.52 - i * 0.075, 0.41],
          [-1.09, 1.446 - i * 0.075, 0.528],
        ],
        [-1.39, 1.41 - i * 0.075, 0.49],
        black,
      );
  }
  batches.forEach((gs, m) => {
    group.add(new T.Mesh(mergeGeometries(gs), m));
    gs.forEach((g) => g.dispose());
  });
  return group;
}
