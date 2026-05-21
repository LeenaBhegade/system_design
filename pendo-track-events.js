/**
 * Pendo Track Events instrumentation for the System Design Preparation study guide.
 *
 * Include this script on any page that renders the README content.
 * It attaches event listeners to interactive elements (checkboxes, links,
 * sections) and fires the corresponding pendo.track() calls.
 */
(function () {
  "use strict";

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  function pendoTrack(eventName, properties) {
    if (typeof pendo !== "undefined" && typeof pendo.track === "function") {
      pendo.track(eventName, properties);
    }
  }

  function getChecklistState() {
    var items = document.querySelectorAll(
      '.markdown-body input[type="checkbox"]'
    );
    var completed = 0;
    var total = items.length || 8; // fallback to known count
    items.forEach(function (cb) {
      if (cb.checked) completed++;
    });
    return {
      total_items_completed: completed,
      total_items_remaining: total - completed,
      completion_percentage: Math.round((completed / total) * 100),
    };
  }

  // Map checkbox index to item name / section id
  var checklistItems = [
    { name: "Starting point", section_id: "start" },
    { name: "basics", section_id: "basics" },
    { name: "How to answer in interviews", section_id: "howtoans" },
    {
      name: "Steps how I approach the system design questions in interviews",
      section_id: "myapproach",
    },
    { name: "Common Design questions", section_id: "designques" },
    { name: "architecture", section_id: "architecture" },
    { name: "company engineering blog links", section_id: "blog" },
    { name: "Low on time ?", section_id: "tldr" },
  ];

  // ---------------------------------------------------------------------------
  // Event 1 & 2 – study_checklist_item_completed / study_guide_fully_completed
  // ---------------------------------------------------------------------------

  function initChecklistTracking() {
    var checkboxes = document.querySelectorAll(
      '.markdown-body input[type="checkbox"]'
    );

    checkboxes.forEach(function (checkbox, index) {
      checkbox.addEventListener("change", function () {
        if (!this.checked) return; // only track completions

        var state = getChecklistState();
        var item = checklistItems[index] || {
          name: "unknown",
          section_id: "unknown",
        };

        // Event 1 – individual item completed
        pendoTrack("study_checklist_item_completed", {
          checklist_item_name: item.name,
          section_id: item.section_id,
          total_items_completed: state.total_items_completed,
          total_items_remaining: state.total_items_remaining,
          completion_percentage: state.completion_percentage,
        });

        // Event 2 – all items completed
        if (state.completion_percentage === 100) {
          pendoTrack("study_guide_fully_completed", {
            total_items_completed: state.total_items_completed,
            sections_completed_order: "index_order",
          });
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Event 3 – design_question_practiced
  // ---------------------------------------------------------------------------

  function initDesignQuestionTracking() {
    var section = document.querySelector('a[name="designques"]');
    if (!section) return;

    var container = section.closest("h2");
    if (!container) return;

    // Collect list items following the heading until the next heading
    var sibling = container.nextElementSibling;
    while (sibling && sibling.tagName !== "H2") {
      var links = sibling.querySelectorAll("a");
      links.forEach(function (link) {
        link.addEventListener("click", function () {
          var questionTitle =
            this.textContent.trim() ||
            sibling.textContent.trim().substring(0, 80);
          pendoTrack("design_question_practiced", {
            question_title: questionTitle,
            question_category: "system_design",
            has_external_resource: !!this.href,
          });
        });
      });

      // Also track clicks on list items without links
      if (sibling.tagName === "UL") {
        var listItems = sibling.querySelectorAll("li");
        listItems.forEach(function (li) {
          li.addEventListener("click", function (e) {
            if (e.target.tagName === "A") return; // handled above
            pendoTrack("design_question_practiced", {
              question_title: this.textContent.trim().substring(0, 80),
              question_category: "system_design",
              has_external_resource: false,
            });
          });
        });
      }

      sibling = sibling.nextElementSibling;
    }
  }

  // ---------------------------------------------------------------------------
  // Event 4 – external_learning_resource_engaged (Starting point section)
  // ---------------------------------------------------------------------------

  function initExternalResourceTracking() {
    var section = document.querySelector('a[name="start"]');
    if (!section) return;

    var container = section.closest("h2");
    if (!container) return;

    var sibling = container.nextElementSibling;
    while (sibling && sibling.tagName !== "H2") {
      var links = sibling.querySelectorAll("a[href]");
      links.forEach(function (link) {
        link.addEventListener("click", function () {
          var href = this.getAttribute("href") || "";
          var resourceType = "article";
          if (href.indexOf("youtube.com") !== -1) resourceType = "video";
          else if (href.indexOf("udacity.com") !== -1)
            resourceType = "course";

          pendoTrack("external_learning_resource_engaged", {
            resource_url: href.substring(0, 200),
            resource_title: this.textContent.trim().substring(0, 80),
            resource_type: resourceType,
            source_section: "starting_point",
            resource_format: resourceType === "video" ? "video" : "text",
          });
        });
      });
      sibling = sibling.nextElementSibling;
    }
  }

  // ---------------------------------------------------------------------------
  // Event 5 – architecture_reference_studied
  // ---------------------------------------------------------------------------

  function initArchitectureTracking() {
    var section = document.querySelector('a[name="architecture"]');
    if (!section) return;

    var container = section.closest("h2");
    if (!container) return;

    var architectureMap = {
      google: "Google",
      facebook: "Facebook",
      twitter: "Twitter",
      instagram: "Instagram",
      youtube: "YouTube",
      kafka: "Apache",
      redis: "Redis",
    };

    var sibling = container.nextElementSibling;
    while (sibling && sibling.tagName !== "H2") {
      var links = sibling.querySelectorAll("a[href]");
      links.forEach(function (link) {
        link.addEventListener("click", function () {
          var href = this.getAttribute("href") || "";
          var title = this.textContent.trim();
          var companyName = "unknown";
          var lowerTitle = title.toLowerCase();
          for (var key in architectureMap) {
            if (lowerTitle.indexOf(key) !== -1) {
              companyName = architectureMap[key];
              break;
            }
          }

          var resourceType = "paper";
          if (href.indexOf("youtube.com") !== -1) resourceType = "video";
          else if (href.indexOf(".pdf") !== -1) resourceType = "paper";
          else resourceType = "article";

          pendoTrack("architecture_reference_studied", {
            architecture_name: title.substring(0, 80),
            company_name: companyName,
            resource_url: href.substring(0, 200),
            resource_type: resourceType,
          });
        });
      });
      sibling = sibling.nextElementSibling;
    }
  }

  // ---------------------------------------------------------------------------
  // Event 6 – engineering_blog_explored
  // ---------------------------------------------------------------------------

  function initBlogTracking() {
    var section = document.querySelector('a[name="blog"]');
    if (!section) return;

    var container = section.closest("h2");
    if (!container) return;

    var blogClickCount = 0;

    var sibling = container.nextElementSibling;
    while (sibling && sibling.tagName !== "H2") {
      var links = sibling.querySelectorAll("a[href]");
      links.forEach(function (link) {
        link.addEventListener("click", function () {
          blogClickCount++;
          var title = this.textContent.trim();
          var companyName = title
            .replace(/Engineering.*$/, "")
            .replace(/Tech.*$/, "")
            .replace(/Blog.*$/, "")
            .replace(/Code.*$/, "")
            .replace(/The\s+/i, "")
            .trim();

          pendoTrack("engineering_blog_explored", {
            company_name: companyName.substring(0, 40),
            blog_url: (this.getAttribute("href") || "").substring(0, 200),
            referral_context: "study_guide",
            session_blog_count: blogClickCount,
          });
        });
      });
      sibling = sibling.nextElementSibling;
    }
  }

  // ---------------------------------------------------------------------------
  // Event 7 – interview_approach_section_reviewed
  // ---------------------------------------------------------------------------

  function initApproachSectionTracking() {
    var section = document.querySelector('a[name="myapproach"]');
    if (!section) return;

    var container = section.closest("h2");
    if (!container) return;

    var totalSteps = 9; // steps a through i
    var sectionEnterTime = null;
    var revisitCount = 0;

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            revisitCount++;
            sectionEnterTime = Date.now();
          } else if (sectionEnterTime) {
            var timeSpent = Math.round((Date.now() - sectionEnterTime) / 1000);
            if (timeSpent >= 10) {
              pendoTrack("interview_approach_section_reviewed", {
                steps_reviewed_count: totalSteps,
                total_steps: totalSteps,
                time_spent_seconds: timeSpent,
                revisit_count: revisitCount,
              });
            }
            sectionEnterTime = null;
          }
        });
      },
      { threshold: 0.5 }
    );

    observer.observe(container);
  }

  // ---------------------------------------------------------------------------
  // Event 8 – quick_reference_mode_used
  // ---------------------------------------------------------------------------

  function initQuickRefTracking() {
    var section = document.querySelector('a[name="tldr"]');
    if (!section) return;

    var container = section.closest("h2");
    if (!container) return;

    var sectionEnterTime = null;

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !sectionEnterTime) {
            sectionEnterTime = Date.now();

            pendoTrack("quick_reference_mode_used", {
              quick_ref_steps_viewed: 4,
            });
          }
        });
      },
      { threshold: 0.3 }
    );

    observer.observe(container);
  }

  // ---------------------------------------------------------------------------
  // Event 9 – study_guide_shared
  // ---------------------------------------------------------------------------

  function initShareTracking() {
    // Track if the user copies the URL (a proxy for sharing)
    document.addEventListener("copy", function () {
      var selection = window.getSelection().toString();
      if (
        selection.indexOf("github.com") !== -1 ||
        selection.indexOf("system_design") !== -1 ||
        selection.indexOf("system-design") !== -1
      ) {
        pendoTrack("study_guide_shared", {
          shared_section: window.location.hash || "full_guide",
          share_method: "copy",
        });
      }
    });

    // Track clicks on any native share API if available
    if (navigator.share) {
      var shareButtons = document.querySelectorAll("[data-share]");
      shareButtons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          pendoTrack("study_guide_shared", {
            shared_section: this.getAttribute("data-share") || "full_guide",
            share_method: "native_share",
          });
        });
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Event 10 – study_contribution_submitted
  // ---------------------------------------------------------------------------

  function initContributionTracking() {
    // Track clicks on "pull requests" or fork/contribute links
    var allLinks = document.querySelectorAll("a[href]");
    allLinks.forEach(function (link) {
      var href = (link.getAttribute("href") || "").toLowerCase();
      if (
        href.indexOf("/pull") !== -1 ||
        href.indexOf("/fork") !== -1 ||
        href.indexOf("/compare") !== -1
      ) {
        link.addEventListener("click", function () {
          pendoTrack("study_contribution_submitted", {
            contribution_type: "pull_request",
            target_section: "general",
            content_category: "study_guide",
          });
        });
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Initialize all tracking on DOM ready
  // ---------------------------------------------------------------------------

  function init() {
    initChecklistTracking();
    initDesignQuestionTracking();
    initExternalResourceTracking();
    initArchitectureTracking();
    initBlogTracking();
    initApproachSectionTracking();
    initQuickRefTracking();
    initShareTracking();
    initContributionTracking();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
