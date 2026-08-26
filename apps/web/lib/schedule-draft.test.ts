import { describe, expect, test } from "vitest";
import {
  applyTemplateRoom,
  applyTemplateTime,
  patchSlotRoom,
  patchSlotTime,
  toggleWeekdaySlot,
  type ScheduleDraft,
} from "./schedule-draft";

function draft(partial?: Partial<ScheduleDraft>): ScheduleDraft {
  return {
    slots: [],
    templateTime: "16:00",
    templateRoom: "레슨실1",
    timeSynced: true,
    roomSynced: true,
    ...partial,
  };
}

describe("schedule-draft", () => {
  test("toggleWeekdaySlot adds with template and removes", () => {
    let state = draft();
    state = toggleWeekdaySlot(state, 1);
    expect(state.slots).toEqual([
      { weekday: 1, startTime: "16:00", room: "레슨실1" },
    ]);
    state = toggleWeekdaySlot(state, 3);
    expect(state.slots.map((s) => s.weekday)).toEqual([1, 3]);
    state = toggleWeekdaySlot(state, 1);
    expect(state.slots.map((s) => s.weekday)).toEqual([3]);
  });

  test("applyTemplateTime syncs all while timeSynced", () => {
    let state = draft({
      slots: [
        { weekday: 1, startTime: "16:00", room: "레슨실1" },
        { weekday: 3, startTime: "16:00", room: "레슨실1" },
      ],
    });
    state = applyTemplateTime(state, "18:30");
    expect(state.templateTime).toBe("18:30");
    expect(state.slots.every((s) => s.startTime === "18:30")).toBe(true);
    expect(state.timeSynced).toBe(true);
  });

  test("patchSlotTime breaks sync; later template does not overwrite", () => {
    let state = draft({
      slots: [
        { weekday: 1, startTime: "16:00", room: "레슨실1" },
        { weekday: 3, startTime: "16:00", room: "레슨실1" },
      ],
    });
    state = patchSlotTime(state, 1, "17:00");
    expect(state.timeSynced).toBe(false);
    expect(state.slots.find((s) => s.weekday === 1)?.startTime).toBe("17:00");
    state = applyTemplateTime(state, "19:00");
    expect(state.templateTime).toBe("19:00");
    expect(state.slots.find((s) => s.weekday === 1)?.startTime).toBe("17:00");
    expect(state.slots.find((s) => s.weekday === 3)?.startTime).toBe("16:00");
  });

  test("applyTemplateRoom syncs then patch breaks", () => {
    let state = draft({
      slots: [
        { weekday: 1, startTime: "16:00", room: "홀" },
        { weekday: 2, startTime: "16:00", room: "홀" },
      ],
      templateRoom: "홀",
    });
    state = applyTemplateRoom(state, "레슨실2");
    expect(state.slots.every((s) => s.room === "레슨실2")).toBe(true);
    state = patchSlotRoom(state, 2, "홀");
    expect(state.roomSynced).toBe(false);
    state = applyTemplateRoom(state, "레슨실1");
    expect(state.slots.find((s) => s.weekday === 1)?.room).toBe("레슨실2");
    expect(state.slots.find((s) => s.weekday === 2)?.room).toBe("홀");
  });

  test("new weekday after unsync uses latest template", () => {
    let state = draft({
      slots: [{ weekday: 1, startTime: "17:00", room: "홀" }],
      timeSynced: false,
      roomSynced: false,
      templateTime: "19:00",
      templateRoom: "레슨실2",
    });
    state = toggleWeekdaySlot(state, 4);
    expect(state.slots.find((s) => s.weekday === 4)).toEqual({
      weekday: 4,
      startTime: "19:00",
      room: "레슨실2",
    });
  });
});
