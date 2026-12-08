/* Lesson 06: move the temperature and draw the next word.
 *
 * Reads the lesson data from <script type="application/json" id="lesson-data">,
 * which build.py fills from data.json, so the page makes no request and works
 * straight from the disk.
 *
 * [data-lab="temperature"]: one slider for the temperature, 0 to 3. The bars
 * show the probability of each of the three words after the prompt, computed
 * from the lesson's three invented scores: each score is divided by the
 * temperature, then turned into a probability (softmax). At 0 there is no
 * draw: the top word always comes (greedy decoding). "Draw ten times" picks
 * ten words at the current temperature and counts them.
 *
 * At 0.5, 1 and 2 the bars print the same whole percentages as the lesson's
 * list, which build.py checks against the newsletter's data.
 */
(function () {
  "use strict";

  var FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

  function faNum(value) {
    return String(value)
      .replace(/[0-9]/g, function (d) { return FA_DIGITS.charAt(+d); })
      .replace(/\./g, "٫");
  }

  // As the newsletter prints a probability: whole percents, one decimal from
  // 99.5% up, and words where rounding would claim impossible or certain.
  // Only temperature 0 is exactly certain, and it is handled by the caller.
  function percent(p) {
    if (p >= 0.995) {
      var one = (p * 100).toFixed(1);
      return one === "100.0" ? "بیش از ۹۹٫۹٪" : faNum(one) + "٪";
    }
    var whole = Math.round(p * 100);
    return whole < 1 ? "کمتر از ۱٪" : faNum(whole) + "٪";
  }

  // Whole percents that add up to 100 (largest remainder), used while every
  // word sits between 1% and 99.5%; outside that range percent() words it.
  function wholePercents(p) {
    if (!p.every(function (x) { return x >= 0.01 && x < 0.995; })) return null;
    var w = p.map(function (x) { return Math.floor(x * 100); });
    var left = 100 - w.reduce(function (a, b) { return a + b; }, 0);
    p.map(function (x, i) { return [x * 100 - w[i], i]; })
      .sort(function (a, b) { return b[0] - a[0]; })
      .slice(0, left)
      .forEach(function (r) { w[r[1]] += 1; });
    return w;
  }

  function readData() {
    var tag = document.getElementById("lesson-data");
    if (!tag) return null;
    try { return JSON.parse(tag.textContent); } catch (e) { return null; }
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function probabilities(scores, t) {
    if (t <= 0) {
      var top = scores.indexOf(Math.max.apply(null, scores));
      return scores.map(function (_, i) { return i === top ? 1 : 0; });
    }
    var max = Math.max.apply(null, scores);
    var e = scores.map(function (s) { return Math.exp((s - max) / t); });
    var z = e.reduce(function (a, b) { return a + b; }, 0);
    return e.map(function (x) { return x / z; });
  }

  function draw(p) {
    var r = Math.random(), acc = 0;
    for (var i = 0; i < p.length; i++) {
      acc += p[i];
      if (r < acc) return i;
    }
    return p.length - 1;
  }

  function tempLab(root, data) {
    var input = root.querySelector("[data-t]");
    var out = root.querySelector("[data-t-out]");
    var list = root.querySelector("[data-bars]");
    var readout = root.querySelector("[data-readout]");
    var draws = root.querySelector("[data-draws]");
    var drawBtn = root.querySelector("[data-draw]");
    var words = data.words;
    var fills = [], pcts = [];

    words.forEach(function (w) {
      var li = el("li");
      li.appendChild(el("span", "piece", "«" + w + "»"));
      var track = el("span", "track");
      track.setAttribute("aria-hidden", "true");
      var fill = el("span", "fill");
      track.appendChild(fill);
      li.appendChild(track);
      var pct = el("span", "pct");
      li.appendChild(pct);
      list.appendChild(li);
      fills.push(fill);
      pcts.push(pct);
    });

    function current() { return Math.round(+input.value * 10) / 10; }

    function render() {
      var t = current();
      var p = probabilities(data.scores, t);
      out.textContent = faNum(t);
      var whole = wholePercents(p);
      p.forEach(function (x, i) {
        fills[i].style.width = (x * 100).toFixed(2) + "%";
        // U+061C keeps «٪» on the number's side in a right-to-left line.
        pcts[i].textContent = "؜" + (t <= 0 ? (x === 1 ? faNum(100) + "٪" : "صفر")
          : whole ? faNum(whole[i]) + "٪" : percent(x));
      });
      readout.textContent = "";
      var line = t <= 0
        ? "در دمای صفر قرعه‌ای در کار نیست و همیشه «" + words[p.indexOf(1)] + "» می‌آید."
        : "دمای " + faNum(t) + (t < 1 ? ": محتمل‌ترین کلمه محتمل‌تر شده است."
          : t > 1 ? ": احتمال‌ها به هم نزدیک‌تر شده‌اند."
          : ": همان احتمال‌هایی که مدل حساب کرده است.");
      readout.appendChild(el("p", null, line));
      draws.textContent = "";
    }

    function drawTen() {
      var t = current();
      var p = probabilities(data.scores, t);
      var counts = words.map(function () { return 0; });
      draws.textContent = "";
      for (var k = 0; k < 10; k++) {
        var i = draw(p);
        counts[i] += 1;
        draws.appendChild(el("li", "tok", words[i]));
      }
      var parts = words.map(function (w, i) { return "«" + w + "» " + faNum(counts[i]) + " بار"; });
      readout.textContent = "";
      readout.appendChild(el("p", null, t <= 0
        ? "در دمای صفر قرعه‌ای در کار نیست: ده بار «" + words[p.indexOf(1)] + "»."
        : "ده قرعه در دمای " + faNum(t) + ": " + parts.join("، ") + "."));
    }

    input.addEventListener("input", render);
    drawBtn.addEventListener("click", drawTen);
    Array.prototype.forEach.call(root.querySelectorAll("[data-preset]"), function (b) {
      b.addEventListener("click", function () {
        input.value = b.getAttribute("data-preset");
        render();
      });
    });
    render();
  }

  var data = readData();
  if (!data) return;
  Array.prototype.forEach.call(document.querySelectorAll('[data-lab="temperature"]'),
    function (root) { tempLab(root, data); });
})();
