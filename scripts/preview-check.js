#!/usr/bin/env node
/**
 * Sanity-check calendar filtering against data/events.json
 * as of a "today" date (default: today in America/New_York).
 *
 * Checks are data-driven: they verify the rolling 3-month window, the
 * year-ahead major list, town filters, sample-data removal, and that the
 * file contains real events. Pass a date as the first argument to pin "today".
 */
"use strict";

var fs = require("fs");
var path = require("path");
var C = require(path.join(__dirname, "..", "js", "calendar.js"));

var data = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "data", "events.json"), "utf8")
);
var today = process.argv[2] || C.todayInZone(new Date(), C.TIME_ZONE);
var events = data.events;
var failures = [];

function assert(cond, message) {
  if (!cond) failures.push(message);
}

var rolling = C.rollingEvents(events, today, "all");
var major = C.yearAheadMajor(events, today, "all");
var rollingEnd = C.addMonths(today, 3);
var yearEnd = C.addMonths(today, 12);

console.log("Today:", today);
console.log("Three-month window through:", rollingEnd);
console.log("Year-ahead window through:", yearEnd);
console.log("Rolling events (" + rolling.length + "):");
rolling.forEach(function (e) {
  console.log("  - " + e.start.slice(0, 10) + "  " + e.town + "  " + e.title);
});
console.log("Major year-ahead (" + major.length + "):");
major.forEach(function (e) {
  console.log("  - " + e.start.slice(0, 10) + "  " + e.town + "  " + e.title);
});

// Window arithmetic
assert(C.addMonths("2026-12-06", 3) === "2027-03-06", "3-month window end should be 2027-03-06");
assert(C.addMonths("2026-12-06", 12) === "2027-12-06", "12-month window end should be 2027-12-06");

// No placeholder sample data remains
assert(!data.sample_data, "sample_data flag should be false");
assert(!C.hasSampleData(data), "events file should not contain sample data");
events.forEach(function (e) {
  assert(String(e.title).indexOf("[SAMPLE]") === -1, "Sample title remains: " + e.id);
  assert(!/^sample-/.test(e.id), "Sample id remains: " + e.id);
});

// There is real upcoming content
assert(events.length > 0, "Expected at least one event");
assert(rolling.length > 0, "Expected at least one event in the 3-month window");

// Rolling window membership and ordering
rolling.forEach(function (e) {
  assert(C.inRollingThreeMonths(e, today), "Rolling event outside window: " + e.id);
});
for (var i = 1; i < rolling.length; i++) {
  assert(rolling[i - 1].start.slice(0, 10) <= rolling[i].start.slice(0, 10), "Rolling events out of order at " + rolling[i].id);
}
var expectedRollingCount = events.filter(function (e) {
  return C.inRollingThreeMonths(e, today);
}).length;
assert(rolling.length === expectedRollingCount, "Rolling count mismatch");

// Year-ahead majors
major.forEach(function (e) {
  assert(e.major === true, "Non-major event in year-ahead list: " + e.id);
  assert(C.inYearAhead(e, today), "Year-ahead event outside 12-month window: " + e.id);
});

// Town filters: every in-scope town has at least one event, and filters never leak
C.TOWNS.forEach(function (town) {
  var count = events.filter(function (e) { return e.town === town; }).length;
  assert(count >= 1, "Expected at least one event for " + town);
  C.rollingEvents(events, today, town).forEach(function (e) {
    assert(e.town === town, town + " filter leaked " + e.town);
  });
  C.yearAheadMajor(events, today, town).forEach(function (e) {
    assert(e.town === town, town + " major filter leaked " + e.town);
  });
});

// Orlando is reserved for climbing coverage
events.filter(function (e) { return e.town === "Orlando"; }).forEach(function (e) {
  assert(e.category === "climbing", "Orlando event should be category climbing: " + e.id);
});

if (failures.length) {
  console.error("\npreview-check failed:");
  failures.forEach(function (f) { console.error("  - " + f); });
  process.exit(1);
}
console.log("\nOK: filter and window checks passed.");
