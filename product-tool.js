const form = document.getElementById("productForm");
const fileInput = document.getElementById("productImages");
const chooseImages = document.getElementById("chooseImages");
const imagePreview = document.getElementById("imagePreview");
const formMessage = document.getElementById("formMessage");
const submitButton = document.getElementById("submitButton");
const jobSection = document.getElementById("jobSection");
const jobStage = document.getElementById("jobStage");
const jobProgressText = document.getElementById("jobProgressText");
const jobProgressBar = document.getElementById("jobProgressBar");
const stepList = document.getElementById("stepList");
const resultSection = document.getElementById("resultSection");
const copyCard = document.getElementById("copyCard");
const galleryGrid = document.getElementById("galleryGrid");
const detailPageCard = document.getElementById("detailPageCard");
const socialCard = document.getElementById("socialCard");
const downloadZip = document.getElementById("downloadZip");

let pollTimer = null;
const apiBase = window.PRODUCT_IMAGE_API_BASE || "";

if (chooseImages) {
  chooseImages.addEventListener("click", () => fileInput?.click());
}

if (fileInput) {
  fileInput.addEventListener("change", renderImagePreview);
}

if (form) {
  form.addEventListener("submit", handleSubmit);
}

function renderImagePreview() {
  if (!imagePreview || !fileInput) return;
  imagePreview.innerHTML = "";
  const files = Array.from(fileInput.files || []);
  for (const file of files.slice(0, 4)) {
    const item = document.createElement("div");
    item.className = "preview-item";
    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    img.alt = file.name;
    img.onload = () => URL.revokeObjectURL(img.src);
    const name = document.createElement("span");
    name.textContent = file.name;
    item.append(img, name);
    imagePreview.appendChild(item);
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  clearMessage();

  const validationError = validateForm();
  if (validationError) {
    showMessage(validationError, "error");
    return;
  }

  if (location.protocol === "file:") {
    showMessage("请先启动本地服务后再生成：pnpm start，然后打开 http://localhost:8787/product-tool.html", "error");
    return;
  }

  const formData = new FormData(form);
  const files = Array.from(fileInput.files || []).slice(0, 4);
  formData.delete("images");
  for (const file of files) {
    formData.append("images", file);
  }

  setSubmitting(true);
  try {
    await ensureApiAvailable();
    const response = await fetch(apiUrl("/api/product-image-jobs"), {
      method: "POST",
      body: formData
    });
    const data = await readJson(response);
    if (!response.ok) {
      throw new Error(data.message || "任务创建失败。");
    }
    showMessage("任务已创建，正在生成素材包。", "success");
    startPolling(data.jobId);
  } catch (error) {
    showMessage(error.message || "生成失败，请稍后重试。", "error");
    setSubmitting(false);
  }
}

function validateForm() {
  const files = Array.from(fileInput?.files || []);
  if (!files.length) return "请至少上传 1 张产品图。";
  if (files.length > 4) return "最多只能上传 4 张产品图。";

  for (const file of files) {
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      return "图片格式只支持 jpg、png、webp、gif。";
    }
    if (file.size > 10 * 1024 * 1024) {
      return "单张图片不能超过 10MB，请压缩后再上传。";
    }
  }

  const productName = form.productName.value.trim();
  const category = form.category.value.trim();
  const audience = form.audience.value.trim();
  if (!productName) return "请填写产品名称。";
  if (!category) return "请填写产品品类。";
  if (!audience) return "请填写目标人群。";
  return "";
}

function startPolling(jobId) {
  if (!jobId) return;
  if (pollTimer) clearInterval(pollTimer);
  jobSection.hidden = false;
  jobSection.scrollIntoView({ behavior: "smooth", block: "start" });
  updateDownloadLink(jobId);

  pollJob(jobId);
  pollTimer = setInterval(() => pollJob(jobId), 2500);
}

async function pollJob(jobId) {
  try {
    const response = await fetch(apiUrl(`/api/product-image-jobs/${encodeURIComponent(jobId)}`));
    const data = await readJson(response);
    if (!response.ok) throw new Error(data.message || "读取任务状态失败。");
    renderProgress(data);

    if (data.status === "done") {
      clearInterval(pollTimer);
      pollTimer = null;
      setSubmitting(false);
      renderResult(data.result, jobId);
    }

    if (data.status === "failed") {
      clearInterval(pollTimer);
      pollTimer = null;
      setSubmitting(false);
      showMessage(data.error || "生成失败，请检查接口密钥或稍后重试。", "error");
    }
  } catch (error) {
    clearInterval(pollTimer);
    pollTimer = null;
    setSubmitting(false);
    showMessage(error.message || "读取任务状态失败。", "error");
  }
}

function renderProgress(data) {
  const progress = Math.max(0, Math.min(100, Number(data.progress || 0)));
  jobStage.textContent = data.stage || "正在生成";
  jobProgressText.textContent = `${progress}%`;
  jobProgressBar.style.width = `${progress}%`;

  const stepIndex = progress < 20 ? 0 : progress < 36 ? 1 : progress < 46 ? 2 : progress < 92 ? 3 : 4;
  Array.from(stepList.children).forEach((item, index) => {
    item.classList.toggle("active", index <= stepIndex);
  });
}

function renderResult(result, jobId) {
  if (!result) return;
  resultSection.hidden = false;
  updateDownloadLink(jobId);

  const copy = result.copywriting || {};
  copyCard.innerHTML = `
    <h3>${escapeHtml(copy.title || "商品详情页文案")}</h3>
    <p>${escapeHtml(copy.subtitle || "")}</p>
    <ul>${(copy.sellingPoints || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
    <p>${escapeHtml(result.complianceNote || "AI生成图和文案需人工核对。")}</p>
  `;

  galleryGrid.innerHTML = (result.images || []).map((image) => `
    <article class="gallery-item">
      <img src="${escapeAttribute(image.url)}" alt="${escapeAttribute(image.title)}" />
      <h3>${escapeHtml(image.title)}</h3>
      <p>${escapeHtml(image.prompt || "")}</p>
    </article>
  `).join("");

  detailPageCard.innerHTML = `
    <h3>详情页结构</h3>
    ${(result.detailPageSections || []).map((section) => `
      <p><strong>${escapeHtml(section.title || "")}</strong><br />${escapeHtml(section.body || "")}</p>
    `).join("")}
  `;

  const social = result.socialPosts || {};
  socialCard.innerHTML = `
    <h3>引流文案</h3>
    <p><strong>抖音：</strong>${escapeHtml(social.douyin || "")}</p>
    <p><strong>朋友圈：</strong>${escapeHtml(social.moments || "")}</p>
  `;

  resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

function updateDownloadLink(jobId) {
  if (downloadZip) {
    downloadZip.href = apiUrl(`/api/product-image-jobs/${encodeURIComponent(jobId)}/download`);
  }
}

async function ensureApiAvailable() {
  const response = await fetch(apiUrl("/api/health"));
  if (!response.ok) {
    throw new Error("当前公开页面还没有连接生图后端。GitHub Pages 只能展示静态页面，真实生图需要先部署后端服务。");
  }
  const data = await readJson(response);
  if (!data.hasApiKey) {
    throw new Error("后端还没有配置小鸡聚合 AI 密钥，请先配置 XIAOJI_API_KEY。");
  }
}

function apiUrl(path) {
  return `${apiBase}${path}`;
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

function setSubmitting(isSubmitting) {
  submitButton.disabled = isSubmitting;
  submitButton.textContent = isSubmitting ? "正在生成，请稍等..." : "生成商品详情页素材包";
}

function showMessage(message, type) {
  formMessage.textContent = message;
  formMessage.className = `form-message ${type}`;
}

function clearMessage() {
  showMessage("", "");
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll("`", "&#096;");
}
