const THEME_KEY = "behavioral-pattern-tracker-theme";

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelectorAll("[data-theme-choice]").forEach(function (button) {
    button.setAttribute(
      "aria-pressed",
      button.getAttribute("data-theme-choice") === theme ? "true" : "false"
    );
  });
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    return;
  }
}

function startThemeToggle() {
  let theme = "light";
  try {
    theme = localStorage.getItem(THEME_KEY) || "light";
  } catch (error) {
    theme = "light";
  }
  setTheme(theme === "dark" ? "dark" : "light");
  document.querySelectorAll("[data-theme-choice]").forEach(function (button) {
    button.addEventListener("click", function () {
      setTheme(button.getAttribute("data-theme-choice"));
    });
  });
}

document.querySelectorAll(".delete-form").forEach(function (form) {
  form.addEventListener("submit", function (event) {
    if (!window.confirm("Delete this entry?")) {
      event.preventDefault();
    }
  });
});

document.querySelectorAll(".heat-day").forEach(function (button) {
  button.addEventListener("click", function () {
    document.querySelectorAll(".heat-day").forEach(function (other) {
      other.setAttribute("aria-pressed", "false");
    });
    button.setAttribute("aria-pressed", "true");
    const count = Number(button.getAttribute("data-day-count"));
    const label = button.getAttribute("data-day-label");
    document.getElementById("day-detail").textContent =
      count === 0
        ? label + ": nothing logged."
        : label + ": " + count + (count === 1 ? " moment" : " moments") + " logged.";
  });
});

startThemeToggle();
