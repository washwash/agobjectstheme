(function () {
  const drawer = document.getElementById('basket-drawer');
  if (!drawer) return;

  const body = drawer.querySelector('[data-basket-body]');
  const heading = drawer.querySelector('[data-basket-heading]');
  const countEls = document.querySelectorAll('[data-cart-count]');

  function setOpen(open) {
    drawer.setAttribute('data-open', open ? 'true' : 'false');
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }

  document.addEventListener('click', (event) => {
    const openBtn = event.target.closest('[data-basket-open]');
    if (openBtn) {
      event.preventDefault();
      setOpen(true);
      return;
    }
    const closeBtn = event.target.closest('[data-basket-close]');
    if (closeBtn) {
      event.preventDefault();
      setOpen(false);
      return;
    }
    const inc = event.target.closest('[data-line-increment]');
    if (inc) {
      const li = inc.closest('[data-line-item]');
      if (li) changeLine(parseInt(li.dataset.lineIndex, 10), currentQty(li) + 1);
      return;
    }
    const dec = event.target.closest('[data-line-decrement]');
    if (dec) {
      const li = dec.closest('[data-line-item]');
      if (li) changeLine(parseInt(li.dataset.lineIndex, 10), Math.max(0, currentQty(li) - 1));
      return;
    }
    const rem = event.target.closest('[data-line-remove]');
    if (rem) {
      const li = rem.closest('[data-line-item]');
      if (li) changeLine(parseInt(li.dataset.lineIndex, 10), 0);
      return;
    }
  });

  function currentQty(li) {
    const q = li.querySelector('[data-line-quantity]');
    return q ? parseInt(q.textContent.trim(), 10) || 0 : 0;
  }

  document.addEventListener('submit', async (event) => {
    const form = event.target.closest('[data-add-to-cart-form]');
    if (!form) return;
    event.preventDefault();
    const btn = form.querySelector('[data-add-to-cart-button]');
    if (btn) btn.setAttribute('disabled', '');
    try {
      const res = await fetch((window.Shopify.routes.root || '/') + 'cart/add.js', {
        method: 'POST',
        headers: { Accept: 'application/javascript', 'X-Requested-With': 'XMLHttpRequest' },
        body: new FormData(form),
      });
      if (!res.ok) throw new Error(await res.text());
      setOpen(true);
      await refreshDrawer();
    } catch (err) {
      console.error('Add to cart failed', err);
    } finally {
      if (btn) btn.removeAttribute('disabled');
    }
  });

  async function changeLine(line, quantity) {
    try {
      const res = await fetch((window.Shopify.routes.root || '/') + 'cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ line, quantity }),
      });
      if (!res.ok) throw new Error(await res.text());
      await refreshDrawer();
    } catch (err) {
      console.error('Cart change failed', err);
    }
  }

  async function refreshDrawer() {
    const res = await fetch((window.Shopify.routes.root || '/') + '?section_id=basket-drawer');
    if (!res.ok) return;
    const html = await res.text();
    const wrapper = document.createElement('div');
    wrapper.innerHTML = html;
    const next = wrapper.querySelector('#basket-drawer');
    if (!next) return;
    drawer.innerHTML = next.innerHTML;

    const cartRes = await fetch((window.Shopify.routes.root || '/') + 'cart.js', { headers: { Accept: 'application/json' } });
    if (cartRes.ok) {
      const cart = await cartRes.json();
      countEls.forEach((el) => { el.textContent = cart.item_count; });
    }
  }
})();
