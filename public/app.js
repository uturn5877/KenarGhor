(() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  const els = {
    form: $('#f'),
    q: $('#q'),
    suggestions: $('#suggestions'),
    products: $('#products'),
    count: $('#n'),
    sort: $('#sort'),
    filterBtn: $('#filterBtn'),
    filters: $('#filters'),
    brand: $('#brand'),
    min: $('#min'),
    max: $('#max'),
    rating: $('#rating'),
    apply: $('#apply'),
    recent: $('#recent')
  };

  let cart = JSON.parse(localStorage.getItem('kgcart') || '[]');
  let compare = JSON.parse(localStorage.getItem('kgcompare') || '[]');
  let category = 'All';
  let suggestionTimer;

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));

  const setCartCount = () => {
    const total = cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
    if (els.count) els.count.textContent = total;
  };

  function showMessage(message, type = 'error') {
    if (!els.products) return;
    els.products.innerHTML = `<div class="panel searchMessage ${type}"><h3>${esc(message)}</h3></div>`;
  }

  async function getJSON(url, options) {
    const response = await fetch(url, options);
    const text = await response.text();
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch (_) {}
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    return data;
  }

  async function loadProducts() {
    if (!els.products) return;

    const params = new URLSearchParams();
    const keyword = els.q?.value.trim() || '';
    if (keyword) params.set('q', keyword);
    if (category !== 'All') params.set('category', category);
    if (els.sort?.value) params.set('sort', els.sort.value);
    if (els.brand?.value && els.brand.value !== 'All') params.set('brand', els.brand.value);
    if (els.min?.value) params.set('min', els.min.value);
    if (els.max?.value) params.set('max', els.max.value);
    if (els.rating?.value && els.rating.value !== '0') params.set('rating', els.rating.value);

    try {
      const products = await getJSON('/api/products?' + params.toString());
      renderProducts(products);
      if (keyword) els.products.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      console.error('Product search error:', error);
      showMessage('Search could not be completed. Please check that the server is running and try again.');
    }
  }

  function renderProducts(products) {
    els.products.innerHTML = products.map((product) => {
      const oldPrice = Number(product.price) !== Number(product.final_price);
      const image = String(product.image || '🛍️');
      const visual = image.startsWith('/')
        ? `<img src="${esc(image)}" alt="${esc(product.name)}" loading="lazy">`
        : esc(image);

      return `<article class="card">
        <a href="/product.html?id=${encodeURIComponent(product.id)}" onclick="remember(${Number(product.id)})">
          <div class="pic">${visual}</div>
        </a>
        <div class="info">
          <div class="muted">${esc(product.brand || product.category)}</div>
          <h3><a href="/product.html?id=${encodeURIComponent(product.id)}">${esc(product.name)}</a></h3>
          <div class="rating">${product.rating ? `⭐ ${product.rating} (${product.reviews})` : 'No reviews yet'}</div>
          <div class="prices"><b>৳${Number(product.final_price || 0).toLocaleString()}</b>${oldPrice ? `<del>৳${Number(product.price).toLocaleString()}</del><span>${Number(product.discount || 0)}% OFF</span>` : ''}</div>
          <small>${Number(product.stock) > 0 ? 'In stock' : 'Out of stock'} · ${Number(product.delivery_days || 3)} day delivery</small>
          <div class="cardBtns">
            <button class="add" onclick="add(${Number(product.id)})" ${Number(product.stock) <= 0 ? 'disabled' : ''}>${Number(product.stock) > 0 ? 'Add to Cart' : 'Out of Stock'}</button>
            <button class="icon" onclick="wish(${Number(product.id)})" aria-label="Wishlist">♡</button>
            <button class="icon" onclick="toggleCompare(${Number(product.id)})" aria-label="Compare">⇄</button>
          </div>
        </div>
      </article>`;
    }).join('') || '<div class="panel"><h3>No products found</h3><p>Try another keyword, category or filter.</p></div>';
  }

  window.add = function (id) {
    const item = cart.find((x) => Number(x.id) === Number(id));
    if (item) item.qty += 1;
    else cart.push({ id: Number(id), qty: 1 });
    localStorage.setItem('kgcart', JSON.stringify(cart));
    setCartCount();
    toast('Added to cart 🛒');
  };

  window.wish = async function (id) {
    try {
      const data = await getJSON('/api/wishlist/' + encodeURIComponent(id), { method: 'POST' });
      toast(data.liked ? 'Added to wishlist ❤️' : 'Removed from wishlist');
    } catch (error) {
      if (error.message === 'Login required') location.href = '/login.html';
      else toast(error.message);
    }
  };

  window.remember = function (id) {
    const ids = JSON.parse(localStorage.getItem('kgrecent') || '[]').filter((x) => Number(x) !== Number(id));
    ids.unshift(Number(id));
    localStorage.setItem('kgrecent', JSON.stringify(ids.slice(0, 8)));
  };

  async function loadRecent() {
    if (!els.recent) return;
    const ids = JSON.parse(localStorage.getItem('kgrecent') || '[]');
    if (!ids.length) {
      els.recent.innerHTML = '<p class="muted">Products you view will appear here.</p>';
      return;
    }
    try {
      const all = await getJSON('/api/products');
      els.recent.innerHTML = ids.map((id) => all.find((x) => Number(x.id) === Number(id)))
        .filter(Boolean)
        .map((x) => `<a class="mini" href="/product.html?id=${x.id}"><span>${esc(x.image)}</span><b>${esc(x.name)}</b><small>৳${Number(x.final_price).toLocaleString()}</small></a>`).join('');
    } catch (_) {}
  }

  window.toggleCompare = async function (id) {
    if (compare.includes(Number(id))) compare = compare.filter((x) => Number(x) !== Number(id));
    else if (compare.length < 3) compare.push(Number(id));
    else return toast('Compare up to 3 products');
    localStorage.setItem('kgcompare', JSON.stringify(compare));
    toast(compare.length ? 'Compare list updated' : 'Compare list cleared');
  };

  function toast(message) {
    const node = document.createElement('div');
    node.className = 'toast';
    node.textContent = message;
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 1800);
  }

  async function loadSuggestions() {
    const value = els.q?.value.trim() || '';
    els.suggestions.innerHTML = '';
    if (value.length < 2) return;

    try {
      const data = await getJSON('/api/search-suggestions?q=' + encodeURIComponent(value));
      if (!data.length) {
        els.suggestions.innerHTML = '<div class="suggestEmpty">No matching products</div>';
        return;
      }
      els.suggestions.innerHTML = data.map((x) => `<a href="/product.html?id=${encodeURIComponent(x.id)}"><span>${esc(x.image || '🛍️')}</span><strong>${esc(x.name)}</strong><small>${esc(x.category)}</small></a>`).join('');
    } catch (error) {
      console.error('Suggestion error:', error);
    }
  }

  els.form?.addEventListener('submit', (event) => {
    event.preventDefault();
    els.suggestions.innerHTML = '';
    loadProducts();
  });

  els.q?.addEventListener('input', () => {
    clearTimeout(suggestionTimer);
    suggestionTimer = setTimeout(loadSuggestions, 180);
  });

  els.q?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      els.suggestions.innerHTML = '';
      loadProducts();
    }
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.searchWrap')) els.suggestions.innerHTML = '';
  });

  const categoryData = {
    All: [['🔥','All Products','Browse everything']],
    Mobiles: [['📱','Smartphones','Android & iPhone'],['📱','Mobile Accessories','Cases, chargers & more'],['⌚','Smart Watches','Wearable tech'],['🔋','Power Banks','Portable charging']],
    Electronics: [['🎧','Headphones & Earbuds','Audio & wireless'],['🔊','Speakers','Portable & home audio'],['📺','Televisions','Smart TVs'],['📷','Cameras','Photo & video'],['⌨️','Accessories','Gadgets & devices']],
    Computer: [['💻','Laptops','Work & gaming'],['🖥️','Monitors','Displays'],['⌨️','Keyboards','Mechanical & wireless'],['🖱️','Mice','Gaming & office'],['💾','Storage','SSD, HDD & USB']],
    Fashion: [['👕','Men’s Fashion','Clothing & accessories'],['👗','Women’s Fashion','Trending styles'],['👟','Shoes','Sneakers & footwear'],['👜','Bags','Everyday & travel'],['🧢','Accessories','Watches, caps & more']],
    Grocery: [['🍚','Rice & Grains','Daily staples'],['🥫','Packaged Food','Pantry essentials'],['🥦','Fresh Food','Fruits & vegetables'],['🧴','Household','Cleaning & essentials']],
    Beauty: [['💄','Makeup','Beauty essentials'],['🧴','Skin Care','Daily care'],['🧼','Hair Care','Shampoo & care'],['🌸','Fragrance','Perfume & body mist']],
    Home: [['🛋️','Furniture','Comfort for home'],['🍳','Kitchen','Cook & serve'],['💡','Home Decor','Make it beautiful'],['🛏️','Bedding','Sleep & comfort'],['🧹','Cleaning','Home care']],
    Sports: [['⚽','Football','Balls & accessories'],['🏏','Cricket','Gear & equipment'],['🏋️','Fitness','Workout essentials'],['🚴','Outdoor','Adventure & travel']],
    Toys: [['🧸','Toys','Fun & play'],['🎮','Gaming','Games & accessories'],['🧩','Puzzles','Learn & play'],['🎨','Arts & Crafts','Creative activities']],
    Automotive: [['🚗','Car Accessories','Interior & exterior'],['🏍️','Bike Accessories','Rider essentials'],['🔧','Tools','Repair & maintenance']],
    Books: [['📚','Books','Popular titles'],['📖','Academic','Study & learning'],['📝','Stationery','School & office']]
  };

  const subMenu = $('#categorySubmenu');
  const subList = $('#submenuList');
  const subName = $('#submenuName');
  const subIcon = $('#submenuIcon');
  const renderSubmenu = (value, button) => {
    const items = categoryData[value] || categoryData.All;
    subName.textContent = value === 'Home' ? 'Home & Living' : value === 'Computer' ? 'Computers' : value === 'All' ? 'All Categories' : value;
    subIcon.textContent = button?.querySelector('span')?.textContent || '✨';
    subList.innerHTML = items.map(([icon,name,desc]) => `<button class=\"submenuItem\" type=\"button\" data-subcategory=\"${esc(name)}\"><span>${icon}</span><div><b>${esc(name)}</b><small>${esc(desc)}</small></div></button>`).join('');
    subMenu.hidden = false;
    subList.querySelectorAll('[data-subcategory]').forEach(item => item.addEventListener('click', () => {
      const q = item.dataset.subcategory;
      if (value !== 'All') category = value;
      els.q.value = q;
      loadProducts();
      $('#products')?.scrollIntoView({behavior:'smooth',block:'start'});
    }));
  };

  $$('[data-c]').forEach((button) => {
    button.addEventListener('click', () => {
      category = button.dataset.c || 'All';
      $$('[data-c]').forEach((x) => x.classList.toggle('active', x === button));
      renderSubmenu(category, button);
      loadProducts();
    });
  });
  $('#closeCategoryMenu')?.addEventListener('click', () => { subMenu.hidden = true; });

  window.pickCategory = function (value) {
    const button = $$('[data-c]').find((x) => x.dataset.c === value);
    if (button) button.click();
    $('#products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  els.sort?.addEventListener('change', loadProducts);
  els.filterBtn?.addEventListener('click', () => {
    if (els.filters) els.filters.hidden = !els.filters.hidden;
  });
  els.apply?.addEventListener('click', loadProducts);

  async function init() {
    setCartCount();
    try {
      const products = await getJSON('/api/products');
      const brands = [...new Set(products.map((x) => x.brand).filter(Boolean))].sort();
      if (els.brand) els.brand.innerHTML = '<option value="All">All brands</option>' + brands.map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join('');
      renderProducts(products);
      loadRecent();
    } catch (error) {
      showMessage('Could not load products. Start the KenarGhor server with npm start, then refresh this page.');
      console.error(error);
    }

    try {
      const data = await getJSON('/api/me');
      if (data.user) {
        const link = data.user.role === 'admin' ? '/admin.html' : data.user.role === 'seller' ? '/seller.html' : '/account.html';
        const label = data.user.role === 'customer' ? 'My Account' : data.user.role;
        $('.headlinks')?.insertAdjacentHTML('afterbegin', `<a href="${link}">${esc(label)}</a>`);
      }
    } catch (_) {}
  }

  init();
})();
