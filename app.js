/*
 * app.js — wires the static quote form to calc.js.
 * No network, no storage, no cookies, no history/location persistence.
 * State lives only in this page's DOM; refreshing clears the form.
 */
(function () {
  'use strict';

  var form = document.getElementById('quote-form');
  var calc = window.QuoteCalc;
  if (!form || !calc) {
    return;
  }

  var lineItemsEl = document.getElementById('line-items');
  var previewEl = document.getElementById('quote-preview');
  var errorsEl = document.getElementById('form-errors');
  var printButton = document.getElementById('print-quote');
  var proButton = document.getElementById('pro-button');
  var proStatus = document.getElementById('pro-status');
  var presets = Array.isArray(window.QUOTE_PRESETS) ? window.QUOTE_PRESETS : [];
  var lineCounter = 0;
  var usd = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  });

  function formatUsd(cents) {
    return usd.format(cents / 100);
  }

  function formatNumber(value) {
    var number = Number(value);
    if (!Number.isFinite(number)) {
      return String(value);
    }
    return String(Math.round(number * 100) / 100);
  }

  function todayLocal() {
    var now = new Date();
    var year = now.getFullYear();
    var month = String(now.getMonth() + 1).padStart(2, '0');
    var day = String(now.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  }

  function field(name) {
    return form.querySelector('[name="' + name + '"]');
  }

  function readQuote() {
    var lines = Array.prototype.map.call(
      form.querySelectorAll('[data-line]'),
      function (row) {
        return {
          description: row.querySelector('[name="description"]').value,
          qty: row.querySelector('[name="qty"]').value,
          unit: row.querySelector('[name="unit"]').value,
          unitPrice: row.querySelector('[name="unitPrice"]').value,
          markupPct: row.querySelector('[name="markupPct"]').value
        };
      }
    );
    return {
      businessName: field('businessName').value,
      clientName: field('clientName').value,
      projectTitle: field('projectTitle').value,
      issueDate: field('issueDate').value,
      validityDays: field('validityDays').value,
      taxRate: field('taxRate').value,
      depositPct: field('depositPct').value,
      notes: field('notes').value,
      lines: lines
    };
  }

  function makeField(labelText, input, id) {
    var wrapper = document.createElement('div');
    wrapper.className = 'field';
    var label = document.createElement('label');
    label.setAttribute('for', id);
    label.textContent = labelText;
    wrapper.appendChild(label);
    wrapper.appendChild(input);
    return wrapper;
  }

  function makeInput(type, name, value, id, attributes) {
    var input = document.createElement('input');
    input.setAttribute('type', type);
    input.setAttribute('name', name);
    input.setAttribute('id', id);
    input.value = value === undefined || value === null ? '' : String(value);
    if (attributes) {
      Object.keys(attributes).forEach(function (key) {
        input.setAttribute(key, attributes[key]);
      });
    }
    return input;
  }

  function makeLineRow(line) {
    lineCounter += 1;
    var index = lineCounter;
    var row = document.createElement('div');
    row.className = 'line-item';
    row.setAttribute('data-line', '');

    var fields = document.createElement('div');
    fields.className = 'line-fields';

    var desc = makeInput('text', 'description', line.description, 'line-description-' + index, {
      maxlength: '160',
      placeholder: 'e.g. Replace receptacles'
    });
    var descField = makeField('Description', desc, desc.id);
    descField.className = 'field line-desc';
    fields.appendChild(descField);

    var qty = makeInput('number', 'qty', line.qty, 'line-qty-' + index, {
      min: '0',
      step: '0.01'
    });
    fields.appendChild(makeField('Quantity', qty, qty.id));

    var unit = document.createElement('select');
    unit.setAttribute('name', 'unit');
    unit.setAttribute('id', 'line-unit-' + index);
    ['each', 'hour', 'day', 'job', 'sq ft'].forEach(function (value) {
      var option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      if (value === line.unit) {
        option.selected = true;
      }
      unit.appendChild(option);
    });
    fields.appendChild(makeField('Unit', unit, unit.id));

    var price = makeInput('number', 'unitPrice', line.unitPrice, 'line-unitPrice-' + index, {
      min: '0',
      step: '0.01'
    });
    fields.appendChild(makeField('Unit price (USD)', price, price.id));

    var markup = makeInput('number', 'markupPct', line.markupPct, 'line-markupPct-' + index, {
      min: '0',
      max: '500',
      step: '0.01'
    });
    fields.appendChild(makeField('Markup (%)', markup, markup.id));

    var actionField = document.createElement('div');
    actionField.className = 'field line-actions';
    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'btn-ghost remove-line';
    remove.textContent = 'Remove';
    actionField.appendChild(remove);
    fields.appendChild(actionField);

    row.appendChild(fields);
    return row;
  }

  function renderLines(lines) {
    lineItemsEl.textContent = '';
    lines.forEach(function (line) {
      lineItemsEl.appendChild(makeLineRow(line));
    });
  }

  function loadPreset(id) {
    var preset = presets.filter(function (item) {
      return item.id === id;
    })[0];
    if (!preset) {
      return;
    }
    renderLines(preset.lines);
    field('taxRate').value = '8.25';
    field('depositPct').value = '25';
    field('validityDays').value = '30';
    update();
  }

  function appendEmptyLine() {
    lineItemsEl.appendChild(
      makeLineRow({ description: '', qty: 1, unit: 'each', unitPrice: 0, markupPct: 0 })
    );
    update();
  }

  function addText(container, text, className) {
    var element = document.createElement(className === 'strong' ? 'strong' : 'span');
    if (className && className !== 'strong') {
      element.className = className;
    }
    element.textContent = text;
    container.appendChild(element);
    return element;
  }

  function addParagraph(container, label, value) {
    var paragraph = document.createElement('p');
    if (label) {
      addText(paragraph, label + ': ', 'strong');
    }
    paragraph.appendChild(document.createTextNode(value));
    container.appendChild(paragraph);
    return paragraph;
  }

  function renderPreview(quote, result) {
    previewEl.textContent = '';
    var article = document.createElement('article');
    article.className = 'quote-sheet';

    var heading = document.createElement('h3');
    heading.textContent = 'QUOTE';
    article.appendChild(heading);

    var business = quote.businessName.trim();
    addParagraph(article, 'Business name', business || 'Contractor quote');
    addParagraph(article, 'Client', quote.clientName.trim() || '—');
    addParagraph(article, 'Project', quote.projectTitle.trim() || '—');
    addParagraph(article, 'Issue date', quote.issueDate);
    addParagraph(article, 'Valid until', result.validUntil || '—');

    var table = document.createElement('table');
    var thead = document.createElement('thead');
    var headRow = document.createElement('tr');
    ['Description', 'Qty', 'Unit', 'Unit price', 'Markup', 'Amount'].forEach(function (label) {
      var th = document.createElement('th');
      th.setAttribute('scope', 'col');
      th.textContent = label;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    var tbody = document.createElement('tbody');
    result.lines.forEach(function (line) {
      var row = document.createElement('tr');
      [
        line.description,
        formatNumber(line.qty),
        line.unit,
        formatUsd(Math.round(line.unitPrice * 100)),
        formatNumber(line.markupPct) + '%',
        formatUsd(line.amountCents)
      ].forEach(function (value) {
        var td = document.createElement('td');
        td.textContent = value;
        row.appendChild(td);
      });
      tbody.appendChild(row);
    });
    table.appendChild(tbody);
    article.appendChild(table);

    var totals = document.createElement('div');
    totals.className = 'quote-totals';
    addParagraph(totals, 'Subtotal', formatUsd(result.subtotalCents));
    addParagraph(
      totals,
      'Tax (' + formatNumber(quote.taxRate) + '%)',
      formatUsd(result.taxCents)
    );
    addParagraph(totals, 'Total', formatUsd(result.totalCents));
    addParagraph(
      totals,
      'Deposit (' + formatNumber(quote.depositPct) + '%)',
      formatUsd(result.depositCents)
    );
    addParagraph(totals, 'Balance', formatUsd(result.balanceCents));
    article.appendChild(totals);

    var notes = quote.notes.trim();
    if (notes) {
      addParagraph(article, 'Notes', notes);
    }

    var disclaimer = document.createElement('p');
    disclaimer.className = 'estimate-note';
    addText(disclaimer, 'Estimate only — not a binding quote, and not legal or tax advice.', 'strong');
    article.appendChild(disclaimer);

    previewEl.appendChild(article);
  }

  function update() {
    var quote = readQuote();
    var errors = calc.validateQuote(quote);
    if (errors.length > 0) {
      printButton.disabled = true;
      errorsEl.textContent = errors.join(' ') + ' Fix the highlighted fields to enable printing.';
      previewEl.textContent = '';
      var message = document.createElement('p');
      message.className = 'empty-preview';
      message.textContent = 'Fix the errors above to see the quote.';
      previewEl.appendChild(message);
      return;
    }

    var result = calc.calcQuote(quote);
    printButton.disabled = false;
    errorsEl.textContent = '';
    renderPreview(quote, result);
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', function (event) {
    event.preventDefault();
  });

  form.addEventListener('click', function (event) {
    var target = event.target;
    if (target.closest('.remove-line')) {
      var rows = form.querySelectorAll('[data-line]');
      if (rows.length > 1) {
        target.closest('[data-line]').remove();
      }
      update();
    }
  });

  Array.prototype.forEach.call(document.querySelectorAll('.preset'), function (button) {
    button.addEventListener('click', function () {
      loadPreset(button.getAttribute('data-preset'));
    });
  });

  document.getElementById('add-line').addEventListener('click', appendEmptyLine);
  printButton.addEventListener('click', function () {
    window.print();
  });
  proButton.addEventListener('click', function () {
    proStatus.textContent =
      'Pro has not launched yet. This page takes no payment. The waitlist link opens your own email app.';
  });

  field('issueDate').value = todayLocal();
  var initial = presets.filter(function (preset) {
    return preset.id === 'electrical';
  })[0] || presets[0];
  if (initial) {
    renderLines(initial.lines);
  }
  update();
})();
