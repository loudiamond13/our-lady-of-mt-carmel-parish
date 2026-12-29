// Adds "Show code" below the field, so a page without scripts has none.
const field = document.getElementById('code');
const box = document.createElement('input');
const label = document.createElement('label');

box.type = 'checkbox';
box.addEventListener('change', () => {
  field.type = box.checked ? 'text' : 'password';
});
// Hidden again before it is sent, so the browser does not keep the code as a word to suggest.
field.form.addEventListener('submit', () => {
  box.checked = false;
  field.type = 'password';
});
label.className = 'show';
label.append(box, 'Show code');
field.after(label);
