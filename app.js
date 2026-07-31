/**
 * Alimentación Sana - Método SET
 * Lógica interactiva de la SPA y soporte PWA Offline.
 */

document.addEventListener("DOMContentLoaded", () => {
  // Self-run Phase 0 integrity checks
  const schemaErrors = validateSchemaIntegrity();
  if (schemaErrors.length > 0) {
    console.error("❌ Errores de esquema detectados en data.js:", schemaErrors);
  } else {
    console.log("✅ Validación de esquema data.js exitosa.");
  }

  // Register PWA Service Worker
  registerServiceWorker();

  // Initialize UI components
  initTabs();
  initSubTabs();
  initCalendar();
  initRecipes();
  initShoppingList();
  initPrinciples();
  initStages();
  initSearch();
  initGlosario();
  initSpecialPlans();
  initPWAInstall();
  initModal();
});

/**
 * ==========================================================================
 * FASE 0: VALIDACIÓN DE ESQUEMA DE DATOS (INTEGRIDAD SEMÁNTICA)
 * ==========================================================================
 */
function validateSchemaIntegrity() {
  const errors = [];
  if (typeof DATA === "undefined") {
    errors.push("La variable global DATA no está definida.");
    return errors;
  }

  const alimentos = DATA.alimentos || [];
  alimentos.forEach((a, i) => {
    const nombre = a.nombre || `alimento_indice_${i}`;
    
    // Check accents or special characters in keys
    Object.keys(a).forEach(key => {
      if (!/^[a-zA-Z0-9_]+$/.test(key)) {
        errors.push(`Alimento '${nombre}': la clave '${key}' contiene caracteres inválidos o acentos. Usar sólo claves en español sin acentos.`);
      }
    });

    // strict semantic rule for desdeEtapa based on estado
    if (a.estado === "segun-etapa") {
      if (a.desdeEtapa === undefined || a.desdeEtapa === null) {
        errors.push(`Alimento '${nombre}': estado es 'segun-etapa' pero falta 'desdeEtapa'.`);
      } else if (typeof a.desdeEtapa !== "number" || a.desdeEtapa < 1 || a.desdeEtapa > 6) {
        errors.push(`Alimento '${nombre}': 'desdeEtapa' debe ser un número entero entre 1 y 6. Valor actual: ${a.desdeEtapa}.`);
      }
    } else {
      if (a.desdeEtapa !== undefined && a.desdeEtapa !== null) {
        errors.push(`Alimento '${nombre}': estado es '${a.estado}' pero se incluyó 'desdeEtapa' (${a.desdeEtapa}). Éste campo sólo debe existir en alimentos con estado 'segun-etapa'.`);
      }
    }
  });

  const glosario = DATA.glosario || [];
  const ids = new Set();
  const recetasBaseIds = new Set((DATA.recetasBase || []).map(r => r.id));
  
  glosario.forEach((item, i) => {
    const term = item.termino || `glosario_indice_${i}`;
    
    // Check keys spelling
    Object.keys(item).forEach(key => {
      if (!/^[a-zA-Z0-9_]+$/.test(key)) {
        errors.push(`Glosario '${term}': la clave '${key}' contiene caracteres inválidos o acentos.`);
      }
    });

    if (!item.id || !item.termino || !item.aliases || !item.categoria || !item.definicion) {
      errors.push(`Glosario '${term}': faltan claves requeridas (id, termino, aliases, categoria, definicion).`);
      return;
    }

    if (ids.has(item.id)) {
      errors.push(`Glosario '${term}': el ID '${item.id}' está duplicado.`);
    }
    ids.add(item.id);

    if (!["concepto", "preparacion", "tecnica", "ingrediente"].includes(item.categoria)) {
      errors.push(`Glosario '${term}': la categoría '${item.categoria}' es inválida.`);
    }

    if (item.verMas) {
      const { tipo, ref } = item.verMas;
      if (!tipo || ref === undefined) {
        errors.push(`Glosario '${term}': 'verMas' debe contener 'tipo' y 'ref'.`);
      } else {
        if (tipo === "receta") {
          if (!recetasBaseIds.has(ref)) {
            errors.push(`Glosario '${term}': 'verMas' hace referencia a una receta inexistente con ID '${ref}'.`);
          }
        } else if (tipo === "etapa") {
          if (typeof ref !== "number" || ref < 1 || ref > 6) {
            errors.push(`Glosario '${term}': 'verMas' hace referencia a una etapa inválida (${ref}). Debe ser un entero 1-6.`);
          }
        } else {
          errors.push(`Glosario '${term}': 'verMas.tipo' debe ser 'receta' o 'etapa', valor actual: '${tipo}'.`);
        }
      }
    }
  });

  return errors;
}

/**
 * ==========================================================================
 * REGISTRO DEL SERVICE WORKER (SOPORTE OFFLINE)
 * ==========================================================================
 */
function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./sw.js")
        .then(reg => console.log("Service Worker registrado con éxito. Scope:", reg.scope))
        .catch(err => console.error("Fallo al registrar el Service Worker:", err));
    });
  }
}

/**
 * ==========================================================================
 * NAVEGACIÓN Y CAMBIO DE PESTAÑAS (TABS & SUBTABS)
 * ==========================================================================
 */
function initTabs() {
  const tabs = document.querySelectorAll(".nav-btn, .mobile-nav-btn");
  
  tabs.forEach(btn => {
    btn.addEventListener("click", () => {
      const targetTab = btn.getAttribute("data-tab");
      
      // Update active navigation buttons (both top desktop and bottom mobile navs)
      document.querySelectorAll("[data-tab]").forEach(el => {
        if (el.getAttribute("data-tab") === targetTab) {
          el.classList.add("active");
        } else {
          el.classList.remove("active");
        }
      });
      
      // Switch active tab content
      document.querySelectorAll(".tab-content").forEach(section => {
        if (section.id === targetTab) {
          section.classList.add("active");
        } else {
          section.classList.remove("active");
        }
      });

      // Scroll to top on view change
      window.scrollTo(0, 0);
    });
  });
}

function initSubTabs() {
  const subnavBtns = document.querySelectorAll(".sub-nav-btn");
  
  subnavBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const parentTab = btn.closest(".tab-content").id;
      const targetSubTab = btn.getAttribute("data-subtab");
      
      // Update buttons inside this specific tab
      document.querySelectorAll(`#${parentTab} .sub-nav-btn`).forEach(el => {
        el.classList.remove("active");
      });
      btn.classList.add("active");
      
      // Switch sub-tab contents
      document.querySelectorAll(`#${parentTab} .subtab-content`).forEach(content => {
        if (content.id === targetSubTab) {
          content.classList.add("active");
        } else {
          content.classList.remove("active");
        }
      });
    });
  });
}

/**
 * ==========================================================================
 * CALENDARIO 21 DÍAS (REINICIO)
 * ==========================================================================
 */
function initCalendar() {
  const gridSemana1 = document.getElementById("grid-semana-1");
  const gridSemana2 = document.getElementById("grid-semana-2");
  const gridSemana3 = document.getElementById("grid-semana-3");
  
  if (!gridSemana1 || !DATA || !DATA.reinicio21 || !DATA.reinicio21.dias) return;

  const dias = DATA.reinicio21.dias;
  
  dias.forEach(d => {
    const dayBtn = document.createElement("button");
    dayBtn.className = "day-card-btn";
    dayBtn.innerHTML = `Día ${d.dia} <span class="btn-subtitle">Semana ${d.semana}</span>`;
    
    // Check if this day is marked completed in localStorage
    if (localStorage.getItem(`day-${d.dia}-completed`) === "true") {
      dayBtn.classList.add("completed");
    }

    dayBtn.addEventListener("click", () => {
      openDayDetailModal(d);
    });
    
    // Append to corresponding week grid
    if (d.semana === 1) gridSemana1.appendChild(dayBtn);
    else if (d.semana === 2) gridSemana2.appendChild(dayBtn);
    else if (d.semana === 3) gridSemana3.appendChild(dayBtn);
  });
}

function openDayDetailModal(d) {
  const isCompleted = localStorage.getItem(`day-${d.dia}-completed`) === "true";
  
  const modalContent = `
    <div class="modal-day-body">
      <div class="modal-day-header-section">
        <h2 class="modal-day-title">Menú - Día ${d.dia}</h2>
        <p class="semana-desc">Semana ${d.semana} · Plan SET</p>
        
        <button id="day-complete-toggle" class="modal-day-completed-btn">
          <input type="checkbox" class="shopping-checkbox" id="modal-day-check" ${isCompleted ? "checked" : ""}>
          <label class="shopping-label" for="modal-day-check">Marcar Día ${d.dia} como completado</label>
        </button>
      </div>

      <div class="modal-meal-box">
        <h4>🍳 Desayuno</h4>
        <span class="meal-ingredients">${d.desayuno.ingredientes.join(" · ")}</span>
        <p class="meal-prep">${d.desayuno.preparacion}</p>
      </div>

      <div class="modal-meal-box">
        <h4>🍲 Almuerzo</h4>
        <span class="meal-ingredients">${d.almuerzo.ingredientes.join(" · ")}</span>
        <p class="meal-prep">${d.almuerzo.preparacion}</p>
      </div>

      <div class="modal-meal-box">
        <h4>🍽️ Cena</h4>
        <span class="meal-ingredients">${d.cena.ingredientes.join(" · ")}</span>
        <p class="meal-prep">${d.cena.preparacion}</p>
      </div>

      <div class="modal-quick-box">
        <h4>⚡ Modo Caótico / Rápido</h4>
        <p>${d.opcionRapida}</p>
      </div>

      ${d.basesRequeridas && d.basesRequeridas.length > 0 ? `
        <div class="modal-bases-box">
          <h4>🛡️ Preparaciones Base Requeridas:</h4>
          <div class="base-links-list">
            ${d.basesRequeridas.map(baseId => {
              const baseRecipe = DATA.recetasBase.find(r => r.id === baseId);
              const baseName = baseRecipe ? baseRecipe.nombre : baseId;
              return `<button class="base-link-item" data-recipe-id="${baseId}">${baseName} ➔</button>`;
            }).join("")}
          </div>
        </div>
      ` : ""}
    </div>
  `;

  showModal(`Día ${d.dia} - Menú completo`, modalContent);

  // Hook completed toggler
  const checkToggle = document.getElementById("day-complete-toggle");
  const checkInput = document.getElementById("modal-day-check");
  
  const handleToggle = (e) => {
    e.preventDefault();
    const currentVal = localStorage.getItem(`day-${d.dia}-completed`) === "true";
    const newVal = !currentVal;
    localStorage.setItem(`day-${d.dia}-completed`, newVal);
    checkInput.checked = newVal;
    
    // Update grid cell
    const dayCells = document.querySelectorAll(".day-card-btn");
    dayCells.forEach(cell => {
      if (cell.textContent.includes(`Día ${d.dia}`)) {
        if (newVal) cell.classList.add("completed");
        else cell.classList.remove("completed");
      }
    });
  };

  if (checkToggle) checkToggle.addEventListener("click", handleToggle);

  // Hook base recipe links inside day detail
  const baseLinks = document.querySelectorAll(".base-link-item");
  baseLinks.forEach(lnk => {
    lnk.addEventListener("click", () => {
      const baseId = lnk.getAttribute("data-recipe-id");
      const baseRecipe = DATA.recetasBase.find(r => r.id === baseId);
      if (baseRecipe) {
        // Transition to recipe modal
        openRecipeDetailModal(baseRecipe);
      }
    });
  });
}

/**
 * ==========================================================================
 * PREPARACIONES BASE (RECETAS TERAPÉUTICAS)
 * ==========================================================================
 */
function initRecipes() {
  const container = document.getElementById("recipes-base-container");
  if (!container || !DATA || !DATA.recetasBase) return;

  DATA.recetasBase.forEach(recipe => {
    const card = document.createElement("div");
    card.className = "recipe-card";
    card.innerHTML = `
      <div class="recipe-img-container">
        <span class="recipe-badge">Base Terapéutica</span>
        <img src="${recipe.imagen}" alt="${recipe.nombre}" class="recipe-img" loading="lazy">
      </div>
      <div class="recipe-info">
        <h3>${recipe.nombre}</h3>
        <p class="recipe-summary">Objetivo: ${recipe.nombre === "Caldo de huesos restaurador" ? "Gelificar al enfriar (extraer colágeno)." : recipe.nombre === "Manteca clarificada (Ghee)" ? "Separar la grasa pura, eliminando lactosa y caseína." : "Sembrar bacterias probióticas (microbiota)."}</p>
        <div class="recipe-meta">
          <span>⏱️ ${recipe.tiempos.coccion || recipe.tiempos.prep}</span>
          <span>🧪 Regla: ${recipe.senalesDeListo ? "Chequear listo" : "Seguir pasos"}</span>
        </div>
        <button class="recipe-action-btn" data-id="${recipe.id}">Ver Receta Completa</button>
      </div>
    `;

    card.querySelector(".recipe-action-btn").addEventListener("click", () => {
      openRecipeDetailModal(recipe);
    });

    container.appendChild(card);
  });
}

function openRecipeDetailModal(recipe) {
  // Generate checklist with persistent state
  const checklistHtml = recipe.ingredientes.map((ing, idx) => {
    const key = `recipe-${recipe.id}-ing-${idx}`;
    const checked = localStorage.getItem(key) === "true" ? "checked" : "";
    return `
      <div class="shopping-item">
        <input type="checkbox" class="shopping-checkbox" id="${key}" ${checked}>
        <label class="shopping-label" for="${key}">${ing.item} <small class="text-secondary">(${ing.cantidad})</small></label>
      </div>
    `;
  }).join("");

  const modalContent = `
    <div class="modal-recipe-body">
      <img src="${recipe.imagen}" alt="${recipe.nombre}" class="modal-recipe-banner">
      
      <div class="modal-recipe-meta">
        <div class="meta-item">
          <span class="meta-label">Preparación</span>
          <span class="meta-val">${recipe.tiempos.prep}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Cocción</span>
          <span class="meta-val">${recipe.tiempos.coccion}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Rinde</span>
          <span class="meta-val">${recipe.tiempos.total || "Lote"}</span>
        </div>
      </div>

      <div class="recipe-section-box">
        <h4 class="recipe-section-title">Ingredientes (Checklist de preparación)</h4>
        <div class="ingredients-checklist">
          ${checklistHtml}
        </div>
      </div>

      <div class="recipe-section-box">
        <h4 class="recipe-section-title">Utensilios requeridos</h4>
        <ul class="stage-foods-list">
          ${recipe.utensilios.map(u => `<li>${u}</li>`).join("")}
        </ul>
      </div>

      <div class="recipe-section-box">
        <h4 class="recipe-section-title">Protocolo Paso a Paso</h4>
        <div class="steps-list">
          ${recipe.pasos.map(p => `
            <div class="step-item">
              <span class="step-num">${p.n}</span>
              <span class="step-text">${p.texto}</span>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="recipe-section-box">
        <h4 class="recipe-section-title">⚠️ Errores comunes a evitar</h4>
        <ul class="tips-list">
          ${recipe.erroresComunes.map(err => `<li>${err}</li>`).join("")}
        </ul>
      </div>

      <div class="recipe-section-box">
        <h4 class="recipe-section-title">✅ Señales de que está listo</h4>
        <ul class="stage-foods-list">
          ${recipe.senalesDeListo.map(sig => `<li>${sig}</li>`).join("")}
        </ul>
      </div>
    </div>
  `;

  showModal(recipe.nombre, modalContent);

  // Hook checklist state savers
  recipe.ingredientes.forEach((_, idx) => {
    const key = `recipe-${recipe.id}-ing-${idx}`;
    const chk = document.getElementById(key);
    if (chk) {
      chk.addEventListener("change", () => {
        localStorage.setItem(key, chk.checked);
      });
    }
  });
}

/**
 * ==========================================================================
 * LISTA DE COMPRAS SEMANAL (CHECKLIST CON LOCALSTORAGE)
 * ==========================================================================
 */
function initShoppingList() {
  const tabBtns = document.querySelectorAll(".compras-tab-btn");
  
  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const targetCompras = btn.getAttribute("data-compras");
      
      // Update tab active button
      document.querySelectorAll(".compras-tab-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      
      // Switch active list
      document.querySelectorAll(".compras-list-content").forEach(list => {
        if (list.id === targetCompras) {
          list.classList.add("active");
        } else {
          list.classList.remove("active");
        }
      });
    });
  });

  // Render list items dynamically from DATA
  renderWeeklyShopping("compras-sem1", 1);
  renderWeeklyShopping("compras-sem2", 2);
  renderWeeklyShopping("compras-sem3", 3);
}

function renderWeeklyShopping(listId, weekNum) {
  // Shopping list lists items compiled specifically from our PDFs
  const listsData = {
    1: {
      proteinas: ["Carne de res (osobuco, garrón, asado tira, carne picada)", "Pollo entero, alas o carcasas de pollo", "Huesos vacunos con cartílago", "Pescado blanco (merluza o lenguado)"],
      verduras: ["Calabaza / Zapallo criollo", "Zanahoria mediana", "Zucchini o calabacín", "Puerro", "Cebolla", "Ajo"],
      bases: ["Vinagre de manzana (sin pasteurizar)", "Sal marina sin refinar (sin yodo)", "Manteca de pastura sin sal (para ghee)"]
    },
    2: {
      proteinas: ["Pollo desmenuzado / Muslos", "Carne picada de res para guisos", "Yemas de huevo de campo", "Pescado blanco fresco"],
      verduras: ["Espinaca fresca", "Calabaza para puré", "Brócoli (usar sólo floretes)", "Zucchini", "Cebolla y zanahorias"],
      bases: ["Manteca clarificada (ghee)", "Líquido de chucrut (fermentado)", "Sal marina"]
    },
    3: {
      proteinas: ["Carne picada para hamburguesas", "Pollo entero o desmenuzado", "Filetes de pescado blanco", "Huevos completos (clara + yema)"],
      verduras: ["Zucchini en cubos", "Espinaca", "Zanahoria cocida", "Hojas de repollo (para chucrut)"],
      bases: ["Frutos secos activados (almendras/nueces)", "Chucrut casero sólido", "Caldo de huesos", "Miel cruda de abejas"]
    }
  };

  const weekData = listsData[weekNum];
  
  renderCategoryCheckboxList(document.getElementById(`list-${listId}-proteinas`), weekData.proteinas, `w${weekNum}-prot`);
  renderCategoryCheckboxList(document.getElementById(`list-${listId}-verduras`), weekData.verduras, `w${weekNum}-verd`);
  renderCategoryCheckboxList(document.getElementById(`list-${listId}-bases`), weekData.bases, `w${weekNum}-base`);
}

function renderCategoryCheckboxList(container, items, prefix) {
  if (!container) return;
  container.innerHTML = "";
  
  items.forEach((item, idx) => {
    const key = `shop-${prefix}-${idx}`;
    const checked = localStorage.getItem(key) === "true" ? "checked" : "";
    
    const li = document.createElement("li");
    li.className = "shopping-item";
    li.innerHTML = `
      <input type="checkbox" class="shopping-checkbox" id="${key}" ${checked}>
      <label class="shopping-label" for="${key}">${item}</label>
    `;
    
    li.querySelector("input").addEventListener("change", (e) => {
      localStorage.setItem(key, e.target.checked);
    });

    container.appendChild(li);
  });
}

/**
 * ==========================================================================
 * PRINCIPIOS Y ETAPAS (CAMBIO DE HÁBITOS - MÉTODO SET)
 * ==========================================================================
 */
function initPrinciples() {
  const container = document.getElementById("principles-cards-container");
  if (!container) return;
  
  const principles = [
    { num: "01", title: "Reducir alimento de flora oportunista", desc: "Se eliminan temporalmente los azúcares y almidones complejos que alimentan la fermentación nociva de levaduras y bacterias patógenas." },
    { num: "02", title: "Recuperar el epitelio intestinal", desc: "El epitelio se desinflama al retirar irritantes, favoreciendo la regeneración de los enterocitos y aumentando la absorción celular." },
    { num: "03", title: "Restaurar microbiota beneficiosa", desc: "Mediante probióticos vivos de alimentos fermentados tradicionales, recolonizamos y reforzamos la barrera digestiva." },
    { num: "04", title: "Corregir carencias nutricionales", desc: "Aportamos vitaminas, minerales y grasas densas altamente absorbibles que reparan deficiencias biológicas acumuladas." },
    { num: "05", title: "Disminuir inflamación sistémica", desc: "Al sanar la barrera intestinal (evitando la permeabilidad), disminuyen las toxinas en sangre, aliviando el sistema inmune y neurológico." }
  ];

  principles.forEach(p => {
    const card = document.createElement("div");
    card.className = "principle-card";
    card.innerHTML = `
      <div class="principle-num">${p.num}</div>
      <div class="principle-text">
        <h3>${p.title}</h3>
        <p>${p.desc}</p>
      </div>
    `;
    container.appendChild(card);
  });
}

function initStages() {
  const container = document.getElementById("etapas-timeline-container");
  if (!container || !DATA || !DATA.etapas) return;

  DATA.etapas.forEach(e => {
    const item = document.createElement("div");
    item.className = "timeline-item";
    item.innerHTML = `
      <div class="timeline-dot"></div>
      <div class="timeline-header">
        <h3>Etapa ${e.n}: ${e.nombre}</h3>
        <span class="stage-badge">Etapa ${e.n}</span>
      </div>
      <div class="timeline-body">
        <h4>Alimentos que se suman:</h4>
        <ul class="stage-foods-list">
          ${e.alimentos.map(food => `<li>${food}</li>`).join("")}
        </ul>
        <div class="stage-notes">
          <strong>Pautas:</strong> ${e.notas || e.notes}
        </div>
      </div>
    `;
    container.appendChild(item);
  });
}

/**
 * ==========================================================================
 * BUSCADOR DE ALIMENTOS PERMITIDOS / PROHIBIDOS
 * ==========================================================================
 */
function initSearch() {
  const searchInput = document.getElementById("food-search-input");
  const clearBtn = document.getElementById("clear-search-btn");
  const filterBtns = document.querySelectorAll(".filter-btn");
  const resultsContainer = document.getElementById("food-results-container");
  
  if (!searchInput || !resultsContainer || !DATA || !DATA.alimentos) return;
  
  let currentFilter = "todos";
  let searchQuery = "";

  // Perform search render
  const performSearch = () => {
    resultsContainer.innerHTML = "";
    
    // Normalise accented characters
    const norm = (str) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const queryNormalized = norm(searchQuery);

    const filtered = DATA.alimentos.filter(a => {
      // 1. Filter by tab status
      if (currentFilter !== "todos" && a.estado !== currentFilter) {
        return false;
      }
      
      // 2. Filter by search input
      if (queryNormalized !== "") {
        const matchNombre = norm(a.nombre).includes(queryNormalized);
        const matchAliases = a.aliases.some(alias => norm(alias).includes(queryNormalized));
        const matchNotes = a.notas ? norm(a.notas).includes(queryNormalized) : false;
        return matchNombre || matchAliases || matchNotes;
      }
      
      return true;
    });

    if (filtered.length === 0) {
      resultsContainer.innerHTML = `
        <div class="intro-box" style="border-left-color: var(--color-error); text-align: center;">
          <p>No se encontraron alimentos para "${searchQuery}".</p>
        </div>
      `;
      return;
    }

    filtered.forEach(a => {
      const card = document.createElement("div");
      card.className = "food-result-card";
      
      // Set badge class and text
      let badgeClass = a.estado;
      let badgeText = a.estado === "permitido" ? "✅ Permitido" : a.estado === "prohibido" ? "❌ Prohibido" : `🟡 Desde Etapa ${a.desdeEtapa}`;
      
      card.innerHTML = `
        <div class="food-result-header">
          <span class="food-name">${a.nombre}</span>
          <span class="food-badge ${badgeClass}">${badgeText}</span>
        </div>
        ${a.aliases && a.aliases.length > 0 ? `<div class="food-aliases">Variantes: ${a.aliases.join(", ")}</div>` : ""}
        <div class="food-desc">${a.notas || "Alimento del protocolo nutricional SET."}</div>
      `;
      
      resultsContainer.appendChild(card);
    });
  };

  // Input event handler
  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    if (searchQuery.trim().length > 0) {
      clearBtn.style.display = "block";
    } else {
      clearBtn.style.display = "none";
    }
    performSearch();
  });

  // Clear search input
  clearBtn.addEventListener("click", () => {
    searchInput.value = "";
    searchQuery = "";
    clearBtn.style.display = "none";
    performSearch();
    searchInput.focus();
  });

  // Filter button handlers
  filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      filterBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.getAttribute("data-filter");
      performSearch();
    });
  });

  // Initial render
  performSearch();
}

/**
 * ==========================================================================
 * SOPORTE DE INSTALACIÓN PWA
 * ==========================================================================
 */
function initPWAInstall() {
  let deferredPrompt;
  const installBtn = document.getElementById("install-btn");
  const mobileInstallBtn = document.getElementById("mobile-install-btn");
  
  window.addEventListener("beforeinstallprompt", (e) => {
    // Prevent Chrome 67 and earlier from automatically showing the prompt
    e.preventDefault();
    // Stash the event so it can be triggered later.
    deferredPrompt = e;
    
    // Show install buttons
    if (installBtn) installBtn.style.display = "block";
    if (mobileInstallBtn) mobileInstallBtn.style.display = "block";
  });

  const triggerPrompt = () => {
    if (!deferredPrompt) return;
    
    // Show the prompt
    deferredPrompt.prompt();
    
    // Wait for the user to respond to the prompt
    deferredPrompt.userChoice.then((choiceResult) => {
      if (choiceResult.outcome === "accepted") {
        console.log("El usuario aceptó la instalación de la PWA.");
      } else {
        console.log("El usuario canceló la instalación de la PWA.");
      }
      deferredPrompt = null;
      
      // Hide buttons
      if (installBtn) installBtn.style.display = "none";
      if (mobileInstallBtn) mobileInstallBtn.style.display = "none";
    });
  };

  if (installBtn) installBtn.addEventListener("click", triggerPrompt);
  if (mobileInstallBtn) mobileInstallBtn.addEventListener("click", triggerPrompt);

  window.addEventListener("appinstalled", () => {
    console.log("Alimentación Sana ha sido instalada como PWA.");
    deferredPrompt = null;
    if (installBtn) installBtn.style.display = "none";
    if (mobileInstallBtn) mobileInstallBtn.style.display = "none";
  });
}

/**
 * ==========================================================================
 * MODAL REUSABLE (DETALLES Y NAVEGACIÓN POR TECLADO)
 * ==========================================================================
 */
let lastActiveElement; // Store element that triggered modal to return focus

function initModal() {
  const modal = document.getElementById("app-modal");
  const closeBtn = document.getElementById("modal-close-btn");
  
  if (!modal || !closeBtn) return;
  
  const closeModal = () => {
    modal.style.display = "none";
    document.body.style.overflow = ""; // restore body scroll
    
    // Restore focus to triggering element
    if (lastActiveElement) {
      lastActiveElement.focus();
    }
  };

  closeBtn.addEventListener("click", closeModal);
  
  // Close on clicking backdrop
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      closeModal();
    }
  });

  // Keyboard accessibility: Close on Esc
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.style.display === "flex") {
      closeModal();
    }
  });
}

function showModal(title, contentHtml) {
  const modal = document.getElementById("app-modal");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body-content");
  
  if (!modal || !modalTitle || !modalBody) return;
  
  // Save focus
  lastActiveElement = document.activeElement;
  
  modalTitle.textContent = title;
  modalBody.innerHTML = contentHtml;
  
  modal.style.display = "flex";
  document.body.style.overflow = "hidden"; // lock body scroll
  
  // Focus close button inside modal
  const closeBtn = document.getElementById("modal-close-btn");
  if (closeBtn) closeBtn.focus();
}

/**
 * ==========================================================================
 * GLOSARIO DE TÉRMINOS INTERACTIVO
 * ==========================================================================
 */
function initGlosario() {
  const searchInput = document.getElementById("glosario-search-input");
  const clearBtn = document.getElementById("glosario-clear-btn");
  const filterBtns = document.querySelectorAll(".glosario-filter-btn");
  const glosarioContainer = document.getElementById("glosario-lista");

  if (!glosarioContainer || !DATA || !DATA.glosario) return;

  let currentFilter = "todos";
  let searchQuery = "";
  let debounceTimer;

  // Render glossary cards
  const renderGlosario = () => {
    glosarioContainer.innerHTML = "";

    // Normalize accents and casing
    const norm = (str) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const queryNormalized = norm(searchQuery);

    // Filter items alphabetically by termino
    const sortedGlosario = [...DATA.glosario].sort((a, b) => a.termino.localeCompare(b.termino));

    const filtered = sortedGlosario.filter(item => {
      // 1. Filter by category
      if (currentFilter !== "todos" && item.categoria !== currentFilter) {
        return false;
      }

      // 2. Filter by search text (termino, aliases, definicion)
      if (queryNormalized !== "") {
        const matchTermino = norm(item.termino).includes(queryNormalized);
        const matchAliases = item.aliases.some(alias => norm(alias).includes(queryNormalized));
        const matchDefinicion = norm(item.definicion).includes(queryNormalized);
        return matchTermino || matchAliases || matchDefinicion;
      }

      return true;
    });

    // Check empty state
    if (filtered.length === 0) {
      glosarioContainer.innerHTML = `
        <div class="empty-state-box" style="grid-column: 1 / -1; padding: 2.5rem 1.5rem; text-align: center; border-left: 4px solid var(--color-error); background-color: var(--color-bg-alt); border-radius: 8px;">
          <p style="font-size: 1.1rem; color: var(--color-text-main); font-weight: 500; margin: 0;">No se encontró «${searchQuery}». Probá con otra palabra.</p>
        </div>
      `;
      return;
    }

    // Render items
    filtered.forEach(item => {
      const card = document.createElement("div");
      card.className = "food-result-card glosario-card";

      // Category styling map
      const categoryNames = {
        concepto: "📖 Concepto",
        preparacion: "🍲 Preparación",
        tecnica: "🧪 Técnica",
        ingrediente: "🥦 Ingrediente"
      };

      const badgeText = categoryNames[item.categoria] || item.categoria;

      let actionHtml = "";
      if (item.verMas) {
        const { tipo, ref } = item.verMas;
        if (tipo === "receta") {
          actionHtml = `<button class="glosario-action-btn" data-action="receta" data-ref="${ref}">Ver receta paso a paso ➔</button>`;
        } else if (tipo === "etapa") {
          actionHtml = `<button class="glosario-action-btn" data-action="etapa" data-ref="${ref}">Ver Etapa ${ref} ➔</button>`;
        }
      }

      card.innerHTML = `
        <div class="food-result-header">
          <span class="food-name">${item.termino}</span>
          <span class="food-badge ${item.categoria}">${badgeText}</span>
        </div>
        ${item.aliases && item.aliases.length > 0 ? `<div class="food-aliases">Variantes: ${item.aliases.join(", ")}</div>` : ""}
        <div class="food-desc">${item.definicion}</div>
        ${actionHtml ? `<div class="glosario-action-wrapper" style="margin-top: 1rem;">${actionHtml}</div>` : ""}
      `;

      // Connect button events
      const actionBtn = card.querySelector(".glosario-action-btn");
      if (actionBtn) {
        actionBtn.addEventListener("click", () => {
          const action = actionBtn.getAttribute("data-action");
          const ref = actionBtn.getAttribute("data-ref");

          if (action === "receta") {
            const baseRecipe = DATA.recetasBase.find(r => r.id === ref);
            if (baseRecipe) {
              openRecipeDetailModal(baseRecipe);
            }
          } else if (action === "etapa") {
            navigateToEtapa(parseInt(ref, 10));
          }
        });
      }

      glosarioContainer.appendChild(card);
    });
  };

  // Debounced search logic (~150ms)
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      if (searchQuery.trim().length > 0) {
        clearBtn.style.display = "block";
      } else {
        clearBtn.style.display = "none";
      }

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        renderGlosario();
      }, 150);
    });
  }

  // Clear search handler
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      searchQuery = "";
      clearBtn.style.display = "none";
      renderGlosario();
      searchInput.focus();
    });
  }

  // Category filter chips handler
  filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      filterBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.getAttribute("data-filter");
      renderGlosario();
    });
  });

  // Navigation connector to direct stage
  const navigateToEtapa = (stageNum) => {
    // 1. Switch main tab to Hábitos Alimenticios
    const targetTab = "tab-habitos";
    document.querySelectorAll("[data-tab]").forEach(el => {
      if (el.getAttribute("data-tab") === targetTab) {
        el.classList.add("active");
      } else {
        el.classList.remove("active");
      }
    });

    document.querySelectorAll(".tab-content").forEach(section => {
      if (section.id === targetTab) {
        section.classList.add("active");
      } else {
        section.classList.remove("active");
      }
    });

    // 2. Switch subtab to "Las 6 Etapas"
    const targetSubTab = "subtab-etapas";
    document.querySelectorAll(`#${targetTab} .sub-nav-btn`).forEach(el => {
      if (el.getAttribute("data-subtab") === targetSubTab) {
        el.classList.add("active");
      } else {
        el.classList.remove("active");
      }
    });

    document.querySelectorAll(`#${targetTab} .subtab-content`).forEach(content => {
      if (content.id === targetSubTab) {
        content.classList.add("active");
      } else {
        content.classList.remove("active");
      }
    });

    // 3. Find specific stage item (timeline-item) and scroll to it
    setTimeout(() => {
      const timelineContainer = document.getElementById("etapas-timeline-container");
      if (timelineContainer && timelineContainer.children[stageNum - 1]) {
        const stageEl = timelineContainer.children[stageNum - 1];
        stageEl.scrollIntoView({ behavior: "smooth", block: "center" });

        // Add visual flash highlight
        stageEl.style.transition = "background-color 0.4s ease";
        stageEl.style.backgroundColor = "var(--color-accent-soft)";
        
        setTimeout(() => {
          stageEl.style.backgroundColor = "";
        }, 1200);
      }
    }, 100);
  };

  // Initial render
  renderGlosario();
}

/**
 * ==========================================================================
 * PLANES ALIMENTICIOS ADICIONALES (SIBO, DESCENSO, MUSCULACION)
 * ==========================================================================
 */
function initSpecialPlans() {
  if (!DATA || !DATA.planesEspeciales) return;

  // Initialize day grids for all plans
  renderSpecialPlan("sibo", "grid-plan-sibo", "Plan Sibo");
  renderSpecialPlan("descenso", "grid-plan-descenso", "Plan Descenso");
  renderSpecialPlan("musculacion", "grid-plan-musculacion", "Plan Musculacion");
}

function renderSpecialPlan(planId, gridId, planName) {
  const gridContainer = document.getElementById(gridId);
  if (!gridContainer || !DATA.planesEspeciales[planId]) return;

  const planData = DATA.planesEspeciales[planId];
  gridContainer.innerHTML = "";

  planData.dias.forEach(d => {
    const dayBtn = document.createElement("button");
    dayBtn.className = "day-card-btn";
    dayBtn.innerHTML = `${d.dia} <span class="btn-subtitle">${planName}</span>`;
    
    // Check if this day is marked completed in localStorage
    const storageKey = `special-${planId}-${d.dia}-completed`;
    if (localStorage.getItem(storageKey) === "true") {
      dayBtn.classList.add("completed");
    }

    dayBtn.addEventListener("click", () => {
      openSpecialDayModal(d, planId, planName);
    });
    
    gridContainer.appendChild(dayBtn);
  });
}

function openSpecialDayModal(d, planId, planName) {
  const storageKey = `special-${planId}-${d.dia}-completed`;
  const isCompleted = localStorage.getItem(storageKey) === "true";
  
  const modalContent = `
    <div class="modal-day-body">
      <div class="modal-day-header-section">
        <h2 class="modal-day-title">Menú - ${d.dia}</h2>
        <p class="semana-desc">${planName}</p>
        
        <button id="special-day-complete-toggle" class="modal-day-completed-btn">
          <input type="checkbox" class="shopping-checkbox" id="modal-special-day-check" ${isCompleted ? "checked" : ""}>
          <label class="shopping-label" for="modal-special-day-check">Marcar como completado</label>
        </button>
      </div>

      <div class="modal-meal-box">
        <h4>🍳 Desayuno</h4>
        <p class="meal-prep" style="font-size: 1rem; line-height: 1.5; color: var(--text-primary);">${d.desayuno}</p>
      </div>

      <div class="modal-meal-box">
        <h4>🍲 Almuerzo</h4>
        <p class="meal-prep" style="font-size: 1rem; line-height: 1.5; color: var(--text-primary);">${d.almuerzo}</p>
      </div>

      ${d.merienda ? `
      <div class="modal-meal-box">
        <h4>🍰 Merienda</h4>
        <p class="meal-prep" style="font-size: 1rem; line-height: 1.5; color: var(--text-primary);">${d.merienda}</p>
      </div>
      ` : ""}

      <div class="modal-meal-box">
        <h4>🍽️ Cena</h4>
        <p class="meal-prep" style="font-size: 1rem; line-height: 1.5; color: var(--text-primary);">${d.cena}</p>
      </div>
    </div>
  `;

  showModal(`${planName} - ${d.dia}`, modalContent);

  // Hook completed toggler
  const checkToggle = document.getElementById("special-day-complete-toggle");
  const checkInput = document.getElementById("modal-special-day-check");
  
  const handleToggle = (e) => {
    e.preventDefault();
    const currentVal = localStorage.getItem(storageKey) === "true";
    const newVal = !currentVal;
    localStorage.setItem(storageKey, newVal);
    checkInput.checked = newVal;
    
    // Update grid cell styling
    const grids = ["grid-plan-sibo", "grid-plan-descenso", "grid-plan-musculacion"];
    grids.forEach(gId => {
      const grid = document.getElementById(gId);
      if (grid) {
        const buttons = grid.querySelectorAll(".day-card-btn");
        buttons.forEach(btn => {
          if (btn.textContent.includes(d.dia)) {
            if (newVal) btn.classList.add("completed");
            else btn.classList.remove("completed");
          }
        });
      }
    });
  };

  if (checkToggle) checkToggle.addEventListener("click", handleToggle);
}
