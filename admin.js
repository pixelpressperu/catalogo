const adminPanel = document.getElementById("adminPanel");
const adminMessage = document.getElementById("adminMessage");
const categoryMessage = document.getElementById("categoryMessage");
const subproductMessage = document.getElementById("subproductMessage");
const adminCategorySelect = document.getElementById("adminCategorySelect");
const adminProductSelect = document.getElementById("adminProductSelect");
const productNameInput = document.getElementById("productNameInput");
const productDetailInput = document.getElementById("productDetailInput");
const productCostInput = document.getElementById("productCostInput");
const productQuantityInput = document.getElementById("productQuantityInput");
const productImageInput = document.getElementById("productImageInput");
const productImageFileInput = document.getElementById("productImageFileInput");
const importImageBtn = document.getElementById("importImageBtn");
const productOfertaCheckbox = document.getElementById("productOfertaCheckbox");
const productPorcentajeDescuentoInput = document.getElementById("productPorcentajeDescuentoInput");
const productOfferHint = document.getElementById("productOfferHint");
const productOfferInfo = document.getElementById("productOfferInfo");
const newCategoryNameInput = document.getElementById("newCategoryNameInput") || { disabled: true, value: "", focus: () => {}, addEventListener: () => {}, };
const newCategoryDescriptionInput = document.getElementById("newCategoryDescriptionInput") || { disabled: true, value: "", focus: () => {}, addEventListener: () => {}, };
const createCategoryBtn = document.getElementById("createCategoryBtn");
const newCategoryBtn = document.getElementById("newCategoryBtn");
const modifyCategoryBtn = document.getElementById("modifyCategoryBtn");
const resetCategoryBtn = document.getElementById("resetCategoryBtn");
const cancelCategoryBtn = document.getElementById("cancelCategoryBtn");
const saveProductBtn = document.getElementById("saveProductBtn");
const modifyProductBtn = document.getElementById("modifyProductBtn");
const newProductBtn = document.getElementById("newProductBtn");
const deleteProductBtn = document.getElementById("deleteProductBtn");
const cancelProductBtn = document.getElementById("cancelProductBtn");
const deleteCategoryBtn = document.getElementById("deleteCategoryBtn");
const resetProductBtn = document.getElementById("resetProductBtn");
const confirmationModal = document.getElementById("adminConfirmationModal");
const confirmationModalMessage = document.getElementById("confirmationModalMessage");
const confirmationModalConfirm = document.getElementById("confirmationModalConfirm");
const confirmationModalCancel = document.getElementById("confirmationModalCancel");
const confirmationModalBackdrop = document.querySelector(".confirmation-modal-backdrop");
 
const adminSubproductSelect = document.getElementById("adminSubproductSelect");
const subproductNameInput = document.getElementById("subproductNameInput");
const subproductDetailInput = document.getElementById("subproductDetailInput");
const subproductCostInput = document.getElementById("subproductCostInput");
const subproductQuantityInput = document.getElementById("subproductQuantityInput");
const saveSubproductBtn = document.getElementById("saveSubproductBtn");
const modifySubproductBtn = document.getElementById("modifySubproductBtn");
const newSubproductBtn = document.getElementById("newSubproductBtn");
const deleteSubproductBtn = document.getElementById("deleteSubproductBtn");
const cancelSubproductBtn = document.getElementById("cancelSubproductBtn");
const resetSubproductBtn = document.getElementById("resetSubproductBtn");
const subproductImageInput = document.getElementById("subproductImageInput");
const importSubImageBtn = document.getElementById("importSubImageBtn");
const subproductImageFileInput = document.getElementById("subproductImageFileInput");
const subproductOfertaCheckbox = document.getElementById("subproductOfertaCheckbox");
const subproductPorcentajeDescuentoInput = document.getElementById("subproductPorcentajeDescuentoInput");
const productPorcentajeDescuentoPersonalizadoInput = document.getElementById("productPorcentajeDescuentoPersonalizadoInput");
const productPersonalizadoCheckbox = document.getElementById("productPersonalizadoCheckbox");
const productCostoDescuentoPersonalizadoInput = document.getElementById("productCostoDescuentoPersonalizadoInput");
const subproductPersonalizadoCheckbox = document.getElementById("subproductPersonalizadoCheckbox");
const subproductCostoDescuentoPersonalizadoInput = document.getElementById("subproductCostoDescuentoPersonalizadoInput");
const subproductPorcentajeDescuentoPersonalizadoInput = document.getElementById("subproductPorcentajeDescuentoPersonalizadoInput");
const adminCodeSearchInput = document.getElementById("adminCodeSearchInput");
const adminCodeSearchBtn = document.getElementById("adminCodeSearchBtn");
const adminCodeSearchMessage = document.getElementById("adminCodeSearchMessage");
const adminCodeSearchResult = document.getElementById("adminCodeSearchResult");

let productCostoPersonalizadoManualEdited = false;
let subproductCostoPersonalizadoManualEdited = false;

saveProductBtn.disabled = true;
modifyProductBtn.disabled = true;
deleteProductBtn.disabled = true;
resetProductBtn.disabled = true;
newProductBtn.disabled = true;
if (cancelProductBtn) cancelProductBtn.disabled = true;

if (createCategoryBtn) createCategoryBtn.disabled = true;
if (deleteCategoryBtn) deleteCategoryBtn.disabled = true;
if (cancelCategoryBtn) cancelCategoryBtn.disabled = true;

saveSubproductBtn.disabled = true;
modifySubproductBtn.disabled = true;
newSubproductBtn.disabled = true;
deleteSubproductBtn.disabled = true;
resetSubproductBtn.disabled = true;
if (cancelSubproductBtn) cancelSubproductBtn.disabled = true;
let uploadedSubproductImageDataUrl = "";
let currentSubproductImage = "";

let uploadedProductImageDataUrl = "";
let currentProductImage = "";
let isNewProductMode = false;
let isEditingProduct = false;
let isNewCategoryMode = false;
let isEditingCategory = false;
let editingCategoryId = null;

function setProductFieldsEnabled(enabled) {
  const offerActive = enabled && productOfertaCheckbox.checked && Number(productPorcentajeDescuentoInput.value) > 0;
  productNameInput.disabled = !enabled || offerActive;
  productDetailInput.disabled = !enabled || offerActive;
  productCostInput.disabled = !enabled || offerActive;
  productQuantityInput.disabled = !enabled || offerActive;
  productImageInput.disabled = !enabled || offerActive;
  importImageBtn.disabled = !enabled || offerActive;
  productPorcentajeDescuentoInput.disabled = !enabled || !productOfertaCheckbox.checked;
  productCostoDescuentoPersonalizadoInput.disabled = !enabled || !productPersonalizadoCheckbox.checked;
  productPorcentajeDescuentoPersonalizadoInput.disabled = !enabled || !productPersonalizadoCheckbox.checked;
  if (productPersonalizadoCheckbox) {
    productPersonalizadoCheckbox.disabled = !enabled;
  }
  if (!enabled) {
    modifyProductBtn.disabled = true;
  }
  updateProductCheckboxState();
  updateProductOfferMode();
  updateModifyProductButtonState();
  updateNewProductButtonState();
}

let categories = [];
let currentAdminCategoryId = null;
let subproducts = [];
let currentSubproductId = null;
let isNewSubproductMode = false;
let isEditingSubproduct = false;

async function loadCategoriesFromSupabase() {
  const { data, error } = await supabaseClient
    .from("categories")
    .select("id, name, description, products (id, name, detail, cost, quantity, total_quantity, image, product_code, oferta_producto, porcentaje_descuento, costo_descuento, costo_personalizado, porcentaje_descuento_personalizado, costo_descuento_personalizado, personalizado)")
    .order("name");

  if (error) {
    showAdminMessage("No se pudo cargar el catálogo desde Supabase.", "error", false);
    console.error(error);
    return null;
  }

  return data.map((category) => ({
    ...category,
    products: (category.products || []).map((product) => ({
      ...product,
      cost: Number(product.cost),
      costo_descuento: Number(product.costo_descuento || 0),
      costo_personalizado: Number(product.costo_personalizado || 0),
      quantity: Number(product.quantity),
      total_quantity: Number(product.total_quantity || 0),
      inStock: Number(product.quantity) > 0,
      personalizado: Boolean(product.personalizado),
    })),
  }));
}

async function refreshAdminCategories(selectedCategoryId = null, selectedProductName = null) {
  categories = await loadCategoriesFromSupabase();
  if (categories === null) return;
  if (categories.length === 0) {
    showAdminMessage("No hay categorías disponibles en Supabase.", "info", true);
  }
  populateAdminCategories();
  // If a specific category was requested, select it and load its products.
  // Otherwise keep the placeholder "Seleccione una categoría" and do not auto-select the first category.
  const categoryId = selectedCategoryId != null ? String(selectedCategoryId) : null;
  if (categoryId) {
    selectAdminCategory(categoryId, selectedProductName);
  } else {
    // ensure product list is empty and fields cleared until user selects a category
    adminProductSelect.innerHTML = "";
    currentAdminCategoryId = null;
    clearProductFields();
  }
  updateModifyProductButtonState();
}

function clearProductFields() {
  productNameInput.value = "";
  productDetailInput.value = "";
  productCostInput.value = "";
  productQuantityInput.value = "";
  productImageInput.value = "";
  uploadedProductImageDataUrl = "";
  currentProductImage = "";
  productOfertaCheckbox.checked = false;
  productPorcentajeDescuentoInput.value = 0;
  productPorcentajeDescuentoInput.disabled = true;
  if (productPersonalizadoCheckbox) productPersonalizadoCheckbox.checked = false;
  if (productCostoDescuentoPersonalizadoInput) productCostoDescuentoPersonalizadoInput.value = 0;
  if (productPorcentajeDescuentoPersonalizadoInput) productPorcentajeDescuentoPersonalizadoInput.value = 0;
  productCostoPersonalizadoManualEdited = false;
  isEditingProduct = false;
  updateProductOfferHint();
  updateSaveProductButtonState();
  updateDeleteProductButtonState();
  setProductFieldsEnabled(false);
  updateProductCheckboxState();
  modifyProductBtn.disabled = true;
  updateModifyProductButtonState();
  resetProductBtn.disabled = true;
  updateNewProductButtonState();
  updateProductCancelButtonState();
  updateProductCancelButtonState();
  updateAdminTabAvailability();
}

function setAdminCategorySelectValue(categoryId) {
  if (!adminCategorySelect) return false;
  const valueToSelect = String(categoryId);
  const optionToSelect = Array.from(adminCategorySelect.options).find((opt) => String(opt.value) === valueToSelect);
  if (optionToSelect) {
    adminCategorySelect.value = optionToSelect.value;
    return true;
  }
  adminCategorySelect.value = "";
  return false;
}

function selectAdminCategory(categoryId, selectedProductName = null) {
  const categoryIdString = categoryId != null ? String(categoryId) : "";
  const selected = setAdminCategorySelectValue(categoryIdString);
  currentAdminCategoryId = selected ? categoryIdString : (adminCategorySelect?.value || "");
  if (currentAdminCategoryId) {
    if (adminProductSelect) {
      adminProductSelect.disabled = false;
    }
    loadAdminCategoryFields(currentAdminCategoryId);
    populateAdminProducts(currentAdminCategoryId, selectedProductName);
  } else {
    if (adminProductSelect) {
      adminProductSelect.disabled = false;
    }
    adminProductSelect.innerHTML = "";
    clearProductFields();
  }
  updateDeleteCategoryButtonState();
  updateProductCheckboxState();
  updateModifyProductButtonState();
  updateResetButtonState();
  updateNewProductButtonState();
  updateNewCategoryButtonState();
  updateSubproductButtonStates();
  updateAdminTabAvailability();
  return selected;
}

function clearCategoryFields() {
  if (newCategoryNameInput) {
    newCategoryNameInput.value = "";
  }
  if (newCategoryDescriptionInput) {
    newCategoryDescriptionInput.value = "";
  }
  isNewCategoryMode = false;
  isEditingCategory = false;
  editingCategoryId = null;
  try {
    if (resetCategoryBtn) resetCategoryBtn.disabled = true;
  } catch (e) {}
  updateCreateCategoryButtonState();
  updateResetCategoryButtonState();
  updateCategoryCancelButtonState();
}

function updateCreateCategoryButtonState() {
  const fieldsActive =
    newCategoryNameInput &&
    newCategoryDescriptionInput &&
    !newCategoryNameInput.disabled &&
    !newCategoryDescriptionInput.disabled;
  if (createCategoryBtn) {
    createCategoryBtn.disabled = !(fieldsActive && newCategoryNameInput.value.trim() && newCategoryDescriptionInput.value.trim());
  }
}

function updateNewCategoryButtonState() {
  if (newCategoryBtn) {
    const categorySelected = adminCategorySelect.value.trim() !== "";
    newCategoryBtn.disabled = !categorySelected || isEditingCategory;
    if (newCategoryBtn.disabled) newCategoryBtn.classList.add("disabled"); else newCategoryBtn.classList.remove("disabled");
  }
}

function updateModifyCategoryButtonState() {
  const categorySelected = adminCategorySelect.value.trim() !== "";
  if (modifyCategoryBtn) {
    modifyCategoryBtn.disabled = isEditingCategory || !categorySelected;
    if (modifyCategoryBtn.disabled) modifyCategoryBtn.classList.add("disabled"); else modifyCategoryBtn.classList.remove("disabled");
  }
}

function updateDeleteCategoryButtonState() {
  const categorySelected = adminCategorySelect.value.trim() !== "";
  if (deleteCategoryBtn) {
    deleteCategoryBtn.disabled = isEditingCategory || !categorySelected;
    if (deleteCategoryBtn.disabled) deleteCategoryBtn.classList.add("disabled"); else deleteCategoryBtn.classList.remove("disabled");
  }
}

function updateResetCategoryButtonState() {
  const fieldsActive =
    newCategoryNameInput &&
    newCategoryDescriptionInput &&
    !newCategoryNameInput.disabled &&
    !newCategoryDescriptionInput.disabled;
  const hasContent =
    fieldsActive &&
    [newCategoryNameInput.value, newCategoryDescriptionInput.value].some((v) => (v || "").toString().trim() !== "");
  if (resetCategoryBtn) {
    resetCategoryBtn.disabled = !(fieldsActive && hasContent);
  }
}

function updateCategoryCancelButtonState() {
  if (!cancelCategoryBtn) return;
  cancelCategoryBtn.disabled = !(isNewCategoryMode || isEditingCategory);
}

function enableCategoryCancelAfterDuplicate() {
  if (!cancelCategoryBtn) return;
  cancelCategoryBtn.disabled = false;
  cancelCategoryBtn.classList.remove("disabled");
}

function loadAdminCategoryFields(categoryId) {
  const selectedValue = String(categoryId ?? adminCategorySelect?.value ?? "");
  let selectedCategory = categories.find((c) => String(c.id) === selectedValue);
  if (!selectedCategory && adminCategorySelect) {
    const option = adminCategorySelect.options[adminCategorySelect.selectedIndex];
    const selectedName = option?.textContent?.trim();
    const selectedValueFromOption = option?.value;
    if (selectedValueFromOption) {
      selectedCategory = categories.find((c) => String(c.id) === String(selectedValueFromOption));
    }
    if (!selectedCategory && selectedName) {
      const normalizedSelectedName = selectedName.toLowerCase();
      selectedCategory = categories.find((c) => String(c.name).trim().toLowerCase() === normalizedSelectedName);
      if (!selectedCategory) {
        selectedCategory = categories.find((c) => String(c.name).trim().toLowerCase().includes(normalizedSelectedName));
      }
      if (selectedCategory) {
        setAdminCategorySelectValue(selectedCategory.id);
      }
    }
  }
  if (!selectedCategory) {
    if (newCategoryNameInput) newCategoryNameInput.value = "";
    if (newCategoryDescriptionInput) newCategoryDescriptionInput.value = "";
    if (newCategoryNameInput) newCategoryNameInput.disabled = true;
    if (newCategoryDescriptionInput) newCategoryDescriptionInput.disabled = true;
    updateModifyCategoryButtonState();
    updateNewCategoryButtonState();
    updateCreateCategoryButtonState();
    updateResetCategoryButtonState();
    return;
  }

  if (newCategoryNameInput) newCategoryNameInput.value = selectedCategory.name || "";
  if (newCategoryDescriptionInput) newCategoryDescriptionInput.value = selectedCategory.description || "";
  if (newCategoryNameInput) newCategoryNameInput.disabled = true;
  if (newCategoryDescriptionInput) newCategoryDescriptionInput.disabled = true;
  if (modifyCategoryBtn) {
    modifyCategoryBtn.disabled = false;
    modifyCategoryBtn.classList.remove("disabled");
  }
  if (newCategoryBtn) {
    newCategoryBtn.disabled = false;
    newCategoryBtn.classList.remove("disabled");
  }
  updateModifyCategoryButtonState();
  updateNewCategoryButtonState();
  updateCreateCategoryButtonState();
  updateResetCategoryButtonState();
}

async function createNewCategory() {
  const categoryName = newCategoryNameInput.value.trim();
  const categoryDescription = newCategoryDescriptionInput.value.trim();

  if (!categoryName) {
    showAdminMessage("El nombre de la categoría es obligatorio.", "error", false, "category");
    newCategoryNameInput.focus();
    return;
  }
  if (!categoryDescription) {
    showAdminMessage("La descripción de la categoría es obligatoria.", "error", false, "category");
    newCategoryDescriptionInput.focus();
    return;
  }

  const categoryId = categoryName.toLowerCase().replace(/\s+/g, "-");
  if (isEditingCategory && editingCategoryId) {
    const savedCategoryId = editingCategoryId;
    if (categories.some((c) => c.name === categoryName && c.id !== savedCategoryId)) {
      showAdminMessage("Ya existe una categoría con ese nombre.", "error", false, "category");
      enableCategoryCancelAfterDuplicate();
      newCategoryNameInput.focus();
      return;
    }
    const { error } = await supabaseClient
      .from("categories")
      .update({ name: categoryName, description: categoryDescription })
      .eq("id", savedCategoryId);
    if (error) {
      showAdminMessage("No se pudo actualizar la categoría.", "error", false, "category");
      console.error(error);
      return;
    }
    await refreshAdminCategories(savedCategoryId);
    if (adminCategorySelect) {
      adminCategorySelect.disabled = false;
    }
    isNewCategoryMode = false;
    isEditingCategory = false;
    updateCategoryCancelButtonState();
    selectAdminCategory(savedCategoryId);
    loadAdminCategoryFields(savedCategoryId);
    showAdminMessage("Categoría actualizada correctamente.", "success", true, "category");
    try { localStorage.setItem("catalogUpdated", String(Date.now())); } catch (e) {}
    isEditingCategory = false;
    editingCategoryId = null;
    if (createCategoryBtn) createCategoryBtn.textContent = "Guardar categoría";
    if (deleteCategoryBtn) {
      deleteCategoryBtn.disabled = false;
      deleteCategoryBtn.classList.remove("disabled");
    }
    if (resetCategoryBtn) resetCategoryBtn.disabled = true;
    updateCreateCategoryButtonState();
    updateResetCategoryButtonState();
    updateNewCategoryButtonState();
    updateModifyCategoryButtonState();
    updateDeleteCategoryButtonState();
    // After saving/updating a category, lock product fields and enable New Product
    setProductFieldsEnabled(false);
    if (adminProductSelect) adminProductSelect.disabled = false;
    if (newProductBtn) { newProductBtn.disabled = false; newProductBtn.classList.remove('disabled'); }
    return;
  }

  if (categories.some((category) => category.id === categoryId)) {
    showAdminMessage("Ya existe una categoría con ese nombre.", "error", false, "category");
    enableCategoryCancelAfterDuplicate();
    newCategoryNameInput.focus();
    return;
  }

  const { data, error } = await supabaseClient
    .from("categories")
    .insert({ name: categoryName, description: categoryDescription })
    .select("id")
    .single();
  if (error) {
    const isDuplicateCategory = error.code === "23505" || String(error.message || "").includes("categories_name_key");
    showAdminMessage(
      isDuplicateCategory ? "Ya existe una categoría con ese nombre." : "No se pudo crear la categoría.",
      "error",
      false,
      "category"
    );
    if (isDuplicateCategory) enableCategoryCancelAfterDuplicate();
    console.error(error);
    return;
  }
  await refreshAdminCategories(data.id);
  try {
    if (adminCategorySelect) {
      adminCategorySelect.disabled = false;
    }
    const selected = setAdminCategorySelectValue(data.id);
    if (!selected && adminCategorySelect) {
      adminCategorySelect.value = String(data.id);
    }
    const createdCategory = categories.find((category) => String(category.id) === String(data.id));
    if (createdCategory) {
      if (newCategoryNameInput) {
        newCategoryNameInput.value = createdCategory.name || categoryName;
        newCategoryNameInput.disabled = true;
      }
      if (newCategoryDescriptionInput) {
        newCategoryDescriptionInput.value = createdCategory.description || categoryDescription;
        newCategoryDescriptionInput.disabled = true;
      }
    }
    loadAdminCategoryFields(data.id);
    if (newCategoryBtn) {
      newCategoryBtn.disabled = false;
      newCategoryBtn.classList.remove("disabled");
    }
    if (modifyCategoryBtn) {
      modifyCategoryBtn.disabled = true;
      modifyCategoryBtn.classList.add("disabled");
    }
    if (deleteCategoryBtn) {
      deleteCategoryBtn.disabled = false;
      deleteCategoryBtn.classList.remove("disabled");
    }
    updateCreateCategoryButtonState();
    updateResetCategoryButtonState();
    updateNewCategoryButtonState();
    updateModifyCategoryButtonState();
    updateDeleteCategoryButtonState();
  } catch (e) {
    console.error(e);
  }
  showAdminMessage("Categoría creada correctamente.", "success", true, "category");
  try { localStorage.setItem("catalogUpdated", String(Date.now())); } catch (e) {}
  try { if (resetCategoryBtn) resetCategoryBtn.disabled = true; } catch(e) {}
  isNewCategoryMode = false;
  isEditingCategory = false;
  updateCategoryCancelButtonState();
  // After creating a categoría, lock product fields and enable New Product
  setProductFieldsEnabled(false);
  if (adminProductSelect) adminProductSelect.disabled = false;
  if (newProductBtn) { newProductBtn.disabled = false; newProductBtn.classList.remove('disabled'); }
}

async function deleteAdminCategory() {
  const categoryId = adminCategorySelect.value;
  if (!categoryId) {
    showAdminMessage("Selecciona primero una categoría para eliminar.", "error", false, "category");
    return;
  }

  const category = categories.find((item) => item.id === categoryId);
  const categoryName = category?.name || categoryId;
  showAdminConfirmation(
    `¿Eliminar la categoría "${categoryName}" y todos sus productos?`,
    async () => {
      const { error } = await supabaseClient
        .from("categories")
        .delete()
        .eq("id", categoryId)
        .select("id");
      if (error) {
        showAdminMessage(`No se pudo eliminar la categoría: ${error.message || JSON.stringify(error)}`, "error", false, "category");
        console.error("deleteAdminCategory error:", error);
        return;
      }
      try {
        isEditingCategory = false;
        editingCategoryId = null;
        if (adminCategorySelect) adminCategorySelect.disabled = false;
        if (deleteCategoryBtn) deleteCategoryBtn.disabled = true;
        updateDeleteCategoryButtonState();
      } catch (e) {}
      showAdminMessage("Categoría eliminada correctamente. Recargando...", "success", true, "category");
      try { localStorage.setItem("catalogUpdated", String(Date.now())); } catch (e) {}
      window.setTimeout(() => {
        window.location.reload();
      }, 300);
    },
    () => {
      showAdminMessage("Eliminación de categoría cancelada.", "info", true, "category");
    }
  );
}

function updateSaveProductButtonState() {
  const name = productNameInput.value.trim();
  const detail = productDetailInput.value.trim();
  const cost = productCostInput.value.trim();
  const quantity = productQuantityInput.value.trim();
  const imageUploaded = uploadedProductImageDataUrl && uploadedProductImageDataUrl.toString().trim() !== "";
  const isProductValid = name !== "" && detail !== "" && cost !== "" && quantity !== "" && imageUploaded;
  saveProductBtn.disabled = !isProductValid;
  updateResetButtonState();
}

function updateProductOfferMode() {
  const productSelected = adminProductSelect.value.trim() !== "";
  // If editing an existing product but not in explicit edit mode, ensure offer controls stay disabled
  if (productSelected && !isNewProductMode && !isEditingProduct) {
    productOfertaCheckbox.disabled = true;
    productPorcentajeDescuentoInput.disabled = true;
    return;
  }
  const offerActive = productOfertaCheckbox.checked && Number(productPorcentajeDescuentoInput.value) > 0;
  // When user is explicitly editing, do not let offerActive automatically block fields
  if (offerActive && !isEditingProduct) {
    productNameInput.disabled = true;
    productDetailInput.disabled = true;
    productCostInput.disabled = true;
    productQuantityInput.disabled = true;
    productImageInput.disabled = true;
    importImageBtn.disabled = true;
    productPorcentajeDescuentoInput.disabled = false;
    modifyProductBtn.disabled = true;
    newProductBtn.disabled = true;
    deleteProductBtn.disabled = true;
    resetProductBtn.disabled = true;
    updateSaveProductButtonState();
  } else {
    updateSaveProductButtonState();
    updateModifyProductButtonState();
    updateNewProductButtonState();
    updateDeleteProductButtonState();
    updateResetButtonState();
  }
  updateProductOfferHint();
}

function updateProductOfferHint() {
  try {
    if (!productOfferHint) return;
    productOfferHint.style.display = productOfertaCheckbox.disabled ? 'block' : 'none';
    if (productOfferInfo) productOfferInfo.style.display = productOfertaCheckbox.disabled ? 'inline' : 'none';
  } catch (e) {}
}

function warnProductOfferModeAttempt() {
  return false;
}

function isProductImageActive() {
  return (
    productImageInput.value.trim() !== "" ||
    uploadedProductImageDataUrl !== "" ||
    currentProductImage !== ""
  );
}

function isSubproductImageActive() {
  return (
    subproductImageInput.value.trim() !== "" ||
    uploadedSubproductImageDataUrl !== "" ||
    currentSubproductImage !== ""
  );
}

function areProductFieldsActive() {
  return (
    !productNameInput.disabled ||
    !productDetailInput.disabled ||
    !productCostInput.disabled ||
    !productQuantityInput.disabled ||
    !productImageInput.disabled
  );
}

function areSubproductFieldsActive() {
  return (
    !subproductNameInput.disabled ||
    !subproductDetailInput.disabled ||
    !subproductCostInput.disabled ||
    !subproductQuantityInput.disabled ||
    !subproductImageInput.disabled
  );
}

function updateProductCheckboxState() {
  const productSelected = adminProductSelect.value.trim() !== "";
  const imageActive = isProductImageActive();
  // If an existing product is selected and we're not explicitly editing, block the offer and personalizado controls
  if (productSelected && !isNewProductMode && !isEditingProduct) {
    productOfertaCheckbox.disabled = true;
    productPorcentajeDescuentoInput.disabled = true;
    if (productPersonalizadoCheckbox) productPersonalizadoCheckbox.disabled = true;
    updateProductOfferHint();
    return;
  }
  productOfertaCheckbox.disabled = !(productSelected || isNewProductMode || imageActive);
  if (productPersonalizadoCheckbox) {
    productPersonalizadoCheckbox.disabled = !(productSelected || isNewProductMode || imageActive);
  }
  updateProductOfferHint();
}

function lockProductCheckboxesAfterSave() {
  if (productOfertaCheckbox) productOfertaCheckbox.disabled = true;
  if (productPersonalizadoCheckbox) productPersonalizadoCheckbox.disabled = true;
  updateProductOfferHint();
}

function updateSubproductCheckboxState() {
  const subSelected = adminSubproductSelect.value && adminSubproductSelect.value.trim() !== "";
  const imageActive = isSubproductImageActive();
  const fieldsActive = areSubproductFieldsActive();
  // If an existing subproduct is selected and we're not explicitly editing, block the offer and personalizado controls
  if (subSelected && !isNewSubproductMode && !isEditingSubproduct) {
    subproductOfertaCheckbox.disabled = true;
    subproductPorcentajeDescuentoInput.disabled = true;
    if (subproductPersonalizadoCheckbox) subproductPersonalizadoCheckbox.disabled = true;
    return;
  }
  subproductOfertaCheckbox.disabled = !(subSelected || isNewSubproductMode || imageActive || fieldsActive);
  if (subproductPersonalizadoCheckbox) {
    subproductPersonalizadoCheckbox.disabled = !(subSelected || isNewSubproductMode || imageActive || fieldsActive);
  }
}

function updateResetButtonState() {
  const fieldsActive =
    !productNameInput.disabled &&
    !productDetailInput.disabled &&
    !productCostInput.disabled &&
    !productQuantityInput.disabled;
  const hasContent = [
    productNameInput.value,
    productDetailInput.value,
    productCostInput.value,
    productQuantityInput.value,
  ].some((value) => value.trim() !== "");

  resetProductBtn.disabled = !(fieldsActive && hasContent);
}

function updateModifyProductButtonState() {
  const productSelected = adminProductSelect.value.trim() !== "";
  const fieldsBlocked =
    productNameInput.disabled &&
    productDetailInput.disabled &&
    productCostInput.disabled &&
    productQuantityInput.disabled;
  const hasContent = [
    productNameInput.value,
    productDetailInput.value,
    productCostInput.value,
    productQuantityInput.value,
  ].every((value) => value.trim() !== "");

  modifyProductBtn.disabled = !(productSelected && fieldsBlocked && hasContent);
  if (modifyProductBtn.disabled) {
    modifyProductBtn.classList.add("disabled");
  } else {
    modifyProductBtn.classList.remove("disabled");
  }
  updateProductCancelButtonState();
}

function updateNewProductButtonState() {
  const fieldsBlocked =
    productNameInput.disabled &&
    productDetailInput.disabled &&
    productCostInput.disabled &&
    productQuantityInput.disabled;
  const categorySelected = adminCategorySelect.value.trim() !== "";
  const noProductsAvailable =
    categorySelected &&
    adminProductSelect.options.length === 1 &&
    adminProductSelect.options[0].value === "" &&
    adminProductSelect.options[0].disabled;

  // Disable New Product while creating a new category.
  const allowNewProduct = !isNewCategoryMode && ((categorySelected && fieldsBlocked) || noProductsAvailable);
  newProductBtn.disabled = !allowNewProduct;
  if (newProductBtn.disabled) {
    newProductBtn.classList.add("disabled");
  } else {
    newProductBtn.classList.remove("disabled");
  }
  updateProductCancelButtonState();
}

function updateDeleteProductButtonState() {
  const categorySelected = adminCategorySelect.value.trim() !== "";
  const productSelected = adminProductSelect.value.trim() !== "";
  const name = productNameInput.value.trim();
  const detail = productDetailInput.value.trim();
  // Disable delete while explicitly editing a product to avoid conflicting actions
  if (isEditingProduct) {
    deleteProductBtn.disabled = true;
  } else {
    deleteProductBtn.disabled = !(
      !isNewProductMode &&
      categorySelected &&
      productSelected &&
      name !== "" &&
      detail !== ""
    );
  }
}

function setNewProductMode(enabled) {
  isNewProductMode = enabled;
  if (enabled) {
    saveProductBtn.textContent = "Guardar producto";
    showAdminMessage("Modo nuevo producto activado. Complete los campos y presione Guardar producto.", "info", true);
  } else {
    saveProductBtn.textContent = "Guardar producto";
  }
  updateProductCancelButtonState();
}

function updateProductCancelButtonState() {
  if (!cancelProductBtn) return;
  cancelProductBtn.disabled = !(isNewProductMode || isEditingProduct);
}

function updateSubproductCancelButtonState() {
  if (!cancelSubproductBtn) return;
  cancelSubproductBtn.disabled = !(isNewSubproductMode || isEditingSubproduct);
}

async function saveProduct() {
  const noProductSelected = !adminProductSelect.value || adminProductSelect.value.trim() === "";
  if (isNewProductMode || noProductSelected) {
    return await createNewProduct();
  }
  return await saveAdminProduct();
}

function showAdminMessage(message, type = "info", autoHide = true, section = "product") {
  const messageContainer =
    section === "category" ? categoryMessage :
    section === "subproduct" ? subproductMessage :
    adminMessage;

  if (!messageContainer) return;

  messageContainer.textContent = message;
  messageContainer.className = "admin-message show " + type;
  if (autoHide) {
    showAdminMessage.timeoutIds = showAdminMessage.timeoutIds || {};
    window.clearTimeout(showAdminMessage.timeoutIds[section]);
    showAdminMessage.timeoutIds[section] = window.setTimeout(() => {
      clearAdminMessage(section);
    }, 4000);
  }
}

function clearAdminMessage(section = "product") {
  const messageContainer =
    section === "category" ? categoryMessage :
    section === "subproduct" ? subproductMessage :
    adminMessage;

  if (!messageContainer) return;
  if (showAdminMessage.timeoutIds) {
    window.clearTimeout(showAdminMessage.timeoutIds[section]);
    delete showAdminMessage.timeoutIds[section];
  }
  messageContainer.className = "admin-message";
  messageContainer.textContent = "";
}

function showAdminConfirmation(message, onConfirm, onCancel) {
  const previousActive = document.activeElement;
  confirmationModalMessage.textContent = message;
  confirmationModal.classList.add("show");
  confirmationModal.setAttribute("aria-hidden", "false");
  // move focus into the modal for accessibility
  try { confirmationModalConfirm.focus(); } catch (e) {}

  const cleanup = () => {
    // restore focus to the element that had it before opening the modal
    try {
      if (previousActive && previousActive !== document.body && typeof previousActive.focus === 'function') {
        previousActive.focus();
      }
    } catch (e) {}
    confirmationModal.classList.remove("show");
    confirmationModal.setAttribute("aria-hidden", "true");
    confirmationModalConfirm.removeEventListener("click", handleConfirm);
    confirmationModalCancel.removeEventListener("click", handleCancel);
    confirmationModalBackdrop.removeEventListener("click", handleCancel);
  };

  const handleConfirm = () => {
    cleanup();
    onConfirm();
  };

  const handleCancel = () => {
    cleanup();
    if (onCancel) onCancel();
  };

  confirmationModalConfirm.addEventListener("click", handleConfirm);
  confirmationModalCancel.addEventListener("click", handleCancel);
  confirmationModalBackdrop.addEventListener("click", handleCancel);
}

function populateAdminCategories() {
  adminCategorySelect.innerHTML = "";

  const placeholderOption = document.createElement("option");
  placeholderOption.value = "";
  placeholderOption.textContent = "-- Sin categoría --";
  placeholderOption.disabled = true;
  placeholderOption.selected = true;
  adminCategorySelect.appendChild(placeholderOption);

  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = String(category.id);
    option.textContent = category.name || "Categoría sin nombre";
    adminCategorySelect.appendChild(option);
  });

  currentAdminCategoryId = null;
  adminProductSelect.innerHTML = "";
  clearProductFields();
  updateModifyProductButtonState();
  updateDeleteProductButtonState();
  updateNewProductButtonState();
  updateModifyCategoryButtonState();
  updateResetCategoryButtonState();
}


function populateAdminProducts(categoryId, selectedProductName = null) {
  const category = categories.find((item) => String(item.id) === String(categoryId));
  adminProductSelect.innerHTML = "";
  if (!category) return;

  const placeholderOption = document.createElement("option");
  placeholderOption.value = "";
  placeholderOption.textContent = category.products.length > 0 ? "-- Sin producto --" : "No hay productos";
  placeholderOption.disabled = category.products.length === 0;
  placeholderOption.selected = true;
  adminProductSelect.appendChild(placeholderOption);

  category.products.forEach((product) => {
    const option = document.createElement("option");
    option.value = product.name;
    option.textContent = product.name;
    adminProductSelect.appendChild(option);
  });

  if (category.products.length > 0) {
    deleteProductBtn.disabled = true;
    const validSelection = selectedProductName && category.products.some((product) => product.name === selectedProductName);
    if (validSelection) {
      adminProductSelect.value = selectedProductName;
      loadAdminProductFields(categoryId, adminProductSelect.value);
    } else if (!isNewProductMode && category.products.length === 1) {
      adminProductSelect.value = category.products[0].name;
      loadAdminProductFields(categoryId, adminProductSelect.value);
    } else {
      clearProductFields();
      updateModifyProductButtonState();
    }
    updateDeleteProductButtonState();
  } else {
    deleteProductBtn.disabled = true;
    resetAdminForm();
  }
}

function loadAdminProductFields(categoryId, productName) {
  const category = categories.find((item) => item.id === categoryId);
  const product = category?.products.find((item) => item.name === productName);
  if (!product) return;
  deleteProductBtn.disabled = false;
  productNameInput.value = product.name;
  productDetailInput.value = product.detail;
  productCostInput.value = product.cost;
  productQuantityInput.value = product.quantity;
  currentProductImage = product.image || "";
  uploadedProductImageDataUrl = /^data:image\/jpe?g/i.test(product.image) ? product.image : "";
  productImageInput.value = "";
  productOfertaCheckbox.checked = product.oferta_producto || false;
  productPorcentajeDescuentoInput.value = product.porcentaje_descuento || 0;
  productPorcentajeDescuentoInput.disabled = !product.oferta_producto;
  if (productPersonalizadoCheckbox) productPersonalizadoCheckbox.checked = product.personalizado || false;
  if (productCostoDescuentoPersonalizadoInput) productCostoDescuentoPersonalizadoInput.value = product.costo_personalizado || 0;
  if (productPorcentajeDescuentoPersonalizadoInput) productPorcentajeDescuentoPersonalizadoInput.value = product.porcentaje_descuento_personalizado || 0;
  productCostoPersonalizadoManualEdited = Number(productCostoDescuentoPersonalizadoInput?.value) > 0;
  setProductFieldsEnabled(false);
  updateSaveProductButtonState();
  updateModifyProductButtonState();
  saveProductBtn.disabled = true;
  updateNewProductButtonState();
  // Keep subproducto fields blocked until the admin explicitly chooses to create or modify a subproducto
  clearSubproductFields(false);
  // Load subproducts for the selected product
  loadSubproductsForProduct(product.id).catch((e) => console.error('loadSubproductsForProduct error', e));
}

function resetAdminForm() {
  productNameInput.value = "";
  productDetailInput.value = "";
  productCostInput.value = "";
  productQuantityInput.value = "";
  productImageInput.value = "";
  uploadedProductImageDataUrl = "";
  currentProductImage = "";
  productOfertaCheckbox.checked = false;
  productPorcentajeDescuentoInput.value = 0;
  productPorcentajeDescuentoInput.disabled = true;
  if (productPersonalizadoCheckbox) productPersonalizadoCheckbox.checked = false;
  if (productCostoDescuentoPersonalizadoInput) productCostoDescuentoPersonalizadoInput.value = 0;
  if (productPorcentajeDescuentoPersonalizadoInput) productPorcentajeDescuentoPersonalizadoInput.value = 0;
  productCostoPersonalizadoManualEdited = false;
  clearAdminMessage();
  updateSaveProductButtonState();
  updateDeleteProductButtonState();
  // Clear and enable fields so user can start entering a new product immediately
  setProductFieldsEnabled(true);
  resetProductBtn.disabled = false;
  updateNewProductButtonState();
}

/* ---------------- Subproducts CRUD ---------------- */

function setSubproductFieldsEnabled(enabled) {
  const offerActive = enabled && subproductOfertaCheckbox.checked && Number(subproductPorcentajeDescuentoInput.value) > 0;
  const subSelected = adminSubproductSelect.value && adminSubproductSelect.value.trim() !== "";
  const offerFieldsBlocked = offerActive && subSelected && !isNewSubproductMode && !isEditingSubproduct;
  subproductNameInput.disabled = !enabled || offerFieldsBlocked;
  subproductDetailInput.disabled = !enabled || offerFieldsBlocked;
  subproductCostInput.disabled = !enabled || offerFieldsBlocked;
  subproductQuantityInput.disabled = !enabled || offerFieldsBlocked;
  subproductImageInput.disabled = !enabled;
  importSubImageBtn.disabled = !enabled;
  subproductPorcentajeDescuentoInput.disabled = !enabled || !subproductOfertaCheckbox.checked;
  subproductPorcentajeDescuentoPersonalizadoInput.disabled = !enabled || !subproductPersonalizadoCheckbox.checked;
  subproductCostoDescuentoPersonalizadoInput.disabled = !enabled || !subproductPersonalizadoCheckbox.checked;
  if (subproductPersonalizadoCheckbox) {
    subproductPersonalizadoCheckbox.disabled = !enabled || offerFieldsBlocked;
  }
  if (!enabled) modifySubproductBtn.disabled = true;
  updateSubproductCheckboxState();
  updateSubproductOfferMode();
  updateSubproductButtonStates();
  updateSubproductCancelButtonState();
}

function lockSubproductFieldsAfterSave() {
  setSubproductFieldsEnabled(false);
  if (adminSubproductSelect) adminSubproductSelect.disabled = false;
  if (subproductOfertaCheckbox) subproductOfertaCheckbox.disabled = true;
  if (subproductPersonalizadoCheckbox) subproductPersonalizadoCheckbox.disabled = true;
  if (subproductPorcentajeDescuentoInput) subproductPorcentajeDescuentoInput.disabled = true;
  if (subproductCostoDescuentoPersonalizadoInput) subproductCostoDescuentoPersonalizadoInput.disabled = true;
  if (subproductPorcentajeDescuentoPersonalizadoInput) subproductPorcentajeDescuentoPersonalizadoInput.disabled = true;
  if (importSubImageBtn) importSubImageBtn.disabled = true;
  if (saveSubproductBtn) saveSubproductBtn.disabled = true;
  if (modifySubproductBtn) modifySubproductBtn.disabled = true;
  if (resetSubproductBtn) resetSubproductBtn.disabled = true;
  if (cancelSubproductBtn) cancelSubproductBtn.disabled = true;
}

function updateSubproductButtonStates() {
  const categorySelected = adminCategorySelect.value.trim() !== "";
  const productSelected = categorySelected && adminProductSelect.value.trim() !== "";
  const subSelected = adminSubproductSelect.value && adminSubproductSelect.value.trim() !== "";
  const fieldsBlocked = subproductNameInput.disabled && subproductDetailInput.disabled;
  const offerActive = subproductOfertaCheckbox.checked && Number(subproductPorcentajeDescuentoInput.value) > 0;
  const fieldsHaveContent = [subproductNameInput.value, subproductDetailInput.value, subproductCostInput.value, subproductQuantityInput.value].every(v => (v || '').toString().trim() !== '');
  const discountPercent = Number(subproductPorcentajeDescuentoInput.value) || 0;
  const offerSaveAllowed = subproductOfertaCheckbox.checked && discountPercent > 0;
  const canModifySelectedSubproduct = subSelected && !isNewSubproductMode && !isEditingSubproduct;
  const isViewingExistingSubproduct = subSelected && !isNewSubproductMode && !isEditingSubproduct;
  const noSubproducts = subproducts.length === 0;
  if (cancelSubproductBtn) {
    cancelSubproductBtn.disabled = !(isNewSubproductMode || isEditingSubproduct);
  }
  // Consider uploaded image as required: Save allowed only if an image is uploaded AND
  // (offer-save is allowed OR fields are editable and all required fields have content)
  const imageUploaded = (uploadedSubproductImageDataUrl && uploadedSubproductImageDataUrl.toString().trim() !== "");
  const saveAllowed = imageUploaded && (offerSaveAllowed || fieldsHaveContent || !subproductNameInput.disabled);
  if (isViewingExistingSubproduct) {
    saveSubproductBtn.disabled = true;
    if (newSubproductBtn) {
      newSubproductBtn.disabled = false;
      newSubproductBtn.classList.remove('disabled');
    }
    if (modifySubproductBtn) {
      modifySubproductBtn.disabled = false;
      modifySubproductBtn.classList.remove('disabled');
    }
    if (resetSubproductBtn) {
      resetSubproductBtn.disabled = true;
    }
  } else {
    saveSubproductBtn.disabled = !saveAllowed;
    const canStartNewSubproduct = productSelected && !isNewSubproductMode && !saveAllowed;
    if (canStartNewSubproduct) {
      newSubproductBtn.disabled = false;
    } else {
      newSubproductBtn.disabled = true;
    }
  }
  // Allow deleting a selected existing subproduct regardless of offer mode
  deleteSubproductBtn.disabled = !isViewingExistingSubproduct;
  if (isViewingExistingSubproduct) {
    resetSubproductBtn.disabled = true;
  } else {
    resetSubproductBtn.disabled = !(imageUploaded || [subproductNameInput.value, subproductDetailInput.value, subproductCostInput.value, subproductQuantityInput.value].some(v => (v || '').toString().trim() !== ""));
  }
  // Enable upload button whenever subproduct fields are enabled and image input is available
  try { importSubImageBtn.disabled = subproductImageInput.disabled; } catch(e) {}
}

function updateSubproductOfferMode() {
  const offerActive = subproductOfertaCheckbox.checked && Number(subproductPorcentajeDescuentoInput.value) > 0;
  if (offerActive && !isEditingSubproduct && !isNewSubproductMode) {
    subproductNameInput.disabled = true;
    subproductDetailInput.disabled = true;
    subproductCostInput.disabled = true;
    subproductQuantityInput.disabled = true;
    subproductPorcentajeDescuentoInput.disabled = false;
    // Image upload must never be blocked when oferta subproducto is active
    subproductImageInput.disabled = false;
    importSubImageBtn.disabled = false;
    // saveSubproductBtn will be controlled by updateSubproductButtonStates()
    modifySubproductBtn.disabled = true;
    resetSubproductBtn.disabled = true;
  }
}

function warnSubproductOfferModeAttempt() {
  const offerActive = subproductOfertaCheckbox.checked && Number(subproductPorcentajeDescuentoInput.value) > 0;
  if (offerActive) {
    showAdminMessage('No se puede ingresar información ni realizar acciones mientras Oferta subproducto está activada.', 'error', false, 'subproduct');
    return true;
  }
  return false;
}

function clearSubproductFields(enableFields = true) {
  currentSubproductId = null;
  if (adminSubproductSelect) {
    adminSubproductSelect.value = "";
  }
  subproductNameInput.value = "";
  subproductDetailInput.value = "";
  subproductCostInput.value = "";
  subproductQuantityInput.value = "";
  subproductImageInput.value = "";
  uploadedSubproductImageDataUrl = "";
  currentSubproductImage = "";
  subproductOfertaCheckbox.checked = false;
  subproductPorcentajeDescuentoInput.value = 0;
  subproductPorcentajeDescuentoInput.disabled = true;
  if (subproductPersonalizadoCheckbox) subproductPersonalizadoCheckbox.checked = false;
  if (subproductCostoDescuentoPersonalizadoInput) subproductCostoDescuentoPersonalizadoInput.value = 0;
  if (subproductPorcentajeDescuentoPersonalizadoInput) subproductPorcentajeDescuentoPersonalizadoInput.value = 0;
  subproductCostoPersonalizadoManualEdited = false;
  // Keep subproduct fields active or disabled after clearing based on caller intent
  setSubproductFieldsEnabled(enableFields);
  if (enableFields && subproductOfertaCheckbox) {
    subproductOfertaCheckbox.disabled = false;
  }
  isEditingSubproduct = false;
  updateSubproductCheckboxState();
  updateSubproductButtonStates();
}

async function loadSubproductsForProduct(productId) {
  if (!productId) {
    adminSubproductSelect.innerHTML = "";
    subproducts = [];
    clearSubproductFields();
    return;
  }
  const { data, error } = await supabaseClient.from('subproducts').select('id, product_id, name, detail, cost, quantity, image, oferta_subproducto, porcentaje_descuento, costo_descuento, costo_personalizado, porcentaje_descuento_personalizado, costo_descuento_personalizado, personalizado, sub_index, subproduct_code').eq('product_id', productId).order('sub_index', { ascending: true });
  if (error) {
    console.error('loadSubproductsForProduct error', error);
    showAdminMessage('No se pudieron cargar los subproductos.', 'error', false, 'subproduct');
    return;
  }
  subproducts = (data || []).map((subproduct) => ({
    ...subproduct,
    cost: Number(subproduct.cost),
    quantity: Number(subproduct.quantity),
    costo_personalizado: Number(subproduct.costo_personalizado || 0),
    porcentaje_descuento_personalizado: Number(subproduct.porcentaje_descuento_personalizado || 0),
    costo_descuento_personalizado: Number(subproduct.costo_descuento_personalizado || subproduct.costo_descuento || subproduct.cost),
    personalizado: Boolean(subproduct.personalizado),
  }));
  populateAdminSubproducts();
}

function populateAdminSubproducts() {
  adminSubproductSelect.innerHTML = '';
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = subproducts.length > 0 ? '-- Sin subproducto --' : 'No hay subproductos';
  placeholder.disabled = subproducts.length === 0;
  placeholder.selected = true;
  adminSubproductSelect.appendChild(placeholder);
  subproducts.forEach(sp => {
    const opt = document.createElement('option');
    opt.value = sp.id;
    opt.textContent = sp.name || '';
    adminSubproductSelect.appendChild(opt);
  });
  clearSubproductFields(false);
}

function loadAdminSubproductFieldsById(subId) {
  const sp = subproducts.find(s => s.id === subId);
  if (!sp) return;
  currentSubproductId = sp.id;
  subproductNameInput.value = sp.name || '';
  subproductDetailInput.value = sp.detail || '';
  subproductCostInput.value = sp.cost || '';
  subproductQuantityInput.value = sp.quantity || '';
  currentSubproductImage = sp.image || '';
  uploadedSubproductImageDataUrl = /^data:image\/jpe?g/i.test(sp.image) ? sp.image : '';
  subproductImageInput.value = '';
  subproductOfertaCheckbox.checked = sp.oferta_subproducto || false;
  subproductPorcentajeDescuentoInput.value = sp.porcentaje_descuento || 0;
  subproductPorcentajeDescuentoInput.disabled = !subproductOfertaCheckbox.checked;
  if (subproductPersonalizadoCheckbox) subproductPersonalizadoCheckbox.checked = sp.personalizado || false;
  if (subproductCostoDescuentoPersonalizadoInput) subproductCostoDescuentoPersonalizadoInput.value = sp.costo_personalizado || 0;
  if (subproductPorcentajeDescuentoPersonalizadoInput) subproductPorcentajeDescuentoPersonalizadoInput.value = sp.porcentaje_descuento_personalizado || 0;
  subproductCostoPersonalizadoManualEdited = Number(subproductCostoDescuentoPersonalizadoInput?.value) > 0;
  setSubproductFieldsEnabled(false);
  updateSubproductButtonStates();
}

function validateSubproductFields() {
  const name = subproductNameInput.value.trim();
  const detail = subproductDetailInput.value.trim();
  const cost = Number(subproductCostInput.value);
  const quantity = Number(subproductQuantityInput.value);
  if (!name) { showAdminMessage('El nombre del subproducto es obligatorio.', 'error', false, 'subproduct'); subproductNameInput.focus(); return false; }
  if (!detail) { showAdminMessage('El detalle del subproducto es obligatorio.', 'error', false, 'subproduct'); subproductDetailInput.focus(); return false; }
  if (!Number.isFinite(cost) || cost <= 0) { showAdminMessage('El costo debe ser mayor a 0.', 'error', false, 'subproduct'); subproductCostInput.focus(); return false; }
  if (!Number.isInteger(quantity) || quantity < 0) { showAdminMessage('La cantidad debe ser un entero >= 0.', 'error', false, 'subproduct'); subproductQuantityInput.focus(); return false; }
  if (subproductOfertaCheckbox.checked) {
    const porcentaje = Number(subproductPorcentajeDescuentoInput.value);
    if (!Number.isFinite(porcentaje) || porcentaje < 0 || porcentaje > 100) {
      showAdminMessage('El porcentaje de descuento debe estar entre 0 y 100.', 'error', false, 'subproduct');
      subproductPorcentajeDescuentoInput.focus();
      return false;
    }
  }
  if (subproductPersonalizadoCheckbox && subproductPersonalizadoCheckbox.checked) {
    const costoPersonalizado = Number(subproductCostoDescuentoPersonalizadoInput.value);
    if (!Number.isFinite(costoPersonalizado) || costoPersonalizado < 0) {
      showAdminMessage('El costo personalizado debe ser un número mayor o igual a 0.', 'error', false, 'subproduct');
      subproductCostoDescuentoPersonalizadoInput.focus();
      return false;
    }
  }
  // Imagen opcional: si se proporciona, validar que sea JPG/JPEG o data URI JPG
  const imageVal = subproductImageInput.value.trim();
  if (imageVal || uploadedSubproductImageDataUrl || currentSubproductImage) {
    if (!uploadedSubproductImageDataUrl && imageVal && !/\.jpe?g$/i.test(imageVal) && !/^data:image\/jpeg/i.test(imageVal)) {
      showAdminMessage('La ruta de imagen debe terminar en .jpg/.jpeg o ser un JPG cargado.', 'error', false, 'subproduct'); subproductImageInput.focus(); return false;
    }
  }
  return true;
}

async function createNewSubproduct(showSuccessMessage = true) {
  if (!validateSubproductFields()) return false;
  console.log('createNewSubproduct: adminCategorySelect=', adminCategorySelect.value, 'adminProductSelect=', adminProductSelect.value, 'productNameInput=', productNameInput.value);
  // Resolve product by select value or by current product input as a fallback
  const category = categories.find((c) => c.id === (adminCategorySelect.value || currentAdminCategoryId));
  const lookup = (adminProductSelect.value && adminProductSelect.value.trim() !== '') ? adminProductSelect.value : productNameInput.value.trim();
  if (!lookup) { showAdminMessage('Selecciona un producto para añadir subproductos.', 'error', false, 'subproduct'); return false; }
  const product = category?.products.find((p) => p.id === lookup || p.name === lookup);
  if (!product) { showAdminMessage('No se encontró el producto seleccionado en la categoría actual. Selecciona la categoría y el producto nuevamente.', 'error', false, 'subproduct'); console.error('createNewSubproduct: product not found, category:', category, 'lookup:', lookup); return false; }
  const cost = Number(subproductCostInput.value);
  const porcentajeDescuento = Number(subproductPorcentajeDescuentoInput.value) || 0;
  const porcentajeDescuentoPersonalizado = Number(subproductPorcentajeDescuentoPersonalizadoInput?.value) || 0;
  const ofertaSubproducto = subproductOfertaCheckbox.checked && porcentajeDescuento > 0;
  const costoPersonalizado = Number(subproductCostoDescuentoPersonalizadoInput?.value) || 0;
  const costoPersonalizadoValido = Number.isFinite(costoPersonalizado) && costoPersonalizado >= 0;
  let costoDescuentoPersonalizado = 0;
  if (subproductPersonalizadoCheckbox && subproductPersonalizadoCheckbox.checked && costoPersonalizadoValido) {
    costoDescuentoPersonalizado = costoPersonalizado * (1 - porcentajeDescuentoPersonalizado / 100);
  } else {
    costoDescuentoPersonalizado = 0;
  }
  const payload = {
    product_id: product.id,
    name: subproductNameInput.value.trim(),
    detail: subproductDetailInput.value.trim(),
    cost,
    quantity: Number(subproductQuantityInput.value),
    oferta_subproducto: ofertaSubproducto,
    porcentaje_descuento: porcentajeDescuento,
    costo_descuento: ofertaSubproducto ? cost * (1 - porcentajeDescuento / 100) : cost,
    costo_personalizado: costoPersonalizadoValido ? costoPersonalizado : 0,
    porcentaje_descuento_personalizado: porcentajeDescuentoPersonalizado,
    costo_descuento_personalizado: costoDescuentoPersonalizado,
    personalizado: subproductPersonalizadoCheckbox ? subproductPersonalizadoCheckbox.checked : false,
  };
  // include image if provided
  payload.image = uploadedSubproductImageDataUrl || subproductImageInput.value.trim() || currentSubproductImage;
  try {
    const { data, error } = await supabaseClient.from('subproducts').insert(payload).select().single();
    if (error) {
      console.error('createNewSubproduct error', error);
      showAdminMessage(`No se pudo crear el subproducto: ${error.message || JSON.stringify(error)}`, 'error', false, 'subproduct');
      return false;
    }
    // Update local subproducts in-memory to avoid a fetch
    try {
      const created = data;
      const newSp = {
        id: created.id,
        product_id: payload.product_id,
        name: payload.name,
        detail: payload.detail,
        cost: payload.cost,
        quantity: payload.quantity,
        image: payload.image,
        oferta_subproducto: payload.oferta_subproducto,
        porcentaje_descuento: payload.porcentaje_descuento,
        costo_descuento: payload.costo_descuento,
        costo_personalizado: payload.costo_personalizado,
        porcentaje_descuento_personalizado: payload.porcentaje_descuento_personalizado,
        costo_descuento_personalizado: payload.costo_descuento_personalizado,
        personalizado: payload.personalizado,
        subproduct_code: created.subproduct_code || undefined,
      };
      subproducts = subproducts || [];
      subproducts.push(newSp);
      populateAdminSubproducts();
      adminSubproductSelect.disabled = false;
      if (created.id) {
        adminSubproductSelect.value = created.id;
        loadAdminSubproductFieldsById(created.id);
      }
    } catch (e) {
      console.error('Error updating local subproducts after create:', e);
      try { await loadSubproductsForProduct(product.id); } catch (ee) { console.error(ee); }
    }
    const subproductCodeMessage = data?.subproduct_code ? ` Código generado: ${data.subproduct_code}.` : "";
    if (showSuccessMessage) showAdminMessage(`Subproducto creado correctamente.${subproductCodeMessage}`, 'success', true, 'subproduct');
    try { localStorage.setItem('catalogUpdated', String(Date.now())); } catch(e){}
    return true;
  } catch (err) {
    console.error('createNewSubproduct unexpected error', err);
    showAdminMessage('Error inesperado al crear el subproducto.', 'error', false, 'subproduct');
    return false;
  }
}

async function saveAdminSubproduct(showSuccessMessage = true) {
  if (!validateSubproductFields()) return false;
  if (!currentSubproductId) return false;
  const cost = Number(subproductCostInput.value);
  const porcentajeDescuento = Number(subproductPorcentajeDescuentoInput.value) || 0;
  const ofertaSubproducto = subproductOfertaCheckbox.checked && porcentajeDescuento > 0;
  const porcentajeDescuentoPersonalizado = Number(subproductPorcentajeDescuentoPersonalizadoInput?.value) || 0;
  const costoPersonalizado = Number(subproductCostoDescuentoPersonalizadoInput?.value) || 0;
  const costoPersonalizadoValido = Number.isFinite(costoPersonalizado) && costoPersonalizado >= 0;
  let costoDescuentoPersonalizado = 0;
  if (subproductPersonalizadoCheckbox && subproductPersonalizadoCheckbox.checked && costoPersonalizadoValido) {
    costoDescuentoPersonalizado = costoPersonalizado * (1 - porcentajeDescuentoPersonalizado / 100);
  } else {
    costoDescuentoPersonalizado = 0;
  }

  const updated = {
    name: subproductNameInput.value.trim(),
    detail: subproductDetailInput.value.trim(),
    cost,
    quantity: Number(subproductQuantityInput.value),
    oferta_subproducto: ofertaSubproducto,
    porcentaje_descuento: porcentajeDescuento,
    costo_descuento: ofertaSubproducto ? cost * (1 - porcentajeDescuento / 100) : cost,
    costo_personalizado: costoPersonalizadoValido ? costoPersonalizado : 0,
    porcentaje_descuento_personalizado: porcentajeDescuentoPersonalizado,
    costo_descuento_personalizado: costoDescuentoPersonalizado,
    personalizado: subproductPersonalizadoCheckbox ? subproductPersonalizadoCheckbox.checked : false,
  };
  updated.image = uploadedSubproductImageDataUrl || subproductImageInput.value.trim() || currentSubproductImage;
  try {
    const { data, error } = await supabaseClient.from('subproducts').update(updated).eq('id', currentSubproductId).select().single();
    if (error) {
      console.error('saveAdminSubproduct error', error);
      showAdminMessage(`No se pudo actualizar el subproducto: ${error.message || JSON.stringify(error)}`, 'error', false, 'subproduct');
      return false;
    }
    // Update local subproducts array to avoid reloading from server
    try {
      const updatedData = data;
      const idx = subproducts.findIndex(s => s.id === currentSubproductId);
      if (idx >= 0) {
        subproducts[idx] = {
          ...subproducts[idx],
          name: updatedData.name,
          detail: updatedData.detail,
          cost: Number(updatedData.cost),
          quantity: Number(updatedData.quantity),
          image: updatedData.image,
          oferta_subproducto: updatedData.oferta_subproducto,
          porcentaje_descuento: updatedData.porcentaje_descuento,
          costo_personalizado: updatedData.costo_personalizado,
          porcentaje_descuento_personalizado: updatedData.porcentaje_descuento_personalizado,
          costo_descuento_personalizado: updatedData.costo_descuento_personalizado,
          personalizado: updatedData.personalizado,
        };
      }
      populateAdminSubproducts();
      if (updatedData && updatedData.id) {
        adminSubproductSelect.value = updatedData.id;
        loadAdminSubproductFieldsById(updatedData.id);
      }
    } catch (e) {
      console.error('Error updating local subproducts after update:', e);
      const category = categories.find(c => c.id === adminCategorySelect.value);
      const product = category?.products.find(p => p.name === adminProductSelect.value);
      if (product) try { await loadSubproductsForProduct(product.id); } catch (ee) { console.error(ee); }
    }
    showAdminMessage('Subproducto actualizado correctamente.', 'success', true, 'subproduct');
    try { localStorage.setItem('catalogUpdated', String(Date.now())); } catch(e){}
    return true;
  } catch (err) {
    console.error('saveAdminSubproduct unexpected error', err);
    showAdminMessage('Error inesperado al actualizar el subproducto.', 'error', false, 'subproduct');
    return false;
  }
}

async function deleteAdminSubproduct() {
  const subId = adminSubproductSelect.value;
  if (!subId) { showAdminMessage('Selecciona un subproducto para eliminar.', 'error', false, 'subproduct'); return; }
  const sp = subproducts.find(s => s.id === subId);
  showAdminConfirmation(`¿Eliminar el subproducto "${sp?.name || subId}"?`, async () => {
    const { error } = await supabaseClient.from('subproducts').delete().eq('id', subId);
    if (error) { console.error('deleteAdminSubproduct error', error); showAdminMessage('No se pudo eliminar el subproducto.', 'error', false, 'subproduct'); return; }
    const category = categories.find(c => c.id === adminCategorySelect.value);
    const product = category?.products.find(p => p.name === adminProductSelect.value);
    if (product) await loadSubproductsForProduct(product.id);
    clearSubproductFields();
    if (newSubproductBtn) {
      newSubproductBtn.disabled = false;
      newSubproductBtn.classList.remove('disabled');
    }
    if (modifySubproductBtn) {
      modifySubproductBtn.disabled = true;
      modifySubproductBtn.classList.add('disabled');
    }
    updateSubproductButtonStates();
    showAdminMessage('Subproducto eliminado correctamente.', 'success', true, 'subproduct');
  }, () => { showAdminMessage('Eliminación cancelada.', 'info', true, 'subproduct'); });
}

/* ---------------- end subproducts ---------------- */

function validateAdminProductFields() {
  const name = productNameInput.value.trim();
  const detail = productDetailInput.value.trim();
  const cost = Number(productCostInput.value);
  const quantity = Number(productQuantityInput.value);
  const image = productImageInput.value.trim();

  if (!name) {
    showAdminMessage("El nombre del producto es obligatorio.", "error", false);
    productNameInput.focus();
    return false;
  }
  if (!detail) {
    showAdminMessage("El detalle es obligatorio.", "error", false);
    productDetailInput.focus();
    return false;
  }
  if (!Number.isFinite(cost) || cost <= 0) {
    showAdminMessage("El costo debe ser un nÃºmero mayor a 0.", "error", false);
    productCostInput.focus();
    return false;
  }
  if (!Number.isInteger(quantity) || quantity < 0) {
    showAdminMessage("La cantidad debe ser un nÃºmero entero mayor o igual a 0.", "error", false);
    productQuantityInput.focus();
    return false;
  }
  if (productPersonalizadoCheckbox && productPersonalizadoCheckbox.checked) {
    const costoPersonalizado = Number(productCostoDescuentoPersonalizadoInput.value);
    if (!Number.isFinite(costoPersonalizado) || costoPersonalizado < 0) {
      showAdminMessage('El costo personalizado debe ser un número mayor o igual a 0.', 'error', false);
      productCostoDescuentoPersonalizadoInput.focus();
      return false;
    }
  }
  // Imagen opcional: si se proporciona, validar que sea JPG/JPEG o data URI JPG
  if (image || uploadedProductImageDataUrl || currentProductImage) {
    if (!uploadedProductImageDataUrl && image && !/\.jpe?g$/i.test(image) && !/^data:image\/jpeg/i.test(image)) {
      showAdminMessage("La ruta de imagen debe terminar en .jpg/.jpeg o ser un JPG cargado.", "error", false);
      productImageInput.focus();
      return false;
    }
  }
  return true;
}

async function createNewProduct() {
  if (!validateAdminProductFields()) return false;

  const categoryId = adminCategorySelect.value;
  const category = categories.find((item) => item.id === categoryId);
  if (!category) return false;

  const newName = productNameInput.value.trim();
  if (category.products.some((item) => item.name === newName)) {
    showAdminMessage("Ya existe un producto con ese nombre en la categoría.", "error", false);
    productNameInput.focus();
    return false;
  }

  const costoOriginal = Number(productCostInput.value);
  const porcentajeDescuento = Number(productPorcentajeDescuentoInput.value) || 0;
  const porcentajePersonalizado = Number(productPorcentajeDescuentoPersonalizadoInput?.value) || 0;
  const ofertaProducto = productOfertaCheckbox.checked && porcentajeDescuento > 0;
  const costoDescuento = ofertaProducto ? costoOriginal * (1 - porcentajeDescuento / 100) : costoOriginal;
  // Manual-only: if personalizado checked, use manual costo_descuento_personalizado when provided;
  // otherwise fallback to the regular costo_descuento
  const costoPersonalizado = Number(productCostoDescuentoPersonalizadoInput?.value) || 0;
  const costoPersonalizadoValido = Number.isFinite(costoPersonalizado) && costoPersonalizado >= 0;
  let costoDescuentoPersonalizado = 0;
  if (productPersonalizadoCheckbox && productPersonalizadoCheckbox.checked && costoPersonalizadoValido) {
    costoDescuentoPersonalizado = costoPersonalizado * (1 - porcentajePersonalizado / 100);
  } else {
    costoDescuentoPersonalizado = 0;
  }

  const newProduct = {
    name: newName,
    detail: productDetailInput.value.trim(),
    cost: costoOriginal,
    quantity: Number(productQuantityInput.value),
    inStock: Number(productQuantityInput.value) > 0,
    image: uploadedProductImageDataUrl || productImageInput.value.trim(),
    oferta_producto: ofertaProducto,
    porcentaje_descuento: porcentajeDescuento,
    costo_descuento: costoDescuento,
    costo_personalizado: costoPersonalizadoValido ? costoPersonalizado : 0,
    porcentaje_descuento_personalizado: porcentajePersonalizado,
    costo_descuento_personalizado: costoDescuentoPersonalizado,
    personalizado: productPersonalizadoCheckbox ? productPersonalizadoCheckbox.checked : false,
  };

  const { data, error } = await supabaseClient.from("products").insert({
    category_id: categoryId,
    name: newProduct.name,
    detail: newProduct.detail,
    cost: newProduct.cost,
    quantity: newProduct.quantity,
    image: newProduct.image,
    oferta_producto: newProduct.oferta_producto,
    porcentaje_descuento: newProduct.porcentaje_descuento,
    costo_descuento: newProduct.costo_descuento,
    costo_personalizado: newProduct.costo_personalizado,
    porcentaje_descuento_personalizado: newProduct.porcentaje_descuento_personalizado,
    costo_descuento_personalizado: newProduct.costo_descuento_personalizado,
    personalizado: newProduct.personalizado,
  }).select("id, product_code").single();
  console.log("createNewProduct: payload=", {
    category_id: categoryId,
    name: newProduct.name,
    detail: newProduct.detail,
    cost: newProduct.cost,
    quantity: newProduct.quantity,
    image: newProduct.image,
    oferta_producto: newProduct.oferta_producto,
    porcentaje_descuento: newProduct.porcentaje_descuento,
    costo_descuento: newProduct.costo_descuento,
  });
  if (error) {
    console.error("Create product error:", error);
    showAdminMessage(`No se pudo crear el producto: ${error.message || JSON.stringify(error)}`, "error", false);
    return false;
  }
  // Update local categories in-memory to avoid a full refresh
  try {
    const created = data;
    const cat = categories.find((c) => c.id === categoryId);
    const addedProduct = {
      id: created.id,
      name: newProduct.name,
      detail: newProduct.detail,
      cost: newProduct.cost,
      quantity: newProduct.quantity,
      image: newProduct.image,
      product_code: created.product_code || undefined,
      oferta_producto: newProduct.oferta_producto,
      porcentaje_descuento: newProduct.porcentaje_descuento,
      costo_descuento: newProduct.costo_descuento,
      costo_personalizado: newProduct.costo_personalizado,
      porcentaje_descuento_personalizado: newProduct.porcentaje_descuento_personalizado,
      costo_descuento_personalizado: newProduct.costo_descuento_personalizado,
      personalizado: newProduct.personalizado,
    };
    if (cat) {
      cat.products = cat.products || [];
      cat.products.push(addedProduct);
    }
    // Update product selector and load fields for the new product
    populateAdminProducts(categoryId, newProduct.name);
    if (adminProductSelect) {
      adminProductSelect.value = newProduct.name;
      loadAdminProductFields(categoryId, newProduct.name);
    }
  } catch (e) {
    console.error('Error updating local categories after create:', e);
    // fallback to refreshing categories
    try { await refreshAdminCategories(categoryId, newProduct.name); } catch (ee) { console.error(ee); }
  }

  const productCodeMessage = data?.product_code ? ` Código generado: ${data.product_code}.` : "";
  showAdminMessage(`Producto creado correctamente.${productCodeMessage}`, "success");
  // Notify other tabs/pages that catalog changed
  try {
    localStorage.setItem("catalogUpdated", String(Date.now()));
  } catch (e) {}
  // After creating, lock product fields except the product selector and enable New Product button
  setProductFieldsEnabled(false);
  lockProductCheckboxesAfterSave();
  if (adminProductSelect) adminProductSelect.disabled = false;
  if (newProductBtn) { newProductBtn.disabled = false; newProductBtn.classList.remove('disabled'); }
  // Disable modify button and exit edit mode
  if (modifyProductBtn) { modifyProductBtn.disabled = true; modifyProductBtn.classList.add('disabled'); }
  isEditingProduct = false;
  return true;
}

async function deleteAdminProduct() {
  const categoryId = adminCategorySelect.value;
  const productName = adminProductSelect.value;
  const category = categories.find((item) => item.id === categoryId);
  if (!category) return;

  showAdminConfirmation(
    `¿Eliminar el producto "${productName}" de la categorí­a "${category.name}"?`,
    async () => {
      const subSelected = adminSubproductSelect && adminSubproductSelect.value && adminSubproductSelect.value.trim() !== "";
      const proceedToDelete = async () => {
        const product = category.products.find((item) => item.name === productName);
        if (!product) return;
        const { error } = await supabaseClient.from("products").delete().eq("id", product.id);
        if (error) {
          showAdminMessage("No se pudo eliminar el producto.", "error", false);
          console.error(error);
          return;
        }
        // Refresh local categories and re-select the same category so the combo shows it
        await refreshAdminCategories(categoryId);
        // ensure category select shows the selected category
        try { setAdminCategorySelectValue(categoryId); } catch (e) {}
        // repopulate products for that category and clear product fields
        populateAdminProducts(categoryId);
        clearProductFields();
        if (deleteProductBtn) {
          deleteProductBtn.disabled = true;
        }
        updateDeleteProductButtonState();
        showAdminMessage("Producto eliminado correctamente.", "success");
      };

      if (subSelected) {
        showAdminConfirmation(
          "El producto seleccionado tiene un subproducto activo en el selector. Eliminar el producto también eliminará sus subproductos. ¿Confirmas eliminar el producto y sus subproductos?",
          async () => { await proceedToDelete(); },
          () => { showAdminMessage("Eliminación cancelada.", "info"); }
        );
      } else {
        await proceedToDelete();
      }
    },
    () => {
      showAdminMessage("Eliminación cancelada.", "info");
    }
  );
}

async function saveAdminProduct() {
  if (!validateAdminProductFields()) return false;

  const categoryId = adminCategorySelect.value;
  const selectedProductName = adminProductSelect.value;
  const category = categories.find((item) => item.id === categoryId);
  const product = category?.products.find((item) => item.name === selectedProductName);
  if (!product || !category) return false;

  const newName = productNameInput.value.trim();
  if (newName !== selectedProductName && category.products.some((item) => item.name === newName)) {
    showAdminMessage("Ya existe un producto con ese nombre en la categorÃ­a.", "error", false);
    productNameInput.focus();
    return false;
  }

  const costoOriginal = Number(productCostInput.value);
  const porcentajeDescuento = Number(productPorcentajeDescuentoInput.value) || 0;
  const porcentajePersonalizado = Number(productPorcentajeDescuentoPersonalizadoInput?.value) || 0;
  const ofertaProducto = productOfertaCheckbox.checked && porcentajeDescuento > 0;
  const costoDescuento = ofertaProducto ? costoOriginal * (1 - porcentajeDescuento / 100) : costoOriginal;
  const costoPersonalizado = Number(productCostoDescuentoPersonalizadoInput?.value) || 0;
  const costoPersonalizadoValido = Number.isFinite(costoPersonalizado) && costoPersonalizado >= 0;
  let costoDescuentoPersonalizado = 0;
  if (productPersonalizadoCheckbox && productPersonalizadoCheckbox.checked && costoPersonalizadoValido) {
    costoDescuentoPersonalizado = costoPersonalizado * (1 - porcentajePersonalizado / 100);
  } else {
    costoDescuentoPersonalizado = 0;
  }

  const updatedProduct = {
    name: newName,
    detail: productDetailInput.value.trim(),
    cost: costoOriginal,
    quantity: Number(productQuantityInput.value),
    image: uploadedProductImageDataUrl || productImageInput.value.trim() || currentProductImage,
    oferta_producto: ofertaProducto,
    porcentaje_descuento: porcentajeDescuento,
    costo_descuento: costoDescuento,
    costo_personalizado: costoPersonalizadoValido ? costoPersonalizado : 0,
    porcentaje_descuento_personalizado: porcentajePersonalizado,
    costo_descuento_personalizado: costoDescuentoPersonalizado,
    personalizado: productPersonalizadoCheckbox ? productPersonalizadoCheckbox.checked : false,
  };
  const { error } = await supabaseClient.from("products").update(updatedProduct).eq("id", product.id);
  console.log("saveAdminProduct: payload=", { id: product.id, ...updatedProduct });
  if (error) {
    console.error("Update product error:", error);
    showAdminMessage(`No se pudo actualizar el producto: ${error.message || JSON.stringify(error)}`, "error", false);
    return false;
  }
  // Update local categories in-memory for the edited product
  try {
    const cat = categories.find((c) => c.id === categoryId);
    if (cat && Array.isArray(cat.products)) {
      const idx = cat.products.findIndex((p) => p.id === product.id || p.name === selectedProductName);
      if (idx >= 0) {
        cat.products[idx] = {
          ...cat.products[idx],
          name: newName,
          detail: updatedProduct.detail,
          cost: updatedProduct.cost,
          quantity: updatedProduct.quantity,
          image: updatedProduct.image,
          oferta_producto: updatedProduct.oferta_producto,
          porcentaje_descuento: updatedProduct.porcentaje_descuento,
          costo_personalizado: updatedProduct.costo_personalizado,
          porcentaje_descuento_personalizado: updatedProduct.porcentaje_descuento_personalizado,
          costo_descuento_personalizado: updatedProduct.costo_descuento_personalizado,
          personalizado: updatedProduct.personalizado,
        };
      }
    }
    populateAdminProducts(categoryId, newName);
    if (adminProductSelect) {
      adminProductSelect.value = newName;
      loadAdminProductFields(categoryId, newName);
    }
  } catch (e) {
    console.error('Error updating local categories after update:', e);
    try { await refreshAdminCategories(categoryId, newName); } catch (ee) { console.error(ee); }
  }

  showAdminMessage("Producto actualizado correctamente.", "success");
  try {
    localStorage.setItem("catalogUpdated", String(Date.now()));
  } catch (e) {}
  // After updating, lock product fields except the product selector and enable New Product button
  setProductFieldsEnabled(false);
  lockProductCheckboxesAfterSave();
  if (adminProductSelect) adminProductSelect.disabled = false;
  if (newProductBtn) { newProductBtn.disabled = false; newProductBtn.classList.remove('disabled'); }
  // Disable modify button and exit edit mode
  if (modifyProductBtn) { modifyProductBtn.disabled = true; modifyProductBtn.classList.add('disabled'); }
  isEditingProduct = false;
  return true;
}

async function requireAdminSession() {
  const isAdminAuthenticated = sessionStorage.getItem("adminAuthenticated") === "true";
  if (!isAdminAuthenticated) {
    window.location.replace("login.html");
    return false;
  }

  const { data: { user }, error } = await supabaseClient.auth.getUser();
  if (error) {
    console.error("Error checking admin session:", error);
    sessionStorage.removeItem("adminAuthenticated");
    window.location.replace("login.html");
    return false;
  }
  if (!user) {
    sessionStorage.removeItem("adminAuthenticated");
    window.location.replace("login.html");
    return false;
  }
  await refreshAdminCategories();
  clearProductFields();
  setProductFieldsEnabled(false);
  return true;
}

adminCategorySelect.addEventListener("change", (event) => {
  currentAdminCategoryId = event.target.value;
  isNewProductMode = false;
  selectAdminCategory(currentAdminCategoryId, adminProductSelect.value?.trim() || null);
  updateAdminTabAvailability();
});

adminProductSelect.addEventListener("change", () => {
  isNewProductMode = false;
  const selectedProductName = adminProductSelect.value.trim();
  if (!selectedProductName) {
    clearProductFields();
    updateProductCheckboxState();
    if (newSubproductBtn) {
      newSubproductBtn.disabled = true;
      newSubproductBtn.classList.add('disabled');
    }
    updateSubproductButtonStates();
    updateAdminTabAvailability();
    return;
  }

  loadAdminProductFields(adminCategorySelect.value, selectedProductName);
  updateProductCheckboxState();
  if (newSubproductBtn) {
    newSubproductBtn.disabled = false;
    newSubproductBtn.classList.remove('disabled');
  }
  updateSubproductButtonStates();
  updateAdminTabAvailability();
});

productImageInput.addEventListener("input", () => {
  if (productImageInput.value.trim() && !productImageInput.value.startsWith("imagen cargada")) {
    uploadedProductImageDataUrl = "";
  }
  updateSaveProductButtonState();
  updateProductCheckboxState();
});

importImageBtn.addEventListener("click", () => {
  productImageFileInput.click();
});

productImageFileInput.addEventListener("change", () => {
  const file = productImageFileInput.files?.[0];
  if (!file) return;
  if (!file.type || !file.type.startsWith("image/jpeg")) {
    showAdminMessage("Solo se aceptan archivos JPG.", "error", false);
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    uploadedProductImageDataUrl = reader.result;
    productImageInput.value = file.name;
    showAdminMessage("Imagen JPG cargada y lista para guardar.", "success");
    updateSaveProductButtonState();
    updateResetButtonState();
    updateProductCheckboxState();
  };
  reader.onerror = () => {
    showAdminMessage("No se pudo leer el archivo JPG.", "error", false);
  };
  reader.readAsDataURL(file);
});

// Subproduct image import button opens file chooser
importSubImageBtn.addEventListener('click', () => {
  subproductImageFileInput.click();
});

subproductImageFileInput.addEventListener('change', () => {
  const file = subproductImageFileInput.files?.[0];
  if (!file) return;
  if (!file.type || !file.type.startsWith('image/jpeg')) {
    showAdminMessage('Solo se aceptan archivos JPG.', 'error', false);
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    uploadedSubproductImageDataUrl = reader.result;
    subproductImageInput.value = file.name;
    showAdminMessage('Imagen JPG del subproducto cargada y lista para guardar.', 'success', true, 'subproduct');
    updateSubproductButtonStates();
    updateSubproductCheckboxState();
  };
  reader.onerror = () => {
    showAdminMessage('No se pudo leer el archivo JPG.', 'error', false, 'subproduct');
  };
  reader.readAsDataURL(file);
});

// Update subproduct checkbox state when user types/pastes an image path
subproductImageInput.addEventListener('input', () => {
  if (subproductImageInput.value.trim() && !subproductImageInput.value.startsWith('imagen cargada')) {
    uploadedSubproductImageDataUrl = '';
  }
  updateSubproductCheckboxState();
  updateSubproductButtonStates();
});

productOfertaCheckbox.addEventListener("change", () => {
  productPorcentajeDescuentoInput.disabled = !productOfertaCheckbox.checked;
  if (!productOfertaCheckbox.checked) {
    productPorcentajeDescuentoInput.value = 0;
  }
  updateProductCheckboxState();
  updateProductOfferMode();
  updateSaveProductButtonState();
  updateModifyProductButtonState();
  updateNewProductButtonState();
  updateDeleteProductButtonState();
  updateResetButtonState();
});
if (productPersonalizadoCheckbox) {
  productPersonalizadoCheckbox.addEventListener("change", () => {
    const personalizadoChecked = productPersonalizadoCheckbox.checked;
    productCostoDescuentoPersonalizadoInput.disabled = !personalizadoChecked;
    if (productPorcentajeDescuentoPersonalizadoInput) {
      productPorcentajeDescuentoPersonalizadoInput.disabled = !personalizadoChecked;
      if (!personalizadoChecked) productPorcentajeDescuentoPersonalizadoInput.value = 0;
    }
    if (!personalizadoChecked) {
      productCostoDescuentoPersonalizadoInput.value = 0;
      productCostoPersonalizadoManualEdited = false;
    }
    updateSaveProductButtonState();
    updateModifyProductButtonState();
    updateNewProductButtonState();
  });
}
if (productCostoDescuentoPersonalizadoInput) {
  productCostoDescuentoPersonalizadoInput.addEventListener("input", () => {
    const costo = Number(productCostoDescuentoPersonalizadoInput.value) || 0;
    if (costo > 0 && productPersonalizadoCheckbox && !productPersonalizadoCheckbox.checked && !productPersonalizadoCheckbox.disabled) {
      productPersonalizadoCheckbox.checked = true;
      productCostoDescuentoPersonalizadoInput.disabled = false;
    }
    // Mark that the user manually edited the costo personalizado so porcentaje changes won't overwrite it
    productCostoPersonalizadoManualEdited = costo > 0;
    updateSaveProductButtonState();
  });
}
// When the porcentaje personalizado changes, update the costo personalizado accordingly
if (productPorcentajeDescuentoPersonalizadoInput) {
  productPorcentajeDescuentoPersonalizadoInput.addEventListener('input', () => {
    const porcentaje = Number(productPorcentajeDescuentoPersonalizadoInput.value) || 0;
    const costoOriginal = Number(productCostInput.value) || 0;
    const derived = costoOriginal * (1 - porcentaje / 100);
    // Only update costo personalizado from porcentaje if the user hasn't manually edited the costo
    if (!productCostoPersonalizadoManualEdited) {
      productCostoDescuentoPersonalizadoInput.value = porcentaje > 0 ? derived.toFixed(2) : '0.00';
    }
    if (porcentaje > 0 && productPersonalizadoCheckbox && !productPersonalizadoCheckbox.checked && !productPersonalizadoCheckbox.disabled) {
      productPersonalizadoCheckbox.checked = true;
      productPorcentajeDescuentoPersonalizadoInput.disabled = false;
      productCostoDescuentoPersonalizadoInput.disabled = false;
    }
    updateSaveProductButtonState();
  });
}
subproductOfertaCheckbox.addEventListener('change', () => {
  subproductPorcentajeDescuentoInput.disabled = !subproductOfertaCheckbox.checked;
  if (!subproductOfertaCheckbox.checked) {
    subproductPorcentajeDescuentoInput.value = 0;
  }
  updateSubproductCheckboxState();
  updateSubproductOfferMode();
  updateSubproductButtonStates();
});
if (subproductPersonalizadoCheckbox) {
  subproductPersonalizadoCheckbox.addEventListener('change', () => {
    const personalizadoChecked = subproductPersonalizadoCheckbox.checked;
    subproductCostoDescuentoPersonalizadoInput.disabled = !personalizadoChecked;
    if (subproductPorcentajeDescuentoPersonalizadoInput) {
      subproductPorcentajeDescuentoPersonalizadoInput.disabled = !personalizadoChecked;
      if (!personalizadoChecked) subproductPorcentajeDescuentoPersonalizadoInput.value = 0;
    }
    if (!personalizadoChecked) {
      subproductCostoDescuentoPersonalizadoInput.value = 0;
      subproductCostoPersonalizadoManualEdited = false;
    }
    updateSubproductButtonStates();
  });
}
if (subproductCostoDescuentoPersonalizadoInput) {
  subproductCostoDescuentoPersonalizadoInput.addEventListener('input', () => {
    const costo = Number(subproductCostoDescuentoPersonalizadoInput.value) || 0;
    if (costo > 0 && subproductPersonalizadoCheckbox && !subproductPersonalizadoCheckbox.checked && !subproductPersonalizadoCheckbox.disabled) {
      subproductPersonalizadoCheckbox.checked = true;
      subproductCostoDescuentoPersonalizadoInput.disabled = false;
    }
    // Mark manual edit so porcentaje changes won't overwrite
    subproductCostoPersonalizadoManualEdited = costo > 0;
    updateSubproductButtonStates();
  });
}
// When the porcentaje personalizado changes for subproduct, update the costo personalizado accordingly
if (subproductPorcentajeDescuentoPersonalizadoInput) {
  subproductPorcentajeDescuentoPersonalizadoInput.addEventListener('input', () => {
    const porcentaje = Number(subproductPorcentajeDescuentoPersonalizadoInput.value) || 0;
    const costoOriginal = Number(subproductCostInput.value) || 0;
    const derived = costoOriginal * (1 - porcentaje / 100);
    // Only update costo personalizado from porcentaje if user hasn't manually edited it
    if (!subproductCostoPersonalizadoManualEdited) {
      subproductCostoDescuentoPersonalizadoInput.value = porcentaje > 0 ? derived.toFixed(2) : '0.00';
    }
    if (porcentaje > 0 && subproductPersonalizadoCheckbox && !subproductPersonalizadoCheckbox.checked && !subproductPersonalizadoCheckbox.disabled) {
      subproductPersonalizadoCheckbox.checked = true;
      subproductPorcentajeDescuentoPersonalizadoInput.disabled = false;
      subproductCostoDescuentoPersonalizadoInput.disabled = false;
    }
    updateSubproductButtonStates();
  });
}
productPorcentajeDescuentoInput.addEventListener("input", () => {
  const porcentaje = Number(productPorcentajeDescuentoInput.value) || 0;
  if (porcentaje > 0 && !productOfertaCheckbox.checked && !productOfertaCheckbox.disabled) {
    productOfertaCheckbox.checked = true;
    updateProductCheckboxState();
    updateProductOfferMode();
  }
  updateSaveProductButtonState();
  updateResetButtonState();
});

subproductPorcentajeDescuentoInput.addEventListener('input', () => {
  const porcentaje = Number(subproductPorcentajeDescuentoInput.value) || 0;
  if (porcentaje > 0 && !subproductOfertaCheckbox.checked && !subproductOfertaCheckbox.disabled) {
    subproductOfertaCheckbox.checked = true;
    updateSubproductCheckboxState();
    updateSubproductOfferMode();
  }
  updateSubproductButtonStates();
  updateSubproductOfferMode();
});

subproductOfertaCheckbox.addEventListener('change', () => {
  updateSubproductButtonStates();
  updateSubproductOfferMode();
});

productNameInput.addEventListener("input", () => {
  updateSaveProductButtonState();
  updateDeleteProductButtonState();
  updateResetButtonState();
});
productDetailInput.addEventListener("input", () => {
  updateSaveProductButtonState();
  updateDeleteProductButtonState();
  updateResetButtonState();
});
productCostInput.addEventListener("input", () => {
  updateSaveProductButtonState();
  updateResetButtonState();
});
productQuantityInput.addEventListener("input", () => {
  updateSaveProductButtonState();
  updateResetButtonState();
});
if (newCategoryNameInput) {
  newCategoryNameInput.addEventListener("input", () => {
    updateCreateCategoryButtonState();
    updateResetCategoryButtonState();
  });
}
if (newCategoryDescriptionInput) {
  newCategoryDescriptionInput.addEventListener("input", () => {
    updateCreateCategoryButtonState();
    updateResetCategoryButtonState();
  });
}
adminProductSelect.addEventListener("change", () => {
  isNewProductMode = false;
  loadAdminProductFields(adminCategorySelect.value, adminProductSelect.value);
  updateDeleteProductButtonState();
  updateModifyProductButtonState();
  updateNewProductButtonState();
  if (newSubproductBtn) {
    newSubproductBtn.disabled = false;
    newSubproductBtn.classList.remove('disabled');
  }
  updateSubproductButtonStates();
  updateNewCategoryButtonState();
});

// Subproduct listeners
adminSubproductSelect.addEventListener('change', () => {
  const subId = adminSubproductSelect.value;
  if (!subId) {
    clearSubproductFields();
    return;
  }
  loadAdminSubproductFieldsById(subId);
  // After selecting a subproduct, keep the form locked and disable discount field until edit mode is entered
  setSubproductFieldsEnabled(false);
  if (subproductPorcentajeDescuentoInput) subproductPorcentajeDescuentoInput.disabled = true;
  if (deleteSubproductBtn) deleteSubproductBtn.disabled = false;
  // When a subproducto is selected, allow deleting the parent product as well
  if (deleteProductBtn) deleteProductBtn.disabled = false;
  if (saveSubproductBtn) saveSubproductBtn.disabled = true;
  if (newSubproductBtn) {
    newSubproductBtn.disabled = false;
    newSubproductBtn.classList.remove('disabled');
  }
  if (modifySubproductBtn) {
    modifySubproductBtn.disabled = false;
    modifySubproductBtn.classList.remove('disabled');
  }
  if (resetSubproductBtn) {
    resetSubproductBtn.disabled = true;
  }
  if (modifyProductBtn) {
    modifyProductBtn.disabled = false;
    modifyProductBtn.classList.remove('disabled');
  }
  // When a subproduct is selected, block product reset and cancel actions as required
  if (resetProductBtn) resetProductBtn.disabled = true;
  if (cancelProductBtn) cancelProductBtn.disabled = true;
  updateSubproductButtonStates();
});
subproductNameInput.addEventListener('input', updateSubproductButtonStates);
subproductDetailInput.addEventListener('input', updateSubproductButtonStates);
subproductCostInput.addEventListener('input', updateSubproductButtonStates);
subproductQuantityInput.addEventListener('input', updateSubproductButtonStates);

function bindAdminCodeSearchEvents() {
  const adminCodeSearchBtnEl = document.getElementById('adminCodeSearchBtn');
  const adminCodeSearchInputEl = document.getElementById('adminCodeSearchInput');
  console.log('bindAdminCodeSearchEvents', { adminCodeSearchBtnEl, adminCodeSearchInputEl });

  const runAdminSearch = () => {
    console.log('adminCodeSearch trigger');
    handleAdminCodeSearch().catch((error) => {
      console.error('handleAdminCodeSearch error', error);
      showAdminSearchMessage('Error al buscar el código.', 'error', false);
    });
  };

  if (adminCodeSearchBtnEl) {
    adminCodeSearchBtnEl.addEventListener('click', (event) => {
      event.preventDefault();
      runAdminSearch();
    });
    adminCodeSearchBtnEl.onclick = (event) => {
      event.preventDefault();
      runAdminSearch();
    };
  }

  if (adminCodeSearchInputEl) {
    adminCodeSearchInputEl.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        runAdminSearch();
      }
    });

    let adminCodeSearchTimeout = null;
    adminCodeSearchInputEl.addEventListener('input', (event) => {
      const val = (event.target.value || '').trim();
      if (!val) {
        clearAdminSearchResult();
        showAdminSearchMessage('', 'info', false);
        return;
      }
      window.clearTimeout(adminCodeSearchTimeout);
      adminCodeSearchTimeout = window.setTimeout(() => {
        runAdminSearch();
      }, 300);
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bindAdminCodeSearchEvents);
} else {
  bindAdminCodeSearchEvents();
}

modifySubproductBtn.addEventListener('click', (event) => {
  event.preventDefault();
  showAdminConfirmation('¿Deseas habilitar la edición del subproducto seleccionado?', () => {
    if (!adminSubproductSelect.value) { showAdminMessage('Selecciona primero un subproducto para modificar.', 'error', false, 'subproduct'); return; }
    // Enter explicit edit mode for subproduct and enable primary fields
    isEditingSubproduct = true;
    setSubproductFieldsEnabled(true);
    // Ensure highlighted fields are editable
    subproductNameInput.disabled = false;
    subproductDetailInput.disabled = false;
    subproductCostInput.disabled = false;
    subproductQuantityInput.disabled = false;
    subproductImageInput.disabled = false;
    try { importSubImageBtn.disabled = false; } catch (e) {}
    if (modifySubproductBtn) {
      modifySubproductBtn.disabled = true;
      modifySubproductBtn.classList.add('disabled');
    }
    if (newSubproductBtn) {
      newSubproductBtn.disabled = true;
      newSubproductBtn.classList.add('disabled');
    }
    if (deleteSubproductBtn) {
      deleteSubproductBtn.disabled = true;
      deleteSubproductBtn.classList.add('disabled');
    }
    isNewSubproductMode = false;
    updateSubproductButtonStates();
    showAdminMessage('Campos habilitados para modificar el subproducto.', 'success', true, 'subproduct');
  }, () => { showAdminMessage('Modificación cancelada.', 'info', true, 'subproduct'); });
});

saveSubproductBtn.addEventListener('click', (event) => {
  event.preventDefault();
  const action = isNewSubproductMode ? 'crear este subproducto' : 'guardar los cambios';
  showAdminConfirmation(`¿Deseas ${action}?`, async () => {
    const previousDisabledState = subproductOfertaCheckbox.disabled;
    subproductOfertaCheckbox.disabled = true;
    let ok = false;
    try {
      const noSubSelected = !adminSubproductSelect.value || adminSubproductSelect.value.trim() === '';
      if (isNewSubproductMode || noSubSelected) {
        ok = await createNewSubproduct(false);
      } else {
        ok = await saveAdminSubproduct(false);
      }
      if (ok) {
        // refresh subproducts list for the current product
        const category = categories.find(c => c.id === adminCategorySelect.value);
        const product = category?.products.find(p => p.name === adminProductSelect.value);
        if (product) await loadSubproductsForProduct(product.id);
        clearSubproductFields();
        isEditingSubproduct = false;
        const subproductWasNew = isNewSubproductMode || noSubSelected;
        isNewSubproductMode = false;
        adminSubproductSelect.disabled = false;
        if (saveSubproductBtn) saveSubproductBtn.disabled = true;
        if (modifySubproductBtn) {
          modifySubproductBtn.disabled = true;
          modifySubproductBtn.classList.add('disabled');
        }
        if (resetSubproductBtn) resetSubproductBtn.disabled = true;
        updateSubproductButtonStates();
        showAdminMessage(subproductWasNew ? 'Subproducto creado correctamente.' : 'Subproducto guardado correctamente.', 'success', true, 'subproduct');
      }
    } catch (err) {
      console.error('saveSubproductBtn error', err);
      showAdminMessage('Error inesperado al guardar subproducto.', 'error', false, 'subproduct');
    } finally {
      subproductOfertaCheckbox.disabled = previousDisabledState;
      updateSubproductCheckboxState();
      if (ok) lockSubproductFieldsAfterSave();
    }
  }, () => { showAdminMessage('Acción cancelada.', 'info', true, 'subproduct'); });
});

newSubproductBtn.addEventListener('click', (event) => {
  event.preventDefault();
  const categorySelected = adminCategorySelect.value.trim() !== "";
  const productSelected = adminProductSelect.value.trim() !== "";
  if (!categorySelected || !productSelected) {
    showAdminMessage('Selecciona categoría y producto antes de crear un subproducto.', 'error', false, 'subproduct');
    return;
  }
  showAdminConfirmation('¿Deseas iniciar un nuevo subproducto? Se borrarán los campos actuales.', () => {
    clearSubproductFields();
    isNewSubproductMode = true;
    setSubproductFieldsEnabled(true);
    if (adminSubproductSelect) {
      adminSubproductSelect.disabled = false;
      adminSubproductSelect.value = "";
    }
    if (newSubproductBtn) {
      newSubproductBtn.disabled = true;
      newSubproductBtn.classList.add('disabled');
    }
    deleteSubproductBtn.disabled = true;
    // If a new product was being created and user starts a new subproduct,
    // block all product fields, keep the product selector enabled, and
    // leave only the New Product button enabled among product buttons.
    if (isNewProductMode) {
      // Block product fields
      try { setProductFieldsEnabled(false); } catch (e) {}
      // Keep product selector usable
      if (adminProductSelect) adminProductSelect.disabled = false;
      // Ensure only newProductBtn is enabled
      try {
        isNewProductMode = false;
        if (newProductBtn) { newProductBtn.disabled = false; newProductBtn.classList.remove('disabled'); }
        if (saveProductBtn) saveProductBtn.disabled = true;
        if (modifyProductBtn) { modifyProductBtn.disabled = true; modifyProductBtn.classList.add('disabled'); }
        if (deleteProductBtn) { deleteProductBtn.disabled = true; deleteProductBtn.classList.add('disabled'); }
        if (resetProductBtn) resetProductBtn.disabled = true;
        if (cancelProductBtn) cancelProductBtn.disabled = true;
      } catch (e) {}
    }
  }, () => { showAdminMessage('Creación de nuevo subproducto cancelada.', 'info', true, 'subproduct'); });
});

if (cancelSubproductBtn) cancelSubproductBtn.addEventListener('click', (event) => {
  event.preventDefault();
  if (isNewSubproductMode || isEditingSubproduct) {
    const subproductSelected = adminSubproductSelect && adminSubproductSelect.value.trim() !== "";
    if (isEditingSubproduct && currentSubproductId) {
      loadAdminSubproductFieldsById(currentSubproductId);
    } else {
      clearSubproductFields(false);
    }
    isNewSubproductMode = false;
    isEditingSubproduct = false;
    if (adminSubproductSelect) adminSubproductSelect.disabled = false;
    if (newSubproductBtn) {
      newSubproductBtn.disabled = false;
      newSubproductBtn.classList.remove('disabled');
    }
    if (modifySubproductBtn) {
      modifySubproductBtn.disabled = !subproductSelected;
      if (modifySubproductBtn.disabled) modifySubproductBtn.classList.add('disabled'); else modifySubproductBtn.classList.remove('disabled');
    }
    if (deleteSubproductBtn) {
      deleteSubproductBtn.disabled = !subproductSelected;
      if (deleteSubproductBtn.disabled) deleteSubproductBtn.classList.add('disabled'); else deleteSubproductBtn.classList.remove('disabled');
    }
    if (saveSubproductBtn) saveSubproductBtn.disabled = true;
    updateSubproductButtonStates();
    updateSubproductCancelButtonState();
    showAdminMessage('Acción cancelada.', 'info', true, 'subproduct');
  }
});
// Ensure reset clears editing flag
resetSubproductBtn.addEventListener('click', () => { 
  clearSubproductFields(); 
  isNewSubproductMode = false; 
  isEditingSubproduct = false; 
  try { if (adminSubproductSelect) adminSubproductSelect.disabled = false; } catch(e) {}
  try { setSubproductFieldsEnabled(true); } catch(e) {}
  if (saveSubproductBtn) saveSubproductBtn.disabled = true;
  if (newSubproductBtn) {
    newSubproductBtn.disabled = true;
    newSubproductBtn.classList.add('disabled');
  }
  updateSubproductButtonStates();
  showAdminMessage('Subproducto limpio', 'success', true, 'subproduct');
});

deleteSubproductBtn.addEventListener('click', deleteAdminSubproduct);

modifyProductBtn.addEventListener("click", (event) => {
  event.preventDefault();
  showAdminConfirmation(
    "¿Deseas habilitar la edición del producto seleccionado?",
    () => {
      if (!adminProductSelect.value) {
        showAdminMessage("Selecciona primero un producto para modificar.", "error", false);
        return;
      }
      // Enter explicit edit mode so controls that are normally blocked for existing products are enabled
      isEditingProduct = true;
      setProductFieldsEnabled(true);
      // Force-enable the primary editable fields (those highlighted) to ensure they are editable
      productNameInput.disabled = false;
      productDetailInput.disabled = false;
      productCostInput.disabled = false;
      productQuantityInput.disabled = false;
      productImageInput.disabled = false;
      try { importImageBtn.disabled = false; } catch (e) {}
      updateProductOfferHint();
      isNewProductMode = false;
      updateSaveProductButtonState();
      // Disable modify/new/delete while in explicit edit mode to avoid conflicting actions
      if (modifyProductBtn) {
        modifyProductBtn.disabled = true;
        modifyProductBtn.classList.add('disabled');
      }
      if (newProductBtn) {
        newProductBtn.disabled = true;
        newProductBtn.classList.add('disabled');
      }
      if (deleteProductBtn) {
        deleteProductBtn.disabled = true;
        deleteProductBtn.classList.add('disabled');
      }
      updateDeleteProductButtonState();
      showAdminMessage("Campos habilitados para modificar el producto.", "success");
    },
    () => {
      showAdminMessage("Modificación cancelada.", "info", true);
    }
  );
});

saveProductBtn.addEventListener("click", async (event) => {
  event.preventDefault();
  if (warnProductOfferModeAttempt()) return;
  try {
    const noProductSelected = !adminProductSelect.value || adminProductSelect.value.trim() === "";
    const selectedCategoryId = adminCategorySelect.value;
    const selectedProductName = (isNewProductMode || noProductSelected) ? productNameInput.value.trim() : adminProductSelect.value;
    const ok = await saveProduct();
    if (ok) {
      await refreshAdminCategories(selectedCategoryId, selectedProductName);
      if (selectedCategoryId) {
        try { adminCategorySelect.value = selectedCategoryId; } catch(e) {}
        try { updateModifyCategoryButtonState(); } catch(e) {}
      }
      if (selectedProductName) {
        try {
          const exists = Array.from(adminProductSelect.options).some(o => (o.value || '').toString() === selectedProductName);
          if (!exists) {
            const opt = document.createElement('option');
            opt.value = selectedProductName;
            opt.textContent = selectedProductName;
            adminProductSelect.appendChild(opt);
          }
          adminProductSelect.value = selectedProductName;
          loadAdminProductFields(selectedCategoryId, selectedProductName);
        } catch(e) {}
      }
      isEditingProduct = false;
      updateProductOfferHint();
      adminProductSelect.disabled = false;
      setNewProductMode(false);
      updateNewProductButtonState();
      updateDeleteProductButtonState();
      updateModifyProductButtonState();
      lockProductCheckboxesAfterSave();
      if (newSubproductBtn) {
        newSubproductBtn.disabled = false;
        newSubproductBtn.classList.remove('disabled');
      }
      // Lock subproduct fields after saving a product, but keep selector active
      setSubproductFieldsEnabled(false);
      if (adminSubproductSelect) {
        adminSubproductSelect.disabled = false;
      }
      updateSubproductButtonStates();
    }
  } catch (err) {
    console.error("saveProductBtn: unexpected error", err);
    showAdminMessage("Error inesperado al guardar el producto.", "error", false);
  }
});
newProductBtn.addEventListener("click", (event) => {
  event.preventDefault();
  clearProductFields();
  setNewProductMode(true);
  setProductFieldsEnabled(true);
  adminProductSelect.disabled = true;
  deleteProductBtn.disabled = true;
  updateProductCheckboxState();
  try { productNameInput.focus(); } catch (e) {}
  // If user was creating a new subproducto and then starts a new product,
  // ensure subproducto fields are cleared and locked, and only New Subproduct button is enabled.
  if (isNewSubproductMode) {
    clearSubproductFields(false);
    isNewSubproductMode = false;
    if (adminSubproductSelect) {
      adminSubproductSelect.disabled = true;
      adminSubproductSelect.value = "";
    }
    if (newSubproductBtn) {
      newSubproductBtn.disabled = false;
      newSubproductBtn.classList.remove('disabled');
    }
    if (saveSubproductBtn) saveSubproductBtn.disabled = true;
    if (modifySubproductBtn) { modifySubproductBtn.disabled = true; modifySubproductBtn.classList.add('disabled'); }
    if (deleteSubproductBtn) { deleteSubproductBtn.disabled = true; deleteSubproductBtn.classList.add('disabled'); }
    if (resetSubproductBtn) resetSubproductBtn.disabled = true;
    updateSubproductButtonStates();
  }
});
deleteProductBtn.addEventListener("click", deleteAdminProduct);
if (cancelProductBtn) cancelProductBtn.addEventListener("click", (event) => {
  event.preventDefault();
  if (isNewProductMode || isEditingProduct) {
    const productSelected = adminProductSelect && adminProductSelect.value.trim() !== "";
    if (adminProductSelect && productSelected && !isNewProductMode) {
      loadAdminProductFields(adminCategorySelect.value, adminProductSelect.value);
    } else {
      clearProductFields();
      setNewProductMode(false);
      isEditingProduct = false;
      if (adminProductSelect) adminProductSelect.disabled = false;
      if (newProductBtn) {
        newProductBtn.disabled = false;
        newProductBtn.classList.remove("disabled");
      }
      updateProductCheckboxState();
      updateModifyProductButtonState();
      updateNewProductButtonState();
      updateDeleteProductButtonState();
      updateProductCancelButtonState();
    }
    showAdminMessage('Acción cancelada.', 'info');
  }
});
if (createCategoryBtn) createCategoryBtn.addEventListener("click", createNewCategory);
if (cancelCategoryBtn) cancelCategoryBtn.addEventListener("click", (event) => {
  event.preventDefault();
  const categoryActionCanBeCancelled = isNewCategoryMode || isEditingCategory || !cancelCategoryBtn.disabled;
  if (categoryActionCanBeCancelled) {
    clearCategoryFields();
    if (adminCategorySelect) {
      try { adminCategorySelect.disabled = false; } catch (e) {}
      try { adminCategorySelect.value = ""; } catch (e) {}
    }
    currentAdminCategoryId = null;
    const categorySelected = false;
    updateAdminTabAvailability();
    if (newCategoryBtn) {
      newCategoryBtn.disabled = false;
      newCategoryBtn.classList.remove("disabled");
    }
    if (modifyCategoryBtn) {
      modifyCategoryBtn.disabled = !categorySelected;
      if (modifyCategoryBtn.disabled) modifyCategoryBtn.classList.add("disabled"); else modifyCategoryBtn.classList.remove("disabled");
    }
    if (deleteCategoryBtn) {
      deleteCategoryBtn.disabled = !categorySelected;
      if (deleteCategoryBtn.disabled) deleteCategoryBtn.classList.add("disabled"); else deleteCategoryBtn.classList.remove("disabled");
    }
    if (createCategoryBtn) {
      createCategoryBtn.disabled = true;
      createCategoryBtn.classList.add("disabled");
    }
    updateCreateCategoryButtonState();
    updateModifyCategoryButtonState();
    updateDeleteCategoryButtonState();
    updateCategoryCancelButtonState();
    showAdminMessage('Acción cancelada.', 'info', true, 'category');
  }
});
if (resetCategoryBtn) resetCategoryBtn.addEventListener("click", () => {
  clearCategoryFields();
  if (resetCategoryBtn) resetCategoryBtn.disabled = true;
});
if (newCategoryBtn) newCategoryBtn.addEventListener("click", (event) => {
  event.preventDefault();
  clearCategoryFields();
  try { newCategoryNameInput.disabled = false; newCategoryDescriptionInput.disabled = false; } catch (e) {}
  isEditingCategory = false;
  editingCategoryId = null;
  if (adminCategorySelect) {
    try { adminCategorySelect.value = ""; } catch (e) {}
  }
  updateAdminTabAvailability();
  if (deleteCategoryBtn) deleteCategoryBtn.disabled = true;
  if (newCategoryBtn) {
    newCategoryBtn.disabled = true;
    newCategoryBtn.classList.add("disabled");
  }
  if (createCategoryBtn) {
    createCategoryBtn.disabled = false;
    createCategoryBtn.textContent = "Guardar categoría";
    createCategoryBtn.classList.remove("disabled");
  }
  isNewCategoryMode = true;
  isEditingCategory = false;
  if (newProductBtn) {
    newProductBtn.disabled = true;
    newProductBtn.classList.add("disabled");
  }
  updateModifyCategoryButtonState();
  updateCreateCategoryButtonState();
  updateResetCategoryButtonState();
  updateNewCategoryButtonState();
  updateProductCheckboxState();
  updateProductOfferMode();
  updateProductCancelButtonState();
  updateCategoryCancelButtonState();
  try { newCategoryNameInput.focus(); } catch (e) {}
});
if (modifyCategoryBtn) modifyCategoryBtn.addEventListener("click", (event) => {
  event.preventDefault();
  const cid = adminCategorySelect.value;
  if (!cid) {
    showAdminMessage("Selecciona primero una categoría para modificar.", "error", false);
    return;
  }
  const cat = categories.find((c) => c.id === cid);
  if (!cat) return;
  if (newCategoryNameInput) newCategoryNameInput.value = cat.name || "";
  if (newCategoryDescriptionInput) newCategoryDescriptionInput.value = cat.description || "";
  if (newCategoryNameInput) newCategoryNameInput.disabled = false;
  if (newCategoryDescriptionInput) newCategoryDescriptionInput.disabled = false;
  isEditingCategory = true;
  editingCategoryId = cid;
  if (newCategoryBtn) {
    newCategoryBtn.disabled = true;
    newCategoryBtn.classList.add("disabled");
  }
  if (deleteCategoryBtn) {
    deleteCategoryBtn.disabled = true;
  }
  if (createCategoryBtn) createCategoryBtn.textContent = "Guardar categoría";
  isNewCategoryMode = false;
  isEditingCategory = true;
  updateCreateCategoryButtonState();
  updateModifyCategoryButtonState();
  updateCategoryCancelButtonState();
});
deleteCategoryBtn.addEventListener("click", deleteAdminCategory);
resetProductBtn.addEventListener("click", () => {
  // Clear form but keep only the product selector enabled
  clearProductFields();
  // Ensure mode and flags are reset
  setNewProductMode(false);
  isEditingProduct = false;
  updateProductOfferHint();
  try { if (adminProductSelect) adminProductSelect.disabled = false; } catch (e) {}
  // All product fields remain disabled (clearProductFields already enforces this)
  updateNewProductButtonState();
  showAdminMessage('Producto limpio', 'success');
});

function normalizeSearchCode(code) {
  const out = (code || "").toString().trim().toUpperCase();
  console.log('normalizeSearchCode input=', code, 'normalized=', out);
  return out;
}

function escapeHtml(value) {
  if (value == null) return "";
  return value.toString().replace(/[&<>"']/g, (char) => {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[char];
  });
}

function findProductById(productId) {
  return categories.flatMap((category) => category.products || []).find((product) => String(product.id) === String(productId));
}

function findCategoryByProductId(productId) {
  return categories.find((category) => (category.products || []).some((product) => String(product.id) === String(productId)));
}

function createSearchResultPayload(category, product, subproduct = null) {
  const baseCost = Number(subproduct?.cost ?? product.cost ?? 0);
  const quantity = Number(subproduct?.quantity ?? product.quantity ?? 0);
  const inStock = quantity > 0;
  const offerActive = Boolean(subproduct ? subproduct.oferta_subproducto : product.oferta_producto);
  const offerPercent = Number(subproduct ? subproduct.porcentaje_descuento : product.porcentaje_descuento) || 0;
  const offerPrice = offerActive ? Number(subproduct ? subproduct.costo_descuento : product.costo_descuento) || baseCost : baseCost;
  const personalizedActive = Boolean(subproduct ? subproduct.personalizado : product.personalizado);
  const personalizedPercent = Number(subproduct ? subproduct.porcentaje_descuento_personalizado : product.porcentaje_descuento_personalizado) || 0;
  const personalizedCost = personalizedActive ? Number(subproduct ? subproduct.costo_descuento_personalizado : product.costo_descuento_personalizado) || baseCost : null;
  return {
    type: subproduct ? "subproduct" : "product",
    categoryName: category?.name || "Sin categoría",
    productName: product?.name || "",
    productCode: product?.product_code || "",
    subproductName: subproduct?.name || "",
    subproductCode: subproduct?.subproduct_code || "",
    code: subproduct ? subproduct.subproduct_code || "" : product.product_code || "",
    image: subproduct?.image || product?.image || "",
    cost: baseCost,
    quantity,
    inStock,
    offerActive,
    offerPercent,
    offerPrice,
    personalizedActive,
    personalizedPercent,
    personalizedCost,
    detail: product?.detail || "",
    subDetail: subproduct?.detail || "",
  };
}

function findLocalSearchResultsByCode(normalizedCode) {
  const results = [];
  console.log('findLocalSearchResultsByCode: categories length=', (categories || []).length, 'looking for=', normalizedCode);
  for (const category of categories) {
    for (const product of category.products || []) {
      try {
        const prodCode = product.product_code || '';
        if (prodCode && normalizeSearchCode(prodCode).startsWith(normalizedCode)) {
          results.push(createSearchResultPayload(category, product, null));
        }
      } catch (e) {
        console.warn('findLocalSearchResultsByCode: error normalizing product_code', e, product);
      }
      if (Array.isArray(product.subproducts)) {
        for (const subproduct of product.subproducts) {
          try {
            const subCode = subproduct.subproduct_code || '';
            if (subCode && normalizeSearchCode(subCode).startsWith(normalizedCode)) {
              results.push(createSearchResultPayload(category, product, subproduct));
            }
          } catch (e) {
            console.warn('findLocalSearchResultsByCode: error normalizing subproduct_code', e, subproduct);
          }
        }
      }
    }
  }
  return results;
}

function dedupeSearchResults(results) {
  const seen = new Set();
  const uniqueResults = [];
  for (const result of results) {
    const key = `${result.type}|${String(result.code || '').trim()}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueResults.push(result);
    }
  }
  return uniqueResults;
}

async function findSubproductsByCode(normalizedCode) {
  const results = [];
  const localSubproducts = (subproducts || []).filter((subproduct) =>
    subproduct.subproduct_code && normalizeSearchCode(subproduct.subproduct_code).startsWith(normalizedCode)
  );
  for (const localSubproduct of localSubproducts) {
    const product = findProductById(localSubproduct.product_id);
    const category = findCategoryByProductId(localSubproduct.product_id);
    if (product && category) {
      results.push(createSearchResultPayload(category, product, localSubproduct));
    }
  }

  console.log('findSubproductsByCode: querying supabase for subproduct_code prefix=', normalizedCode);
  const resp = await supabaseClient
    .from('subproducts')
    .select('id, product_id, name, detail, cost, quantity, image, oferta_subproducto, porcentaje_descuento, costo_descuento, costo_personalizado, porcentaje_descuento_personalizado, costo_descuento_personalizado, personalizado, subproduct_code')
    .ilike('subproduct_code', `${normalizedCode}%`)
    .limit(20);
  console.log('findSubproductsByCode: supabase prefix result', resp);
  if (resp.error || !resp.data || !Array.isArray(resp.data) || resp.data.length === 0) {
    return [];
  }

  const productIds = Array.from(new Set(resp.data.map((row) => row.product_id).filter(Boolean)));
  const productsMap = {};
  if (productIds.length > 0) {
    const prodsResp = await supabaseClient
      .from('products')
      .select('id, category_id, name, detail, cost, quantity, image, product_code, oferta_producto, porcentaje_descuento, costo_descuento, costo_personalizado, porcentaje_descuento_personalizado, costo_descuento_personalizado, personalizado')
      .in('id', productIds);
    if (prodsResp.data) {
      for (const prod of prodsResp.data) {
        productsMap[prod.id] = prod;
      }
    }
  }

  const categoryIds = Array.from(new Set(Object.values(productsMap).map((p) => p.category_id).filter(Boolean)));
  const categoriesMap = {};
  if (categoryIds.length > 0) {
    const catsResp = await supabaseClient
      .from('categories')
      .select('id, name, description')
      .in('id', categoryIds);
    if (catsResp.data) {
      for (const cat of catsResp.data) {
        categoriesMap[cat.id] = cat;
      }
    }
  }

  for (const data of resp.data) {
    const subproduct = {
      ...data,
      cost: Number(data.cost),
      quantity: Number(data.quantity),
      personalizado: Boolean(data.personalizado),
    };
    const product = productsMap[subproduct.product_id];
    const category = categoriesMap[product?.category_id] || null;
    if (product && category) {
      results.push(createSearchResultPayload(category, product, subproduct));
    }
  }
  return results;
}

async function findProductResultsByCodeInDB(normalizedCode) {
  console.log('findProductResultsByCodeInDB: querying supabase for product_code prefix=', normalizedCode);
  const resp = await supabaseClient
    .from('products')
    .select('id, category_id, name, detail, cost, quantity, image, product_code, oferta_producto, porcentaje_descuento, costo_descuento, costo_personalizado, porcentaje_descuento_personalizado, costo_descuento_personalizada, personalizado')
    .ilike('product_code', `${normalizedCode}%`)
    .limit(20);
  console.log('findProductResultsByCodeInDB: supabase prefix result', resp);
  if (resp.error || !resp.data || !Array.isArray(resp.data) || resp.data.length === 0) {
    return [];
  }

  const categoryIds = Array.from(new Set(resp.data.map((row) => row.category_id).filter(Boolean)));
  const categoriesMap = {};
  if (categoryIds.length > 0) {
    const catsResp = await supabaseClient
      .from('categories')
      .select('id, name, description')
      .in('id', categoryIds);
    if (catsResp.data) {
      for (const cat of catsResp.data) {
        categoriesMap[cat.id] = cat;
      }
    }
  }

  const results = [];
  for (const data of resp.data) {
    const product = {
      ...data,
      cost: Number(data.cost),
      quantity: Number(data.quantity),
      personalizado: Boolean(data.personalizado),
    };
    const category = categoriesMap[product.category_id] || null;
    if (category) {
      results.push(createSearchResultPayload(category, product, null));
    }
  }
  return results;
}

async function searchCatalogByCode(code) {
  const normalizedCode = normalizeSearchCode(code);
  if (!normalizedCode) return [];
  console.log('searchCatalogByCode: starting search for', normalizedCode);
  const localResults = findLocalSearchResultsByCode(normalizedCode);
  const [subResults, productResults] = await Promise.all([
    findSubproductsByCode(normalizedCode),
    findProductResultsByCodeInDB(normalizedCode),
  ]);
  return dedupeSearchResults([...localResults, ...subResults, ...productResults]);
}

function clearAdminSearchResult() {
  if (!adminCodeSearchResult) return;
  adminCodeSearchResult.classList.remove('show');
  adminCodeSearchResult.innerHTML = '';
}

function showAdminSearchMessage(message, type = 'info', autoHide = true) {
  if (!adminCodeSearchMessage) return;
  adminCodeSearchMessage.textContent = message;
  adminCodeSearchMessage.className = 'admin-message show ' + type;
  if (autoHide) {
    showAdminSearchMessage.timeoutId = showAdminSearchMessage.timeoutId || 0;
    window.clearTimeout(showAdminSearchMessage.timeoutId);
    showAdminSearchMessage.timeoutId = window.setTimeout(() => {
      if (adminCodeSearchMessage) {
        adminCodeSearchMessage.className = 'admin-message';
        adminCodeSearchMessage.textContent = '';
      }
    }, 4000);
  }
}

function renderAdminCodeSearchResults(results) {
  if (!adminCodeSearchResult) return;
  if (!Array.isArray(results)) {
    results = [results];
  }
  const cardsHtml = results.map((result) => {
    const imgSrc = escapeHtml(result.image || '');
    const isPersonalized = !!result.personalizedActive;
    const badgeHtml = isPersonalized ? `<span class="product-badge">Personalizado</span>` : '';

    const produtoCost = Number(result.cost || 0);
    const produtoPersonalCost = Number(result.personalizedCost || 0);

    const priceBlock = `
      <div class="product-price-block">
        <div class="product-normal-price">
          <span class="price-label">Precio normal</span>
          <strong>S/ ${produtoCost.toFixed(2)}</strong>
        </div>
        ${isPersonalized && produtoPersonalCost > 0 ? `
        <div class="product-personalized-price">
          <span class="price-label">PERSONALIZADO</span>
          <strong>S/ ${produtoPersonalCost.toFixed(2)}</strong>
        </div>` : ''}
      </div>`;

    const cardHtml = `
      <article class="product-card${isPersonalized ? ' product-personalized-card' : ''}">
        <div class="product-image-wrapper">
          ${badgeHtml}
          ${imgSrc ? `<img src="${imgSrc}" alt="${escapeHtml(result.subproductName || result.productName)}" />` : `<img src="https://via.placeholder.com/420x280.png?text=Producto" />`}
        </div>
        <div class="product-info-block">
          <h3 class="product-title">${escapeHtml(result.subproductName || result.productName)}</h3>
          <p class="product-description">${escapeHtml(result.subDetail || result.detail || '')}</p>
          ${priceBlock}
        </div>
      </article>`;

    const metaHtml = `
      <div class="admin-search-meta">
        <p><strong>Categoría:</strong> ${escapeHtml(result.categoryName || '')}</p>
        <p><strong>Producto:</strong> ${escapeHtml(result.productName || '')}</p>
        ${result.subproductName ? `<p><strong>Subproducto:</strong> ${escapeHtml(result.subproductName)}</p>` : ''}
        <p><strong>Código:</strong> ${escapeHtml(result.code || '')}</p>
        <p><strong>Stock:</strong> ${result.inStock ? `En stock (${result.quantity})` : 'Sin stock'}</p>
        <p><strong>Precio base:</strong> S/ ${produtoCost.toFixed(2)}</p>
        ${result.offerActive ? `<p><strong>Precio con oferta:</strong> S/ ${Number(result.offerPrice || produtoCost).toFixed(2)} (${Number(result.offerPercent||0)}% off)</p>` : ''}
        ${result.personalizedActive ? `<p><strong>Precio personalizado:</strong> S/ ${produtoPersonalCost.toFixed(2)}</p>` : ''}
      </div>`;

    return `<div class="admin-search-result-card">${cardHtml}${metaHtml}</div>`;
  }).join('');

  adminCodeSearchResult.innerHTML = cardsHtml;
  adminCodeSearchResult.classList.add('show');
}

async function handleAdminCodeSearch() {
  if (!adminCodeSearchInput) return;
  const code = adminCodeSearchInput.value.trim();
  console.log('handleAdminCodeSearch: started, code=', code);
  if (!code) {
    showAdminSearchMessage('Ingrese un código para buscar.', 'error', false);
    clearAdminSearchResult();
    return;
  }
  showAdminSearchMessage('Buscando código...', 'info', false);
  const result = await searchCatalogByCode(code);
  console.log('handleAdminCodeSearch: searchCatalogByCode result=', result);
  if (!result || result.length === 0) {
    showAdminSearchMessage('No se encontró ningún producto ni subproducto con ese código.', 'error', false);
    clearAdminSearchResult();
    return;
  }
  showAdminSearchMessage(`${result.length} resultado${result.length === 1 ? '' : 's'} encontrado${result.length === 1 ? '' : 's'}.`, 'success', true);
  renderAdminCodeSearchResults(result);
}

function updateAdminTabAvailability() {
  const categorySelected = adminCategorySelect?.value.trim() !== "";
  const productSelected = categorySelected && adminProductSelect?.value.trim() !== "";
  const tabButtons = Array.from(document.querySelectorAll('.tab-button'));

  tabButtons.forEach((button) => {
    const targetTab = button.getAttribute('data-tab');
    const isLocked = (targetTab === 'product' && !categorySelected) ||
      (targetTab === 'subproduct' && !productSelected);
    button.classList.toggle('locked', isLocked);
    button.setAttribute('aria-disabled', String(isLocked));
  });
}

function showLockedAdminTabMessage(targetTab) {
  if (targetTab === 'product') {
    showAdminMessage('Selecciona primero una categoría para administrar sus productos.', 'info', true, 'category');
    return;
  }
  if (targetTab === 'subproduct') {
    showAdminMessage('Selecciona primero un producto para administrar sus subproductos.', 'info', true, 'product');
  }
}

function activateAdminTabs() {
  const tabButtons = Array.from(document.querySelectorAll('.tab-button'));
  const tabPanels = Array.from(document.querySelectorAll('.tab-panel'));

  updateAdminTabAvailability();

  tabButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const targetTab = button.getAttribute('data-tab');
      if (!targetTab) return;
      const categorySelected = adminCategorySelect?.value.trim() !== "";
      const productSelected = categorySelected && adminProductSelect?.value.trim() !== "";
      const isLocked = (targetTab === 'product' && !categorySelected) ||
        (targetTab === 'subproduct' && !productSelected);
      if (isLocked) {
        showLockedAdminTabMessage(targetTab);
        return;
      }

      tabButtons.forEach((btn) => {
        const isActive = btn === button;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });

      tabPanels.forEach((panel) => {
        panel.classList.toggle('active', panel.getAttribute('data-tab-panel') === targetTab);
      });
    });
  });
}

activateAdminTabs();

requireAdminSession();
