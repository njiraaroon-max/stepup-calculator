// Browser test of the calculator pop-up: real mouse, touch and keyboard on the lesson page and the question bank.
import { createRequire } from "module";
// puppeteer-core is borrowed from another project: PUPPETEER_FROM=/path/to/that/node_modules/ node tests/tcalc-ui.mjs
const require = createRequire(process.env.PUPPETEER_FROM || import.meta.url);
const puppeteer = require("puppeteer-core");
const base = "http://127.0.0.1:8765/IGCSE%20Physics%200625/";
const b = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--no-sandbox"] });
let pass = 0, fail = 0; const errs = [];
const ok = (name, cond, extra) => { if (cond) pass++; else { fail++; console.log("FAIL", name, extra === undefined ? "" : JSON.stringify(extra)); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function open(url, W, H, touch) {
  const p = await b.newPage(); await p.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: !!touch, hasTouch: !!touch });
  p.on("pageerror", e => errs.push(String(e)));
  await p.goto(base + url, { waitUntil: "networkidle0" }); await wait(400);
  return p;
}
const read = p => p.evaluate(() => IGCSE.calc.read());
const click = async (p, ids) => { for (const id of ids.split(" ")) await p.click('.kc [data-k="' + id + '"]'); };
const rect = p => p.evaluate(() => { const r = document.querySelector(".kc").getBoundingClientRect(); return { x: r.x, y: r.y, r: r.right, b: r.bottom, w: r.width, h: r.height }; });

// ---- lesson page, desktop
let p = await open("topic-1-motion-forces-energy.html#1.04/practice", 1280, 800);
await p.evaluate(() => localStorage.removeItem("stepup-calc-v1")); await p.reload({ waitUntil: "networkidle0" }); await wait(400);
ok("button is on the page", await p.$(".kc-fab") !== null);
ok("calculator starts closed", !(await read(p)).open);
await p.click(".kc-fab"); await wait(250);
ok("button opens it", (await read(p)).open);
let r0 = await rect(p);
ok("fits in the window", r0.x >= 0 && r0.y >= 0 && r0.r <= 1280 && r0.b <= 800, r0);
await click(p, "1 5 0 div 4 dot 2 eq");
ok("mouse keys: 150 ÷ 4.2", (await read(p)).res === "250/7", await read(p));
await click(p, "sd");
ok("S⇔D gives the decimal", (await read(p)).res === "35.71428571", await read(p));
ok("screen shows the answer", (await p.$eval(".kc-rs", e => e.textContent)) === "35.71428571");
await click(p, "ac"); await p.keyboard.type("12*3"); await p.keyboard.press("Enter");
ok("keyboard: 12*3 Enter", (await read(p)).res === "36", await read(p));
await p.keyboard.press("Backspace"); await p.keyboard.type("+(2^3"); await p.keyboard.press("ArrowRight"); await p.keyboard.type(")/4="); 
ok("keyboard: brackets, power, arrow", (await read(p)).res === "38", await read(p));
await click(p, "shift");
ok("SHIFT lights up", (await read(p)).shift && await p.$eval(".kc", e => e.classList.contains("sh-on")) && await p.$eval(".kc-i.s", e => e.classList.contains("on")));
await click(p, "optn");   // SHIFT is on: this is QR, which the practice calculator does not have
ok("unused key explains itself", /not needed|other modes/.test(await p.$eval(".kc-note", e => e.textContent)), await p.$eval(".kc-note", e => e.textContent));
// typing an answer on the page while the calculator is open
const inp = await p.$(".ty input, input[type=text], input[inputmode]");
ok("page has an answer box", !!inp);
if (inp) {
  await click(p, "ac 7"); await inp.click(); await p.keyboard.type("2.5");
  ok("typing goes to the answer box", (await p.evaluate(e => e.value, inp)) === "2.5", await p.evaluate(e => e.value, inp));
  ok("and not into the calculator", (await read(p)).expr === "7", await read(p));
}
// drag by the top edge
const br = await p.$eval(".kc-brand", e => { const r = e.getBoundingClientRect(); return { x: r.x + 10, y: r.y + 5 }; });
await p.mouse.move(br.x, br.y); await p.mouse.down(); await p.mouse.move(br.x - 320, br.y + 30, { steps: 6 }); await p.mouse.up();
let r1 = await rect(p);
ok("drag moves it", Math.abs(r1.x - (r0.x - 320)) < 3 && Math.abs(r1.y - (r0.y + 30)) < 3, [r0, r1]);
await click(p, "ac 9 mul 9 eq");
ok("keys still work after the drag", (await read(p)).res === "81");
await p.click(".kc-x"); ok("× closes it", !(await read(p)).open);
await p.click(".kc-fab"); await wait(200); await p.keyboard.press("Escape"); ok("Esc closes it", !(await read(p)).open);
// memory: setup and position survive a reload
await p.click(".kc-fab"); await click(p, "shift menu 2 2 5 sto neg");
await p.reload({ waitUntil: "networkidle0" }); await wait(400); await p.click(".kc-fab"); await wait(200);
let r2 = await rect(p);
ok("position remembered", Math.abs(r2.x - r1.x) < 3 && Math.abs(r2.y - r1.y) < 3, [r1, r2]);
ok("angle unit remembered", (await read(p)).ang === "R");
await click(p, "alpha neg add 1 eq"); ok("variable A remembered", (await read(p)).res === "6", await read(p));
await click(p, "shift 9 3 eq ac"); ok("reset puts degrees back", (await read(p)).ang === "D");
await click(p, "menu"); ok("MENU screen", (await read(p)).screen === "menu" && await p.$$eval(".kc-modes > div", a => a.length) === 8);
await click(p, "1 shift menu down"); ok("SETUP page 2", (await read(p)).screen === "setup" && /Fraction Result/.test(await p.$eval(".kc-lcd", e => e.textContent)));
await click(p, "ac shift ac"); ok("OFF blanks the screen", (await p.$eval(".kc-lcd", e => e.textContent)) === "" && !(await read(p)).on);
await click(p, "on 2 eq"); ok("ON wakes it", (await read(p)).res === "2");
// a long line scrolls with the cursor
await click(p, "ac"); await p.keyboard.type("123456789+123456789+123456789+123456789+12345");
ok("long line keeps the cursor on screen", await p.evaluate(() => { const e = document.querySelector(".kc-ex").getBoundingClientRect(), c = document.querySelector(".kc-cur").getBoundingClientRect(); return c.right <= e.right + 1 && c.left >= e.left; }));
await p.evaluate(() => localStorage.removeItem("stepup-calc-v1")); await p.close();

// ---- short laptop window: shrinks to fit
p = await open("topic-1-motion-forces-energy.html#1.01/13", 1024, 600);
await p.click(".kc-fab"); await wait(250); r0 = await rect(p);
ok("short window: whole calculator visible", r0.y >= 0 && r0.b <= 600 && r0.r <= 1024, r0);
await click(p, "sqrt 8 eq"); ok("short window: keys work", (await read(p)).res === "2√2");
await p.close();

// ---- phone
p = await open("topic-1-motion-forces-energy.html#1.01/13", 390, 844, true);
await p.tap(".kc-fab"); await wait(250); r0 = await rect(p);
ok("phone: fits the screen", r0.x >= 0 && r0.r <= 390 && r0.y >= 0 && r0.b <= 844, r0);
for (const id of "frac 1 down 2 right mul 0 dot 1 5 mul 2 0 sq eq".split(" ")) await p.tap('.kc [data-k="' + id + '"]');
ok("phone: taps work (KE = 30)", (await read(p)).res === "30", await read(p));
ok("phone: one tap = one key", (await read(p)).expr === "(1)/(2)×0.15×20²", (await read(p)).expr);
ok("phone: no sideways scroll", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
await p.close();

// ---- question bank
p = await open("question-bank.html", 1280, 800);
ok("bank: button is there", await p.$(".kc-fab") !== null);
await p.click(".kc-fab"); await wait(250); await click(p, "3 exp 8 div 5 exp neg 7 eq");
ok("bank: 3×10⁸ ÷ 5×10⁻⁷", (await read(p)).res === "6×10^14", await read(p));
await p.close();
p = await open("question-bank.html", 390, 844, true);
const over = await p.evaluate(() => { const f = document.querySelector(".kc-fab").getBoundingClientRect(), t = document.querySelector(".tabs"); if (!t) return false; const r = t.getBoundingClientRect(); return f.bottom > r.top && f.top < r.bottom; });
ok("bank phone: button clear of the tab bar", !over);
await p.close();
// ---- topic 2 page has it too
p = await open("topic-2-thermal-physics.html", 1280, 800);
ok("topic 2: button is there", await p.$(".kc-fab") !== null); await p.close();

// ---- the calculator on its own page (the master copy)
p = await b.newPage(); await p.setViewport({ width: 1280, height: 800 }); p.on("pageerror", e => errs.push(String(e)));
await p.goto("http://127.0.0.1:8765/scientific-calculator/index.html", { waitUntil: "networkidle0" }); await wait(400);
ok("own page: opens by itself", await p.evaluate(() => StepUpCalc.read().open));
await click(p, "2 pow 1 0 eq"); ok("own page: 2^10", await p.evaluate(() => StepUpCalc.read().res) === "1024");
if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT, type: "jpeg", quality: 82 });
await p.close();

// ---- Equation mode on the calculator's own page, with real clicks
p = await b.newPage(); await p.setViewport({ width: 1280, height: 800 }); p.on("pageerror", e => errs.push(String(e)));
await p.goto("http://127.0.0.1:8765/scientific-calculator/index.html", { waitUntil: "networkidle0" }); await wait(400);
const own = q => q.evaluate(() => StepUpCalc.read());
await click(p, "menu neg");
ok("equation: MENU then the A key", (await own(p)).screen === "eqtype", await own(p));
await click(p, "1 2");
ok("equation: the grid has six numbers", await p.$$eval(".kc-eq .kc-ec", e => e.length) === 6);
await click(p, "2 eq 1 eq 5 eq 1 eq neg 1 eq 1 eq");
ok("equation: the grid shows what was typed", (await p.$$eval(".kc-eq .kc-ec", e => e.map(x => x.textContent).join(" "))) === "2 1 5 1 −1 1");
await click(p, "eq");
ok("equation: x = 2", (await own(p)).res === "2" && (await own(p)).lab === "x=", await own(p));
await p.keyboard.press("Enter");
ok("equation: keyboard Enter moves to y = 1", (await own(p)).res === "1" && (await own(p)).lab === "y=", await own(p));
ok("equation: the hint line explains the keys", /next answer/.test(await p.$eval(".kc-note", e => e.textContent)));
await click(p, "optn 2 2 1 eq 2 eq 5 eq eq");
ok("equation: complex root on the screen", (await p.$eval(".kc-rs", e => e.textContent)).replace(/\s/g, "") === "−1+2i", await own(p));
await click(p, "menu 1 6 mul 7 eq");
ok("equation: MENU 1 returns to Calculate", (await own(p)).res === "42" && (await own(p)).mode === "calc", await own(p));
await p.close();

// ---- iPad sizes: the calculator's own page fills the height and every key can be tapped
for (const [W, H] of [[820, 1180], [1180, 820]]) {
  p = await b.newPage(); await p.setViewport({ width: W, height: H, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); p.on("pageerror", e => errs.push(String(e)));
  await p.goto("http://127.0.0.1:8765/scientific-calculator/index.html", { waitUntil: "networkidle0" }); await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: "networkidle0" }); await wait(400);
  const r = await rect(p);
  ok("iPad " + W + "×" + H + ": inside the screen", r.x >= 0 && r.y >= 0 && r.r <= W && r.b <= H, r);
  ok("iPad " + W + "×" + H + ": uses the height", r.h > H - 20, r);
  ok("iPad " + W + "×" + H + ": in the middle", Math.abs((r.x + r.r) / 2 - W / 2) < 2, r);
  for (const id of "7 mul 8 eq".split(" ")) await p.tap('.kc [data-k="' + id + '"]');
  ok("iPad " + W + "×" + H + ": taps work", (await p.evaluate(() => StepUpCalc.read().res)) === "56");
  await p.close();
}

ok("no page errors", errs.length === 0, errs);
console.log(pass + " PASS, " + fail + " FAIL");
await b.close();
