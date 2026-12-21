import type { Allocation } from './timetable-pdf';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ICS_DAY: Record<string, string> = { Monday: 'MO', Tuesday: 'TU', Wednesday: 'WE', Thursday: 'TH', Friday: 'FR', Saturday: 'SA', Sunday: 'SU' };
const escape = (value: string) => value.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');

export function toIcs(rows: Allocation[], now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lusaka', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const today = ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
  const events = rows.flatMap((row) => {
    const weekday = DAYS.indexOf(row.dayOfWeek);
    if (weekday < 0) throw new Error('Invalid timetable day.');
    const first = row.startsOn && row.startsOn > today ? row.startsOn : today;
    const date = new Date(`${first}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + ((weekday + 1 - date.getUTCDay() + 7) % 7));
    const day = date.toISOString().slice(0, 10);
    if (row.endsOn && day > row.endsOn) return [];
    const localDate = day.replaceAll('-', '');
    const time = (value: string) => value.replace(':', '') + '00';
    const until = row.endsOn ? `;UNTIL=${row.endsOn.replaceAll('-', '')}T215959Z` : '';
    return [[
      'BEGIN:VEVENT',
      `UID:${row._id}@unza-campus`,
      `DTSTAMP:${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART;TZID=Africa/Lusaka:${localDate}T${time(row.startTime)}`,
      `DTEND;TZID=Africa/Lusaka:${localDate}T${time(row.endTime)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${ICS_DAY[row.dayOfWeek]}${until}`,
      `SUMMARY:${escape(`${row.course?.code ?? ''} ${row.course?.title ?? ''}`.trim())}`,
      `LOCATION:${escape([row.room?.name, row.room?.building].filter(Boolean).join(', '))}`,
      `DESCRIPTION:${escape(`Cohort: ${row.cohort}${row.lecturer ? `\nLecturer: ${row.lecturer}` : ''}`)}`,
      'END:VEVENT',
    ].join('\r\n')];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//UNZA Navigator//Timetable//EN', ...events, 'END:VCALENDAR'].join('\r\n');
}
