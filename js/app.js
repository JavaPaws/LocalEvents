(function () {
  "use strict";

  var C = window.CasaKruseCalendar;
  var DATA_URL = "data/events.json";

  function townFromQuery() {
    try {
      var params = new URLSearchParams(window.location.search);
      var town = params.get("town");
      if (!town || town === "all") return "all";
      if (C.TOWNS.indexOf(town) !== -1) return town;
    } catch (err) {}
    return "all";
  }

  var state = {
    events: [],
    sampleData: false,
    town: townFromQuery(),
    today: C.todayInZone(new Date(), C.TIME_ZONE),
    error: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (key === "className") node.className = attrs[key];
        else if (key === "text") node.textContent = attrs[key];
        else if (key === "html") node.innerHTML = attrs[key];
        else if (key.indexOf("on") === 0 && typeof attrs[key] === "function") {
          node.addEventListener(key.slice(2).toLowerCase(), attrs[key]);
        } else if (attrs[key] !== null && attrs[key] !== undefined && attrs[key] !== false) {
          node.setAttribute(key, attrs[key] === true ? "" : String(attrs[key]));
        }
      });
    }
    (children || []).forEach(function (child) {
      if (child) node.appendChild(child);
    });
    return node;
  }

  function setStatus(message, isError) {
    var status = $("live-status");
    if (!status) return;
    status.textContent = message || "";
    status.className = isError ? "status error" : "status";
  }

  function renderFilters() {
    var nav = $("town-filters");
    nav.innerHTML = "";
    var towns = ["all"].concat(C.TOWNS);
    towns.forEach(function (town) {
      var selected = state.town === town;
      var label = town === "all" ? "All towns" : town;
      nav.appendChild(
        el("button", {
          type: "button",
          className: "filter-pill" + (selected ? " is-selected" : ""),
          text: label,
          "aria-pressed": selected ? "true" : "false",
          "data-town": town,
          onClick: function () {
            state.town = town;
            try {
              var url = new URL(window.location.href);
              if (town === "all") url.searchParams.delete("town");
              else url.searchParams.set("town", town);
              window.history.replaceState({}, "", url.pathname + url.search + url.hash);
            } catch (err) {}
            render();
          }
        })
      );
    });
  }

  function renderWindowLabel() {
    var end = C.addMonths(state.today, 3);
    $("window-label").textContent =
      "Showing " +
      C.formatDate(state.today) +
      " through " +
      C.formatDate(end) +
      ".";
    $("year-window-label").textContent =
      "Major events through " + C.formatDate(C.addMonths(state.today, 12)) + ".";
  }

  function sourceLink(event) {
    return el("a", {
      className: "source-link",
      href: event.source_url,
      target: "_blank",
      rel: "noopener noreferrer",
      text: "Source"
    });
  }

  function eventCard(event, compact) {
    var sample = C.isSampleEvent(event);
    var range = C.formatDateRange(event);
    var meta = [event.town];
    if (event.venue && event.venue.name) meta.push(event.venue.name);

    var card = el("article", {
      className: "event-card" + (compact ? " is-compact" : "") + (sample ? " is-sample" : ""),
      "data-event-id": event.id,
      "data-town": event.town,
      "data-category": event.category
    });

    var when = el("p", { className: "event-when", text: compact ? C.formatShortDate(event.start) : range });

    var title = el("h3", { className: "event-title", text: event.title });

    var badges = el("p", { className: "event-badges" }, [
      el("span", { className: "badge category", text: event.category }),
      event.major ? el("span", { className: "badge major", text: "Major event" }) : null,
      sample ? el("span", { className: "badge sample", text: "Sample" }) : null,
      event.recurrence && event.recurrence !== "one-time"
        ? el("span", { className: "badge recurrence", text: event.recurrence })
        : null
    ]);

    var where = el("p", { className: "event-where", text: meta.join(" · ") });

    if (!compact && event.venue && event.venue.address) {
      where.appendChild(el("span", { className: "dot", text: " · " }));
      where.appendChild(el("span", { className: "event-address", text: event.venue.address }));
    }

    card.appendChild(when);
    card.appendChild(title);
    card.appendChild(badges);
    card.appendChild(where);

    if (!compact && event.recurrence_note) {
      card.appendChild(
        el("p", {
          className: "event-recurrence",
          text: "Repeats " + event.recurrence_note + ". Each date is listed on its own."
        })
      );
    }

    if (!compact && event.notes) {
      card.appendChild(el("p", { className: "event-notes", text: event.notes }));
    }

    card.appendChild(sourceLink(event));

    return card;
  }

  function renderMain(events) {
    var root = $("month-groups");
    root.innerHTML = "";
    if (!events.length) {
      root.appendChild(
        el("p", {
          className: "empty",
          text: "No events in the next three months for this filter. Try another town, or check the year-ahead list for major events."
        })
      );
      return;
    }
    C.groupByMonth(events).forEach(function (group) {
      var section = el("section", { className: "month-group" }, [
        el("h2", { className: "month-heading", text: C.formatMonthHeading(group.key) })
      ]);
      group.events.forEach(function (event) {
        section.appendChild(eventCard(event, false));
      });
      root.appendChild(section);
    });
  }

  function renderSidebar(events) {
    var root = $("year-ahead-list");
    root.innerHTML = "";
    if (!events.length) {
      root.appendChild(
        el("p", {
          className: "empty",
          text: "No major events in the next 12 months for this filter."
        })
      );
      return;
    }
    events.forEach(function (event) {
      root.appendChild(eventCard(event, true));
    });
  }

  function renderBanner() {
    var banner = $("sample-banner");
    if (state.sampleData) {
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }
  }

  function render() {
    renderFilters();
    renderWindowLabel();
    renderBanner();
    var rolling = C.rollingEvents(state.events, state.today, state.town);
    var major = C.yearAheadMajor(state.events, state.today, state.town);
    renderMain(rolling);
    renderSidebar(major);
    $("app").setAttribute("data-ready", "true");
    $("app").setAttribute("data-town", state.town);
    $("app").setAttribute("data-rolling-count", String(rolling.length));
    $("app").setAttribute("data-major-count", String(major.length));
    window.__calendarState = {
      today: state.today,
      town: state.town,
      rollingCount: rolling.length,
      majorCount: major.length,
      rollingIds: rolling.map(function (e) { return e.id; }),
      majorIds: major.map(function (e) { return e.id; }),
      sampleData: state.sampleData,
      error: state.error
    };
    var townLabel = state.town === "all" ? "all towns" : state.town;
    setStatus(
      rolling.length +
        " upcoming event" +
        (rolling.length === 1 ? "" : "s") +
        " in the next three months for " +
        townLabel +
        ", and " +
        major.length +
        " major event" +
        (major.length === 1 ? "" : "s") +
        " in the next year."
    );
  }

  function showError(message) {
    state.error = message;
    $("app").setAttribute("data-ready", "error");
    setStatus(message, true);
    $("month-groups").innerHTML = "";
    $("month-groups").appendChild(el("p", { className: "empty error", text: message }));
  }

  function init(data) {
    state.events = (data && data.events) || [];
    state.sampleData = C.hasSampleData(data);
    render();
  }

  fetch(DATA_URL, { cache: "no-cache" })
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Could not load events (HTTP " + response.status + ").");
      }
      return response.json();
    })
    .then(init)
    .catch(function (err) {
      var message =
        "The events list could not be loaded. If you opened this file directly, start a local server instead — see the README.";
      console.error(err);
      showError(message);
    });
})();
