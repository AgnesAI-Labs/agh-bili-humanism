// Live-event/stop-boundary wiring for the experimental shadow review.
// No historical file crawl, timer, idle-agent wake or independent model client.
//
// The review itself (read / propose / select / skip) is ledger- and tool-driven and
// never needs a host event port. This module only adds session observation and
// bounded stop-boundary steering when the host exposes them. On a host without
// those ports the tool still works from an explicit call, so the absence is
// reported (shadow.attached === false) instead of failing silently.
import { safeError } from "./errors.mjs";

function eventSink(ctx) {
  if (typeof ctx?.eventLog?.on === "function")
    return (fn) => ctx.eventLog.on(fn);
  if (typeof ctx?.hooks?.register === "function")
    return (fn) =>
      ctx.hooks.register("turn_stopping", (payload) =>
        fn(payload?.session ?? payload, payload),
      );
  return null;
}

export function attachPersonalityShadow(ctx, shadow) {
  if (!shadow.enabled) return false;
  shadow.attached = false;
  const subscribe = eventSink(ctx);
  const contain =
    (fn) =>
    (...args) => {
      try {
        return fn(...args);
      } catch (error) {
        shadow.lastError = safeError(error).error;
      }
    };
  if (subscribe) {
    try {
      subscribe(
        contain((session, event) => {
          if (event && typeof event.type === "string")
            shadow.observe(session, event);
          else if (session?.agent) shadow.continue(session);
        }),
      );
      shadow.attached = true;
    } catch (error) {
      shadow.lastError = safeError(error).error;
    }
  }
  if (typeof ctx?.effect === "function")
    ctx.effect(() => () => {
      shadow.closed = true;
    });
  return shadow.attached;
}
