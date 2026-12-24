const cards = document.querySelectorAll('.feature-card');
const obs = new IntersectionObserver((entries) => {
  entries.forEach((e, i) => {
    if (e.isIntersecting) {
      setTimeout(() => {
        e.target.classList.add('visible');
        e.target.style.opacity = 1;
        e.target.style.transform = 'none';
      }, i * 100);
      obs.unobserve(e.target);
    }
  });
}, { threshold: 0.1 });
cards.forEach(c => obs.observe(c));