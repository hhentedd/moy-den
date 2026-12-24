'use strict';
/* Выполняется до первой отрисовки, чтобы экран сразу открылся в выбранном стиле */
try { document.documentElement.dataset.style = JSON.parse(localStorage.getItem('moy-den-v1')).set.style || 'emerald'; } catch (e) { document.documentElement.dataset.style = 'emerald'; }
