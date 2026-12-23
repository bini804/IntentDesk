'use strict';
function tokenize(text) {
  return text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu) || [];
}

function parseTraining(source) {
  const rows = source.trim().split(/\r?\n/).filter(line => line.trim()).map((line, i) => {
    const parts = line.split('|');
    const label = parts.shift().trim();
    const words = tokenize(parts.join('|'));
    if (!label || label.length > 22 || !words.length)
      throw Error('Check training row ' + (i+1) + '. Use label | message.');
    return {label, words};
  });
  const labels = new Set(rows.map(row => row.label));
  if (labels.size < 2 || labels.size > 8 || rows.length > 120 || source.length > 16000)
    throw Error('Use 2–8 labels, at most 120 rows and 16,000 characters.');
  for (const name of labels) {
    if (rows.filter(row => row.label === name).length < 2)
      throw Error('Add another example for ' + name + '.');
  }
  return rows;
}

// Multinomial naive Bayes with add-one smoothing and empirical priors.
function fit(rows) {
  const groups = new Map(), vocab = new Set();
  for (const {label, words} of rows) {
    if (!groups.has(label)) groups.set(label, {docs:0, total:0, counts:new Map()});
    const g = groups.get(label);
    g.docs++;
    for (const word of words) {
      vocab.add(word);
      g.total++;
      g.counts.set(word, (g.counts.get(word) || 0) + 1);
    }
  }
  return function predict(words) {
    const known = words.filter(w => vocab.has(w));
    const ranking = Array.from(groups, ([label, g]) => {
      const prior = Math.log(g.docs / rows.length);
      const contributions = known.map(w =>
        Math.log(((g.counts.get(w) || 0) + 1) / (g.total + vocab.size)));
      return {label, contributions, score:contributions.reduce((sum, x) => sum + x, prior)};
    }).sort((a,b) => b.score - a.score);
    const top = ranking[0].score;
    const sum = ranking.reduce((v, r) => v + Math.exp(r.score - top), 0);
    const evidence = known.map((word,i) => ({
      word, delta:ranking[0].contributions[i] - ranking[1].contributions[i]
    })).sort((a,b) => Math.abs(b.delta) - Math.abs(a.delta));
    const scores = ranking.map(r => ({label:r.label, probability:Math.exp(r.score - top) / sum}));
    const decision = known.length && top - ranking[1].score > 1e-10 ? ranking[0].label : null;
    return {scores, decision, evidence, unknown:words.filter(w => !vocab.has(w))};
  };
}

// Each held-out document is excluded from the vocabulary as well as counts.
function evaluate(rows) {
  const labels = Array.from(new Set(rows.map(r => r.label)));
  const matrix = labels.map(() => Array(labels.length+1).fill(0));
  const errors = [];
  rows.forEach((r,i) => {
    const result = fit(rows.filter((_,j) => j !== i))(r.words);
    const col = result.decision === null ? labels.length : labels.indexOf(result.decision);
    matrix[labels.indexOf(r.label)][col]++;
    if (result.decision !== r.label)
      errors.push({row:i+1, expected:r.label, predicted:result.decision, text:r.words.join(' ')});
  });
  return {labels, matrix, errors, accuracy:1 - errors.length / rows.length};
}
if (typeof module !== 'undefined') module.exports = {tokenize, parseTraining, fit, evaluate};
