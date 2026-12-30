"use strict";

// Shows saved output from the real pipeline. Nothing is computed here.
const $ = id => document.getElementById(id);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

function sourceCard(citation) {
  const card = el("div", "card source");
  const body = el("div", "card-body p-4");
  body.append(el("h3", "h5 mb-3 text-break-anywhere", citation.title));
  // Python offsets count characters, so split by character instead of UTF-16 unit.
  const text = [...citation.passage];
  const passage = el("p", "passage text-break-anywhere");
  passage.append(text.slice(0, citation.start).join(""), el("mark", "", citation.quote), text.slice(citation.end).join(""));
  const facts = el("dl", "row small mb-0 pt-3 border-top");
  for (const [name, value] of [["Source", citation.source_type], ["Document ID", citation.doc_id], ["Passage", citation.ordinal]]) {
    facts.append(el("dt", "col-4 col-sm-3 fw-normal text-body-secondary", name), el("dd", "col-8 col-sm-9 mb-1 text-break-anywhere", value));
  }
  body.append(passage, facts);
  card.append(body);
  return card;
}

function showAnswer(data) {
  const row = el("div", "row g-3 align-items-start");
  const answers = el("div", "col-md-5");
  const source = el("div", "col-md-7");
  const list = el("div", "card");
  const buttons = [];
  const open = (index, reveal) => {
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === index));
    source.replaceChildren(sourceCard(data.citations[index]));
    // On small screens the source sits below the answers, so bring it into view.
    if (reveal) source.scrollIntoView({ block: "nearest" });
  };
  const parts = data.parts ?? [{ answer: data.answer, citation: 1 }];
  parts.forEach((part, position) => {
    const index = part.citation - 1;
    const fact = el("div", position ? "p-4 border-top" : "p-4");
    if (part.question) fact.append(el("h3", "h6 fw-normal text-body-secondary mb-1", part.question[0].toUpperCase() + part.question.slice(1)));
    fact.append(el("p", "answer text-break-anywhere mb-3", part.answer));
    const button = el("button", "btn btn-sm btn-quiet cite", `Source: ${data.citations[index].title}`);
    button.type = "button";
    button.onclick = () => open(index, true);
    buttons[index] = button;
    fact.append(button);
    list.append(fact);
  });
  answers.append(list);
  row.append(answers, source);
  $("result").replaceChildren(row);
  open(0, false);
}

function showNoEvidence(data) {
  const documents = data.closest_documents;
  const card = el("div", "card");
  const body = el("div", "card-body p-4");
  body.append(el("h3", "h4", "No answer given"),
    el("p", "text-body-secondary mb-0", data.missed
      ? "This is a miss. The documents do contain the answer, but the system could not confirm it."
      : "The documents do not cover this, so the system gives no answer instead of guessing."));
  if (documents.length) {
    body.append(el("h4", "h6 mt-4 mb-2", "Closest documents"));
    for (const hit of documents) {
      const item = el("details", "border-top py-3");
      item.append(el("summary", "fw-semibold", hit.title), el("p", "passage text-break-anywhere mt-2 mb-0", hit.passage));
      body.append(item);
    }
  }
  card.append(body);
  $("result").replaceChildren(card);
}

function show(data, buttons, index) {
  buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === index));
  $("question").textContent = data.question;
  if (data.status === "answered") showAnswer(data);
  else showNoEvidence(data);
}

fetch("answers.json").then(response => {
  if (!response.ok) throw new Error();
  return response.json();
}).then(results => {
  const buttons = results.map((data, index) => {
    const button = el("button", "btn btn-quiet", data.question);
    button.type = "button";
    button.onclick = () => {
      show(data, buttons, index);
      if (matchMedia("(max-width: 991.98px)").matches) $("question").scrollIntoView();
    };
    return button;
  });
  $("questions").append(...buttons);
  show(results[1], buttons, 1);
}).catch(() => { $("question").textContent = "The saved results did not load. Reload the page to try again."; });
