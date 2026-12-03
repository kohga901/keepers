'use strict';

const frame = document.querySelector('#tour-frame');
const buttons = [...document.querySelectorAll('[data-tour]')];

function selectTour(id) {
  const button = buttons.find(item => item.dataset.tour === id);
  buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  frame.title = `Keepers ${button.textContent.trim()} tutorial`;
  frame.src = `/tutorial/player/?tour=${id}`;
}

buttons.forEach(button => button.addEventListener('click', () => selectTour(button.dataset.tour)));
document.querySelectorAll('[data-select-tour]').forEach(link => {
  link.addEventListener('click', () => selectTour(link.dataset.selectTour));
});
