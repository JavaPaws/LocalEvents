/**
 * Shared calendar helpers for the Casa Kruse Local Events page.
 * Works in the browser and in Node (for scripts/preview-check.js).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.CasaKruseCalendar = factory();
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var TIME_ZONE = "America/New_York";

  var TOWNS = [
    "Apopka",
    "Mount Dora",
    "Altamonte Springs",
    "Sanford",
    "Orlando"
  ];

  var DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
  var DATE_TIME =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?$/;

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function todayInZone(now, timeZone) {
    var tz = timeZone || TIME_ZONE;
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(now || new Date());
    var map = {};
    parts.forEach(function (p) {
      if (p.type !== "literal") map[p.type] = p.value;
    });
    return map.year + "-" + map.month + "-" + map.day;
  }

  function addMonths(isoDate, months) {
    var bits = isoDate.split("-").map(Number);
    var year = bits[0];
    var month = bits[1];
    var day = bits[2];
    var date = new Date(Date.UTC(year, month - 1, day));
    var targetMonth = date.getUTCMonth() + months;
    date.setUTCMonth(targetMonth);
    // If the day overflowed (e.g. Jan 31 + 1 month), step back to last day of target.
    if (date.getUTCMonth() !== ((month - 1 + months) % 12 + 12) % 12) {
      date.setUTCDate(0);
    }
    return (
      date.getUTCFullYear() +
      "-" +
      pad(date.getUTCMonth() + 1) +
      "-" +
      pad(date.getUTCDate())
    );
  }

  function datePart(value) {
    if (!value) return null;
    return String(value).slice(0, 10);
  }

  function isDateOnly(value) {
    return DATE_ONLY.test(value);
  }

  function eventOverlaps(event, fromIso, toIso) {
    var start = datePart(event.start);
    var end = datePart(event.end || event.start);
    return end >= fromIso && start <= toIso;
  }

  function inRollingThreeMonths(event, todayIso) {
    return eventOverlaps(event, todayIso, addMonths(todayIso, 3));
  }

  function inYearAhead(event, todayIso) {
    return eventOverlaps(event, todayIso, addMonths(todayIso, 12));
  }

  function byStart(a, b) {
    if (a.start < b.start) return -1;
    if (a.start > b.start) return 1;
    return (a.title || "").localeCompare(b.title || "");
  }

  function filterByTown(events, town) {
    if (!town || town === "all") return events.slice();
    return events.filter(function (event) {
      return event.town === town;
    });
  }

  function rollingEvents(events, todayIso, town) {
    return filterByTown(events, town)
      .filter(function (event) {
        return inRollingThreeMonths(event, todayIso);
      })
      .sort(byStart);
  }

  function yearAheadMajor(events, todayIso, town) {
    return filterByTown(events, town)
      .filter(function (event) {
        return event.major && inYearAhead(event, todayIso);
      })
      .sort(byStart);
  }

  function monthKey(isoDate) {
    return isoDate.slice(0, 7);
  }

  function groupByMonth(events) {
    var groups = [];
    var index = {};
    events.forEach(function (event) {
      var key = monthKey(datePart(event.start));
      if (!index[key]) {
        index[key] = { key: key, events: [] };
        groups.push(index[key]);
      }
      index[key].events.push(event);
    });
    return groups;
  }

  function formatMonthHeading(yearMonth, timeZone) {
    var bits = yearMonth.split("-").map(Number);
    var date = new Date(Date.UTC(bits[0], bits[1] - 1, 1));
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      year: "numeric",
      timeZone: timeZone || "UTC"
    }).format(date);
  }

  function formatDate(value, timeZone) {
    var tz = timeZone || TIME_ZONE;
    if (isDateOnly(value)) {
      var bits = value.split("-").map(Number);
      var date = new Date(Date.UTC(bits[0], bits[1] - 1, bits[2]));
      return new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC"
      }).format(date);
    }
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: tz
    }).format(new Date(value));
  }

  function formatTime(value, timeZone) {
    if (!value || isDateOnly(value)) return null;
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: timeZone || TIME_ZONE
    }).format(new Date(value));
  }

  function formatDateRange(event, timeZone) {
    var tz = timeZone || TIME_ZONE;
    var startDate = formatDate(event.start, tz);
    var endDate = formatDate(event.end || event.start, tz);
    var startTime = formatTime(event.start, tz);
    var endTime = formatTime(event.end || event.start, tz);
    var startDay = datePart(event.start);
    var endDay = datePart(event.end || event.start);

    if (startDay === endDay) {
      if (startTime && endTime && startTime !== endTime) {
        return startDate + ", " + startTime + " – " + endTime + " ET";
      }
      if (startTime) {
        return startDate + ", " + startTime + " ET";
      }
      return startDate;
    }

    if (startTime && endTime) {
      return (
        startDate +
        ", " +
        startTime +
        " ET – " +
        endDate +
        ", " +
        endTime +
        " ET"
      );
    }
    return startDate + " – " + endDate;
  }

  function formatShortDate(value, timeZone) {
    var tz = timeZone || TIME_ZONE;
    if (isDateOnly(value)) {
      var bits = value.split("-").map(Number);
      var date = new Date(Date.UTC(bits[0], bits[1] - 1, bits[2]));
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC"
      }).format(date);
    }
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      timeZone: tz
    }).format(new Date(value));
  }

  function isSampleEvent(event) {
    if (!event) return false;
    if (typeof event.title === "string" && event.title.indexOf("[SAMPLE]") === 0) {
      return true;
    }
    return false;
  }

  function hasSampleData(data) {
    if (data && data.sample_data) return true;
    var events = (data && data.events) || [];
    return events.some(isSampleEvent);
  }

  return {
    TIME_ZONE: TIME_ZONE,
    TOWNS: TOWNS,
    DATE_ONLY: DATE_ONLY,
    DATE_TIME: DATE_TIME,
    todayInZone: todayInZone,
    addMonths: addMonths,
    datePart: datePart,
    eventOverlaps: eventOverlaps,
    inRollingThreeMonths: inRollingThreeMonths,
    inYearAhead: inYearAhead,
    filterByTown: filterByTown,
    rollingEvents: rollingEvents,
    yearAheadMajor: yearAheadMajor,
    groupByMonth: groupByMonth,
    formatMonthHeading: formatMonthHeading,
    formatDate: formatDate,
    formatDateRange: formatDateRange,
    formatShortDate: formatShortDate,
    isSampleEvent: isSampleEvent,
    hasSampleData: hasSampleData
  };
});
