/**
 * Ninho — Painel Administrativo
 * Estrutura preparada para autenticação via sessão segura (FastAPI + cookies HttpOnly).
 * Nenhuma senha ou token é armazenado no navegador.
 */

"use strict";

/* ==========================================================================
   Configuração das rotas administrativas no backend FastAPI
   ========================================================================== */

const API_HOST =
  window.location.hostname === "localhost" ? "localhost" : "127.0.0.1";

function resolveAdminApiBaseUrl() {
  if (
    typeof window.NINHO_API_BASE_URL === "string" &&
    window.NINHO_API_BASE_URL.trim()
  ) {
    return window.NINHO_API_BASE_URL.trim().replace(/\/+$/, "");
  }
  if (window.location.protocol === "https:") {
    return window.location.origin;
  }
  return `http://${API_HOST}:8000`;
}

const ADMIN_API_CONFIG = {
  baseUrl: resolveAdminApiBaseUrl(),
  endpoints: {
    login: "/admin/login",
    logout: "/admin/logout",
    session: "/admin/me",
    animals: "/animais",
    adoptionRequests: "/admin/adocoes",
  },
  enabled: true,
};

/**
 * Extrai mensagem de erro amigável para status HTTP comuns (401, 403, 429).
 * @param {Response} response
 * @param {string} fallbackMessage
 * @returns {Promise<Error & { status?: number }>}
 */
async function buildApiError(response, fallbackMessage) {
  let detail = "";
  try {
    const data = await response.json();
    if (data && typeof data.detail === "string") {
      detail = data.detail;
    }
  } catch (_) {
    // Ignora corpo não-JSON
  }

  let message = fallbackMessage;
  if (response.status === 401) {
    message = detail || "Sessão expirada ou credenciais inválidas. Faça login novamente.";
  } else if (response.status === 403) {
    message =
      detail ||
      "Acesso ou origem não autorizada (CSRF). Verifique o endereço de acesso ao painel.";
  } else if (response.status === 429) {
    const retryAfter = response.headers.get("Retry-After");
    message =
      detail ||
      (retryAfter
        ? `Muitas tentativas em sequência. Aguarde ${retryAfter}s antes de tentar novamente.`
        : "Muitas tentativas em sequência. Aguarde alguns instantes antes de tentar novamente.");
  } else if (detail) {
    message = detail;
  }

  const error = new Error(message);
  error.status = response.status;
  return error;
}

/**
 * Cliente HTTP para rotas administrativas usando Fetch API com cookies de sessão.
 */
const AdminAPI = {
  /**
   * Verifica se há uma sessão administrativa ativa no backend.
   * @returns {Promise<Object|null>} Dados da sessão ou null se não autenticado.
   */
  async checkSession() {
    const url = `${ADMIN_API_CONFIG.baseUrl}${ADMIN_API_CONFIG.endpoints.session}`;
    const response = await fetch(url, {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    });

    if (response.status === 401 || response.status === 403) {
      return null;
    }

    if (!response.ok) {
      throw await buildApiError(
        response,
        `Erro HTTP ${response.status} ao verificar sessão.`
      );
    }

    return response.json();
  },

  /**
   * Envia credenciais para autenticação do administrador único.
   * O backend deve emitir cookie de sessão HttpOnly.
   * @param {{ email: string, password: string }} credentials
   * @returns {Promise<Object>}
   */
  async login(credentials) {
    const url = `${ADMIN_API_CONFIG.baseUrl}${ADMIN_API_CONFIG.endpoints.login}`;
    const response = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      throw await buildApiError(
        response,
        `Falha na autenticação (HTTP ${response.status}).`
      );
    }

    return response.json();
  },

  /**
   * Encerra a sessão administrativa no backend.
   * @returns {Promise<void>}
   */
  async logout() {
    const url = `${ADMIN_API_CONFIG.baseUrl}${ADMIN_API_CONFIG.endpoints.logout}`;
    const response = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw await buildApiError(
        response,
        `Erro HTTP ${response.status} ao encerrar sessão.`
      );
    }
  },

  /**
   * Lista todos os animais cadastrados no backend.
   * @returns {Promise<Array<Object>>}
   */
  async fetchAnimals() {
    const url = `${ADMIN_API_CONFIG.baseUrl}${ADMIN_API_CONFIG.endpoints.animals}`;
    const response = await fetch(url, {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw await buildApiError(
        response,
        `Erro HTTP ${response.status} ao carregar animais.`
      );
    }

    return response.json();
  },

  /**
   * Cadastra um novo animal no backend (rota protegida).
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  async createAnimal(payload) {
    const url = `${ADMIN_API_CONFIG.baseUrl}${ADMIN_API_CONFIG.endpoints.animals}`;
    const response = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw await buildApiError(
        response,
        `Erro HTTP ${response.status} ao cadastrar animal.`
      );
    }

    return response.json();
  },

  /**
   * Atualiza um animal existente no backend (rota protegida).
   * @param {string|number} animalId
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  async updateAnimal(animalId, payload) {
    const url = `${ADMIN_API_CONFIG.baseUrl}${ADMIN_API_CONFIG.endpoints.animals}/${encodeURIComponent(animalId)}`;
    const response = await fetch(url, {
      method: "PUT",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw await buildApiError(
        response,
        `Erro HTTP ${response.status} ao atualizar animal.`
      );
    }

    return response.json();
  },

  /**
   * Remove um animal existente no backend (rota protegida).
   * @param {string|number} animalId
   * @returns {Promise<Object>}
   */
  async deleteAnimal(animalId) {
    const url = `${ADMIN_API_CONFIG.baseUrl}${ADMIN_API_CONFIG.endpoints.animals}/${encodeURIComponent(animalId)}`;
    const response = await fetch(url, {
      method: "DELETE",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw await buildApiError(
        response,
        `Erro HTTP ${response.status} ao remover animal.`
      );
    }

    return response.json();
  },

  /**
   * Busca as solicitações de adoção (rota protegida, exclusiva do admin).
   * @returns {Promise<Array<Object>>}
   */
  async fetchAdoptionRequests() {
    const url = `${ADMIN_API_CONFIG.baseUrl}${ADMIN_API_CONFIG.endpoints.adoptionRequests}`;
    const response = await fetch(url, {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw await buildApiError(
        response,
        `Erro HTTP ${response.status} ao buscar solicitações.`
      );
    }

    return response.json();
  },

  /**
   * Atualiza o status de uma solicitação de adoção ("pendente", "aprovada" ou "recusada").
   * @param {string|number} requestId
   * @param {"pendente"|"aprovada"|"recusada"} status
   * @returns {Promise<Object>}
   */
  async updateAdoptionRequestStatus(requestId, status) {
    if (
      status !== "pendente" &&
      status !== "aprovada" &&
      status !== "recusada"
    ) {
      throw new Error("Status inválido para atualização da solicitação.");
    }

    const url = `${ADMIN_API_CONFIG.baseUrl}${ADMIN_API_CONFIG.endpoints.adoptionRequests}/${encodeURIComponent(requestId)}`;
    const response = await fetch(url, {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ status }),
    });

    if (!response.ok) {
      throw await buildApiError(
        response,
        `Erro HTTP ${response.status} ao atualizar solicitação.`
      );
    }

    return response.json();
  },
};

/* ==========================================================================
   Controle de Estado da Interface (Bloqueada por padrão)
   ========================================================================== */

const AdminUI = {
  loginSection: null,
  dashboardSection: null,
  loginForm: null,
  loginFeedback: null,
  logoutButton: null,

  initElements() {
    this.loginSection = document.getElementById("admin-login-section");
    this.dashboardSection = document.getElementById("admin-dashboard-section");
    this.loginForm = document.getElementById("admin-login-form");
    this.loginFeedback = document.getElementById("login-feedback");
    this.logoutButton = document.getElementById("admin-logout-btn");
  },

  showLogin() {
    if (this.loginSection) this.loginSection.hidden = false;
    if (this.dashboardSection) this.dashboardSection.hidden = true;
  },

  showDashboard() {
    if (this.loginSection) this.loginSection.hidden = true;
    if (this.dashboardSection) this.dashboardSection.hidden = false;
  },

  setFeedback(message, type = "") {
    if (!this.loginFeedback) return;
    this.loginFeedback.textContent = message;
    this.loginFeedback.className = "auth-feedback";
    if (type === "error") this.loginFeedback.classList.add("is-error");
    if (type === "info") this.loginFeedback.classList.add("is-info");
  },
};

/* ==========================================================================
   Eventos e Inicialização
   ========================================================================== */

async function handleLoginSubmit(event) {
  event.preventDefault();

  const emailInput = document.getElementById("admin-email");
  const passwordInput = document.getElementById("admin-password");

  const email = emailInput ? emailInput.value.trim() : "";
  const password = passwordInput ? passwordInput.value : "";

  if (!email || !password) {
    AdminUI.setFeedback("Informe o e-mail e a senha do administrador.", "error");
    return;
  }

  if (!ADMIN_API_CONFIG.enabled) {
    AdminUI.setFeedback(
      "Autenticação aguardando implementação do backend FastAPI.",
      "info"
    );
    return;
  }

  try {
    AdminUI.setFeedback("Verificando credenciais...", "info");
    await AdminAPI.login({ email, password });
    // Limpa o campo de senha imediatamente após envio
    if (passwordInput) passwordInput.value = "";
    AdminUI.setFeedback("");
    AdminUI.showDashboard();
    await loadAdminData();
  } catch (error) {
    if (passwordInput) passwordInput.value = "";
    const message =
      error && error.message
        ? error.message
        : "Não foi possível autenticar. Verifique os dados.";
    AdminUI.setFeedback(message, "error");
    console.error(error);
  }
}

const AdminAnimalsState = {
  items: [],
};

const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const PHOTO_ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PHOTO_ALLOWED_EXT_RE = /\.(jpe?g|png|webp)$/i;
const PHOTO_DATA_URL_RE =
  /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;

function setFormPhotoPreview(form, dataUrl) {
  if (!form) return;
  const prefix = form.id === "animal-create-form" ? "create" : "edit";
  const wrap = document.getElementById(`${prefix}-foto-preview-wrap`);
  const img = document.getElementById(`${prefix}-foto-preview`);
  const cleanUrl =
    typeof dataUrl === "string" && PHOTO_DATA_URL_RE.test(dataUrl.trim())
      ? dataUrl.trim()
      : "";

  form.dataset.photoDataUrl = cleanUrl;
  delete form.dataset.photoError;

  if (wrap && img) {
    if (cleanUrl) {
      img.src = cleanUrl;
      wrap.hidden = false;
    } else {
      img.removeAttribute("src");
      wrap.hidden = true;
    }
  }
}

function clearFormPhoto(form) {
  if (!form) return;
  if (form.elements.foto) {
    form.elements.foto.value = "";
  }
  setFormPhotoPreview(form, "");
}

function processPhotoFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("Nenhum arquivo selecionado."));
      return;
    }
    const typeOk = PHOTO_ALLOWED_TYPES.includes(file.type);
    const extOk = PHOTO_ALLOWED_EXT_RE.test(file.name || "");
    if (!typeOk && !extOk) {
      reject(new Error("Selecione uma imagem JPG, JPEG, PNG ou WEBP."));
      return;
    }
    if (file.size > PHOTO_MAX_BYTES) {
      reject(new Error("A imagem deve ter no máximo 5 MB."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error("Não foi possível ler o arquivo selecionado."));
    reader.onload = () => {
      const rawUrl = typeof reader.result === "string" ? reader.result : "";
      const img = new Image();
      img.onerror = () =>
        reject(new Error("O arquivo selecionado não é uma imagem válida."));
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Erro ao processar a imagem no navegador."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const mime =
          file.type === "image/png" || file.type === "image/webp"
            ? file.type
            : "image/jpeg";
        const encoded =
          mime === "image/png"
            ? canvas.toDataURL("image/png")
            : canvas.toDataURL(mime, 0.86);

        if (!PHOTO_DATA_URL_RE.test(encoded)) {
          reject(new Error("Formato de imagem inválido."));
          return;
        }
        resolve(encoded);
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function initAnimalPhotoInput(form) {
  if (!form || !form.elements.foto) return;
  const prefix = form.id === "animal-create-form" ? "create" : "edit";
  const fileInput = form.elements.foto;
  const removeBtn = document.getElementById(`${prefix}-foto-remove`);

  fileInput.addEventListener("change", async () => {
    setFieldError(form, "foto", "");
    delete form.dataset.photoError;

    const file = fileInput.files && fileInput.files[0];
    if (!file) return;

    try {
      const dataUrl = await processPhotoFile(file);
      setFormPhotoPreview(form, dataUrl);
    } catch (error) {
      fileInput.value = "";
      setFormPhotoPreview(form, "");
      const msg =
        (error && error.message) || "Arquivo de foto inválido.";
      form.dataset.photoError = msg;
      setFieldError(form, "foto", msg);
    }
  });

  if (removeBtn) {
    removeBtn.addEventListener("click", () => {
      clearFormPhoto(form);
      setFieldError(form, "foto", "");
    });
  }
}

function populateEditForm(animal) {
  const editForm = document.getElementById("animal-edit-form");
  const selectedLabel = document.getElementById("edit-selected-label");
  if (!editForm || !animal) return;

  editForm.elements.id.value = animal.id ?? "";
  editForm.elements.nome.value = animal.nome ?? "";
  editForm.elements.especie.value = animal.especie ?? "";
  editForm.elements.raca.value = animal.raca ?? "";
  editForm.elements.idade.value = animal.idade ?? "";
  editForm.elements.porte.value = animal.porte ?? "";
  editForm.elements.peso.value = animal.peso ?? "";
  editForm.elements.vacinacao.value = animal.vacinacao ?? "";
  editForm.elements.castrado.value = animal.castrado ? "sim" : "nao";
  editForm.elements.status.value = animal.status ?? "disponivel";
  editForm.elements.descricao.value = animal.descricao ?? "";
  if (editForm.elements.foto) editForm.elements.foto.value = "";
  setFormPhotoPreview(editForm, animal.foto || "");

  if (selectedLabel) {
    selectedLabel.textContent = `#${animal.id} — ${animal.nome}`;
  }
}

function clearEditFormSelection() {
  const editForm = document.getElementById("animal-edit-form");
  const selectedLabel = document.getElementById("edit-selected-label");
  if (editForm) {
    editForm.reset();
    if (editForm.elements.id) editForm.elements.id.value = "";
    clearFormPhoto(editForm);
    clearAnimalFormErrors(editForm);
  }
  if (selectedLabel) {
    selectedLabel.textContent = "Nenhum animal selecionado";
  }
}

function renderAdminAnimalsTable() {
  const tbody = document.getElementById("admin-animals-tbody");
  if (!tbody) return;

  tbody.textContent = "";

  if (!AdminAnimalsState.items.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 7;
    cell.className = "table-empty-cell";
    cell.textContent = "Nenhum animal cadastrado no momento.";
    row.appendChild(cell);
    tbody.appendChild(row);
    return;
  }

  const fragment = document.createDocumentFragment();
  AdminAnimalsState.items.forEach((animal) => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.textContent = animal.nome || "-";

    const speciesCell = document.createElement("td");
    speciesCell.textContent = animal.especie || "-";

    const sizeCell = document.createElement("td");
    sizeCell.textContent = animal.porte || "-";

    const vaccineCell = document.createElement("td");
    vaccineCell.textContent = animal.vacinacao || "-";

    const neuteredCell = document.createElement("td");
    neuteredCell.textContent = animal.castrado ? "Sim" : "Não";

    const statusCell = document.createElement("td");
    statusCell.textContent = animal.status || "-";

    const actionCell = document.createElement("td");
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-ghost btn-sm";
    editBtn.textContent = "Editar";
    editBtn.addEventListener("click", () => {
      populateEditForm(animal);
      const editTabBtn = document.getElementById("tab-btn-edit");
      if (editTabBtn) editTabBtn.click();
    });
    actionCell.appendChild(editBtn);

    row.append(
      nameCell,
      speciesCell,
      sizeCell,
      vaccineCell,
      neuteredCell,
      statusCell,
      actionCell
    );
    fragment.appendChild(row);
  });

  tbody.appendChild(fragment);
}

function updateAdminAnimalsSummary() {
  const container = document.getElementById("admin-animals-container");
  if (!container) return;

  const total = AdminAnimalsState.items.length;
  if (total === 0) {
    container.textContent = "Nenhum animal cadastrado no momento.";
    return;
  }

  const disponiveis = AdminAnimalsState.items.filter(
    (item) => item && item.status === "disponivel"
  ).length;
  const totalLabel = total === 1 ? "animal cadastrado" : "animais cadastrados";
  const dispLabel = disponiveis === 1 ? "disponível" : "disponíveis";
  container.textContent = `${total} ${totalLabel} (${disponiveis} ${dispLabel}).`;
}

function updateAdoptionRequestsSummary() {
  const container = document.getElementById("admin-requests-container");
  if (!container) return;

  const total = AdoptionRequestsState.items.length;
  if (total === 0) {
    container.textContent = "Nenhuma solicitação de adoção recebida no momento.";
    return;
  }

  const pendentes = AdoptionRequestsState.items.filter(
    (item) => item && item.status === "pendente"
  ).length;
  const totalLabel =
    total === 1 ? "solicitação registrada" : "solicitações registradas";
  const pendLabel = pendentes === 1 ? "pendente" : "pendentes";
  container.textContent = `${total} ${totalLabel} (${pendentes} ${pendLabel}).`;
}

async function loadAdoptionRequests() {
  try {
    const requests = await AdminAPI.fetchAdoptionRequests();
    AdoptionRequestsState.items = Array.isArray(requests) ? requests : [];
    renderAdoptionRequestsTable();
    updateAdoptionRequestsSummary();

    if (AdoptionRequestsState.selectedId !== null) {
      const selected = AdoptionRequestsState.items.find(
        (item) => item.id === AdoptionRequestsState.selectedId
      );
      if (selected) {
        selectAdoptionRequest(selected);
      } else {
        AdoptionRequestsState.selectedId = null;
        const emptyBox = document.getElementById("request-detail-empty");
        const contentBox = document.getElementById("request-detail-content");
        if (emptyBox) emptyBox.hidden = false;
        if (contentBox) contentBox.hidden = true;
      }
    }
  } catch (error) {
    if (error && error.status === 401) {
      handleExpiredSession();
      return;
    }
    console.warn("Não foi possível carregar as solicitações de adoção:", error);
  }
}

async function loadAdminData() {
  try {
    const animals = await AdminAPI.fetchAnimals();
    AdminAnimalsState.items = Array.isArray(animals) ? animals : [];
    renderAdminAnimalsTable();
    updateAdminAnimalsSummary();
    if (AdminAnimalsState.items.length > 0) {
      populateEditForm(AdminAnimalsState.items[0]);
    } else {
      clearEditFormSelection();
    }
  } catch (error) {
    console.warn("Não foi possível carregar os animais do backend:", error);
  }

  await loadAdoptionRequests();
}

function handleExpiredSession() {
  clearSensitiveAdminState();
  AdminUI.showLogin();
  AdminUI.setFeedback(
    "Sua sessão expirou ou é inválida. Faça login novamente.",
    "error"
  );
}

function clearSensitiveAdminState() {
  AdminAnimalsState.items = [];
  AdoptionRequestsState.items = [];
  AdoptionRequestsState.selectedId = null;
  AdoptionRequestsState.filter = "todos";

  const filterSelect = document.getElementById("requests-status-filter");
  if (filterSelect) filterSelect.value = "todos";

  const emptyBox = document.getElementById("request-detail-empty");
  const contentBox = document.getElementById("request-detail-content");
  if (emptyBox) emptyBox.hidden = false;
  if (contentBox) contentBox.hidden = true;

  renderAdoptionRequestsTable();
  renderAdminAnimalsTable();
  updateAdminAnimalsSummary();
  updateAdoptionRequestsSummary();

  const createForm = document.getElementById("animal-create-form");
  if (createForm) createForm.reset();
  clearEditFormSelection();
  if (AdminUI.loginForm) AdminUI.loginForm.reset();
}

async function handleLogout() {
  if (!ADMIN_API_CONFIG.enabled) {
    clearSensitiveAdminState();
    AdminUI.showLogin();
    return;
  }

  try {
    await AdminAPI.logout();
  } catch (error) {
    console.error("Erro ao encerrar sessão:", error);
  } finally {
    clearSensitiveAdminState();
    AdminUI.showLogin();
  }
}

async function initAdminApp() {
  AdminUI.initElements();

  // Garante que a área administrativa comece sempre bloqueada
  AdminUI.showLogin();

  if (AdminUI.loginForm) {
    AdminUI.loginForm.addEventListener("submit", handleLoginSubmit);
  }

  if (AdminUI.logoutButton) {
    AdminUI.logoutButton.addEventListener("click", handleLogout);
  }

  if (ADMIN_API_CONFIG.enabled) {
    try {
      const session = await AdminAPI.checkSession();
      if (session && session.authenticated) {
        AdminUI.showDashboard();
        await loadAdminData();
      }
    } catch (error) {
      console.warn("Não foi possível verificar a sessão administrativa:", error);
      AdminUI.showLogin();
      if (error && error.status === 429) {
        AdminUI.setFeedback(error.message, "error");
      }
    }
  }

  initAnimalManagement();
  initAdoptionRequestsPanel();
}

/* ==========================================================================
   Gerenciamento de Animais: Abas e Validação dos Formulários
   ========================================================================== */

const ANIMAL_ALLOWED_VALUES = {
  especie: ["cao", "gato", "outro"],
  porte: ["pequeno", "medio", "grande"],
  vacinacao: ["em_dia", "parcial", "nao_vacinado", "em_avaliacao"],
  castrado: ["sim", "nao"],
  status: ["disponivel", "em_processo", "adotado"],
};

function clearAnimalFormErrors(form) {
  form.querySelectorAll(".field-error").forEach((el) => {
    el.textContent = "";
  });
  form.querySelectorAll(".is-invalid").forEach((el) => {
    el.classList.remove("is-invalid");
    el.removeAttribute("aria-invalid");
    el.removeAttribute("aria-describedby");
  });
}

function setFieldError(form, fieldName, message) {
  const input = form.elements[fieldName];
  const errorEl = form.querySelector(`[data-error-for="${fieldName}"]`);
  if (errorEl) {
    if (!errorEl.id) {
      errorEl.id = `${form.id}-error-${fieldName}`;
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

/**
 * Valida todos os campos obrigatórios de cadastro/edição de animal.
 * @param {HTMLFormElement} form
 * @returns {{ valid: boolean, payload: Object|null }}
 */
function validateAnimalForm(form) {
  clearAnimalFormErrors(form);

  const nome = form.elements.nome.value.trim();
  const especie = form.elements.especie.value;
  const raca = form.elements.raca.value.trim();
  const idade = form.elements.idade.value.trim();
  const porte = form.elements.porte.value;
  const pesoRaw = form.elements.peso.value.trim();
  const peso = Number(pesoRaw);
  const vacinacao = form.elements.vacinacao.value;
  const castrado = form.elements.castrado.value;
  const status = form.elements.status.value;
  const descricao = form.elements.descricao.value.trim();

  let valid = true;

  if (nome.length < 2 || nome.length > 80) {
    setFieldError(form, "nome", "Informe um nome entre 2 e 80 caracteres.");
    valid = false;
  }
  if (!ANIMAL_ALLOWED_VALUES.especie.includes(especie)) {
    setFieldError(form, "especie", "Selecione uma espécie válida.");
    valid = false;
  }
  if (raca.length < 2 || raca.length > 80) {
    setFieldError(form, "raca", "Informe a raça (mínimo 2 caracteres).");
    valid = false;
  }
  if (idade.length < 2 || idade.length > 40) {
    setFieldError(form, "idade", "Informe a idade aproximada.");
    valid = false;
  }
  if (!ANIMAL_ALLOWED_VALUES.porte.includes(porte)) {
    setFieldError(form, "porte", "Selecione o porte do animal.");
    valid = false;
  }
  if (!pesoRaw || Number.isNaN(peso) || peso <= 0 || peso > 120) {
    setFieldError(form, "peso", "Informe um peso válido entre 0,1 kg e 120 kg.");
    valid = false;
  }
  if (!ANIMAL_ALLOWED_VALUES.vacinacao.includes(vacinacao)) {
    setFieldError(form, "vacinacao", "Selecione o estado de vacinação.");
    valid = false;
  }
  if (!ANIMAL_ALLOWED_VALUES.castrado.includes(castrado)) {
    setFieldError(form, "castrado", "Informe se o animal é castrado.");
    valid = false;
  }
  if (!ANIMAL_ALLOWED_VALUES.status.includes(status)) {
    setFieldError(form, "status", "Selecione o status de adoção.");
    valid = false;
  }
  if (descricao.length < 10 || descricao.length > 600) {
    setFieldError(
      form,
      "descricao",
      "A descrição deve ter entre 10 e 600 caracteres."
    );
    valid = false;
  }

  if (form.dataset.photoError) {
    setFieldError(form, "foto", form.dataset.photoError);
    valid = false;
  }

  if (!valid) {
    return { valid: false, payload: null };
  }

  return {
    valid: true,
    payload: {
      nome,
      especie,
      raca,
      idade,
      porte,
      peso,
      vacinacao,
      castrado: castrado === "sim",
      status,
      descricao,
      foto: form.dataset.photoDataUrl || null,
    },
  };
}

function setFormFeedback(elementId, message, type = "") {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = message;
  el.className = "auth-feedback";
  if (type === "error") el.classList.add("is-error");
  if (type === "info") el.classList.add("is-info");
}

function initAnimalManagement() {
  const tabButtons = Array.from(document.querySelectorAll(".panel-tab"));
  const tabPanels = document.querySelectorAll(".tab-panel");

  const activateTab = (button) => {
    const targetId = button.dataset.tabTarget;

    tabButtons.forEach((btn) => {
      const isCurrent = btn === button;
      btn.classList.toggle("is-active", isCurrent);
      btn.setAttribute("aria-selected", String(isCurrent));
    });

    tabPanels.forEach((panel) => {
      panel.hidden = panel.id !== targetId;
    });
  };

  tabButtons.forEach((button, index) => {
    button.addEventListener("click", () => activateTab(button));

    button.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex = (index + step + tabButtons.length) % tabButtons.length;
      const nextBtn = tabButtons[nextIndex];
      activateTab(nextBtn);
      nextBtn.focus();
    });
  });

  const createForm = document.getElementById("animal-create-form");
  if (createForm) {
    initAnimalPhotoInput(createForm);
    createForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const { valid, payload } = validateAnimalForm(createForm);
      if (!valid) {
        setFormFeedback(
          "create-form-feedback",
          "Revise os campos destacados antes de continuar.",
          "error"
        );
        const firstInvalid = createForm.querySelector(".is-invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      try {
        setFormFeedback("create-form-feedback", "Cadastrando animal...", "info");
        const created = await AdminAPI.createAnimal(payload);
        createForm.reset();
        clearFormPhoto(createForm);
        clearAnimalFormErrors(createForm);
        setFormFeedback(
          "create-form-feedback",
          `Animal "${created.nome}" cadastrado com sucesso (#${created.id}).`,
          "info"
        );
        await loadAdminData();
      } catch (error) {
        if (error && error.status === 401) {
          handleExpiredSession();
          return;
        }
        setFormFeedback(
          "create-form-feedback",
          (error && error.message) || "Não foi possível cadastrar o animal.",
          "error"
        );
      }
    });

    createForm.addEventListener("reset", () => {
      clearFormPhoto(createForm);
      clearAnimalFormErrors(createForm);
      setFormFeedback("create-form-feedback", "");
    });
  }

  const editForm = document.getElementById("animal-edit-form");
  if (editForm) {
    initAnimalPhotoInput(editForm);
    editForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const animalId = editForm.elements.id ? editForm.elements.id.value.trim() : "";
      if (!animalId) {
        setFormFeedback(
          "edit-form-feedback",
          "Nenhum animal selecionado para edição. Cadastre ou carregue um animal primeiro.",
          "error"
        );
        return;
      }

      const { valid, payload } = validateAnimalForm(editForm);
      if (!valid) {
        setFormFeedback(
          "edit-form-feedback",
          "Revise os campos destacados antes de continuar.",
          "error"
        );
        const firstInvalid = editForm.querySelector(".is-invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      try {
        setFormFeedback("edit-form-feedback", "Salvando alterações...", "info");
        const updated = await AdminAPI.updateAnimal(animalId, payload);
        populateEditForm(updated);
        setFormFeedback(
          "edit-form-feedback",
          `Perfil de "${updated.nome}" atualizado com sucesso.`,
          "info"
        );
        await loadAdminData();
      } catch (error) {
        if (error && error.status === 401) {
          handleExpiredSession();
          return;
        }
        setFormFeedback(
          "edit-form-feedback",
          (error && error.message) || "Não foi possível atualizar o animal.",
          "error"
        );
      }
    });

    editForm.addEventListener("reset", () => {
      clearAnimalFormErrors(editForm);
      setFormFeedback("edit-form-feedback", "");
    });

    const deleteBtn = document.getElementById("btn-delete-animal");
    if (deleteBtn) {
      deleteBtn.addEventListener("click", async () => {
        const animalId = editForm.elements.id ? editForm.elements.id.value.trim() : "";
        if (!animalId) {
          setFormFeedback(
            "edit-form-feedback",
            "Nenhum animal selecionado para exclusão.",
            "error"
          );
          return;
        }

        const animalName = editForm.elements.nome
          ? editForm.elements.nome.value.trim()
          : "";
        const label = animalName ? `"${animalName}" (#${animalId})` : `#${animalId}`;
        if (
          !window.confirm(
            `Tem certeza que deseja excluir o animal ${label}? Esta ação não pode ser desfeita.`
          )
        ) {
          return;
        }

        deleteBtn.disabled = true;
        try {
          setFormFeedback("edit-form-feedback", "Excluindo animal...", "info");
          await AdminAPI.deleteAnimal(animalId);
          clearEditFormSelection();
          await loadAdminData();
          setFormFeedback(
            "edit-form-feedback",
            `Animal ${label} excluído com sucesso.`,
            "info"
          );
        } catch (error) {
          if (error && error.status === 401) {
            handleExpiredSession();
            return;
          }
          setFormFeedback(
            "edit-form-feedback",
            (error && error.message) ||
              "Não foi possível excluir o animal.",
            "error"
          );
        } finally {
          deleteBtn.disabled = false;
        }
      });
    }
  }
}

/* ==========================================================================
   Solicitações de Adoção: Listagem, Detalhes e Aprovação/Recusa
   ========================================================================== */

const REQUEST_STATUS_META = {
  pendente: { label: "Pendente", className: "is-pending" },
  aprovada: { label: "Aprovada", className: "is-approved" },
  recusada: { label: "Recusada", className: "is-rejected" },
};

const AdoptionRequestsState = {
  items: [],
  selectedId: null,
  filter: "todos",
};

function renderAdoptionRequestsTable() {
  const tbody = document.getElementById("requests-tbody");
  if (!tbody) return;

  const filtered = AdoptionRequestsState.items.filter((item) => {
    if (AdoptionRequestsState.filter === "todos") return true;
    return item.status === AdoptionRequestsState.filter;
  });

  tbody.textContent = "";

  if (!filtered.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.className = "table-empty-cell";
    cell.textContent = "Nenhuma solicitação de adoção registrada no momento.";
    row.appendChild(cell);
    tbody.appendChild(row);
    return;
  }

  const fragment = document.createDocumentFragment();

  filtered.forEach((request) => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.textContent = request.nome_completo || "-";

    const animalCell = document.createElement("td");
    animalCell.textContent = request.animal_nome || "Não especificado";

    const cityCell = document.createElement("td");
    cityCell.textContent = request.cidade || "-";

    const statusCell = document.createElement("td");
    const statusMeta =
      REQUEST_STATUS_META[request.status] || REQUEST_STATUS_META.pendente;
    const badge = document.createElement("span");
    badge.className = `request-status-badge ${statusMeta.className}`;
    badge.textContent = statusMeta.label;
    statusCell.appendChild(badge);

    const actionCell = document.createElement("td");
    const viewBtn = document.createElement("button");
    viewBtn.type = "button";
    viewBtn.className = "btn btn-ghost btn-sm";
    viewBtn.textContent = "Ver detalhes";
    viewBtn.addEventListener("click", () => selectAdoptionRequest(request));
    actionCell.appendChild(viewBtn);

    row.append(nameCell, animalCell, cityCell, statusCell, actionCell);
    fragment.appendChild(row);
  });

  tbody.appendChild(fragment);
}

function selectAdoptionRequest(request) {
  const emptyBox = document.getElementById("request-detail-empty");
  const contentBox = document.getElementById("request-detail-content");
  if (!emptyBox || !contentBox || !request) return;

  AdoptionRequestsState.selectedId = request.id;
  emptyBox.hidden = true;
  contentBox.hidden = false;

  const statusMeta =
    REQUEST_STATUS_META[request.status] || REQUEST_STATUS_META.pendente;
  const badgeEl = document.getElementById("detail-status-badge");
  if (badgeEl) {
    badgeEl.className = `request-status-badge ${statusMeta.className}`;
    badgeEl.textContent = statusMeta.label;
  }

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value || "-";
  };

  setText("detail-request-id", request.id ? `#${request.id}` : "");
  setText("detail-applicant-name", request.nome_completo);
  setText("detail-animal-name", request.animal_nome || "Não especificado");
  setText("detail-applicant-email", request.email);
  setText("detail-applicant-phone", request.telefone);
  setText("detail-applicant-city", request.cidade);
  setText("detail-applicant-reason", request.motivo);
  setFormFeedback("request-action-feedback", "");
}

async function handleRequestDecision(newStatus) {
  if (!AdoptionRequestsState.selectedId) {
    setFormFeedback(
      "request-action-feedback",
      "Selecione uma solicitação antes de alterar o status.",
      "error"
    );
    return;
  }

  if (!ADMIN_API_CONFIG.enabled) {
    setFormFeedback(
      "request-action-feedback",
      "Decisão preparada. A atualização real será ativada na integração com o FastAPI.",
      "info"
    );
    return;
  }

  try {
    setFormFeedback("request-action-feedback", "Atualizando status...", "info");
    await AdminAPI.updateAdoptionRequestStatus(
      AdoptionRequestsState.selectedId,
      newStatus
    );
    await loadAdoptionRequests();
    const statusLabel =
      (REQUEST_STATUS_META[newStatus] && REQUEST_STATUS_META[newStatus].label) ||
      newStatus;
    setFormFeedback(
      "request-action-feedback",
      `Solicitação atualizada para "${statusLabel}".`,
      "info"
    );
  } catch (error) {
    if (error && error.status === 401) {
      handleExpiredSession();
      return;
    }
    setFormFeedback(
      "request-action-feedback",
      (error && error.message) || "Não foi possível atualizar a solicitação.",
      "error"
    );
    console.error(error);
  }
}

function initAdoptionRequestsPanel() {
  const filterSelect = document.getElementById("requests-status-filter");
  if (filterSelect) {
    filterSelect.addEventListener("change", () => {
      AdoptionRequestsState.filter = filterSelect.value;
      renderAdoptionRequestsTable();
    });
  }

  const approveBtn = document.getElementById("btn-approve-request");
  if (approveBtn) {
    approveBtn.addEventListener("click", () => handleRequestDecision("aprovada"));
  }

  const rejectBtn = document.getElementById("btn-reject-request");
  if (rejectBtn) {
    rejectBtn.addEventListener("click", () => handleRequestDecision("recusada"));
  }

  const pendingBtn = document.getElementById("btn-pending-request");
  if (pendingBtn) {
    pendingBtn.addEventListener("click", () => handleRequestDecision("pendente"));
  }
}

document.addEventListener("DOMContentLoaded", initAdminApp);
