// Stand-in for chrome.storage so the demo page runs as a normal web page.
// Data lives in memory and resets when the page reloads.
// The demo acts as SCU's Workday so SCU's majors are available.
window.SRH_DEMO_URL = 'https://www.myworkday.com/scu/d/demo.htmld';
(function () {
  const memory = {};
  window.chrome = window.chrome || {};
  window.chrome.runtime = { id: 'demo' }; // the extension checks it's still loaded
  window.chrome.storage = {
    local: {
      async get(key) {
        return key in memory ? { [key]: structuredClone(memory[key]) } : {};
      },
      async set(items) {
        for (const [k, v] of Object.entries(items)) memory[k] = structuredClone(v);
      },
      async remove(key) {
        delete memory[key];
      },
    },
  };
})();
