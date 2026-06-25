(() => {
  "use strict";

  const rootData = document.documentElement.dataset;
  const bodyData = document.body ? document.body.dataset : {};

  const config = {
    publicUrl: readData("publicUrl", window.location.protocol.startsWith("http") ? window.location.href : ""),
    contactEmail: readData("contactEmail", ""),
    contactWorkEmail: readData("contactWorkEmail", ""),
    vcard: {
      name: readData("vcardName", readData("profileName", "")),
      title: readData("vcardTitle", ""),
      organization: readData("vcardOrg", ""),
      email: readData("vcardEmail", readData("contactEmail", "")),
      workEmail: readData("vcardWorkEmail", readData("contactWorkEmail", "")),
      note: readData("vcardNote", ""),
      url: readData("publicUrl", ""),
    },
  };

  document.addEventListener("DOMContentLoaded", () => {
    setupCopyButtons();
    setupQrCode();
    setupVcardDownload();
    setupExternalLinkFeedback();
  });

  function readData(key, fallback) {
    return rootData[key] || bodyData[key] || fallback;
  }

  function setupCopyButtons() {
    document.querySelectorAll("[data-copy-contact]").forEach((button) => {
      button.addEventListener("click", async () => {
        const type = button.dataset.copyContact;
        const value =
          button.dataset.copyValue ||
          (type === "email" ? config.contactEmail : "") ||
          (type === "workEmail" ? config.contactWorkEmail : "");

        if (!value) {
          announce("コピーする連絡先が未設定です。", button);
          return;
        }

        try {
          await copyText(value);
          announce("メールアドレスをコピーしました。", button);
        } catch {
          announce("コピーできませんでした。手動で選択してください。", button);
        }
      });
    });
  }

  async function copyText(value) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return;
    }

    const input = document.createElement("textarea");
    input.value = value;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.left = "-9999px";
    document.body.append(input);
    input.select();

    try {
      if (!document.execCommand("copy")) {
        throw new Error("Copy command failed.");
      }
    } finally {
      input.remove();
    }
  }

  function setupQrCode() {
    const container = document.querySelector("[data-qr-code]");
    if (!container) return;

    const url = container.dataset.qrValue || config.publicUrl;
    const label = container.dataset.qrLabel || "ポートフォリオ";
    container.replaceChildren();

    if (!url) {
      container.textContent = "公開URL設定後にQRを表示します。";
      return;
    }

    const image = document.createElement("img");
    image.alt = `${label}のQRコード`;
    image.width = 138;
    image.height = 138;
    image.loading = "lazy";
    image.src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=${encodeURIComponent(url)}`;

    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = url;

    container.append(image, link);
  }

  function setupVcardDownload() {
    document.querySelectorAll("[data-vcard-download]").forEach((link) => {
      link.addEventListener("click", () => {
        const vcard = createVcard(config.vcard);
        const blob = new Blob([vcard], { type: "text/vcard;charset=utf-8" });
        const url = URL.createObjectURL(blob);

        link.href = url;
        link.download = link.dataset.vcardFilename || "contact.vcf";
        window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      });
    });
  }

  function createVcard(data) {
    const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${escapeVcard(data.name)}`];

    if (data.organization) lines.push(`ORG:${escapeVcard(data.organization)}`);
    if (data.title) lines.push(`TITLE:${escapeVcard(data.title)}`);
    if (data.email) lines.push(`EMAIL;TYPE=HOME,INTERNET:${escapeVcard(data.email)}`);
    if (data.workEmail) lines.push(`EMAIL;TYPE=WORK,INTERNET:${escapeVcard(data.workEmail)}`);
    if (data.url) lines.push(`URL:${escapeVcard(data.url)}`);
    if (data.note) lines.push(`NOTE:${escapeVcard(data.note)}`);

    lines.push("END:VCARD");
    return `${lines.join("\r\n")}\r\n`;
  }

  function escapeVcard(value) {
    return String(value)
      .replaceAll("\\", "\\\\")
      .replaceAll("\n", "\\n")
      .replaceAll("\r", "")
      .replaceAll(";", "\\;")
      .replaceAll(",", "\\,");
  }

  function setupExternalLinkFeedback() {
    document.querySelectorAll('a[href^="http"]').forEach((link) => {
      link.addEventListener("click", () => {
        link.dataset.linkState = "opening";
        window.setTimeout(() => {
          delete link.dataset.linkState;
        }, 1400);
      });
    });
  }

  function announce(message, source) {
    const scopedStatus = source.closest("[data-card]")?.querySelector("[data-action-status]");
    const globalStatus = document.querySelector("[data-action-status]");
    const status = scopedStatus || globalStatus;

    if (status) status.textContent = message;
    source.dataset.state = "active";

    window.setTimeout(() => {
      delete source.dataset.state;
      if (status && status.textContent === message) {
        status.textContent = "";
      }
    }, 2200);
  }
})();
