/* Lesson 05: one big miss, two loss functions.
 *
 * Reads the lesson data from <script type="application/json" id="lesson-data">,
 * which build.py fills from data.json, so the page makes no request and works
 * straight from the disk.
 *
 * [data-lab="loss"]: one slider for the second forecaster's single wrong day,
 * 0 to 14 degrees. The first forecaster stays at 2 degrees every day. For each
 * of the two rules (mean absolute error, mean squared error) two bars show the
 * two averages, and a sentence names the winner. The shorter bar wins. Each
 * rule keeps one scale for the whole slider, so the first forecaster's bars
 * never move.
 *
 * The averages print one decimal, as in the lesson, and whole numbers without
 * one. With whole degrees and seven days, two averages that print the same are
 * the same, so a printed tie is a real tie.
 */
(function () {
  "use strict";

  var FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

  function faNum(value) {
    return String(value)
      .replace(/[0-9]/g, function (d) { return FA_DIGITS.charAt(+d); })
      .replace(/\./g, "٫");
  }

  function one(x) { return faNum(x.toFixed(1).replace(/\.0$/, "")); }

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

  function sum(list) { return list.reduce(function (a, b) { return a + b; }, 0); }

  var RULES = {
    abs: function (errors) { return sum(errors.map(Math.abs)) / errors.length; },
    sq: function (errors) { return sum(errors.map(function (e) { return e * e; })) / errors.length; }
  };

  function lossLab(root, data) {
    var input = root.querySelector("[data-miss]");
    var out = root.querySelector("[data-miss-out]");
    var readout = root.querySelector("[data-readout]");
    var first = data.forecasters[0].errors, second = data.forecasters[1].errors;
    var day = second.indexOf(Math.max.apply(null, second));
    var names = data.forecasters.map(function (f) { return f.name; });
    var rows = {}, tops = {};

    Object.keys(RULES).forEach(function (rule) {
      var list = root.querySelector('[data-rule="' + rule + '"]');
      tops[rule] = Math.max(RULES[rule](first), RULES[rule](withMiss(+input.max)));
      rows[rule] = names.map(function (name) {
        var li = el("li");
        li.appendChild(el("span", "piece", name));
        var track = el("span", "track");
        track.setAttribute("aria-hidden", "true");
        var fill = el("span", "fill");
        track.appendChild(fill);
        li.appendChild(track);
        var value = el("span", "pct");
        li.appendChild(value);
        list.appendChild(li);
        return { fill: fill, value: value };
      });
    });

    function withMiss(miss) {
      return second.map(function (e, i) { return i === day ? miss : e; });
    }

    function winner(a, b) {
      return a === b ? "دو هواشناس مساوی‌اند" : (a < b ? names[0] : names[1]) + " بهتر است";
    }

    function render() {
      var miss = +input.value;
      var errors = withMiss(miss);
      out.textContent = faNum(miss);
      var said = {};
      Object.keys(RULES).forEach(function (rule) {
        var pair = [RULES[rule](first), RULES[rule](errors)];
        pair.forEach(function (v, i) {
          rows[rule][i].fill.style.width = (100 * v / tops[rule]).toFixed(2) + "%";
          rows[rule][i].value.textContent = one(v);
        });
        said[rule] = winner(pair[0], pair[1]);
      });
      readout.textContent = "";
      readout.appendChild(el("p", null, "با میانگین خطا، " + said.abs + "."));
      readout.appendChild(el("p", null, "با میانگین توان دوم خطا، " + said.sq + "."));
    }

    input.addEventListener("input", render);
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
  Array.prototype.forEach.call(document.querySelectorAll('[data-lab="loss"]'),
    function (root) { lossLab(root, data); });
})();
