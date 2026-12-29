/* Play 90 days: every load as a truck, in from the left and out to the right. Drawn on a canvas from the same loads the
   rest of the app uses. Days with no loads are skipped. With reduced motion on, nothing plays by itself: the slider still works. */
window.startPicture = ({ loads, level, nf, fd, el: $, track }) => {
  const cv = $("cv"), g = cv.getContext("2d"), calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const real = loads.filter((l) => l.who !== "Correction"), days = [...new Set(real.map((l) => l.d))].sort(), lv = new Map(level);
  const top = (a, n) => { const m = new Map(); a.forEach((l) => m.set(l.w, (m.get(l.w) || 0) + l.n)); return [...m].sort((x, y) => y[1] - x[1]).slice(0, n).map((x) => x[0]); };
  const L = real.map((l) => ({ d: l.d, out: l.out, n: l.n, w: !l.out && /^(Cocoons|Crates)$/.test(l.who) ? "Shells and crates" : l.who || "Not recorded" }));
  const inN = top(L.filter((l) => !l.out && l.w !== "Not recorded"), 5), outN = top(L.filter((l) => l.out && l.w !== "Not recorded" && l.w !== "Scrap"), 3);
  L.forEach((l) => { if (!(l.out ? outN : inN).includes(l.w) && l.w !== "Scrap") l.w = "Other"; });
  const LEFT = [...inN, "Other"], RIGHT = [...outN, "Other", "Scrap"], byDay = days.map((d) => L.filter((l) => l.d === d));
  /* running totals at the start of each day */
  const tot = [{}]; byDay.forEach((a, i) => { const t = { ...tot[i] }; a.forEach((l) => { const k = (l.out ? "o" : "i") + l.w; t[k] = (t[k] || 0) + l.n; }); tot.push(t); });
  const mx = Math.max(1, ...level.map((x) => x[1])), start = level.length ? level[0][1] : 0;
  const hand = days.map((d) => lv.get(d) ?? null); hand.forEach((v, i) => { if (v === null) hand[i] = i ? hand[i - 1] : start; });
  let pos = 0, speed = 1, play = false, last = 0, seen = false, on = false;
  const DAY = 1100, W = () => cv.clientWidth, H = () => (document.fullscreenElement ? Math.min(innerHeight - 190, W() * .56) : Math.max(400, Math.min(600, W() * .5)));

  function truck(x, y, s, c, flip) {       // drives left to right; flip is not needed because everything flows one way
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = "#0003"; g.fillRect(-27, 11, 56, 4);
    g.fillStyle = c; g.fillRect(-28, -13, 38, 20); g.fillStyle = "#ffffff55"; g.fillRect(-28, -13, 38, 4);
    g.fillStyle = "#E8EEF2"; g.beginPath(); g.moveTo(12, -8); g.lineTo(21, -8); g.lineTo(27, 0); g.lineTo(27, 7); g.lineTo(12, 7); g.closePath(); g.fill();
    g.fillStyle = "#0D2E4A"; g.beginPath(); g.moveTo(17, -5); g.lineTo(20, -5); g.lineTo(24, 0); g.lineTo(17, 0); g.closePath(); g.fill();
    for (const w of [-20, -11, 19]) { g.fillStyle = "#081E31"; g.beginPath(); g.arc(w, 9, 5, 0, 7); g.fill(); g.fillStyle = "#9FB2BF"; g.beginPath(); g.arc(w, 9, 2, 0, 7); g.fill(); }
    g.restore();
  }
  const COL = (l) => (!l.out ? "#3CAF96" : l.w === "Scrap" ? "#D9603F" : "#F2C14E");
  const text = (s, x, y, f, c, al) => { g.font = f; g.fillStyle = c; g.textAlign = al || "left"; g.fillText(s, x, y); };

  function draw() {
    const w = W(), h = H(); if (!w) return; const dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + "px"; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const small = w < 640, day = Math.min(days.length - 1, Math.floor(pos)), f = Math.min(1, pos - day), T = tot[Math.min(days.length, Math.floor(pos))] || {}, lab = small ? 88 : 158, cx = w / 2, bw = small ? 104 : Math.min(290, w * .25), bh = h * .56, by = h * .27;
    const Y = (a, i) => h * .16 + (h * .76) * (i + .5) / a.length, FH = small ? "600 13px Inter,Arial" : "600 16px Inter,Arial", FN = small ? "600 19px Oswald,Arial" : "600 27px Oswald,Arial";
    text("Coming in", 0, small ? 18 : 24, small ? "600 16px Oswald,Arial" : "600 20px Oswald,Arial", "#8FD8C7"); text("Going out", w, small ? 18 : 24, small ? "600 16px Oswald,Arial" : "600 20px Oswald,Arial", "#F2C14E", "right");
    text(days.length ? fd(days[day], { month: small ? "short" : "long", day: "numeric" }) : "", cx, small ? 24 : 40, small ? "700 26px Oswald,Arial" : "700 44px Oswald,Arial", "#fff", "center");
    const road = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo((x0 + x1) / 2, y0, (x0 + x1) / 2, y1, x1, y1); }, at = (x0, y0, x1, y1, t) => { const m = (x0 + x1) / 2, u = 1 - t; return [u * u * u * x0 + 3 * u * u * t * m + 3 * u * t * t * m + t * t * t * x1, u * u * u * y0 + 3 * u * u * t * y0 + 3 * u * t * t * y1 + t * t * t * y1]; };
    const dockY = (i, n) => by + bh * (.34 + .56 * (i + .5) / n), xl = cx - bw / 2, xr = cx + bw / 2;
    g.lineWidth = small ? 9 : 15; g.strokeStyle = "#16405f";
    LEFT.forEach((k, i) => { road(lab, Y(LEFT, i), xl, dockY(i, LEFT.length)); g.stroke(); }); RIGHT.forEach((k, i) => { road(xr, dockY(i, RIGHT.length), w - lab, Y(RIGHT, i)); g.stroke(); });
    LEFT.forEach((k, i) => { const y = Y(LEFT, i); text(small && k.length > 12 ? "Shells" : k, 0, y - 3, FH, "#C9DBE7"); text(nf(T["i" + k] || 0), 0, y + (small ? 17 : 25), FN, "#fff"); });
    RIGHT.forEach((k, i) => { const y = Y(RIGHT, i); text(small && k === "ATC Drivetrain" ? "ATC" : k, w, y - 3, FH, k === "Scrap" ? "#FFAF98" : "#C9DBE7", "right"); text(nf(T["o" + k] || 0), w, y + (small ? 17 : 25), FN, "#fff", "right"); });
    /* today's trucks */
    const go = [], a = byDay[day] || []; a.forEach((l, i) => { const t = (f * 1.35 - .3 * (i / Math.max(1, a.length))) / 1.02; if (t <= 0 || t >= 1 || pos >= days.length) return; const S = l.out ? RIGHT : LEFT, j = S.indexOf(l.w); if (j < 0) return;
      const p = l.out ? at(xr, dockY(j, RIGHT.length), w - lab, Y(RIGHT, j), t) : at(lab, Y(LEFT, j), xl, dockY(j, LEFT.length), t); go.push([p, l]); });
    go.forEach(([p, l]) => truck(p[0], p[1] - 4, (small ? .5 : .8) * (.75 + Math.min(1, l.n / 200) * .6), COL(l)));
    /* the building, filled to how many units are on hand */
    const h0 = day ? hand[day - 1] : start, now = Math.round(h0 + (hand[day] - h0) * f) || 0;
    g.fillStyle = "#0a2438"; g.fillRect(xl, by, bw, bh); const fill = bh * .92 * now / mx; g.fillStyle = "#3CAF96"; g.fillRect(xl, by + bh - fill, bw, fill); g.fillStyle = "#ffffff1c"; for (let y = by + bh - 14; y > by + bh - fill; y -= 14) g.fillRect(xl, y, bw, 2); for (let x = xl + bw / 7; x < xr - 2; x += bw / 7) g.fillRect(x, by + bh - fill, 2, fill);
    g.fillStyle = "#E8EEF2"; g.beginPath(); g.moveTo(xl - 12, by); g.lineTo(cx, by - (small ? 26 : 44)); g.lineTo(xr + 12, by); g.closePath(); g.fill(); g.fillStyle = "#B9C7D1"; g.fillRect(xl - 12, by, bw + 24, 7); g.fillRect(xl - 6, by, 6, bh); g.fillRect(xr, by, 6, bh); g.fillRect(xl - 12, by + bh, bw + 24, 6);
    text("Logistics", cx, by - (small ? 6 : 12), small ? "600 11px Oswald,Arial" : "600 17px Oswald,Arial", "#0D2E4A", "center");
    text(nf(now), cx, by + bh * .56, small ? "700 30px Oswald,Arial" : "700 58px Oswald,Arial", "#05221b", "center"); text("on hand", cx, by + bh * .56 + (small ? 18 : 28), FH, "#05221b", "center");
  }
  const sum = (a) => a.reduce((n, l) => n + l.n, 0);
  function cap() { const i = Math.min(days.length - 1, Math.floor(pos)), a = byDay[i] || [], x = a.filter((l) => !l.out), o = a.filter((l) => l.out);
    $("pcap").textContent = pos >= days.length ? `That's ${nf(L.length)} loads: ${nf(sum(L.filter((l) => !l.out)))} units in and ${nf(sum(L.filter((l) => l.out)))} out.` : days.length ? `${fd(days[i], { weekday: "long", month: "long", day: "numeric" })}: ${nf(sum(x))} in on ${x.length} ${x.length === 1 ? "load" : "loads"}, ${nf(sum(o))} out on ${o.length}.` : "No loads yet."; $("pr").value = Math.min(days.length, Math.floor(pos)); }
  const paint = () => { $("pgoB").textContent = play ? "Pause" : pos >= days.length ? "Play again" : "Play"; };
  function tick(t) { if (!play || !on) return; const dt = Math.min(80, t - last); last = t; const d0 = Math.floor(pos); pos += dt * speed / DAY; if (pos >= days.length) { pos = days.length; play = false; paint(); } if (Math.floor(pos) !== d0) cap(); draw(); if (play) requestAnimationFrame(tick); }
  const run = () => { if (!days.length) return; if (pos >= days.length) pos = 0; play = true; last = performance.now(); paint(); cap(); requestAnimationFrame(tick); };
  const stop = () => { play = false; paint(); };
  $("pr").max = days.length; $("pr").oninput = (e) => { stop(); pos = +e.target.value; draw(); cap(); }; $("pgoB").onclick = () => (play ? stop() : run());
  $("pspd").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; speed = +b.dataset.x; for (const x of $("pspd").children) x.setAttribute("aria-pressed", String(x === b)); };
  $("pfull").hidden = !$("stage").requestFullscreen; $("pfull").onclick = () => { $("stage").requestFullscreen().then(() => { if (!play) run(); }).catch(() => {}); };
  const ro = new ResizeObserver(() => on && draw()); ro.observe(cv.parentElement); document.addEventListener("fullscreenchange", () => setTimeout(draw, 60)); if (document.fonts) document.fonts.ready.then(() => on && draw());
  return { shown(v) { on = v; if (!v) { stop(); return; } draw(); cap(); if (!seen) { seen = true; track(); if (!calm) run(); } } };
};
