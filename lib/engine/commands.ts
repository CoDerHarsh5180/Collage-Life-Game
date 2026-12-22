import { CONTENT_POOL_MAX, ENJOY, MAX_HEARTS, ORDERS, PERKS, REFOCUS_MS } from "./balance";
import type { Ctx } from "./context";
import { neighborSlot } from "./layout";
import { enterLevel } from "./level";
import { LEVELS, getLevel } from "./levels";
import { addHearts } from "./mutations";
import { inputPanel } from "./panels/runner";
import { isOrderOnTheWay, isPartying, priceOf } from "./selectors";
import { declineInvite, deliver } from "./systems";
import type { Command, GameState, PanelId, Phase } from "./types";

/**
 * One handler per command type, plus the phases it is allowed in. A command in any other phase is
 * ignored, so the UI can never put the game in an impossible state.
 * New command = add it to the Command union in types.ts and add a handler here.
 */
type Handler<C extends Command> = { phases: Phase[]; run(s: GameState, cmd: C, ctx: Ctx): void };
type Handlers = { [K in Command["type"]]: Handler<Extract<Command, { type: K }>> };

function setFocus(s: GameState, panel: PanelId, ctx: Ctx): void {
  if (panel === s.focus || !s.panelOrder.includes(panel)) return;
  s.focus = panel;
  s.refocusMs = REFOCUS_MS;
  ctx.emit({ type: "focus", panel });
}

const HANDLERS: Handlers = {
  start: { phases: ["intro"], run: (s, _c, ctx) => {
    s.phase = "playing";
    ctx.emit({ type: "levelStart", level: s.levelId });
  } },
  pause: { phases: ["playing"], run: (s) => {
    s.phase = "paused";
    s.breakDown = false; // keys released while paused must not keep the break going
  } },
  resume: { phases: ["paused"], run: (s) => { s.phase = "playing"; } },

  focus: { phases: ["playing"], run: (s, c, ctx) => setFocus(s, c.panel, ctx) },
  focusMove: { phases: ["playing"], run: (s, c, ctx) => {
    const from = s.panelOrder.indexOf(s.focus);
    setFocus(s, s.panelOrder[neighborSlot(from, c.dir, s.panelOrder.length)], ctx);
  } },

  panel: { phases: ["playing"], run: (s, c, ctx) => {
    const reason = isPartying(s) ? "partying" : s.onBreak ? "onBreak" : s.refocusMs > 0 ? "refocusing" : null;
    if (reason) return ctx.emit({ type: "inputBlocked", reason });
    const ps = s.panels[s.focus];
    if (ps) inputPanel(s.focus, ps, c.action, ctx);
  } },

  break: { phases: ["playing"], run: (s, c) => { s.breakDown = c.down; } },

  order: { phases: ["playing"], run: (s, c, ctx) => {
    const { item } = c;
    const price = priceOf(s, item);
    if (!ctx.level.items.includes(item) || isPartying(s)) return ctx.emit({ type: "orderRefused", item, reason: "unavailable" });
    if (isOrderOnTheWay(s, item)) return ctx.emit({ type: "orderRefused", item, reason: "onTheWay" });
    if (s.coins < price) return ctx.emit({ type: "orderRefused", item, reason: "broke" });
    s.coins -= price;
    s.stats.orders++;
    ctx.emit({ type: "orderPlaced", item, price });
    if (ORDERS[item].deliveryMs === 0) deliver(s, item, ctx);
    else s.orders.push({ item, arrivesInMs: ORDERS[item].deliveryMs });
  } },

  invite: { phases: ["playing"], run: (s, c, ctx) => {
    if (s.enjoy.stage !== "invite") return;
    if (!c.accept) return declineInvite(s, ctx);
    s.enjoy.stage = "prep";
    s.enjoy.msLeft = ENJOY.prepMs;
  } },

  buyPerk: { phases: ["shop"], run: (s, c, ctx) => {
    const perk = PERKS[c.perk];
    if (!perk.repeatable && s.perks.includes(c.perk)) return ctx.emit({ type: "perkRefused", perk: c.perk, reason: "owned" });
    if (perk.instant?.hearts && s.hearts >= MAX_HEARTS) return ctx.emit({ type: "perkRefused", perk: c.perk, reason: "maxed" });
    if (s.coins < perk.cost) return ctx.emit({ type: "perkRefused", perk: c.perk, reason: "broke" });
    s.coins -= perk.cost;
    if (perk.instant?.hearts) {
      addHearts(s, perk.instant.hearts);
      ctx.emit({ type: "heartGained" });
    }
    if (!perk.repeatable) s.perks.push(c.perk);
    ctx.emit({ type: "perkBought", perk: c.perk });
  } },

  practice: { phases: ["intro", "playing", "paused"], run: (s, c) => { s.practice = c.on; } },
  addContent: { phases: ["intro", "playing", "paused", "shop", "over", "won"], run: (s, c) => {
    // Only well-formed messages: exactly one good, one ok and one cringe reply.
    const ok = c.phone.filter((m) =>
      m.replies.length === 3 && ["good", "ok", "cringe"].every((q) => m.replies.some((r) => r.quality === q)));
    s.content.phone = [...s.content.phone, ...ok].slice(-CONTENT_POOL_MAX);
  } },

  continue: { phases: ["shop"], run: (s, _c, ctx) => {
    const next = LEVELS.find((l) => l.id > s.levelId);
    if (next) enterLevel(s, getLevel(next.id), ctx.rng);
  } },
};

export function applyCommand(s: GameState, cmd: Command, ctx: Ctx): void {
  const handler = HANDLERS[cmd.type] as Handler<Command>;
  if (handler.phases.includes(s.phase)) handler.run(s, cmd, ctx);
}
