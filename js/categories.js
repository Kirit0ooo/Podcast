// Shared category rules for the player (js/app.js) and about page (js/about.js).
// Loaded as a classic script before those files; exposes window.CategoryRules.
// Order matters: first matching pattern wins, so specific rules precede general ones.
(function () {
  const CATEGORY_RULES = [
    { pattern: /^full show/i, category: "FULL SHOW", icon: "podcasts" },
    { pattern: /second date update classics/i, category: "2nd Date Classics", icon: "history" },
    { pattern: /second date update update/i, category: "2nd Date UPDATE", icon: "update" },
    { pattern: /second date update/i, category: "2nd Date Update", icon: "favorite" },
    { pattern: /awkward tuesday/i, category: "Awkward Tuesday", icon: "sentiment_very_dissatisfied" },
    { pattern: /awkward thursday/i, category: "Awkward Thursday", icon: "sentiment_very_dissatisfied" },
    { pattern: /textual healing/i, category: "Textual Healing", icon: "chat" },
    { pattern: /closure call/i, category: "Closure Call", icon: "call" },
    { pattern: /blind love is\?/i, category: "Blind Love Is?", icon: "visibility" },
    { pattern: /say yes to the ex/i, category: "Say Yes To The Ex", icon: "heart_broken" },
    { pattern: /phone tap/i, category: "Phone Tap", icon: "phone" },
    { pattern: /brooke breaks you up/i, category: "Brooke Breaks You Up", icon: "person_remove" },
    { pattern: /alexis asks you out/i, category: "Alexis Asks You Out", icon: "person_add" },
    { pattern: /loser lines/i, category: "Loser Line", icon: "trending_down" }
  ];

  const OTHER_CATEGORY = { name: "Other Segments", icon: "music_note" };

  /** Resolve an episode title to its category name and icon. */
  function getCategoryInfo(title) {
    const t = String(title || '').toLowerCase();
    for (const rule of CATEGORY_RULES) {
      if (rule.pattern.test(t)) {
        return { name: rule.category, icon: rule.icon };
      }
    }
    return { ...OTHER_CATEGORY };
  }

  window.CategoryRules = { CATEGORY_RULES, getCategoryInfo };
})();
