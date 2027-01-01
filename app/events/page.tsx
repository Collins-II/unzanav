"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { addDays, addMonths, endOfMonth, format, getDay, startOfMonth, startOfYear } from "date-fns";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Clock3, LoaderCircle, MapPin, Search, Users, X } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";

type CampusEvent = {
  _id: string; title: string; description: string; category: string; audience: string;
  academicYear: string; semester: string; startTime: string; endTime: string;
  expectedAttendees: number; organizer: string; contact: string;
  room: { _id: string; code: string; name: string; building: string; capacity: number; spaceType: string };
};
const categoryLabels: Record<string, string> = {
  academic: "Academic", student_life: "Student life", conference: "Conference",
  community: "Community", ceremony: "Ceremony", other: "Other",
};
const audienceLabels: Record<string, string> = {
  university: "Whole university", students: "Students", staff: "Staff", lecturers: "Lecturers",
  public: "Public", invite_only: "Invite only",
};
const time = (value: string) => new Date(value).toLocaleTimeString("en-ZM", {
  timeZone: "Africa/Lusaka", hour: "2-digit", minute: "2-digit",
});
const campusDate = (value: string | Date) => {
  const source = typeof value === "string" ? new Date(value) : value;
  return new Date(source.getTime() + 2 * 60 * 60 * 1000);
};
const eventDayKey = (value: string) => campusDate(value).toISOString().slice(0, 10);

export default function EventsPage() {
  const [events, setEvents] = useState<CampusEvent[] | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState<CampusEvent | null>(null);
  const [year, setYear] = useState(new Date().getFullYear());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/events", { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load campus events.");
        setEvents(result.events ?? []);
        setError("");
      })
      .catch((cause: Error) => { if (!controller.signal.aborted) setError(cause.message); });
    return () => controller.abort();
  }, [attempt]);

  const rows = useMemo(() => (events ?? []).filter((event) =>
    (category === "all" || event.category === category) &&
    `${event.title} ${event.description} ${event.organizer} ${event.room?.name} ${event.room?.building}`
      .toLowerCase().includes(search.trim().toLowerCase())), [events, category, search]);
  const categories = [...new Set((events ?? []).map((event) => event.category))];
  const years = [...new Set([
    new Date().getFullYear(),
    ...(events ?? []).map((event) => Number(campusDate(event.startTime).getUTCFullYear())),
  ])].sort((a, b) => a - b);
  const eventsByDay = useMemo(() => {
    const grouped = new Map<string, CampusEvent[]>();
    for (const event of rows) {
      const key = eventDayKey(event.startTime);
      grouped.set(key, [...(grouped.get(key) ?? []), event]);
    }
    return grouped;
  }, [rows]);
  const yearRows = rows.filter((event) => campusDate(event.startTime).getUTCFullYear() === year);
  const dayEvents = selectedDate ? eventsByDay.get(selectedDate) ?? [] : [];
  const months = Array.from({ length: 12 }, (_, month) => addMonths(startOfYear(new Date(year, 0, 1)), month));

  function chooseDay(date: Date) {
    const key = format(date, "yyyy-MM-dd");
    if (!(eventsByDay.get(key)?.length)) return;
    setSelectedDate(key);
    setSelected(eventsByDay.get(key)?.[0] ?? null);
  }
  useEffect(() => {
    if (!selectedDate) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setSelectedDate(null); setSelected(null); }
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedDate]);

  return <div className="portal-content student-events-page">
    <PageHeader eyebrow="Campus calendar" title="Upcoming events" subtitle="Official university events created through UNZA Central. Add something new to your campus calendar."
      backHref="/dashboard" actions={<Link href="/bookings" className="secondary-button">Room bookings <ArrowRight size={15} /></Link>} />
    {error && <div role="alert" className="form-error mb-5"><span>{error}</span><button type="button" className="small-button" onClick={() => setAttempt((value) => value + 1)}>Try again</button></div>}
    {!events && !error && <div role="status" className="flex min-h-72 items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-sm text-slate-600"><LoaderCircle className="h-5 w-5 animate-spin text-emerald-700" />Loading upcoming events...</div>}
    {events && <>
      <section className="student-event-filters" aria-label="Event filters">
        <label><Search size={16} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search events, venues or organizers" /></label>
        <select aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map((item) => <option key={item} value={item}>{categoryLabels[item] ?? item}</option>)}</select>
        <span>{yearRows.length} event{yearRows.length === 1 ? "" : "s"} in {year}</span>
      </section>
      <section className="student-year-calendar" aria-label={`${year} campus event calendar`}>
        <header>
          <div><span className="student-calendar-eyebrow">YEAR VIEW</span><h2>{year} Campus Calendar</h2><p>Select any date to review its official events.</p></div>
          <div className="student-calendar-controls">
            <button type="button" aria-label="Previous year" onClick={() => { setYear((value) => value - 1); setSelectedDate(null); }}><ChevronLeft size={18} /></button>
            <select aria-label="Calendar year" value={year} onChange={(event) => { setYear(Number(event.target.value)); setSelectedDate(null); }}>
              {[...new Set([...years, year - 1, year, year + 1])].sort((a, b) => a - b).map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <button type="button" aria-label="Next year" onClick={() => { setYear((value) => value + 1); setSelectedDate(null); }}><ChevronRight size={18} /></button>
          </div>
        </header>
        <div className="student-calendar-legend"><span><i />Event scheduled</span><span><i className="today-dot" />Today</span><small>Select a marked date to open its events</small></div>
        <div className="student-month-grid">
          {months.map((month) => {
            const first = startOfMonth(month);
            const offset = (getDay(first) + 6) % 7;
            const days: (Date | null)[] = [
              ...Array.from({ length: offset }, () => null),
              ...Array.from({ length: endOfMonth(month).getDate() }, (_, index) => addDays(first, index)),
            ];
            return <article key={format(month, "yyyy-MM")} className="student-calendar-month">
              <h3>{format(month, "MMMM")}</h3>
              <div className="student-calendar-weekdays">{["M", "T", "W", "T", "F", "S", "S"].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div>
              <div className="student-calendar-days">
                {days.map((date, index) => {
                  if (!date) return <span key={`empty-${index}`} />;
                  const key = format(date, "yyyy-MM-dd");
                  const dayEvents = eventsByDay.get(key) ?? [];
                  const isToday = key === eventDayKey(new Date().toISOString());
                  return <button type="button" key={key} className={`${selectedDate === key ? "selected" : ""} ${isToday ? "today" : ""} ${dayEvents.length ? "has-event" : ""}`}
                    aria-label={`${format(date, "d MMMM yyyy")}${dayEvents.length ? `, ${dayEvents.length} event${dayEvents.length === 1 ? "" : "s"}` : ", no events"}`}
                    aria-pressed={selectedDate === key} disabled={!dayEvents.length} onClick={() => chooseDay(date)}>
                    <span>{format(date, "d")}</span>{dayEvents.length > 0 && <i>{dayEvents.length > 1 ? dayEvents.length : ""}</i>}
                  </button>;
                })}
              </div>
            </article>;
          })}
        </div>
      </section>
      {!yearRows.length && <div className="student-events-empty"><CalendarDays size={32} /><h2>{events.length ? `No events in ${year}` : "No upcoming events yet"}</h2><p>{events.length ? "Choose another year or clear the current filters." : "Published events created by UNZA Central will appear here."}</p>{events.length > 0 && <button type="button" className="secondary-button" onClick={() => { setSearch(""); setCategory("all"); setSelectedDate(null); }}>Clear filters</button>}</div>}
      {selectedDate && <div className="student-event-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setSelectedDate(null); setSelected(null); } }}>
        <section className="student-event-modal" role="dialog" aria-modal="true" aria-labelledby="event-day-title">
          <header>
            <div><span className="student-calendar-eyebrow">EVENTS FOR</span><h2 id="event-day-title">{format(new Date(`${selectedDate}T12:00:00+02:00`), "EEEE, d MMMM yyyy")}</h2><p>{dayEvents.length} scheduled event{dayEvents.length === 1 ? "" : "s"} · Africa/Lusaka</p></div>
            <button type="button" aria-label="Close events" autoFocus onClick={() => { setSelectedDate(null); setSelected(null); }}><X size={18} /></button>
          </header>
          <div className="student-event-modal-body">
            <nav aria-label="Events on this day">
              {dayEvents.map((event) => <button type="button" key={event._id} className={selected?._id === event._id ? "selected" : ""} onClick={() => setSelected(event)}>
                <span>{time(event.startTime)}</span><strong>{event.title}</strong><small>{event.room.code} · {event.room.name}</small>
              </button>)}
            </nav>
            {selected && <article className="student-event-modal-detail">
              <div className="student-event-modal-category"><span>{categoryLabels[selected.category] ?? selected.category}</span><small>{audienceLabels[selected.audience] ?? selected.audience}</small></div>
              <h3>{selected.title}</h3>
              <p>{selected.description}</p>
              <div className="student-event-modal-meta">
                <div><Clock3 size={16} /><span><small>Time</small><strong>{time(selected.startTime)}–{time(selected.endTime)}</strong></span></div>
                <div><MapPin size={16} /><span><small>Venue</small><strong>{selected.room.code} · {selected.room.name}{selected.room.building ? `, ${selected.room.building}` : ""}</strong></span></div>
                <div><Users size={16} /><span><small>Attendance</small><strong>{selected.expectedAttendees.toLocaleString()} expected · {selected.room.capacity.toLocaleString()} seats</strong></span></div>
              </div>
              <dl><div><dt>Organizer</dt><dd>{selected.organizer}</dd></div><div><dt>Contact</dt><dd>{selected.contact}</dd></div><div><dt>Academic context</dt><dd>{selected.semester === "outside_term" ? `${selected.academicYear} · Outside teaching term` : `${selected.academicYear} / Semester ${selected.semester}`}</dd></div></dl>
            </article>}
          </div>
        </section>
      </div>}
    </>}
  </div>;
}
