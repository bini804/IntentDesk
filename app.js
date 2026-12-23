const sample = `Access | I forgot my password
Access | password reset link expired
Access | cannot login to account
Access | account login code missing
Billing | invoice shows a duplicate charge
Billing | please refund my payment
Billing | duplicate payment on invoice
Billing | refund the extra charge
Delivery | track my parcel
Delivery | parcel delivery is late
Delivery | missing shipment tracking number
Delivery | track a late shipment`;

const percent = n => (100*n).toFixed(1) + '%';
let report;
function analyze() {
  report = null;
  $('output').innerHTML = '';
  $('status').textContent = '';
  attempt(() => {
    const rows = parseTraining($('training').value);
    const words = tokenize($('message').value);
    if (!words.length) throw Error('Type a ticket first.');
    const prediction = fit(rows)(words);
    const evaluation = evaluate(rows);
    report = {message:$('message').value, prediction, evaluation};
    const {decision, scores, evidence, unknown} = prediction;
    const {labels, matrix, errors, accuracy} = evaluation;
    $('output').innerHTML = stats([['Route',decision || 'Review'],['Known tokens',evidence.length+'/'+words.length],['Holdout accuracy',percent(accuracy)]]) +
      '<h2>Model scores</h2>' + scores.map(s =>
        '<div class="row"><b>'+escapeText(s.label)+'</b><small>'+percent(s.probability)+'</small></div>'+
        '<div class="track"><span style="width:'+percent(s.probability)+'"></span></div>').join('') +
      (decision ? '' : '<p>Manual review needed because of a tie or no known words.</p>') +
      '<article><h2>Word evidence</h2><p>Positive values favor '+escapeText(scores[0].label)+' over '+escapeText(scores[1].label)+
      '. Values are log likelihood ratios.</p><div class="evidence">' +
      evidence.map(e => '<span class="tag">'+escapeText(e.word)+' '+(e.delta>0?'+':'')+e.delta.toFixed(2)+'</span>').join('') +
      '</div><small>Ignored words · '+escapeText(unknown.join(', ') || 'None')+'</small></article>' +
      '<h2>Leave-one-out audit</h2><small>Rows show actual labels. Columns show predictions.</small>'+
      '<div class="scroll"><table><thead><tr><th>Actual</th>'+labels.concat('Review*').map(l => '<th>'+escapeText(l)+'</th>').join('')+
      '</tr></thead><tbody>'+matrix.map((line,i) => '<tr><th>'+escapeText(labels[i])+'</th>'+
        line.map((v,j) => '<td class="'+(i===j?'hit':v?'miss':'')+'">'+v+'</td>').join('')+'</tr>').join('')+
      '</tbody></table></div><small>* No decision</small><details><summary>Inspect errors ('+errors.length+')</summary>'+
      errors.map(e => '<article>Row '+e.row+' · '+escapeText(e.expected)+' → '+escapeText(e.predicted || 'Review')+
      '<br>'+escapeText(e.text)+'</article>').join('')+'</details>';
  });
}
$('reset').onclick = () => {
  $('training').value = sample;
  $('message').value = 'Please refund a duplicate charge on my invoice';
  analyze();
};
$('train').onclick = analyze;
$('export').onclick = () => { analyze(); if (report) download(report); };
$('message').oninput = $('training').oninput = () => {
  $('status').textContent = 'Inputs changed. Train again to refresh results.';
};
$('reset').click();
