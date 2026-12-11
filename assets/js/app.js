const menuButton = document.querySelector('.menu-button');
const nav = document.querySelector('.nav');
if (menuButton && nav) {
  menuButton.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(isOpen));
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
  }));
}
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

const form = document.getElementById('signup-form');
if (form) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    const message = document.getElementById('form-message');
    message.textContent = '¡Gracias por tu interés! Este formulario es una maqueta y todavía no envía la solicitud. Lo conectaremos a un servicio de recepción antes de publicar la web.';
  });
}
