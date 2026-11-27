import { useStore } from './store';
import { scrollToElement } from './smoothScroll';

// The proposal lives on the product page, so "show" means open it and scroll there.
export function showProposal() {
  useStore.getState().setView('designer');
  setTimeout(() => {
    const el = document.getElementById('proposal');
    if (el) scrollToElement(el);
  }, 80);
}
