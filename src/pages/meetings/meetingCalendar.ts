export function parseMeetingDate(value: string): Date | null {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]) - 1;
    const day = Number(dateOnly[3]);
    const date = new Date(year, month, day);

    if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
      return null;
    }

    return date;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function buildCalendarDays(anchor: Date, view: 'week' | 'month'): Date[] {
  const start = view === 'week'
    ? new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate())
    : new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const mondayOffset = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - mondayOffset);

  const end = view === 'week'
    ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)
    : new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);

  if (view === 'month') {
    end.setDate(end.getDate() + ((7 - end.getDay()) % 7));
  }

  const days: Date[] = [];
  for (
    let day = new Date(start);
    day <= end;
    day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
  ) {
    days.push(new Date(day));
  }

  return days;
}
