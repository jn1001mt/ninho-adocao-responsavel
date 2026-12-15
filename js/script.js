/**
 * Ninho — Sistema Web de Adoção de Animais
 * Etapa 1: Comportamentos de interface + estrutura preparada para Fetch API (FastAPI)
 */

"use strict";

/* ==========================================================================
   Configuração preparada para futura integração com o backend FastAPI
   ========================================================================== */

const PUBLIC_API_HOST =
  window.location.hostname === "localhost" ? "localhost" : "127.0.0.1";

function resolvePublicApiBaseUrl() {
  if (
    typeof window.NINHO_API_BASE_URL === "string" &&
    window.NINHO_API_BASE_URL.trim()
  ) {
    return window.NINHO_API_BASE_URL.trim().replace(/\/+$/, "");
  }
  if (window.location.protocol === "https:") {
    return window.location.origin;
  }
  return `http://${PUBLIC_API_HOST}:8000`;
}

const API_CONFIG = {
  baseUrl: resolvePublicApiBaseUrl(),
  endpoints: {
    animals: "/animais",
    adoptionRequests: "/adocoes",
  },
  enabled: true,
};

/**
 * Cliente HTTP leve baseado em Fetch API para comunicação futura com o FastAPI.
 */
const AdoptionAPI = {
  /**
   * Busca a lista de animais disponíveis no backend.
   * @returns {Promise<Array<Object>>}
   */
  async fetchAnimals() {
    const url = `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.animals}`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Erro HTTP ${response.status} ao consultar ${url}`);
    }

    return response.json();
  },

  /**
   * Envia uma manifestação de interesse em adoção para o backend FastAPI.
   * Os dados pessoais são recebidos apenas pelo servidor e acessíveis somente ao admin.
   * @param {{ nome_completo: string, email: string, telefone: string, cidade: string, motivo: string }} payload
   * @returns {Promise<Object>}
   */
  async submitInterest(payload) {
    const url = `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.adoptionRequests}`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let message = `Erro HTTP ${response.status} ao enviar solicitação.`;
      try {
        const data = await response.json();
        if (data && typeof data.detail === "string") {
          message = data.detail;
        } else if (response.status === 422) {
          message = "Verifique os campos informados e tente novamente.";
        }
      } catch (_) {
        // Ignora corpo não-JSON
      }
      const error = new Error(message);
      error.status = response.status;
      throw error;
    }

    return response.json();
  },
};

/* ==========================================================================
   Navegação Responsiva e Cabeçalho
   ========================================================================== */

function initHeaderNavigation() {
  const header = document.querySelector(".site-header");
  const navToggle = document.getElementById("nav-toggle");
  const mainNav = document.getElementById("main-nav");

  if (!header) return;

  let lastScrolled = null;
  let scrollTicking = false;

  const updateHeaderOnScroll = () => {
    const isScrolled = window.scrollY > 12;
    if (isScrolled !== lastScrolled) {
      header.classList.toggle("is-scrolled", isScrolled);
      lastScrolled = isScrolled;
    }
    scrollTicking = false;
  };

  updateHeaderOnScroll();
  window.addEventListener(
    "scroll",
    () => {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(updateHeaderOnScroll);
    },
    { passive: true }
  );

  if (navToggle && mainNav) {
    const closeMenu = () => {
      mainNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Abrir menu de navegação");
    };

    navToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
      navToggle.setAttribute(
        "aria-label",
        isOpen ? "Fechar menu de navegação" : "Abrir menu de navegação"
      );
    });

    mainNav.addEventListener("click", (event) => {
      if (event.target.closest(".nav-link")) {
        closeMenu();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && mainNav.classList.contains("is-open")) {
        closeMenu();
        navToggle.focus();
      }
    });
  }
}

/* ==========================================================================
   Animações Discretas ao Rolar (IntersectionObserver)
   ========================================================================== */

function initScrollReveal() {
  const elements = document.querySelectorAll("[data-reveal]");
  if (!elements.length) return;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    elements.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -40px 0px",
    }
  );

  elements.forEach((el) => observer.observe(el));
}

/* ==========================================================================
   Inicialização Geral
   ========================================================================== */

function updateFooterYear() {
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
}

const ANIMAL_DISPLAY_MAPS = {
  especie: {
    cao: "Cão",
    gato: "Gato",
    outro: "Outro",
  },
  porte: {
    pequeno: "Porte pequeno",
    medio: "Porte médio",
    grande: "Porte grande",
  },
  vacinacao: {
    em_dia: "Vacinação em dia",
    parcial: "Vacinação parcial",
    nao_vacinado: "Não vacinado",
    em_avaliacao: "Vacinação em avaliação",
  },
  status: {
    disponivel: { label: "Disponível", badgeClass: "pet-badge--sage" },
    em_processo: { label: "Em processo", badgeClass: "pet-badge--clay" },
    adotado: { label: "Adotado", badgeClass: "pet-badge--clay" },
  },
};

function updateApiStatusPill(text) {
  const pill = document.getElementById("api-status-pill");
  if (!pill) return;
  const spans = pill.querySelectorAll("span");
  const labelSpan = spans[spans.length - 1];
  if (labelSpan) {
    labelSpan.textContent = text;
  }
}

function renderAnimalsGridMessage(titleText, bodyText) {
  const grid = document.getElementById("animals-grid");
  if (!grid) return;

  const card = document.createElement("article");
  card.className = "pet-card pet-card--api-ready";

  const content = document.createElement("div");
  content.className = "api-ready-content";

  const title = document.createElement("h3");
  title.className = "pet-card-title";
  title.textContent = titleText;

  const desc = document.createElement("p");
  desc.className = "pet-card-desc";
  desc.textContent = bodyText;

  content.append(title, desc);
  card.appendChild(content);
  grid.replaceChildren(card);
}

function createAnimalCard(animal) {
  const especieKey =
    typeof animal.especie === "string" ? animal.especie.trim().toLowerCase() : "";
  const porteKey =
    typeof animal.porte === "string" ? animal.porte.trim().toLowerCase() : "";
  const vacKey =
    typeof animal.vacinacao === "string"
      ? animal.vacinacao.trim().toLowerCase()
      : "";
  const statusKey =
    typeof animal.status === "string" ? animal.status.trim().toLowerCase() : "";

  const speciesLabel = ANIMAL_DISPLAY_MAPS.especie[especieKey] || "Animal";
  const sizeLabel = ANIMAL_DISPLAY_MAPS.porte[porteKey] || "Porte não informado";
  const vaccineLabel =
    ANIMAL_DISPLAY_MAPS.vacinacao[vacKey] || "Saúde em avaliação";
  const statusMeta = ANIMAL_DISPLAY_MAPS.status[statusKey] || {
    label: "Disponível",
    badgeClass: "pet-badge--sage",
  };

  const card = document.createElement("article");
  card.className = "pet-card";

  const media = document.createElement("div");
  media.className = "pet-card-media";

  const img = document.createElement("img");
  const hasCustomPhoto =
    typeof animal.foto === "string" &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(
      animal.foto.trim()
    );
  img.src = hasCustomPhoto
    ? animal.foto.trim()
    : especieKey === "gato"
      ? "assets/img/showcase-cat.jpg"
      : "assets/img/showcase-dog.jpg";
  img.alt = hasCustomPhoto
    ? `Foto de ${animal.nome.trim()}`
    : `Foto ilustrativa de ${animal.nome.trim()}`;
  img.loading = "lazy";
  img.decoding = "async";
  img.width = 480;
  img.height = 520;

  const speciesTag = document.createElement("span");
  speciesTag.className = "pet-species-tag";
  speciesTag.textContent = speciesLabel;

  media.append(img, speciesTag);

  const body = document.createElement("div");
  body.className = "pet-card-body";

  const top = document.createElement("div");
  top.className = "pet-card-top";

  const title = document.createElement("h3");
  title.className = "pet-card-title";
  title.textContent = animal.nome.trim();

  const badge = document.createElement("span");
  badge.className = `pet-badge ${statusMeta.badgeClass}`;
  badge.textContent = statusMeta.label;

  top.append(title, badge);

  const desc = document.createElement("p");
  desc.className = "pet-card-desc";
  desc.textContent =
    typeof animal.descricao === "string" && animal.descricao.trim()
      ? animal.descricao.trim()
      : "Animal disponível para adoção responsável.";

  const metaList = document.createElement("ul");
  metaList.className = "pet-meta-list";
  metaList.setAttribute("aria-label", "Atributos do animal");

  const metaItems = [
    sizeLabel,
    typeof animal.idade === "string" && animal.idade.trim()
      ? animal.idade.trim()
      : "Idade não informada",
    `${animal.castrado ? "Castrado" : "Não castrado"} · ${vaccineLabel}`,
  ];

  metaItems.forEach((text) => {
    const li = document.createElement("li");
    li.textContent = text;
    metaList.appendChild(li);
  });

  if (Number.isInteger(animal.id) && animal.id > 0) {
    card.style.cursor = "pointer";
    card.addEventListener("click", () => {
      const form = document.getElementById("adoption-interest-form");
      if (form) {
        form.dataset.selectedAnimalId = String(animal.id);
        setInterestFeedback(
          `Animal selecionado para interesse: ${animal.nome.trim()}.`,
          "info"
        );
        form.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  }

  body.append(top, desc, metaList);
  card.append(media, body);
  return card;
}

function renderAnimalsGrid(animals) {
  const grid = document.getElementById("animals-grid");
  if (!grid) return;

  if (!Array.isArray(animals)) {
    throw new Error("Resposta inválida da API ao listar animais.");
  }

  const validAnimals = animals.filter(
    (item) =>
      item &&
      typeof item === "object" &&
      typeof item.nome === "string" &&
      item.nome.trim().length > 0
  );

  if (validAnimals.length === 0) {
    renderAnimalsGridMessage(
      "Nenhum animal disponível",
      "No momento não há animais cadastrados para adoção. Volte em breve."
    );
    updateApiStatusPill("Conectado à API · 0 animais");
    return;
  }

  const fragment = document.createDocumentFragment();
  validAnimals.forEach((animal) => {
    fragment.appendChild(createAnimalCard(animal));
  });
  grid.replaceChildren(fragment);

  const count = validAnimals.length;
  updateApiStatusPill(
    `Conectado à API · ${count} ${count === 1 ? "animal" : "animais"}`
  );
}

async function initApp() {
  initHeaderNavigation();
  initScrollReveal();
  updateFooterYear();
  initInterestForm();

  if (API_CONFIG.enabled) {
    try {
      const animals = await AdoptionAPI.fetchAnimals();
      renderAnimalsGrid(animals);
    } catch (error) {
      console.warn("Não foi possível carregar os animais da API:", error);
      renderAnimalsGridMessage(
        "Vitrine temporariamente indisponível",
        "Não foi possível carregar a lista de animais no momento. Tente novamente em instantes."
      );
      updateApiStatusPill("API indisponível no momento");
    }
  }
}

/* ==========================================================================
   Formulário Público de Interesse em Adoção (Validação + Estrutura Fetch)
   ========================================================================== */

function clearInterestFormErrors(form) {
  form.querySelectorAll(".field-error").forEach((el) => {
    el.textContent = "";
  });
  form.querySelectorAll(".is-invalid").forEach((el) => {
    el.classList.remove("is-invalid");
    el.removeAttribute("aria-invalid");
    el.removeAttribute("aria-describedby");
  });
}

function setInterestFieldError(form, fieldName, message) {
  const input = form.elements[fieldName];
  const errorEl = form.querySelector(`[data-error-for="${fieldName}"]`);
  if (errorEl) {
    if (!errorEl.id) {
      errorEl.id = `interest-error-${fieldName}`;
    }
    errorEl.textContent = message;
  }
  if (input) {
    input.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");
    if (errorEl) {
      input.setAttribute("aria-describedby", errorEl.id);
    }
  }
}

function setInterestFeedback(message, type = "") {
  const feedbackEl = document.getElementById("interest-form-feedback");
  if (!feedbackEl) return;
  feedbackEl.textContent = message;
  feedbackEl.className = "form-feedback";
  if (type) {
    feedbackEl.classList.add(`is-${type}`);
  }
}

function validateInterestForm(form) {
  clearInterestFormErrors(form);

  const nomeCompleto = form.elements.nome_completo.value.trim();
  const email = form.elements.email.value.trim();
  const telefone = form.elements.telefone.value.trim();
  const cidade = form.elements.cidade.value.trim();
  const motivo = form.elements.motivo.value.trim();

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneDigits = telefone.replace(/\D/g, "");

  let valid = true;

  if (nomeCompleto.length < 3 || nomeCompleto.length > 120) {
    setInterestFieldError(
      form,
      "nome_completo",
      "Informe seu nome completo (mínimo 3 caracteres)."
    );
    valid = false;
  }

  if (!emailRegex.test(email)) {
    setInterestFieldError(form, "email", "Informe um e-mail válido.");
    valid = false;
  }

  if (phoneDigits.length < 10 || phoneDigits.length > 13) {
    setInterestFieldError(
      form,
      "telefone",
      "Informe um telefone ou WhatsApp válido com DDD."
    );
    valid = false;
  }

  if (cidade.length < 2 || cidade.length > 80) {
    setInterestFieldError(form, "cidade", "Informe sua cidade.");
    valid = false;
  }

  if (motivo.length < 15 || motivo.length > 600) {
    setInterestFieldError(
      form,
      "motivo",
      "Conte um pouco mais sobre o motivo da adoção (mínimo 15 caracteres)."
    );
    valid = false;
  }

  if (!valid) {
    return { valid: false, payload: null };
  }

  const selectedAnimalIdRaw =
    (form.elements.animal_id && form.elements.animal_id.value) ||
    form.dataset.selectedAnimalId ||
    "";
  const selectedAnimalId = Number(selectedAnimalIdRaw);

  const payload = {
    nome_completo: nomeCompleto,
    email,
    telefone,
    cidade,
    motivo,
  };

  if (Number.isInteger(selectedAnimalId) && selectedAnimalId > 0) {
    payload.animal_id = selectedAnimalId;
  }

  return {
    valid: true,
    payload,
  };
}

function initInterestForm() {
  const form = document.getElementById("adoption-interest-form");
  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const { valid, payload } = validateInterestForm(form);
    if (!valid) {
      setInterestFeedback(
        "Revise os campos destacados antes de enviar sua solicitação.",
        "error"
      );
      const firstInvalid = form.querySelector(".is-invalid");
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    if (!API_CONFIG.enabled) {
      setInterestFeedback(
        "Formulário validado. O envio real será ativado quando o backend FastAPI estiver conectado.",
        "info"
      );
      return;
    }

    const submitBtn = document.getElementById("interest-submit-btn");
    if (submitBtn) submitBtn.disabled = true;

    try {
      await AdoptionAPI.submitInterest(payload);
      form.reset();
      delete form.dataset.selectedAnimalId;
      clearInterestFormErrors(form);
      setInterestFeedback(
        "Solicitação registrada com sucesso. Nossa equipe entrará em contato em breve.",
        "success"
      );
    } catch (error) {
      setInterestFeedback(
        (error && error.message) ||
          "Não foi possível enviar sua solicitação no momento. Tente novamente em instantes.",
        "error"
      );
      console.error("Erro ao enviar interesse em adoção:", error);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  form.addEventListener("reset", () => {
    clearInterestFormErrors(form);
    setInterestFeedback("");
  });
}

document.addEventListener("DOMContentLoaded", initApp);
