document.querySelectorAll(".delete-form").forEach(function (form) {
  form.addEventListener("submit", function (event) {
    if (!window.confirm("Delete this entry?")) {
      event.preventDefault();
    }
  });
});
