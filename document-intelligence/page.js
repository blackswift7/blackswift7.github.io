"use strict";

// Shows saved output from the real pipeline. Nothing is computed here.
const element = id => document.getElementById(id);
const labels = {
  document_name: "Document name",
  parties: "Parties",
  agreement_date: "Agreement date",
  governing_law: "Governing law",
  renewal_notice_period: "Renewal notice period",
};
const reasons = {
  absent_key: "No candidate field was supplied.",
  explicit_null: "The model and rules found nothing in the contract.",
  no_supported_page_witness: "The checker found no wording in the contract that confirms this value.",
  int_type: "The duration must use an integer.",
  greater_than: "The duration must be positive.",
  literal_error: "The value does not use a supported unit.",
  string_type: "The field must be text.",
  list_type: "Parties must be a list of names.",
  too_short: "Supply at least two party names.",
  value_error: "The value failed the field validation rule.",
};
let displayed;

function node(tag, name, text) {
  const result = document.createElement(tag);
  if (name) result.className = name;
  if (text !== undefined) result.textContent = text;
  return result;
}

function renderSource(number, quote = "", jump = false) {
  const page = displayed.pages.find(item => item.page === number);
  if (!page) return;
  for (const button of element("pages").children) {
    if (Number(button.dataset.page) === number) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  const caption = element("source-caption");
  caption.textContent = "Page " + number + (quote ? ", evidence highlighted" : ", extracted text");
  const body = element("text");
  const text = quote ? page.text.trim().replace(/\s+/gu, " ") : page.text;
  const index = quote ? text.indexOf(quote) : -1;
  body.replaceChildren();
  if (index >= 0) {
    body.append(text.slice(0, index), node("mark", "", quote), text.slice(index + quote.length));
  } else {
    body.textContent = text || "No text on this page.";
  }
  body.scrollTop = 0;
  if (jump) {
    element("source").scrollIntoView({block: "nearest"});
    body.focus({preventScroll: true});
    const highlight = body.querySelector("mark");
    if (highlight) highlight.scrollIntoView({block: "nearest"});
  }
}

// The sign repeats what the colour says, for people who cannot tell the colours apart.
function statusBadge(status) {
  const [style, sign] = {verified: ["verified", "✓"], invalid: ["invalid", "✕"]}[status] || ["review", "!"];
  const badge = node("span", "badge fw-semibold status-" + style);
  const mark = node("span", "me-1", sign);
  mark.setAttribute("aria-hidden", "true");
  badge.append(mark, status[0].toUpperCase() + status.slice(1));
  return badge;
}

function displayValue(value) {
  if (Array.isArray(value)) return value.join("; ");
  if (value !== null && typeof value === "object" && Object.hasOwn(value, "unit")) return String(value.value) + " " + value.unit;
  return typeof value === "string" ? value : JSON.stringify(value);
}

function render(data) {
  displayed = data;
  const audit = data.audit;
  element("contract-title").textContent = data.label;
  element("note").textContent = data.note;
  const verified = Object.values(audit.fields).filter(field => field.status === "verified").length;
  element("count").textContent = verified + " of " + Object.keys(labels).length + " fields verified";
  element("json").textContent = JSON.stringify(audit.accepted, null, 2);
  const fields = element("fields");
  fields.replaceChildren();
  for (const [key, label] of Object.entries(labels)) {
    const item = audit.fields[key];
    const article = node("article", "p-3 border-bottom");
    const header = node("div", "d-flex align-items-center justify-content-between gap-2 mb-1");
    header.append(node("h4", "h6 mb-0", label), statusBadge(item.status));
    article.append(header);
    if (item.status === "verified") {
      article.append(node("p", "mb-0 text-break-anywhere", displayValue(item.value)));
    } else {
      const summary = item.candidate === null ? "No value found" : "Withheld candidate: " + (item.status === "invalid" ? JSON.stringify(item.candidate) : displayValue(item.candidate));
      article.append(node("p", "mb-0 text-break-anywhere", summary));
      const removed = data.withheld[key];
      if (removed) article.append(node("p", "small text-body-secondary mb-0", "The model answered “" + displayValue(removed) + "”. The contract does not support it, so it was removed."));
      else if (item.reason) article.append(node("p", "small text-body-secondary mb-0", reasons[item.reason] || "The field needs review (" + item.reason + ")."));
    }
    if (item.evidence) {
      const {page, quote} = item.evidence;
      const block = node("blockquote", "evidence small text-body-secondary text-break-anywhere ps-3 mt-2 mb-0");
      const button = node("button", "btn btn-sm btn-quiet me-2", "Page " + page);
      button.type = "button";
      button.setAttribute("aria-label", "Show evidence for " + label.toLowerCase() + " on page " + page);
      button.addEventListener("click", () => renderSource(page, quote, true));
      block.append(button, " “" + quote + "”");
      article.append(block);
    }
    fields.append(article);
  }
  const pages = element("pages");
  pages.replaceChildren();
  for (const page of data.pages) {
    const button = node("button", "btn btn-sm btn-quiet", String(page.page));
    button.dataset.page = String(page.page);
    button.type = "button";
    button.setAttribute("aria-label", "Read page " + page.page);
    button.addEventListener("click", () => renderSource(page.page));
    pages.append(button);
  }
  if (data.pages.length) renderSource(data.pages[0].page);
}

fetch("contracts.json").then(response => {
  if (!response.ok) throw new Error();
  return response.json();
}).then(contracts => {
  const buttons = contracts.map((data, index) => {
    const button = node("button", "btn btn-quiet", data.label);
    button.type = "button";
    button.addEventListener("click", () => show(index));
    return button;
  });
  const show = index => {
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    render(contracts[index]);
  };
  element("contracts").append(...buttons);
  show(1);
}).catch(() => { element("contract-title").textContent = "The contracts did not load. Reload the page to try again."; });
