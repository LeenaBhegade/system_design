/**
 * Pendo Track Event instrumentation for the System Design Preparation study guide.
 *
 * This module attaches to the interactive elements of the rendered README
 * (checklist checkboxes, section links, design-problem lists, blog links, etc.)
 * and fires pendo.track() calls that capture meaningful study-progress metadata.
 *
 * Usage: include this script after the Pendo agent snippet on the page that
 * renders the study guide content.
 */

(function () {
  "use strict";

  /* ------------------------------------------------------------------ */
  /*  Helpers                                                            */
  /* ------------------------------------------------------------------ */

  var STORAGE_KEY = "sdp_progress";

  function getProgress() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch (_e) {
      return {};
    }
  }

  function saveProgress(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_e) {
      // localStorage unavailable – silently continue
    }
  }

  function safeTrack(eventName, properties) {
    if (typeof pendo !== "undefined" && typeof pendo.track === "function") {
      pendo.track(eventName, properties);
    }
  }

  var SECTION_NAMES = [
    "Starting point",
    "Basics",
    "How to answer in interviews",
    "Steps how I approach the system design questions in interviews",
    "Common Design questions",
    "Architecture",
    "Company engineering blog links",
    "Low on time?"
  ];

  var TOTAL_SECTIONS = SECTION_NAMES.length; // 8

  /* ------------------------------------------------------------------ */
  /*  Event 1 – learning_section_completed                              */
  /*  Event 2 – study_plan_completed                                    */
  /* ------------------------------------------------------------------ */

  function initChecklistTracking() {
    var checkboxes = document.querySelectorAll(
      '.task-list-item input[type="checkbox"]'
    );
    if (!checkboxes.length) return;

    checkboxes.forEach(function (checkbox, index) {
      checkbox.addEventListener("change", function () {
        if (!this.checked) return;

        var progress = getProgress();
        if (!progress.sections) progress.sections = {};
        if (!progress.startTime) progress.startTime = new Date().toISOString();

        var sectionName = SECTION_NAMES[index] || "Section " + (index + 1);
        progress.sections[index] = {
          name: sectionName,
          completedAt: new Date().toISOString()
        };
        saveProgress(progress);

        var completedCount = Object.keys(progress.sections).length;
        var completionPct = Math.round((completedCount / TOTAL_SECTIONS) * 100);

        // Event 1: learning_section_completed
        safeTrack("learning_section_completed", {
          sectionName: sectionName,
          sectionIndex: index + 1,
          totalSectionsCompleted: completedCount,
          totalSections: TOTAL_SECTIONS,
          completionPercentage: completionPct
        });

        // Event 2: study_plan_completed – fires when all 8 sections are done
        if (completedCount === TOTAL_SECTIONS) {
          var firstDate = null;
          var lastDate = null;
          Object.keys(progress.sections).forEach(function (key) {
            var d = progress.sections[key].completedAt;
            if (!firstDate || d < firstDate) firstDate = d;
            if (!lastDate || d > lastDate) lastDate = d;
          });

          var daysToComplete = 0;
          if (firstDate && lastDate) {
            daysToComplete = Math.max(
              0,
              Math.round(
                (new Date(lastDate) - new Date(firstDate)) / 86400000
              )
            );
          }

          safeTrack("study_plan_completed", {
            sectionsCompletedCount: TOTAL_SECTIONS,
            firstSectionCompletedDate: firstDate,
            lastSectionCompletedDate: lastDate,
            daysToComplete: daysToComplete
          });
        }
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Event 3 – design_problem_practiced                                */
  /* ------------------------------------------------------------------ */

  var DESIGN_PROBLEMS = [
    "Design amazon's frequently viewed product page",
    "Design an online poker game for multiplayer",
    "Design a url compression system",
    "Search engine",
    "Design dropbox's architecture",
    "Design a picture sharing website",
    "Design a news feed",
    "Design a product based on maps",
    "Design malloc, free and garbage collection system",
    "Design a site like junglee.com",
    "A web application for chatting",
    "Design a system for collaberating over a document",
    "top 'n' or most frequent items of a running stream",
    "Design election commission architecture",
    "Design a logging system"
  ];

  function initDesignProblemTracking() {
    var designSection = document.querySelector('a[name="designques"]');
    if (!designSection) return;

    var container = designSection.closest("h2");
    if (!container) return;

    var listItems = [];
    var sibling = container.nextElementSibling;
    while (sibling) {
      if (sibling.tagName === "UL") {
        listItems = sibling.querySelectorAll("li");
        break;
      }
      if (sibling.tagName === "H2") break;
      sibling = sibling.nextElementSibling;
    }

    listItems.forEach(function (li, idx) {
      li.style.cursor = "pointer";
      li.addEventListener("click", function () {
        var problemName =
          DESIGN_PROBLEMS[idx] || li.textContent.trim().substring(0, 80);

        safeTrack("design_problem_practiced", {
          problemName: problemName,
          problemCategory: "system_design",
          attemptNumber: 1,
          completionStatus: "practiced"
        });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Event 4 – interview_approach_step_reviewed                        */
  /* ------------------------------------------------------------------ */

  var APPROACH_STEPS = [
    "Be absolutely sure you understand the problem being asked",
    "Use-cases",
    "Solve the problem for a very small set",
    "Write down the various components",
    "Rule of thumb remember atleast these",
    "Special cases for the question asked",
    "Look for minor optimization",
    "Scaling out or up",
    "Check with the interviewer"
  ];

  function initApproachStepTracking() {
    var approachSection = document.querySelector('a[name="myapproach"]');
    if (!approachSection) return;

    var container = approachSection.closest("h2");
    if (!container) return;

    var listItems = [];
    var sibling = container.nextElementSibling;
    while (sibling) {
      if (sibling.tagName === "UL") {
        listItems = sibling.querySelectorAll(":scope > li");
        break;
      }
      if (sibling.tagName === "H2") break;
      sibling = sibling.nextElementSibling;
    }

    var stepsReviewed = 0;
    listItems.forEach(function (li, idx) {
      li.style.cursor = "pointer";
      li.addEventListener("click", function () {
        stepsReviewed++;
        var stepId = String.fromCharCode(97 + idx); // a, b, c …
        var stepName = APPROACH_STEPS[idx] || "Step " + stepId;

        safeTrack("interview_approach_step_reviewed", {
          stepIdentifier: stepId,
          stepName: stepName,
          stepsCompletedInSession: stepsReviewed,
          totalStepsReviewed: stepsReviewed
        });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Event 5 – architecture_reference_studied                          */
  /* ------------------------------------------------------------------ */

  var ARCHITECTURE_REFS = [
    { name: "Basics of google search", company: "Google" },
    { name: "Messaging frameworks (Kafka, RabbitMQ)", company: "Various" },
    { name: "Redis, MongoDB, Cassandra overview", company: "Various" },
    { name: "Google file system", company: "Google" },
    { name: "Google architecture", company: "Google" },
    { name: "Instagram architecture", company: "Instagram" },
    { name: "Memcache scaling by Facebook", company: "Facebook" },
    { name: "Twitter scaling and Facebook feeds", company: "Twitter/Facebook" },
    { name: "Facebook graph API", company: "Facebook" },
    { name: "Facebook haystack needle architecture", company: "Facebook" },
    { name: "YouTube architecture and optimizations", company: "YouTube" }
  ];

  function initArchitectureTracking() {
    var archSection = document.querySelector('a[name="architecture"]');
    if (!archSection) return;

    var container = archSection.closest("h2");
    if (!container) return;

    var listItems = [];
    var sibling = container.nextElementSibling;
    while (sibling) {
      if (sibling.tagName === "UL") {
        listItems = sibling.querySelectorAll("li");
        break;
      }
      if (sibling.tagName === "H2") break;
      sibling = sibling.nextElementSibling;
    }

    listItems.forEach(function (li, idx) {
      var links = li.querySelectorAll("a");
      var target = links.length ? links[0] : li;

      target.addEventListener("click", function () {
        var ref = ARCHITECTURE_REFS[idx] || {
          name: li.textContent.trim().substring(0, 60),
          company: "Unknown"
        };

        safeTrack("architecture_reference_studied", {
          architectureName: ref.name,
          company: ref.company,
          resourceType: links.length ? "linked_paper" : "description"
        });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Event 6 – engineering_blog_explored                               */
  /* ------------------------------------------------------------------ */

  function initBlogTracking() {
    var blogSection = document.querySelector('a[name="blog"]');
    if (!blogSection) return;

    var container = blogSection.closest("h2");
    if (!container) return;

    var listItems = [];
    var sibling = container.nextElementSibling;
    while (sibling) {
      if (sibling.tagName === "UL") {
        listItems = sibling.querySelectorAll("li");
        break;
      }
      if (sibling.tagName === "H2") break;
      sibling = sibling.nextElementSibling;
    }

    listItems.forEach(function (li) {
      var link = li.querySelector("a");
      if (!link) return;

      link.addEventListener("click", function () {
        var blogName = link.textContent.trim();
        var companyName = blogName
          .replace(/engineering/i, "")
          .replace(/tech blog/i, "")
          .replace(/blog/i, "")
          .trim();

        safeTrack("engineering_blog_explored", {
          blogName: blogName,
          companyName: companyName,
          blogUrl: link.href || ""
        });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Event 7 – quick_reference_used                                    */
  /* ------------------------------------------------------------------ */

  function initQuickRefTracking() {
    var tldrSection = document.querySelector('a[name="tldr"]');
    if (!tldrSection) return;

    var container = tldrSection.closest("h2");
    if (!container) return;

    // Track when the section becomes visible (scroll into view)
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var progress = getProgress();
            var completedSections = progress.sections
              ? Object.keys(progress.sections).length
              : 0;

            safeTrack("quick_reference_used", {
              quickRefStepCompleted: "viewed",
              totalQuickRefSteps: 4,
              previousSectionsCompleted: completedSections,
              entryPoint: document.referrer || "direct"
            });
            observer.disconnect();
          }
        });
      },
      { threshold: 0.5 }
    );
    observer.observe(container);

    // Also track clicks on individual quick-ref steps
    var listItems = [];
    var sibling = container.nextElementSibling;
    while (sibling) {
      if (sibling.tagName === "UL") {
        listItems = sibling.querySelectorAll("li");
        break;
      }
      if (sibling.tagName === "H2") break;
      sibling = sibling.nextElementSibling;
    }

    listItems.forEach(function (li, idx) {
      li.addEventListener("click", function () {
        safeTrack("quick_reference_used", {
          quickRefStepCompleted: idx + 1,
          totalQuickRefSteps: 4,
          previousSectionsCompleted: 0,
          entryPoint: "step_click"
        });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Event 8 – fundamentals_topic_mastered                             */
  /* ------------------------------------------------------------------ */

  var FUNDAMENTALS = [
    "Operating system basics",
    "Networking basics",
    "Concurrency basics",
    "DB basics",
    "Web architecture basics",
    "CAP theorem"
  ];

  var TOTAL_FUNDAMENTALS = FUNDAMENTALS.length;

  function initFundamentalsTracking() {
    var basicsSection = document.querySelector('a[name="basics"]');
    if (!basicsSection) return;

    var container = basicsSection.closest("h2");
    if (!container) return;

    var listItems = [];
    var sibling = container.nextElementSibling;
    while (sibling) {
      if (sibling.tagName === "OL") {
        listItems = sibling.querySelectorAll("li");
        break;
      }
      if (sibling.tagName === "H2") break;
      sibling = sibling.nextElementSibling;
    }

    var topicsMastered = 0;

    listItems.forEach(function (li, idx) {
      li.style.cursor = "pointer";
      li.addEventListener("click", function () {
        topicsMastered++;
        var topicName = FUNDAMENTALS[idx] || "Topic " + (idx + 1);

        safeTrack("fundamentals_topic_mastered", {
          topicName: topicName,
          topicIndex: idx + 1,
          totalTopicsMastered: topicsMastered,
          totalTopics: TOTAL_FUNDAMENTALS
        });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Initialise all tracking on DOM ready                              */
  /* ------------------------------------------------------------------ */

  function initAllTracking() {
    initChecklistTracking();
    initDesignProblemTracking();
    initApproachStepTracking();
    initArchitectureTracking();
    initBlogTracking();
    initQuickRefTracking();
    initFundamentalsTracking();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAllTracking);
  } else {
    initAllTracking();
  }
})();
