import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toIcs } from './timetable-calendar.ts';

const row = { _id: 'one', cohort: 'Year 2', dayOfWeek: 'Tuesday', startTime: '08:00', endTime: '09:00', startsOn: '2027-01-12', endsOn: '2027-04-20' };
test('calendar starts at the first teaching day and ends at the term boundary in Lusaka time', () => {
  const calendar = toIcs([row], new Date('2026-12-01T10:00:00Z'));
  assert.match(calendar, /DTSTART;TZID=Africa\/Lusaka:20270112T080000/);
  assert.match(calendar, /RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20270420T215959Z/);
  assert.doesNotMatch(toIcs([row], new Date('2027-04-21T10:00:00Z')), /BEGIN:VEVENT/);
});
