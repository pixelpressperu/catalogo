let categories = [];

const selectEl = document.getElementById("categorySelect");
const categoryTitle = document.getElementById("categoryTitle");
const categoryDescription = document.getElementById("categoryDescription");
const productGrid = document.getElementById("productGrid");
const pageInfo = document.getElementById("pageInfo");
const prevBtn = document.getElementById("prevPageBtn");
const nextBtn = document.getElementById("nextPageBtn");
const productSearchInput = document.getElementById("productSearch");
const clearSearchBtn = document.getElementById("clearSearch");
let productSearchTerm = "";
let codeSearchMatch = null; // { categoryId, productId, subproductIndex (optional) }

const imageModal = document.getElementById("imageModal");
const modalImage = document.getElementById("modalImage");
const modalImageTitle = document.getElementById("modalImageCaption");
const modalImageDetail = document.getElementById("modalImageDetail");
const modalProductCode = document.getElementById("modalProductCode");
const modalStockStatus = document.getElementById("modalStockStatus");
const modalImageCounter = document.getElementById("modalImageCounter");
const modalPriceDetails = document.getElementById("modalPriceDetails");
const closeImageModal = document.getElementById("closeImageModal");
const prevImageBtn = document.getElementById("prevImageBtn");
const nextImageBtn = document.getElementById("nextImageBtn");

const PRODUCTS_PER_PAGE = 12;
const defaultImage = "https://via.placeholder.com/420x280.png?text=Producto";
let currentCategory = null;
let currentPage = 1;
let currentGalleryItems = [];
let currentGalleryIndex = 0;
let categoriesCache = null;
let catalogDataPromise = null;
let _searchDebounceTimer = null;

function setCategoryLoadingState(isLoading, message = "Cargando categorías...") {
  if (!selectEl) return;
  selectEl.disabled = isLoading;
  if (isLoading) {
    selectEl.innerHTML = `<option value="">${message}</option>`;
  }
}

function normalizeSearchText(value) {
  return String(value || '').trim().toLowerCase();
}

function matchesProductOrSubproductSearch(item, normalizedTerm) {
  if (!normalizedTerm) return true;
  const haystack = [
    item?.name,
    item?.detail,
    item?.product_code,
    item?.subproduct_code,
  ].filter(Boolean).join(' ').toLowerCase();
  return haystack.includes(normalizedTerm);
}

function getFilteredProducts() {
  if (!currentCategory) return [];
  const allProducts = currentCategory.products || [];

  if (codeSearchMatch && String(codeSearchMatch.categoryId) === String(currentCategory.id)) {
    if (typeof codeSearchMatch.subproductIndex === 'number' || codeSearchMatch.subproductCode) {
      const parent = allProducts.find((product) => String(product.id) === String(codeSearchMatch.productId));
      const subproduct = parent?.subproducts?.[codeSearchMatch.subproductIndex] ||
        (parent?.subproducts || []).find((item) => normalizeCode(item?.subproduct_code) === normalizeCode(codeSearchMatch.subproductCode));
      return subproduct ? [{ type: 'subproduct', product: parent, subproduct }] : [];
    }

    const matched = allProducts.find((product) => String(product.id) === String(codeSearchMatch.productId));
    return matched ? [{ type: 'product', product: matched }] : [];
  }

  if (!productSearchTerm) {
    return allProducts.map((product) => ({ type: 'product', product }));
  }

  const normalizedTerm = normalizeSearchText(productSearchTerm);
  const filteredItems = [];

  allProducts.forEach((product) => {
    if (matchesProductOrSubproductSearch(product, normalizedTerm)) {
      filteredItems.push({ type: 'product', product });
    }

    (product.subproducts || []).forEach((subproduct) => {
      if (matchesProductOrSubproductSearch(subproduct, normalizedTerm)) {
        filteredItems.push({ type: 'subproduct', product, subproduct });
      }
    });
  });

  return filteredItems;
}

async function loadCategoryOptionsFromSupabase() {
  const { data, error } = await supabaseClient
    .from("categories")
    .select("id, name")
    .order("name");

  if (error) {
    console.error("No se pudieron cargar las categorías:", error);
    categoryDescription.textContent = "No se pudieron cargar las categorías. Verifica la conexión.";
    return [];
  }

  return data || [];
}

async function loadCategoriesFromSupabase(forceRefresh = false) {
  if (!forceRefresh && categoriesCache) return categoriesCache;
  const { data, error } = await supabaseClient
    .from("categories")
    .select("id, name, description, products (id, name, detail, cost, quantity, total_quantity, image, product_code, oferta_producto, porcentaje_descuento, costo_descuento, costo_personalizado, porcentaje_descuento_personalizado, costo_descuento_personalizado, personalizado, subproducts (id, name, detail, cost, quantity, image, subproduct_code, oferta_subproducto, porcentaje_descuento, costo_descuento, costo_personalizado, porcentaje_descuento_personalizado, costo_descuento_personalizado, personalizado))")
    .order("name");

  if (error) {
    console.error("No se pudo cargar el catálogo:", error);
    categoryDescription.textContent = "No se pudo cargar el catálogo. Verifica la configuración de Supabase.";
    return [];
  }

  categoriesCache = data.map((category) => ({
    ...category,
    products: (category.products || []).map((product) => ({
      ...product,
      cost: Number(product.cost),
      costo_descuento: Number(product.costo_descuento || product.cost),
      costo_personalizado: Number(product.costo_personalizado || 0),
      totalQuantity: Number(product.total_quantity || 0),
      inStock: Number(product.total_quantity || 0) > 0,
      subproducts: (product.subproducts || []).map((subproduct) => ({
        ...subproduct,
        cost: Number(subproduct.cost),
        quantity: Number(subproduct.quantity),
        image: subproduct.image || "",
        code: subproduct.subproduct_code || "",
        detail: subproduct.detail || "",
        oferta_subproducto: Boolean(subproduct.oferta_subproducto),
        porcentaje_descuento: Number(subproduct.porcentaje_descuento || 0),
        costo_descuento: Number(subproduct.costo_descuento || subproduct.cost),
        costo_personalizado: Number(subproduct.costo_personalizado || 0),
        porcentaje_descuento_personalizado: Number(subproduct.porcentaje_descuento_personalizado || 0),
        costo_descuento_personalizado: Number(subproduct.costo_descuento_personalizado || 0),
        personalizado: Boolean(subproduct.personalizado),
      })),
      code: product.product_code || "",
      personalizado: Boolean(product.personalizado),
    })),
  }));
  return categoriesCache;
}

function populateCategories() {
  selectEl.innerHTML = "<option value=''>-- Categorías --</option>";
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    selectEl.appendChild(option);
  });
  selectEl.disabled = false;
}

function renderProducts() {
  productGrid.innerHTML = "";

  if (!currentCategory) {
    categoryTitle.textContent = "Categoría";
    categoryDescription.textContent = "Elige una categoría para descubrir sus productos.";
    pageInfo.textContent = "Página 1 de 1";
    prevBtn.disabled = true;
    nextBtn.disabled = true;
    return;
  }

  const filteredProducts = getFilteredProducts();
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE));
  currentPage = Math.min(currentPage, totalPages);

  categoryTitle.textContent = currentCategory.name;
  categoryDescription.textContent = currentCategory.description;

  const start = (currentPage - 1) * PRODUCTS_PER_PAGE;
  const end = start + PRODUCTS_PER_PAGE;
  const visibleProducts = filteredProducts.slice(start, end);
  updatePaginationControls(filteredProducts.length);

  if (filteredProducts.length === 0) {
    productGrid.innerHTML = "<p class='empty-message'>No se encontraron productos o subproductos para esa búsqueda.</p>";
    updatePaginationControls(0);
    return;
  }

  visibleProducts.forEach((item) => {
    if (item.type === 'subproduct') {
      const { product, subproduct } = item;
      const card = document.createElement("article");
      const isPersonalized = Boolean(subproduct.personalizado || product.personalizado);
      card.className = `product-card${isPersonalized ? ' product-personalized-card' : ''}`;
      card.dataset.productId = product.id;
      card.dataset.subproductId = subproduct.id || '';

      const produtoCost = Number(subproduct.costo_descuento || subproduct.cost || 0);
      const personalizedCost = Number(subproduct.costo_personalizado || subproduct.costo_descuento_personalizado || 0);

      let priceHtml = `<div class="product-price-block">`;
      priceHtml += `
        <div class="product-normal-price">
          <span class="price-label">Precio normal</span>
          <strong>S/ ${produtoCost.toFixed(2)}</strong>
        </div>`;
      if (isPersonalized && personalizedCost > 0) {
        priceHtml += `
        <div class="product-personalized-price">
          <span class="price-label">PERSONALIZADO</span>
          <strong>S/ ${personalizedCost.toFixed(2)}</strong>
        </div>`;
      }
      priceHtml += `</div>`;

      const badgeHtml = isPersonalized ? `<span class="product-badge">Personalizado</span>` : "";

      card.innerHTML = `
        <div class="product-image-wrapper" title="Abrir galería">
          ${badgeHtml}
          <img src="${subproduct.image || product.image || defaultImage}" alt="${subproduct.name || product.name || ''}" />
        </div>
        <div class="product-info-block">
          <h3 class="product-title">${subproduct.name || product.name || ''}</h3>
          <p class="product-description">${subproduct.detail || product.detail || ''}</p>
          ${priceHtml}
        </div>
      `;

      const imageWrapper = card.querySelector('.product-image-wrapper');
      if (imageWrapper) {
        imageWrapper.addEventListener('click', () => {
          const galleryItems = buildGalleryItems(product);
          const selectedIndex = galleryItems.findIndex((item) => item.code && normalizeCode(item.code) === normalizeCode(subproduct.subproduct_code || subproduct.code || ''));
          openGalleryModal(galleryItems, selectedIndex >= 0 ? selectedIndex : 0);
        });
      }

      productGrid.appendChild(card);
      return;
    }

    const product = item.product;
    const card = document.createElement("article");
    card.className = `product-card${product.personalizado ? ' product-personalized-card' : ''}`;
    card.dataset.productId = product.id;

    const produtoCost = Number(product.costo_descuento || product.cost || 0);
    const personalizedCost = Number(product.costo_descuento_personalizado || product.costo_personalizado || 0);

    let priceHtml = `<div class="product-price-block">`;
    priceHtml += `
      <div class="product-normal-price">
        <span class="price-label">Precio normal</span>
        <strong>S/ ${produtoCost.toFixed(2)}</strong>
      </div>`;
    if (product.personalizado && personalizedCost > 0) {
      priceHtml += `
      <div class="product-personalized-price">
        <span class="price-label">PERSONALIZADO</span>
        <strong>S/ ${personalizedCost.toFixed(2)}</strong>
      </div>`;
    }
    priceHtml += `</div>`;

    const badgeHtml = product.personalizado ? `<span class="product-badge">Personalizado</span>` : "";

    card.innerHTML = `
      <div class="product-image-wrapper" title="Abrir galería">
        ${badgeHtml}
        <img src="${product.image || defaultImage}" alt="${product.name}" />
      </div>
      <div class="product-info-block">
        <h3 class="product-title">${product.name}</h3>
        <p class="product-description">${product.detail}</p>
        ${priceHtml}
      </div>
    `;

    const imageWrapper = card.querySelector('.product-image-wrapper');
    if (imageWrapper) {
      imageWrapper.addEventListener('click', () => {
        openGalleryModal(buildGalleryItems(product));
      });
    }

    productGrid.appendChild(card);
  });
}

function buildGalleryItems(product) {
  const items = [];
  const basePrice = Number(product.cost || 0);
  const discountPercent = Number(product.porcentaje_descuento || 0);
  const discountedPrice = Number(product.costo_descuento || basePrice);
  const personalizationBase = Number(product.costo_descuento_personalizado || 0);
  const personalizationDiscountPercent = Number(product.porcentaje_descuento_personalizado || 0);
  const personalizationDiscounted = personalizationBase;

  const productPersonalizationCost = Number(product.costo_personalizado || product.costo_descuento_personalizado || 0);
  const productPersonalizationDiscounted = Number(product.costo_descuento_personalizado || productPersonalizationCost);

  items.push({
    title: product.name,
    description: product.detail || 'Descripción completa del producto.',
    imageUrl: product.image || defaultImage,
    code: product.code || product.product_code || '',
    codeLabel: 'CODIGO PRODUCTO',
    stockQuantity: Number(product.totalQuantity ?? product.total_quantity ?? product.quantity ?? 0),
    priceNormal: basePrice,
    normalDiscountPercent: discountPercent,
    priceNormalDiscounted: discountedPrice,
    pricePersonalized: productPersonalizationCost,
    personalizationDiscountPercent: personalizationDiscountPercent,
    pricePersonalizedDiscounted: productPersonalizationDiscounted,
    hasDiscount: discountPercent > 0,
    hasPersonalization: productPersonalizationCost > 0 || personalizationDiscountPercent > 0,
    hasPersonalizationDiscount: personalizationDiscountPercent > 0,
  });

  if (Array.isArray(product.subproducts) && product.subproducts.length > 0) {
    const orderedSubproducts = [...product.subproducts].sort((a, b) => {
      const codeA = String(a.code || a.subproduct_code || '').trim();
      const codeB = String(b.code || b.subproduct_code || '').trim();
      return codeA.localeCompare(codeB, undefined, { numeric: true, sensitivity: 'base' });
    });

    orderedSubproducts.forEach((subproduct) => {
      const subBasePrice = Number(subproduct.cost || 0);
      const subDiscountPercent = Number(subproduct.porcentaje_descuento || 0);
      const subDiscountedPrice = Number(subproduct.costo_descuento || subBasePrice);
      const subPersonalBase = Number(subproduct.costo_personalizado || subproduct.costo_descuento_personalizado || 0);
      const subPersonalDiscountPercent = Number(subproduct.porcentaje_descuento_personalizado || 0);
      const subPersonalDiscounted = Number(subproduct.costo_descuento_personalizado || subPersonalBase);

      items.push({
        title: subproduct.name || product.name,
        description: subproduct.detail || product.detail || 'Descripción del subproducto.',
        imageUrl: subproduct.image || product.image || defaultImage,
        code: subproduct.code || subproduct.subproduct_code || '',
        codeLabel: 'CODIGO PRODUCTO',
        stockQuantity: Number(subproduct.quantity || 0),
        priceNormal: subBasePrice,
        normalDiscountPercent: subDiscountPercent,
        priceNormalDiscounted: subDiscountedPrice,
        pricePersonalized: subPersonalBase,
        personalizationDiscountPercent: subPersonalDiscountPercent,
        pricePersonalizedDiscounted: subPersonalDiscounted,
        hasDiscount: subDiscountPercent > 0,
        hasPersonalization: subPersonalBase > 0 || subPersonalDiscountPercent > 0,
        hasPersonalizationDiscount: subPersonalDiscountPercent > 0,
      });
    });
  }

  return items;
}

function openGalleryModal(items, startIndex = 0) {
  if (!items || items.length === 0) return;
  currentGalleryItems = items;
  currentGalleryIndex = Math.min(Math.max(startIndex, 0), items.length - 1);
  updateGalleryModal();
  imageModal.classList.add('show');
  imageModal.setAttribute('aria-hidden', 'false');
}

function closeGalleryModal() {
  if (imageModal.contains(document.activeElement)) {
    document.activeElement.blur();
  }
  imageModal.classList.remove('show');
  imageModal.setAttribute('aria-hidden', 'true');
}

function updateGalleryModal() {
  const item = currentGalleryItems[currentGalleryIndex];
  if (!item) return;

  modalImage.src = item.imageUrl;
  modalImage.alt = item.title;
  modalImageTitle.textContent = item.title;
  modalImageDetail.textContent = item.description;
  modalProductCode.className = `modal-product-code${item.code ? '' : ' is-empty'}`;
  modalProductCode.innerHTML = item.code
    ? `<span>${item.codeLabel}</span><strong>${item.code}</strong>`
    : '';
  const stockQuantity = Math.max(0, Number(item.stockQuantity) || 0);
  const hasStock = stockQuantity > 0;
  modalStockStatus.className = `modal-stock-status ${hasStock ? 'in-stock' : 'out-of-stock'}`;
  modalStockStatus.innerHTML = hasStock
    ? `<span class="stock-dot" aria-hidden="true"></span><span>En stock</span><strong>${stockQuantity} ${stockQuantity === 1 ? 'unidad disponible' : 'unidades disponibles'}</strong>`
    : '<span class="stock-dot" aria-hidden="true"></span><span>Sin stock</span>';
  modalImageCounter.textContent = `${currentGalleryIndex + 1} / ${currentGalleryItems.length}`;
  prevImageBtn.disabled = currentGalleryIndex === 0;
  nextImageBtn.disabled = currentGalleryIndex === currentGalleryItems.length - 1;
  modalPriceDetails.innerHTML = buildPriceDetailsHTML(item);
}

function buildPriceDetailsHTML(item) {
  const formattedNormal = `S/ ${Number(item.priceNormal || 0).toFixed(2)}`;
  const formattedDiscounted = `S/ ${Number(item.priceNormalDiscounted || item.priceNormal || 0).toFixed(2)}`;
  const formattedPersonal = `S/ ${Number(item.pricePersonalized || 0).toFixed(2)}`;
  const formattedPersonalDiscounted = `S/ ${Number(item.pricePersonalizedDiscounted || item.pricePersonalized || 0).toFixed(2)}`;

  const normalDiscountSection = item.hasDiscount
    ? `<div class="modal-price-row">
         <div class="price-key">Precio normal con descuento</div>
         <strong>${formattedDiscounted}</strong>
         <div class="price-secondary">
           <span class="price-tag">Antes ${formattedNormal}</span>
           <span class="price-badge">-${item.normalDiscountPercent}%</span>
         </div>
       </div>`
    : '';

  const personalizationDiscountSection = item.hasPersonalizationDiscount
    ? `<div class="modal-price-row">
         <div class="price-key">CON PERSONALIZACIÓN CON DESCUENTO</div>
         <strong>${formattedPersonalDiscounted}</strong>
         <div class="price-secondary">
           <span class="price-tag">Antes ${formattedPersonal}</span>
           <span class="price-badge">-${item.personalizationDiscountPercent}%</span>
         </div>
       </div>`
    : '';

  const personalizedSection = item.hasPersonalization
    ? (item.hasPersonalizationDiscount
      ? personalizationDiscountSection
      : `<div class="modal-price-row">
           <div class="price-key">CON PERSONALIZACIÓN</div>
           <strong>${formattedPersonal}</strong>
           <span class="modal-note">Personaliza a tu gusto</span>
         </div>`)
    : '';

  const normalPriceSection = item.hasDiscount
    ? normalDiscountSection
    : `<div class="modal-price-row">
         <div class="price-key">Precio normal</div>
         <strong>${formattedNormal}</strong>
         <span class="modal-note">Precio base transparente</span>
       </div>`;

  return `${normalPriceSection}${personalizedSection}`;
}

prevImageBtn.addEventListener('click', () => {
  if (currentGalleryIndex > 0) {
    currentGalleryIndex -= 1;
    updateGalleryModal();
  }
});

nextImageBtn.addEventListener('click', () => {
  if (currentGalleryIndex < currentGalleryItems.length - 1) {
    currentGalleryIndex += 1;
    updateGalleryModal();
  }
});

closeImageModal.addEventListener('click', closeGalleryModal);
imageModal.addEventListener('click', (event) => {
  if (event.target.dataset.close === 'true') {
    closeGalleryModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (!imageModal.classList.contains('show')) return;
  if (event.key === 'Escape') {
    closeGalleryModal();
  } else if (event.key === 'ArrowLeft') {
    prevImageBtn.click();
  } else if (event.key === 'ArrowRight') {
    nextImageBtn.click();
  }
});

async function loadSelectedCategory() {
  if (catalogDataPromise) {
    await catalogDataPromise;
  }
  const selectedId = selectEl.value;
  currentCategory = categories.find((category) => category.id === selectedId) || null;
  currentPage = 1;
  renderProducts();
}

selectEl.addEventListener("change", loadSelectedCategory);
// Heuristic: determine whether the entered term looks like a complete product/subproduct code.
function isLikelyCompleteCode(str) {
  if (!str) return false;
  const s = String(str).trim();
  // If it contains a dash (common for subproduct codes) and has digits, treat as complete.
  if (s.includes("-") && /\d/.test(s)) return true;
  // If it's alphanumeric and fairly long (e.g. >=8), treat as complete code.
  if (/^[A-Za-z0-9]+$/.test(s) && s.length >= 8) return true;
  return false;
}

productSearchInput?.addEventListener("input", async (event) => {
  productSearchTerm = event.target.value;
  const tryTerm = (productSearchTerm || '').trim();

  // quick clear when empty
  if (!tryTerm) {
    codeSearchMatch = null;
    currentPage = 1;
    renderProducts();
    return;
  }

  // First try local detection immediately (collect all matches)
  const localMatches = findAllByCodeAcrossCatalog(tryTerm);
  if (localMatches && localMatches.length > 0) {
    if (localMatches.length === 1) {
      const match = localMatches[0];
      // normalize to previous single-match shape
      if (match.type === 'product') {
        const m = { categoryId: match.categoryId, productId: match.productId, productCode: normalizeCode(match.product.product_code) };
        codeSearchMatch = m;
        try { selectEl.value = m.categoryId; } catch (e) {}
        currentCategory = categories.find(c => String(c.id) === String(m.categoryId)) || null;
        currentPage = 1;
        renderProducts();
        return;
      } else if (match.type === 'subproduct') {
        const m = { categoryId: match.categoryId, productId: match.productId, subproductIndex: match.subproductIndex, subproductCode: normalizeCode(match.subproduct.subproduct_code) };
        codeSearchMatch = m;
        try { selectEl.value = m.categoryId; } catch (e) {}
        currentCategory = categories.find(c => String(c.id) === String(m.categoryId)) || null;
        currentPage = 1;
        renderProducts();
        return;
      }
    }

    // multiple local matches -> render all matching cards
    if (productGrid) productGrid.innerHTML = '';
    for (const match of localMatches) {
      const cat = categories.find(c => String(c.id) === String(match.categoryId)) || { id: match.categoryId, name: '' };
      if (match.type === 'product') {
        appendProductCard(match.product, cat);
      } else if (match.type === 'subproduct') {
        appendSubproductCard(cat, match.product, match.subproduct);
      }
    }
    codeSearchMatch = null;
    currentPage = 1;
    return;
  }
  // No local match: perform remote lookup (prefix match) so each typed character triggers search
  try {
    const remote = await remoteFindAndApply(tryTerm);
    // Only apply remote results if the input hasn't changed while we waited
    if ((productSearchInput.value || '').trim() === tryTerm) {
      if (!remote) codeSearchMatch = null;
      currentPage = 1;
      renderProducts();
    }
  } catch (e) {
    console.error('auto remote lookup error', e);
    if ((productSearchInput.value || '').trim() === tryTerm) {
      codeSearchMatch = null;
      currentPage = 1;
      renderProducts();
    }
  }
});
clearSearchBtn?.addEventListener("click", () => {
  productSearchTerm = "";
  if (productSearchInput) {
    productSearchInput.value = "";
    productSearchInput.focus();
  }
  codeSearchMatch = null;
  currentPage = 1;
  renderProducts();
});

// Helper: normalize codes for comparison
function normalizeCode(str) {
  return (str || '').toString().trim().toUpperCase();
}

function findByCodeAcrossCatalog(code) {
  const normalized = normalizeCode(code);
  if (!normalized) return null;
  for (const category of (categories || [])) {
    for (const product of (category.products || [])) {
      // match product codes by prefix so search updates per character typed
      if (product.product_code && normalizeCode(product.product_code).startsWith(normalized)) {
        return { categoryId: category.id, productId: product.id, productCode: normalizeCode(product.product_code) };
      }
      // search subproducts (prefix match)
      if (Array.isArray(product.subproducts)) {
        const idx = product.subproducts.findIndex(sp => sp.subproduct_code && normalizeCode(sp.subproduct_code).startsWith(normalized));
        if (idx >= 0) {
          return { categoryId: category.id, productId: product.id, subproductIndex: idx, subproductCode: normalizeCode(product.subproducts[idx].subproduct_code) };
        }
      }
    }
  }
  return null;
}

// Return all matching products/subproducts for a code (prefix match)
function findAllByCodeAcrossCatalog(code) {
  const normalized = normalizeCode(code);
  if (!normalized) return [];
  const matches = [];
  for (const category of (categories || [])) {
    for (const product of (category.products || [])) {
      if (product.product_code && normalizeCode(product.product_code).startsWith(normalized)) {
        matches.push({ type: 'product', categoryId: category.id, productId: product.id, product });
      }
      if (Array.isArray(product.subproducts)) {
        product.subproducts.forEach((sp, idx) => {
          if (sp.subproduct_code && normalizeCode(sp.subproduct_code).startsWith(normalized)) {
            matches.push({ type: 'subproduct', categoryId: category.id, productId: product.id, subproductIndex: idx, product, subproduct: sp });
          }
        });
      }
    }
  }
  return matches;
}

// Remote lookup: if local catalog doesn't contain the code, query Supabase
async function remoteFindAndApply(code) {
  const normalized = normalizeCode(code);
  if (!normalized) return null;
  try {
    // Try subproducts first (search remotely)
    // Use prefix matching remotely so typing each character returns partial results
    let resp = await supabaseClient
      .from('subproducts')
      .select('*')
      .ilike('subproduct_code', `${normalized}%`);
    if (resp && resp.data && Array.isArray(resp.data) && resp.data.length > 0) {
      const subs = resp.data;
      // fetch parent products for all found subproducts
      const productIds = Array.from(new Set(subs.map(s => s.product_id).filter(Boolean)));
      const productsMap = {};
      if (productIds.length > 0) {
        const prodsResp = await supabaseClient.from('products').select('*').in('id', productIds);
        if (prodsResp && prodsResp.data) {
          (prodsResp.data || []).forEach(p => { productsMap[p.id] = p; });
        }
      }
      // fetch categories for involved products
      const categoryIds = Array.from(new Set(Object.values(productsMap).map(p => p.category_id).filter(Boolean)));
      const categoriesMap = {};
      if (categoryIds.length > 0) {
        const catsResp = await supabaseClient.from('categories').select('*').in('id', categoryIds);
        if (catsResp && catsResp.data) {
          (catsResp.data || []).forEach(c => { categoriesMap[c.id] = c; });
        }
      }
      // Render all found subproduct cards
      if (productGrid) productGrid.innerHTML = '';
      const matches = [];
      for (const sub of subs) {
        const prod = productsMap[sub.product_id] || {};
        const cat = categoriesMap[prod.category_id] || { id: prod?.category_id || 'remote', name: prod?.category_name || '' };
        appendSubproductCard(cat, prod, sub);
        matches.push({ type: 'subproduct', categoryId: String(cat.id || prod?.category_id || ''), productId: String(prod.id || ''), subproductCode: normalizeCode(sub.subproduct_code) });
      }
      codeSearchMatch = null;
      try { selectEl.value = matches[0]?.categoryId || ''; } catch (e) {}
      currentCategory = categories.find(c => String(c.id) === String(matches[0]?.categoryId)) || currentCategory;
      currentPage = 1;
      return matches;
    }

    // Try products
    resp = await supabaseClient
      .from('products')
      .select('*')
      .ilike('product_code', `${normalized}%`);
    if (resp && resp.data && Array.isArray(resp.data) && resp.data.length > 0) {
      const prods = resp.data;
      // fetch categories for products
      const categoryIds = Array.from(new Set(prods.map(p => p.category_id).filter(Boolean)));
      const categoriesMap = {};
      if (categoryIds.length > 0) {
        const catsResp = await supabaseClient.from('categories').select('*').in('id', categoryIds);
        if (catsResp && catsResp.data) {
          (catsResp.data || []).forEach(c => { categoriesMap[c.id] = c; });
        }
      }
      if (productGrid) productGrid.innerHTML = '';
      const matches = [];
      for (const prod of prods) {
        const cat = categoriesMap[prod.category_id] || { id: prod?.category_id || 'remote', name: prod?.category_name || '' };
        appendProductCard(prod, cat);
        matches.push({ type: 'product', categoryId: String(cat.id || prod?.category_id || ''), productId: String(prod.id || ''), productCode: normalizeCode(prod.product_code) });
      }
      codeSearchMatch = null;
      try { selectEl.value = matches[0]?.categoryId || ''; } catch (e) {}
      currentCategory = categories.find(c => String(c.id) === String(matches[0]?.categoryId)) || currentCategory;
      currentPage = 1;
      return matches;
    }
  } catch (err) {
    console.error('remoteFindAndApply error', err);
  }
  return null;
}

function renderImmediateProductCard(product, category) {
  if (!productGrid) return;
  productGrid.innerHTML = '';
  const card = document.createElement('article');
  card.className = `product-card${product.personalizado ? ' product-personalized-card' : ''}`;
  const produtoCost = Number(product.costo_descuento || product.cost || 0);
  const personalizedCost = Number(product.costo_descuento_personalizado || product.costo_personalizado || 0);
  let priceHtml = `<div class="product-price-block">`;
  priceHtml += `<div class="product-normal-price"><span class="price-label">Precio normal</span><strong>S/ ${produtoCost.toFixed(2)}</strong></div>`;
  if (product.personalizado && personalizedCost > 0) {
    priceHtml += `<div class="product-personalized-price"><span class="price-label">PERSONALIZADO</span><strong>S/ ${personalizedCost.toFixed(2)}</strong></div>`;
  }
  priceHtml += `</div>`;
  const badgeHtml = product.personalizado ? `<span class="product-badge">Personalizado</span>` : '';
  card.innerHTML = `
    <div class="product-image-wrapper" title="Abrir galería">
      ${badgeHtml}
      <img src="${product.image || defaultImage}" alt="${product.name || ''}" />
    </div>
    <div class="product-info-block">
      <h3 class="product-title">${product.name || ''}</h3>
      <p class="product-description">${product.detail || ''}</p>
      ${priceHtml}
    </div>
  `;
  const imageWrapper = card.querySelector('.product-image-wrapper');
  if (imageWrapper) {
    imageWrapper.addEventListener('click', () => {
      openGalleryModal(buildGalleryItems(product));
    });
  }
  productGrid.appendChild(card);
  try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { card.scrollIntoView(); }
}

function appendProductCard(product, category) {
  if (!productGrid) return;
  const card = document.createElement('article');
  card.className = `product-card${product.personalizado ? ' product-personalized-card' : ''}`;
  const produtoCost = Number(product.costo_descuento || product.cost || 0);
  const personalizedCost = Number(product.costo_descuento_personalizado || product.costo_personalizado || 0);
  let priceHtml = `<div class="product-price-block">`;
  priceHtml += `<div class="product-normal-price"><span class="price-label">Precio normal</span><strong>S/ ${produtoCost.toFixed(2)}</strong></div>`;
  if (product.personalizado && personalizedCost > 0) {
    priceHtml += `<div class="product-personalized-price"><span class="price-label">PERSONALIZADO</span><strong>S/ ${personalizedCost.toFixed(2)}</strong></div>`;
  }
  priceHtml += `</div>`;
  const badgeHtml = product.personalizado ? `<span class="product-badge">Personalizado</span>` : '';
  card.innerHTML = `
    <div class="product-image-wrapper" title="Abrir galería">
      ${badgeHtml}
      <img src="${product.image || defaultImage}" alt="${product.name || ''}" />
    </div>
    <div class="product-info-block">
      <h3 class="product-title">${product.name || ''}</h3>
      <p class="product-description">${product.detail || ''}</p>
      ${priceHtml}
    </div>
  `;
  const imageWrapper = card.querySelector('.product-image-wrapper');
  if (imageWrapper) {
    imageWrapper.addEventListener('click', () => {
      openGalleryModal(buildGalleryItems(product));
    });
  }
  productGrid.appendChild(card);
}

function appendSubproductCard(category, product, sub) {
  if (!productGrid) return;
  const card = document.createElement('article');
  card.className = `product-card${product.personalizado ? ' product-personalized-card' : ''}`;
  const produtoCost = Number(sub.costo_descuento || sub.cost || 0);
  const personalizedCost = Number(sub.costo_descuento_personalizado || sub.costo_personalizado || 0);
  let priceHtml = `<div class="product-price-block">`;
  priceHtml += `<div class="product-normal-price"><span class="price-label">Precio normal</span><strong>S/ ${produtoCost.toFixed(2)}</strong></div>`;
  if (product.personalizado && personalizedCost > 0) {
    priceHtml += `<div class="product-personalized-price"><span class="price-label">PERSONALIZADO</span><strong>S/ ${personalizedCost.toFixed(2)}</strong></div>`;
  }
  priceHtml += `</div>`;
  const badgeHtml = product.personalizado ? `<span class="product-badge">Personalizado</span>` : '';
  card.innerHTML = `
    <div class="product-image-wrapper" title="Abrir galería">
      ${badgeHtml}
      <img src="${sub.image || product.image || defaultImage}" alt="${sub.name || product.name || ''}" />
    </div>
    <div class="product-info-block">
      <h3 class="product-title">${sub.name || product.name || ''}</h3>
      <p class="product-description">${sub.detail || product.detail || ''}</p>
      ${priceHtml}
    </div>
  `;

  const imageWrapper = card.querySelector('.product-image-wrapper');
  if (imageWrapper) {
    imageWrapper.addEventListener('click', () => {
      const galleryItems = buildGalleryItems(product);
      const selectedIndex = galleryItems.findIndex((item) => item.code && normalizeCode(item.code) === normalizeCode(sub.subproduct_code || sub.code || ''));
      openGalleryModal(galleryItems, selectedIndex >= 0 ? selectedIndex : 0);
    });
  }

  productGrid.appendChild(card);
}

function renderImmediateSubproductCard(category, product, sub) {
  if (!productGrid) return;
  productGrid.innerHTML = '';
  const spCard = document.createElement('article');
  const isPersonalized = Boolean(sub.personalizado || product.personalizado);
  spCard.className = `product-card${isPersonalized ? ' product-personalized-card' : ''}`;
  const produtoCost = Number(sub.costo_descuento || sub.cost || 0);
  const personalizedCost = Number(sub.costo_personalizado || sub.costo_descuento_personalizado || 0);
  let priceHtml = `<div class="product-price-block">`;
  priceHtml += `<div class="product-normal-price"><span class="price-label">Precio normal</span><strong>S/ ${produtoCost.toFixed(2)}</strong></div>`;
  if (isPersonalized && personalizedCost > 0) {
    priceHtml += `<div class="product-personalized-price"><span class="price-label">PERSONALIZADO</span><strong>S/ ${personalizedCost.toFixed(2)}</strong></div>`;
  }
  priceHtml += `</div>`;
  const badgeHtml = isPersonalized ? `<span class="product-badge">Personalizado</span>` : '';
  spCard.innerHTML = `
    <div class="product-image-wrapper" title="Abrir galería">
      ${badgeHtml}
      <img src="${sub.image || product.image || defaultImage}" alt="${sub.name || product.name || ''}" />
    </div>
    <div class="product-info-block">
      <h3 class="product-title">${sub.name || product.name || ''}</h3>
      <p class="product-description">${sub.detail || product.detail || ''}</p>
      ${priceHtml}
    </div>
  `;

  const imageWrapper = spCard.querySelector('.product-image-wrapper');
  if (imageWrapper) {
    imageWrapper.addEventListener('click', () => {
      const galleryItems = buildGalleryItems(product);
      const selectedIndex = galleryItems.findIndex((item) => item.code && normalizeCode(item.code) === normalizeCode(sub.subproduct_code || sub.code || ''));
      openGalleryModal(galleryItems, selectedIndex >= 0 ? selectedIndex : 0);
    });
  }

  productGrid.appendChild(spCard);
  try { spCard.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { spCard.scrollIntoView(); }
}

// When user presses Enter in the search input, try code lookup first
productSearchInput?.addEventListener('keydown', async (event) => {
  if (event.key !== 'Enter') return;
  const term = (productSearchInput.value || '').trim();
  if (!term) return;
  console.log('search Enter pressed, term=', term);
  const localMatches = findAllByCodeAcrossCatalog(term);
  console.log('local findAllByCodeAcrossCatalog ->', localMatches);
  if (localMatches && localMatches.length > 0) {
    // Ensure full catalog data is loaded for accurate rendering when using local matches
    try {
      if (localMatches.length === 1) {
        const match = localMatches[0];
        try { selectEl.value = match.categoryId; } catch(e) {}
        currentCategory = categories.find(c => String(c.id) === String(match.categoryId)) || null;
        if (!currentCategory || !Array.isArray(currentCategory.products) || currentCategory.products.length === 0) {
          await refreshCatalogFromSupabase();
          currentCategory = categories.find(c => String(c.id) === String(match.categoryId)) || null;
        }
        // normalize to previous single-match shape
        if (match.type === 'product') {
          codeSearchMatch = { categoryId: match.categoryId, productId: match.productId, productCode: normalizeCode(match.product.product_code) };
        } else {
          codeSearchMatch = { categoryId: match.categoryId, productId: match.productId, subproductIndex: match.subproductIndex, subproductCode: normalizeCode(match.subproduct.subproduct_code) };
        }
        currentPage = 1;
        renderProducts();
        event.preventDefault();
        return;
      }

      // multiple local matches: render all
      if (productGrid) productGrid.innerHTML = '';
      for (const match of localMatches) {
        const cat = categories.find(c => String(c.id) === String(match.categoryId)) || { id: match.categoryId, name: '' };
        if (match.type === 'product') appendProductCard(match.product, cat);
        else appendSubproductCard(cat, match.product, match.subproduct);
      }
      codeSearchMatch = null;
      currentPage = 1;
      event.preventDefault();
      return;
    } catch (e) {
      console.error('error handling local matches', e);
    }
  }

  // no local match -> try remote lookup and render immediate card if found
  try {
    const remote = await remoteFindAndApply(term);
    console.log('remoteFindAndApply returned', remote);
    if (remote) {
      event.preventDefault();
      return;
    }
  } catch (e) {
    console.error('remote lookup error', e);
  }
  // as a final fallback, refresh full catalog and try local find again
  try {
    console.log('No remote match — refreshing full catalog as fallback');
    await refreshCatalogFromSupabase();
    const match2 = findByCodeAcrossCatalog(term);
    console.log('post-refresh local match ->', match2);
    if (match2) {
      try { selectEl.value = match2.categoryId; } catch (e) {}
      currentCategory = categories.find(c => String(c.id) === String(match2.categoryId)) || null;
      codeSearchMatch = match2;
      currentPage = 1;
      renderProducts();
      event.preventDefault();
      return;
    }
  } catch (e) {
    console.error('fallback refresh error', e);
  }
});
prevBtn.addEventListener("click", () => {
  currentPage = Math.max(1, currentPage - 1);
  renderProducts();
});
nextBtn.addEventListener("click", () => {
  if (!currentCategory) return;
  const totalPages = Math.max(1, Math.ceil(getFilteredProducts().length / PRODUCTS_PER_PAGE));
  currentPage = Math.min(totalPages, currentPage + 1);
  renderProducts();
});

async function refreshCatalogFromSupabase() {
  setCategoryLoadingState(true, "Actualizando categorías...");
  catalogDataPromise = loadCategoriesFromSupabase(true);
  categories = await catalogDataPromise;
  catalogDataPromise = null;
  populateCategories();
  if (currentCategory) {
    currentCategory = categories.find((category) => category.id === currentCategory.id) || null;
  }
  renderProducts();
}

async function initializeCatalog() {
  setCategoryLoadingState(true);
  const categoryOptions = await loadCategoryOptionsFromSupabase();
  categories = categoryOptions;
  populateCategories();
  renderProducts();
  catalogDataPromise = loadCategoriesFromSupabase();
  catalogDataPromise.then((loadedCategories) => {
    categories = loadedCategories;
    catalogDataPromise = null;
    if (selectEl.value) {
      currentCategory = categories.find((category) => category.id === selectEl.value) || null;
    }
    renderProducts();
  }).catch((error) => {
    catalogDataPromise = null;
    console.error("No se pudo completar la carga del catálogo:", error);
  });
}

function updatePaginationControls(totalItems) {
  const totalPages = Math.max(1, Math.ceil(totalItems / PRODUCTS_PER_PAGE));
  pageInfo.textContent = `Página ${currentPage} de ${totalPages}`;
  prevBtn.disabled = currentPage <= 1;
  nextBtn.disabled = currentPage >= totalPages;
}

initializeCatalog();

// Listen to catalog updates from other tabs/pages (admin)
window.addEventListener("storage", (event) => {
  if (event.key === "catalogUpdated") {
    // Reload categories and update view while preserving selected category
    refreshCatalogFromSupabase();
  }
});

