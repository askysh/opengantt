"use client";

import { useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isWithinInterval,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Project, Resource, TaskNode } from "@/lib/types";
import { useStore, useActions } from "@/lib/store";

interface CalendarViewProps {
  project: Project;
  resources: Resource[];
}

export function CalendarView({ project, resources }: CalendarViewProps) {
  const { state } = useStore();
  const { selectTask } = useActions();
  const [cursor, setCursor] = useState(() => {
    const first = project.tasks[0];
    return first ? parseISO(first.startDate) : new Date();
  });

  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = useMemo(
    () => eachDayOfInterval({ start: calendarStart, end: calendarEnd }),
    [calendarStart, calendarEnd]
  );

  const tasks = useMemo(
    () =>
      project.tasks.filter(
        (task) => task.taskType === "task" || task.taskType === "milestone"
      ),
    [project.tasks]
  );

  const tasksOnDay = (day: Date): TaskNode[] => {
    return tasks.filter((task) => {
      const start = parseISO(task.startDate);
      const end = parseISO(task.endDate);
      return isWithinInterval(day, { start, end }) || isSameDay(day, start) || isSameDay(day, end);
    });
  };

  return (
    <div className="calendar-view">
      <header className="calendar-head">
        <button onClick={() => setCursor(subMonths(cursor, 1))} aria-label="Previous month">
          <ChevronLeft size={15} />
        </button>
        <strong>{format(cursor, "MMMM yyyy")}</strong>
        <button onClick={() => setCursor(addMonths(cursor, 1))} aria-label="Next month">
          <ChevronRight size={15} />
        </button>
        <button className="ghost-button" onClick={() => setCursor(new Date())}>
          Today
        </button>
      </header>

      <div className="calendar-weekdays">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>

      <div className="calendar-grid">
        {days.map((day) => {
          const matches = tasksOnDay(day);
          return (
            <div
              key={day.toISOString()}
              className={`calendar-day ${isSameMonth(day, cursor) ? "" : "muted"} ${
                isSameDay(day, new Date()) ? "today" : ""
              }`}
            >
              <span className="day-num">{format(day, "d")}</span>
              <div className="calendar-tasks">
                {matches.slice(0, 4).map((task) => {
                  const owner = resources.find((r) => r.initials === task.owner);
                  return (
                    <button
                      key={task.id}
                      className={`calendar-chip ${state.selectedTaskId === task.id ? "selected" : ""}`}
                      style={{ background: task.color }}
                      onClick={() => selectTask(task.id)}
                      title={`${task.name} · ${owner?.name ?? task.owner}`}
                    >
                      {task.taskType === "milestone" ? "◆ " : ""}
                      {task.name}
                    </button>
                  );
                })}
                {matches.length > 4 && <small>+{matches.length - 4} more</small>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
