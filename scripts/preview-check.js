#!/usr/bin/env node
/**
 * Sanity-check calendar filtering against data/events.json
 * as of a fixed "today" (default: 2026-12-06 America/New_York).
 */
"use strict";

var fs = require("fs");
var path = require("path");
var C = require(path.join(__dirname, "..", "js", "calendar.js"));

var data = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "data", "events.json"), "utf8")
);
var today = process.argv[2] || "2026-12-06";
var events = data.events;
var failures = [];

function assert(cond, message) {
  if (!cond) failures.push(message);
}

var rolling = C.rollingEvents(events, today, "all");
var major = C.yearAheadMajor(events, today, "all");
var rollingIds = rolling.map(function (e) { return e.id; });
var majorIds = major.map(function (e) { return e.id; });

console.log("Today:", today);
console.log("Three-month window through:", C.addMonths(today, 3));
console.log("Year-ahead window through:", C.addMonths(today, 12));
console.log("Rolling events (" + rolling.length + "):");
rolling.forEach(function (e) {
  console.log("  - " + e.start.slice(0, 10) + "  " + e.town + "  " + e.title);
});
console.log("Major year-ahead (" + major.length + "):");
major.forEach(function (e) {
  console.log("  - " + e.start.slice(0, 10) + "  " + e.town + "  " + e.title);
});

assert(C.addMonths("2026-12-06", 3) === "2027-03-06", "3-month window end should be 2027-03-06");
assert(C.addMonths("2026-12-06", 12) === "2027-12-06", "12-month window end should be 2027-12-06");

var expectedRolling = [
  "sample-apopka-craft-fair-2026-12-19",
  "sample-apopka-monthly-market-2027-01-02",
  "sample-renningers-antiques-2027-01-16",
  "sample-high-point-climbing-2027-01-24",
  "sample-apopka-monthly-market-2027-02-06",
  "sample-downtown-mount-dora-2027-02-14",
  "sample-altamonte-market-2027-02-27",
  "sample-sanford-festival-2027-03-05",
  "sample-apopka-monthly-market-2027-03-06"
];
assert(rolling.length === expectedRolling.length, "Expected " + expectedRolling.length + " rolling events, got " + rolling.length);
expectedRolling.forEach(function (id) {
  assert(rollingIds.indexOf(id) !== -1, "Missing rolling event " + id);
});

assert(rollingIds.indexOf("sample-mount-dora-major-festival-2027-10-16") === -1, "October major festival should not be in the 3-month view");
assert(rollingIds.indexOf("sample-apopka-major-craft-fair-2027-11-13") === -1, "November major craft fair should not be in the 3-month view");

assert(majorIds.indexOf("sample-renningers-antiques-2027-01-16") !== -1, "Renninger's major event should appear in the year-ahead list");
assert(majorIds.indexOf("sample-mount-dora-major-festival-2027-10-16") !== -1, "October major festival should appear in the year-ahead list");
assert(majorIds.indexOf("sample-apopka-major-craft-fair-2027-11-13") !== -1, "November major craft fair should appear in the year-ahead list");
assert(major.length === 3, "Expected 3 major events in the next 12 months, got " + major.length);

var climbing = C.rollingEvents(events, today, "Orlando");
assert(climbing.length === 1, "Orlando filter should show the High Point climbing event");
assert(climbing[0].category === "climbing", "Orlando event should be category climbing");

var apopka = C.rollingEvents(events, today, "Apopka");
assert(apopka.length === 4, "Apopka 3-month filter should show 4 events, got " + apopka.length);

C.TOWNS.forEach(function (town) {
  var count = events.filter(function (e) { return e.town === town; }).length;
  assert(count >= 1, "Expected at least one sample event for " + town);
});

// Confirm a town filter does not leak other towns
C.rollingEvents(events, today, "Sanford").forEach(function (e) {
  assert(e.town === "Sanford", "Sanford filter leaked " + e.town);
});

if (failures.length) {
  console.error("\npreview-check failed:");
  failures.forEach(function (f) { console.error("  - " + f); });
  process.exit(1);
}
console.log("\nOK: filter and window checks passed.");
