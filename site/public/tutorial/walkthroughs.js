'use strict';

const frame = document.querySelector('#tour-frame');
const buttons = [...document.querySelectorAll('[data-tour]')];

buttons.forEach(button => button.addEventListener('click', () => {
  buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  frame.title = `Keepers ${button.textContent.trim()} tutorial`;
  frame.src = `/tutorial/player/?tour=${button.dataset.tour}`;
}));
