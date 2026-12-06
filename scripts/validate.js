#!/usr/bin/env node
/**
 * Validate data/events.json against data/events.schema.json
 * and a few extra calendar rules. No npm dependencies.
 */
"use strict";

var fs = require("fs");
var path = require("path");

var calendar;
try {
  calendar = require("./../js/calendar.js");
} catch (err) {
  calendar = require(path.join(__dirname, "..", "js", "calendar.js"));
}

var ROOT = path.join(__dirname, "..");
var DATA_PATH = path.join(ROOT, "data", "events.json");
var SCHEMA_PATH = path.join(ROOT, "data", "events.schema.json");

var DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
var DATE_TIME =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?$/;
var HTTP_URL = /^https?:\/\/\S+$/i;

function loadJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function dateOk(value) {
  return typeof value === "string" && (DATE_ONLY.test(value) || DATE_TIME.test(value));
}

function toSortable(value) {
  if (DATE_ONLY.test(value)) return value + "T00:00:00";
  return value;
}

function validateAgainstSchema(data, schema) {
  var errors = [];
  var eventSchema = schema.$defs && schema.$defs.event;
  if (!eventSchema) {
    errors.push("Schema is missing $defs.event.");
    return errors;
  }

  if (!isPlainObject(data)) {
    errors.push("events.json must be an object with an events array.");
    return errors;
  }

  var allowedRoot = Object.keys(schema.properties || {});
  Object.keys(data).forEach(function (key) {
    if (allowedRoot.indexOf(key) === -1) {
      errors.push('Unknown top-level field "' + key + '".');
    }
  });

  (schema.required || []).forEach(function (key) {
    if (!(key in data)) errors.push('Missing required top-level field "' + key + '".');
  });

  if ("generated" in data && data.generated != null && !DATE_ONLY.test(data.generated)) {
    errors.push('generated must be a YYYY-MM-DD date.');
  }
  if ("sample_data" in data && typeof data.sample_data !== "boolean") {
    errors.push("sample_data must be a boolean when present.");
  }
  if (!Array.isArray(data.events)) {
    errors.push("events must be an array.");
    return errors;
  }

  var required = eventSchema.required || [];
  var props = eventSchema.properties || {};
  var allowed = Object.keys(props);

  data.events.forEach(function (event, index) {
    var prefix = "events[" + index + "]" + (event && event.id ? " (" + event.id + ")" : "");
    if (!isPlainObject(event)) {
      errors.push(prefix + " must be an object.");
      return;
    }
    Object.keys(event).forEach(function (key) {
      if (allowed.indexOf(key) === -1) {
        errors.push(prefix + ' has unknown field "' + key + '".');
      }
    });
    required.forEach(function (key) {
      if (!(key in event) || event[key] === undefined) {
        errors.push(prefix + ' is missing required field "' + key + '".');
      }
    });

    if (typeof event.id !== "string" || !event.id.trim()) {
      errors.push(prefix + " id must be a non-empty string.");
    }
    if (typeof event.title !== "string" || !event.title.trim()) {
      errors.push(prefix + " title must be a non-empty string.");
    }
    if (!dateOk(event.start)) {
      errors.push(prefix + " start must be YYYY-MM-DD or an ISO date-time.");
    }
    if (!dateOk(event.end)) {
      errors.push(prefix + " end must be YYYY-MM-DD or an ISO date-time.");
    }
    if (props.town && props.town.enum && props.town.enum.indexOf(event.town) === -1) {
      errors.push(prefix + ' has unknown town "' + event.town + '".');
    }
    if (props.category && props.category.enum && props.category.enum.indexOf(event.category) === -1) {
      errors.push(prefix + ' has unknown category "' + event.category + '".');
    }
    if (props.recurrence && props.recurrence.enum && props.recurrence.enum.indexOf(event.recurrence) === -1) {
      errors.push(prefix + ' has unknown recurrence "' + event.recurrence + '".');
    }
    if (props.origin && props.origin.enum && props.origin.enum.indexOf(event.origin) === -1) {
      errors.push(prefix + ' has unknown origin "' + event.origin + '".');
    }
    if (typeof event.major !== "boolean") {
      errors.push(prefix + " major must be a boolean.");
    }
    if (typeof event.source_url !== "string" || !HTTP_URL.test(event.source_url)) {
      errors.push(prefix + " source_url must be an http(s) URL.");
    }
    if (event.recurrence_note != null && typeof event.recurrence_note !== "string") {
      errors.push(prefix + " recurrence_note must be a string or null.");
    }
    if (event.notes != null && typeof event.notes !== "string") {
      errors.push(prefix + " notes must be a string or null.");
    }
    if (event.date_added && !DATE_ONLY.test(event.date_added)) {
      errors.push(prefix + " date_added must be YYYY-MM-DD.");
    }
    if (!isPlainObject(event.venue)) {
      errors.push(prefix + " venue must be an object with name and address.");
    } else {
      if (typeof event.venue.name !== "string" || !event.venue.name.trim()) {
        errors.push(prefix + " venue.name must be a non-empty string.");
      }
      if (typeof event.venue.address !== "string" || !event.venue.address.trim()) {
        errors.push(prefix + " venue.address must be a non-empty string.");
      }
      Object.keys(event.venue).forEach(function (key) {
        if (key !== "name" && key !== "address") {
          errors.push(prefix + ' venue has unknown field "' + key + '".');
        }
      });
    }
    if (dateOk(event.start) && dateOk(event.end) && toSortable(event.end) < toSortable(event.start)) {
      errors.push(prefix + " end is before start.");
    }
    if (
      event.recurrence &&
      event.recurrence !== "one-time" &&
      (!event.recurrence_note || !String(event.recurrence_note).trim())
    ) {
      errors.push(prefix + " repeating events should include a recurrence_note.");
    }
  });

  return errors;
}

function extraChecks(data) {
  var warnings = [];
  var errors = [];
  var ids = {};
  (data.events || []).forEach(function (event) {
    if (event.id) {
      if (ids[event.id]) errors.push('Duplicate event id "' + event.id + '".');
      ids[event.id] = true;
    }
  });

  var towns = {};
  (data.events || []).forEach(function (event) {
    towns[event.town] = true;
  });
  calendar.TOWNS.forEach(function (town) {
    if (!towns[town]) {
      warnings.push("No events found for in-scope town: " + town + ".");
    }
  });

  if (data.sample_data || calendar.hasSampleData(data)) {
    warnings.push(
      "This file still contains placeholder sample data. Remove it before launch."
    );
  }

  return { errors: errors, warnings: warnings };
}

function main() {
  var schema = loadJson(SCHEMA_PATH);
  var data = loadJson(DATA_PATH);
  var errors = validateAgainstSchema(data, schema);
  var extra = extraChecks(data);
  errors = errors.concat(extra.errors);

  extra.warnings.forEach(function (warning) {
    console.warn("Warning: " + warning);
  });
  if (errors.length) {
    console.error("Validation failed with " + errors.length + " error(s):");
    errors.forEach(function (error) {
      console.error("  - " + error);
    });
    process.exit(1);
  }
  console.log("OK: " + data.events.length + " event(s) in " + path.relative(ROOT, DATA_PATH) + " passed validation.");
}

main();
