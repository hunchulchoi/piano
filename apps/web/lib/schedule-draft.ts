export type SlotDraft = {
  weekday: number;
  startTime: string;
  room: string;
};

export type ScheduleDraft = {
  slots: SlotDraft[];
  templateTime: string;
  templateRoom: string;
  timeSynced: boolean;
  roomSynced: boolean;
};

export function createScheduleDraft(input?: {
  templateTime?: string;
  templateRoom?: string;
  slots?: SlotDraft[];
}): ScheduleDraft {
  const slots = [...(input?.slots ?? [])].sort((a, b) => a.weekday - b.weekday);
  const templateTime = input?.templateTime ?? slots[0]?.startTime ?? "16:00";
  const templateRoom = input?.templateRoom ?? slots[0]?.room ?? "레슨실1";
  const timeSynced =
    slots.length === 0 || slots.every((s) => s.startTime === templateTime);
  const roomSynced =
    slots.length === 0 || slots.every((s) => s.room === templateRoom);
  return {
    slots,
    templateTime,
    templateRoom,
    timeSynced,
    roomSynced,
  };
}

export function toggleWeekdaySlot(
  state: ScheduleDraft,
  weekday: number,
): ScheduleDraft {
  const exists = state.slots.some((s) => s.weekday === weekday);
  if (exists) {
    return {
      ...state,
      slots: state.slots.filter((s) => s.weekday !== weekday),
    };
  }
  const next: SlotDraft = {
    weekday,
    startTime: state.templateTime,
    room: state.templateRoom,
  };
  return {
    ...state,
    slots: [...state.slots, next].sort((a, b) => a.weekday - b.weekday),
  };
}

export function applyTemplateTime(
  state: ScheduleDraft,
  startTime: string,
): ScheduleDraft {
  return {
    ...state,
    templateTime: startTime,
    slots: state.timeSynced
      ? state.slots.map((s) => ({ ...s, startTime }))
      : state.slots,
  };
}

export function applyTemplateRoom(
  state: ScheduleDraft,
  room: string,
): ScheduleDraft {
  return {
    ...state,
    templateRoom: room,
    slots: state.roomSynced
      ? state.slots.map((s) => ({ ...s, room }))
      : state.slots,
  };
}

export function patchSlotTime(
  state: ScheduleDraft,
  weekday: number,
  startTime: string,
): ScheduleDraft {
  return {
    ...state,
    timeSynced: false,
    slots: state.slots.map((s) =>
      s.weekday === weekday ? { ...s, startTime } : s,
    ),
  };
}

export function patchSlotRoom(
  state: ScheduleDraft,
  weekday: number,
  room: string,
): ScheduleDraft {
  return {
    ...state,
    roomSynced: false,
    slots: state.slots.map((s) =>
      s.weekday === weekday ? { ...s, room } : s,
    ),
  };
}

export function selectedWeekdays(state: ScheduleDraft): number[] {
  return state.slots.map((s) => s.weekday);
}
