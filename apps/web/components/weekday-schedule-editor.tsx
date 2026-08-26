"use client";

import { WEEKDAYS } from "@/lib/labels";
import {
  applyTemplateRoom,
  applyTemplateTime,
  patchSlotRoom,
  patchSlotTime,
  toggleWeekdaySlot,
  type ScheduleDraft,
} from "@/lib/schedule-draft";

type Props = {
  value: ScheduleDraft;
  onChange: (next: ScheduleDraft) => void;
  openWeekdays: number[];
  rooms: string[];
};

export function WeekdayScheduleEditor({
  value,
  onChange,
  openWeekdays,
  rooms,
}: Props) {
  const options =
    openWeekdays.length > 0
      ? openWeekdays
      : WEEKDAYS.map((_, i) => i);

  function roomChoices(current: string) {
    return rooms.includes(current) ? rooms : [current, ...rooms];
  }

  return (
    <div className="rounded-2xl border border-zinc-100 p-3">
      <p className="text-sm font-semibold">주간 수업</p>
      <p className="mt-1 text-xs text-zinc-500">
        요일 한번에 넣고 빼고, 공통 시간·호실 처음엔 전체 동기화. 이후 요일별
        수정.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((day) => {
          const on = value.slots.some((s) => s.weekday === day);
          return (
            <button
              key={day}
              type="button"
              className={`h-10 min-w-10 rounded-xl px-3 text-sm font-semibold ${
                on
                  ? "bg-violet-700 text-white"
                  : "border border-zinc-200 text-zinc-600"
              }`}
              onClick={() => onChange(toggleWeekdaySlot(value, day))}
            >
              {WEEKDAYS[day]}
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="text-xs text-zinc-500">
          공통 시간
          <input
            type="time"
            className="mt-1 h-11 w-full rounded-xl border border-zinc-200 px-2 text-sm"
            value={value.templateTime}
            onChange={(e) =>
              onChange(applyTemplateTime(value, e.target.value))
            }
          />
        </label>
        <label className="text-xs text-zinc-500">
          공통 호실
          <select
            className="mt-1 h-11 w-full rounded-xl border border-zinc-200 px-2 text-sm"
            value={value.templateRoom}
            onChange={(e) =>
              onChange(applyTemplateRoom(value, e.target.value))
            }
          >
            {roomChoices(value.templateRoom).map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!value.timeSynced || !value.roomSynced ? (
        <p className="mt-1 text-xs text-amber-700">
          개별 수정됨. 공통 변경은 새 요일에만 적용.
        </p>
      ) : null}

      {value.slots.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-2">
          {value.slots.map((slot) => (
            <li
              key={slot.weekday}
              className="grid grid-cols-[3rem_1fr_1fr] items-center gap-2"
            >
              <span className="text-sm font-semibold text-zinc-700">
                {WEEKDAYS[slot.weekday]}
              </span>
              <input
                type="time"
                className="h-11 rounded-xl border border-zinc-200 px-2 text-sm"
                value={slot.startTime}
                onChange={(e) =>
                  onChange(patchSlotTime(value, slot.weekday, e.target.value))
                }
              />
              <select
                className="h-11 rounded-xl border border-zinc-200 px-2 text-sm"
                value={slot.room}
                onChange={(e) =>
                  onChange(patchSlotRoom(value, slot.weekday, e.target.value))
                }
              >
                {roomChoices(slot.room).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-zinc-400">요일을 고르세요.</p>
      )}
    </div>
  );
}
