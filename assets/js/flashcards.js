/* Flashcard widget for the 50.046 notes.
   Each .fc-widget holds one or more <script type="application/json" class="fc-deck"> blocks.
   Round logic: "Got it" removes a card from the round, "Again" sends it to the back.
   The round ends when every card is marked "Got it". */
(function () {
  "use strict";

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function init(root) {
    if (root.dataset.ready) return;
    root.dataset.ready = "1";

    var all = [];
    var multi = root.querySelectorAll(".fc-deck").length > 1;
    root.querySelectorAll(".fc-deck").forEach(function (s) {
      var cards = [];
      try { cards = JSON.parse(s.textContent); } catch (e) { cards = []; }
      cards.forEach(function (c) { all.push({ q: c.q, a: c.a, tag: multi ? s.dataset.title : "" }); });
    });
    if (!all.length) return;

    var queue, known, flipped, again;

    // ---- build UI ----
    var head = el("div", "fc-head");
    var counter = el("span", "fc-counter");
    var bar = el("div", "fc-bar"); var fill = el("div", "fc-fill"); bar.appendChild(fill);
    head.appendChild(counter); head.appendChild(bar);

    var card = el("button", "fc-card");
    card.type = "button";
    card.setAttribute("aria-live", "polite");
    var inner = el("div", "fc-inner");
    var front = el("div", "fc-face fc-front");
    var back = el("div", "fc-face fc-back");
    var tagF = el("div", "fc-tag"), tagB = el("div", "fc-tag");
    var qLabel = el("div", "fc-label", "Question"), aLabel = el("div", "fc-label", "Answer");
    var qText = el("div", "fc-text"), aText = el("div", "fc-text");
    var hint = el("div", "fc-hint", "Click or press Space to flip");
    front.appendChild(tagF); front.appendChild(qLabel); front.appendChild(qText); front.appendChild(hint);
    back.appendChild(tagB); back.appendChild(aLabel); back.appendChild(aText);
    inner.appendChild(front); inner.appendChild(back); card.appendChild(inner);

    var done = el("div", "fc-done");
    var doneMsg = el("p", "fc-done-msg");
    var restartBtn = el("button", "fc-btn fc-primary", "Start again");
    restartBtn.type = "button";
    done.appendChild(doneMsg); done.appendChild(restartBtn);

    var controls = el("div", "fc-controls");
    function btn(label, cls, title) { var b = el("button", "fc-btn " + (cls || ""), label); b.type = "button"; if (title) b.title = title; return b; }
    var prevBtn = btn("←", "", "Previous card (←)");
    var againBtn = btn("Again", "fc-again", "Review this card later in the round (A)");
    var gotBtn = btn("Got it", "fc-got", "Remove from this round (G)");
    var nextBtn = btn("→", "", "Next card (→)");
    var shuffleBtn = btn("Shuffle", "fc-ghost", "Shuffle the remaining cards");
    var resetBtn = btn("Reset", "fc-ghost", "Restart with all cards");
    [prevBtn, againBtn, gotBtn, nextBtn].forEach(function (b) { controls.appendChild(b); });
    var tools = el("div", "fc-tools");
    tools.appendChild(shuffleBtn); tools.appendChild(resetBtn);
    var keys = el("span", "fc-keys", "Keys: Space flip · ← → move · G got it · A again");
    tools.appendChild(keys);

    root.appendChild(head); root.appendChild(card); root.appendChild(done);
    root.appendChild(controls); root.appendChild(tools);

    // ---- state ----
    var pos = 0;
    function start(doShuffle) {
      queue = all.slice();
      if (doShuffle) shuffle(queue);
      known = 0; again = 0; pos = 0;
      render();
    }

    function render() {
      var total = all.length;
      fill.style.width = (100 * known / total) + "%";
      if (!queue.length) {
        counter.textContent = "Round complete · " + total + " / " + total + " known";
        doneMsg.textContent = "You've marked all " + total + " cards as known" +
          (again ? " (" + again + " needed another look)." : " on the first pass.");
        card.hidden = true; controls.hidden = true; done.hidden = false;
        return;
      }
      card.hidden = false; controls.hidden = false; done.hidden = true;
      if (pos >= queue.length) pos = 0;
      if (pos < 0) pos = queue.length - 1;
      var c = queue[pos];
      flipped = false;
      card.classList.remove("is-flipped");
      tagF.textContent = tagB.textContent = c.tag || "";
      qText.textContent = c.q;
      aText.textContent = c.a;
      counter.textContent = "Card " + (pos + 1) + " of " + queue.length + " left · " + known + " known";
      card.setAttribute("aria-label", "Question: " + c.q + ". Press to reveal the answer.");
    }

    function flip() {
      if (!queue.length) return;
      flipped = !flipped;
      card.classList.toggle("is-flipped", flipped);
      card.setAttribute("aria-label", flipped ? "Answer: " + queue[pos].a : "Question: " + queue[pos].q);
    }
    function move(d) { if (!queue.length) return; pos = (pos + d + queue.length) % queue.length; render(); }
    function gotIt() { if (!queue.length) return; queue.splice(pos, 1); known++; render(); }
    function reviewAgain() {
      if (!queue.length) return;
      var c = queue.splice(pos, 1)[0]; queue.push(c); again++;
      if (pos >= queue.length) pos = 0;
      render();
    }

    card.addEventListener("click", flip);
    prevBtn.addEventListener("click", function () { move(-1); });
    nextBtn.addEventListener("click", function () { move(1); });
    gotBtn.addEventListener("click", gotIt);
    againBtn.addEventListener("click", reviewAgain);
    shuffleBtn.addEventListener("click", function () { shuffle(queue); pos = 0; render(); });
    resetBtn.addEventListener("click", function () { start(false); });
    restartBtn.addEventListener("click", function () { start(true); });

    root.tabIndex = -1;
    root.addEventListener("keydown", function (e) {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      var k = e.key;
      if (k === " " || k === "Enter") { if (e.target === card || e.target === root) { e.preventDefault(); flip(); } }
      else if (k === "ArrowRight") { e.preventDefault(); move(1); }
      else if (k === "ArrowLeft") { e.preventDefault(); move(-1); }
      else if (k === "g" || k === "G") { gotIt(); }
      else if (k === "a" || k === "A") { reviewAgain(); }
    });

    start(false);
  }

  function boot() { document.querySelectorAll(".fc-widget").forEach(init); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
