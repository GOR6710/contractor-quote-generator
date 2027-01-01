/*
 * calc.js — exact quote arithmetic for Candidate C.
 *
 * UMD: browser global `window.QuoteCalc` and CommonJS `require('./calc.js')`.
 * Exports: addDays, calcQuote, validateQuote.
 *
 * Arithmetic rules (ACCEPTANCE G3):
 *   - USD amounts are integer cents; rounding is half-up, no Number.EPSILON.
 *   - line.amountCents = round(qty * unitPriceCents * (1 + markupPct/100))
 *   - subtotalCents = sum(line.amountCents)
 *   - taxCents = round(subtotalCents * taxRate/100)
 *   - totalCents = subtotalCents + taxCents
 *   - depositCents = round(totalCents * depositPct/100)
 *   - balanceCents = totalCents - depositCents
 *   - validUntil = issueDate + validityDays using UTC calendar dates.
 * All intermediate fractions use BigInt so the result is exact before the
 * one half-up rounding step at each defined point.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QuoteCalc = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VALID_UNITS = ['job', 'hour', 'day', 'each', 'sq ft'];
  var DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

  function trim(value) {
    return String(value === null || value === undefined ? '' : value).trim();
  }

  // Parse a number (or numeric string) into an exact BigInt fraction.
  // Returns null when the value is empty or not a finite decimal number.
  function toFraction(value) {
    if (typeof value === 'number' && !Number.isFinite(value)) {
      return null;
    }
    if (typeof value === 'bigint') {
      return { num: value, den: 1n };
    }
    var text = trim(value).replace(/,/g, '');
    if (text === '') {
      return null;
    }
    var match = text.match(/^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/);
    if (!match) {
      return null;
    }
    var sign = match[1] === '-' ? -1n : 1n;
    var whole = match[2] || '';
    var fraction = match[3] || '';
    if (whole === '' && fraction === '') {
      return null;
    }
    var digits = (whole || '0') + fraction;
    var num = BigInt(digits) * sign;
    var den = 10n ** BigInt(fraction.length);
    var exponent = match[4] ? parseInt(match[4], 10) : 0;
    if (exponent > 0) {
      num *= 10n ** BigInt(exponent);
    } else if (exponent < 0) {
      den *= 10n ** BigInt(-exponent);
    }
    return { num: num, den: den };
  }

  function compareFraction(fraction, integer) {
    return fraction.num - BigInt(integer) * fraction.den;
  }

  function greaterThan(fraction, integer) {
    return compareFraction(fraction, integer) > 0n;
  }

  function lessThan(fraction, integer) {
    return compareFraction(fraction, integer) < 0n;
  }

  function greaterOrEqual(fraction, integer) {
    return compareFraction(fraction, integer) >= 0n;
  }

  function lessOrEqual(fraction, integer) {
    return compareFraction(fraction, integer) <= 0n;
  }

  // Half-up rounding for non-negative rational num/den (den > 0).
  // floor(num/den + 1/2) = floor((2*num + den) / (2*den)).
  function roundHalfUp(num, den) {
    if (den <= 0n) {
      throw new Error('denominator must be positive');
    }
    var negative = num < 0n;
    var abs = negative ? -num : num;
    var rounded = (2n * abs + den) / (2n * den);
    return negative ? -rounded : rounded;
  }

  function toNumber(bigintValue) {
    return Number(bigintValue);
  }

  function unitPriceCents(value) {
    var fraction = toFraction(value);
    if (!fraction) {
      return null;
    }
    return toNumber(roundHalfUp(fraction.num * 100n, fraction.den));
  }

  function lineAmountCents(line) {
    var qty = toFraction(line.qty);
    var price = toFraction(line.unitPrice);
    var markup = toFraction(line.markupPct);
    if (!qty || !price || !markup) {
      return null;
    }
    var priceCents = roundHalfUp(price.num * 100n, price.den);
    // qty * priceCents * (1 + markupPct/100)
    var numerator = qty.num * priceCents * (markup.den * 100n + markup.num);
    var denominator = qty.den * markup.den * 100n;
    return toNumber(roundHalfUp(numerator, denominator));
  }

  function isValidDate(iso) {
    var match = DATE_RE.exec(trim(iso));
    if (!match) {
      return false;
    }
    var year = parseInt(match[1], 10);
    var month = parseInt(match[2], 10);
    var day = parseInt(match[3], 10);
    var date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }

  function addDays(issueDate, days) {
    if (!isValidDate(issueDate)) {
      return '';
    }
    var match = DATE_RE.exec(trim(issueDate));
    var date = new Date(
      Date.UTC(parseInt(match[1], 10), parseInt(match[2], 10) - 1, parseInt(match[3], 10))
    );
    date.setUTCDate(date.getUTCDate() + Number(days));
    return date.toISOString().slice(0, 10);
  }

  function validateQuote(input) {
    var errors = [];
    input = input && typeof input === 'object' ? input : {};

    if (!isValidDate(input.issueDate)) {
      errors.push('Enter a valid issue date.');
    }

    var validityFraction = toFraction(input.validityDays);
    if (!validityFraction || validityFraction.num % validityFraction.den !== 0n) {
      errors.push('Validity must be between 1 and 365 days.');
    } else {
      var validityDays = validityFraction.num / validityFraction.den;
      if (validityDays < 1n || validityDays > 365n) {
        errors.push('Validity must be between 1 and 365 days.');
      }
    }

    var taxFraction = toFraction(input.taxRate);
    if (!taxFraction || lessThan(taxFraction, 0) || greaterThan(taxFraction, 30)) {
      errors.push('Tax rate must be between 0 and 30.');
    }

    var depositFraction = toFraction(input.depositPct);
    if (
      !depositFraction ||
      lessThan(depositFraction, 0) ||
      greaterThan(depositFraction, 100)
    ) {
      errors.push('Deposit must be between 0 and 100.');
    }

    var lines = Array.isArray(input.lines) ? input.lines : [];
    if (lines.length < 1) {
      errors.push('Add at least one line item.');
    }
    lines.forEach(function (line) {
      line = line && typeof line === 'object' ? line : {};
      if (!trim(line.description)) {
        errors.push('Enter a description for every line.');
      }
      var qty = toFraction(line.qty);
      if (!qty || !greaterThan(qty, 0)) {
        errors.push('Quantity must be greater than 0.');
      }
      var unitPrice = toFraction(line.unitPrice);
      if (!unitPrice || !greaterOrEqual(unitPrice, 0)) {
        errors.push('Unit price must be 0 or more.');
      }
      var markup = toFraction(line.markupPct);
      if (!markup || lessThan(markup, 0) || greaterThan(markup, 500)) {
        errors.push('Markup must be between 0 and 500.');
      }
      if (VALID_UNITS.indexOf(trim(line.unit)) === -1) {
        errors.push('Choose a valid unit for every line.');
      }
    });

    var seen = {};
    return errors.filter(function (error) {
      if (seen[error]) {
        return false;
      }
      seen[error] = true;
      return true;
    });
  }

  function calcQuote(input) {
    input = input && typeof input === 'object' ? input : {};
    var errors = validateQuote(input);
    if (errors.length > 0) {
      return {
        ok: false,
        errors: errors,
        lines: [],
        subtotalCents: 0,
        taxCents: 0,
        totalCents: 0,
        depositCents: 0,
        balanceCents: 0,
        validUntil: ''
      };
    }

    var inputLines = input.lines || [];
    var lines = [];
    var subtotalCents = 0;
    inputLines.forEach(function (line) {
      var amount = lineAmountCents(line);
      lines.push({
        description: trim(line.description),
        qty: toNumber(toFraction(line.qty).num) / toNumber(toFraction(line.qty).den),
        unit: trim(line.unit),
        unitPrice: toNumber(toFraction(line.unitPrice).num) / toNumber(toFraction(line.unitPrice).den),
        markupPct: toNumber(toFraction(line.markupPct).num) / toNumber(toFraction(line.markupPct).den),
        amountCents: amount
      });
      subtotalCents += amount;
    });

    var taxFraction = toFraction(input.taxRate);
    var taxCents = toNumber(
      roundHalfUp(BigInt(subtotalCents) * taxFraction.num, taxFraction.den * 100n)
    );
    var totalCents = subtotalCents + taxCents;

    var depositFraction = toFraction(input.depositPct);
    var depositCents = toNumber(
      roundHalfUp(BigInt(totalCents) * depositFraction.num, depositFraction.den * 100n)
    );
    var balanceCents = totalCents - depositCents;
    var validUntil = addDays(input.issueDate, parseInt(input.validityDays, 10));

    return {
      ok: true,
      errors: [],
      lines: lines,
      subtotalCents: subtotalCents,
      taxCents: taxCents,
      totalCents: totalCents,
      depositCents: depositCents,
      balanceCents: balanceCents,
      validUntil: validUntil
    };
  }

  return {
    addDays: addDays,
    calcQuote: calcQuote,
    validateQuote: validateQuote,
    VALID_UNITS: VALID_UNITS
  };
});
