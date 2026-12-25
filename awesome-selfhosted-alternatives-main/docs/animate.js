(() => {
  const list = document.getElementById("l");
  if (!("IntersectionObserver" in window)) return;
  list.classList.add("js");

  const io = new IntersectionObserver(entries => {
    entries
      .filter(entry => entry.isIntersecting)
      .forEach((entry, index) => {
        entry.target.style.setProperty("--d", index * 90 + "ms");
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      });
  });

  const watch = () => {
    io.disconnect();
    list.querySelectorAll("li:not(.in)").forEach(li => io.observe(li));
  };

  new MutationObserver(watch).observe(list, { childList: true });
  watch();
})();
