const search = document.querySelector('#tool-search');
const category = document.querySelector('#tool-category');
const cards = [...document.querySelectorAll('.tool')];
const clear = document.querySelector('#clear-tools');
const english = document.documentElement.lang === 'en';
document.querySelector('.filters').hidden = false;
function filterTools() {
  const query = search.value.trim().toLocaleLowerCase();
  clear.hidden = !search.value && category.value === 'all';
  let count = 0;
  for (const card of cards) {
    const matches = (category.value === 'all' || category.value === card.dataset.category) && card.textContent.toLocaleLowerCase().includes(query);
    card.hidden = !matches;
    if (matches) count++;
  }
  document.querySelector('#tool-count').textContent = clear.hidden
    ? (english ? `${count} tools` : `${count} 款工具`)
    : (english ? `${count} of ${cards.length} tools` : `${count} / ${cards.length} 款工具`);
  document.querySelector('#tool-empty').hidden = count !== 0;
}
search.addEventListener('input', filterTools);
category.addEventListener('change', filterTools);
clear.addEventListener('click', () => {
  category.value = 'all';
  search.value = '';
  filterTools();
  search.focus();
});
window.addEventListener('pageshow', filterTools);
