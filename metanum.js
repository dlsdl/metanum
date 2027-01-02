//Author: dlsdl v2.2.2
//v2.2.2: Fix iteratedlog returned its input for most values, eq_tolerance ignored E levels and reciprocals, lambertw of negative and of tiny values, afford*Series was NaN for large resources, fromBigInt of 18 or more digits, Infinity and NaN were saved as null and loaded as 0, slog of values between 0 and 1 overflowed the stack
//Code snippets and templates from OmegaNum.js

;(function (globalScope) {
  "use strict";

  var MetaNum = {
    maxRows: 20,
    maxCols: 20,
    serializeMode: 0,
    debug: 0
  },

  external = true,

  metaNumError = "[MetaNumError] ",
  invalidArgument = metaNumError + "Invalid argument: ",

  MAX_SAFE_INTEGER = 9007199254740991,
  MAX_E = Math.log10(MAX_SAFE_INTEGER),
  MIN_NORMAL = 2.2250738585072014e-308,   // smallest double with a full mantissa

  P = {},
  Q = {},
  R = {};

  R.ZERO = 0;
  R.ONE = 1;
  R.NEGATIVE_ONE = -1;
  R.TWO = 2;
  R.TEN = 10;
  R.E = Math.E;
  R.LN2 = Math.LN2;
  R.LN10 = Math.LN10;
  R.LOG2E = Math.LOG2E;
  R.LOG10E = Math.LOG10E;
  R.PI = Math.PI;
  R.SQRT1_2 = Math.SQRT1_2;
  R.SQRT2 = Math.SQRT2;
  R.MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER;
  R.MIN_SAFE_INTEGER = Number.MIN_SAFE_INTEGER;
  R.NaN = NaN;
  R.POSITIVE_INFINITY = Infinity;
  R.NEGATIVE_INFINITY = -Infinity;
  R.infinity = Infinity;              // alias of POSITIVE_INFINITY
  R.E_MAX_SAFE_INTEGER = "E" + MAX_SAFE_INTEGER;
  R.EE_MAX_SAFE_INTEGER = "EE" + MAX_SAFE_INTEGER;
  R.TETRATED_MAX_SAFE_INTEGER = "F" + MAX_SAFE_INTEGER;
  R.PENTATED_MAX_SAFE_INTEGER = "G" + MAX_SAFE_INTEGER;
  R.TRITRI = "[[3638334640023.7783, 7625597484984]]";
  R.GRAHAMS_NUMBER = "[[3638334640023.7783,7625597484984,0,1],[63,0,1]]";
  R.TERR3 = "[[10],[1,374389,2],[1,374387,2],[1,374385,2],[1,374383,2],[1,374381,2],[1,374379,2],[1,374377,2],[1,374375,2],[1,374373,2],[1,374371,2]]";
  R.QqQe308 = "QqQe308";

  function cmpArr(a, b) {
    var al = a.length;
    while (al > 0 && a[al - 1] === 0) al--;
    var bl = b.length;
    while (bl > 0 && b[bl - 1] === 0) bl--;
    if (al !== bl) return al > bl ? 1 : -1;
    for (var i = al - 1; i >= 0; i--) {
      if (a[i] > b[i]) return 1;
      if (a[i] < b[i]) return -1;
    }
    return 0;
  }

  function isZeroArr(arr) {
    if (!arr || arr.length === 0) return true;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] !== 0) return false;
    }
    return true;
  }

  function deepCloneArray(arr) {
    var len = arr.length;
    if (len === 1) {
      var r0 = arr[0];
      if (r0.length === 1) return [[r0[0]]];
      if (r0.length === 2) return [[r0[0], r0[1]]];
      return [r0.slice(0)];
    }
    var result = new Array(len);
    for (var i = 0; i < len; i++) {
      result[i] = arr[i].slice(0);
    }
    return result;
  }

  function RawMetaNum(array, sign, layer) {
    this.array = array;
    this.sign = sign;
    this.layer = layer;
  }
  RawMetaNum.prototype = P;

  function makeRaw(array, sign, layer) {
    return new RawMetaNum(array, sign, layer);
  }

  function isZeroFast(x) {
    return x.layer === 0 && x.array.length === 1 && x.array[0].length === 1 && x.array[0][0] === 0;
  }

  function isOneFast(x) {
    return (x.sign === 1 || x.sign === 2) && x.layer === 0 && x.array.length === 1 && x.array[0].length === 1 && x.array[0][0] === 1;
  }

  function isTenFast(x) {
    return x.sign === 1 && x.layer === 0 && x.array.length === 1 && x.array[0].length === 1 && x.array[0][0] === 10;
  }

  function isNaNFast(x) {
    return x.array[0] !== undefined && isNaN(x.array[0][0]);
  }

  function isInfFast(x) {
    return x.array[0] !== undefined && x.array[0][0] === Infinity;
  }

  function isBeyondEMaxSafe(x) {
    if (x.sign !== 1) return false;
    if (x.layer > 0 || x.array.length > 1) return true;
    var r0 = x.array[0];
    if (r0.length >= 3) return true;
    if (r0.length === 2) {
      if (r0[1] >= 2) return true;
      if (r0[1] === 1 && r0[0] > MAX_SAFE_INTEGER) return true;
    }
    return false;
  }

  function isBeyondEEMaxSafe(x) {
    if (x.sign !== 1) return false;
    if (x.layer > 0 || x.array.length > 1) return true;
    var r0 = x.array[0];
    if (r0.length >= 3) return true;
    if (r0.length === 2) {
      if (r0[1] >= 3) return true;
      if (r0[1] === 2 && r0[0] > MAX_SAFE_INTEGER) return true;
    }
    return false;
  }

  function makeFromPositiveExp(expVal, negSign) {
    var sgn = negSign ? -1 : 1;
    if (expVal > MAX_SAFE_INTEGER) {
      return makeRaw([[Math.log10(expVal), 2]], sgn, 0);
    }
    if (expVal >= MAX_E) {
      return makeRaw([[expVal, 1]], sgn, 0);
    }
    if (expVal >= 0) {
      return makeRaw([[Math.pow(10, expVal)]], sgn, 0);
    }
    // expVal < 0: sub-unit value 10^expVal = 1 / 10^(-expVal)
    var posExp = -expVal;
    var subSgn = negSign ? -2 : 2;
    if (!_skipCanon) {
      // the stored reciprocal follows the rule for values above 1: plain up to 2^53, E-form past it
      if (posExp < MAX_E) return makeRaw([[Math.pow(10, posExp)]], subSgn, 0);
      return makeRaw([[posExp, 1]], subSgn, 0);
    }
    if (posExp <= 308) {
      return makeRaw([[Math.pow(10, expVal)]], sgn, 0);
    }
    return makeRaw([[posExp, 1]], subSgn, 0);
  }

  var DIV_EPS_VAL = null;

  var debugMessageSent = false;

  var f_gamma = function (n) {
    if (!isFinite(n)) return n;
    if (n < -50) {
      if (n == Math.trunc(n)) return Number.NEGATIVE_INFINITY;
      return 0;
    }
    var scal1 = 1;
    while (n < 10) {
      scal1 = scal1 * n;
      ++n;
    }
    n -= 1;
    var l = 0.9189385332046727;
    l += (n + 0.5) * Math.log(n);
    l -= n;
    var n2 = n * n;
    var np = n;
    l += 1 / (12 * np);
    np *= n2;
    l -= 1 / (360 * np);
    np *= n2;
    l += 1 / (1260 * np);
    np *= n2;
    l -= 1 / (1680 * np);
    np *= n2;
    l += 1 / (1188 * np);
    np *= n2;
    l -= 691 / (360360 * np);
    np *= n2;
    l += 7 / (1092 * np);
    np *= n2;
    l -= 3617 / (122400 * np);
    return Math.exp(l) / scal1;
  };

  var f_logGamma = function (n) {
    if (!isFinite(n) || n <= 0) return NaN;
    var scalLog = 0;
    while (n < 10) {
      scalLog += Math.log(n);
      ++n;
    }
    n -= 1;
    var l = 0.9189385332046727;
    l += (n + 0.5) * Math.log(n);
    l -= n;
    var n2 = n * n;
    var np = n;
    l += 1 / (12 * np);
    np *= n2;
    l -= 1 / (360 * np);
    np *= n2;
    l += 1 / (1260 * np);
    np *= n2;
    l -= 1 / (1680 * np);
    np *= n2;
    l += 1 / (1188 * np);
    np *= n2;
    l -= 691 / (360360 * np);
    np *= n2;
    l += 7 / (1092 * np);
    np *= n2;
    l -= 3617 / (122400 * np);
    return (l - scalLog) / Math.LN10;
  };

  var OMEGA = 0.56714329040978387299997;

  var f_lambertw = function (z, tol, principal) {
    if (tol === undefined) tol = 1e-10;
    if (principal === undefined) principal = true;
    var w;
    if (!Number.isFinite(z)) return z;
    // Next to -1/e the two branches meet at -1 and the steps below become 0/0: use the
    // series in p = sqrt(2(ez + 1)), whose next term is under 1e-16 here.
    var p = 2 * (Math.E * z + 1);
    if (p < 1e-8) {
      p = Math.sqrt(Math.max(p, 0)) * (principal ? 1 : -1);
      return -1 + p - p * p / 3 + 11 * p * p * p / 72;
    }
    if (principal) {
      if (z === 0) return z;
      if (z === 1) return OMEGA;
      if (z < 10) w = 0;
      else w = Math.log(z) - Math.log(Math.log(z));
    } else {
      if (z === 0) return -Infinity;
      if (z <= -0.1) w = -2;
      else w = Math.log(-z) - Math.log(-Math.log(-z));
    }
    for (var i = 0; i < 100; ++i) {
      var wn = (z * Math.exp(-w) + w * w) / (w + 1);
      if (Math.abs(wn - w) < tol * Math.abs(wn)) return wn;
      w = wn;
    }
    throw Error("Iteration failed to converge: " + z);
  };

  var d_lambertw = function (z, tol, principal) {
    if (tol === undefined) tol = 1e-10;
    if (principal === undefined) principal = true;
    z = new MetaNum(z);
    var w;
    if (!z.isFinite()) return z;
    if (principal) {
      if (z.eq(MetaNum.ZERO)) return z;
      if (z.eq(MetaNum.ONE)) return new MetaNum(OMEGA);
      w = MetaNum.ln(z);
    } else {
      if (z.eq(MetaNum.ZERO)) return MetaNum.NEGATIVE_INFINITY.clone();
      w = MetaNum.ln(z.neg());
    }
    for (var i = 0; i < 100; ++i) {
      var ew = w.neg().exp();
      var wewz = w.sub(z.mul(ew));
      var dd = w.add(MetaNum.ONE).sub(w.add(2).mul(wewz).div(MetaNum.mul(2, w).add(2)));
      if (dd.eq(MetaNum.ZERO)) return w;
      var wn = w.sub(wewz.div(dd));
      if (MetaNum.abs(wn.sub(w)).lt(MetaNum.abs(wn).mul(tol))) return wn;
      w = wn;
    }
    throw Error("Iteration failed to converge: " + z);
  };

  var decimalPlaces = function (value, places) {
    var len = places + 1;
    var numDigits = Math.ceil(Math.log10(Math.abs(value)));
    if (numDigits < 100) numDigits = 0;
    // no digits past the places asked for: rounding would only disturb the last bits
    if (numDigits === 0 && Math.abs(value) * Math.pow(10, len) > MAX_SAFE_INTEGER) return value;
    var rounded = Math.round(value * Math.pow(10, len - numDigits)) * Math.pow(10, numDigits - len);
    return parseFloat(rounded.toFixed(Math.max(len - numDigits, 0)));
  };

  var log10PosBigInt = function (input) {
    var exp = BigInt(64);
    while (input >= BigInt(1) << exp) exp *= BigInt(2);
    var expdel = exp / BigInt(2);
    while (expdel > BigInt(0)) {
      if (input >= BigInt(1) << exp) exp += expdel;
      else exp -= expdel;
      expdel /= BigInt(2);
    }
    var cutbits = exp - BigInt(54);
    var firstbits = input >> cutbits;
    return Math.log10(Number(firstbits)) + Math.LOG10E / Math.LOG2E * Number(cutbits);
  };

  var LONG_STRING_MIN_LENGTH = 17;

  var log10LongString = function (str) {
    return Math.log10(Number(str.substring(0, LONG_STRING_MIN_LENGTH))) + (str.length - LONG_STRING_MIN_LENGTH);
  };

  // Sub-unit canonical form: 0 < |v| < 1 is stored as the RECIPROCAL with
  // sign 2 / -2 (README: sign 2 / -2 == 0~1 / -1~0).  _skipCanon lets rec()
  // produce that reciprocal without this rule turning it back.
  var _skipCanon = 0;
  function canonicalizeSubUnit(x) {
    if (_skipCanon) return x;
    if (x.layer !== 0 || x.array.length !== 1) return x;
    var r = x.array[0];
    if (x.sign !== 1 && x.sign !== -1) return x;   // already reciprocal-encoded
    if (r.length === 1) {
      var v = r[0];
      if (!(typeof v === 'number') || !isFinite(v) || v <= 0 || v >= 1) return x;
      // a reciprocal past 2^53 is stored in E-form, as for any value above 1
      var rv = 1 / v;
      if (rv > MAX_SAFE_INTEGER) { r[0] = -Math.log10(v); r[1] = 1; } else r[0] = rv;
      x.sign = x.sign === -1 ? -2 : 2;
      return x;
    }
    if (r.length === 2 && r[1] === 1) {
      // 10^e with a negative exponent is sub-unit: store 10^(-e) as reciprocal
      var e = r[0];
      if (!(typeof e === 'number') || !isFinite(e) || e >= 0) return x;
      r[0] = -e;
      x.sign = x.sign === -1 ? -2 : 2;
      return x;
    }
    return x;
  }

  P.normalize = function () {
    var b;
    var x = this;

    if (!x.array || !Array.isArray(x.array) || x.array.length === 0) {
      x.array = [[0]];
    }
    if (x.sign !== 1 && x.sign !== -1 && x.sign !== 2 && x.sign !== -2) {
      // For invalid signs, try to interpret: negative → -1, positive → 1
      var s = Number(x.sign);
      if (isNaN(s)) s = 1;
      x.sign = s < 0 ? -1 : 1;
    }
    if (typeof x.layer !== 'number' || !isFinite(x.layer) || x.layer < 0) {
      x.layer = 0;
    }
    x.layer = Math.floor(x.layer);

    for (var i = 0; i < x.array.length; i++) {
      if (!Array.isArray(x.array[i])) {
        x.array[i] = [x.array[i]];
      }
    }

    if (x.array[0] && x.array[0].length > 0) {
      if (isNaN(x.array[0][0])) {
        x.array = [[NaN]];
        x.sign = 1;
        x.layer = 0;
        return x;
      }
      if (!isFinite(x.array[0][0])) {
        var isNegInf = x.array[0][0] === -Infinity || x.sign === -1 || x.sign === -2;
        x.array = [[Infinity]];
        x.sign = isNegInf ? -1 : 1;
        x.layer = 0;
        return x;
      }
    }

    var r0 = x.array[0];
    for (var i = 0; i < r0.length; i++) {
      if (r0[i] === null || r0[i] === undefined) {
        r0[i] = 0;
        continue;
      }
      if (i !== 0 && !Number.isInteger(r0[i])) r0[i] = Math.floor(r0[i]);
    }

    var small = isSmall(x);

    // Convert very small values to reciprocal representation (sign=2/-2)
    // When r0 = [base, 1] and base < -308, value = 10^base < 10^-308 (underflows)
    // Store as reciprocal: r0 = [-base, 1] with sign=2
    if (!small && x.layer === 0) {
      // Check for E-level only (r0[1] >= 1, no higher levels)
      var hasHigherLevel = false;
      for (var hl = 2; hl < r0.length; hl++) {
        if (r0[hl] > 0) { hasHigherLevel = true; break; }
      }
      if (!hasHigherLevel && r0.length >= 2 && r0[1] === 1 && r0[0] < -308 && isFinite(r0[0])) {
        // E notation with very negative exponent: 10^(negative) → reciprocal of 10^(positive)
        r0[0] = -r0[0];
        x.sign = (x.sign === -1) ? -2 : 2;
        small = true;
      } else if (r0.length === 1 && r0[0] > 0 && r0[0] < 1e-308) {
        // Very tiny number: convert to reciprocal via log10
        var logRecip = -Math.log10(r0[0]);
        if (isFinite(logRecip) && logRecip > 0) {
          r0[0] = logRecip;
          r0[1] = 1;
          x.sign = (x.sign === -1) ? -2 : 2;
          small = true;
        }
      }
    }

    do {
      b = false;

      while (r0.length > 1 && r0[r0.length - 1] === 0) {
        r0.pop();
        b = true;
      }

      // Normalize r0[0] for values above 1, and for the stored reciprocal of a sub-unit value
      // (sign ±2) past 2^53: that is E-form too ([[20, 1]] for 1e-20), so an older save with
      // [[1e20]] reads back as the same value instead of one cmp() tells apart.
      if ((!small || (r0.length === 1 && (x.sign === 2 || x.sign === -2))) &&
          x.layer === 0 && r0[0] > MAX_SAFE_INTEGER) {
        r0[1] = (r0[1] || 0) + 1;
        r0[0] = Math.log10(r0[0]);
        b = true;
      }

      while (!small && x.layer === 0 && r0.length > 1 && r0[0] < MAX_E && r0[1]) {
        r0[0] = Math.pow(10, r0[0]);
        r0[1]--;
        b = true;
      }

      // Intermediate zero compression: [base, 0, ..., n] → [1, base, ..., n-1]
      // This ensures F^n(base) = F^{n-1}(E^{base}(1)) for canonical representation
      // e.g., [10, 0, 2] → [1, 10, 1], then expands to [10^10, 8, 1]
      //       [10, 9, 1] → [10^10, 8, 1] (via E-expansion), same result
      // A fractional base keeps to the fractional-height rule arrow() uses,
      // 10{L}h = (10{L-1})^floor(h) (10^(h - floor(h))): the whole part is the
      // count and the rest stays in r0[0].  (Moving h itself into the count
      // left a fractional count behind, which no later pass floors.)
      if (!small && x.layer === 0 && r0.length > 2 && !r0[1]) {
        for (var i = 2; !r0[i]; ++i) continue;
        var whole = Math.floor(r0[0]);
        r0[i - 1] = whole;
        r0[0] = r0[0] === whole ? 1 : Math.pow(10, r0[0] - whole);
        r0[i]--;
        b = true;
      }

      for (var i = 1; i < r0.length; i++) {
        if (!small && r0[i] > MAX_SAFE_INTEGER) {
          r0[i + 1] = (r0[i + 1] || 0) + 1;
          r0[0] = r0[i] + 1;
          for (var j = 1; j <= i; j++) r0[j] = 0;
          b = true;
        }
      }

      while (x.array.length > 1 && isZeroArr(x.array[x.array.length - 1])) {
        x.array.pop();
        b = true;
      }

      // A list that was cut before (base [10]) and gets rows on top again: its lowest row [c, m] is
      // (10{m})^c 10 = 10{m+1}(c+1), one more application in the next row. (AaAa50 and Aa^2 50 differed.)
      while (x.array.length > MetaNum.maxRows && x.array[0].length === 1 && x.array[0][0] === 10 &&
          x.array[1].length === 2 && x.array[2].length === 2 && x.array[2][1] === x.array[1][1] + 1 && x.array[1][0] < 10) {
        dropLowestRowExactly(x);
        b = true;
      }
      if (x.array.length > MetaNum.maxRows) {
        // Truncation keeps the base row and the largest maxRows-1 ordinal rows;
        // only the smallest ordinal rows are sacrificed.  The transient
        // _ordTrunc flag lets the hyperoperation entry points detect the
        // overflow and apply the issues.md truncation marker (array[1][0]+1,
        // array[0] = [10]) — clone() does not copy it.
        x._ordTrunc = true;
        x.array = [x.array[0]].concat(x.array.slice(x.array.length - (MetaNum.maxRows - 1)));
        b = true;
      }

      // r0 wider than maxCols: convert the overflow levels (>= maxCols) into
      // finite-level ordinal rows [count, level] instead of dropping them.
      // Deferred until the r0 cascade has settled so that high-level counts
      // can still decompose into lower levels (e.g. "Z10" must fully expand
      // into its level chain before levels >= maxCols freeze into rows).
      if (r0.length > MetaNum.maxCols && !b) {
        var r0Settled = !(r0[0] > MAX_SAFE_INTEGER)
          && !(r0[1] && r0[0] < MAX_E)
          && !(!r0[1] && r0.length > 2);
        if (r0Settled) {
          var pushedOverflow = false;
          for (var ov = MetaNum.maxCols; ov < r0.length; ov++) {
            if (r0[ov] > 0) {
              x.array.push([r0[ov], ov]);
              r0[ov] = 0;
              pushedOverflow = true;
            }
          }
          if (pushedOverflow) b = true;
        }
      }

      for (var i = 0; i < x.array.length; i++) {
        if (i > 0 && x.array[i].length > MetaNum.maxCols) {
          x.array[i] = x.array[i].slice(0, MetaNum.maxCols);
          b = true;
        }
      }

      if (x.array.length === 0) {
        x.array = [[0]];
        b = true;
      }

      for (var i = 0; i < x.array.length; i++) {
        for (var j = 0; j < x.array[i].length; j++) {
          if (x.array[i][j] === null || x.array[i][j] === undefined) {
            x.array[i][j] = 0;
            b = true;
          }
          if ((i > 0 || j > 0) && (!isFinite(x.array[i][j]) || isNaN(x.array[i][j]))) {
            x.array[i][j] = 0;
            b = true;
          }
        }
      }

      for (var i = 1; i < x.array.length; i++) {
        var row = x.array[i];
        while (row.length > 0 && row[row.length - 1] === 0) {
          row.pop();
          b = true;
        }
      }

      if (x.array.length > 2) {
        var rows2plus = x.array.slice(1);
        rows2plus.sort(function (a, b) { return cmpArr(a, b); });
        var orderChanged = false;
        for (var i = 0; i < rows2plus.length; i++) {
          if (cmpArr(rows2plus[i], x.array[i + 1]) !== 0) {
            orderChanged = true;
            break;
          }
        }
        if (orderChanged) {
          for (var i = 0; i < rows2plus.length; i++) {
            x.array[i + 1] = rows2plus[i].slice(0);
          }
          b = true;
        }
      }

      for (var i = x.array.length - 1; i > 1; i--) {
        var rowA = x.array[i];
        var rowB = x.array[i - 1];
        if (rowA.length === rowB.length && rowA.length >= 2) {
          var same = true;
          for (var k = 1; k < rowA.length; k++) {
            if (rowA[k] !== rowB[k]) { same = false; break; }
          }
          if (same) {
            rowB[0] += rowA[0];
            x.array.splice(i, 1);
            b = true;
          }
        }
      }

    } while (b);

    if (!x.array.length || !x.array[0]) {
      x.array = [[0]];
      x.sign = isSmall(x) ? 2 : 1;
    }

    // Normalize zero sign: 0 is always positive
    if (x.array.length === 1 && x.array[0].length === 1 && x.array[0][0] === 0 && (x.sign === -1 || x.sign === -2)) {
      x.sign = x.sign === -2 ? 2 : 1;
    }

    // Layer is managed explicitly by layerUp/layerDown, not computed from array.
    // Do not recompute layer here - preserve the value set by the caller/parser.

    return x;
  };

  // Apply the sub-unit canonical form to a PUBLIC result (constructor input,
  // basic arithmetic).  Deliberately not part of normalize(): internal
  // intermediates (transcendentals, slog, gamma, hardy's coefficients) read r0
  // structurally, so canonicalizing there broke them.
  function canonicalizeResult(x) {
    if (x instanceof MetaNum) canonicalizeSubUnit(x);
    return x;
  }

  // Constructor that never applies the sub-unit canonical form — for engine
  // internals whose values are consumed STRUCTURALLY (transcendentals' results
  // like log10(2) = 0.301, slog, gamma, pent_log, hardy's fractional
  // coefficients); canonicalizing them turned r0[0] from 0.301 into 3.32.
  function rawMetaNum(v) {
    _skipCanon++;
    try { return new MetaNum(v); } finally { _skipCanon--; }
  }

  // Run fn with the sub-unit canonical form suppressed — for the engine
  // functions that CONSUME sub-unit magnitudes structurally (gamma's series,
  // slog's log10 chain, layeradd/pentate inverses): a canonicalized
  // intermediate (log10(2) → r0 [3.32] instead of [0.301]) produced garbage.
  // The PRODUCERS stay canonicalized, so the public contract holds.
  function rawBody(fn, self, args) {
    _skipCanon++;
    try { return fn.apply(self, args || []); } finally { _skipCanon--; }
  }

  var standardizeMessageSent = false;
  P.standardize = function () {
    if (!standardizeMessageSent) console.warn(metaNumError + "'standardize' method is being deprecated in favor of 'normalize' and will be removed in the future!"), standardizeMessageSent = true;
    return this.normalize();
  };

  P.absoluteValue = P.abs = function () {
    var x = this.clone();
    // sign=1→1, sign=-1→1, sign=2→2, sign=-2→2
    x.sign = x.sign === 2 || x.sign === -2 ? 2 : 1;
    return x;
  };
  Q.absoluteValue = Q.abs = function (x) {
    return new MetaNum(x).abs();
  };

  P.negate = P.neg = function () {
    var x = this.clone();
    // 1↔-1, 2↔-2
    x.sign = x.sign === 1 ? -1 : x.sign === -1 ? 1 : x.sign === 2 ? -2 : 2;
    return x.normalize();
  };
  Q.negate = Q.neg = function (x) {
    return new MetaNum(x).neg();
  };

  P.compareTo = P.cmp = function (other) {
    if (!(other instanceof MetaNum)) other = new MetaNum(other);

    if (this.array[0] && isNaN(this.array[0][0])) return NaN;
    if (other.array[0] && isNaN(other.array[0][0])) return NaN;

    // Plain finite numerics (any sign, including the sub-unit encoding 2/-2)
    // compare as real numbers.  The structural path below reads r0 as the
    // magnitude and only inverts at the very end, so a sign-2 value like 0.2
    // (stored as r0 = [5]) used to compare as 5 — every `lt`/`gt`/`eq` against a
    // sub-unit value was wrong.
    var tNum = plainNumericValue(this);
    var oNum = plainNumericValue(other);
    if (tNum !== null && oNum !== null) {
      if (tNum < oNum) return -1;
      if (tNum > oNum) return 1;
      return 0;
    }

    var tInf = this.array[0] && this.array[0][0] === Infinity;
    var oInf = other.array[0] && other.array[0][0] === Infinity;

    if (tInf && !oInf) return this.sign;
    if (!tInf && oInf) return -other.sign;
    if (tInf && oInf) {
      if (this.sign !== other.sign) return this.sign;
      return 0;
    }

    var tAllZero = (this.array.length === 1 && this.array[0].length === 1 && this.array[0][0] === 0);
    var oAllZero = (other.array.length === 1 && other.array[0].length === 1 && other.array[0][0] === 0);
    if (tAllZero && oAllZero) return 0;

    // Small value comparison (similar to PowiainaNum)
    var tSmall = isSmall(this);
    var oSmall = isSmall(other);
    var tNormSign = toNormalizedSign(this.sign);
    var oNormSign = toNormalizedSign(other.sign);

    if (tNormSign !== oNormSign) return tNormSign;

    // If one is small and the other is not
    // Special case: if the non-small value is zero, the small value's sign determines the result
    if (tSmall && !oSmall) {
      if (oAllZero) return tNormSign; // small positive > 0, small negative < 0
      return tNormSign === 1 ? -1 : 1;
    }
    if (oSmall && !tSmall) {
      if (tAllZero) return -oNormSign; // 0 < small positive, 0 > small negative
      return tNormSign === 1 ? 1 : -1;
    }

    var m = tNormSign;
    // If both are small, reverse comparison
    if (tSmall && oSmall) m = -m;

    if (this.layer !== other.layer) {
      return (this.layer > other.layer ? 1 : -1) * m;
    }

    var tRows = this.array.length;
    var oRows = other.array.length;
    while (tRows > 1 && isZeroArr(this.array[tRows - 1])) tRows--;
    while (oRows > 1 && isZeroArr(other.array[oRows - 1])) oRows--;

    // Compare ordinal rows (index >= 1) as CNF: rows are sorted by level
    // ascending, so the leading (highest-level) term is last and dominates — one
    // ω-level row ([1,0,1]) beats any number of finite-level rows.  Descend from
    // the top, cancel equal leading rows, decide at the first differing
    // level/count (cmpArr encodes level then count).
    var i = tRows - 1;
    var j = oRows - 1;
    while (i >= 1 || j >= 1) {
      var aRow = (i >= 1) ? this.array[i] : null;
      var bRow = (j >= 1) ? other.array[j] : null;
      if (aRow === null) return -1 * m; // other has a higher-level term this lacks
      if (bRow === null) return 1 * m;
      var c = cmpArr(aRow, bRow);
      if (c !== 0) return c * m;
      i--;
      j--;
    }
    // All ordinal rows matched; compare the base row (index 0).
    return cmpArr(this.array[0], other.array[0]) * m;
  };
  Q.compare = Q.cmp = function (x, y) {
    return new MetaNum(x).cmp(y);
  };

  P.greaterThan = P.gt = function (other) {
    return this.cmp(other) > 0;
  };
  Q.greaterThan = Q.gt = function (x, y) {
    return new MetaNum(x).gt(y);
  };

  P.greaterThanOrEqualTo = P.gte = function (other) {
    return this.cmp(other) >= 0;
  };
  Q.greaterThanOrEqualTo = Q.gte = function (x, y) {
    return new MetaNum(x).gte(y);
  };

  P.lessThan = P.lt = function (other) {
    return this.cmp(other) < 0;
  };
  Q.lessThan = Q.lt = function (x, y) {
    return new MetaNum(x).lt(y);
  };

  P.lessThanOrEqualTo = P.lte = function (other) {
    return this.cmp(other) <= 0;
  };
  Q.lessThanOrEqualTo = Q.lte = function (x, y) {
    return new MetaNum(x).lte(y);
  };

  P.equalsTo = P.equal = P.eq = function (other) {
    return this.cmp(other) === 0;
  };
  Q.equalsTo = Q.equal = Q.eq = function (x, y) {
    return new MetaNum(x).eq(y);
  };

  P.notEqualsTo = P.notEqual = P.neq = function (other) {
    return this.cmp(other) !== 0;
  };
  Q.notEqualsTo = Q.notEqual = Q.neq = function (x, y) {
    return new MetaNum(x).neq(y);
  };

  P.minimum = P.min = function (other) {
    other = new MetaNum(other);
    return this.isNaN() || this.lt(other) ? this.clone() : other;
  };
  Q.minimum = Q.min = function (x, y) {
    return new MetaNum(x).min(y);
  };

  P.maximum = P.max = function (other) {
    other = new MetaNum(other);
    return this.isNaN() || this.gt(other) ? this.clone() : other;
  };
  Q.maximum = Q.max = function (x, y) {
    return new MetaNum(x).max(y);
  };

  P.compareTo_tolerance = P.cmp_tolerance = function (other, tolerance) {
    if (!(other instanceof MetaNum)) other = new MetaNum(other);
    return this.eq_tolerance(other, tolerance) ? 0 : this.cmp(other);
  };
  Q.compare_tolerance = Q.cmp_tolerance = function (x, y, tolerance) {
    return new MetaNum(x).cmp_tolerance(y, tolerance);
  };

  P.greaterThan_tolerance = P.gt_tolerance = function (other, tolerance) {
    if (!(other instanceof MetaNum)) other = new MetaNum(other);
    return !this.eq_tolerance(other, tolerance) && this.gt(other);
  };
  Q.greaterThan_tolerance = Q.gt_tolerance = function (x, y, tolerance) {
    return new MetaNum(x).gt_tolerance(y, tolerance);
  };

  P.greaterThanOrEqualTo_tolerance = P.gte_tolerance = function (other, tolerance) {
    if (!(other instanceof MetaNum)) other = new MetaNum(other);
    return this.eq_tolerance(other, tolerance) || this.gt(other);
  };
  Q.greaterThanOrEqualTo_tolerance = Q.gte_tolerance = function (x, y, tolerance) {
    return new MetaNum(x).gte_tolerance(y, tolerance);
  };

  P.lessThan_tolerance = P.lt_tolerance = function (other, tolerance) {
    if (!(other instanceof MetaNum)) other = new MetaNum(other);
    return !this.eq_tolerance(other, tolerance) && this.lt(other);
  };
  Q.lessThan_tolerance = Q.lt_tolerance = function (x, y, tolerance) {
    return new MetaNum(x).lt_tolerance(y, tolerance);
  };

  P.lessThanOrEqualTo_tolerance = P.lte_tolerance = function (other, tolerance) {
    if (!(other instanceof MetaNum)) other = new MetaNum(other);
    return this.eq_tolerance(other, tolerance) || this.lt(other);
  };
  Q.lessThanOrEqualTo_tolerance = Q.lte_tolerance = function (x, y, tolerance) {
    return new MetaNum(x).lte_tolerance(y, tolerance);
  };

  P.equalsTo_tolerance = P.equal_tolerance = P.eq_tolerance = function (other, tolerance) {
    var a, b;
    if (!(other instanceof MetaNum)) other = new MetaNum(other);
    if (tolerance == null) tolerance = 1e-7;
    if (this.isNaN() || other.isNaN()) return false;
    if (this.eq(other)) return true;
    if (!this.isFinite() || !other.isFinite()) return false;
    // Signs 2 / -2 store the reciprocal, so 0.5 and 2 have the same array.
    if (isNumeric(this) && isNumeric(other)) {
      a = magnitudeOf(this) * (this.sign < 0 ? -1 : 1);
      b = magnitudeOf(other) * (other.sign < 0 ? -1 : 1);
      return Math.abs(a - b) <= tolerance * Math.max(Math.abs(a), Math.abs(b));
    }
    if (this.sign !== other.sign || this.layer !== other.layer) return false;
    var tR = this.array.length, oR = other.array.length;
    if (tR <= 1 && oR <= 1) {
      // 10^...^a: the levels have to agree, and then the tops are compared. One E
      // more or less is the same size only where the lower top is 10^(the higher top).
      var ra = this.array[0], rb = other.array[0];
      for (var j = Math.max(ra.length, rb.length) - 1; j >= 2; j--) {
        if ((ra[j] || 0) !== (rb[j] || 0)) return false;
      }
      a = ra[0];
      b = rb[0];
      var levels = (ra[1] || 0) - (rb[1] || 0);
      if (levels === 1) a = Math.pow(10, a);
      else if (levels === -1) b = Math.pow(10, b);
      else if (levels !== 0) return false;
      if (!isFinite(a) || !isFinite(b)) return false;
      return Math.abs(a - b) <= tolerance * Math.max(Math.abs(a), Math.abs(b));
    }
    if (Math.abs(tR - oR) > 1) return false;
    for (var i = Math.max(tR, oR) - 1; i >= 0; i--) {
      var tRow = this.array[i] || [0];
      var oRow = other.array[i] || [0];
      if (cmpArr(tRow, oRow) !== 0) return false;
    }
    return true;
  };
  Q.equalsTo_tolerance = Q.equal_tolerance = Q.eq_tolerance = function (x, y, tolerance) {
    return new MetaNum(x).eq_tolerance(y, tolerance);
  };

  P.notEqualsTo_tolerance = P.notEqual_tolerance = P.neq_tolerance = function (other, tolerance) {
    return !this.eq_tolerance(other, tolerance);
  };
  Q.notEqualsTo_tolerance = Q.notEqual_tolerance = Q.neq_tolerance = function (x, y, tolerance) {
    return new MetaNum(x).neq_tolerance(y, tolerance);
  };

  P.isPositive = P.ispos = function () {
    if (!this.array[0]) return false;
    var v0 = this.array[0][0];
    if (isNaN(v0)) return false;
    if (this.layer === 0 && this.array.length === 1 && this.array[0].length === 1) {
      if (v0 === 0) return false;
      if (v0 < 0) return this.gt(MetaNum.ZERO);
    }
    return this.sign === 1 || this.sign === 2;
  };
  Q.isPositive = Q.ispos = function (x) {
    return (x instanceof MetaNum ? x : new MetaNum(x)).ispos();
  };

  P.isNegative = P.isneg = function () {
    if (!this.array[0]) return false;
    var v0 = this.array[0][0];
    if (isNaN(v0)) return false;
    if (this.layer === 0 && this.array.length === 1 && this.array[0].length === 1) {
      if (v0 === 0) return false;
      if (v0 < 0) return this.lt(MetaNum.ZERO);
    }
    return this.sign === -1 || this.sign === -2;
  };
  Q.isNegative = Q.isneg = function (x) {
    return (x instanceof MetaNum ? x : new MetaNum(x)).isneg();
  };

  P.isNaN = function () {
    return this.array[0] && isNaN(this.array[0][0]);
  };
  Q.isNaN = function (x) {
    return new MetaNum(x).isNaN();
  };

  P.isFinite = function () {
    if (!this.array[0]) return true;
    return isFinite(this.array[0][0]);
  };
  Q.isFinite = function (x) {
    return new MetaNum(x).isFinite();
  };

  P.isInfinite = function () {
    return this.array[0] && this.array[0][0] === Infinity;
  };
  Q.isInfinite = function (x) {
    return new MetaNum(x).isInfinite();
  };

  P.layerUp = function () {
    var x = this.clone();
    if (x.isNaN()) return x;

    var actualRows = x.array.length;
    while (actualRows > 1 && isZeroArr(x.array[actualRows - 1])) actualRows--;

    if (actualRows <= 1) return x;

    var maxRow = x.array[actualRows - 1];
    x.array[0] = maxRow.slice(0);
    x.array = [x.array[0]];
    var savedLayer = x.layer + 1;
    x.layer = savedLayer;
    x.normalize();
    x.layer = savedLayer;
    return x;
  };
  Q.layerUp = function (x) {
    return new MetaNum(x).layerUp();
  };

  P.layerDown = function () {
    var x = this.clone();
    if (x.isNaN() || x.layer <= 0) return x;

    var hasRowsAfter = false;
    for (var i = 1; i < x.array.length; i++) {
      if (!isZeroArr(x.array[i])) {
        hasRowsAfter = true;
        break;
      }
    }

    if (hasRowsAfter) return x;

    if (x.array.length < 2) x.array.push([0]);
    x.array[1] = x.array[0].slice(0);
    x.array[0] = [0];
    var savedLayer = x.layer - 1;
    x.layer = savedLayer;
    x.normalize();
    x.layer = savedLayer;
    return x;
  };
  Q.layerDown = function (x) {
    return new MetaNum(x).layerDown();
  };

  function isSimple(x) {
    return x.layer === 0 && x.array.length === 1 &&
           x.array[0].length === 1 && isFinite(x.array[0][0]) &&
           Math.abs(x.array[0][0]) <= MAX_SAFE_INTEGER;
  }

  // Tower-height encoded form: r0 = [a, b, c] with c > 0 means the tower
  // height H itself is stored as an E-form in [a, b] (e.g. 10↑↑(10^16) →
  // [[16, 1, 1]]). Returns true only when H exceeds double precision, so
  // H ± 1 === H and elementary ops on the tower are representation-level
  // identity. H is representable iff r0[1] === 0 and r0[0] ≤ log10(MSI).
  //
  // The same holds one or more levels up: r0 = [a, b, 0, c] is 10↑↑↑(10^a)
  // (b = 1), and in general any count at index >= 2 means the outermost
  // operator is tetration or higher applied to an argument beyond double
  // precision. So the test is "some count at index >= 2", not only index 2:
  // with r0[2] === 0 the old test missed 10↑↑↑(10^16) = [[16, 1, 0, 1]] and
  // log10 decremented r0[1], giving 10↑↑↑16.
  function isTowerHeightEncoded(x) {
    if (!(x.layer === 0 && x.array.length === 1 && x.array[0].length >= 3)) return false;
    var r0 = x.array[0];
    var hasHigher = false;
    for (var i = 2; i < r0.length; i++) {
      if (r0[i] > 0) { hasHigher = true; break; }
    }
    if (!hasHigher) return false;
    return r0[1] > 0 || r0[0] > Math.log10(MAX_SAFE_INTEGER);
  }

  // Stirling main term evaluated in MetaNum domain:
  //   log10(x!) = x · (log10 x − log10 e)
  // The linear correction −x·log10(e) and higher-order terms are
  // representation-level absorbed at the scales this path serves
  // (x ≥ 1e16, E-form, tower-height encoded). Returns null on NaN /
  // non-finite so callers can decide the fallback.
  function factorialLog10(x) {
    var logX = x.log10();
    var result = x.mul(logX.sub(new MetaNum(Math.LOG10E)));
    if (result.isNaN() || result.isInfinite()) return null;
    return result;
  }

  function isSmall(x) {
    return x.sign === 2 || x.sign === -2;
  }

  // The plain r0 magnitude as the engine's own numeric routines expect it:
  // for a sub-unit value (sign 2/-2) r0 holds the RECIPROCAL, so unwrap it.
  // Use this wherever a function does `isSimple(x) ? x.array[0][0] : …` to feed
  // a float routine — otherwise 0.5 (r0 [2]) is read as 2.
  function magnitudeOf(x) {
    if (!isSmall(x)) return x.array[0][0];
    return 1 / x.array[0][0];
  }

  // Real value of a plain finite numeric MetaNum, or null when the value is
  // structured (layer > 0, ordinal rows, E/power-tower r0) and must go through
  // the structural comparison.  sign 2/-2 is the sub-unit encoding: r0 holds
  // the reciprocal, so the value is 1/r0 (negated for -2).
  function plainNumericValue(x) {
    if (x.layer !== 0 || x.array.length !== 1) return null;
    var r0 = x.array[0];
    if (r0.length !== 1) return null;
    var v = r0[0];
    if (typeof v !== 'number' || !isFinite(v) || v === 0) return null;
    if (x.sign === 2) return 1 / v;
    if (x.sign === -2) return -1 / v;
    return x.sign === -1 ? -v : v;
  }

  function isNumeric(x) {
    return x.layer === 0 && x.array.length === 1 &&
           x.array[0].length === 1 && isFinite(x.array[0][0]);
  }

  function toNormalizedSign(s) {
    // Map sign=2/-2 to the corresponding normal sign for the array data
    return s === 2 ? 1 : s === -2 ? -1 : s;
  }

  function hyperLevel(n, val) {
    var arr = new Array(n + 1);
    for (var i = 0; i <= n; i++) arr[i] = 0;
    arr[0] = val;
    arr[n] = 1;
    return new MetaNum([arr]);
  }

  // Threshold values 10{n}val depend only on (n, val) and are only ever used
  // in read-only comparisons — cache them: rebuilding an r0 of length n+1 on
  // every arrow call cost ~1.8ms each (several per call, ~70% of the
  // structured fast path).
  var hyperLevelSafeCache = {};
  function hyperLevelSafe(n, val) {
    var key = n + "|" + val;
    var cached = hyperLevelSafeCache[key];
    if (cached) return cached;
    var arr = new Array(n + 1);
    for (var i = 0; i <= n; i++) arr[i] = 0;
    arr[0] = val;
    arr[n] = 1;
    var oldMaxCols = MetaNum.maxCols;
    MetaNum.maxCols = Math.max(oldMaxCols, n + 1);
    var r = new MetaNum([arr]);
    MetaNum.maxCols = oldMaxCols;
    if (n >= 0 && n <= 100000) hyperLevelSafeCache[key] = r;
    return r;
  }

  function addOrdinalRow(metaNum, count, rawLevel) {
    // Add an ordinal row [count, raw_level] to the MetaNum
    // If there's already an ordinal row with the same level, merge counts
    var x = metaNum.clone();
    if (typeof rawLevel !== 'number' || !isFinite(rawLevel) || rawLevel < 0) {
      return x;
    }
    if (count <= 0) return x;
    // Try to merge with existing row at the same level
    for (var i = 1; i < x.array.length; i++) {
      var row = x.array[i];
      if (row.length === 2 && row[1] === rawLevel) {
        row[0] += count;
        return x;
      }
    }
    // A full array gives up its lowest row, never the new top one.
    if (x.array.length >= MetaNum.maxRows && rawLevel > x.array[1][1]) dropLowestRowExactly(x);
    if (x.array.length < MetaNum.maxRows) {
      x.array.push([count, rawLevel]);
    }
    return x;
  }

  // Like toNumber(), but returns the finite JS value for E-notation numbers
  // (10^16 = [[16,1]]) instead of Infinity — used to extract iteration counts
  // (count = y-2) in expande/multiexpande/powerexpande.  Infinity only for
  // genuine ordinals (layer>0 or array.length>1) or values beyond double range
  // (tetration+, 10^(>=309)); the caller then takes the ordinal branch.
  function metaFiniteCount(y) {
    if (y.isNaN()) return NaN;
    if (y.sign === 2) {
      if (y.layer > 0 || y.array.length > 1) return 0;
      var r0s = y.array[0];
      if (r0s.length === 1) return 1 / r0s[0];
      if (r0s.length === 2 && r0s[1] === 1) return r0s[0] < 309 ? Math.pow(10, -r0s[0]) : 0;
      return 0;
    }
    if (y.sign === -1 || y.sign === -2) return -metaFiniteCount(y.neg());
    if (y.layer > 0) return Infinity;            // ω^ω^... tower
    if (y.array.length > 1) return Infinity;     // has ordinal rows
    var r0 = y.array[0];
    if (r0.length === 1) return r0[0];           // plain finite number
    if (r0.length === 2 && r0[1] === 1) {
      // E-notation: value = 10^r0[0], finite JS number when r0[0] <= 308
      var v = Math.pow(10, r0[0]);
      if (!isFinite(v)) return Number.MAX_VALUE; // 10^(>=309): cap at MAX_VALUE
      return r0[0] >= MAX_E && v < 9007199254740992 ? 9007199254740992 : v;
    }
    // r0[1] >= 2 (tetration+) or r0.length >= 3: too large, cap at MAX_VALUE
    return Number.MAX_VALUE;
  }

  P.plus = P.add = function (other) {
    if (!(other instanceof MetaNum)) other = new MetaNum(other);

    // Fast path: both positive, layer 0, single row, finite r0[0]
    if (this.sign === 1 && other.sign === 1 &&
        this.layer === 0 && other.layer === 0 &&
        this.array.length === 1 && other.array.length === 1) {
      var rA = this.array[0];
      var rB = other.array[0];
      var vA = rA[0];
      var vB = rB[0];
      if (isFinite(vA) && isFinite(vB)) {
        var lenA = rA.length;
        var lenB = rB.length;
        if (lenA === 1 && lenB === 1) {
          if (vA === 0) return other.clone();
          if (vB === 0) return this.clone();
          if (vA >= 0 && vB >= 0 && vA <= MAX_SAFE_INTEGER && vB <= MAX_SAFE_INTEGER) {
            var directSum = vA + vB;
            if (directSum <= MAX_SAFE_INTEGER) {
              if (directSum >= 1 || _skipCanon) return makeRaw([[directSum]], 1, 0);
              return new MetaNum(directSum);
            }
            if (isFinite(directSum)) return makeRaw([[Math.log10(directSum), 1]], 1, 0);
          }
        } else if ((lenA === 1 || (lenA === 2 && rA[1] === 1)) &&
                   (lenB === 1 || (lenB === 2 && rB[1] === 1))) {
          if (lenA === 1 && vA === 0) return other.clone();
          if (lenB === 1 && vB === 0) return this.clone();
          if (vA >= 0 && vB >= 0) {
            var eA = lenA === 2 ? vA : Math.log10(vA);
            var eB = lenB === 2 ? vB : Math.log10(vB);
            var aBigger = eA >= eB;
            var hi = aBigger ? eA : eB;
            var lo = aBigger ? eB : eA;
            var diff = hi - lo;
            if (hi > MAX_SAFE_INTEGER || diff > MAX_E) {
              return (aBigger ? this : other).clone();
            }
            var resExp = hi + Math.log10(1 + Math.pow(10, -diff));
            return makeFromPositiveExp(resExp, false);
          }
        }
      }
    }

    if (this.sign === -1 || this.sign === -2) return this.neg().add(other.neg()).neg();
    if (other.sign === -1 || other.sign === -2) return this.sub(other.neg());
    if (isNaNFast(this) || isNaNFast(other)) return MetaNum.NaN.clone();
    if (isZeroFast(this)) return other.clone();
    if (isZeroFast(other)) return this.clone();
    var tInf = isInfFast(this);
    var oInf = isInfFast(other);
    if (tInf && oInf && this.sign !== other.sign) return MetaNum.NaN.clone();
    if (tInf) return this.clone();
    if (oInf) return other.clone();

    // O(1) saturation for EE+ / F+ / ordinal rows / layer > 0
    if (isBeyondEMaxSafe(this) || isBeyondEMaxSafe(other)) {
      if (this.layer > 0 || other.layer > 0) {
        var domAdd = layerDominant(this, other);
        if (domAdd !== null) return domAdd.clone().normalize();
      }
      return this.cmp(other) >= 0 ? this.clone() : other.clone();
    }

    var x = this.clone();

    // For simple numbers, use direct numeric addition
    if (isSimple(x) && isSimple(other)) {
      var directSum2 = x.toNumber() + other.toNumber();
      if (isFinite(directSum2)) return new MetaNum(directSum2);
    }

    var xIsSmall = isSmall(x);
    var oIsSmall = isSmall(other);

    // If one is normal huge and other is small: huge dominates
    if (xIsSmall !== oIsSmall) {
      return oIsSmall ? x : other.clone();
    }

    if (xIsSmall && oIsSmall) {
      // Both sub-unit: 1/A + 1/B = (A + B) / (A * B), where A = 1/x, B = 1/other.
      var xInv = x.clone(); xInv.sign = 1;
      var oInv = other.clone(); oInv.sign = 1;
      var minInv = xInv.lte(oInv) ? xInv : oInv; // corresponds to the larger sub-unit
      var maxInv = xInv.lte(oInv) ? oInv : xInv;
      if (minInv.gt(MetaNum.E_MAX_SAFE_INTEGER) ||
          maxInv.gt(MetaNum.E_MAX_SAFE_INTEGER) ||
          maxInv.div(minInv).gt(MetaNum.MAX_SAFE_INTEGER)) {
        return (xInv.lte(oInv) ? x : other).clone();
      }
      // two ordinary doubles add directly (one rounding instead of the formula's four)
      var xNum = x.toNumber(), oNum = other.toNumber();
      if (isFinite(xNum) && isFinite(oNum) && Math.min(xNum, oNum) >= 2.2250738585072014e-308) {
        return new MetaNum(xNum + oNum);
      }
      return xInv.add(oInv).div(xInv.mul(oInv));
    }

    var cmpVal = x.cmp(other);
    var p = cmpVal <= 0 ? x : other;
    var q = cmpVal >= 0 ? x : other;
    var t;

    // Normal (non-small) addition
    if (q.gt(MetaNum.E_MAX_SAFE_INTEGER) || q.div(p).gt(MetaNum.MAX_SAFE_INTEGER)) {
      t = q === x ? x : other.clone();
    } else if (!q.array[0][1]) {
      t = new MetaNum(x.toNumber() + other.toNumber());
    } else if (q.array[0][1] === 1) {
      var a = p.array[0][1] ? p.array[0][0] : Math.log10(p.array[0][0]);
      t = new MetaNum([a + Math.log10(Math.pow(10, q.array[0][0] - a) + 1), 1]);
    }

    return t;
  };
  Q.plus = Q.add = function (x, y) {
    return (x instanceof MetaNum ? x : new MetaNum(x)).add(y);
  };

  P.minus = P.sub = function (other) {
    if (!(other instanceof MetaNum)) other = new MetaNum(other);

    // Fast path: both positive, layer 0, single row, finite r0[0]
    if (this.sign === 1 && other.sign === 1 &&
        this.layer === 0 && other.layer === 0 &&
        this.array.length === 1 && other.array.length === 1) {
      var rA = this.array[0];
      var rB = other.array[0];
      var vA = rA[0];
      var vB = rB[0];
      if (isFinite(vA) && isFinite(vB)) {
        var lenA = rA.length;
        var lenB = rB.length;
        if (lenA === 1 && lenB === 1) {
          if (vB === 0) return this.clone();
          if (vA === vB) return makeRaw([[0]], 1, 0);
          if (vA >= 0 && vB >= 0 && vA <= MAX_SAFE_INTEGER && vB <= MAX_SAFE_INTEGER) {
            var directDiff = vA - vB;
            var absDiff = directDiff < 0 ? -directDiff : directDiff;
            if (absDiff <= MAX_SAFE_INTEGER) {
              if (absDiff >= 1 || _skipCanon) return makeRaw([[absDiff]], directDiff < 0 ? -1 : 1, 0);
              return new MetaNum(directDiff);
            }
          }
        } else if ((lenA === 1 || (lenA === 2 && rA[1] === 1)) &&
                   (lenB === 1 || (lenB === 2 && rB[1] === 1))) {
          if (lenB === 1 && vB === 0) return this.clone();
          if (lenA === 1 && vA === 0) return other.neg();
          if (vA >= 0 && vB >= 0) {
            var eA = lenA === 2 ? vA : Math.log10(vA);
            var eB = lenB === 2 ? vB : Math.log10(vB);
            if (eA === eB) return makeRaw([[0]], 1, 0);
            var neg = eB > eA;
            var hi = neg ? eB : eA;
            var lo = neg ? eA : eB;
            var diff = hi - lo;
            if (hi > MAX_SAFE_INTEGER || diff > MAX_E) {
              var dom = (neg ? other : this).clone();
              if (neg) dom.sign = -1;
              return dom;
            }
            var resExp = hi + Math.log10(-Math.expm1(-diff * Math.LN10));
            return makeFromPositiveExp(resExp, neg);
          }
        }
      }
    }

    if (this.sign === -1 || this.sign === -2) return this.neg().sub(other.neg()).neg();
    if (other.sign === -1 || other.sign === -2) return this.add(other.neg());
    if (isNaNFast(this) || isNaNFast(other)) return MetaNum.NaN.clone();
    var tInf = isInfFast(this);
    var oInf = isInfFast(other);
    if (tInf && oInf) return MetaNum.NaN.clone();
    if (tInf) return this.clone();
    if (oInf) return other.neg();
    if (isZeroFast(other)) return this.clone();

    var cmpVal = this.cmp(other);
    if (cmpVal === 0) return makeRaw([[0]], 1, 0);

    // O(1) saturation for EE+ / F+ / ordinal rows / layer > 0
    if (isBeyondEMaxSafe(this) || isBeyondEMaxSafe(other)) {
      if (cmpVal > 0) return this.clone();
      return other.neg();
    }

    var x = this.clone();
    var n = cmpVal < 0;
    var p = n ? x : other;
    var q = n ? other : x;
    var t;

    // Two sub-unit values with the smaller one below the E range
    // (1/F100 − 1/G5): the larger one is the result. The q.div(p) test below
    // cannot see this, since log10 of such a reciprocal has no plain form,
    // and every branch was skipped (sub returned undefined).
    if (isSmall(p) && isSmall(q)) {
      var pInv = p.clone();
      pInv.sign = 1;
      if (pInv.gt(MetaNum.E_MAX_SAFE_INTEGER) || q.div(p).gt(MetaNum.MAX_SAFE_INTEGER)) {
        t = q.clone();
        return n ? t.neg() : t;
      }
      // Both sub-unit and within 2^53 of each other. Two ordinary doubles subtract directly;
      // otherwise 1/P − 1/Q = (Q − P)/(P·Q) on the stored reciprocals (P = 1/p > Q = 1/q).
      // The branches below read r0 as the value itself, which an E-form reciprocal is not.
      var xNum = x.toNumber(), oNum = other.toNumber();
      if (xNum > 0 && oNum > 0 && isFinite(xNum) && isFinite(oNum) && Math.min(xNum, oNum) >= 2.2250738585072014e-308) {
        return new MetaNum(xNum - oNum);
      }
      var qInv = q.clone();
      qInv.sign = 1;
      t = pInv.sub(qInv).div(pInv.mul(qInv));
      return n ? t.neg() : t;
    }

    // For very large q, subtraction of small values is negligible
    if (q.gt(MetaNum.E_MAX_SAFE_INTEGER)) {
      t = q.clone();
      t = n ? t.neg() : t;
    } else if (q.div(p).gt(MetaNum.MAX_SAFE_INTEGER)) {
      t = q.clone();
      t = n ? t.neg() : t;
    } else if (!q.array[0][1]) {
      t = new MetaNum(x.toNumber() - other.toNumber());
    } else if (q.array[0][1] === 1) {
      var a = p.array[0][1] ? p.array[0][0] : Math.log10(p.array[0][0]);
      t = new MetaNum([a + Math.log10(Math.pow(10, q.array[0][0] - a) - 1), 1]);
      t = n ? t.neg() : t;
    }

    return t;
  };
  Q.minus = Q.sub = function (x, y) {
    return (x instanceof MetaNum ? x : new MetaNum(x)).sub(y);
  };

  P.times = P.mul = function (other) {
    if (!(other instanceof MetaNum)) other = new MetaNum(other);

    // Fast path: both positive, layer 0, single row, finite r0[0]
    if (this.sign === 1 && other.sign === 1 &&
        this.layer === 0 && other.layer === 0 &&
        this.array.length === 1 && other.array.length === 1) {
      var rA = this.array[0];
      var rB = other.array[0];
      var vA = rA[0];
      var vB = rB[0];
      if (isFinite(vA) && isFinite(vB)) {
        var lenA = rA.length;
        var lenB = rB.length;
        if (lenA === 1 && lenB === 1) {
          if (vA === 0 || vB === 0) return makeRaw([[0]], 1, 0);
          if (vA === 1) return other.clone();
          if (vB === 1) return this.clone();
          if (vA > 0 && vB > 0 && vA <= MAX_SAFE_INTEGER && vB <= MAX_SAFE_INTEGER) {
            var prod = vA * vB;
            if (prod <= MAX_SAFE_INTEGER) {
              if (prod >= 1 || _skipCanon) return makeRaw([[prod]], 1, 0);
              return new MetaNum(prod);
            }
            // Past 2^53 add the logs, as the E-form branch below does. log10(a·b)
            // rounds differently and made x^x step down by one ulp between
            // x = 2^53 − 1 (plain) and x = 2^53 (E-form).
            return makeFromPositiveExp(Math.log10(vA) + Math.log10(vB), false);
          }
        } else if ((lenA === 1 || (lenA === 2 && rA[1] === 1)) &&
                   (lenB === 1 || (lenB === 2 && rB[1] === 1))) {
          if ((lenA === 1 && vA === 0) || (lenB === 1 && vB === 0)) return makeRaw([[0]], 1, 0);
          if (lenA === 1 && vA === 1) return other.clone();
          if (lenB === 1 && vB === 1) return this.clone();
          if (vA > 0 && vB > 0) {
            var eA = lenA === 2 ? vA : Math.log10(vA);
            var eB = lenB === 2 ? vB : Math.log10(vB);
            return makeFromPositiveExp(eA + eB, false);
          }
        }
      }
    }

    var xNS = toNormalizedSign(this.sign);
    var oNS = toNormalizedSign(other.sign);
    if (xNS * oNS === -1) return this.abs().mul(other.abs()).neg();
    if (this.sign === -2 || this.sign === -1) return this.abs().mul(other.abs());
    if (isNaNFast(this) || isNaNFast(other)) return MetaNum.NaN.clone();
    var xZero = isZeroFast(this);
    var oZero = isZeroFast(other);
    var xInf = isInfFast(this);
    var oInf = isInfFast(other);
    if ((xZero && oInf) || (xInf && oZero)) return MetaNum.NaN.clone();
    if (xZero || oZero) return makeRaw([[0]], 1, 0);
    if (isOneFast(other)) return this.clone();
    if (isOneFast(this)) return other.clone();
    if (xInf) return this.clone();
    if (oInf) return other.clone();

    // Sub-unit * non-sub-unit: a * (1/b) = a / b. Must run before the
    // EE_MAX_SAFE_INTEGER / layer saturation shortcuts so F100 * (1/F100) = 1
    // and 1ε100 * (1/1ε100) = 1 instead of saturating to the huge operand.
    var xSmall = isSmall(this);
    var oSmall = isSmall(other);
    if (xSmall !== oSmall && (!isSimple(this) || !isSimple(other))) {
      if (xSmall) {
        var xUnwrapped = this.clone(); xUnwrapped.sign = 1;
        return other.div(xUnwrapped);
      } else {
        var oUnwrapped = other.clone(); oUnwrapped.sign = 1;
        return this.div(oUnwrapped);
      }
    }

    // O(1) saturation above EE_MAX_SAFE_INTEGER (includes layer > 0, ordinal rows, F+)
    if (isBeyondEEMaxSafe(this) || isBeyondEEMaxSafe(other)) {
      if (this.layer > 0 || other.layer > 0) {
        var domMul = layerDominant(this, other);
        if (domMul !== null) return domMul.clone().normalize();
      }
      return this.cmp(other) >= 0 ? this.clone() : other.clone();
    }
    // A sub-unit tower (sign 2, layer > 0) is not "beyond EE" — that test is for
    // values above 1 — but it still swallows a layer-0 factor: 2 · (1/ε) = 1/ε.
    // Without this the log path below reads the layered rows as a plain number.
    if (this.layer > 0 || other.layer > 0) {
      var domMulSub = layerDominant(this, other);
      if (domMulSub !== null) return domMulSub.clone().normalize();
    }

    if (isSimple(this) && isSimple(other)) {
      var nx = magnitudeOf(this);
      var ny = magnitudeOf(other);
      var n = nx * ny;
      if (isFinite(n) && n !== 0 && Math.abs(n) <= MAX_SAFE_INTEGER) {
        if (Math.abs(n) < 1) return new MetaNum(1 / Math.abs(n)).rec();
        return new MetaNum(n);
      }
    }

    // General case: result = 10^(log10(x) + log10(y))
    var logSum = this.log10().add(other.log10());
    if (logSum.sign === -1) {
      return MetaNum.pow(MetaNum.TEN, logSum.abs()).rec();
    }
    return MetaNum.pow(MetaNum.TEN, logSum);
  };
  Q.times = Q.mul = function (x, y) {
    return (x instanceof MetaNum ? x : new MetaNum(x)).mul(y);
  };

  P.divide = P.div = function (other) {
    if (!(other instanceof MetaNum)) other = new MetaNum(other);

    // Fast path: both positive, layer 0, single row, finite r0[0]
    if (this.sign === 1 && other.sign === 1 &&
        this.layer === 0 && other.layer === 0 &&
        this.array.length === 1 && other.array.length === 1) {
      var rA = this.array[0];
      var rB = other.array[0];
      var vA = rA[0];
      var vB = rB[0];
      if (isFinite(vA) && isFinite(vB)) {
        var lenA = rA.length;
        var lenB = rB.length;
        if (lenA === 1 && lenB === 1) {
          if (vB === 0) return vA === 0 ? MetaNum.NaN.clone() : MetaNum.POSITIVE_INFINITY.clone();
          if (vA === 0) return makeRaw([[0]], 1, 0);
          if (vB === 1) return this.clone();
          if (vA === vB) return makeRaw([[1]], 1, 0);
          if (vA > 0 && vB > 0 && vA <= MAX_SAFE_INTEGER && vB <= MAX_SAFE_INTEGER) {
            var quot = vA / vB;
            if (isFinite(quot) && quot !== 0 && quot <= MAX_SAFE_INTEGER) {
              if (quot >= 1 || _skipCanon) return makeRaw([[quot]], 1, 0);
              return makeRaw([[1 / quot]], 2, 0);
            }
          }
        } else if ((lenA === 1 || (lenA === 2 && rA[1] === 1)) &&
                   (lenB === 1 || (lenB === 2 && rB[1] === 1))) {
          if (lenB === 1 && vB === 0) return MetaNum.POSITIVE_INFINITY.clone();
          if (lenA === 1 && vA === 0) return makeRaw([[0]], 1, 0);
          if (lenB === 1 && vB === 1) return this.clone();
          if (vA > 0 && vB > 0) {
            var eA = lenA === 2 ? vA : Math.log10(vA);
            var eB = lenB === 2 ? vB : Math.log10(vB);
            var diffE = eA - eB;
            if (diffE === 0) return makeRaw([[1]], 1, 0);
            if (diffE > 0 && diffE < MAX_E) {
              var qv = Math.pow(10, diffE);
              // the exponents are doubles, which leaves this much doubt in the quotient
              var qf = Math.round(qv);
              if (Math.abs(qv - qf) < qv * (1 + eA) * 1e-15) qv = qf;
              return makeRaw([[qv]], 1, 0);
            }
            return makeFromPositiveExp(diffE, false);
          }
        }
      }
    }

    var xNS = toNormalizedSign(this.sign);
    var oNS = toNormalizedSign(other.sign);
    if (xNS * oNS === -1) return this.abs().div(other.abs()).neg();
    if (this.sign === -2 || this.sign === -1) return this.abs().div(other.abs());
    if (isNaNFast(this) || isNaNFast(other)) return MetaNum.NaN.clone();
    var xInf = isInfFast(this);
    var oInf = isInfFast(other);
    if (xInf && oInf) return MetaNum.NaN.clone();
    var xZero = isZeroFast(this);
    var oZero = isZeroFast(other);
    if (xZero && oZero) return MetaNum.NaN.clone();
    if (oZero) return MetaNum.POSITIVE_INFINITY.clone();
    if (isOneFast(other)) return this.clone();
    if (this.eq(other)) return makeRaw([[1]], 1, 0);
    if (xInf) return this.clone();
    if (oInf) return makeRaw([[0]], 1, 0);

    // 0 / y = 0. Must come before the saturation branch: with y above
    // EE_MAX_SAFE_INTEGER that branch takes log10(0), and 0 / F5 came out as
    // 1E-1 (and 0 mod F5, built on div, went wrong too).
    if (xZero) return makeRaw([[0]], 1, 0);
    if (isBeyondEEMaxSafe(this) || isBeyondEEMaxSafe(other)) {
      if (this.gt(other)) return this.clone();
      var logDiffHi = this.log10().sub(other.log10());
      if (logDiffHi.sign === -1) {
        return MetaNum.pow(MetaNum.TEN, logDiffHi.abs()).rec();
      }
      return MetaNum.pow(MetaNum.TEN, logDiffHi);
    }

    if (isSimple(this) && isSimple(other)) {
      var nx = magnitudeOf(this);
      var ny = magnitudeOf(other);
      var n = nx / ny;
      if (isFinite(n) && n !== 0 && Math.abs(n) <= MAX_SAFE_INTEGER) {
        if (Math.abs(n) < 1) return new MetaNum(1 / Math.abs(n)).rec();
        return new MetaNum(n);
      }
    }

    // General case: result = 10^(log10(x) - log10(y))
    var logDiff = this.log10().sub(other.log10());
    if (logDiff.sign === -1) {
      return MetaNum.pow(MetaNum.TEN, logDiff.abs()).rec();
    }
    var result = MetaNum.pow(MetaNum.TEN, logDiff);
    var fp = result.floor();
    if (DIV_EPS_VAL === null) DIV_EPS_VAL = new MetaNum(1e-9);
    if (result.sub(fp).abs().lt(DIV_EPS_VAL)) return fp;
    return result;
  };
  Q.divide = Q.div = function (x, y) {
    return (x instanceof MetaNum ? x : new MetaNum(x)).div(y);
  };

  P.reciprocate = P.rec = function () {
    if (this.isNaN()) return MetaNum.NaN.clone();
    if (this.eq(MetaNum.ZERO)) return MetaNum.NaN.clone();
    if (this.isInfinite()) return MetaNum.ZERO.clone();
    // Every level, E-form included, takes the reciprocal sign toggle: a sub-unit value
    // stores its reciprocal, so 1/x keeps x's array exactly. Negating r0[0] of an E-form
    // gave a plain [[1e-20]] with sign 1 for 10^16 .. 10^308; rec() of that is sign 2 with
    // [[1e-20]], which cmp read as tiny, so rec(rec(1e20)) < 5e19.
    var x = this.clone();
    if (x.layer === 0 && x.array.length === 1 && x.array[0].length === 1 && x.array[0][0] === 1) return x; // 1/1
    // Toggle between large and small: 1↔2, -1↔-2
    x.sign = x.sign === 1 ? 2 : x.sign === 2 ? 1 : x.sign === -1 ? -2 : -1;
    // _skipCanon: the reciprocal of a sub-unit value is a NORMAL value (rec(0.5)
    // = 2) — canonicalizeSubUnit would otherwise flip it straight back.
    _skipCanon++;
    try { return x.normalize(); } finally { _skipCanon--; }
  };
  Q.reciprocate = Q.rec = function (x) {
    return new MetaNum(x).rec();
  };

  P.toPower = P.pow = function (other) {
    if (!(other instanceof MetaNum)) other = new MetaNum(other);
    if (isNaNFast(this) || isNaNFast(other)) return MetaNum.NaN.clone();
    if (this.sign === -1 || this.sign === -2) {
      var absPow = this.abs().pow(other);
      if (other.isint()) {
        return other.mod(2).eq(0) ? absPow : absPow.neg();
      }
      return MetaNum.NaN.clone();
    }
    if (isZeroFast(other)) return makeRaw([[1]], 1, 0);
    if (isZeroFast(this)) {
      return other.sign === -1 || other.sign === -2 ? MetaNum.POSITIVE_INFINITY.clone() : makeRaw([[0]], 1, 0);
    }
    if (isOneFast(this)) return makeRaw([[1]], 1, 0);
    if (isOneFast(other)) return this.clone();
    // Infinite operands; the base is positive here. This returned the base
    // whatever the exponent was: 10^Infinity = 10, 0.5^Infinity = 0.5.
    if (isInfFast(this) || isInfFast(other)) {
      var negExp = other.sign === -1 || other.sign === -2;
      var grows = isInfFast(this) || this.gt(MetaNum.ONE);
      return grows !== negExp ? MetaNum.POSITIVE_INFINITY.clone() : makeRaw([[0]], 1, 0);
    }

    // Fast path: 10^other for positive non-small other
    if (isTenFast(this) && other.sign === 1) {
      if (other.layer > 0 || other.array.length > 1) return other.clone();
      if (isTowerHeightEncoded(other)) return other.clone();
      var oR0 = other.array[0];
      if (oR0.length === 1 && isFinite(oR0[0]) && oR0[0] >= MAX_E && oR0[0] <= MAX_SAFE_INTEGER) {
        return makeRaw([[oR0[0], 1]], 1, 0);
      }
      if (oR0.length === 2 && isFinite(oR0[0]) && oR0[0] >= MAX_E && oR0[0] <= MAX_SAFE_INTEGER) {
        return makeRaw([[oR0[0], oR0[1] + 1]], 1, 0);
      }
      var newRow0 = oR0.slice(0);
      newRow0[1] = (newRow0[1] || 0) + 1;
      return new MetaNum(newRow0);
    }

    // Fast path: E-form base (10^e)^y with plain positive y
    if (this.sign === 1 && other.sign === 1 &&
        this.layer === 0 && other.layer === 0 &&
        this.array.length === 1 && other.array.length === 1 &&
        this.array[0].length === 2 && this.array[0][1] === 1 &&
        other.array[0].length === 1) {
      var eBase = this.array[0][0];
      var yVal = other.array[0][0];
      if (isFinite(eBase) && isFinite(yVal) && eBase > 0 && yVal > 0) {
        var prodE = eBase * yVal;
        if (isFinite(prodE)) return makeFromPositiveExp(prodE, false);
      }
    }

    if (isSimple(this) && isSimple(other)) {
      var powVal = Math.pow(this.toNumber(), other.toNumber());
      // A subnormal double (below 2^-1022) has lost mantissa bits, down to one
      // at 5e-324: Math.pow(10, -320) is 9.99989e-321.  Those results take the
      // log-domain path below, like the ones that underflow to 0.
      if (Number.isFinite(powVal) && Math.abs(powVal) <= MAX_SAFE_INTEGER &&
          Math.abs(powVal) >= MIN_NORMAL) return new MetaNum(powVal);
    }
    // For small exponents: 10^small approaches 1 from above
    if (isSimple(this) && isSimple(other) && isSmall(other)) {
      var smallPow = Math.pow(this.toNumber(), other.toNumber());
      if (Number.isFinite(smallPow)) return new MetaNum(smallPow);
    }
    // For very small exponents on 10, return approximately 1
    if (isTenFast(this) && isSmall(other)) {
      return makeRaw([[1]], 1, 0);
    }
    var logResult = this.log10().mul(other);
    if (logResult.sign === -1 || logResult.sign === -2) {
      var posResult = MetaNum.pow(MetaNum.TEN, logResult.neg());
      posResult.sign = posResult.sign === 1 ? 2 : posResult.sign === 2 ? 1 : posResult.sign === -1 ? -2 : -1;
      return posResult.normalize();
    }
    return MetaNum.pow(MetaNum.TEN, logResult);
  };
  Q.toPower = Q.pow = function (x, y) {
    return (x instanceof MetaNum ? x : new MetaNum(x)).pow(y);
  };

  P.exponential = P.exp = function () {
    if (this.isNaN()) return MetaNum.NaN.clone();
    if (this.sign === -1 || this.sign === -2) return this.abs().exp().rec();
    if (isSimple(this) && !isSmall(this)) {
      var ev = Math.exp(this.array[0][0]);
      if (Number.isFinite(ev)) return new MetaNum(ev);
    }
    return MetaNum.pow(Math.E, this);
  };
  Q.exponential = Q.exp = function (x) {
    return new MetaNum(x).exp();
  };

  P.squareRoot = P.sqrt = function () {
    return this.root(2);
  };
  Q.squareRoot = Q.sqrt = function (x) {
    return new MetaNum(x).sqrt();
  };

  // The whole number next to v where it is the exact answer (64^(1/3) is 3.9999999999999996)
  function nearestExact(v, isExact) {
    var whole = Math.round(v);
    return Math.abs(v - whole) < 1e-12 * Math.abs(whole) && isExact(whole) ? whole : v;
  }

  P.cubeRoot = P.cbrt = function () {
    return this.root(3);
  };
  Q.cubeRoot = Q.cbrt = function (x) {
    return new MetaNum(x).cbrt();
  };

  P.root = function (other) {
    var x = this.clone();
    other = new MetaNum(other);
    if (x.isNaN() || other.isNaN()) return MetaNum.NaN.clone();
    if (x.isInfinite()) return x;
    if (other.eq(MetaNum.ZERO)) return MetaNum.POSITIVE_INFINITY.clone();
    if (x.sign === -1 || x.sign === -2) {
      if (other.abs().mod(2).eq(MetaNum.ONE)) return x.abs().root(other).neg();
      var recip = other.rec();
      if (recip.isint()) {
        var rPow = x.abs().pow(recip);
        return recip.abs().mod(2).eq(MetaNum.ONE) ? rPow.neg() : rPow;
      }
      return MetaNum.NaN.clone();
    }
    // A negative degree is the reciprocal of the positive one (root(16, -2) = 1/4).
    if (other.sign === -1 || other.sign === -2) return x.root(other.neg()).rec();
    if (isNumeric(x) && isNumeric(other)) {
      // magnitudeOf: a sub-unit x (sign 2) stores the reciprocal in r0, so
      // sqrt(0.25) must read 0.25, not the stored 4 (which gave 2).
      var plainRoot = Math.pow(magnitudeOf(x), 1 / magnitudeOf(other));
      // outside the normal double range (root(1e300, 0.5) = 1e600): pow() below
      if (isFinite(plainRoot) && plainRoot >= 2.2250738585072014e-308) {
        var radicand = magnitudeOf(x), degree = magnitudeOf(other);
        return new MetaNum(nearestExact(plainRoot, function (w) { return Math.pow(w, degree) === radicand; }));
      }
    }
    // A sub-unit x stores its reciprocal, in E-form past 2^53 (1e-20 is
    // [[20, 1]] sign 2).  root(1/v) = 1/root(v); the row arithmetic below
    // reads the row as the value itself, so sqrt(1e-20) came out as 1e10.
    if (x.sign === 2 && !isNumeric(x)) return x.rec().root(other).rec();
    // That arithmetic also reads the degree as a plain number of at least 1.
    // A sub-unit degree (stored as its reciprocal) or an E-form degree goes
    // through pow(): root(x, n) = x^(1/n).
    if (x.layer === 0 && x.array.length === 1 && !(isNumeric(other) && other.sign === 1)) {
      return x.pow(other.rec());
    }
    // Handle E^m format (iterated exponentiation levels)
    if (x.layer === 0 && x.array.length === 1 && x.array[0].length > 1 && isNumeric(other)) {
      var r0 = x.array[0];
      var n = other.array[0][0];
      // Tower-height encoded: root_n(10↑↑H) = 10^((10↑↑(H-1))/n). When H
      // exceeds double precision H-1 === H and the top exponent (10↑↑(H-1))
      // is so large that dividing by n is representation-level identity, so
      // only the top exponent changes and the value is unchanged (R-35-3).
      // Without this branch m = r0[1] = 1 would be misread as E^1 and r0[0]
      // would be halved, collapsing 10↑↑(10^54) to 10↑↑(10^27).
      if (isTowerHeightEncoded(x)) return x.clone();
      var m = r0[1]; // number of 10^ wrappings: 1=E, 2=EE, >=3=F or higher
      var newR0;
      if (m === 1) {
        // E^1: value = 10^r0[0]. root_n = 10^(r0[0]/n)
        newR0 = r0.slice(0);
        newR0[0] = r0[0] / n;
      } else if (m === 2) {
        // E^2 (EE): value = 10^(10^r0[0])
        // root_n = 10^((10^r0[0])/n)
        // If 10^r0[0] is computable as JS number, unwrap one level: E((10^r0[0])/n)
        var powVal = Math.pow(10, r0[0]);
        if (isFinite(powVal) && powVal > 0 && powVal / n > 0) {
          newR0 = [powVal / n, 1]; // drop to E-level
        } else {
          // Too large: use identity a/b = 10^(log10(a) - log10(b)) inside one 10^
          // root_n(10^(10^x)) = 10^(10^(x - log10(n)))
          newR0 = r0.slice(0);
          newR0[0] = r0[0] - Math.log10(n);
        }
      } else {
        // E^m with m >= 3: V = 10^U, U = 10^W, W = E^(m-2)(r0[0]), and
        //   root_n(V) = 10^(U/n) = 10^10^(W - log10(n)).
        // The change lands on W, two exponentials below the top — never on
        // r0[0] directly. (Subtracting log10(n) from r0[0] turned
        // sqrt(10↑↑5) = [[1e10,3]] into [[1e10 - 0.301, 3]], which is far
        // below 10↑↑5 and does not square back to it.)
        //   m == 3: W = 10^r0[0]. If W is a double the subtraction is exact.
        //   otherwise W is far beyond double precision, W - log10(n) === W,
        //   and the root equals x at representable precision.
        var wVal = m === 3 ? Math.pow(10, r0[0]) : Infinity;
        if (isFinite(wVal) && wVal < MAX_SAFE_INTEGER && wVal - Math.log10(n) > 0) {
          newR0 = r0.slice(0);
          newR0[0] = Math.log10(wVal - Math.log10(n));
        } else {
          return x.clone();
        }
      }
      var result = new MetaNum();
      result.array = [newR0];
      result.sign = 1;
      result.layer = 0;
      result.normalize = P.normalize;
      return result.normalize();
    }
    return x;
  };
  Q.root = function (x, y) {
    return new MetaNum(x).root(y);
  };

  P.generalLogarithm = P.log10 = function () {
    if (this.isNaN() || this.sign === -1 || this.sign === -2) return MetaNum.NaN.clone();
    if (this.isInfinite()) return this;
    if (this.eq(MetaNum.ZERO)) return MetaNum.NEGATIVE_INFINITY.clone();
    if (isNumeric(this)) {
      // magnitudeOf: a sub-unit operand stores the reciprocal in r0, so
      // log10(0.5) must read 0.5, not the stored 2.
      var lv = Math.log10(magnitudeOf(this));
      if (Number.isFinite(lv)) return new MetaNum(lv);
    }
    // Sub-unit E-form: sign 2/-2 with an r0 longer than 1 stores the
    // RECIPROCAL (e.g. 10^-324 → [[324,1]] sign 2). log10(1/|x|) = -log10(|x|),
    // and rec() unwraps the reciprocal back to the magnitude. Without this,
    // log10(10^-324) returned +324, so 10^-324 · 10^324 became 10^648.
    if (this.sign === 2 &&
        this.layer === 0 && this.array.length === 1 && this.array[0].length > 1) {
      return this.rec().log10().neg();
    }
    if (this.layer === 0 && this.array.length === 1 && this.array[0].length > 1) {
      var r0 = this.array[0];
      // Tower-height encoded: log10(10↑↑H) = 10↑↑(H-1). When H exceeds
      // double precision H-1 === H, so the result is representation-level
      // identity. Without this branch r0[1]-- would decrement the INNER
      // exponent of the encoded height, collapsing 10↑↑(10^54) to 10↑↑53.
      if (isTowerHeightEncoded(this)) return this.clone();
      if (r0[1] > 0) {
        if (r0.length === 2 && isFinite(r0[0]) && r0[0] >= 1 && r0[0] <= MAX_SAFE_INTEGER) {
          if (r0[1] === 1) return makeRaw([[r0[0]]], 1, 0);
          if (r0[0] >= MAX_E) return makeRaw([[r0[0], r0[1] - 1]], 1, 0);
        }
        var newR0 = r0.slice(0);
        newR0[1]--;
        return new MetaNum(newR0);
      }
      return this;
    }
    return this;
  };
  Q.generalLogarithm = Q.log10 = function (x) {
    return new MetaNum(x).log10();
  };

  P.logarithm = P.logBase = P.log = function (base) {
    var x = this.clone();
    if (x.isNaN() || x.sign === -1 || x.sign === -2) return MetaNum.NaN.clone();
    base = new MetaNum(base);
    if (base.isNaN() || base.sign === -1 || base.sign === -2 || base.eq(MetaNum.ZERO) || base.eq(MetaNum.ONE)) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ZERO)) return (base.lt(MetaNum.ONE) ? MetaNum.POSITIVE_INFINITY : MetaNum.NEGATIVE_INFINITY).clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ZERO.clone();
    if (isNumeric(x) && isNumeric(base)) {
      var antilog = magnitudeOf(x), logOf = magnitudeOf(base);
      var lv = nearestExact(Math.log(antilog) / Math.log(logOf), function (w) { return Math.pow(logOf, w) === antilog; });
      if (Number.isFinite(lv)) return new MetaNum(lv);
    }
    return x.log10().div(base.log10());
  };
  Q.logarithm = Q.logBase = Q.log = function (x, base) {
    return new MetaNum(x).logBase(base);
  };

  P.naturalLogarithm = P.ln = function () {
    if (this.sign === -1 || this.sign === -2) return MetaNum.NaN.clone();
    if (this.isNaN()) return MetaNum.NaN.clone();
    if (this.eq(MetaNum.ZERO)) return MetaNum.NEGATIVE_INFINITY.clone();
    if (this.isInfinite()) return this;
    if (isNumeric(this)) {
      // magnitudeOf: a sub-unit operand stores the reciprocal in r0, so
      // ln(0.5) must read 0.5, not the stored 2.
      var lv = Math.log(magnitudeOf(this));
      if (Number.isFinite(lv)) return new MetaNum(lv);
    }
    return this.log10().div(new MetaNum(Math.LOG10E));
  };
  Q.naturalLogarithm = Q.ln = function (x) {
    return new MetaNum(x).ln();
  };

  P.modular = P.mod = function (other) {
    other = new MetaNum(other);
    if (other.eq(MetaNum.ZERO)) return MetaNum.ZERO.clone();
    if (this.sign === -1 || this.sign === -2) return this.abs().mod(other.abs()).neg();
    if (other.sign === -1 || other.sign === -2) return this.mod(other.abs());
    if (this.isInfinite()) return MetaNum.NaN.clone();
    if (this.lt(other)) return this.clone();
    // 10^m mod n for whole m and n, by modular exponentiation. A product of two
    // residues passes 2^53 once n is above about 9.4e7, so those use BigInt.
    var plainDivisor = other.sign === 1 && isNumeric(other) ? other.array[0][0] : NaN;
    if (this.layer === 0 && this.array.length === 1 && this.array[0].length === 2 && this.array[0][1] === 1) {
      var exp = this.array[0][0];
      if (Number.isInteger(exp) && Number.isInteger(plainDivisor)) {
        var big = plainDivisor > 94906265 && typeof BigInt === "function";
        var modVal = big ? BigInt(plainDivisor) : plainDivisor;
        var result = big ? BigInt(1) : 1;
        var base = big ? BigInt(10) % modVal : 10 % modVal;
        for (var e = exp; e > 0; e = Math.floor(e / 2)) {
          if (e % 2 === 1) result = (result * base) % modVal;
          base = (base * base) % modVal;
        }
        return new MetaNum(Number(result));
      }
    }
    // Both within the double range: the IEEE remainder is exact and below the
    // divisor. x − ⌊x/y⌋·y is neither (3 mod 0.00001 was −4.4e-16).
    var remainder = this.toNumber() % other.toNumber();
    if (isFinite(remainder)) {
      // below 1 the reciprocal is stored, which is what comparisons expect
      if (remainder > 0 && remainder < 1) {
        var inverse = new MetaNum(1 / remainder);
        inverse.sign = 2;
        return inverse;
      }
      return new MetaNum(remainder);
    }
    // Past 2^53 the quotient has no unit digit, so the remainder has none either.
    var quotient = this.div(other);
    if (quotient.gt(MetaNum.MAX_SAFE_INTEGER)) return makeRaw([[0]], 1, 0);
    return this.sub(quotient.floor().mul(other));
  };
  Q.modular = Q.mod = function (x, y) {
    return new MetaNum(x).mod(y);
  };

  P.gamma = function () {
    if (this.isNaN()) return this.clone();
    if (isZeroFast(this)) return MetaNum.NaN.clone();                 // a pole, as at -1, -2, …
    if (this.sign === -1 || this.sign === -2) {
      if (this.isInfinite() || this.isint()) return MetaNum.NaN.clone();
      // gamma(x) = pi / (sin(pi x) gamma(1 - x)), with the sine of the distance to the nearest whole number
      if (this.gt(-1e-15)) return this.rec();                         // 1/x - 0.577..., past the doubles from -5e-309 on
      var at = this.toNumber(), nearest = Math.round(at), gap = at - nearest;
      var sine = Math.sin(Math.PI * gap) * (nearest % 2 ? -1 : 1);
      return new MetaNum(Math.PI / sine).div(new MetaNum(1 - at).gamma());
    }
    if (this.isInfinite()) return this.clone();
    if (this.lt(1e-15)) return this.rec();       // 1/x - 0.577...
    if (isSimple(this)) {
      var n = magnitudeOf(this);   // sub-unit r0 holds the reciprocal
      if (Number.isInteger(n) && n >= 0 && n <= 100) {
        var f = 1;
        for (var i = 2; i < n; i++) f *= i;
        return new MetaNum(f);
      }
      var g = f_gamma(n);
      if (Number.isFinite(g) && Math.abs(g) <= MAX_SAFE_INTEGER) return new MetaNum(g);
      var logG = f_logGamma(n);
      if (Number.isFinite(logG)) {
        return MetaNum.pow(10, new MetaNum(logG));
      }
    }
    // MetaNum-domain Stirling main term for non-simple arguments
    // (x ≥ 1e16, E-form, tower-height encoded). gamma(x) = (x-1)!, and
    // x-1 is representation-level identical to x at these scales.
    var lg = factorialLog10(this);
    if (lg !== null) return MetaNum.pow(10, lg);
    return this;
  };
  Q.gamma = function (x) {
    return new MetaNum(x).gamma();
  };

  P.factorial = P.fact = function () {
    if (this.isNaN() || this.isInfinite()) return this;
    if (this.sign === -1 || this.sign === -2) return this.add(1).gamma(); // x! = gamma(x + 1), NaN at -1, -2, …
    if (isSimple(this)) {
      var n = magnitudeOf(this);   // sub-unit r0 holds the reciprocal
      if (Number.isInteger(n) && n >= 0 && n <= 20) {
        var f = 1;
        for (var i = 2; i <= n; i++) f *= i;
        return new MetaNum(f);
      }
      var fa = f_gamma(n + 1);
      if (Number.isFinite(fa) && Math.abs(fa) <= MAX_SAFE_INTEGER) return new MetaNum(fa);
      var logFa = f_logGamma(n + 1);
      if (Number.isFinite(logFa)) {
        return MetaNum.pow(10, new MetaNum(logFa));
      }
    }
    // MetaNum-domain Stirling main term for non-simple arguments.
    var lf = factorialLog10(this);
    if (lf !== null) return MetaNum.pow(10, lf);
    return this;
  };
  Q.factorial = Q.fact = function (x) {
    return new MetaNum(x).fact();
  };

  P.lambertw = function (tol, principal) {
    if (tol === undefined) tol = 1e-10;
    if (principal === undefined) principal = true;
    if (this.isNaN()) return MetaNum.NaN.clone();
    if (this.isInfinite()) return this.clone();
    if (this.lt(-0.36787944117144233)) return MetaNum.NaN.clone(); // -1/e
    // W(x) = x - x^2 + ...: x itself below 1e-16. The iteration for values past plain
    // doubles starts from ln(x) and does not converge there.
    if (principal && this.abs().lt(1e-16)) return this.clone();
    
    // Handle large values with threshold checks (like OmegaNum)
    if (principal) {
      if (this.gt(MetaNum.TETRATED_MAX_SAFE_INTEGER)) return this.clone();
      if (this.gt(MetaNum.EE_MAX_SAFE_INTEGER)) {
        var result = this.clone();
        result.array[0][1]--;
        result.normalize();
        return result;
      }
      if (this.gt(MetaNum.E_MAX_SAFE_INTEGER)) return d_lambertw(this, tol, principal);
      if (isNumeric(this)) {
        try {
          var z = magnitudeOf(this);
          return new MetaNum(f_lambertw(this.sign < 0 ? -z : z, tol, principal));
        } catch (e) {
          return MetaNum.NaN.clone();
        }
      }
    } else {
      if (this.sign === 1 || this.sign === 2) return MetaNum.NaN.clone();
      if (this.abs().gt(MetaNum.EE_MAX_SAFE_INTEGER)) {
        return this.abs().recip().lambertw(tol, principal).neg();
      }
      if (this.abs().gt(MetaNum.E_MAX_SAFE_INTEGER)) return d_lambertw(this, tol, principal);
      if (isNumeric(this)) {
        try {
          return new MetaNum(f_lambertw(
            (this.sign === -2 ? -1 : this.sign) * magnitudeOf(this.abs()), tol, principal));
        } catch (e) {
          return MetaNum.NaN.clone();
        }
      }
    }
    
    return d_lambertw(this, tol, principal);
  };
  Q.lambertw = function (x, tol, principal) {
    return new MetaNum(x).lambertw(tol, principal);
  };

  P.floor = function () {
    if (this.isNaN() || this.isInfinite()) return this.clone();
    if (isSmall(this)) {
      if (this.layer === 0 && this.array.length === 1 && this.array[0].length === 1) {
        var sm = 1 / this.array[0][0];
        return new MetaNum(Math.floor(this.sign === -2 ? -sm : sm));
      }
      // Tiny sub-unit: positive → 0, negative → -1
      return this.sign === 2 ? MetaNum.ZERO.clone() : MetaNum.NEGATIVE_ONE.clone();
    }
    if (this.layer > 0 || this.array.length > 1 || this.array[0].length > 1) return this.clone();
    var v = this.sign === -1 ? -this.array[0][0] : this.array[0][0];
    return new MetaNum(Math.floor(v));
  };
  Q.floor = function (x) {
    return new MetaNum(x).floor();
  };

  P.ceiling = P.ceil = function () {
    if (this.isNaN() || this.isInfinite()) return this.clone();
    if (isSmall(this)) {
      if (this.layer === 0 && this.array.length === 1 && this.array[0].length === 1) {
        var sm = 1 / this.array[0][0];
        return new MetaNum(Math.ceil(this.sign === -2 ? -sm : sm));
      }
      // Tiny sub-unit: positive → 1, negative → 0
      return this.sign === 2 ? MetaNum.ONE.clone() : MetaNum.ZERO.clone();
    }
    if (this.layer > 0 || this.array.length > 1 || this.array[0].length > 1) return this.clone();
    var v = this.sign === -1 ? -this.array[0][0] : this.array[0][0];
    return new MetaNum(Math.ceil(v));
  };
  Q.ceiling = Q.ceil = function (x) {
    return new MetaNum(x).ceil();
  };

  P.round = function () {
    if (this.isNaN() || this.isInfinite()) return this.clone();
    if (isSmall(this)) {
      if (this.layer === 0 && this.array.length === 1 && this.array[0].length === 1) {
        var sm = 1 / this.array[0][0];
        return new MetaNum(Math.round(this.sign === -2 ? -sm : sm));
      }
      return MetaNum.ZERO.clone();
    }
    if (this.layer > 0 || this.array.length > 1 || this.array[0].length > 1) return this.clone();
    var v = this.sign === -1 ? -this.array[0][0] : this.array[0][0];
    return new MetaNum(Math.round(v));
  };
  Q.round = function (x) {
    return new MetaNum(x).round();
  };

  P.isInteger = P.isint = function () {
    if (this.isNaN() || this.isInfinite()) return false;
    if (isSmall(this)) {
      return this.layer === 0 && this.array.length === 1 && this.array[0].length === 1 && this.array[0][0] === 1;
    }
    if (this.sign === -1) return this.abs().isint();
    if (this.layer > 0 || this.array.length > 1 || this.array[0].length > 1) return true;
    return Number.isInteger(this.array[0][0]);
  };
  Q.isInteger = Q.isint = function (x) {
    return new MetaNum(x).isint();
  };

  P.tetrate = P.tetr = function (other, payload) {
    if (payload === undefined) payload = MetaNum.ONE;
    var x = this.clone();
    other = new MetaNum(other);
    payload = new MetaNum(payload);
    if (x.isNaN() || other.isNaN() || payload.isNaN()) return MetaNum.NaN.clone();
    if (other.eq(MetaNum.ZERO)) return payload.clone();
    if (other.eq(-1) && x.gt(MetaNum.ZERO) && x.neq(MetaNum.ONE)) {
      return payload.logBase(x); // (one logarithm: NaN below 0, and not finite at 0)
    }
    if (x.eq(MetaNum.ONE)) return other.eq(-1) ? MetaNum.ZERO.clone() : other.lt(MetaNum.ZERO) ? MetaNum.NaN.clone() : MetaNum.ONE.clone();
    // Bases in (0, 1): for [e^(-e), 1) infinite or huge heights converge; below e^(-e) they oscillate (NaN).
    if (x.gt(MetaNum.ZERO) && x.lt(MetaNum.ONE) && (other.isInfinite() || other.gt(MetaNum.MAX_SAFE_INTEGER)) &&
        (other.sign === 1 || other.sign === 2)) {
      var subBase = x.toNumber();
      if (subBase < 0.06598803584531253) return MetaNum.NaN.clone(); // < e^(-e): oscillates
      // they end in the z with z = x^z, which lies in (0, 1) (at e^(-e) itself the steps take forever to get there)
      for (var subLow = 0, subHigh = 1, subStep = 0; subStep < 80; subStep++) {
        var subMiddle = (subLow + subHigh) / 2;
        if (Math.pow(subBase, subMiddle) > subMiddle) subLow = subMiddle; else subHigh = subMiddle;
      }
      return new MetaNum(subHigh);
    }
    // Bases in (0, 1) with any payload and finite integer height: step directly (slog does not handle base < 1).
    if (x.gt(MetaNum.ZERO) && x.lt(MetaNum.ONE) &&
        other.isint() && other.gte(MetaNum.ZERO) && other.lte(MetaNum.MAX_SAFE_INTEGER)) {
      var spSteps = other.toNumber(), spCur = payload.clone();
      for (var spI = 0; spI < 1000 && spSteps > 0; spI++, spSteps--) spCur = x.pow(spCur);
      if (spSteps === 0) return spCur;
      // It is between 0 and 1 by now, and ends in one value, or in two by turns: two steps at a time until they repeat.
      var spBase = x.toNumber(), spAt = spCur.toNumber();
      if (spBase === 0) return spSteps % 2 ? x.pow(spCur) : spCur; // 1e-1000, past the double range: it has settled long ago
      for (spI = 0; spI < 5e6 && spSteps > 1; spI++, spSteps -= 2) {
        var spThen = Math.pow(spBase, Math.pow(spBase, spAt));
        if (spThen === spAt) break;
        spAt = spThen;
      }
      return new MetaNum(spSteps % 2 ? Math.pow(spBase, spAt) : spAt);
    }
    // Payload of 0 or less with height >= 1: apply one x^payload step so payload becomes positive
    // (works for any height, including > 100 and convergent bases like 1.4).
    if ((payload.lt(MetaNum.ZERO) || payload.eq(MetaNum.ZERO) && x.gt(MetaNum.ZERO)) && other.gte(MetaNum.ONE)) {
      payload = x.pow(payload);
      other = other.sub(MetaNum.ONE);
      if (other.eq(MetaNum.ZERO)) return payload;
    }
    // Without end, a base in (1, e^(1/e)] goes from anywhere up to e to the lower z with z = x^z
    if (x.gt(MetaNum.ONE) && x.lte(1.444667861009766) && payload.gt(MetaNum.ZERO) && payload.lte(Math.E) && other.gt(MetaNum.MAX_SAFE_INTEGER)) {
      for (var endLog = Math.log(x.toNumber()), endLow = 1, endHigh = Math.E, endStep = 0; endStep < 80; endStep++) {
        var endMiddle = (endLow + endHigh) / 2;
        if (Math.log(endMiddle) / endMiddle < endLog) endLow = endMiddle; else endHigh = endMiddle;
      }
      return new MetaNum(endHigh);
    }
    // Bases in (1, e^(1/e)], and just above it, where a height for the payload would be thousands of steps: step directly; fractional step interpolates p^(1-f) * (x^p)^f.
    if (x.gt(MetaNum.ONE) && (x.lte(1.444667861009766) || x.lt(1.5) && payload.neq(MetaNum.ONE) && other.lte(MetaNum.MAX_SAFE_INTEGER)) && payload.gt(MetaNum.ZERO) && !payload.isInfinite() &&
        (other.sign === 1 || other.sign === 2) && (payload.neq(MetaNum.ONE) || other.gt(MetaNum.MAX_SAFE_INTEGER))) {
      var base = x.toNumber(), left = other.floor(), part = other.gt(MetaNum.MAX_SAFE_INTEGER) ? 0 : other.sub(left).toNumber();
      var top = part > 0 ? payload.pow(1 - part).mul(x.pow(payload).pow(part)) : payload;
      var plain = top.toNumber(), steps = left.toNumber();
      // at e^(1/e) itself a value takes thousands of steps to pass e, or to settle
      for (var done = 0; done < steps && done < 1e7 && plain < 1e300; done++) {
        var next = Math.pow(base, plain);
        if (next === plain) return new MetaNum(plain);
        if (next === Infinity) break;                  // past the double range: go on below
        plain = next;
      }
      if (done > 0) top = new MetaNum(plain);
      if (done === steps || done === 1e7) return top;
      left = left.sub(done);
      while (left.gt(MetaNum.ZERO) && top.lt(MetaNum.E_MAX_SAFE_INTEGER)) {
        top = x.pow(top);
        left = left.sub(MetaNum.ONE);
      }
      return left.eq(MetaNum.ZERO) ? top : MetaNum.TEN.tetr(top.slog(10).add(left));
    }
    if (payload.neq(MetaNum.ONE)) other = other.add(payload.slog(x));
    // Below height 0 the rule goes on as x^^h = log_x(x^^(h+1)): h + 1 down to -1, then its logarithm down to -2.
    if (x.gt(MetaNum.ONE) && other.lt(MetaNum.ZERO) && other.gt(-2)) {
      var above = other.add(MetaNum.ONE);
      return other.gt(-1) ? above : above.add(MetaNum.ONE).logBase(x);
    }
    if (other.isNaN()) return MetaNum.NaN.clone();
    if (other.sign === -1 || other.sign === -2) {
      if (other.eq(-1)) return MetaNum.ZERO.clone();
      return MetaNum.NaN.clone();
    }
    if (other.eq(MetaNum.NEGATIVE_INFINITY)) return MetaNum.ZERO.clone();
    if (other.eq(MetaNum.ZERO)) return MetaNum.ONE.clone();
    if (other.eq(MetaNum.ONE)) return x.clone();
    if (other.eq(2)) return x.pow(x);
    if (x.eq(MetaNum.ZERO)) {
      if (other.eq(MetaNum.ZERO)) return MetaNum.NaN.clone();
      if (other.mod(2).eq(MetaNum.ZERO)) return MetaNum.ONE.clone();
      return MetaNum.ZERO.clone();
    }
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (x.eq(2)) {
      if (other.eq(3)) return new MetaNum(16);
      if (other.eq(4)) return new MetaNum(65536);
    }
    if (x.isInfinite() || other.isInfinite()) return x.max(other);
    var m = x.max(other);
    if (m.gt(hyperLevel(3, MAX_SAFE_INTEGER))) return m;
    if (m.gt(MetaNum.TETRATED_MAX_SAFE_INTEGER) || other.gt(MetaNum.MAX_SAFE_INTEGER)) {
      var j = x.slog(10).add(other);
      j.array[0][2] = (j.array[0][2] || 0) + 1;
      j.normalize();
      return j;
    }
    var y = other.toNumber();
    var f = Math.floor(y);
    var r = x.pow(y - f);
    // A base just above e^(1/e) needs hundreds of levels to leave the doubles; the
    // loop below stops at 100 and took that for a tower that had settled.
    if (x.sign > 0 && isSimple(x) && isSimple(r) && f > 90) {
      var xv = magnitudeOf(x), rv = magnitudeOf(r);
      for (var pre = 0; pre < 1e7 && f > 0; pre++) { // (e^(1/e) + 2e-13 takes 6.7 million)
        var rn = Math.pow(xv, rv);
        if (rn === rv) return new MetaNum(rv);
        if (!(rn < 1e10)) break;
        rv = rn;
        f--;
      }
      r = new MetaNum(rv);
    }
    for (var i = 0; f !== 0 && r.lt(MetaNum.E_MAX_SAFE_INTEGER) && i < 100; i++) {
      if (f > 0) {
        r = x.pow(r);
        f--;
      }
    }
    if (i === 100) f = 0;
    r.array[0][1] = (r.array[0][1] + f) || f;
    r.normalize();
    return r;
  };
  Q.tetrate = Q.tetr = function (x, y, payload) {
    return new MetaNum(x).tetr(y, payload);
  };

  P.iteratedexp = function (other, payload) {
    return this.tetr(other, payload);
  };
  Q.iteratedexp = function (x, y, payload) {
    return new MetaNum(x).iteratedexp(y, payload);
  };

  // x.iteratedlog(times): `times` logs base 10. x.iteratedlog(base, times): logs base
  // `base`, the order break_eternity and OmegaNum use (and linear_sroot below).
  P.iteratedlog = function (other, times) {
    var x = this.clone();
    var base = MetaNum.TEN;
    if (times !== undefined) {
      base = new MetaNum(other);
      other = times;
    }
    other = new MetaNum(other);
    if (x.isNaN() || base.isNaN()) return MetaNum.NaN.clone();
    if (other.sign === -1 || other.sign === -2) return base.tetr(other.neg(), x); // fewer than no logs: powers
    if (other.eq(MetaNum.ZERO)) return x.clone();
    if (x.isNaN() || other.isNaN() || base.isNaN()) return MetaNum.NaN.clone();
    var ten = base.eq(MetaNum.TEN);
    // Signs matter here: a value below 1 stores its reciprocal, so 0.5 read r0 = 2
    // (iteratedlog(0.5, 1) was +0.301), and a count of 0.5 ran as 2.
    if (ten && (x.sign === 1 || x.sign === 2) && isSimple(x) &&
        other.sign === 1 && isSimple(other) && Number.isInteger(other.array[0][0]) && other.array[0][0] <= 4) {
      var iv = magnitudeOf(x);
      var ic = other.array[0][0];
      var r = iv;
      for (var i = 0; i < ic; i++) r = Math.log10(r);
      return new MetaNum(r);
    }
    // Any other value or count: whole logs one at a time, then the fractional rest by
    // the height rule base^^(slog(x) - rest). This used to return x unchanged, so
    // MetaNum("1e50").iteratedlog(1) was 1e50, not 50.
    var whole = other.floor();
    var rest = other.sub(whole);
    if (whole.gt(100) && x.sign === 1 && base.sign === 1 && base.lt(new MetaNum([[10, 2]]))) {
      // Too many to unwind singly. While at least 4 E's remain, a log to any base
      // below 10^10^10 only removes one: log_b(10^10^y) = 10^(10^y - log10(log10 b)),
      // which is 10^10^y itself at that size.
      if (x.layer === 0 && x.array.length === 1 && x.array[0].length === 2) {
        var drop = Math.min(whole.toNumber(), x.array[0][1] - 4);
        if (drop > 0) {
          x.array[0][1] -= drop;
          whole = whole.sub(drop);
        }
      } else if (!isNumeric(x)) {
        return MetaNum.TEN.tetr(x.slog().sub(other)); // 10^^2^53 and above
      }
    }
    // What is left ends quickly: above base e^(1/e) the logs run below 0 and stop at
    // NaN, below it they settle on the base's upper fixed point. The cap is for bases
    // next to e^(1/e), where the steps shrink very slowly.
    var count = Math.min(whole.toNumber(), 100000);
    for (var k = 0; k < count && !x.isNaN(); k++) {
      var next = ten ? x.log10() : x.logBase(base);
      if (next.eq(x)) break;
      x = next;
    }
    if (rest.gt(MetaNum.ZERO) && !x.isNaN()) {
      // 0 <= x < 1 is slog x - 1 in every base; below 0, one step further down.
      var height = (x.sign === -1 || x.sign === -2 ? base.pow(x).sub(2)
        : x.lt(MetaNum.ONE) ? x.sub(MetaNum.ONE) : x.slog(base)).sub(rest);
      // base^^h for h in [-2, 0) is one or two logs of a height tetr() defines.
      var up = height.gte(MetaNum.ZERO) ? 0 : height.gte(-1) ? 1 : height.gte(-2) ? 2 : NaN;
      if (up !== up) return MetaNum.NaN.clone();
      x = base.tetr(height.add(up));
      for (; up > 0; up--) x = x.logBase(base);
    }
    return x;
  };
  Q.iteratedlog = function (x, y, z) {
    return z === undefined ? new MetaNum(x).iteratedlog(y) : new MetaNum(x).iteratedlog(y, z);
  };

  P.layeradd = function (other, base) {
    if (base == null) base = 10;
    if (other == null) other = MetaNum.ONE.clone();
    var x = this.clone();
    other = new MetaNum(other);
    base = new MetaNum(base);
    if (x.isNaN() || other.isNaN() || base.isNaN()) return MetaNum.NaN.clone();
    if (other.eq(MetaNum.ZERO)) return x.clone();
    if (other.sign === -1 || other.sign === -2) return x.iteratedlog(base, other.neg());
    return base.tetr(x.slog(base).add(other));
  };
  Q.layeradd = function (x, y, base) {
    return new MetaNum(x).layeradd(y, base);
  };

  P.layeradd10 = function (other) {
    return this.layeradd(other, 10);
  };
  Q.layeradd10 = function (x, y) {
    return new MetaNum(x).layeradd10(y);
  };

  P.ssqrt = P.ssrt = function () {
    if (this.sign === -1 || this.sign === -2) return MetaNum.NaN.clone();
    if (this.isNaN()) return MetaNum.NaN.clone();
    if (this.eq(MetaNum.ZERO)) return MetaNum.ZERO.clone();
    if (this.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (isSimple(this)) {
      var v = magnitudeOf(this);
      // t^t is never below e^(-1/e) = 0.6922; from there to 1 the answer is the t >= 1/e
      if (v < 0.6922006275553463) return MetaNum.NaN.clone();
      try {
        var w = f_lambertw(Math.log(v));
        if (Number.isFinite(w)) return new MetaNum(Math.exp(w));
      } catch (e) {}
    }
    var ln = this.ln();
    var w = ln.lambertw();
    return w.exp();
  };
  Q.ssqrt = Q.ssrt = function (x) {
    return new MetaNum(x).ssqrt();
  };

  P.linear_sroot = function (other) {
    var x = this.clone();
    other = new MetaNum(other);
    if (x.isNaN() || other.isNaN()) return MetaNum.NaN.clone();
    if (x.sign === -1 || x.sign === -2 || other.sign === -1 || other.sign === -2) return MetaNum.NaN.clone();
    var degreeNum = other.toNumber();
    if (degreeNum === 1) return x.clone();
    if (x.eq(MetaNum.POSITIVE_INFINITY)) return MetaNum.POSITIVE_INFINITY.clone();
    if (!x.isFinite()) return MetaNum.NaN.clone();
    if (degreeNum > 0 && degreeNum < 1) return x.root(degreeNum);
    if (degreeNum <= 0) return MetaNum.NaN.clone();
    if (other.gt(MetaNum.MAX_SAFE_INTEGER)) {
      var xNum = x.toNumber();
      if (xNum < Math.E && xNum > 1 / Math.E) return x.pow(x.rec());
      if (x.gt(MetaNum.TETRATED_MAX_SAFE_INTEGER)) return MetaNum.tetr(10, x.slog(10).sub(other));
      return MetaNum.NaN.clone();
    }
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (x.lt(MetaNum.ZERO)) return MetaNum.NaN.clone();
    if (x.gt(MetaNum.ONE)) {
      var solved = MetaNum.hyper_root(x, other, 2);
      if (!solved.isNaN() && solved.isFinite()) return solved;
      // Find upper bound
      var upperBound;
      if (degreeNum <= 1) {
        upperBound = x.root(degreeNum);
      } else if (x.gte(MetaNum.tetr(10, other))) {
        upperBound = x.iteratedlog(10, Math.floor(degreeNum) - 1);
      } else {
        upperBound = new MetaNum(10);
      }
      var lower = MetaNum.ZERO.clone();
      var layer = upperBound.array[0][2] || 0;
      var upper = upperBound.iteratedlog(10, layer);
      var guess = upper.div(2);
      for (var iter = 0; iter < 200; iter++) {
        var testVal = MetaNum.iteratedexp(10, layer, guess).tetr(other);
        if (testVal.gt(x)) {
          upper = guess;
        } else {
          lower = guess;
        }
        var newguess = lower.add(upper).div(2);
        if (newguess.eq(guess)) break;
        guess = newguess;
      }
      return MetaNum.iteratedexp(10, layer, guess);
    }
    return x;
  };
  Q.linear_sroot = function (x, y) {
    return new MetaNum(x).linear_sroot(y);
  };

  P.slog = function (base) {
    if (base === undefined) base = 10;
    var x = this.clone();
    base = new MetaNum(base);
    if (x.isNaN() || base.isNaN()) return MetaNum.NaN.clone();
    if (x.sign === -1 || x.sign === -2 || base.sign === -1 || base.sign === -2) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ZERO.clone();
    if (x.eq(base)) return MetaNum.ONE.clone();
    // Below 1: slog(x) = slog(base^x) - 1, and for a base above 1, base^x lies in
    // (1, base], where slog is log_base, so slog(x) = x - 1. Recursing on x itself
    // never terminated (stack overflow for every x in (0, 1), any base).
    if (x.lt(MetaNum.ONE)) return base.gt(MetaNum.ONE) ? x.sub(MetaNum.ONE) : MetaNum.NaN.clone();
    // Powers of a base up to e^(1/e) stop at its fixed point, so no height reaches x from there on (10.slog(1.4) was 103.4)
    // Just above it a tower takes thousands of levels to get through, and the loop below stops at 100.
    if (base.gt(MetaNum.ONE) && (base.lte(1.444667861009766) || base.lt(1.5) && isSimple(x))) {
      // the fixed point is the z in (1, e] with ln(z) / z = ln(base), which rises up to e. (Going up to it takes forever at e^(1/e).)
      var lnBase = Math.log(base.toNumber()), limit = base.gt(1.444667861009766) ? Infinity : 1, above = Math.E;
      for (var go = 0; go < 60 && limit < Infinity; go++) {
        var middle = (limit + above) / 2;
        if (Math.log(middle) / middle < lnBase) limit = middle; else above = middle;
      }
      if (x.gte(limit)) return MetaNum.NaN.clone();
      var down = x.toNumber();
      for (var logs = 0; down > 1; logs++) {
        var lower = Math.log(down) / lnBase;
        if (!(lower < down) || logs > 1e7) return MetaNum.NaN.clone(); // as good as at the fixed point
        down = lower;
      }
      return new MetaNum(logs + down - 1);
    }
    var m = x.max(base);
    if (m.gt(hyperLevel(3, MAX_SAFE_INTEGER))) {
      if (x.gt(base)) return x.clone();
      return MetaNum.ZERO.clone();
    }
    if (m.gt(MetaNum.TETRATED_MAX_SAFE_INTEGER)) {
      if (x.gt(base)) {
        x.array[0][2]--;
        x.normalize();
        return x.sub(x.array[0][1] || 0);
      }
      return MetaNum.ZERO.clone();
    }

    if (isSimple(x) && isSimple(base) && base.array[0][0] > 1) {
      var v = x.array[0][0];
      var b = base.array[0][0];
      if (v <= Math.pow(b, b)) {
        if (v <= 1) return MetaNum.ZERO.clone();
        var sl = 0;
        // Continue while v > 1: each iteration takes log_b(v) and counts one
        // tower level. The old guard `Math.pow(b,b) >= v` was always true,
        // driving v to ≤ 0 and returning negative heights (issue #37).
        while (v > 1 && sl < 10) {
          v = Math.log(v) / Math.log(b);
          sl++;
        }
        if (sl > 0) {
          var result = sl + v - 1;
          // Defensive fallback: if the closed form produced a non-finite or
          // negative height, defer to the principal-branch solver.
          if (!Number.isFinite(result) || result < 0) {
            return MetaNum.hyper_log(x, base, 2);
          }
          return new MetaNum(result);
        }
      }
    }
    var r = 0;
    var t = (x.array[0][1] || 0) - (base.array[0][1] || 0);
    if (t > 3) {
      var l = t - 3;
      r += l;
      x.array[0][1] = x.array[0][1] - l;
    }
    for (var i = 0; i < 100; i++) {
      if (x.lt(0)) {
        x = MetaNum.pow(base, x);
        r--;
      } else if (x.lte(1)) {
        return new MetaNum(r + x.toNumber() - 1);
      } else {
        // just above e^(1/e) the rest can take thousands of levels: the steps in doubles above
        if (base.lt(1.5) && base.gt(MetaNum.ONE) && isSimple(x)) return x.slog(base).add(r);
        r++;
        x = x.logBase(base);
      }
    }
    if (x.gt(10)) return new MetaNum(r);
    return new MetaNum(r + x.array[0][0] - 1);
  };
  Q.slog = function (x, base) {
    return new MetaNum(x).slog(base);
  };

  P.pentate = P.pent = function (other) {
    return this.arrow(3)(other);
  };
  Q.pentate = Q.pent = function (x, y) {
    return MetaNum.arrow(x, 3, y);
  };

  P.pentate_log = P.pent_log = function (base) {
    if (base === undefined) base = 10;
    var x = this.clone();
    base = new MetaNum(base);
    if (x.isNaN() || base.isNaN()) return MetaNum.NaN.clone();
    if (x.sign === -1 || x.sign === -2 || base.sign === -1 || base.sign === -2) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ZERO.clone();
    if (x.eq(base)) return MetaNum.ONE.clone();
    if (x.lt(base)) {
      if (x.gt(MetaNum.ONE) && base.gt(MetaNum.ONE) && x.isFinite() && base.isFinite()) {
        var unifiedLowPentLog = MetaNum.hyper_log(x, base, 3);
        if (!unifiedLowPentLog.isNaN() && unifiedLowPentLog.isFinite()) return unifiedLowPentLog;
      }
      return MetaNum.ZERO.clone();
    }
    var m = x.max(base);
    if (m.gt(hyperLevel(4, MAX_SAFE_INTEGER))) {
      if (x.gt(base)) return x.clone();
      return MetaNum.ZERO.clone();
    }
    if (x.gt(MetaNum.ONE) && base.gt(MetaNum.ONE) && x.isFinite() && base.isFinite()) {
      var unifiedPentLog = MetaNum.hyper_log(x, base, 3);
      if (!unifiedPentLog.isNaN() && unifiedPentLog.isFinite() && unifiedPentLog.isint()) return unifiedPentLog;
    }
    if (isSimple(x) && isSimple(base) && base.array[0][0] > 1) {
      var v = x.array[0][0];
      var b = base.array[0][0];
      var count = 0;
      while (v > b && count < 100) {
        var slogVal = new MetaNum(v).slog(base);
        if (slogVal.array.length <= 1 && slogVal.array[0].length <= 1) {
          v = slogVal.array[0][0];
          count++;
        } else {
          return new MetaNum(count).add(slogVal);
        }
      }
      if (count > 0) {
        if (v < 1) {
          if (typeof unifiedPentLog !== "undefined" && !unifiedPentLog.isNaN() && unifiedPentLog.isFinite()) return unifiedPentLog;
          return MetaNum.NaN.clone();
        }
        return new MetaNum(count).add(new MetaNum(v).slog(base));
      }
    }
    var r = 0;
    for (var i = 0; i < 100; i++) {
      // A single row names its outermost operations directly, so the loop does
      // not have to peel them one slog() at a time (it stopped at 100 and
      // returned 100 for every height above that, and for 10^^^(10^^10)).
      if (isSimple(base) && x.sign === 1 && x.layer === 0 && x.array.length === 1) {
        var xr = x.array[0];
        // a count at hexation or above: 10{4}h -> 10{4}(h-1), which is x itself
        // at this size
        if (xr.length > 4) return x.clone();
        // x = 10^^^(y) with y past 2^53: the height is y
        if (xr.length === 4) {
          var inner = xr.slice(0);
          inner[3]--;
          return new MetaNum(r).add(MetaNum.fromArray([inner], 1, 0));
        }
        // x = (10^^)^c (y): each slog() removes one 10^^.  All but the last few
        // are taken at once; those few are where the base still matters.
        if (xr.length === 3 && xr[2] > 8) {
          r += xr[2] - 8;
          x = MetaNum.fromArray([[xr[0], xr[1], 8]], 1, 0);
          continue;
        }
      }
      if (x.lte(base)) {
        if (x.lte(1)) return new MetaNum(r);
        // What is left is base^f with f in (0, 1]: pentation below height 1 is
        // base^h, as in pent(), so f = log_base(x).  (x / base is a different
        // curve: pent(10, 3.5).pent_log() came back as 3.316.)
        return new MetaNum(r).add(x.logBase(base));
      } else {
        r++;
        x = x.slog(base);
      }
    }
    if (x.gt(10)) return new MetaNum(r);
    return new MetaNum(r);
  };
  Q.pentate_log = Q.pent_log = function (x, base) {
    return new MetaNum(x).pentate_log(base);
  };

  P.pentate_root = P.pent_root = function (height) {
    var x = this.clone();
    height = new MetaNum(height);
    if (x.isNaN() || height.isNaN()) return MetaNum.NaN.clone();
    if (x.sign === -1 || x.sign === -2 || height.sign === -1 || height.sign === -2) return MetaNum.NaN.clone();
    if (height.eq(MetaNum.ZERO)) {
      if (x.eq(MetaNum.ONE)) return MetaNum.NaN.clone();
      return MetaNum.NaN.clone();
    }
    if (height.eq(MetaNum.ONE)) return x.clone();
    if (x.gt(MetaNum.ONE) && height.gt(MetaNum.ZERO) && x.isFinite() && height.isFinite()) {
      var unifiedPentRoot = MetaNum.hyper_root(x, height, 3);
      if (!unifiedPentRoot.isNaN() && unifiedPentRoot.isFinite()) return unifiedPentRoot;
    }
    if (height.eq(2) && isSimple(x)) {
      var v2 = x.array[0][0];
      if (v2 <= 1) return MetaNum.ONE.clone();
      var lo2 = 1;
      var hi2 = Math.max(2, v2);
      for (var i2 = 0; i2 < 50; i2++) {
        var mid2 = (lo2 + hi2) / 2;
        var val2 = MetaNum.pentate(mid2, 2);
        if (val2.eq(x)) return new MetaNum(mid2);
        if (val2.lt(x)) lo2 = mid2;
        else hi2 = mid2;
      }
      return new MetaNum((lo2 + hi2) / 2);
    }
    if (isSimple(x) && isSimple(height)) {
      var v = x.array[0][0];
      var h = height.array[0][0];
      if (h >= 2 && Number.isInteger(h)) {
        var lo = 1;
        var hi = Math.max(2, v);
        for (var i = 0; i < 50; i++) {
          var mid = (lo + hi) / 2;
          var val = MetaNum.pentate(mid, h);
          if (val.eq(x)) return new MetaNum(mid);
          if (val.lt(x)) lo = mid;
          else hi = mid;
        }
        return new MetaNum((lo + hi) / 2);
      }
    }
    if (isSimple(height) && height.array[0][0] >= 2) {
      var lo2 = new MetaNum(1);
      var hi2 = x.clone();
      for (var i = 0; i < 50; i++) {
        var mid2 = lo2.add(hi2).div(2);
        var val2 = MetaNum.pentate(mid2, height);
        if (val2.eq(x)) return mid2;
        if (val2.lt(x)) lo2 = mid2;
        else hi2 = mid2;
      }
      return lo2.add(hi2).div(2);
    }
    return MetaNum.NaN.clone();
  };
  Q.pentate_root = Q.pent_root = function (x, height) {
    return new MetaNum(x).pentate_root(height);
  };
  
  // Layer swallowing (README representation L17): a layer≥1 value is a
  // 10{ω^ω^…}10 tower and dominates every operation with a layer-0 operand
  // — the result keeps the tower's layer. Returns the dominating MetaNum,
  // or null when both operands carry the same layer>0.
  function layerDominant(a, b) {
    if (a.layer > 0 && b.layer === 0) return a;
    if (b.layer > 0 && a.layer === 0) return b;
    if (a.layer > b.layer) return a;
    if (b.layer > a.layer) return b;
    return null;
  }

  // Fast construction of the diagonal chain D(L) = t{L}t for a plain finite
  // integer base t.  The generic recursion is ~O(n^3) (3{99}3 took ~5.5s);
  // unrolling rule 2 once builds the identical array bottom-up in O(L^2):
  //   D(1) = t{1}t ;  D(n+1) = t{n}^{t-2}(D(n))
  function canFastDiagonal(t) {
    if (t.layer !== 0 || t.array.length !== 1) return false;
    var n = t.toNumber();
    if (!isFinite(n) || n < 1 || Math.floor(n) !== n) return false;
    return (n - 2) <= 1000;
  }
  function diagonalChain(t, L) {
    var repeat = Math.max(Math.floor(t.toNumber()) - 2, 0);
    var r = t.pow(t); // D(1) = t{1}t
    for (var n = 1; n < L; n++) {
      // D(n+1) = t{n}^{repeat}(D(n)) with repeat = t-2.
      // n=1,2 keep pow/tetr (their own structuralization). For n>=3 every
      // step is the engine's structured-value fast path verbatim
      // (0 + D(n), then one count at column n, normalize) — do it directly
      // instead of re-entering arrow() (whose threshold guards cost ~7ms).
      for (var k = 0; k < repeat; k++) {
        if (n >= 3) {
          var j = MetaNum.ZERO.add(r);
          if (j.array.length === 1) {
            while (j.array[0].length <= n) j.array[0].push(0);
            j.array[0][n] = (j.array[0][n] || 0) + 1;
          }
          j.normalize();
          r = j;
        } else {
          r = t.arrow(n)(r);
        }
      }
    }
    return r;
  }

  // Convert a structured raw-application COUNT C at finite level n ({n}^C(10))
  // to the dlsdl Aa-band smooth argument α (v = 10{n+2}(α)), α ∈ [2,10).
  // Polarize C to 10{level}(t) (a scalar C starts at level 1, t=log10(C)); each
  // level promotion is the smooth-log step t → 1+log10(t), and the exact anchor
  // t=10 rewrites to mantissa 2 one level up (10{k}10 = 10{k+1}2).  The final
  // value lands in [1,2); the mantissa is α = 1+t.  Matches dlsdl rule
  // (iii)-(v): {99}^{10{93}10}(10) = 10{101}(2.001607…).
  function countToDiagonalAlpha(C, n, r0OfC, rowsOfC) {
    var t, level;
    if (r0OfC === undefined || r0OfC === null) {
      t = Math.log10(C); level = 1;
    } else {
      // Truncation marker normalization: when rows overflowed the budget the
      // base was reset to [10] and the LOWEST kept finite row got +1 over the
      // uniform per-level fill (xCnt). That +1 marks the dropped cascade —
      // read it as the same count as the next kept row so the count climb
      // matches the untruncated anchor across configs.
      var pr0 = r0OfC.slice();
      var prows = rowsOfC ? rowsOfC.slice() : [];
      if (pr0[0] === 10 && prows.length > 0) {
        var li = 0;
        for (var pi = 1; pi < prows.length; pi++) {
          if (prows[pi][1] < prows[li][1]) li = pi;
        }
        var sortedLv = prows.slice().sort(function (a, b) { return a[1] - b[1]; });
        var c0v = sortedLv[0][0] || 0;
        var c1v = sortedLv.length > 1 ? (sortedLv[1][0] || 0) : 0;
        if (c0v === c1v + 1) {
          prows[li] = [c1v, prows[li][1]];
          pr0[0] = 10000000000;
        }
      }
      var pol = polarizeLike(pr0, prows);
      if (!pol) return null;
      t = Math.log10(pol.bottom) + pol.repeation;
      level = pol.arrows + 1; // C = 10{level}(t)
    }
    while (level < n + 2) {
      t = (t >= 9.999999999) ? 2 : 1 + Math.log10(t);
      level++;
      if (!(t > 0)) return null;
    }
    if (t >= 9.999999999) t = 2;
    return t < 2 ? 1 + t : (t > 10 ? 10 : t);
  }

  // Minimal local structural polarize (faithful port of format-metanum's
  // refPolarize) so the engine need not import the formatter: returns
  // {bottom, repeation, arrows} for an r0 + finite [count,level] rows chain,
  // i.e. the value behaves as 10{arrows+1}(log10(bottom)+repeation).
  function polarizeLike(r0, finiteRows) {
    var array = [r0[0]];
    for (var i = 1; i < r0.length; i++) if ((r0[i] || 0) > 0) array.push([i, r0[i], 1, 1]);
    if (finiteRows) for (i = 0; i < finiteRows.length; i++) {
      var fr0 = finiteRows[i];
      if (fr0 && fr0.length === 2 && (fr0[0] || 0) > 0) array.push([fr0[1], fr0[0], 1, 1]);
    }
    function arraySort() {
      array.sort(function (a, b) {
        if (typeof a == 'number') return
        else if (a[3] > b[3]) return -1
        else if (a[3] < b[3]) return 1
        else if (a[2] == 'x' && b[2] != 'x') return -1
        else if (a[2] != 'x' && b[2] == 'x') return 1
        else if (a[2] == 'x' && b[2] == 'x') return -1
        else if (a[2] > b[2]) return -1
        else if (a[2] < b[2]) return 1
        else if (a[0] == 'x' && b[0] != 'x') return -1
        else if (a[0] != 'x' && b[0] == 'x') return 1
        else if (a[0] == 'x' && b[0] == 'x') return -1
        else if (a[0] > b[0]) return -1
        else if (a[0] < b[0]) return 1
        else if (a[1] > b[1]) return -1
        else if (a[1] < b[1]) return 1
        return -1
      });
    }
    function arrayMerge() {
      var elemOffset = 0;
      for (var mi = 0; mi < array.length - 2; ++mi) {
        if (array[mi][0] == array[mi + 1][0] &&
            array[mi][2] == array[mi + 1][2] && array[mi][3] == array[mi + 1][3]) {
          array[mi][1] += array[mi + 1][1]
          array.splice(mi + 1, 1)
          --mi
          elemOffset++
        }
      }
      return elemOffset
    }
    arraySort(); arrayMerge();
    var ptr = array.length - 2
    var b = function () { return array[array.length - 1] }
    var c = function (x) { array[array.length - 1] = x }
    var repeatResult = 500000
    while (--repeatResult >= 0) {
      if (b() >= 10) {
        var a = Math.log10(b())
        array.push([1, 1, 1, 1]); ptr++; arraySort()
        var offset = arrayMerge(); ptr -= offset; c(a)
      } else {
        if (ptr == 0 && typeof array[ptr + 1] == 'number') break
        if (ptr != 0 && typeof array[ptr + 1] == 'number' && typeof array[ptr][0] == 'number' &&
          array[ptr][1] == 1 &&
          (array[ptr - 1][0] == 'x' || array[ptr - 1][2] > array[ptr][2] || array[ptr - 1][3] > array[ptr][3]) &&
          array[ptr][0] > 2 && (ptr != 0 || array[ptr - 1][0] == 'x')) {
          var arrow_count = array[ptr][0]
          var base = b()
          var Jx = arrow_count == 3 ? base : arrow_count - 1 + Math.log(base / 2) / Math.log(5)
          array[ptr][0] = 'x'
          c(Jx); arraySort(); var off2 = arrayMerge(); ptr -= off2
        }
        if (typeof array[ptr + 1] == 'number' && array[ptr][0] == 'x' && b() < 10 && ptr != 0) {
          var base2 = b()
          var JRepeation = array[ptr][1]
          var Kx = JRepeation + Math.log10(base2)
          array[ptr][1] = 1
          array[ptr][0] = 1
          array[ptr][2]++
          c(Kx); arraySort(); var off3 = arrayMerge(); ptr -= off3
        }
        if (((ptr == 0) || ptr != 0) && array[ptr][0] != 'x' && b() < 10) {
          if (b() == 1 && ptr > 0 && array[ptr - 1][0] > array[ptr][0] && array[ptr][1] == 1) {
            array[ptr][0] = array[ptr - 1][0]
          } else {
            var right = array[ptr][1] + Math.log10(b())
            array[ptr][0]++
            array[ptr][1] = 1
            c(right)
          }
          arraySort(); var off4 = arrayMerge(); ptr -= off4
        }
      }
    }
    if (typeof array[ptr][0] !== 'number' || !isFinite(b())) return null;
    return { bottom: b(), repeation: array[ptr][1], arrows: array[ptr][0] };
  }

  // ── finite levels above maxCols ──────────────────────────────────────
  // Levels >= maxCols have no slot in r0; they are stored as rows
  // [count, level] meaning "apply 10{level} count times", sorted by level.
  // The two helpers below build such values directly from the definition.

  // x{level}z from the definition, for a plain base x > 1 and a plain height:
  //   x{L}h = x^h for 0 <= h <= 1,  x{L}(n+h) = (x{L-1})^n (x^h).
  // Returns a double while the value is a plain number (up to 2^53), a MetaNum above. Applications
  // of x{level-1} left over on a large value are a count at that level, so one pass
  // down the levels is enough. `rows` is how many such counts wait above this
  // call: past the array's capacity only the size order matters, and 10 stands
  // for the rest (addOrdinalRow then folds the lowest rows into the base).
  function plainArrow(t, x, level, z, rows) {
    for (;;) {
      if (level === 1) {
        var power = Math.pow(x, z);
        return power <= MAX_SAFE_INTEGER ? power : t.pow(z);
      }
      if (rows > MetaNum.maxRows && level > MetaNum.maxCols) return MetaNum(10);
      var n = Math.max(Math.ceil(z) - 2, 0), first = z, l = level, value = null, settled = false;
      z -= n;
      // heights in (1, 2]: x{l}(1+f) = x{l-1}(x^f), one step per level
      while (l > 1 && z > 1 && z <= 2 && !settled) {
        var next = Math.pow(x, z - 1);
        if (next === z || next === 1) settled = true;            // the same at every level below
        else l--;
        z = next;
      }
      if (settled || l === 1 || z <= 1) {
        value = Math.pow(x, z);
        if (value > MAX_SAFE_INTEGER) value = t.pow(z);
      } else if (n > 0) value = plainArrow(t, x, l, z, rows + 1);
      else { level = l; continue; }
      if (n === 0) return value;
      // the n applications of x{level-1}; the last one is the next round of the loop
      for (; n > 1 && typeof value === "number"; n--) {
        value = nearWhole(value);
        var up = plainArrow(t, x, level - 1, value, rows + 1);
        if (typeof up === "number" && up <= value) return value;       // settled
        value = up;
      }
      if (typeof value !== "number") {
        if (level - 1 >= MetaNum.maxCols) return addOrdinalRow(value, n, level - 1);
        var r0 = value.array[0];
        while (r0.length < level) r0.push(0);
        r0[level - 1] += n;
        return value.normalize();
      }
      z = nearWhole(value);
      // x{level}2 = x{level-1}x repeats itself until the steps above reach level 1
      level = settled && z === first ? Math.min(level - 1, Math.max(level - l + 2, 1)) : level - 1;
    }
  }
  // A rounding error above a whole height would start a chain of its own.
  function nearWhole(v) {
    var whole = Math.round(v);
    return Math.abs(v - whole) < 1e-14 * whole ? whole : v;
  }

  // 10{L}(X) for L >= maxCols and a finite X beyond MAX_SAFE_INTEGER: one
  // more application of level L on top of X.
  //   X already has a level above L (or an ω-level row, or a layer):
  //       10{L}(X) = X at this precision (the higher level absorbs it);
  //   otherwise: the count at level L goes up by one.
  // Returns null when X is not in a shape this rule covers.
  function applyLevelAboveColsOnce(X, L) {
    if (X.layer > 0) return X.clone();
    var top = 0, i;
    for (i = 1; i < X.array.length; i++) {
      var row = X.array[i];
      if (!row || row.length < 2) return null;
      if (row.length >= 3) return X.clone();
      if (row[0] > 0 && row[1] > top) top = row[1];
    }
    if (top === 0) {
      var r0 = X.array[0];
      for (i = r0.length - 1; i >= 1; i--) { if (r0[i] > 0) { top = i; break; } }
    }
    if (top > L) return X.clone();
    var out = X.clone();
    for (i = 1; i < out.array.length; i++) {
      if (out.array[i].length === 2 && out.array[i][1] === L) {
        out.array[i][0] = Math.min(out.array[i][0] + 1, MAX_SAFE_INTEGER);
        return out.normalize();
      }
    }
    if (out.array.length >= MetaNum.maxRows) dropLowestRowExactly(out);
    out.array.push([1, L]);
    return out.normalize();
  }

  // Make room for one more row by folding the lowest row into the base, the
  // way the arrow builder truncates (base [10], next row +1), instead of
  // letting normalize() drop it. With V0 = (10{m0})^c0 (B) the part being
  // removed and [c1, m0+1] the next row:
  //   B = 10            : V0 = 10{m0+1}(c0+1)
  //   B = 10{m0}10      : V0 = 10{m0+1}(c0+2)   (r0 is the saturated chain)
  // and (10{m0+1})^c1 (10{m0+1}(d)) = (10{m0+1})^(c1+1) (d), so the next
  // row's count goes up by one over the base d. Anything else keeps a lower
  // bound (B >= 10).
  function dropLowestRowExactly(x) {
    var low = x.array[1], next = x.array[2];
    if (!low || !next || low.length !== 2 || next.length !== 2) return;
    var r0 = x.array[0];
    var saturated = r0.length === MetaNum.maxCols && r0[0] === 10000000000 && low[1] === MetaNum.maxCols;
    for (var i = 1; saturated && i < r0.length; i++) if (r0[i] !== 8) saturated = false;
    var d = low[0] + (saturated ? 2 : 1);
    x.array.splice(1, 1);
    if (next[1] === low[1] + 1 && d <= 10) {
      x.array[0] = [d];
      next[0] += 1;
    } else {
      x.array[0] = [10];
    }
  }

  // Canonical compact form of the smooth diagonal 10{L}(α), α numeric in
  // [1,10): r0=[1] plus one finite row [α, L-1].  The fractional row count
  // survives normalization and polarize climbs it back to t=α at level L-1, so
  // the smooth mantissa survives at arbitrary finite levels.
  function compactSmoothValue(L, alpha) {
    var m = new MetaNum({ sign: 1, layer: 0, array: [[1], [alpha, L - 1]] });
    return m.normalize();
  }

  // region >=ω level operations
  P.arrow = function (arrows) {
    var t = this.clone();
    arrows = new MetaNum(arrows);
    if (arrows.sign === -1 || arrows.sign === -2) return function () { return MetaNum.NaN.clone(); };
    if (arrows.isInfinite()) return function (other) {
      other = new MetaNum(other);
      if (t.isNaN() || other.isNaN() || !t.gte(MetaNum.ONE) || other.sign < 0) return MetaNum.NaN.clone();
      if (other.lte(MetaNum.ONE) || t.eq(MetaNum.ONE)) return t.pow(other);
      return t.eq(2) && other.eq(2) ? new MetaNum(4) : MetaNum.POSITIVE_INFINITY.clone();
    };
    if (!arrows.isint()) {
      // Fractional hyperoperation level — geometric interpolation (README
      // rule (i)): level n+f is the (n+1)-level op on the interpolated argument
      // θf = θ0·(y/θ0)^f, where θ0 solves x{n+1}θ0 = x{n}y (via hyper_log) and
      // θ1 = y; the canonical diagonal 10{n+f}10 = 10{n+1}(2·5^f).
      if (arrows.gte(MetaNum.ONE)) {
        var nLev = arrows.floor();
        var frac = arrows.sub(nLev);
        var self = t;
        return function (other) {
          other = new MetaNum(other);
          if (other.eq(MetaNum.ZERO)) return MetaNum.ONE.clone();
          if (other.eq(MetaNum.ONE)) return self.clone();
          if (frac.eq(MetaNum.ZERO)) return self.arrow(nLev)(other);
          var target = self.arrow(nLev)(other);
          var lev1 = nLev.add(MetaNum.ONE);
          // #40: 当 target 被表示级吸收为 self 时（tetr(x,2.5) ≈ x），
          // hyperAnchorReal 的二分模型失效（pentate(x,mid) 对所有 mid>0 都
          // 大于 target），会错误收敛到 0 附近。此时锚点应为 1（self{lev1}1
          // = self），直接返回 1 而非进入二分。
          var theta0;
          if (nLev.gte(MetaNum.ONE) && isNumeric(self) && isNumeric(other) && self.gt(MetaNum.ONE) && other.gt(MetaNum.ONE) && other.lte(self)) {
            // x{n+1}(1+h) = x{n}(x^h), so x{n+1}θ0 = x{n}y at θ0 = 1 + log_x(y)
            theta0 = MetaNum.ONE.add(Math.log(other.toNumber()) / Math.log(self.toNumber()));
          } else if (target.eq(self)) {
            theta0 = MetaNum.ONE.clone();
          } else {
            theta0 = hyperAnchorReal(self, lev1, target);
            if (theta0 === null || (theta0.lt(1e-6) && target.gt(self))) {
              theta0 = target.hyper_log(self)(lev1);
            }
          }
          if (theta0.isNaN() || !(theta0.gt(MetaNum.ZERO))) theta0 = MetaNum.ONE.clone();
          var theta = theta0.mul(other.div(theta0).pow(frac));
          var res = self.arrow(lev1)(theta);
          if (hasFractionOutsideR00(res)) {
            // levels that diagonalize into ordinal rows would keep the
            // interpolated argument as a fractional row count — fall back to the
            // integer argument so the "only array[0][0] is fractional" contract
            // holds (floor is exact again at f = 1, where θ = y)
            var ti = Math.max(1, Math.floor(theta.toNumber()));
            // x{n+f}y is at least x{n}y; the floor above can fall below it (50.1{50.1}50.1 was 50.1)
            if (isFinite(ti)) res = self.arrow(lev1)(new MetaNum(ti)).max(target);
          }
          return res;
        };
      }
      return function () { return MetaNum.NaN.clone(); };
    }
    if (arrows.eq(MetaNum.ZERO)) return function (other) { return t.mul(other); };
    if (arrows.eq(MetaNum.ONE)) return function (other) { return t.pow(other); };
    if (arrows.eq(2)) return function (other) { return t.tetr(other); };
    return function (other) {
      other = new MetaNum(other);
      if (other.sign === -1 || other.sign === -2) return MetaNum.NaN.clone();
      if (other.eq(MetaNum.ZERO)) return MetaNum.ONE.clone();
      if (other.eq(MetaNum.ONE)) return t.clone();
      if (t.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
      if (other.eq(2)) {
        // 2{k}2 = 4 at every level. Without this the diagonal rule below
        // (t{k}2 = t{k-1}t) calls itself with other = t = 2 again, k deep,
        // and overflows the stack from about k = 5000.
        if (t.eq(2)) return MetaNum(4);
        var diagArrowsNum = arrows.toNumber();
        // Only build directly when the whole diagonal fits r0; at/above
        // maxCols the value must go through the truncating branch below
        // (base [10] + first-kept row count +1), reached via the ordinary
        // t{L-1}t call which itself reuses the fast diagonal for its tail.
        if (isFinite(diagArrowsNum) && diagArrowsNum >= 2 &&
            diagArrowsNum <= MetaNum.maxCols && canFastDiagonal(t)) {
          return diagonalChain(t, diagArrowsNum - 1);
        }
        return t.arrow(arrows.sub(MetaNum.ONE))(t);
      }
      // Layer swallowing: any ω-tower operand (layer≥1) dominates a layer-0
      // operand under every (finite or ordinal) hyperoperation; equal layers
      // take the supremum (higher ordinal rows win). The layer itself is the
      // ω^-tower height and must survive unchanged.
      var dom = layerDominant(t, other);
      if (dom !== null) return dom.clone().normalize();
      if (t.layer > 0) return t.max(other).normalize();
      var arrowsNum = arrows.toNumber();
      if (!isFinite(arrowsNum)) {
        // arrows is a huge MetaNum (ω-level): result inherits the largest structure
        var j = t.max(other).max(arrows).clone();
        j.array.push([1, 0, 1]);
        j.normalize();
        return j;
      }
      if (arrows.gte(Number.MAX_SAFE_INTEGER)) {
        // arrows is very large but still a JS number; use approximate overflow
        var j = t.max(other).max(arrows).clone();
        j.array.push([1, 0, 1]);
        j.normalize();
        return j;
      }
      // Fractional argument exactly at the boundary level (L == maxCols):
      // 10{L}(n+f) must follow the library's own fractional-height convention
      // 10↑ᵏ(n+f) = (10↑ᵏ⁻¹)ⁿ(10^f), built by the generic successor loop
      // below. compactSmoothValue writes the height as a diagonal parameter
      // ([[1],[h,L-1]]), a units mismatch that broke monotonicity (#38).
      var yNumPre = other.toNumber();
      var boundaryFractional = isFinite(yNumPre) && yNumPre !== Math.floor(yNumPre);
      // NOTE: the former compactSmoothValue(arrowsNum, yNumPre) branch here
      // was removed — it stored the raw height as a fractional row count.
      // Structured finite argument at/below the boundary level
      // (e.g. 10{L}(10{k}10)): convert the raw application count to the
      // dlsdl smooth diagonal argument α and return 10{L+1}(α).
      // Levels above maxCols with a plain base. Two cases are built straight
      // from the definition instead of going through the diagonal/truncating
      // branches below, which treated them as small whole heights:
      //   - a huge operand (10{L}(10{L+1}h), 10{L}(1e100), ...): those
      //     branches returned the compact [[1],[α,L]] spelling, which cmp
      //     ranks differently from the expanded one (so
      //     10{20}(10{21}3) != 10{21}4 and 10{22}(10{25}3) < 10{25}3), or
      //     clamped the count to MAX_SAFE_INTEGER;
      //   - a height or base that is not whole: lost above maxCols + 10,
      //     or written as a fractional row count.
      if (arrowsNum >= MetaNum.maxCols && isSimple(t) && !isSmall(t) &&
          t.toNumber() >= 2 && (other.sign === 1 || other.sign === 2)) {
        if (!isFinite(yNumPre) || yNumPre > MAX_SAFE_INTEGER) {
          var onceMore = applyLevelAboveColsOnce(other, arrowsNum);
          if (onceMore !== null) return onceMore;
        } else if (yNumPre >= 1 && (boundaryFractional || !t.isint())) {
          return new MetaNum(plainArrow(t, t.toNumber(), arrowsNum, yNumPre, 0)).normalize();
        }
      }
      if (arrowsNum >= MetaNum.maxCols && isNumeric(t) && t.sign === 1) {
        if (other.sign === 2 || yNumPre > 0 && yNumPre < 1) return t.pow(other);
        if (t.toNumber() < 2) return new MetaNum(plainArrow(t, t.toNumber(), arrowsNum, Math.min(yNumPre, MAX_SAFE_INTEGER), 0)).normalize();
      }
      var otherFiniteChain = other.layer === 0 &&
        other.array.slice(1).every(function (rr) { return rr.length === 2; });
      var otherHasChain = other.array[0].length >= 2 || other.array.length >= 2;
      if (arrowsNum >= MetaNum.maxCols &&
          otherFiniteChain && otherHasChain && !isFinite(yNumPre) &&
          t.layer === 0 && t.array.length === 1) {
        var alphaC = countToDiagonalAlpha(null, arrowsNum - 1,
                                          other.array[0], other.array.slice(1));
        if (alphaC !== null && alphaC >= 2) return compactSmoothValue(arrowsNum + 1, alphaC);
      }
      if (arrowsNum >= MetaNum.maxCols &&
          (!boundaryFractional || yNumPre > 100 ||
           arrowsNum - MetaNum.maxCols > 10)) {
        // Finite arrow level beyond r0 capacity: expand exactly as far as the
        // budget allows (r0 to maxCols + [count, level] rows for the rest; the
        // top level L is the 10{L}2 = 10{L-1}10 anchor and takes no row), then
        // approximate — keep the LARGEST maxRows-1 rows, bump the first kept
        // row's count by 1 (truncation marker), base [10].  A finite level sits
        // below any existing ω-level row (swallowing).
        var j = t.max(other).clone();
        if (j.layer > 0) return j; // ω^ω-tower swallows any finite level
        var idx = -1;
        for (var i = j.array.length - 1; i >= 1; i--) {
          var row = j.array[i];
          if (row && row.length >= 2 && (row[0] || 0) > 0) { idx = i; break; }
        }
        // value below already carries an ordinal row: merge or swallow
        if (idx >= 0) {
          var belowRow = j.array[idx];
          var belowIsTower = belowRow.length >= 3;
          var belowLevel = belowIsTower ? Infinity : belowRow[1];
          if (belowIsTower || belowLevel > arrowsNum) { j.normalize(); return j; }
          if (belowLevel === arrowsNum) {
            belowRow[0] = Math.min((belowRow[0] || 0) + 1, MAX_SAFE_INTEGER);
            j.normalize();
            return j;
          }
          // belowLevel < arrowsNum: stack rows on top of the existing chain
          var rowBudgetA = MetaNum.maxRows - 1;
          var startA = Math.max(MetaNum.maxCols, belowLevel + 1);
          var endA = arrowsNum - 1;
          if (endA - startA + 1 <= rowBudgetA) {
            for (var la = startA; la <= endA; la++) j.array.push([1, la]);
          } else {
            var keptFromA = endA - rowBudgetA + 1;
            for (var lb = keptFromA; lb <= endA; lb++) {
              var cntA = (lb === endA) ? yCnt : xCnt;
              if (lb === keptFromA) cntA += 1;
              j.array.push([cntA, lb]);
            }
            j.array[0] = [10];
          }
          j.normalize();
          return j;
        }
        // Plain finite base: expand the diagonal chain bottom-up —
        // x{L}y = x{L-1}^{y-2}(x{L-1}x), so the top level L-1 carries (y-2) ops
        // and every level below (the x{L-1}x tail) carries (x-2): 3{9}3 → 1
        // op/level, 10{25}10 → 8 (the canonical all-8s form).  The top level L
        // is the 10{L}2 = 10{L-1}10 anchor and takes no row.
        var subDepth = MetaNum.maxCols - 1;
        var xBase = t.toNumber();
        var yBase = other.toNumber();
        // x beyond MSI: the per-level counts (x-2) would exceed MAX_SAFE_INTEGER
        // and must not be clamped into fake MSI rows.  The cascade is therefore
        // NOT expanded row-by-row — the base stays in r0 (its own E-tower form)
        // and the top composition (x{L-1})^(y-1)(x) is recorded as one row:
        // aperiote(1.5e16,1187) = (1.5e16{1186})^1186 (10^16.176…)
        //   → [[16.176…,1],[1186,1186]].
        if (xBase > MAX_SAFE_INTEGER && !t.isInfinite()) {
          var bigRes = new MetaNum(0);
          bigRes.sign = 1;
          bigRes.layer = 0;
          if (t.array[0].length === 1) {
            // plain huge base: keep it in the E-tower form 10^log10(x)
            var logxB = Math.log10(xBase);
            bigRes.array = [[isFinite(logxB) ? logxB : xBase, 1]];
          } else {
            bigRes.array = [t.array[0].slice()];
          }
          var bigY = isFinite(yBase) ? yBase : MAX_SAFE_INTEGER;
          var bigTop = Math.max(bigY - 1, 1);
          if (bigTop > MAX_SAFE_INTEGER) bigTop = MAX_SAFE_INTEGER;
          if (arrowsNum - 1 >= MetaNum.maxCols) bigRes.array.push([bigTop, arrowsNum - 1]);
          else {
            while (bigRes.array[0].length < arrowsNum) bigRes.array[0].push(0);
            bigRes.array[0][arrowsNum - 1] += bigTop;
          }
          bigRes.normalize();
          return bigRes;
        }
        var xCnt = isFinite(xBase) ? Math.min(Math.max(xBase - 2, 0), MAX_SAFE_INTEGER) : MAX_SAFE_INTEGER;
        // Top-of-chain count: x{L}y = x{L-1}^{y-1}(x), so every level below the
        // top carries (x-2) ops while level L-1 carries (y-2) ops for y>=3
        // (the y=2 anchor x{L}2=x{L-1}x carries x-2 there). This makes
        // 10{100}11 = 10{99}(10{100}10) exact (col 99 = 9, not 8).
        var topCnt;
        if (!isFinite(yBase)) topCnt = MAX_SAFE_INTEGER;
        else if (yBase <= 2) topCnt = xCnt;
        else topCnt = Math.min(Math.max(yBase - 2, 1), MAX_SAFE_INTEGER);
        // Base 2 with y≥3: 2{L}y = (2{L-1})^(y-3)(2{L-1}4), and
        // 2{k}4 = 2{k-1}(2{k-1}4), so level L-1 has y-3 ops and every level
        // below has one, on top of 2{maxCols-1}4.
        var base2mode = (xCnt === 0 && isFinite(yBase) && yBase >= 3);
        var fillCnt = base2mode ? 1 : xCnt;
        function countAt(lv) {
          if (base2mode && lv === arrowsNum - 1) return yBase - 3;
          return (lv === arrowsNum - 1) ? topCnt : fillCnt;
        }
        // base sub-chain: the tail's bottom x{subDepth}x
        var sub;
        if (subDepth >= 2 && subDepth < arrowsNum) {
          if (base2mode) sub = t.arrow(subDepth)(4);
          else sub = canFastDiagonal(t) ? diagonalChain(t, subDepth) : t.arrow(subDepth)(t);
        } else {
          sub = t.max(other).clone();
        }
        if (sub.layer > 0) { sub.normalize(); return sub; }
        // top count at the anchor column (subDepth = L-1 when L == maxCols)
        if (sub.array.length === 1) {
          var wantLen = subDepth + 1;
          while (sub.array[0].length < wantLen) sub.array[0].push(0);
          if (arrowsNum === MetaNum.maxCols) {
            // no rows above: write the exact per-level counts into r0
            if (base2mode) {
              sub.array[0][subDepth] = yBase - 3;
            } else if (topCnt > 0) {
              sub.array[0][subDepth] = topCnt;
            }
          } else if (fillCnt > 0) {
            sub.array[0][subDepth] = (sub.array[0][subDepth] || 0) + fillCnt;
          }
        }
        // rows for levels maxCols..arrowsNum-1 within the budget
        var rowBudget = MetaNum.maxRows - 1;
        var startLv = subDepth + 1;
        var endLv = arrowsNum - 1; // top level L is the anchor, no row
        if (countAt(endLv) === 0) endLv--; // 2{L}3 = 2{L-1}4 has none at L-1 either
        var nRows = endLv - startLv + 1;
        if (nRows > rowBudget) {
          // beyond budget: keep the largest rowBudget rows; the array's
          // SECOND row (= the first-kept ordinal row) gets its first column
          // +1 (the dropped lower chain collapses into one extra op there);
          // first row [10] (issues.md v2.1)
          var keptFrom = endLv - rowBudget + 1;
          for (var lv = keptFrom; lv <= endLv; lv++) {
            var cnt = countAt(lv);
            if (lv === keptFrom) cnt += 1;
            if (cnt > 0) sub.array.push([cnt, lv]);
          }
          // (base 2 has one op per level, not eight: the base is what
          // dropLowestRowExactly leaves after one row, or after more)
          sub.array[0] = [!base2mode ? 10 : nRows === rowBudget + 1 ? 2 : 3];
        } else {
          for (var lv2 = startLv; lv2 <= endLv; lv2++) {
            var cnt2 = countAt(lv2);
            if (cnt2 > 0) sub.array.push([cnt2, lv2]);
          }
        }
        sub.normalize();
        return sub;
      }
      if (t.max(other).gt(hyperLevelSafe(arrowsNum + 1, MAX_SAFE_INTEGER))) {
        return t.max(other);
      }
      if (t.gt(hyperLevelSafe(arrowsNum, MAX_SAFE_INTEGER)) || other.gt(MetaNum.MAX_SAFE_INTEGER)) {
        var r;
        if (t.gt(hyperLevelSafe(arrowsNum, MAX_SAFE_INTEGER))) {
          r = t.clone();
          if (arrowsNum < MetaNum.maxCols) {
            r.array[0][arrowsNum]--;
          } else {
            var lastRow = r.array[r.array.length - 1];
            if (lastRow && lastRow.length >= 2 && typeof lastRow[lastRow.length - 1] === 'number') {
              lastRow[0] = (lastRow[0] || 0) - 1;
              if (lastRow[0] <= 0) r.array.pop();
            }
          }
          r.normalize();
        } else if (t.gt(hyperLevelSafe(arrowsNum - 1, MAX_SAFE_INTEGER))) {
          if (arrowsNum - 1 < MetaNum.maxCols) {
            r = new MetaNum(t.array[0][arrowsNum - 1]);
          } else {
            r = MetaNum.ZERO.clone();
          }
        } else {
          r = MetaNum.ZERO.clone();
        }
        var j = r.add(other);
        if (arrowsNum < MetaNum.maxCols) {
          j.array[0][arrowsNum] = (j.array[0][arrowsNum] || 0) + 1;
        } else {
          j = addOrdinalRow(j, 1, arrowsNum);
        }
        j.normalize();
        return j;
      }
      var y = other.toNumber();
      // k > maxCols 的分数高度：直接构造规范形态 [arrow(k-1)(seed), [n-1, k-1]]，
      // 避免通用 successor 循环的迭代在 k-1 ≥ maxCols 时触发 otherFiniteChain
      // 分支（compactSmoothValue），把高度误写为分数 count 行（#38）。
      // 语义：10{k}(n+f) = (10{k-1})^n(10^f) = (10{k-1})^(n-1)(10{k-1}(10^f))。
      if (arrowsNum > MetaNum.maxCols && boundaryFractional) {
        var fNum = Math.floor(yNumPre);
        var fracNum = Number((yNumPre - fNum).toPrecision(15));
        var seed = t.tetr(fracNum);               // 10^f
        var afterOne = t.arrow(arrowsNum - 1)(seed); // 施加第 1 次 10{k-1}
        var result = afterOne.clone();
        if (fNum - 1 > 0) {
          result = addOrdinalRow(result, fNum - 1, arrowsNum - 1);
        }
        result.normalize();
        return result;
      }
      var fastDiag = isFinite(y) && Math.floor(y) === y && canFastDiagonal(t);
      if (arrowsNum >= 23 && y !== Math.floor(y) && Math.floor(y) > 2) {
        // Large integer part with a fractional tail at a high level: the tail
        // would be amplified by the many iterations (10{69}69.6 ≈ 10{69}10), so
        // use the discrete 10 anchor.  y with floor ≤ 2 keeps the smooth path
        // (carries the Aa-diagonal mantissa, e.g. 10{101}(2.001607)).
        y = 10;
        fastDiag = false;
      }
      var f = Math.floor(y);
      var arrows_m1 = arrows.sub(MetaNum.ONE);
      var initFloor = Math.floor(other.toNumber());
      var r, i;
      if (fastDiag && arrowsNum >= 2 && f >= 2) {
        // x{L}y = x{L-1}^{y-1}(x) = x{L-1}^{y-2}(x{L-1}x): seed with the
        // diagonal D(L-1) built bottom-up and run the remaining successor
        // iterations — same loop/guard/dump semantics as the path below,
        // minus the two recomputed seed iterations.
        r = diagonalChain(t, arrowsNum - 1);
        f -= 2;
        for (i = 0; f !== 0 && r.lt(hyperLevelSafe(arrowsNum - 1, MAX_SAFE_INTEGER)) && i < 98; i++) {
          if (f > 0) {
            r = t.arrow(arrows_m1)(r);
            f--;
          }
        }
        if (i === 98) f = 0;
      } else {
        r = t.arrow(arrows_m1)(y - f);
        for (i = 0; f !== 0 && r.lt(hyperLevelSafe(arrowsNum - 1, MAX_SAFE_INTEGER)) && i < 100; i++) {
          if (f > 0) {
            r = t.arrow(arrows_m1)(r);
            f--;
          }
        }
        if (i === 100) f = 0;
      }
      if (arrowsNum - 1 < MetaNum.maxCols) {
        if (f > 0) {
          r.array[0][arrowsNum - 1] = (r.array[0][arrowsNum - 1] || 0) + f;
        }
      } else {
        var count = f > 0 ? f : (i > 0 && initFloor > 0 ? initFloor - 1 : 0);
        if (count > 0) {
          r = addOrdinalRow(r, count, arrowsNum - 1);
        }
      }
      r.normalize();
      return r;
    };
  };
  P.chain = function (other, arrows) {
    return this.arrow(arrows)(other);
  };
  Q.arrow = function (x, arrows, y) {
    return new MetaNum(x).arrow(arrows)(y);
  };

  // ==================== hyper_log / hyper_root ====================
  // Inverses of a{b}c = d:  d.hyper_log(a)(b) = c,  d.hyper_root(c)(b) = a.
  // b = 0/1 use exact division and logarithms; b ≥ 2 bisects on the monotone
  // arrow engine.  For levels b beyond maxCols the forward arrow diagonalizes
  // into one [1|b] row and the argument is not recoverable — the bisection
  // returns the smallest argument reproducing d.
  function hyperBisect(f, target, bound) {
    // smallest integer x ≥ 1 with f(x) ≥ target (f monotone nondecreasing)
    var lo = MetaNum.ONE.clone();
    var hi = new MetaNum(2);
    var iters = 0;
    while (f(hi).lt(target)) {
      lo = hi.clone();
      hi = hi.mul(2);
      if (++iters > bound) return hi;      // bracketing budget exhausted
    }
    iters = 0;
    while (hi.sub(lo).gt(MetaNum.ONE) && iters++ < bound) {
      var mid = lo.add(hi).div(2);
      if (mid.lte(lo)) mid = lo.add(MetaNum.ONE);
      if (mid.gte(hi)) mid = hi.sub(MetaNum.ONE);
      if (f(mid).lt(target)) lo = mid.clone();
      else hi = mid.clone();
    }
    return hi;
  }

  // Continuous inverse — the interpolation ANCHOR of a fractional level: the
  // real c with a{b}c = d, bisected on doubles.  hyperBisect only searches
  // integers and overshoots (θ0 = 2 where the truth is 1.0414), which made the
  // geometric interpolation run BACKWARDS and broke the monotonicity of x{y}y
  // (arrow(10,1.5,1.5) < arrow(10,1.1,1.1)).  null when d cannot be bracketed.
  function hyperAnchorReal(a, b, d) {
    try {
      var lo = 0, hi = 1, it = 0;
      while (it++ < 60 && a.arrow(b)(new MetaNum(hi)).lt(d)) { lo = hi; hi = hi * 2; }
      if (!isFinite(hi) || hi > 1e15) return null;
      for (var k = 0; k < 80; k++) {
        var mid = (lo + hi) / 2;
        if (a.arrow(b)(new MetaNum(mid)).lt(d)) lo = mid; else hi = mid;
      }
      var r = new MetaNum((lo + hi) / 2);
      return r.isNaN() ? null : r;
    } catch (e) {
      return null;
    }
  }

  var INVERSE_DEFAULTS = {
    tol: 1e-12,
    maxIterations: 200,
    maxBracketExpansions: 60,
    branch: "principal",
    acceleration: "auto",
    diagnostics: false
  };
  var INVERSE_LIMITS = { maxIterations: 10000, maxBracketExpansions: 2048 };
  var INVERSE_OPTION_KEYS = {
    tol: true, maxIterations: true, maxBracketExpansions: true,
    branch: true, acceleration: true, diagnostics: true
  };

  function normalizeInverseOptions(input) {
    var options = {};
    var clampedOptions = {};
    var key;
    for (key in INVERSE_DEFAULTS) options[key] = INVERSE_DEFAULTS[key];
    if (input === undefined) return { options: options, clampedOptions: clampedOptions, error: null };
    if (input === null || typeof input !== "object" || Array.isArray(input)) {
      return { options: options, clampedOptions: clampedOptions, error: "options must be an object" };
    }
    for (key in input) {
      if (Object.prototype.hasOwnProperty.call(input, key) && !Object.prototype.hasOwnProperty.call(INVERSE_OPTION_KEYS, key)) {
        return { options: options, clampedOptions: clampedOptions, error: "unknown option: " + key };
      }
    }
    if (input.tol !== undefined) {
      if (typeof input.tol !== "number" || !isFinite(input.tol) || input.tol <= 0) {
        return { options: options, clampedOptions: clampedOptions, error: "tol must be finite and positive" };
      }
      options.tol = input.tol;
    }
    var budgets = ["maxIterations", "maxBracketExpansions"];
    for (var i = 0; i < budgets.length; i++) {
      key = budgets[i];
      if (input[key] === undefined) continue;
      var budget = input[key];
      if (typeof budget !== "number" || !isFinite(budget) || budget <= 0 || Math.floor(budget) !== budget) {
        return { options: options, clampedOptions: clampedOptions, error: key + " must be a positive integer" };
      }
      if (budget > INVERSE_LIMITS[key]) {
        clampedOptions[key] = INVERSE_LIMITS[key];
        options[key] = INVERSE_LIMITS[key];
      } else options[key] = budget;
    }
    if (input.branch !== undefined) {
      if (input.branch !== "principal") return { options: options, clampedOptions: clampedOptions, error: "unsupported branch" };
      options.branch = input.branch;
    }
    if (input.acceleration !== undefined) {
      if (input.acceleration !== "auto" && input.acceleration !== "bisection") {
        return { options: options, clampedOptions: clampedOptions, error: "unsupported acceleration" };
      }
      options.acceleration = input.acceleration;
    }
    if (input.diagnostics !== undefined) {
      if (typeof input.diagnostics !== "boolean") {
        return { options: options, clampedOptions: clampedOptions, error: "diagnostics must be boolean" };
      }
      options.diagnostics = input.diagnostics;
    }
    return { options: options, clampedOptions: clampedOptions, error: null };
  }

  function createInverseContext(direction, descriptor, levelText, normalized) {
    return {
      direction: direction,
      descriptor: descriptor,
      levelText: levelText,
      options: normalized.options,
      clampedOptions: normalized.clampedOptions,
      iterations: 0,
      expansions: 0,
      forwardEvaluations: 0,
      fallbackCount: 0,
      bracket: null,
      environment: { maxRows: MetaNum.maxRows, maxCols: MetaNum.maxCols }
    };
  }

  function cloneInverseBracket(bracket) {
    if (!bracket) return null;
    return {
      lo: bracket.lo === null || bracket.lo === undefined ? null : new MetaNum(bracket.lo),
      hi: bracket.hi === null || bracket.hi === undefined ? null : new MetaNum(bracket.hi),
      loCmp: bracket.loCmp === undefined ? null : bracket.loCmp,
      hiCmp: bracket.hiCmp === undefined ? null : bracket.hiCmp,
      coordinate: bracket.coordinate
    };
  }

  function cloneInverseResidual(residual) {
    if (!residual) return { kind: "unavailable", absolute: null, relative: null, comparison: null, width: null, reason: "not evaluated" };
    var copy = {};
    for (var key in residual) {
      if (!Object.prototype.hasOwnProperty.call(residual, key)) continue;
      copy[key] = residual[key] instanceof MetaNum ? residual[key].clone() : residual[key];
    }
    return copy;
  }

  function finalizeInverseResult(ctx, fields) {
    fields = fields || {};
    var status = fields.status || "unrecoverable";
    var successful = status === "exact" || status === "minimal-reproducing" || status === "lower-bound" || status === "approximate";
    var value = fields.value instanceof MetaNum ? fields.value.clone() : MetaNum.NaN.clone();
    if (!successful || value.isNaN() || !value.isFinite()) value = MetaNum.NaN.clone();
    if (!successful) status = fields.status || "unrecoverable";
    var actualOptions = {};
    for (var key in ctx.options) actualOptions[key] = ctx.options[key];
    actualOptions.clampedOptions = {};
    for (key in ctx.clampedOptions) actualOptions.clampedOptions[key] = ctx.clampedOptions[key];
    return {
      status: status,
      value: value,
      direction: ctx.direction,
      operation: ctx.descriptor ? ctx.descriptor.op : "arrow",
      unknown: ctx.direction === "log" ? "b" : "n",
      level: ctx.levelText,
      branch: ctx.options.branch,
      method: fields.method || "none",
      iterations: ctx.iterations,
      expansions: ctx.expansions,
      forwardEvaluations: ctx.forwardEvaluations,
      fallbackCount: ctx.fallbackCount,
      bracket: cloneInverseBracket(fields.bracket === undefined ? ctx.bracket : fields.bracket),
      residual: cloneInverseResidual(fields.residual),
      termination: fields.termination || status,
      message: fields.message || status,
      evidence: fields.evidence || (status === "exact" ? "definition-guaranteed" : "numerical-experiment"),
      multipleSolutions: !!fields.multipleSolutions,
      representationLevel: !!fields.representationLevel,
      legacyAnchor: !!fields.legacyAnchor,
      minimalityAttained: fields.minimalityAttained === undefined ? null : fields.minimalityAttained,
      encoding: fields.encoding || null,
      loss: fields.loss || null,
      provenance: fields.provenance || null,
      options: actualOptions,
      environment: { maxRows: ctx.environment.maxRows, maxCols: ctx.environment.maxCols }
    };
  }

  function inverseFailure(ctx, status, termination, message, flags) {
    flags = flags || {};
    flags.status = status;
    flags.termination = termination || status;
    flags.message = message || termination || status;
    return finalizeInverseResult(ctx, flags);
  }

  function exposeInverseResult(result, diagnostics) {
    return diagnostics ? result : result.value.clone();
  }

  function safeInverseNumber(x) {
    if (!(x instanceof MetaNum) || !isNumeric(x)) return null;
    var value = x.toNumber();
    return isFinite(value) ? value : null;
  }

  function firstStructureDifference(a, b) {
    if (a.layer !== b.layer) return { field: "layer", left: a.layer, right: b.layer };
    var rows = Math.max(a.array.length, b.array.length);
    for (var i = 0; i < rows; i++) {
      var ar = a.array[i] || [], br = b.array[i] || [];
      var cols = Math.max(ar.length, br.length);
      for (var j = 0; j < cols; j++) {
        if (ar[j] !== br[j]) return { field: "array", row: i, column: j, left: ar[j], right: br[j] };
      }
    }
    return null;
  }

  function measureInverseResidual(value, target, bracket) {
    var comparison = value.cmp(target);
    var base = {
      absolute: null,
      relative: null,
      comparison: typeof comparison === "number" && !isNaN(comparison) ? comparison : null,
      width: null,
      representationLevel: false
    };
    if (typeof comparison !== "number" || isNaN(comparison)) {
      base.kind = "unavailable";
      base.reason = "MetaNum comparison is unavailable";
      return base;
    }
    var vn = safeInverseNumber(value), cn = safeInverseNumber(target);
    if (vn !== null && cn !== null) {
      var absolute = Math.abs(vn - cn);
      var relative = absolute / Math.max(1, Math.abs(cn));
      if (isFinite(absolute) && isFinite(relative)) {
        base.kind = "number-absolute-relative";
        base.absolute = absolute;
        base.relative = relative;
        return base;
      }
    }
    var structured = value.layer > 0 || target.layer > 0 || value.array.length > 1 || target.array.length > 1;
    base.representationLevel = comparison === 0 && (structured || vn === null || cn === null);
    if (!structured && value.gt(MetaNum.ZERO) && target.gt(MetaNum.ZERO)) {
      var lv = value.log10(), lc = target.log10();
      var lvn = safeInverseNumber(lv), lcn = safeInverseNumber(lc);
      if (lvn !== null && lcn !== null) {
        var logAbsolute = Math.abs(lvn - lcn);
        var logRelative = logAbsolute / Math.max(1, Math.abs(lcn));
        if (isFinite(logAbsolute) && isFinite(logRelative)) {
          base.kind = "log-space";
          base.absolute = logAbsolute;
          base.relative = logRelative;
          base.transform = "log10";
          return base;
        }
      }
    }
    if (structured) {
      base.kind = "ordinal-structure";
      base.structureDifference = firstStructureDifference(value, target);
      base.reason = comparison === 0 ? "representation-level equality; numeric residual unavailable" : "ordinal structures differ";
    } else if (bracket) {
      base.kind = "bracket-only";
      base.reason = "only comparison and bracket evidence are available";
    } else {
      base.kind = "meta-comparison";
      base.reason = "numeric residual is not faithfully representable";
    }
    return base;
  }

  var OPERATION_REGISTRY = Object.create(null);
  var OPERATION_DESCRIPTORS = [];

  function registerOperationDescriptor(op, levelText, invShort, invCode, rootShort, rootCode, options) {
    options = options || {};
    var high = !!options.baseIndependent;
    var descriptor = {
      op: op,
      levelText: levelText,
      forwardKind: "named",
      logNames: ["inv_" + op, invShort, invCode].concat(options.extraLogNames || []).filter(function (name) { return !!name; }),
      rootNames: [op + "_root", rootShort, rootCode, "root_" + op],
      logDomain: { unknown: "b", lower: 1, upper: null, lowerOpen: false, upperOpen: true, direction: 1, certificate: "ordinal-recursion" },
      rootDomain: { unknown: "n", lower: high ? 2 : 1, upper: null, lowerOpen: false, upperOpen: true, direction: 1, certificate: high ? "base-independent-marker" : "ordinal-recursion" },
      initialBracket: { log: [1, 2], root: high ? [2, 4] : [1, 2] },
      monotonicityEvidence: high ? "representation-level ordinal marker monotonicity" : "successor/limit recursion on the principal domain",
      structuralDecoder: null,
      markerPolicy: options.markerPolicy || (high ? "base-independent-marker" : "ordinal-structure"),
      legacyAnchorPolicy: high ? "legacy-anchor" : "verified"
    };
    OPERATION_REGISTRY[op] = descriptor;
    OPERATION_DESCRIPTORS.push(descriptor);
    return descriptor;
  }

  registerOperationDescriptor("aperiote", "ω", "i_aper", "i10", "r_aper", "r10");
  registerOperationDescriptor("expande", "ω+1", "i_expa", "i11", "r_expa", "r11");
  registerOperationDescriptor("multiexpande", "ω+2", "i_muea", "i12", "r_muea", "r12");
  registerOperationDescriptor("powerexpande", "ω+3", "i_poea", "i13", "r_poea", "r13");
  registerOperationDescriptor("aperioexpande", "ω*2", "i_apea", "i20", "r_apea", "r20");
  registerOperationDescriptor("explode", "ω*2+1", "i_expl", "i21", "r_expl", "r21");
  registerOperationDescriptor("multiexplode", "ω*2+2", "i_muel", "i22", "r_muel", "r22");
  registerOperationDescriptor("aperioexplode", "ω*3", "i_apel", "i30", "r_apel", "r30");
  registerOperationDescriptor("detonate", "ω*3+1", "i_deto", "i31", "r_deto", "r31");
  registerOperationDescriptor("aperiodetonate", "ω*4", "i_apdt", "i40", "r_apdt", "r40");
  registerOperationDescriptor("aperionate", "ω^2", "i_apeo", "i100", "r_apeo", "r100");
  registerOperationDescriptor("megote", "ω^2+1", "i_mego", "i101", "r_mego", "r101");
  registerOperationDescriptor("multimegote", "ω^2+2", "i_mume", "i102", "r_mume", "r102");
  registerOperationDescriptor("aperimegote", "ω^2+ω", "i_apmg", "i110", "r_apmg", "r110");
  registerOperationDescriptor("megoexpande", "ω^2+ω+1", "i_mgea", "i111", "r_mgea", "r111");
  registerOperationDescriptor("aperimegoexpande", "ω^2+ω*2", "i_apme", "i120", "r_apme", "r120");
  registerOperationDescriptor("megoaperionate", "ω^2*2", "i_mgao", "i200", "r_mgao", "r200");
  registerOperationDescriptor("gigote", "ω^2*2+1", "i_gigo", "i201", "r_gigo", "r201");
  registerOperationDescriptor("aperigigote", "ω^2*2+ω", "i_apgg", "i210", "r_apgg", "r210");
  registerOperationDescriptor("gigoaperionate", "ω^2*3", "i_ggap", "i300", "r_ggap", "r300");
  registerOperationDescriptor("aperiatote", "ω^3", "i_apat", "i1000", "r_apat", "r1000");
  registerOperationDescriptor("powiainate", "ω^3+1", "i_pwan", "i1001", "r_pwan", "r1001");
  registerOperationDescriptor("expandainate", "ω^3+ω", "i_epan", "i1010", "r_epan", "r1010");
  registerOperationDescriptor("megodainate", "ω^3+ω^2", "i_mgan", "i1100", "r_mgan", "r1100");
  registerOperationDescriptor("powiairate", "ω^3*2", "i_pwar", "i2000", "r_pwar", "r2000");
  registerOperationDescriptor("aperioguate", "ω^4", "i_apgu", "i10000", "r_apgu", "r10000");
  registerOperationDescriptor("iterate", "ω^ω", null, "iww", "r_iter", "rww", { extraLogNames: ["inv_iter"] });
  registerOperationDescriptor("itermult", "ω^ω+1", "i_itmu", "iw01", "r_itmu", "rw01", { baseIndependent: true, markerPolicy: "ceil-height" });
  registerOperationDescriptor("iteraperiate", "ω^ω+ω", "i_itap", "iw0w", "r_itap", "rw0w", { baseIndependent: false });
  registerOperationDescriptor("cuboiter", "ω^ω*2", "i_cube", "iwx2", "r_cube", "rwx2", { baseIndependent: true });
  registerOperationDescriptor("expoiter", "ω^(ω+1)", "i_expo", "iwa1", "r_expo", "rwa1", { baseIndependent: true });
  registerOperationDescriptor("trioterate", "ω^(ω*2)", "i_tria", "iwm2", "r_tria", "rwm2", { baseIndependent: true });
  registerOperationDescriptor("trixxate", "ω^(ω^2)", "i_trix", "iwp2", "r_trix", "rwp2", { baseIndependent: true });
  registerOperationDescriptor("aperixxate", "ω^(ω^ω)", "i_apix", "iwpw", "r_apix", "rwpw", { baseIndependent: true });
  registerOperationDescriptor("epsilonate", "ε₀", "i_epsl", "iepsl", "r_epsl", "repsl", { baseIndependent: true, markerPolicy: "epsilon-fraction" });

  function getOperationDescriptor(levelOrOp) {
    if (typeof levelOrOp === "string") return OPERATION_REGISTRY[levelOrOp] || null;
    return levelOrOp && levelOrOp.op ? levelOrOp : null;
  }

  function createArrowDescriptor(level, levelText) {
    return {
      op: "arrow",
      levelText: levelText,
      level: level,
      forwardKind: "arrow",
      logDomain: { unknown: "b", lower: 0, upper: null, lowerOpen: false, upperOpen: true, direction: 1, certificate: "successor-recursion" },
      rootDomain: { unknown: "n", lower: 1, upper: null, lowerOpen: false, upperOpen: true, direction: 1, certificate: "successor-recursion" },
      initialBracket: { log: [0, 1], root: [1, 2] },
      monotonicityEvidence: "finite/fractional successor recursion on the certified principal domain",
      structuralDecoder: null,
      markerPolicy: "not-applicable",
      legacyAnchorPolicy: "verified"
    };
  }

  function makeForwardEvaluator(descriptor, direction, fixed, ctx) {
    return function (x) {
      ctx.forwardEvaluations++;
      try {
        var n = new MetaNum(direction === "log" ? fixed : x);
        var b = new MetaNum(direction === "log" ? x : fixed);
        if (descriptor.forwardKind === "named" && isSmall(b) && isNumeric(b)) b = rawMetaNum(b.toNumber());
        if (descriptor.forwardKind === "arrow") return n.arrow(descriptor.level)(b);
        return n[descriptor.op](b);
      } catch (e) {
        return MetaNum.NaN.clone();
      }
    };
  }

  function evaluateAndCompare(ctx, evaluator, x, target, direction) {
    var value = evaluator(x);
    var comparison = value.isNaN() ? NaN : value.cmp(target);
    var valid = !(value instanceof MetaNum) || !value.isNaN();
    if (typeof comparison !== "number" || isNaN(comparison)) valid = false;
    comparison = valid ? (comparison > 0 ? 1 : comparison < 0 ? -1 : 0) : NaN;
    return {
      x: x,
      value: value,
      cmp: comparison,
      side: valid ? direction * comparison : NaN,
      valid: valid,
      residual: valid ? measureInverseResidual(value, target, ctx.bracket) : null
    };
  }

  function inverseBranchContains(branch, x) {
    if (!branch) return true;
    if (!(x instanceof MetaNum)) x = new MetaNum(x);
    if (branch.lower !== null && branch.lower !== undefined) {
      var lower = x.cmp(branch.lower);
      if (branch.lowerOpen ? lower <= 0 : lower < 0) return false;
    }
    if (branch.upper !== null && branch.upper !== undefined) {
      var upper = x.cmp(branch.upper);
      if (branch.upperOpen ? upper >= 0 : upper > 0) return false;
    }
    return true;
  }

  function verifyInverseCandidate(ctx, evaluator, candidate, target, details) {
    details = details || {};
    if (!(candidate instanceof MetaNum)) candidate = new MetaNum(candidate);
    if (candidate.isNaN() || !candidate.isFinite()) return null;
    if (!inverseBranchContains(details.branch === undefined ? ctx.branch : details.branch, candidate)) return null;
    var evaluated = evaluateAndCompare(ctx, evaluator, candidate, target, ctx.branch && ctx.branch.direction === -1 ? -1 : 1);
    if (!evaluated.valid) return null;
    var status = details.status || (details.exact ? "exact" : "approximate");
    var residual = evaluated.residual;
    var sufficientlyClose = residual && residual.kind === "number-absolute-relative" &&
      residual.relative !== null && residual.relative <= ctx.options.tol;
    if (evaluated.cmp !== 0 && !((status === "approximate") && sufficientlyClose)) return null;
    if ((status === "exact" || status === "minimal-reproducing" || status === "lower-bound") && evaluated.cmp !== 0) return null;
    var representationLevel = !!details.representationLevel || !!residual.representationLevel;
    var evidence = details.evidence || (representationLevel ? "representation-level" :
      (status === "exact" || status === "minimal-reproducing" ? "definition-guaranteed" : "numerical-experiment"));
    return finalizeInverseResult(ctx, {
      status: status,
      value: candidate,
      method: details.method || "analytic",
      residual: residual,
      termination: details.termination || (status === "approximate" ? "verified-approximation" : "verified-candidate"),
      message: details.message || "candidate verified by the public forward operation",
      evidence: evidence,
      multipleSolutions: details.multipleSolutions,
      representationLevel: representationLevel,
      legacyAnchor: details.legacyAnchor,
      minimalityAttained: details.minimalityAttained,
      encoding: details.encoding,
      loss: details.loss,
      provenance: details.provenance
    });
  }

  function tryVerifiedIntegerAnchor(ctx, evaluator, candidate, target) {
    var number = candidate instanceof MetaNum ? safeInverseNumber(candidate) : candidate;
    if (number === null || !isFinite(number)) return null;
    var nearest = Math.round(number);
    var radius = Math.max(ctx.options.tol * Math.max(1, Math.abs(number)), Number.EPSILON * Math.max(1, Math.abs(number)) * 4);
    if (Math.abs(number - nearest) > radius || !inverseBranchContains(ctx.branch, new MetaNum(nearest))) return null;
    var evaluated = evaluateAndCompare(ctx, evaluator, new MetaNum(nearest), target, 1);
    if (!evaluated.valid || evaluated.cmp !== 0) return null;
    var representation = !!evaluated.residual.representationLevel;
    var legacy = representation;
    return finalizeInverseResult(ctx, {
      status: legacy ? "approximate" : "exact",
      value: new MetaNum(nearest),
      method: "real-bracket",
      residual: evaluated.residual,
      termination: "verified-integer-anchor",
      message: legacy ? "verified legacy integer representative" : "verified exact integer anchor",
      evidence: legacy ? "representation-level" : "definition-guaranteed",
      multipleSolutions: representation,
      representationLevel: representation,
      legacyAnchor: legacy
    });
  }

  function analyzeInverseDomain(ctx, descriptor, direction, target, fixed, levelNumber) {
    var branch = direction === "log" ? descriptor.logDomain : descriptor.rootDomain;
    branch = {
      unknown: branch.unknown,
      lower: branch.lower,
      upper: branch.upper,
      lowerOpen: branch.lowerOpen,
      upperOpen: branch.upperOpen,
      direction: branch.direction,
      certificate: branch.certificate,
      initial: descriptor.initialBracket[direction].slice()
    };
    ctx.branch = branch;
    if (descriptor.forwardKind === "arrow" && (levelNumber === 0 || levelNumber === 1)) {
      branch.lower = null;
      branch.initial = null;
      return { branch: branch };
    }
    if (direction === "log") {
      if (fixed.lt(MetaNum.ONE)) {
        return { failure: inverseFailure(ctx, "unsupported-domain", "unsupported-base", "the principal high-level logarithm requires n > 1 or the degenerate n = 1 case") };
      }
    } else if (fixed.lt(MetaNum.ZERO)) {
      return { failure: inverseFailure(ctx, "unsupported-domain", "negative-height", "negative heights are outside the certified principal root branch") };
    }
    return { branch: branch };
  }

  function tryDegenerateInverse(ctx, descriptor, direction, target, fixed, levelNumber, evaluator) {
    function verified(candidate, status, flags) {
      flags = flags || {};
      flags.status = status;
      flags.method = "degenerate";
      flags.exact = status === "exact";
      flags.minimalityAttained = status === "minimal-reproducing" ? true : flags.minimalityAttained;
      var result = verifyInverseCandidate(ctx, evaluator, candidate, target, flags);
      return result || inverseFailure(ctx, "unrecoverable", "degenerate-verification-failed", "the degenerate candidate did not reproduce the target");
    }
    var isNamed = descriptor.forwardKind === "named";
    var highLevel = isNamed || levelNumber > 1;
    if (!isNamed && levelNumber === 0) {
      if ((direction === "log" && fixed.eq(MetaNum.ZERO)) || (direction === "root" && fixed.eq(MetaNum.ZERO))) {
        if (target.neq(MetaNum.ZERO)) return inverseFailure(ctx, "no-solution", "outside-image", "zero coefficient has a constant zero image");
        return inverseFailure(ctx, "unrecoverable", "unbounded-below", "all real unknowns reproduce zero; no finite minimum exists", { multipleSolutions: true });
      }
      return null;
    }
    if (!isNamed && levelNumber === 1) {
      if (direction === "log" && fixed.eq(MetaNum.ONE)) {
        if (target.neq(MetaNum.ONE)) return inverseFailure(ctx, "no-solution", "outside-image", "1^b is constantly 1");
        return inverseFailure(ctx, "unrecoverable", "unbounded-below", "all real heights reproduce 1; no finite minimum exists", { multipleSolutions: true });
      }
      if (direction === "root" && fixed.eq(MetaNum.ZERO)) {
        if (target.neq(MetaNum.ONE)) return inverseFailure(ctx, "no-solution", "outside-image", "a zero exponent has image 1 on the positive-base branch");
        return finalizeInverseResult(ctx, {
          status: "lower-bound", value: MetaNum.ZERO, method: "degenerate", termination: "open-infimum",
          message: "0 is the unattained infimum of positive bases", evidence: "definition-guaranteed",
          multipleSolutions: true, minimalityAttained: false
        });
      }
      return null;
    }
    if (!highLevel) return null;
    if (direction === "log") {
      if (fixed.eq(MetaNum.ONE)) {
        if (target.neq(MetaNum.ONE)) return inverseFailure(ctx, "no-solution", "constant-base", "base 1 has the constant image 1");
        return verified(isNamed ? MetaNum.ONE : MetaNum.ZERO, "minimal-reproducing", { multipleSolutions: true });
      }
      if (isNamed && descriptor.op === "aperiote" && target.eq(MetaNum.ZERO)) {
        return verified(MetaNum.ZERO, "exact", { branch: null });
      }
      var lowerImage = isNamed ? fixed : MetaNum.ONE;
      if (target.lt(lowerImage)) return inverseFailure(ctx, "no-solution", "below-branch-image", "target lies below the principal branch image");
      if (target.eq(MetaNum.ONE) && !isNamed) return verified(MetaNum.ZERO, "exact");
      if (target.eq(fixed)) return verified(MetaNum.ONE, "exact");
      if (fixed.eq(MetaNum.TWO) && target.eq(4)) return verified(MetaNum.TWO, "exact");
    } else {
      if (fixed.eq(MetaNum.ZERO)) {
        if (isNamed) return inverseFailure(ctx, "unsupported-domain", "zero-height", "zero height is outside the named principal root branch");
        if (target.neq(MetaNum.ONE)) return inverseFailure(ctx, "no-solution", "outside-image", "zero height has the constant image 1");
        return verified(MetaNum.ONE, "minimal-reproducing", { multipleSolutions: true });
      }
      if (fixed.eq(MetaNum.ONE)) {
        if (target.lt(MetaNum.ONE)) return inverseFailure(ctx, "no-solution", "below-branch-image", "height 1 maps the principal base branch to n >= 1");
        if (target.eq(MetaNum.ONE)) return verified(MetaNum.ONE, "minimal-reproducing", { multipleSolutions: true, branch: null });
        return verified(target, "exact", { branch: null });
      }
      if (target.lt(MetaNum.ONE)) return inverseFailure(ctx, "no-solution", "below-branch-image", "principal high-level roots are at least 1");
      if (target.eq(MetaNum.ONE)) return verified(MetaNum.ONE, "minimal-reproducing", { multipleSolutions: true, branch: null });
      if (fixed.eq(MetaNum.TWO) && target.eq(4)) return verified(MetaNum.TWO, "exact");
    }
    return null;
  }

  function tryAnalyticInverse(ctx, direction, target, fixed, levelNumber, evaluator) {
    if (levelNumber !== 0 && levelNumber !== 1) return null;
    var candidate;
    if (levelNumber === 0) {
      candidate = target.div(fixed);
      var multiplied = verifyInverseCandidate(ctx, evaluator, candidate, target, {
        branch: null, exact: true, method: "analytic", evidence: "definition-guaranteed"
      });
      return multiplied || inverseFailure(ctx, "unrepresentable", "analytic-verification-failed", "the multiplicative inverse candidate is not faithfully representable");
    }
    if (direction === "log") {
      if (fixed.lte(MetaNum.ZERO) || fixed.eq(MetaNum.ONE)) {
        return inverseFailure(ctx, "unsupported-domain", "invalid-log-base", "the analytic exponential logarithm requires n > 0 and n != 1");
      }
      if (target.lte(MetaNum.ZERO)) return inverseFailure(ctx, "no-solution", "outside-image", "a real exponential image is positive");
      candidate = target.logBase(fixed);
      var logarithm = verifyInverseCandidate(ctx, evaluator, candidate, target, {
        branch: null, exact: candidate.isint(), method: "analytic"
      });
      return logarithm || inverseFailure(ctx, "unrecoverable", "analytic-verification-failed", "the logarithm candidate failed forward verification");
    }
    var exponent = safeInverseNumber(fixed);
    var integerExponent = exponent !== null && Number.isInteger(exponent);
    if (target.lt(MetaNum.ZERO) && (!integerExponent || Math.abs(exponent) % 2 !== 1)) {
      return inverseFailure(ctx, "no-solution", "outside-real-image", "a negative target requires an odd integer exponent");
    }
    if (target.eq(MetaNum.ZERO)) {
      if (integerExponent && exponent > 0) {
        return verifyInverseCandidate(ctx, evaluator, MetaNum.ZERO, target, { branch: null, exact: true, method: "analytic" });
      }
      if (integerExponent && exponent < 0) {
        return inverseFailure(ctx, "no-solution", "zero-negative-exponent", "zero has no real negative-integer power");
      }
      if (fixed.gt(MetaNum.ZERO)) {
        return finalizeInverseResult(ctx, {
          status: "lower-bound", value: MetaNum.ZERO, method: "analytic", termination: "open-infimum",
          message: "0 is the unattained positive-base infimum", evidence: "definition-guaranteed", minimalityAttained: false
        });
      }
      return inverseFailure(ctx, "no-solution", "outside-image", "zero is not in the image for this exponent");
    }
    if (target.gt(MetaNum.ZERO)) candidate = target.pow(fixed.rec());
    else candidate = target.abs().pow(fixed.rec()).neg();
    if (candidate.eq(MetaNum.ZERO)) {
      return inverseFailure(ctx, "unrepresentable", "underflow", "a nonzero analytic root underflowed to zero");
    }
    var root = verifyInverseCandidate(ctx, evaluator, candidate, target, {
      branch: null,
      exact: candidate.isint(),
      method: "analytic",
      multipleSolutions: integerExponent && exponent % 2 === 0 && target.gt(MetaNum.ZERO)
    });
    return root || inverseFailure(ctx, "unrecoverable", "analytic-verification-failed", "the power-root candidate failed forward verification");
  }

  function tryStructuralInverse(ctx, descriptor, target, fixed, evaluator) {
    if (ctx.direction !== "log" || descriptor.forwardKind !== "named") return null;
    if (descriptor.markerPolicy === "epsilon-fraction" && target.layer >= 1) {
      var matched = false;
      var fsOffset = 1;                       // old form: y = layer + 1 + fraction
      for (var ei = 1; ei < target.array.length; ei++) {
        var er = target.array[ei];
        if (er.length === 3 && er[0] === 1 && er[2] === 1 && (er[1] || 0) >= 2) matched = true;
        // y on top of y-1 ω's: the row of ω^y, [1,0,…,0,1] with y zeros, at layer y-2;
        // [1,y] at layer y-1 where that row is too long (y = layer + fsOffset + fraction)
        if (er.length === target.layer + 4 && er[0] === 1 && er[er.length - 1] === 1 && er.slice(1, -1).every(function (d) { return d === 0; })) {
          matched = true;
          fsOffset = 2;
        }
        if (er.length === 2 && er[0] === 1 && er[1] === target.layer + 1) matched = true;
      }
      // y = maxCols - 1 folds into the first row, [10 + fraction, 0, …, 0, 1] at layer y-1
      var top = target.array[0];
      if (target.array.length === 1 && top.length === target.layer + 2 && top[top.length - 1] === 1 && top.slice(1, -1).every(function (d) { return d === 0; })) matched = true;
      if (matched) {
        var fraction = 0;
        if ((target.array[0].length === 1 || target.array.length === 1) && isFinite(target.array[0][0])) {
          var stored = target.array[0][0];
          // 5c form: the fraction sits in r0[0] ∈ [0,1) directly; the legacy
          // y∈(2,3) form keeps it as 10+f
          if (stored > 0 && stored < 1) fraction = stored;
          else {
            var storedFraction = stored - 10;
            if (storedFraction >= 0 && storedFraction < 1) fraction = storedFraction;
          }
        }
        // the forward caps the ε-tower at layer MSI-1 for every height >= MSI
        // (P.epsilonate: metaFiniteCount(y) <= MSI keeps m = floor(y) = MSI, and
        // anything larger stores the same marker), so layer+fsOffset >= MSI can
        // only be reported as a lower bound — never as an exact structural recovery.
        var capped = target.layer + fsOffset >= MAX_SAFE_INTEGER;
        var epsilonCandidate = new MetaNum(target.layer + fsOffset + fraction);
        var epsilonResult = verifyInverseCandidate(ctx, evaluator, epsilonCandidate, target, {
          status: capped ? "lower-bound" : fraction > 0 ? "approximate" : "exact",
          method: "structural",
          encoding: "epsilon-layer",
          loss: capped ? "capped" : "fraction-preserved",
          representationLevel: capped || fraction > 0,
          legacyAnchor: capped,
          minimalityAttained: capped ? false : null,
          evidence: capped || fraction > 0 ? "representation-level" : "definition-guaranteed"
        });
        if (epsilonResult) return epsilonResult;
      }
    }
    if (typeof descriptor.structuralDecoder !== "function") return null;
    var candidate;
    try {
      candidate = descriptor.structuralDecoder.call(target.clone(), fixed.clone());
    } catch (e) {
      return null;
    }
    if (!(candidate instanceof MetaNum) || candidate.isNaN() || !candidate.isFinite()) return null;
    var high = descriptor.rootDomain.lower === 2;
    var legacy = high || candidate.eq(fixed);
    // #41: hugeFs 形态的 candidate 带 _hugeFs 标记（由 _invHyperopFromOrdinal
    // 的 hugeFs 泛化设置）。其 remainder 是底数而非 y，代入验证
    // forward(candidate) === target 不适用（底数不同必然失败）。直接返回
    // nearest-y 估计，带 approximate / representationLevel 分类，不伪造
    // exact 状态（与 K08 语义一致）。仅对带标记的 candidate 生效，不影响
    // 其它路径的代入验证。
    if (candidate._hugeFs) {
      return finalizeInverseResult(ctx, {
        status: "approximate",
        value: candidate,
        method: "structural",
        termination: "verified-approximation",
        message: "hugeFs marker row [1|ω·k]: nearest-y estimate, substitution not applicable",
        evidence: "representation-level",
        representationLevel: true,
        legacyAnchor: true,
        multipleSolutions: true,
        provenance: "hugeFs-marker"
      });
    }
    return verifyInverseCandidate(ctx, evaluator, candidate, target, {
      status: legacy ? "approximate" : "exact",
      method: "structural",
      encoding: high ? descriptor.markerPolicy : "complete",
      loss: high ? descriptor.markerPolicy : "none",
      representationLevel: legacy,
      legacyAnchor: legacy,
      evidence: legacy ? "representation-level" : "definition-guaranteed",
      multipleSolutions: legacy,
      provenance: "legacy-structural-decoder"
    });
  }

  function buildInitialBracket(ctx, evaluator, target, branch) {
    var lo = branch.initial[0], hi = branch.initial[1];
    var loEval = evaluateAndCompare(ctx, evaluator, lo, target, branch.direction);
    var hiEval = evaluateAndCompare(ctx, evaluator, hi, target, branch.direction);
    return { lo: lo, hi: hi, loEval: loEval, hiEval: hiEval, coordinate: "number" };
  }

  function expandBracket(ctx, evaluator, target, branch, bracket) {
    var lo = bracket.lo, hi = bracket.hi;
    var loEval = bracket.loEval, hiEval = bracket.hiEval;
    if (!loEval.valid || !hiEval.valid) return { failure: "bracketing-failed", termination: "invalid-forward-point", bracket: bracket };
    if (loEval.cmp === 0) return { endpoint: loEval, bracket: bracket };
    if (hiEval.cmp === 0) return { endpoint: hiEval, bracket: bracket };
    for (var expansion = 0; expansion < ctx.options.maxBracketExpansions; expansion++) {
      bracket.lo = lo; bracket.hi = hi; bracket.loEval = loEval; bracket.hiEval = hiEval;
      bracket.loCmp = loEval.cmp; bracket.hiCmp = hiEval.cmp;
      if (loEval.side < 0 && hiEval.side > 0) return { bracket: bracket };
      if (loEval.side > 0 && hiEval.side > 0) {
        return { failure: "no-solution", termination: "below-branch-image", bracket: bracket };
      }
      if (!(loEval.side < 0 && hiEval.side < 0)) {
        return { failure: "bracketing-failed", termination: "non-monotone", bracket: bracket };
      }
      lo = hi; loEval = hiEval;
      var oldHi = hi, newHi;
      if (bracket.coordinate === "number") {
        if (oldHi > Number.MAX_VALUE / 2) {
          bracket.coordinate = "metanum";
          lo = new MetaNum(lo);
          hi = new MetaNum(oldHi);
          newHi = hi.mul(2);
        } else {
          newHi = oldHi === 0 ? 1 : oldHi * 2;
          if (!isFinite(newHi) || newHi <= oldHi) {
            return { failure: "bracketing-failed", termination: "expansion-stagnated", bracket: bracket };
          }
          hi = newHi;
        }
      } else newHi = hi.mul(2);
      if (bracket.coordinate === "metanum") {
        if (!(newHi instanceof MetaNum) || newHi.isNaN() || !newHi.isFinite() || !newHi.gt(hi)) {
          return { failure: "unrepresentable", termination: "representation-ceiling", bracket: bracket };
        }
        hi = newHi;
      }
      ctx.expansions++;
      hiEval = evaluateAndCompare(ctx, evaluator, hi, target, branch.direction);
      if (!hiEval.valid) return { failure: "bracketing-failed", termination: "invalid-forward-point", bracket: bracket };
      if (hiEval.cmp === 0) {
        bracket.lo = lo; bracket.hi = hi; bracket.loEval = loEval; bracket.hiEval = hiEval;
        bracket.loCmp = loEval.cmp; bracket.hiCmp = hiEval.cmp;
        return { endpoint: hiEval, bracket: bracket };
      }
      if (loEval.side < 0 && hiEval.side > 0) {
        bracket.lo = lo; bracket.hi = hi; bracket.loEval = loEval; bracket.hiEval = hiEval;
        bracket.loCmp = loEval.cmp; bracket.hiCmp = hiEval.cmp;
        return { bracket: bracket };
      }
    }
    bracket.lo = lo; bracket.hi = hi; bracket.loEval = loEval; bracket.hiEval = hiEval;
    bracket.loCmp = loEval.cmp; bracket.hiCmp = hiEval.cmp;
    return { failure: "bracketing-failed", termination: "expansion-budget-exhausted", bracket: bracket };
  }

  function inverseMidpoint(lo, hi, coordinate) {
    if (coordinate === "metanum") return lo.add(hi).div(2);
    if ((lo >= 0 && hi >= 0) || (lo <= 0 && hi <= 0)) return lo + (hi - lo) / 2;
    return lo / 2 + hi / 2;
  }

  // Many neighbouring inputs can be stored as the same value, and the bisection
  // stops at an arbitrary one of them (2.499999992816811 for 2.5). Take the
  // shortest decimal nearby that gives exactly the target.
  function shortestReproducing(ctx, evaluator, candidate, target) {
    for (var digits = 1; digits <= 12; digits++) {
      var rounded = Number(candidate.toPrecision(digits));
      if (rounded === candidate) return candidate;
      if (Math.abs(rounded - candidate) > 1e-7 * Math.abs(candidate)) continue;
      if (!inverseBranchContains(ctx.branch, new MetaNum(rounded))) continue;
      var evaluated = evaluateAndCompare(ctx, evaluator, new MetaNum(rounded), target, 1);
      if (evaluated.valid && evaluated.cmp === 0) return rounded;
    }
    return candidate;
  }

  // Equal up to rounding, after as many log10 as it takes to reach a double
  function nearlySame(a, b) {
    for (var i = 0; i < 8; i++) {
      var x = a.toNumber(), y = b.toNumber();
      if (isFinite(x) && isFinite(y)) return Math.abs(x - y) <= 1e-9 * Math.max(Math.abs(x), Math.abs(y), 1);
      a = a.log10(); b = b.log10();
    }
    return false;
  }

  function solveRealBracket(ctx, evaluator, target, branch) {
    var built = buildInitialBracket(ctx, evaluator, target, branch);
    var expanded = expandBracket(ctx, evaluator, target, branch, built);
    ctx.bracket = expanded.bracket || built;
    if (expanded.failure) {
      return inverseFailure(ctx, expanded.failure, expanded.termination, expanded.termination);
    }
    if (expanded.endpoint) {
      var endpointResult = tryVerifiedIntegerAnchor(ctx, evaluator, expanded.endpoint.x, target);
      if (endpointResult) return endpointResult;
      return verifyInverseCandidate(ctx, evaluator, expanded.endpoint.x, target, {
        status: "approximate", method: "real-bracket", representationLevel: true,
        termination: "reproducing-endpoint"
      }) || inverseFailure(ctx, "unrecoverable", "endpoint-verification-failed", "the reproducing endpoint was not accepted");
    }
    var bracket = expanded.bracket;
    ctx.bracket = bracket;
    var lo = bracket.lo, hi = bracket.hi, loEval = bracket.loEval, hiEval = bracket.hiEval;
    var previous = null, lastCandidate = null, slowAcceleration = 0, forceBisection = false;
    for (var iteration = 0; iteration < ctx.options.maxIterations; iteration++) {
      ctx.iterations = iteration + 1;
      var midpoint = inverseMidpoint(lo, hi, bracket.coordinate);
      var midpointInside = bracket.coordinate === "number" ? midpoint > lo && midpoint < hi : midpoint.gt(lo) && midpoint.lt(hi);
      if (!midpointInside) {
        var stagnant = loEval.cmp === 0 ? loEval : hiEval.cmp === 0 ? hiEval : null;
        if (stagnant) {
          return finalizeInverseResult(ctx, {
            status: "approximate", value: new MetaNum(stagnant.x), method: "real-bracket", residual: stagnant.residual,
            termination: "stagnated", message: "representation resolution reached with a reproducing endpoint",
            evidence: "representation-level", representationLevel: true
          });
        }
        // Neighbouring doubles on both sides of the target, with values next to it:
        // the answer to full precision. (At a jump the values are not close.)
        if (bracket.coordinate === "number" && nearlySame(loEval.value, target) && nearlySame(hiEval.value, target)) {
          return finalizeInverseResult(ctx, {
            status: "approximate", value: new MetaNum(lo), method: "real-bracket", residual: loEval.residual,
            termination: "converged", message: "neighbouring doubles bracket the target",
            evidence: "numerical-experiment"
          });
        }
        return inverseFailure(ctx, "stagnated", "midpoint-not-interior", "the bracket midpoint reached representation resolution");
      }
      var candidate = midpoint, usedAcceleration = false, fallback = forceBisection;
      if (ctx.options.acceleration === "auto" && !forceBisection && bracket.coordinate === "number") {
        var lv = safeInverseNumber(loEval.value), hv = safeInverseNumber(hiEval.value), tv = safeInverseNumber(target);
        if (lv !== null && hv !== null && tv !== null && hv !== lv) {
          var secant = lo + (tv - lv) * (hi - lo) / (hv - lv);
          if (isFinite(secant) && secant > lo && secant < hi && secant !== lastCandidate) {
            candidate = secant;
            usedAcceleration = true;
          } else fallback = true;
        } else fallback = true;
      } else if (ctx.options.acceleration === "auto" && !forceBisection) fallback = true;
      if (fallback) ctx.fallbackCount++;
      forceBisection = false;
      var evaluated = evaluateAndCompare(ctx, evaluator, candidate, target, branch.direction);
      if (!evaluated.valid) return inverseFailure(ctx, "bracketing-failed", "invalid-forward-point", "forward evaluation produced NaN or an incomparable value");
      if (usedAcceleration) {
        var ar = safeInverseNumber(evaluated.value), lr = safeInverseNumber(loEval.value), hr = safeInverseNumber(hiEval.value), tr = safeInverseNumber(target);
        if (ar !== null && lr !== null && hr !== null && tr !== null &&
            Math.abs(ar - tr) > Math.max(Math.abs(lr - tr), Math.abs(hr - tr))) {
          candidate = midpoint;
          usedAcceleration = false;
          ctx.fallbackCount++;
          evaluated = evaluateAndCompare(ctx, evaluator, candidate, target, branch.direction);
          if (!evaluated.valid) return inverseFailure(ctx, "bracketing-failed", "invalid-forward-point", "fallback forward evaluation failed");
        }
      }
      var anchor = tryVerifiedIntegerAnchor(ctx, evaluator, candidate, target);
      if (anchor) return anchor;
      var oldWidth = bracket.coordinate === "number" ? hi - lo : null;
      if (evaluated.side < 0) {
        lo = candidate; loEval = evaluated;
      } else {
        hi = candidate; hiEval = evaluated;
      }
      bracket.lo = lo; bracket.hi = hi; bracket.loEval = loEval; bracket.hiEval = hiEval;
      bracket.loCmp = loEval.cmp; bracket.hiCmp = hiEval.cmp;
      if (usedAcceleration && oldWidth !== null) {
        var newWidth = hi - lo;
        if (newWidth > oldWidth / 2) slowAcceleration++; else slowAcceleration = 0;
        if (slowAcceleration >= 2) {
          forceBisection = true;
          slowAcceleration = 0;
        }
      } else slowAcceleration = 0;
      var stepOk = false;
      if (bracket.coordinate === "number") {
        var width = hi - lo;
        var step = previous === null ? Infinity : Math.abs(candidate - previous);
        stepOk = step <= ctx.options.tol * Math.max(1, Math.abs(candidate)) ||
          width <= 2 * ctx.options.tol * Math.max(1, Math.abs(candidate));
      } else {
        var metaWidth = hi.sub(lo);
        var toleranceWidth = candidate.abs().max(MetaNum.ONE).mul(2 * ctx.options.tol);
        stepOk = metaWidth.lte(toleranceWidth);
      }
      var residualOk = evaluated.cmp === 0 || (evaluated.residual &&
        evaluated.residual.kind === "number-absolute-relative" &&
        evaluated.residual.relative !== null && evaluated.residual.relative <= ctx.options.tol);
      if (stepOk && residualOk) {
        if (evaluated.cmp === 0 && bracket.coordinate === "number") {
          candidate = shortestReproducing(ctx, evaluator, candidate, target);
        }
        return finalizeInverseResult(ctx, {
          status: "approximate", value: new MetaNum(candidate), method: "real-bracket", residual: evaluated.residual,
          termination: "converged", message: "solution-space and forward-residual criteria satisfied",
          evidence: evaluated.residual.representationLevel ? "representation-level" : "numerical-experiment",
          representationLevel: !!evaluated.residual.representationLevel
        });
      }
      previous = candidate;
      lastCandidate = candidate;
    }
    ctx.iterations = ctx.options.maxIterations;
    return inverseFailure(ctx, "non-converged", "iteration-budget-exhausted", "the real solver exhausted maxIterations without convergence evidence");
  }

  // The constructor gives NaN for text it cannot read. The inverse reports that
  // as invalid-input, unlike "NaN" itself; so is text that constructs to 0
  // without being a zero literal.
  var INVERSE_ZERO_LITERAL = /^[+-]?(?:0+(?:\.0*)?|\.0+)(?:[eE][+-]?\d+)?$/;
  function inverseStringInputInvalid(input, constructed) {
    if (typeof input !== "string" || !(constructed instanceof MetaNum)) return false;
    var text = input.trim();
    if (constructed.isNaN()) return text !== "NaN";
    if (text === "") return true;
    return constructed.eq(MetaNum.ZERO) && !INVERSE_ZERO_LITERAL.test(text);
  }

  function dispatchInverse(target, fixed, level, descriptor, direction, optionsInput) {
    var diagnostics = !!(optionsInput && optionsInput.diagnostics === true);
    var normalized = normalizeInverseOptions(optionsInput);
    var c, f, lev = null;
    try { c = new MetaNum(target); } catch (e) { c = MetaNum.NaN.clone(); }
    try { f = new MetaNum(fixed); } catch (e) { f = MetaNum.NaN.clone(); }
    var levelNumber = null;
    if (!descriptor) {
      try { lev = new MetaNum(level); } catch (e) { lev = MetaNum.NaN.clone(); }
      levelNumber = safeInverseNumber(lev);
      descriptor = createArrowDescriptor(lev, lev.toString());
    } else descriptor = getOperationDescriptor(descriptor);
    var levelText = descriptor ? descriptor.levelText : lev === null ? "unknown" : lev.toString();
    var ctx = createInverseContext(direction, descriptor, levelText, normalized);
    if (normalized.error) return exposeInverseResult(inverseFailure(ctx, "invalid-input", "invalid-options", normalized.error), diagnostics);
    if (!descriptor) return exposeInverseResult(inverseFailure(ctx, "invalid-level", "unknown-operation", "unknown operation descriptor"), diagnostics);
    if (c.isNaN() || f.isNaN() || (lev && lev.isNaN())) {
      return exposeInverseResult(inverseFailure(ctx, "invalid-input", "nan-input", "inverse inputs must not be NaN"), diagnostics);
    }
    if (inverseStringInputInvalid(target, c) || inverseStringInputInvalid(fixed, f) || (lev && inverseStringInputInvalid(level, lev))) {
      return exposeInverseResult(inverseFailure(ctx, "invalid-input", "unparseable-input", "a string input is not a parsable number"), diagnostics);
    }
    if (!c.isFinite() || !f.isFinite() || (lev && !lev.isFinite())) {
      return exposeInverseResult(inverseFailure(ctx, "non-finite-input", "infinite-input", "inverse inputs must be finite"), diagnostics);
    }
    if (!descriptor || descriptor.forwardKind !== "arrow" && !getOperationDescriptor(descriptor.op)) {
      return exposeInverseResult(inverseFailure(ctx, "invalid-level", "unknown-operation", "unknown operation"), diagnostics);
    }
    if (descriptor.forwardKind === "arrow") {
      if (levelNumber === null || levelNumber < 0 || (!Number.isInteger(levelNumber) && levelNumber < 1)) {
        return exposeInverseResult(inverseFailure(ctx, "invalid-level", "unsupported-level", "arrow inverse level must be a supported nonnegative finite real"), diagnostics);
      }
      descriptor.level = lev.clone();
      descriptor.levelText = String(levelNumber);
      ctx.levelText = descriptor.levelText;
    }
    var evaluator = makeForwardEvaluator(descriptor, direction, f, ctx);
    var domain = analyzeInverseDomain(ctx, descriptor, direction, c, f, levelNumber);
    if (domain.failure) return exposeInverseResult(domain.failure, diagnostics);
    var degenerate = tryDegenerateInverse(ctx, descriptor, direction, c, f, levelNumber, evaluator);
    if (degenerate) return exposeInverseResult(degenerate, diagnostics);
    var analytic = tryAnalyticInverse(ctx, direction, c, f, levelNumber, evaluator);
    if (analytic) return exposeInverseResult(analytic, diagnostics);
    var structural = tryStructuralInverse(ctx, descriptor, c, f, evaluator);
    if (structural) return exposeInverseResult(structural, diagnostics);
    if (descriptor.forwardKind === "named" && direction === "root" && descriptor.rootDomain.lower === 2) {
      var twoEvaluation = evaluateAndCompare(ctx, evaluator, MetaNum.TWO, c, 1);
      if (twoEvaluation.valid && twoEvaluation.cmp === 0) {
        return exposeInverseResult(finalizeInverseResult(ctx, {
          status: "minimal-reproducing", value: MetaNum.TWO, method: "degenerate", residual: twoEvaluation.residual,
          termination: "minimum-on-n>=2-branch", message: "2 is the minimum of the declared n >= 2 reproducing branch",
          evidence: "definition-guaranteed", representationLevel: true, minimalityAttained: true,
          multipleSolutions: true
        }), diagnostics);
      }

      return exposeInverseResult(inverseFailure(ctx, "unrecoverable", "base-independent-marker", "the target does not carry a recoverable base on the n >= 2 branch"), diagnostics);
    }
    var result = solveRealBracket(ctx, evaluator, c, ctx.branch);
    return exposeInverseResult(result, diagnostics);
  }

  // Static forms receive the raw target before it is constructed: an unparseable
  // target string is rejected here (the instance form has already lost that
  // information when the receiver was constructed).
  function inverseStaticTargetRejected(x, direction, options) {
    if (typeof x !== "string") return null;
    var constructed;
    try { constructed = new MetaNum(x); } catch (e) { return null; }
    if (!inverseStringInputInvalid(x, constructed)) return null;
    var ctx = createInverseContext(direction, null, "unknown", normalizeInverseOptions(options));
    return exposeInverseResult(inverseFailure(ctx, "invalid-input", "unparseable-input", "the target string is not a parsable number"),
      !!(options && options.diagnostics === true));
  }

  P.hyper_log = function (a) {
    var d = this.clone();
    return function (b, options) {
      return dispatchInverse(d, a, b, null, "log", options);
    };
  };
  Q.hyper_log = function (d, a, b, options) {
    var rejected = inverseStaticTargetRejected(d, "log", options);
    if (rejected) return rejected;
    return new MetaNum(d).hyper_log(a)(b, options);
  };

  P.hyper_root = function (c) {
    var d = this.clone();
    return function (b, options) {
      return dispatchInverse(d, c, b, null, "root", options);
    };
  };
  Q.hyper_root = function (d, c, b, options) {
    var rejected = inverseStaticTargetRejected(d, "root", options);
    if (rejected) return rejected;
    return new MetaNum(d).hyper_root(c)(b, options);
  };
  Q.chain = function (x, y, arrows) {
    return new MetaNum(x).arrow(arrows)(y);
  };

  // ==================== ordinal-level root inverses ====================
  // Root form of the ordinal-level hyperoperations — the {α}root analogue of
  // the inv_* log family: if a{α}b = c then c.<op>_root(b) = a, mirroring
  // c.i_<op>(a) = b.  E.g. (10{ω}15).aperiote_root(15) = 10 just like
  // (10{ω}15).i_aper(10) = 15.  The base map a ↦ a{α}b is monotone
  // nondecreasing (README rules 1-4), so the base is recovered by the same
  // integer bisection hyper_root uses at the finite levels: the smallest
  // base a with a{α}b ≥ c.  Beyond the representation budget the stored
  // value no longer encodes the base (y ≥ MSI anchors at the huge-argument
  // marker; the layer markers of the ω^ω+ levels are base-independent), so
  // the root returns the smallest base reproducing the stored value — the
  // same convention hyper_root documents for the finite levels.
  function ordinalHyperRoot(c, y, descriptor, options) {
    return dispatchInverse(c, y, null, descriptor, "root", options);
  }
  function defineHyperRoot(descriptor) {
    descriptor.rootNames.forEach(function (name) {
      P[name] = function (y, options) {
        return ordinalHyperRoot(this, y, descriptor, options);
      };
      Q[name] = function (x, y, options) {
        var rejected = inverseStaticTargetRejected(x, "root", options);
        if (rejected) return rejected;
        return new MetaNum(x)[name](y, options);
      };
    });
  }
  OPERATION_DESCRIPTORS.forEach(defineHyperRoot);

  // level ω, rule 3 with the fundamental sequence ω[y] = y:
  //   x{ω}y = x{ω[y]}y = x{y}y
  // (the final operand stays y — the unified limit rule n{λ}b = n{λ[b]}b)
  //   aperiote(3,0) = 3{0}3 = 9; aperiote(3,1) = 3{1}3 = 27;
  //   aperiote(3,2) = 3{2}3 = 3^^3 = 7625597484987; ...
  P.aperiote = P.aper = P.h10 = function (y) {
    // (the function the levels above this one are built on, so that they compose exactly)
    var direct = Q._plainOrdinal(this, new MetaNum(y), [0, 1]);
    return direct !== null ? direct : this.arrow(y)(y);
  };
  Q.aperiote = Q.aper = Q.h10 = function (x, y) {
    return new MetaNum(x).aperiote(y);
  };

  P.inv_aperiote = P.i_aper = P.i10 = function (z) {
    var x = this.clone();
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    if (x.array.length >= 2) {
      // For ordinal y: find ordinal marker and return y
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] > 0) {
          // This is an ordinal marker, return the ordinal y
          var result = x.clone();
          result.array.splice(i, 1);
          result.normalize();
          if (result.array.length <= 1) result.layer = 0;
          return result;
        }
      }
    }
    // For finite y: count the number of values in r0
    if (x.layer === 0 && x.array.length === 1) {
      var r0 = x.array[0];
      if (r0.length > 1) {
        // r0 = [base, v1, v2, ..., v_{y-1}]
        // y = r0.length
        return new MetaNum(r0.length);
      }
      return new MetaNum(1);
    }
    return null;
  };
  Q.inv_aperiote = Q.i_aper = Q.i10 = function (x, z) {
    return new MetaNum(x).inv_aperiote(z);
  };

  //calc level ω+1 x{ω+1}y, computed by the unified ordinal engine
  P.expande = P.expa = P.h11 = function (y) {
    var x = this.clone();
    y = new MetaNum(y);
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
    var base = x.aperiote(x);  // expande(x, 2) = x{x}x = x{ω}x
    if (y.eq(2)) return base.clone();
    // 1 < y < 2 follows the successor rule too: x{ω+1}y = x{ω} applied
    // floor(y) times to x^frac(y) (continuous with y=1 → x, y=2 → x{ω}x)
    return Q._hyperopFromOrdinal(x, y, [1, 1]);
  };
  Q.expande = Q.expa = Q.h11 = function (x, y) {
    return new MetaNum(x).expande(y);
  };

  P.inv_expande = P.i_expa = P.i11 = function (z) {
    var x = this.clone();
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    if (x.array.length >= 2) {
      // For ordinal y: find [1, 1, 1] marker and return y (the ordinal itself)
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length >= 3 && row[1] === 1 && row[2] === 1 && row[0] === 1) {
          // This is the ordinal marker, return the ordinal y
          var result = x.clone();
          result.array.splice(i, 1);
          result.normalize();
          if (result.array.length <= 1) result.layer = 0;
          return result;
        }
      }
      // For finite y: find [count, 0, 1] and return count + warmup.
      // warmup = number of iterate steps before V exceeded MSI, + 1:
      //   x > MSI → 1 ; x{ω}x > MSI → 2 ; x{ω}(x{ω}x) > MSI → 3 ; ...
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] > 0) {
          return new MetaNum(row[0] + hyperopWarmup(z, [0, 1]));
        }
      }
    }
    return null;
  };
  Q.inv_expande = Q.i_expa = Q.i11 = function (x, z) {
    return new MetaNum(x).inv_expande(z);
  };

  //calc level ω+2 x{ω+2}y, computed by the unified ordinal engine
  P.multiexpande = P.muea = P.h12 = function (y) {
    var x = this.clone();
    y = new MetaNum(y);
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
    var base = x.expande(x);  // multiexpande(x, 2)
    if (y.eq(2)) return base.clone();
    // 1 < y < 2 follows the successor rule (continuous with the integers)
    return Q._hyperopFromOrdinal(x, y, [2, 1]);
  };
  Q.multiexpande = Q.muea = Q.h12 = function (x, y) {
    return new MetaNum(x).multiexpande(y);
  };

  P.inv_multiexpande = P.i_muea = P.i12 = function (z) {
    var x = this.clone();
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    if (x.array.length >= 2) {
      // For ordinal y: find [1, 2, 1] marker and return y (the ordinal itself)
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length >= 3 && row[1] === 2 && row[2] === 1 && row[0] === 1) {
          // This is the ordinal marker, return the ordinal y
          var result = x.clone();
          result.array.splice(i, 1);
          result.normalize();
          if (result.array.length <= 1) result.layer = 0;
          return result;
        }
      }
      // For finite y: find [count, 1, 1] and return count + warmup
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length >= 3 && row[1] === 1 && row[2] === 1 && row[0] > 0) {
          return new MetaNum(row[0] + hyperopWarmup(z, [1, 1]));
        }
      }
    }
    return null;
  };
  Q.inv_multiexpande = Q.i_muea = Q.i12 = function (x, z) {
    return new MetaNum(x).inv_multiexpande(z);
  };

  //calc level ω+3 x{ω+3}y, computed by the unified ordinal engine
  P.powerexpande = P.poea = P.h13 = function (y) {
    var x = this.clone();
    y = new MetaNum(y);
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
    var base = x.multiexpande(x);  // powerexpande(x, 2)
    if (y.eq(2)) return base.clone();
    // 1 < y < 2 follows the successor rule (continuous with the integers)
    return Q._hyperopFromOrdinal(x, y, [3, 1]);
  };
  Q.powerexpande = Q.poea = Q.h13 = function (x, y) {
    return new MetaNum(x).powerexpande(y);
  };

  P.inv_powerexpande = P.i_poea = P.i13 = function (z) {
    var x = this.clone();
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    if (x.array.length >= 2) {
      // For ordinal y: find [1, 3, 1] marker and return y (the ordinal itself)
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length >= 3 && row[1] === 3 && row[2] === 1 && row[0] === 1) {
          // This is the ordinal marker, return the ordinal y
          var result = x.clone();
          result.array.splice(i, 1);
          result.normalize();
          if (result.array.length <= 1) result.layer = 0;
          return result;
        }
      }
      // For finite y: find [count, 2, 1] and return count + warmup
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length >= 3 && row[1] === 2 && row[2] === 1 && row[0] > 0) {
          return new MetaNum(row[0] + hyperopWarmup(z, [2, 1]));
        }
      }
    }
    return null;
  };
  Q.inv_powerexpande = Q.i_poea = Q.i13 = function (x, z) {
    return new MetaNum(x).inv_powerexpande(z);
  };

  // ---------------------------------------------------------------------------
  // Unified ordinal hyperoperation engine — README rules 1-4:
  //   rule 1: x{0}y = x*y
  //   rule 2: x{α}1 = x;  x{α}y = (x{α-1}) iterated (y-1) times from x
  //   rule 3: x{λ}y = x{λ[y]}y   (fundamental sequence at y)
  //   rule 4: operations compose right-to-left
  // y > MSI: x{α}y ≈ 10{α}y — y plus one row [1|α] (the count diagonalizes to
  // a single α-level marker, the supremum of count-limited iterations).
  // Swallowing: applying level β on top of row level γ — β > γ pushes [k|β],
  // β = γ adds to the top count, β < γ is swallowed (10{ω}10{ω+2}10 =
  // 10{ω+2}10).  Counts are capped at MSI.
  // ---------------------------------------------------------------------------

  var COEFF_BOUND = 100; // cascade bound: larger coefficients supremum-collapse

  function trimCoeffs(coeffs) {
    while (coeffs.length > 0 && (coeffs[coeffs.length - 1] || 0) === 0) coeffs.pop();
    return coeffs;
  }

  function coeffsHaveOmegaPart(coeffs) {
    for (var i = 1; i < coeffs.length; i++) if ((coeffs[i] || 0) !== 0) return true;
    return false;
  }

  // fundamental sequence of a limit ordinal at cardinal n:
  //   ω^p*cp + rest → ω^p*(cp-1) + ω^(p-1)*n   (p = smallest index ≥ 1 with cp > 0)
  function fsCoeffs(coeffs, n) {
    var r = trimCoeffs(coeffs.slice());
    var p = 1;
    while (p < r.length && (r[p] || 0) === 0) p++;
    if (p >= r.length) return r;
    r[p] = r[p] - 1;
    r[p - 1] = (r[p - 1] || 0) + n;
    return trimCoeffs(r);
  }

  // α-1 for successor α (c0 > 0)
  function succCoeffs(coeffs) {
    var r = coeffs.slice();
    r[0] = (r[0] || 0) - 1;
    return trimCoeffs(r);
  }

  function cmpCoeffsLevel(a, b) {
    var m = Math.max(a.length, b.length);
    for (var i = m - 1; i >= 0; i--) {
      var av = i < a.length ? (a[i] || 0) : 0;
      var bv = i < b.length ? (b[i] || 0) : 0;
      if (av !== bv) return av - bv;
    }
    return 0;
  }

  // ordinal level coefficients of an ordinal row [count, c0, c1, ..., cp]
  function rowToCoeffs(row) {
    return trimCoeffs(row.slice(1));
  }

  // Supremum-collapse of oversized coefficients: ω^k*c with c > COEFF_BOUND
  // behaves like ω^(k+1) (c is effectively unbounded); applied only when the
  // ordinal already has an ω-part so pure finite levels stay exact.
  function collapseCoeffs(coeffs) {
    var r = coeffs.slice();
    if (!coeffsHaveOmegaPart(r)) return trimCoeffs(r);
    var changed = true;
    while (changed) {
      changed = false;
      for (var i = 0; i < r.length; i++) {
        if ((r[i] || 0) > COEFF_BOUND) {
          r[i] = 0;
          while (r.length <= i + 1) r.push(0);
          r[i + 1] = (r[i + 1] || 0) + 1;
          changed = true;
        }
      }
    }
    return trimCoeffs(r);
  }

  // Apply k operations of ordinal level `beta` to V (right-to-left composition
  // with swallowing). beta normally carries an ω-part (finite levels go
  // through arrow()).
  Q._applyOrdinalRows = function (V, beta, k) {
    var x = V.clone();
    if (!(k >= 1)) return x.normalize();
    if (k > MAX_SAFE_INTEGER) k = MAX_SAFE_INTEGER;
    var bt = trimCoeffs((beta || []).slice());
    if (bt.length === 0 || !coeffsHaveOmegaPart(bt)) {
      // finite level (fallback path; the engine normally uses arrow here)
      var lev = Math.floor(bt.length ? bt[0] : 0);
      return x.arrow(lev)(x).normalize();
    }
    var idx = -1;
    for (var i = x.array.length - 1; i >= 1; i--) {
      var row = x.array[i];
      if (row && row.length >= 2 && (row[0] || 0) > 0) { idx = i; break; }
    }
    if (idx < 0) {
      // no ordinal rows yet: any ω-level sits above the finite r0 chain
      x.array.push([k].concat(bt));
    } else {
      var c = cmpCoeffsLevel(bt, rowToCoeffs(x.array[idx]));
      if (c > 0) {
        // Push the larger level; if this exceeds the row budget, normalize
        // keeps the base + the largest rows (the new row is never the one
        // dropped — it ranks among the largest)
        x.array.push([k].concat(bt));
      } else if (c === 0) {
        var cnt = (x.array[idx][0] || 0) + k;
        x.array[idx][0] = cnt > MAX_SAFE_INTEGER ? MAX_SAFE_INTEGER : cnt;
      }
      // c < 0: swallowed by the larger ordinal structure on the right
    }
    return x.normalize();
  };

  // issues.md truncation rule for ordinal expansions: when the expansion
  // reaches row capacity (maxRows-1 ordinal rows), the base defaults to [10]
  // and the first (smallest kept) ordinal row's count increments by 1 —
  // marking that the exact expansion was truncated to its largest ordinals.
  Q._applyExpansionTruncation = function (x) {
    if (x._counted) return x;
    x = x.normalize();
    var maxOrdinalRows = MetaNum.maxRows - 1;
    if (x.array.length >= 2 && x.array.length - 1 >= maxOrdinalRows) {
      x.array[0] = [10];
      x.array[1][0] = (x.array[1][0] || 0) + 1;
      if (x.array[1][0] > MAX_SAFE_INTEGER) x.array[1][0] = MAX_SAFE_INTEGER;
    }
    return x;
  };

  // ---------------------------------------------------------------------------
  // Compact "layer marker" values for levels at or above ω^ω (README L17).
  // layer L >= 1 with rows [count, a1..ap] (ord_i = ω^(p-1)·ap+…+a1) encodes
  //   10{ ω^ω^…((L-1) ω^'s)…^( Σ_i ω^(ord_i)·count_i + Σ_j ω^j·r_j ) }10
  // e.g. 10{ω^y}10 = L1 [[0],[1,y]];  10{ω^ω}10 = L1 [[0],[1,0,1]];
  //      10{ω^ω·y}10 = L1 [[0],[y,0,1]];  10{ω^(ω·y)}10 = L2 [[0],[y,1]];
  //      10{ω^(ω^y)}10 = L3 [[y]];  10{ω^ω^…^ω(y ω's)}10 = L_y [[0],[1,1]].
  // Markers are stored in STANDARD FORM (Q._standardizeLayerValue).
  // ---------------------------------------------------------------------------
  Q._layerMarker = function (r0, layer, rows) {
    var v = new MetaNum(0);
    v.array = [(r0 && r0.length) ? r0.slice() : [0]];
    for (var i = 0; i < (rows ? rows.length : 0); i++) {
      if (rows[i] && rows[i].length > 1) v.array.push(rows[i].slice());
    }
    v.layer = layer > 0 ? layer : 0;
    return Q._standardizeLayerValue(v);
  };

  // Standard form of a layer >= 1 value (README L17) — two ordinal-preserving
  // rewrites, applied until neither fires:
  //   (a) merge: a row [count, k] with finite k < maxCols folds into r0[k]
  //       (cube(10,3): [[10],[1,3],[1,0,1]] → [[10,0,0,1],[1,0,1]]).
  //   (b) de-layer: a bracket that is a finite ω-polynomial β (no row above ω)
  //       equals the layer-(L-1) value with the single row [1|β] (layer2
  //       [[5],[3,1]] → layer1 [[10],[1,5,3]] = 10{ω^(ω*3+5)}10).
  // Each de-layer lowers `layer`, so the loop terminates; the innermost base
  // is written as 10.
  function mergeFiniteRowsIntoR0(arr) {
    var r0 = arr[0];
    var keep = [];
    for (var i = 1; i < arr.length; i++) {
      var row = arr[i];
      if (row && row.length === 2 && row[1] >= 1 && row[1] < MetaNum.maxCols) {
        var k = row[1];
        while (r0.length <= k) r0.push(0);
        r0[k] += (row[0] || 0);
        continue;
      }
      keep.push(row);
    }
    arr.length = 1;
    for (var j = 0; j < keep.length; j++) arr.push(keep[j]);
  }

  // Layer marker WITHOUT the standard-form rewrites.  hardy's tower rule needs
  // the layer to track the input's 10^ levels one-for-one — the standard
  // de-layer ((b) above) would fold a finite-bracket marker (e.g. the
  // layer-2 [[3086.036,9×8]] of eee10) down one layer and change the number
  // the rule is about.  Same shape as _layerMarker, minus the rewrites.
  Q._rawLayerMarker = function (r0, layer, rows) {
    var v = new MetaNum(0);
    v.sign = 1;
    v.layer = layer > 0 ? layer : 0;
    v.array = [(r0 && r0.length) ? r0.slice() : [0]];
    for (var i = 0; i < (rows ? rows.length : 0); i++) {
      if (rows[i] && rows[i].length > 1) v.array.push(rows[i].slice());
    }
    return v;
  };


  Q._standardizeLayerValue = function (v) {
    if (!v || v.layer < 1) return v.normalize();
    var L = v.layer;
    var arr = [v.array[0].slice()];
    for (var i = 1; i < v.array.length; i++) arr.push(v.array[i].slice());
    mergeFiniteRowsIntoR0(arr);
    var deLayered = false;
    while (L >= 2 && arr.length === 1) {
      var poly = arr[0].slice();
      while (poly.length > 0 && poly[poly.length - 1] === 0) poly.pop();
      if (poly.length === 0) break;
      var row = [1].concat(poly);
      if (row.length > MetaNum.maxCols) break;      // row would not fit
      arr = [[0], row];
      L--;
      deLayered = true;
      mergeFiniteRowsIntoR0(arr);
    }
    // a de-layered tower writes the innermost base marker 10 (README convention);
    // caller-provided tail-CNF r0 keeps literal 0 (itap [[0,1],…], itmult [[c0],…])
    if (deLayered && (arr[0][0] || 0) === 0) arr[0][0] = 10;
    // literal 0 stays literal (维护者约定): an empty constant term is written
    // as 0, not rewritten to the base marker 10 — e.g. iteraperiate's
    // ω^ω+ω marker keeps r0 = [0, 1]
    v.array = arr;
    v.layer = L;
    return v.normalize();
  };

  // x{α}y when the operand y is itself an ordinal (or beyond MSI): the
  // iteration count is unrepresentable, so the engine convention applies —
  // "y plus one α-level marker row" (the supremum of the count-limited
  // iterations). `row` is the marker row of α at the given `layer`.
  Q._ordinalOperandOp = function (y, layer, row) {
    var v = y.clone();
    if (v.layer < layer) {
      if (v.array.length > 1) v.array = [[10]];
      v.layer = layer;
    }
    var bt = trimCoeffs((row || []).slice(1));
    var k = (row && row[0] > 0) ? row[0] : 1;
    if (bt.length === 0) return v.normalize();
    return Q._applyOrdinalRows(v, bt, k).normalize();
  };

  // x{α}z for a plain base 1 < x < 1e10, a plain operand z > 0 and a level α with an ω-part, from the
  // definition (README, "extended arrow operation"):
  //   x{α}h = x^h for h <= 1,   x{α+1}(n+h) = (x{α})^n (x^h),   x{λ}z = x{λ[z]}z for a limit λ
  // and between whole levels, as in arrow(), x{γ+f}z = x{γ+1}θ with θ = θ0 (z/θ0)^f and x{γ+1}θ0 = x{γ}z:
  // θ0 = 1 + log_x z, which is 2 for z = x. Like plainArrow it returns a double while the value is small and a MetaNum with
  // rows [count, level] after that; `rows` counts the rows that wait above this call.
  function plainOrdinal(t, x, level, z, rows) {
    // Small values of small bases are asked for again and again on the way down
    if (rows === 0) { smallResults = Object.create(null); ordinalSteps = 0; }
    var key = x < 3 && rows > 0 ? level.join() + "|" + z : null;
    if (key !== null && smallResults[key] !== undefined) return smallResults[key];
    var result = plainOrdinalValue(t, x, level.slice(), z, rows);
    if (key !== null && typeof result === "number") smallResults[key] = result;
    return result;
  }
  var smallResults = {}, ordinalSteps = 0;
  // n more applications of a level that is at least the highest one in v
  function countOnTop(v, n, level) {
    var last = v.array[v.array.length - 1];
    if (v.array.length > 1 && last.length === level.length + 1 && last.slice(1).join() === level.join()) last[0] = Math.min(last[0] + n, MAX_SAFE_INTEGER);
    else v.array.push([Math.min(n, MAX_SAFE_INTEGER)].concat(level));
    return v;
  }
  function plainOrdinalValue(t, x, level, z, rows) {
    var atLimit = [];
    for (;;) {
      if (z <= 1) return Math.pow(x, z);
      if (coeffsHaveFraction(level)) {
        var split = Q._resolveFracLevel(level, z);
        level = split.ord;
        if (split.frac > 0) {
          if (!coeffsHaveOmegaPart(level)) {
            var whole = level[0] || 0;
            if (whole < 1) {
              var product = t.arrow(whole + split.frac)(z);
              return isNumeric(product) ? product.toNumber() : product;
            }
            var from = 1 + operandAt(t, x, whole + 1, z);
            z = from * Math.pow(z / from, split.frac);
            level = [whole + 1];
            continue;
          }
          var above = level.slice();
          above[0] = (above[0] || 0) + 1;
          if (z <= x) {
            var start = 1 + Math.log(z) / Math.log(x);
            z = start * Math.pow(z / start, split.frac);
            level = above;
            continue;
          }
          // Past x, θ0 is just above 2. With one application taken off, x{γ+1}θ = x{γ}(x{γ+1}(θ-1)),
          // what is inside has to be at least z.
          var inside = plainOrdinal(t, x, above, 2 * Math.pow(z / 2, split.frac) - 1, rows + 1);
          if (typeof inside !== "number") {
            return countOnTop(inside, 1, level);
          }
          z = Math.max(z, inside);
          continue;
        }
      }
      if (!coeffsHaveOmegaPart(level)) {
        var finite = level[0] || 0;
        var low = finite > 0 && (finite >= MetaNum.maxCols || x < 3) ? plainArrow(t, x, finite, z, rows) : t.arrow(finite)(z);
        return typeof low !== "number" && isNumeric(low) ? low.toNumber() : low;
      }
      // (twice what the array holds: some of the waiting counts turn out to be for the same level)
      if (rows > 2 * MetaNum.maxRows) return new MetaNum(10);
      // A base just above 2 with ω³ or more at a height in the thousands: it does get large, by steps too
      // small to follow (this ran for minutes)
      if (++ordinalSteps > 20000 && x > 2) return new MetaNum(10);
      if (!(level[0] > 0)) {
        // Near base 2 the operand can come back unchanged after a whole ω^p; then every ω^p below does the same
        var p = 1;
        while (!(level[p] > 0)) p++;
        if (level[p] > 8 && z === atLimit[p]) level[p] = 8;
        atLimit.length = Math.min(atLimit.length, p);              // (that says nothing about the lower powers)
        for (var q = atLimit.length; q < p; q++) atLimit[q] = 0;
        for (q = 1; q < p; q++) atLimit[q] = 0;
        atLimit[p] = z;
        level = fsCoeffs(level, z);
        continue;
      }

      var n = Math.max(Math.ceil(z) - 2, 0), first = z, at = level.slice(), settled = false, value;
      z = Number((z - n).toPrecision(15));
      while (at[0] > 0 && z > 1 && z <= 2 && !settled) {
        var next = Math.pow(x, Number((z - 1).toPrecision(15)));
        if (next === z || next === 1) settled = true;            // the same at every level below
        else at[0]--;
        z = next;
      }
      if (settled || z <= 1) value = Math.pow(x, z);
      else if (n > 0) value = plainOrdinal(t, x, at, z, rows + 1);
      else { level = at; continue; }
      if (n === 0) return value;
      var below = succCoeffs(level);
      for (; n > 1 && typeof value === "number"; n--) {
        value = nearWhole(value);
        var up = plainOrdinal(t, x, below, value, rows + 1);
        if (typeof up === "number" && up <= value) return value;       // settled
        value = up;
      }
      if (typeof value !== "number") {
        return countOnTop(value, n, below);
      }
      z = nearWhole(value);
      // x{α}2 = x{α-1}x repeats itself down to the last few levels above the limit
      if (settled && z === first) below[0] = Math.min(below[0] || 0, level[0] - at[0] + 2);
      level = below;
    }
  }
  // w with x{level}w = z for a finite level and a plain z > 1
  function operandAt(t, x, level, z) {
    if (z <= x) return Math.log(z) / Math.log(x);
    var lo = 1, hi = 2, v;
    // a base below 2 may never get there; more height changes nothing then
    while (hi < 1000 && typeof (v = plainArrow(t, x, level, hi, 0)) === "number" && v < z) { lo = hi; hi *= 2; }
    for (var i = 0; i < 50 && hi - lo > 1e-15 * hi; i++) {
      var mid = (lo + hi) / 2;
      v = plainArrow(t, x, level, mid, 0);
      if (typeof v === "number" && v < z) lo = mid; else hi = mid;
    }
    return hi;
  }

  // x{α}y for a level α below ω^ω where x or y has a layer (is past 10{ω^ω}10): the larger of the two,
  // at this precision. Null for operands without one.
  function layeredOperand(x, y) {
    if (x.sign < 0 && !x.isNaN() && !isZeroFast(x)) return MetaNum.NaN.clone();       // as arrow() from level 2 up
    if (x.layer === 0 && y.layer === 0 || x.isNaN() || y.isNaN() || x.sign < 0 || y.sign < 0) return null;
    if (y.lte(MetaNum.ONE)) return x.pow(y);
    if (x.lte(MetaNum.ONE)) return x.eq(MetaNum.ONE) ? MetaNum.ONE.clone() : null;
    return x.max(y);
  }

  // The same as a MetaNum, or null for operands the function above does not cover
  Q._plainOrdinal = function (x, y, coeffs) {
    if (!isNumeric(x) || x.sign !== 1 || !isNumeric(y) || (y.sign !== 1 && y.sign !== 2)) return null;
    var xv = x.toNumber(), yv = y.toNumber(), level = trimCoeffs(coeffs.slice());
    if (!(xv > 1 && xv < 1e10 && yv > 0) || !coeffsHaveOmegaPart(level)) return null;
    var v = plainOrdinal(x, xv, level, yv, 0);
    if (typeof v === "number") return new MetaNum(v);
    // Too many rows: the largest are kept over [10], the lowest of them counting one more for the rest
    var most = MetaNum.maxRows - 1, r = v.clone();
    if (r.array.length - 1 >= most) {
      r.array = [[10]].concat(r.array.slice(r.array.length - most));
      r.array[1][0] = Math.min(r.array[1][0] + 1, MAX_SAFE_INTEGER);
    }
    r = r.normalize();
    r._counted = true;                          // the lowest row already stands for the dropped ones
    return r;
  };

  Q._ordinalHyperop = function (x, y, coeffs, depth) {
    if (depth === undefined) {
      var tower = layeredOperand(new MetaNum(x), new MetaNum(y));
      if (tower !== null) return tower;
      var direct = Q._plainOrdinal(new MetaNum(x), new MetaNum(y), coeffs || []);
      if (direct !== null) return direct;
    }
    x = new MetaNum(x);
    y = new MetaNum(y);
    if (depth === undefined) depth = 0;
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (y.sign === -1 || y.sign === -2) return MetaNum.NaN.clone();
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
    var cf = collapseCoeffs(trimCoeffs((coeffs || []).slice()));
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();
    if (cf.length === 0) return x.mul(y); // rule 1: x{0}y = x*y
    // B2-a: base-2 collapse on the diagonal y=2 only — n{λ}b = n{λ[b]}b
    // keeps the operand b, so b=2 stays 2 all the way down and the cascade
    // bottoms out at 2{...}2 = 2{2}2 = 4 (see _hyperopFromOrdinal).  y > 2
    // grows normally (2{ω}3 = 2{3}3 = 65536).
    if (x.eq(2) && y.eq(2) && coeffsHaveOmegaPart(cf)) return new MetaNum(4);

    if (!coeffsHaveOmegaPart(cf)) {
      // finite level: arrow() handles both small and huge operands
      return x.arrow(cf[0] || 0)(y);
    }

    var yCnt = metaFiniteCount(y);
    if (!(yCnt <= MAX_SAFE_INTEGER)) {
      // y beyond MSI (or ordinal): x{α}y ≈ 10{α}y = y + one α-row, with α as it is: one row holds any coefficient
      // (10{ω+152}(10{ω+152}3) went on the collapsed level, ω·2)
      var whole = trimCoeffs((coeffs || []).slice());
      return Q._applyOrdinalRows(y, whole.every(function (c) { return (c || 0) % 1 === 0 && (c || 0) <= MAX_SAFE_INTEGER; }) ? whole : cf, 1);
    }
    if (depth > 2000) {
      // cascade budget exhausted: approximate residual level with one row
      return Q._applyOrdinalRows(x.max(y), cf, 1);
    }
    if ((cf[0] || 0) > 0) {
      // successor: x{α}y = iterate x{α-1} from x, y-1 times
      return Q._iterateOrdinal(x, succCoeffs(cf), x.clone(), yCnt - 1, depth);
    }
    // limit ordinal: fundamental sequence at y
    // A fundamental sequence whose cardinal is cascade-unrepresentable would
    // need ~y distinct ordinal levels — more rows than the array can hold.
    // Collapsing to the level λ itself froze the result (h20(x,101) =
    // h20(x,1e6) = x+[1|λ], independent of y).  Instead store the FS level
    // λ[y] as ONE row — the exact convention the y ≤ COEFF_BOUND cascade
    // path produces ([1|ω+y] for ω*2, [1|ω*y] for ω^2, …) — so the result
    // keeps growing with y all the way to MSI.  λ = ω is excluded: ω[y] = y
    // is a finite level the rule-3 path below evaluates exactly.
    var aboveOmega = (cf[1] || 0) > 1;
    for (var mi = 2; mi < cf.length; mi++) if ((cf[mi] || 0) > 0) aboveOmega = true;
    var hugeFs = yCnt > COEFF_BOUND && aboveOmega;
    if (hugeFs) return Q._applyOrdinalRows(x.max(y), fsCoeffs(cf, Math.floor(yCnt)), 1);
    // rule 3: x{λ}y = x{λ[y]}y — the operand stays y (README: n{λ}b = n{λ[b]}b)
    var nxt = fsCoeffs(cf, yCnt);
    if (coeffsHaveFraction(nxt)) {
      // a fractional FS index leaves the fraction in the coefficients; they
      // resolve against the OPERAND y — the machinery _hyperopFromOrdinalRaw
      // owns (recursive fsCoeffs on a fractional coefficient would corrupt
      // the CNF, so hand the case over instead of recursing here)
      return Q._hyperopFromOrdinalRaw(x, y, nxt, true);
    }
    return Q._ordinalHyperop(x, y, nxt, depth + 1);
  };

  Q._iterateOrdinal = function (x, beta, V0, iters, depth) {
    var V = V0.clone();
    var i = 0;
    var guard = 0;
    // a fractional argument (yCnt - 1) still means a whole number of
    // applications, and the rows must carry INTEGER counts — ceil keeps the
    // step consistent with the expanded path (count = ceil(y)-2)
    var total = Math.ceil(iters);
    while (i < total) {
      if (++guard > 200) return Q._applyOrdinalRows(V, beta, total - i);
      var vCnt = metaFiniteCount(V);
      if (!(vCnt <= MAX_SAFE_INTEGER)) {
        // V is huge: every further application adds one β-row → fast-forward
        return Q._applyOrdinalRows(V, beta, total - i);
      }
      V = Q._ordinalHyperop(x, V, beta, (depth || 0) + 1);
      i++;
    }
    return V;
  };

  // Helper: generic hyperoperation from ordinal level.  coeffs are the CNF
  // coefficients [c0..ck] (ordinal = ω^k*ck+…+ω*c1+c0).  Two paths: small
  // finite operands in [3, MSI] use the legacy enumeration (one row per ordinal
  // below α, count = y-2); everything else the unified engine (rules 1-4).
  Q._hyperopFromOrdinalRaw = function (x, y, coeffs, skipFrac) {
    x = new MetaNum(x);
    y = new MetaNum(y);
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (y.sign === -1 || y.sign === -2) return MetaNum.NaN.clone();
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();

    var cf0 = trimCoeffs((coeffs || []).slice());
    if (cf0.length === 0) return x.mul(y); // rule 1: x{0}y = x*y
    // B2-a: on the base-2 DIAGONAL y=2 every infinite level collapses
    // (n{λ}b = n{λ[b]}b keeps the operand 2; 2{...}2 = 2{2}2 = 4). Finite
    // levels are excluded, and y > 2 grows normally (2{ω}3 = 2{3}3).
    if (x.eq(2) && y.eq(2) && coeffsHaveOmegaPart(cf0)) return new MetaNum(4);
    // Fractional level coefficients come from a fundamental sequence taken at a
    // non-integer operand b.  On the FS diagonal ω reads as b, so
    // ω^k·(c+f) = ω^k·c + ω^(k-1)·(b·f) — resolve top-down until only the
    // constant term can still be fractional, then raise it to a fractional
    // argument one level up:
    // x{γ+f}b = x{γ+1}(2·(b/2)^f)  (10{ω*2}2.1 = 10{ω+3}2*(2.1/2)^0.1).
    if (coeffsHaveFraction(cf0)) {
      var ynf = y.toNumber();
      if (isFinite(ynf) && ynf >= 2) {
        var rs = Q._resolveFracLevel(cf0, ynf);
        if (rs.frac > 0) {
          var up = rs.ord.slice();
          while (up.length < 1) up.push(0);
          up[0] = (up[0] || 0) + 1;
          var argF = 2 * Math.pow(ynf / 2, rs.frac);
          return Q._hyperopFromOrdinal(x, new MetaNum(argF), trimCoeffs(up));
        }
        cf0 = rs.ord;
      } else {
        // operand not a plain number (huge/ordinal): the fraction is below
        // the representable scale — keep the integer part of every coefficient
        for (var fi = 0; fi < cf0.length; fi++) cf0[fi] = Math.floor(cf0[fi] || 0);
        cf0 = trimCoeffs(cf0);
      }
    }
    // Non-integer argument at ordinal levels (issues.md addition 3):
    //   successor level α (c0 > 0):  x{α}(m+f) = x{α-1} applied m times to x^f
    //     (e.g. expa(10,2.1) = 10{ω+1}2.1 = 10{ω}10{ω}(10^0.1); continuous at
    //     the integers since x^0 = 1 and x{α-1}1 = x)
    //   limit level λ (c0 = 0): fundamental sequence at m = floor(y)
    var yFracNum = y.toNumber();
    if (!y.isint() && y.gt(MetaNum.ONE) && y.array.length === 1 && isFinite(yFracNum)) {
      // Finite levels delegate to arrow()'s own fractional-argument machinery
      if (!coeffsHaveOmegaPart(cf0)) return x.arrow(cf0[0])(y);
      // ω level: match P.aperiote exactly (x{ω}y = x.arrow(y)(x)), so the
      // successor rule composes as expa(10,2.1) = 10{ω}10{ω}(10^0.1)
      if (cf0.length === 2 && cf0[1] === 1 && !(cf0[0] > 0)) return x.aperiote(y);
      var ym = Math.floor(yFracNum);
      // toPrecision(15) strips double-rounding noise in y - floor(y)
      // (2.1 - 2 = 0.10000000000000009), so x^frac(y) reproduces x.pow(0.1)
      // exactly and composition identities stay stable across paths
      var yf = new MetaNum(Number((yFracNum - ym).toPrecision(15)));
      if ((cf0[0] || 0) > 0) {
        var xnfS = x.toNumber();
        var xOkS = isFinite(xnfS) && xnfS >= 3 && xnfS <= MAX_SAFE_INTEGER;
        // α-1 ≥ ω*2 only: for the ω+1/ω+2/ω+3 levels the applications after the
        // first still have an operand inside MSI, so the engine evaluates them by
        // the definition (10{ω}(10{ω}(10^0.1))) and that identity is exact.
        var pred = succCoeffs(cf0);
        var bigLevel = (pred[1] || 0) >= 2;
        for (var bi = 2; bi < pred.length; bi++) if ((pred[bi] || 0) > 0) bigLevel = true;
        if (xOkS && bigLevel && ym <= 100000) {
          // Successor rule in the EXPANDED form (the generator the integer
          // arguments use): the α-1 row carries the m applications as the
          // integer count ceil(y)-2 = m-1, and the fraction lives in the cascade
          // depth — the first FS starts at the fractional value x^f
          // (x{α}(m+f) = x{α-1}^m(x^f), as 10{3}2.1 starts from 10^0.1).  Any
          // leftover fraction lands in array[0][0].
          return Q._expandedHyperop(x, new MetaNum(ym + 1), cf0,
            Math.pow(xnfS, Number((yFracNum - ym).toPrecision(15))));
        }
        if (ym <= 100000) {
          // successor rule: x{α}(m+f) = x{α-1} applied m times to x^f
          var succ = cf0.slice();
          succ[0] = succ[0] - 1;
          succ = trimCoeffs(succ);
          var v = x.pow(yf);
          for (var it = 0; it < ym; it++) v = Q._hyperopFromOrdinalRaw(x, v, succ, true);
          return v;
        }
        // Successor level with an iteration count beyond direct evaluation:
        // successors have no fundamental sequence, so fall through to the
        // engine's huge-y supremum convention (y + one α-row marker)
        return Q._ordinalHyperop(x, y, cf0);
      }
      if (ym >= 1) {
        // Limit level: rule 3 with the FULL (fractional) index, and the
        // operand STAYS y — λ[y] can carry fractional coefficients
        // (10{ω*2}2.1 = 10{ω+2.1}2.1), resolved by the fractional-level rule
        // above against the operand, so the fraction is never dropped.
        // Nested (skipFrac) the index is floored, else every application would
        // take another fractional FS and recurse forever.
        var fsIdx = skipFrac ? Math.floor(yFracNum) : yFracNum;
        return Q._hyperopFromOrdinalRaw(x, y, fsCoeffs(cf0, fsIdx), skipFrac);
      }
    }
    var cf = cf0;
    var deg = 0;
    for (var di = 1; di < cf.length; di++) if ((cf[di] || 0) !== 0) deg = di;
    if (deg >= 1 && x.array.length === 1 && x.layer === 0
        && y.array.length === 1 && y.layer === 0) {
      var xC = metaFiniteCount(x), yC = metaFiniteCount(y);
      // Finite operands in [3, MSI] always take the EXPANDED cascade form — a
      // limit operation keeps its fundamental-sequence rows all the way up to
      // MSI (100 < y ≤ MSI included), truncated to the largest maxRows-1 rows.
      if (xC >= 3 && xC <= MAX_SAFE_INTEGER && yC >= 3 && yC <= MAX_SAFE_INTEGER) {
        return Q._expandedHyperop(x, y, cf);
      }
    }
    return Q._ordinalHyperop(x, y, cf);
  };

  // Public entry point of the ordinal-level hyperoperations.  The expansion is
  // exact while it fits the array budget; once the rule-1..4 cascade overflows
  // maxRows the issues.md truncation rule applies (keep the largest maxRows-1
  // ordinal rows sorted ascending, array[1][0] += 1 as the truncation marker,
  // array[0] = [10]) — the same convention arrow() and BEAF already use.
  Q._hyperopFromOrdinal = function (x, y, coeffs) {
    var tower = layeredOperand(new MetaNum(x), new MetaNum(y));
    if (tower !== null) return tower;
    var direct = Q._plainOrdinal(new MetaNum(x), new MetaNum(y), coeffs);
    if (direct !== null) return direct;
    var r = Q._hyperopFromOrdinalRaw(x, y, coeffs);
    if (r && r._ordTrunc) {
      delete r._ordTrunc;
      r = Q._applyExpansionTruncation(r);
    }
    return r;
  };

  // ---------------------------------------------------------------------------
  // Expanded (cascade) form of x{α}y for FINITE operands in [3, MSI] — README
  // rules 1-4 row by row.  Rows are generated TOP-DOWN (a huge fundamental
  // sequence costs nothing; the budget keeps the LARGEST rows):
  //   successor α = β+m:  x{α}y = x{β+m-1}^(y-2)(x{β+m-1}x) — only the top row
  //     follows y, every row below carries x-2 (h13(10,20) → [8,0,1],[8,1,1],[18,2,1]).
  //   limit α:  rule 3 keeps the OPERAND y (n{λ}b = n{λ[b]}b), so every
  //     fundamental sequence before the first successor expansion is taken at
  //     y, and the first successor row follows y too; once a successor
  //     expansion has fired, rule 2 bottoms at x and every row below carries
  //     x-2 with its fundamental sequences at x.
  //     (10{ω*2}3 = 10{ω+3}3 → [1|ω+2],[8|ω+1],[8|ω], base 10{10}10.)
  // Only array[0][0] may be non-integer (same contract as arrow()); a fractional
  // argument enters as the outer count ceil(y)-2, the fractional start value x^f
  // of the first fundamental sequence (`fsOpd`), or a leftover constant term
  // carried into the base's finite level index (`.baseIdx`).
  // ---------------------------------------------------------------------------
  Q._cascadeRows = function (xn, cf, yn, budget, fsOpd) {
    var rows = [];
    if (!(budget >= 1)) return rows;
    var cfs = trimCoeffs((cf || []).slice());
    var opd = Math.min(yn, MAX_SAFE_INTEGER);
    var first = true;                 // the FIRST successor row follows y
    var fracOpd = (fsOpd === undefined) ? null : fsOpd;
    var baseIdx = xn;
    var fracRem = 0;                    // fractional constant carried to the base
    var guard = 0;
    while (rows.length < budget && guard++ < 10000) {
      if (!coeffsHaveOmegaPart(cfs)) break;             // finite level: no row
      if ((cfs[0] || 0) > 0) {
        var mRaw = cfs[0];
        var m = Math.floor(mRaw);
        // a fractional constant term is not a valid CNF coefficient: keep the
        // integer part as rows and carry the remainder to the base
        var mFr = Number((mRaw - m).toPrecision(15));
        if (mFr > 1e-9) fracRem = mFr;
        var beta = trimCoeffs(cfs.slice());
        beta[0] = 0;
        beta = trimCoeffs(beta);
        var steps = Math.min(m, budget - rows.length + 1);
        for (var s = 0; s < steps; s++) {
          var j = m - 1 - s;                            // rows β+m-1 … β
          var cnt = (first ? opd : xn) - 2;
          first = false;
          if (cnt < 1) continue;                        // no application to record
          if (cnt > MAX_SAFE_INTEGER) cnt = MAX_SAFE_INTEGER;
          var ord = beta.slice();
          if (j > 0) ord[0] = (ord[0] || 0) + j;        // β + j
          ord = trimCoeffs(ord);
          if (!coeffsHaveOmegaPart(ord)) continue;      // finite: lives in r0
          var row = [snapInt(cnt)];
          for (var oi = 0; oi < ord.length; oi++) row.push(snapInt(ord[oi]));
          rows.push(row);
        }
        cfs = beta;                                     // continue below β
        opd = Math.min(xn, MAX_SAFE_INTEGER);           // everything below the top
        continue;                                       // row is base-operand
      }
      // limit: fundamental sequence at the current operand (rule 3).  Before
      // the first successor expansion the operand is still the ORIGINAL y
      // (n{λ}b = n{λ[b]}b), so every fundamental sequence here is taken at y;
      // afterwards rule 2 has bottomed at x and the index is x (or the
      // fractional start value x^f on the fractional-argument path).
      var idx = (fracOpd !== null) ? fracOpd : opd;
      fracOpd = null;
      baseIdx = idx;
      var nxt = fsCoeffs(cfs, idx);
      if (coeffsHaveFraction(nxt)) {
        // a fractional index makes the coefficients fractional (ω^k·(c+f)) —
        // resolve them against the index (the operand of this application)
        // so every row coefficient stays an integer, carrying the leftover
        // constant fraction into the base
        var rs2 = Q._resolveFracLevel(nxt, idx);
        cfs = rs2.ord;
        if (rs2.frac > 0) fracRem = rs2.frac;
      } else {
        cfs = trimCoeffs(nxt);
      }
      // the operand only drops to x once a successor expansion has fired
      if (!first) opd = Math.min(xn, MAX_SAFE_INTEGER);
    }
    rows.baseIdx = baseIdx + fracRem;                   // descending by ordinal
    return rows;
  };

  Q._expandedHyperop = function (x, y, cf, fsOpd) {
    var maxRows = MetaNum.maxRows;
    var xn = Math.floor(metaFiniteCount(x));
    // ceil: the outer count must stay an integer (only array[0][0] may be
    // fractional), so the m applications of x{α}(m+f) give ceil(y)-2 = m-1
    var yn = Math.ceil(metaFiniteCount(y));
    var budget = maxRows - 1;                           // ordinal rows the array holds
    var desc = Q._cascadeRows(xn, cf, yn, budget + 1, fsOpd); // +1 detects truncation
    var truncated = desc.length > budget;
    if (truncated) desc = desc.slice(0, budget);   // keep the LARGEST rows
    var rows = desc.reverse();                          // ascending
    // base r0 = x{idx}x (rule 3 at the ω level: x{ω}x = x{x}x) — the finite part;
    // idx is the operand of the descent that bottoms out, i.e. the fractional
    // start value x^f when the cascade came from the fractional successor rule
    var baseIdx = (desc.baseIdx === undefined) ? xn : desc.baseIdx;
    // arrow() evaluates fractional levels too (10{10.2589}10 ≠ 10{10}10), so the
    // carried fraction survives into the base
    var baseResult = x.arrow(Math.max(baseIdx, 3))(x);
    var result = baseResult.clone();
    // the seed x{idx}x may itself carry ordinal rows (e.g. expande(1187,3)'s seed
    // 1187{1187}1187 truncates to [10] + 19 rows): carry them into the result
    // instead of discarding them — the cascade rows stack ON TOP of the seed's
    // rows, then the budget truncation keeps the LARGEST rows with the
    // first-kept count +1 marker.
    var baseRows = [];
    for (var br = 1; br < baseResult.array.length; br++) {
      var brow = baseResult.array[br];
      if (brow && brow.length >= 2 && (brow[0] || 0) > 0) baseRows.push(brow.slice());
    }
    var merged = baseRows.concat(rows);
    if (truncated || merged.length > budget) {
      result.array = [[10]];
      merged = merged.slice(merged.length - budget);      // keep the LARGEST rows
      merged[0][0] = (merged[0][0] || 0) + 1;             // truncation marker
      if (merged[0][0] > MAX_SAFE_INTEGER) merged[0][0] = MAX_SAFE_INTEGER;
    } else {
      result.array = [baseResult.array[0].slice()];
    }
    for (var i = 0; i < merged.length; i++) result.array.push(merged[i]);
    result.layer = 0;
    return result.normalize();
  };

  // Floating-point residue: 2.1e-12 left where the exact value is an integer.
  // Only array[0][0] may be fractional, so snap everything else.
  function snapInt(v) {
    if (!isFinite(v)) return v;
    var r = Math.round(v);
    return Math.abs(v - r) < 1e-9 ? r : v;
  }

  // Does any entry outside array[0][0] carry a fractional part?
  function hasFractionOutsideR00(v) {
    if (!v || !v.array) return false;
    for (var i = 0; i < v.array.length; i++) {
      var row = v.array[i];
      for (var j = 0; j < row.length; j++) {
        if (i === 0 && j === 0) continue;
        var c = row[j];
        if (typeof c === "number" && isFinite(c) && c !== Math.floor(c)) return true;
      }
    }
    return false;
  }

  // Any coefficient with a non-zero fractional part?
  function coeffsHaveFraction(coeffs) {
    for (var i = 0; i < coeffs.length; i++) {
      var c = coeffs[i] || 0;
      if (c !== Math.floor(c)) return true;
    }
    return false;
  }

  // Resolve fractional CNF coefficients against the base x (see the comment in
  // _hyperopFromOrdinalRaw): ω^(k)·(c+f) = ω^(k)·c + ω^(k-1)·(x·f) top-down.
  // Returns the integer level plus the fractional part left in the constant term.
  Q._resolveFracLevel = function (cf, xn) {
    var r = trimCoeffs((cf || []).slice());
    for (var k = r.length - 1; k >= 1; k--) {
      var c = r[k] || 0;
      var fl = Math.floor(c);
      var fr = Number((c - fl).toPrecision(15));
      if (fr > 1e-9) {
        r[k] = fl;
        r[k - 1] = (r[k - 1] || 0) + xn * fr;
      } else {
        r[k] = fl; // below the cutoff: drop the rounding noise, as for r[0] below
      }
    }
    var c0 = r[0] || 0;
    var fl0 = Math.floor(c0);
    var fr0 = Number((c0 - fl0).toPrecision(15));
    if (!(fr0 > 1e-9)) fr0 = 0;
    r[0] = fl0;
    return { ord: trimCoeffs(r), frac: fr0 };
  };

  // Helper: number of leading iterate applications (of level `beta`) starting
  // from x before the running value exceeds MSI, plus 1. This is the offset j
  // such that op(x, y) = ... [y-j | beta] ..., used by the inverse operators to
  // recover y from the count row.
  function hyperopWarmup(x, beta) {
    var V = new MetaNum(x);
    var steps = 0;
    while (steps < 4) {
      if (!(metaFiniteCount(V) <= MAX_SAFE_INTEGER)) break;
      V = Q._ordinalHyperop(x, V, beta);
      steps++;
    }
    return steps + 1;
  }

  // Inverse of a LIMIT level taken through the expanded cascade: under the
  // unified limit rule x{λ}y = x{λ[y]}y the rows depend on y through BOTH the
  // fundamental sequence and the first successor count, so instead of reading
  // a count row we search the (monotone) forward map.
  Q._invExpandedLimit = function (base, value, coeffs) {
    // y=2 sits BELOW the bisection range and is a distinct value under the
    // unified limit rule (10{ω*2}2 = 10{ω+1}10 < 10{ω*2}3), so probe it first
    var v2 = Q._expandedHyperop(base, MetaNum.TWO, coeffs);
    if (value.lt(v2)) return base.clone();
    if (value.eq(v2)) return new MetaNum(2);
    var lo = 3, hi = MAX_SAFE_INTEGER, best = 0;
    var v3 = Q._expandedHyperop(base, new MetaNum(3), coeffs);
    if (value.lt(v3)) return base.clone();
    while (lo <= hi) {
      var mid = lo + Math.floor((hi - lo) / 2);
      if (Q._expandedHyperop(base, new MetaNum(mid), coeffs).lte(value)) {
        best = mid; lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (best === 0) return base.clone();
    var vb = Q._expandedHyperop(base, new MetaNum(best), coeffs);
    // #41: nearest-y — 无精确命中时同样返回 best（二分已维护"最大满足
    // forward(best) ≤ value 的整数 best"，天然单调不减），而非恒为 base
    // 使结果变平。精确命中场景仍返回 best。
    return new MetaNum(best);
  };

  // Helper: generic inverse hyperoperation from ordinal level.
  // Forward paths and the rows they leave:
  //   - small x ∈ [3, MSI] & small y (enumeration path): rows for each ordinal
  //     below α, each with count = y-2 → inverse: top row count + 2
  //   - x > MSI or x = 2 (engine path), small y: count row [c | β] where β is
  //     α-1 (successor) → y = c + warmup(z, β)  (warmup: 1 if z > MSI, else 2/3)
  //   - huge/ordinal y (engine path): marker row [1 | α] → strip and return
  //     the remainder as y
  Q._invHyperopFromOrdinal = function (x, z, coeffs) {
    x = new MetaNum(x);
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    if (x.array.length <= 1) return null;

    var cf = trimCoeffs((coeffs || []).slice());

    // marker row [1 | α] (huge/ordinal y): return the remainder as y
    for (var i = x.array.length - 1; i >= 1; i--) {
      var row = x.array[i];
      if (row && row.length >= 2 && row[0] === 1) {
        var lv = rowToCoeffs(row);
        if (cf.length > 0 && cmpCoeffsLevel(lv, cf) === 0) {
          var result = x.clone();
          result.array.splice(i, 1);
          result.normalize();
          if (result.array.length <= 1) result.layer = 0;
          return result;
        }
        // #41: 泛化 limit 层 marker 识别 — hugeFs 族的 [1 | λ[y]] 行。
        // aperionate（cf = [0,0,1]，ω² 层）的 hugeFs 写入 [1 | ω·k] 行，
        // 其中 k = floor(y)。该形态的 remainder 是底数而非 y，故直接返回 k
        // 作为高度估计，而不是剥行后返回 remainder。结果带 _hugeFs 标记，
        // 供 tryStructuralInverse 识别并跳过代入验证（代入验证对 hugeFs
        // 不适用：底数不同必然失败）。
        // 仅对最后一行（最高层）且 k > COEFF_BOUND 生效：hugeFs 仅在
        // yCnt > COEFF_BOUND 时启用，小 k 的 [1,0,k] 行是普通 CNF 行或
        // 分数 y 的中间形态，不是 hugeFs 标记。
        if (i === x.array.length - 1 &&
            cf.length > 0 && (cf[0] || 0) === 0 &&
            row.length === 3 && row[1] === 0 &&
            Number.isInteger(row[2]) && row[2] > COEFF_BOUND) {
          var hugeFsResult = new MetaNum(row[2]);
          hugeFsResult._hugeFs = true;
          return hugeFsResult;
        }
      }
    }
    if (cf.length === 0) return null;

    // expanded cascade path (base z is a small finite number ≥ 3): the forward
    // operation wrote the rule-1..4 cascade rows.
    //   successor α: the row at α-1 carries exactly y-2 applications → +2
    //   limit α: y appears in the fundamental-sequence rows AND the first
    //     successor count, so it is recovered from the forward map
    var zC = metaFiniteCount(z);
    if (z.array.length === 1 && z.layer === 0 && zC >= 3 && zC <= MAX_SAFE_INTEGER) {
      if ((cf[0] || 0) > 0) {
        var pred = succCoeffs(cf);
        var predRow = null;
        for (var pi = x.array.length - 1; pi >= 1; pi--) {
          var prow = x.array[pi];
          if (prow && prow.length >= 2 && (prow[0] || 0) > 0 &&
              cmpCoeffsLevel(rowToCoeffs(prow), pred) === 0) { predRow = prow; break; }
        }
        if (predRow) return new MetaNum((predRow[0] || 0) + 2);
        var lastRow = x.array[x.array.length - 1];
        if (lastRow && lastRow.length >= 2 && (lastRow[0] || 0) > 0) {
          return new MetaNum((lastRow[0] || 0) + 2);
        }
        return null;
      }
      return Q._invExpandedLimit(z, x, cf);
    }

    // engine path: count row [c | β] with β = α-1 (successor α only)
    var below = null;
    if ((cf[0] || 0) > 0) below = succCoeffs(cf);
    if (below && coeffsHaveOmegaPart(below)) {
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row && row.length >= 2 && (row[0] || 0) > 0) {
          if (cmpCoeffsLevel(rowToCoeffs(row), below) === 0) {
            return new MetaNum((row[0] || 0) + hyperopWarmup(z, below));
          }
        }
      }
    }
    return null;
  };

  // ---------------------------------------------------------------------------
  // Hyperoperations from ω*2 up to ω^4, all generated from ordinal level (CNF).
  //   coeffs = [c0, c1, c2, ..., ck] where ordinal = Σ ω^i * ci
  // ---------------------------------------------------------------------------

  // aperioexpande = ω*2  →  coeffs [0,2]
  P.aperioexpande = P.apea = P.h20 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,2]);
  };
  Q.aperioexpande = Q.apea = Q.h20 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,2]);
  };
  P.inv_aperioexpande = P.i_apea = P.i20 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,2]);
  };
  Q.inv_aperioexpande = Q.i_apea = Q.i20 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,2]);
  };

  // explode = ω*2 + 1  →  coeffs [1,2]
  P.explode = P.expl = P.h21 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [1,2]);
  };
  Q.explode = Q.expl = Q.h21 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [1,2]);
  };
  P.inv_explode = P.i_expl = P.i21 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [1,2]);
  };
  Q.inv_explode = Q.i_expl = Q.i21 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [1,2]);
  };

  // multiexplode = ω*2 + 2  →  coeffs [2,2]
  P.multiexplode = P.muel = P.h22 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [2,2]);
  };
  Q.multiexplode = Q.muel = Q.h22 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [2,2]);
  };
  P.inv_multiexplode = P.i_muel = P.i22 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [2,2]);
  };
  Q.inv_multiexplode = Q.i_muel = Q.i22 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [2,2]);
  };

  // aperioexplode = ω*3  →  coeffs [0,3]
  P.aperioexplode = P.apel = P.h30 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,3]);
  };
  Q.aperioexplode = Q.apel = Q.h30 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,3]);
  };
  P.inv_aperioexplode = P.i_apel = P.i30 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,3]);
  };
  Q.inv_aperioexplode = Q.i_apel = Q.i30 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,3]);
  };

  // detonate = ω*3 + 1  →  coeffs [1,3]
  P.detonate = P.deto = P.h31 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [1,3]);
  };
  Q.detonate = Q.deto = Q.h31 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [1,3]);
  };
  P.inv_detonate = P.i_deto = P.i31 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [1,3]);
  };
  Q.inv_detonate = Q.i_deto = Q.i31 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [1,3]);
  };

  // aperiodetonate = ω*4  →  coeffs [0,4]
  P.aperiodetonate = P.apdt = P.h40 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,4]);
  };
  Q.aperiodetonate = Q.apdt = Q.h40 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,4]);
  };
  P.inv_aperiodetonate = P.i_apdt = P.i40 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,4]);
  };
  Q.inv_aperiodetonate = Q.i_apdt = Q.i40 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,4]);
  };

  // aperionate = ω²  →  coeffs [0,0,1]
  P.aperionate = P.apeo = P.h100 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,0,1]);
  };
  Q.aperionate = Q.apeo = Q.h100 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,0,1]);
  };
  P.inv_aperionate = P.i_apeo = P.i100 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,0,1]);
  };
  Q.inv_aperionate = Q.i_apeo = Q.i100 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,0,1]);
  };

  // megote = ω² + 1  →  coeffs [1,0,1]
  P.megote = P.mego = P.h101 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [1,0,1]);
  };
  Q.megote = Q.mego = Q.h101 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [1,0,1]);
  };
  P.inv_megote = P.i_mego = P.i101 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [1,0,1]);
  };
  Q.inv_megote = Q.i_mego = Q.i101 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [1,0,1]);
  };

  // multimegote = ω² + 2  →  coeffs [2,0,1]
  P.multimegote = P.mume = P.h102 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [2,0,1]);
  };
  Q.multimegote = Q.mume = Q.h102 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [2,0,1]);
  };
  P.inv_multimegote = P.i_mume = P.i102 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [2,0,1]);
  };
  Q.inv_multimegote = Q.i_mume = Q.i102 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [2,0,1]);
  };

  // aperimegote = ω² + ω  →  coeffs [0,1,1]
  P.aperimegote = P.apmg = P.h110 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,1,1]);
  };
  Q.aperimegote = Q.apmg = Q.h110 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,1,1]);
  };
  P.inv_aperimegote = P.i_apmg = P.i110 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,1,1]);
  };
  Q.inv_aperimegote = Q.i_apmg = Q.i110 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,1,1]);
  };

  // megoexpande = ω² + ω + 1  →  coeffs [1,1,1]
  P.megoexpande = P.mgea = P.h111 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [1,1,1]);
  };
  Q.megoexpande = Q.mgea = Q.h111 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [1,1,1]);
  };
  P.inv_megoexpande = P.i_mgea = P.i111 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [1,1,1]);
  };
  Q.inv_megoexpande = Q.i_mgea = Q.i111 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [1,1,1]);
  };

  // aperimegoexpande = ω² + ω*2  →  coeffs [0,2,1]
  P.aperimegoexpande = P.apme = P.h120 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,2,1]);
  };
  Q.aperimegoexpande = Q.apme = Q.h120 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,2,1]);
  };
  P.inv_aperimegoexpande = P.i_apme = P.i120 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,2,1]);
  };
  Q.inv_aperimegoexpande = Q.i_apme = Q.i120 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,2,1]);
  };

  // megoaperionate = ω²*2  →  coeffs [0,0,2]
  // (also alias megoaperionation for backwards compat; renamed per user request)
  P.megoaperionate = P.mgao = P.h200 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,0,2]);
  };
  Q.megoaperionate = Q.mgao = Q.h200 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,0,2]);
  };
  P.inv_megoaperionate = P.i_mgao = P.i200 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,0,2]);
  };
  Q.inv_megoaperionate = Q.i_mgao = Q.i200 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,0,2]);
  };

  // gigote = ω²*2 + 1  →  coeffs [1,0,2]
  P.gigote = P.gigo = P.h201 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [1,0,2]);
  };
  Q.gigote = Q.gigo = Q.h201 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [1,0,2]);
  };
  P.inv_gigote = P.i_gigo = P.i201 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [1,0,2]);
  };
  Q.inv_gigote = Q.i_gigo = Q.i201 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [1,0,2]);
  };

  // aperigigote = ω²*2 + ω  →  coeffs [0,1,2]
  P.aperigigote = P.apgg = P.h210 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,1,2]);
  };
  Q.aperigigote = Q.apgg = Q.h210 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,1,2]);
  };
  P.inv_aperigigote = P.i_apgg = P.i210 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,1,2]);
  };
  Q.inv_aperigigote = Q.i_apgg = Q.i210 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,1,2]);
  };

  // gigoaperionate = ω²*3  →  coeffs [0,0,3]
  P.gigoaperionate = P.ggap = P.h300 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,0,3]);
  };
  Q.gigoaperionate = Q.ggap = Q.h300 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,0,3]);
  };
  P.inv_gigoaperionate = P.i_ggap = P.i300 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,0,3]);
  };
  Q.inv_gigoaperionate = Q.i_ggap = Q.i300 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,0,3]);
  };

  // aperiatote = ω³  →  coeffs [0,0,0,1]
  // (also alias aperiatotion for backwards compat; renamed per user request)
  P.aperiatote = P.apat = P.h1000 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,0,0,1]);
  };
  Q.aperiatote = Q.apat = Q.h1000 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,0,0,1]);
  };
  P.inv_aperiatote = P.i_apat = P.i1000 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,0,0,1]);
  };
  Q.inv_aperiatote = Q.i_apat = Q.i1000 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,0,0,1]);
  };

  // powiainate = ω³ + 1  →  coeffs [1,0,0,1]
  P.powiainate = P.pwan = P.h1001 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [1,0,0,1]);
  };
  Q.powiainate = Q.pwan = Q.h1001 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [1,0,0,1]);
  };
  P.inv_powiainate = P.i_pwan = P.i1001 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [1,0,0,1]);
  };
  Q.inv_powiainate = Q.i_pwan = Q.i1001 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [1,0,0,1]);
  };

  // expandainate = ω³ + ω  →  coeffs [0,1,0,1]
  P.expandainate = P.epan = P.h1010 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,1,0,1]);
  };
  Q.expandainate = Q.epan = Q.h1010 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,1,0,1]);
  };
  P.inv_expandainate = P.i_epan = P.i1010 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,1,0,1]);
  };
  Q.inv_expandainate = Q.i_epan = Q.i1010 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,1,0,1]);
  };

  // megodainate = ω³ + ω²  →  coeffs [0,0,1,1]
  P.megodainate = P.mgan = P.h1100 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,0,1,1]);
  };
  Q.megodainate = Q.mgan = Q.h1100 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,0,1,1]);
  };
  P.inv_megodainate = P.i_mgan = P.i1100 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,0,1,1]);
  };
  Q.inv_megodainate = Q.i_mgan = Q.i1100 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,0,1,1]);
  };

  // powiairate = ω³*2  →  coeffs [0,0,0,2]
  P.powiairate = P.pwar = P.h2000 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,0,0,2]);
  };
  Q.powiairate = Q.pwar = Q.h2000 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,0,0,2]);
  };
  P.inv_powiairate = P.i_pwar = P.i2000 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,0,0,2]);
  };
  Q.inv_powiairate = Q.i_pwar = Q.i2000 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,0,0,2]);
  };

  // aperioguate = ω⁴  →  coeffs [0,0,0,0,1]
  P.aperioguate = P.apgu = P.h10000 = function (y) {
    return Q._hyperopFromOrdinal(this, y, [0,0,0,0,1]);
  };
  Q.aperioguate = Q.apgu = Q.h10000 = function (x, y) {
    return Q._hyperopFromOrdinal(x, y, [0,0,0,0,1]);
  };
  P.inv_aperioguate = P.i_apgu = P.i10000 = function (z) {
    return Q._invHyperopFromOrdinal(this, z, [0,0,0,0,1]);
  };
  Q.inv_aperioguate = Q.i_apgu = Q.i10000 = function (x, z) {
    return Q._invHyperopFromOrdinal(x, z, [0,0,0,0,1]);
  };

  // ---------------------------------------------------------------------------
  // Hyperoperations from ω^ω up to ε₀
  // ---------------------------------------------------------------------------

  // ---------------------------------------------------------------------------
  // Hyperoperations from ω^ω up to ε₀ — README rules 1-4 with the unified limit
  // rule n{λ}b = n{λ[b]}b (the final operand is b).  Levels ≥ ω^ω have
  // no finite CNF row, so — unless λ[y] still fits a layer-0 row — the result
  // is the compact layer marker of λ[y] (Q._layerMarker).
  // ---------------------------------------------------------------------------

  // iter (ω^ω): (ω^ω)[y] = ω^y  →  x{ω^ω}y = x{ω^y}y — the whole
  // fundamental-sequence cascade as a layer-0 multi-row array (the operand
  // stays y: iterate(3,5) = 3{ω^5}5 = … → top row [3,4,4,4,4,4]).  For y >=
  // maxCols the ω^y row no longer fits → layer-1 marker [[r0],[1,y]]
  // (= 10{ω^y}10); for y > MSI → the ω^ω marker row [1,0,1].
  P.iterate = P.iter = P.hww = function (y) {
    var x = this.clone();
    y = new MetaNum(y);
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();
    // B2-a on the diagonal only: n{λ}b = n{λ[b]}b keeps the operand b, so
    // b=2 stays 2 through every FS/successor step and the cascade ends at
    // 2{...}2 = 2{2}2 = 4 for ANY limit/successor level λ (issue #17 D07/B2-a).
    // y > 2 grows normally (2{ω^ω}3 = 2{ω^3}3 = …); finite levels are excluded
    // (2{1}3 = 8).
    if (x.eq(2) && y.eq(2)) return new MetaNum(4);
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();

    // iterate(x,y) = x{ω^ω}y. Rule 3 with the fundamental sequence
    // (ω^ω)[y] = ω^y:  x{ω^ω}y = x{ω^y}y — the operand stays y.
    var yc = metaFiniteCount(y);
    if (yc === Math.floor(yc) && yc <= MAX_SAFE_INTEGER) {
      var m = Math.max(2, Math.floor(yc));
      if (m < MetaNum.maxCols) {
        // ω^y is a layer-0 ordinal (coeffs with 1 at index y): evaluate
        // x{ω^y}y through the unified rule-1..3 engine. E.g.
        // iterate(3,5) = 3{ω^5}5 = the full FS cascade (truncated when it
        // overflows the row budget).
        var coeffs = [];
        for (var ci = 0; ci < m; ci++) coeffs.push(0);
        coeffs.push(1);
        return Q._hyperopFromOrdinal(x, y, coeffs);
      }
      // y >= maxCols: ω^y needs a row longer than maxCols — store as the
      // layer-1 compact marker 10{ω^y}10, capped at MSI
      return Q._layerMarker([10], 1, [[1, m]]);
    }
    if (yc <= MAX_SAFE_INTEGER) {
      // fractional y: (ω^ω)[y] = ω^y = ω^(m+f) = ω^m·ω^f, and on the FS
      // diagonal ω^f reads as y^f — so the level is ω^m·(y^f), whose
      // coefficients carry y^f at index m (README: 10{ω^ω}2.1 =
      // 10{ω^2*2.1^0.1}2.1 = 10{ω^2*1.077}2.1).  Flooring y would lose the
      // fraction and make iterate(10,2.1)=iterate(10,2).
      var mf = Math.max(2, Math.floor(yc));
      var ff = Number((yc - Math.floor(yc)).toPrecision(15));
      var cfac = (yc >= 2 && ff > 0) ? Math.pow(yc, ff) : 1;
      if (mf < MetaNum.maxCols - 1) {                    // the row holds ω^mf and its count
        var cfw = [];
        for (var cw = 0; cw < mf; cw++) cfw.push(0);
        cfw.push(cfac);
        return Q._hyperopFromOrdinal(x, y, cfw);
      }
      // marker form: ω^m·(y^f) — the count must stay an integer, so write the
      // fractional part out one level down: ω^m·floor(c) + ω^(m-1)·(y·frac),
      // the same resolution the CNF levels use
      if (mf >= MetaNum.maxCols - 1) {
        var cfFl = Math.floor(cfac), cfFr = cfac - cfFl;
        var mkRows = [];
        if (cfFl >= 1) mkRows.push([cfFl, mf]);
        if (cfFr > 1e-9 && mf >= 2) mkRows.push([Math.max(1, Math.round(yc * cfFr)), mf - 1]);
        if (mkRows.length === 0) mkRows.push([1, mf]);
        return Q._layerMarker([10], 1, mkRows);
      }
      return Q._layerMarker([10], 1, [[cfac, mf]]);
    }
    // ordinal / out-of-range operand: y plus one ω^ω marker row
    return Q._ordinalOperandOp(y, 1, [1, 0, 1]);
  };
  Q.iterate = Q.iter = Q.hww = function (x, y) {
    return new MetaNum(x).iterate(y);
  };
  
  P.inv_iterate = P.inv_iter = P.iww = function (z) {
    var x = this.clone();
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    if (x.array.length >= 2) {
      // For ordinal y: find [1, 0, 1] marker and return y (the ordinal itself)
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] === 1) {
          // This is the ordinal marker, return the ordinal y
          var result = x.clone();
          result.array.splice(i, 1);
          result.normalize();
          if (result.array.length <= 1) result.layer = 0;
          return result;
        }
      }
      // For finite y >= maxLevel (layer-1 compact): find [1, yn] and return yn
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length === 2 && row[0] === 1 && row[1] > 0 && x.layer >= 1) {
          return new MetaNum(row[1]);
        }
      }
      // For finite y >= maxLevel: find [1, yn, 1] and return yn
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length === 3 && row[0] === 1 && row[2] === 1 && row[1] > 0) {
          return new MetaNum(row[1]);
        }
      }
      // For finite y < maxLevel: find [1, 0, 0, ..., 0, 1] and count zeros
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length >= 3 && row[0] === 1 && row[row.length - 1] === 1) {
          // Count zeros between first and last element
          var zeros = 0;
          for (var j = 1; j < row.length - 1; j++) {
            if (row[j] === 0) zeros++;
            else break;
          }
          if (zeros > 0) {
            return new MetaNum(zeros);
          }
        }
      }
    }
    return null;
  };
  Q.inv_iterate = Q.inv_iter = Q.iww = function (x, z) {
    return new MetaNum(x).inv_iterate(z);
  };

  // itermult (ω^ω+1): successor level — x{ω^ω+1}y = x{ω^ω} applied y-1 times
  // to x (rule 2).  k = 2 → iterate(x,x) exactly; 1 < k < 2 → x{ω^ω}(x^(k-1)).
  // k ≥ 2 → the layer-1 marker [[c0],[1,0,1]] with c0 = (y-2)/8: the marker is
  // normalized at base 10, where 10{ω^ω+1}10 anchors c0 = 1 and the first
  // segment [10{ω^ω}10 ↔ 0, 10{ω^ω+1}10 ↔ 1] interpolates (y-2)/8.
  // itermult (ω^ω+1): the layer-1 marker encodes the level tail BELOW the ω^ω
  // marker row [1,0,1] as CNF coefficients r0 = [c0, c1, …] (c0 = constant term,
  // may be non-integer — the same fractional-r0 convention layer 0 uses for
  // array[0][0]).  Anchors at base 10: 10{ω^ω+1}10 ↔ [[1],[1,0,1]], and the
  // segment up to 10{ω^ω+2}10 = 10{ω^ω+1}^9(10) grows continuously to
  // [[2],[1,0,1]].  Finite operands first interpolate inside the first segment
  // [10{ω^ω}10 ↔ 0, 10{ω^ω+1}10 ↔ 1] as (y-2)/8 (base-independent: the marker
  // is normalized at base 10, like the letter notation); beyond the anchor the
  // fraction is below marker resolution → c0 = 1.  Ordinal / y > MSI keeps the
  // engine convention (y plus the ω^ω marker row), so huge heights still differ.
  P.itermult = P.itmu = P.hw01 = function (y) {
    var x = this.clone();
    y = new MetaNum(y);
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();
    if (x.eq(2) && y.eq(2)) return new MetaNum(4);
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
    if (y.lt(MetaNum.ONE)) return x.pow(y);
    var yc = metaFiniteCount(y);
    if (yc <= MAX_SAFE_INTEGER) {
      if (yc <= 2) {
        // rule 2 with one iteration: x{ω^ω+1}k = x{ω^ω}(x^(k-1)) (x^1 = x)
        var f = y.sub(MetaNum.ONE);
        return f.eq(MetaNum.ZERO) ? x.iterate(x) : x.iterate(x.pow(f));
      }
      // fractional-level positions interpolate inside the first marker segment
      if (yc < 3) {
        var fracPos = (yc - 2) / 8;
        return Q._layerMarker([fracPos], 1, [[1, 0, 1]]);
      }
      // c0 = (y-2)/8: base-10 normalized (10{ω^ω+1}10 ↔ 1); values beyond the
      // anchor saturate at c0 = 1 (the next fraction is below marker resolution)
      var c0 = (yc - 2) / 8;
      if (c0 > 1) c0 = 1;
      return Q._layerMarker([c0], 1, [[1, 0, 1]]);
    }
    // ordinal / out-of-range operand: y plus one ω^ω marker row
    return Q._ordinalOperandOp(y, 1, [1, 0, 1]);
  };
  Q.itermult = Q.itmu = Q.hw01 = function (x, y) {
    return new MetaNum(x).itermult(y);
  };

  P.inv_itermult = P.i_itmu = P.iw01 = function (z) {
    var x = this.clone();
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    // marker [[c0],[1,0,1]] = the ω^ω+1 marker: c0 is the base-10 normalized
    // position, y = 2 + c0·8 (c0 = 1 saturates → the minimal reproducing height
    // 10, since beyond the anchor the fraction is below marker resolution).
    if (x.layer >= 1) {
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length === 3 && row[1] === 0 && row[2] === 1 && row[0] === 1) {
          var n = x.array[0][0] || 0;
          if (n > 1) n = 1;
          return new MetaNum(2 + n * 8);
        }
      }
    }
    if (x.array.length >= 2) {
      var result = x.clone();
      for (var j = result.array.length - 1; j >= 1; j--) {
        var row2 = result.array[j];
        if (row2.length >= 3 && row2[0] > 0) {
          row2[0]--;
          if (row2[0] <= 0) result.array.splice(j, 1);
          result.normalize();
          if (result.array.length <= 1) result.layer = 0;
          return result;
        }
      }
      return result;
    }
    return null;
  };
  Q.inv_itermult = Q.i_itmu = Q.iw01 = function (x, z) {
    return new MetaNum(x).inv_itermult(z);
  };

  // iteraperiate (ω^ω+ω): limit level — (ω^ω+ω)[y] = ω^ω + y.  The layer-1
  // marker encodes the level tail ω as CNF r0 = [0, 1] (c0 = constant, c1 = ω
  // coefficient): 10{ω^ω+ω}10 ↔ [[0,1],[1,0,1]] and the segment up to
  // 10{ω^ω+ω+1}10 = 10{ω^ω+ω}^9(10) grows continuously to [[1,1],[1,0,1]].
  // For every finite height the FS tail y is below marker resolution against ω
  // (3{ω^ω+ω}3 ≈ 10{ω^ω+ω}10 at marker scale), so all finite y ≤ MSI share the
  // same marker; ordinal / y > MSI keeps the engine convention (y plus the
  // [1|ω] and [1|ω^ω] marker rows), so huge heights still differ.
  // #43: iteraperiate 有限求值模块（本操作专用的有界 layer+constant-tail 求值）。
  // x{ω^ω+ω}y = x{ω^ω+y}y（rule 3）。以 x 为底数 seed，把完整 y 写入常数尾。
  // 返回 layer 1 的值（与 itermult/cuboiter 同层级），禁止退化为 [[0,1],[1,0,1]] L1。
  Q._iteraperiateFinite = function (x, y) {
    var yNum = y.toNumber();
    if (!isFinite(yNum)) yNum = MAX_SAFE_INTEGER;
    // 构造 r0：保留 x 和 y 的信息（r0[0] 不能为 0）
    var xNum = x.toNumber();
    if (!isFinite(xNum) || xNum < 1) xNum = 10;
    var r0 = [xNum, yNum];
    // r0 = [x, y] reads as "y exponentials on x". A base that is already an
    // E-form or a tower keeps its own r0 and gains y exponentials (or
    // absorbs them), instead of falling back to 10 or sitting unnormalised
    // in r0[0] — both made the result smaller for a larger base.
    if (x.sign === 1 && x.layer === 0 && x.array.length === 1 && x.array[0].length >= 2) {
      r0 = x.array[0].slice();
      if (r0.length === 2) r0[1] = Math.min(r0[1] + yNum, MAX_SAFE_INTEGER);
    }
    // 叠加 [1|ω] 与 [1|ω^ω] 行
    return Q._layerMarker(r0, 1, [[1, 0, 1]]);
  };

  P.iteraperiate = P.itap = P.hw0w = function (y) {
    var x = this.clone();
    y = new MetaNum(y);
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();
    if (x.eq(2) && y.eq(2)) return new MetaNum(4);
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
    if (y.lt(MetaNum.ONE)) return x.pow(y);
    var yc = metaFiniteCount(y);
    if (yc <= MAX_SAFE_INTEGER) {
      return Q._iteraperiateFinite(x, y);
    }
    // y beyond MAX_SAFE_INTEGER but still a plain E-form/tower: the finite
    // form [x, y] is "y exponentials", i.e. 10↑↑y at this size, so continue
    // it with the r0 of 10↑↑y. (The generic branch below writes y itself as
    // the base, which re-reads y = 1e16 as [16, 2] = 10^10^16 — far below
    // the y = 9e15 result — so the value dropped at 2^53.)
    if (y.sign === 1 && y.layer === 0 && y.array.length === 1) {
      var towerY = MetaNum.TEN.clone().tetr(y);
      if (towerY.layer === 0 && towerY.array.length === 1 && !towerY.isNaN()) {
        return Q._layerMarker(towerY.array[0], 1, [[1, 0, 1]]);
      }
    }
    // ordinal / out-of-range operand: y plus the ω^ω+ω marker rows, merged
    // into canonical form (like terms fold: [[15,1],[1,1],[1,0,1]] →
    // [[15,2],[1,0,1]])
    var v = y.clone();
    if (v.layer < 1) v.layer = 1;
    v.array.push([1, 1]);      // [1|ω]
    v.array.push([1, 0, 1]);   // [1|ω^ω]
    return Q._standardizeLayerValue(v);
  };
  Q.iteraperiate = Q.itap = Q.hw0w = function (x, y) {
    return new MetaNum(x).iteraperiate(y);
  };

  P.inv_iteraperiate = P.i_itap = P.iw0w = function (z) {
    var x = this.clone();
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    if (x.array.length >= 2) {
      // finite marker [[c0,(c1…)],[1,0,1]] = the ω^ω+ω level marker: the tail ω
      // is the operation's own level, identical for every finite height.
      // #43: 新有限结构 [[xNum, yNum],[1,0,1]] L1 的逆运算：读取 r0[1] 作为高度 y。
      // 信息丢失时（r0[1] 不存在或非有限）返回 approximate / representationLevel 分类。
      if (x.layer >= 1 && x.array.length === 2) {
        var row = x.array[1];
        if (row.length === 3 && row[0] === 1 && row[1] === 0 && row[2] === 1) {
          var r0 = x.array[0];
          if (r0.length >= 2 && isFinite(r0[1])) {
            return new MetaNum(r0[1]);
          }
          // 信息丢失：返回 representation-level 代表值（最小可复现高度 2）
          return new MetaNum(2);
        }
      }
      // ordinal height: strip one [c|ω] and one [c|ω^ω] marker row and return
      // the remaining value (normalize merged equal-level rows, so a decrement
      // undoes the forward push even when the height carried its own rows)
      var result = x.clone();
      var stripped = 0;
      for (var k = result.array.length - 1; k >= 1 && stripped < 2; k--) {
        var row2 = result.array[k];
        if (stripped === 0 && row2.length === 3 && row2[1] === 0 && row2[2] === 1) {
          row2[0] -= 1;                          // one ω^ω
          stripped++;
          if (row2[0] <= 0) result.array.splice(k, 1);
        } else if (stripped === 1 && row2.length === 2 && row2[1] === 1) {
          row2[0] -= 1;                          // one ω
          stripped++;
          if (row2[0] <= 0) result.array.splice(k, 1);
        }
      }
      // the [1|ω] row may have been merged into r0[1] (the like-terms fold):
      // undo it by decrementing the ω coefficient there
      if (stripped === 1 && result.array[0].length >= 2 && (result.array[0][1] || 0) > 0) {
        result.array[0][1] -= 1;
        if (result.array[0][1] === 0) {
          result.array[0].splice(1, 1);
          for (var t3 = 1; t3 < result.array[0].length; t3++) {
            if (result.array[0][t3] !== 0) break;
            result.array[0].splice(t3, 1); t3--;
          }
        }
        stripped = 2;
      }
      if (stripped === 2) {
        result.normalize();
        if (result.array.length <= 1) result.layer = 0;
        return result;
      }
    }
    return null;
  };
  Q.inv_iteraperiate = Q.i_itap = Q.iw0w = function (x, z) {
    return new MetaNum(x).inv_iteraperiate(z);
  };

  // cuboiter (ω^ω*2): (ω^ω*2)[y] = ω^ω + ω^y  →  x{ω^ω*2}y = x{ω^ω+ω^y}y
    // for k <= MSI, cube(3,k)=3{ω^ω+ω^k}3
    // ≈10{ω^ω+ω^k}10 → layer=1, array=[[10],[1,k],[1,0,1]] (ω^k + ω^ω)
    // for k > MSI, cube(3,k)≈10{ω^ω*2}10 → layer=1, array=[[10],[2,0,1]]
  P.cuboiter = P.cube = P.hwx2 = function (y) {
    var x = this.clone();
    y = new MetaNum(y);
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();
    if (x.eq(2) && y.eq(2)) return new MetaNum(4);
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
    if (y.lt(MetaNum.ONE)) return x.pow(y);
    var yc = metaFiniteCount(y);
    if (yc <= MAX_SAFE_INTEGER) {
      var m = Math.max(2, Math.floor(yc));
      if (m > MAX_SAFE_INTEGER) m = MAX_SAFE_INTEGER;
      return Q._layerMarker([10], 1, [[1, m], [1, 0, 1]]);
    }
    // ordinal / out-of-range operand: y plus two ω^ω marker rows (ω^ω*2)
    return Q._ordinalOperandOp(y, 1, [2, 0, 1]);
  };
  Q.cuboiter = Q.cube = Q.hwx2 = function (x, y) {
    return new MetaNum(x).cuboiter(y);
  };

  P.inv_cuboiter = P.i_cube = P.iwx2 = function (z) {
    var x = this.clone();
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    if (x.array.length >= 2) {
      // standard marker [[…,1@y,…],[1,0,1]] = 10{ω^ω+ω^y}10: the ω^y term is
      // merged into r0 (index y) whenever y < maxCols, else it is the row [1,y]
      if (x.layer >= 1) {
        var r0 = x.array[0];
        for (var j = r0.length - 1; j >= 1; j--) {
          if ((r0[j] || 0) > 0) return new MetaNum(j);
        }
        for (var i = x.array.length - 1; i >= 1; i--) {
          var row = x.array[i];
          if (row.length === 2 && row[0] === 1 && row[1] > 0) {
            return new MetaNum(row[1]);
          }
        }
      }
      // For ordinal y: find [1, 0, 1] marker and return y
      for (var k = x.array.length - 1; k >= 1; k--) {
        var row2 = x.array[k];
        if (row2.length >= 3 && row2[1] === 0 && row2[2] === 1 && row2[0] === 1) {
          var result = x.clone();
          result.array.splice(k, 1);
          result.normalize();
          if (result.array.length <= 1) result.layer = 0;
          return result;
        }
      }
    }
    return null;
  };
  Q.inv_cuboiter = Q.i_cube = Q.iwx2 = function (x, z) {
    return new MetaNum(x).inv_cuboiter(z);
  };

  // expoiter (ω^(ω+1)): (ω^(ω+1))[y] = ω^ω*y  →  x{ω^(ω+1)}y = x{ω^ω*y}y
    // for k <= MSI, expo(3,k)=3{ω^ω*k}3
    // ≈10{ω^ω*k}10 → layer=1, array=[[10],[k,0,1]]
    // for k > MSI, expo(3,k)≈10{ω^(ω+1)}10 → layer=1, array=[[10],[1,1,1]]
  P.expoiter = P.expo = P.hwa1 = function (y) {
    var x = this.clone();
    y = new MetaNum(y);
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();
    if (x.eq(2) && y.eq(2)) return new MetaNum(4);
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
    if (y.lt(MetaNum.ONE)) return x.pow(y);
    var yc = metaFiniteCount(y);
    if (yc <= MAX_SAFE_INTEGER) {
      var m = Math.max(2, Math.floor(yc));
      if (m > MAX_SAFE_INTEGER) m = MAX_SAFE_INTEGER;
      return Q._layerMarker([10], 1, [[m, 0, 1]]);
    }
    // ordinal / out-of-range operand: y plus one ω^(ω+1) marker row
    return Q._ordinalOperandOp(y, 1, [1, 1, 1]);
  };
  Q.expoiter = Q.expo = Q.hwa1 = function (x, y) {
    return new MetaNum(x).expoiter(y);
  };

  P.inv_expoiter = P.i_expo = P.iwa1 = function (z) {
    var x = this.clone();
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    if (x.array.length >= 2) {
      // marker [y,0,1] = 10{ω^ω·y}10 → the count carries y
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length === 3 && row[1] === 0 && row[2] === 1 && row[0] > 0) {
          return new MetaNum(row[0]);
        }
      }
      // For ordinal y: find [1, 0, 1] marker and return y
      for (var k = x.array.length - 1; k >= 1; k--) {
        var row2 = x.array[k];
        if (row2.length >= 3 && row2[1] === 0 && row2[2] === 1 && row2[0] === 1) {
          var result = x.clone();
          result.array.splice(k, 1);
          result.normalize();
          if (result.array.length <= 1) result.layer = 0;
          return result;
        }
      }
    }
    return null;
  };
  Q.inv_expoiter = Q.i_expo = Q.iwa1 = function (x, z) {
    return new MetaNum(x).inv_expoiter(z);
  };

  // trioterate (ω^(ω*2)): (ω^(ω*2))[y] = ω^(ω+y)  →  x{ω^(ω*2)}y = x{ω^(ω+y)}y
    // for k <= MSI, tria(3,k)=3{ω^(ω+k)}3
    // ≈10{ω^(ω+k)}10 → layer=1, array=[[10],[1,k,1]] (ord = ω+k)
    // for k > MSI, tria(3,k)≈10{ω^(ω*2)}10 → layer=1, array=[[10],[1,0,2]]
  P.trioterate = P.tria = P.hwm2 = function (y) {
    var x = this.clone();
    y = new MetaNum(y);
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();
    if (x.eq(2) && y.eq(2)) return new MetaNum(4);
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
    if (y.lt(MetaNum.ONE)) return x.pow(y);
    var yc = metaFiniteCount(y);
    if (yc <= MAX_SAFE_INTEGER) {
      var m = Math.max(2, Math.floor(yc));
      if (m > MAX_SAFE_INTEGER) m = MAX_SAFE_INTEGER;
      return Q._layerMarker([10], 1, [[1, m, 1]]);
    }
    // ordinal / out-of-range operand: y plus one ω^(ω*2) marker row
    return Q._ordinalOperandOp(y, 1, [1, 0, 2]);
  };
  Q.trioterate = Q.tria = Q.hwm2 = function (x, y) {
    return new MetaNum(x).trioterate(y);
  };

  P.inv_trioterate = P.i_tria = P.iwm2 = function (z) {
    var x = this.clone();
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    if (x.array.length >= 2) {
      // For ordinal y: find [1, 0, 1] marker and return y
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] === 1) {
          var result = x.clone();
          result.array.splice(i, 1);
          result.normalize();
          if (result.array.length <= 1) result.layer = 0;
          return result;
        }
      }
      // For finite y: find [1, yn, 1] and return yn
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length === 3 && row[0] === 1 && row[2] === 1 && row[1] > 0) {
          return new MetaNum(row[1]);
        }
      }
    }
    return null;
  };
  Q.inv_trioterate = Q.i_tria = Q.iwm2 = function (x, z) {
    return new MetaNum(x).inv_trioterate(z);
  };

  // trixxate (ω^(ω^2)): (ω^(ω^2))[y] = ω^(ω*y)  →  x{ω^(ω^2)}y = x{ω^(ω*y)}y
    // for k <= MSI, trix(3,k)=3{ω^(ω*k)}3
    // ≈10{ω^(ω*k)}10 → layer=2, array=[[10],[k,1]] (bracket = ω*k, ω^bracket)
    // for k > MSI, trix(3,k)≈10{ω^(ω^2)}10 → layer=2, array=[[10],[1,2]]
  P.trixxate = P.trix = P.hwp2 = function (y) {
    var x = this.clone();
    y = new MetaNum(y);
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();
    if (x.eq(2) && y.eq(2)) return new MetaNum(4);
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
    if (y.lt(MetaNum.ONE)) return x.pow(y);
    var yc = metaFiniteCount(y);
    if (yc <= MAX_SAFE_INTEGER) {
      var m = Math.max(2, Math.floor(yc));
      if (m > MAX_SAFE_INTEGER) m = MAX_SAFE_INTEGER;
      return Q._layerMarker([10], 2, [[m, 1]]);
    }
    // ordinal / out-of-range operand: y plus one ω^(ω^2) marker row
    return Q._ordinalOperandOp(y, 2, [1, 2]);
  };
  Q.trixxate = Q.trix = Q.hwp2 = function (x, y) {
    return new MetaNum(x).trixxate(y);
  };

  P.inv_trixxate = P.i_trix = P.iwp2 = function (z) {
    var x = this.clone();
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    // standard marker [1,10,y] = 10{ω^(ω*y+10)}10 (layer 1) or [y,1] (layer 2)
    for (var k = x.array.length - 1; k >= 1; k--) {
      var rw = x.array[k];
      if (rw.length === 2 && rw[0] > 0 && rw[1] === 1) return new MetaNum(rw[0]);
      if (rw.length === 3 && rw[0] === 1 && rw[2] >= 2) return new MetaNum(rw[2]);
    }
    if (x.array.length >= 2) {
      // For ordinal y: find [1, 0, 1] marker and return y
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] === 1) {
          var result = x.clone();
          result.array.splice(i, 1);
          result.normalize();
          if (result.array.length <= 1) result.layer = 0;
          return result;
        }
      }
      // For finite y: find [1, yn, 1] and return yn
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length === 3 && row[0] === 1 && row[2] === 1 && row[1] > 0) {
          return new MetaNum(row[1]);
        }
      }
    }
    return null;
  };
  Q.inv_trixxate = Q.i_trix = Q.iwp2 = function (x, z) {
    return new MetaNum(x).inv_trixxate(z);
  };

  // aperixxate (ω^(ω^ω)): (ω^(ω^ω))[y] = ω^(ω^y)  →  x{ω^(ω^ω)}y = x{ω^(ω^y)}y
    // for k <= MSI, apix(3,k)=3{ω^(ω^k)}3
    // ≈10{ω^(ω^k)}10 → layer=3, array=[[k]] (bracket = the constant k, so the
    //   ordinal reads ω^(ω^k)); layer 3 is the ω^(ω^ω) level (README).
    // for k > MSI, apix(3,k)≈10{ω^(ω^ω)}10 → layer=3, array=[[10],[1,1]]
  P.aperixxate = P.apix = P.hwpw = function (y) {
    var x = this.clone();
    y = new MetaNum(y);
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();
    if (x.eq(2) && y.eq(2)) return new MetaNum(4);
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
    if (y.lt(MetaNum.ONE)) return x.pow(y);
    var yc = metaFiniteCount(y);
    if (yc <= MAX_SAFE_INTEGER) {
      var m = Math.max(2, Math.floor(yc));
      if (m > MAX_SAFE_INTEGER) m = MAX_SAFE_INTEGER;
      return Q._layerMarker([m], 3, []);
    }
    // ordinal / out-of-range operand: y plus one ω^(ω^ω) marker row
    return Q._ordinalOperandOp(y, 3, [1, 1]);
  };
  Q.aperixxate = Q.apix = Q.hwpw = function (x, y) {
    return new MetaNum(x).aperixxate(y);
  };

  P.inv_aperixxate = P.i_apix = P.iwpw = function (z) {
    var x = this.clone();
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    // standard marker [[10],[1,0,…,0,1]] = 10{ω^(ω^y)}10 → y+1 zeros-and-one
    // row length (layer 1), or the layer-≥2 merged form r0 = [...,1@y]
    for (var k = x.array.length - 1; k >= 1; k--) {
      var rw = x.array[k];
      if (rw.length >= 3 && rw[0] === 1 && rw[rw.length - 1] === 1) {
        var zeros = 0;
        for (var j = 1; j < rw.length - 1; j++) {
          if ((rw[j] || 0) === 0) zeros++; else break;
        }
        if (zeros === rw.length - 2 && zeros > 0) return new MetaNum(zeros);
      }
    }
    if (x.layer >= 2 && x.array.length === 1) {
      var rr = x.array[0];
      for (var j2 = rr.length - 1; j2 >= 1; j2--) {
        if ((rr[j2] || 0) > 0) return new MetaNum(j2);
      }
    }
    if (x.array.length >= 2) {
      // For ordinal y: find [1, 0, 1] marker and return y
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] === 1) {
          var result = x.clone();
          result.array.splice(i, 1);
          result.normalize();
          if (result.array.length <= 1) result.layer = 0;
          return result;
        }
      }
      // For finite y: find [1, yn, 1] and return yn
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length === 3 && row[0] === 1 && row[2] === 1 && row[1] > 0) {
          return new MetaNum(row[1]);
        }
      }
    }
    return null;
  };
  Q.inv_aperixxate = Q.i_apix = Q.iwpw = function (x, z) {
    return new MetaNum(x).inv_aperixxate(z);
  };

  // epsilonate (ε₀ = ω↑↑ω): ε₀[y] = ω^ω^…(y ω's)  →  x{ε₀}y = x{ω↑↑y}y
  // layer = y (README L17: layer L holds an ω-tower of height L), so
  //   epsl(3,k) ≈ 10{ω^ω^…^ω(k ω's)}10 → layer=k, array=[[10],[1,1]]
  //   (bracket = ω, (k-1) ω^'s above it → a tower of k ω's).
  //   k > MSI → the ε-tower cap: layer=MSI (the MetaNum limit).
  P.epsilonate = P.epsl = P.hepsl = function (y) {
    var x = this.clone();
    y = new MetaNum(y);
    if (x.isNaN() || y.isNaN()) return MetaNum.NaN.clone();
    if (x.eq(MetaNum.ONE)) return MetaNum.ONE.clone();
    if (y.eq(MetaNum.ONE)) return x.clone();
    if (x.eq(2) && y.eq(2)) return new MetaNum(4);
    if (y.lte(MetaNum.ZERO)) return MetaNum.NaN.clone();
    if (y.lt(MetaNum.ONE)) return x.pow(y);
    // ε₀[2] = ω^ω has no finite coefficient row, so the result takes the
    // λ[y]-marker convention (README): the ω^ω diagonal cascade —
    // x.iterate(x) = x{ω^x}x — the same value itermult(x,2) produces
    // (x{ω^ω+1}2 = x{ω^ω}x by the successor rule).
    if (y.eq(2)) return x.iterate(x);
    var yc = metaFiniteCount(y);
    if (yc <= MAX_SAFE_INTEGER) {
      if (yc < 3) {
        // 2 ≤ y < 3: interpolate between the y=2 cascade and the y=3 marker
        var marker = Q._layerMarker([10], 2, [[1, 1]]);
        var mf0 = Number((yc - Math.floor(yc)).toPrecision(15));
        if (isFinite(mf0) && mf0 > 0) marker.array[0][0] = 10 + mf0;
        return marker;
      }
      var m = Math.min(Math.floor(yc), MAX_SAFE_INTEGER);
      // ε₀[y] is a tower of y ω's, and the last one is a limit too: x{ε₀[y]}y is
      // x{ω^ω^…^ω^y}y with y-1 ω's under the y.  For y = 3 that is ω^(ω³), the
      // same marker aperixxate(3) carries; 10.epsilonate(10) is a tower of ten ω's.
      // A fractional height interpolates through r0[0] = 10+f (the v2.0.2 convention).
      var marker = Q._layerMarker([m], m, []);
      var mf = Number((yc - Math.floor(yc)).toPrecision(15));
      if (isFinite(mf) && mf > 0) marker.array[0][0] = 10 + mf;
      return marker;
    }
    // ordinal / out-of-range operand: ε₀ passes the library ceiling → Infinity
    // (README: "Results > epsilonate(MSI) will return Infinity")
    return MetaNum.POSITIVE_INFINITY.clone();
  };
  Q.epsilonate = Q.epsl = Q.hepsl = function (x, y) {
    return new MetaNum(x).epsilonate(y);
  };

  P.inv_epsilonate = P.i_epsl = P.iepsl = function (z) {
    var x = this.clone();
    z = new MetaNum(z);
    if (x.isNaN() || z.isNaN()) return MetaNum.NaN.clone();
    // standard marker: layer = y-1 with the de-layered tower row [1,10,1]
    if (x.layer >= 1) {
      for (var k = x.array.length - 1; k >= 1; k--) {
        var rw = x.array[k];
        if (rw.length === 3 && rw[0] === 1 && rw[2] === 1 && (rw[1] || 0) >= 2) {
          return new MetaNum(x.layer + 1);
        }
      }
    }
    if (x.array.length >= 2) {
      // For ordinal y: find [1, 0, 1] marker and return y
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length >= 3 && row[1] === 0 && row[2] === 1 && row[0] === 1) {
          var result = x.clone();
          result.array.splice(i, 1);
          result.normalize();
          if (result.array.length <= 1) result.layer = 0;
          return result;
        }
      }
      // For finite y: find [1, yn, 1] and return yn
      for (var i = x.array.length - 1; i >= 1; i--) {
        var row = x.array[i];
        if (row.length === 3 && row[0] === 1 && row[2] === 1 && row[1] > 0) {
          return new MetaNum(row[1]);
        }
      }
    }
    return null;
  };
  Q.inv_epsilonate = Q.i_epsl = Q.iepsl = function (x, z) {
    return new MetaNum(x).inv_epsilonate(z);
  };

  function installOrdinalLogAdapters() {
    OPERATION_DESCRIPTORS.forEach(function (descriptor) {
      descriptor.structuralDecoder = P["inv_" + descriptor.op] || null;
      descriptor.logNames.forEach(function (name) {
        P[name] = function (z, options) {
          return dispatchInverse(this, z, null, descriptor, "log", options);
        };
        Q[name] = function (x, z, options) {
          var rejected = inverseStaticTargetRejected(x, "log", options);
          if (rejected) return rejected;
          return new MetaNum(x)[name](z, options);
        };
      });
    });
  }
  installOrdinalLogAdapters();


  P.choose = function (other) {
    var x = this.clone();
    other = new MetaNum(other);
    if (x.isNaN() || other.isNaN()) return MetaNum.NaN.clone();
    if (x.sign === -1 || x.sign === -2 || other.sign === -1 || other.sign === -2) return MetaNum.ZERO.clone();
    if (other.eq(MetaNum.ZERO) || x.eq(other)) return MetaNum.ONE.clone();
    if (x.lt(other)) return MetaNum.ZERO.clone();
    // n(n-1)…(n-k+1) / k! as a product while k or n-k is small. The factorials
    // below have more digits than a double holds and cancel to nothing for a
    // large n: choose(1e15, 1) was 1.
    var n = x.toNumber(), k = other.toNumber();
    if (isFinite(n) && Number.isInteger(n) && Number.isInteger(k)) {
      if (k > n - k) k = n - k;
      if (k === 0) return MetaNum.ONE.clone();
      if (k <= 1000) {
        var result = 1, log = 0;
        for (var i = 0; i < k; i++) {
          result = result * (n - i) / (i + 1);
          if (result > 1e290 / n) { log += Math.log10(result); result = 1; }
        }
        return log === 0 ? new MetaNum(result) : MetaNum.TEN.pow(log + Math.log10(result));
      }
      // Stirling's series for the three factorials, with the large terms that
      // cancel taken out: ln C = k ln(n/k) - (n-k) ln(1 - k/n) + ...
      var rest = n - k;
      var lnC = k * Math.log(n / k) - rest * Math.log1p(-k / n) +
        0.5 * (Math.log(n / rest) - Math.log(2 * Math.PI) - Math.log(k)) + (1 / n - 1 / k - 1 / rest) / 12;
      return MetaNum.TEN.pow(lnC * Math.LOG10E);
    }
    // past the double range n - i is n: n^k / k!
    if (!isFinite(n) && isFinite(k)) return x.pow(k).div(other.fact());
    return x.fact().div(other.fact().mul(x.sub(other).fact()));
  };
  Q.choose = function (x, y) {
    return new MetaNum(x).choose(y);
  };

  P.toNumber = function () {
    if (this.sign === -1) return -this.abs().toNumber();
    if (this.isNaN()) return NaN;
    if (this.sign === -2) return -this.abs().toNumber();
    if (this.isInfinite()) return Infinity;
    if (isSmall(this)) {
      // Small value: very close to 0
      if (this.layer > 0) return 0;
      if (this.array.length > 1) return 0;
      var r0 = this.array[0];
      if (r0.length === 1) {
        // Simple small value: 1/r0[0]
        return 1 / r0[0];
      }
      if (r0.length === 2 && r0[1] === 1) return Math.pow(10, -r0[0]);
      return 0;
    }
    if (this.layer > 0) return Infinity;
    if (this.array.length > 1) return Infinity;
    var r0 = this.array[0];
    if (r0.length === 1) return r0[0];
    if (r0.length === 2 && r0[1] == 1 && r0[0] < 309) {
      var v = Math.pow(10, r0[0]);
      return r0[0] >= MAX_E && v < 9007199254740992 ? 9007199254740992 : v;
    }
    return Infinity;
  };
  Q.toNumber = function (x) {
    return new MetaNum(x).toNumber();
  };

  P.valueOf = function () {
    return this.toString();
  };

  P.toString = function () {
    function formatCount(pattern, count) {
      return count >= 4 ? pattern + "^" + count : pattern.repeat(count);
    }
    function formatFiniteOps(r0) {
      // Find the highest level
      var highest = -1;
      for (var i = r0.length - 1; i >= 1; i--) {
        if (r0[i] > 0) { highest = i; break; }
      }
      if (highest === -1) return "";

      // If highest level is 23+, use normalized Aa notation
      if (highest >= 23) {
        var coeff = r0[highest];
        var pow9 = 9;
        for (var i = highest - 1; i >= 1; i--) {
          coeff += (r0[i] || 0) / pow9;
          pow9 *= 9;
        }
        // Carry: if coeff >= 9, move to next level
        var level = highest;
        while (coeff >= 9) {
          coeff /= 9;
          level++;
        }
        // Format coefficient
        var coeffStr;
        if (Math.abs(coeff - Math.round(coeff)) < 1e-12 && Math.round(coeff) <= Number.MAX_SAFE_INTEGER) {
          coeffStr = String(Math.round(coeff));
        } else {
          coeffStr = decimalPlaces(coeff, 8);
        }
        return coeffStr + "Aa" + level;
      }

      // Letter notation for levels <= 22
      var parts = [];
      for (var i = highest; i >= 1; i--) {
        if (r0[i] > 0) {
          var letter = String.fromCharCode(68 + i);
          var token = formatCount(letter, r0[i]);
          parts.push(token);
        }
      }
      if (parts.length === 0) return "";
      var hasPower = false;
      for (var j = 0; j < parts.length; j++) {
        if (parts[j].indexOf("^") !== -1) { hasPower = true; break; }
      }
      var sep = hasPower ? " " : "";
      return parts.join(sep) + (hasPower ? " " : "");
    }
    // Helper: format a MetaNum as scientific notation (AeB)
    function formatExponent(num) {
      if (isSimple(num)) {
        var val = num.toNumber();
        if (isFinite(val) && val !== 0) {
          return val.toExponential(6).replace(/\+/g, '');
        }
      }
      if (num.layer === 0 && num.array.length === 1) {
        var r0 = num.array[0];
        if (r0.length === 2) {
          // E notation: array is [mantissa, 1], value = 10^mantissa
          var m = r0[0];
          if (Number.isInteger(m)) {
            return "1E" + m;
          }
          var mant = Math.pow(10, m % 1);
          var exp = Math.floor(m);
          return mant.toPrecision(6).replace(/0+$/, '').replace(/\.$/, '') + "E" + exp;
        }
      }
      // Fallback: use native toString
      return num.toString();
    }
    if (this.isNaN()) return "NaN";
    if (this.isInfinite()) return this.sign === -1 || this.sign === -2 ? "-Infinity" : "Infinity";

    if (this.eq(MetaNum.ZERO)) return "0";

    if (this.sign === -1 || this.sign === -2) return "-" + this.abs().toString();

    if (isSmall(this)) {
      // Three tiers of small value display
      var recip = this.clone();
      recip.sign = 1;  // Get the reciprocal (large number)
      var mag = recip.log10();  // log10(reciprocal) = magnitude exponent
      var maxSf = new MetaNum(MAX_SAFE_INTEGER);
      var eMaxSf = MetaNum.pow(MetaNum.TEN, maxSf);
      
      // Tier 1: |x| > 1e-MAX_SAFE_INTEGER → -log10(|x|) < MAX_SAFE_INTEGER → mag < MAX_SAFE_INTEGER
      if (mag.lt(maxSf)) {
        var expVal = mag.toNumber();
        if (Number.isFinite(expVal)) {
          if (Number.isInteger(expVal)) {
            return "1E-" + String(Math.round(expVal));
          }
          // Non-integer: normalize so mantissa is in [1, 10)
          var frac = expVal - Math.floor(expVal);
          var mantissa = Math.pow(10, 1 - frac);
          var intExp = Math.floor(expVal) + 1;
          var mantStr = mantissa.toPrecision(6).replace(/0+$/, '').replace(/\.$/, '');
          return mantStr + "E-" + intExp;
        }
      }
      
      // Tier 2: MAX_SAFE_INTEGER ≤ mag < 10^MAX_SAFE_INTEGER
      if (!mag.isInfinite() && mag.gte(maxSf) && mag.lt(eMaxSf)) {
        // Format mag in scientific notation for the "e-AeB" format
        var expStr = formatExponent(mag);
        return "E-" + expStr;
      }
      
      // Tier 3: mag ≥ 10^MAX_SAFE_INTEGER → display as reciprocal
      if (recip.layer === 0 && recip.array.length === 1 && recip.array[0].length === 1) {
        return recip.array[0][0] + "⁻¹";
      }
      return recip.toString() + "⁻¹";
    }

    if (this.layer > 0) {
      var LAYER_SYMBOLS = {1: '!', 2: '@', 3: '#', 4: '$', 5: '%', 6: '&', 7: '~', 8: '<', 9: '>', 10: '?'};
      var sym = this.layer <= 10 ? LAYER_SYMBOLS[this.layer] : null;
      
      // Layer >= 11: a whole αεβ, or the stored marker as {m}ε{n}; anything else has no exact text but JSON
      if (this.layer >= 11) {
        var topRow = this.array[this.array.length - 1];
        if (this.array.length === 1 && topRow.length === 2 && topRow[1] >= 99 && topRow[1] <= MAX_SAFE_INTEGER) {
          return "{" + topRow[1] + "}\u03B5{" + this.layer + "}";
        }
        if (this.array.length === 2 && this.array[0].length === 1 && this.array[0][0] === 10 && topRow.length > 2 &&
            topRow[0] === 1 && topRow[topRow.length - 1] === 1 && topRow.slice(1, -1).every(function (c) { return c === 0; })) {
          return "{" + (topRow.length - 2) + "}\u03B5{" + this.layer + "}";
        }
        var topped = this.array.length === 1 ? 1 : topRow.length - 1;
        if (topped < 10 && Q._atLevel(topped, this.layer + 1).eq(this)) return topped + "\u03B5" + (this.layer + 1);
        return JSON.stringify({ sign: 1, array: this.array, layer: this.layer });
      }
      
      // Layers 1-10: check for special ε compact format first
      // Special case: r0 stores ordinal level directly [coeff, m] with 99 <= m <= MAX_SAFE_INTEGER
      if (sym && this.array.length === 1 && this.array[0].length === 2 &&
          this.array[0][1] >= 99 && this.array[0][1] <= Number.MAX_SAFE_INTEGER) {
        return "{" + this.array[0][1] + "}\u03B5{" + (this.layer - 1) + "}";
      }

      // Layers 1-10: check for mεn format (ω^ε representation)
      if (sym && this.array.length === 2 && this.array[0].length === 1 && this.array[0][0] === 10) {
        var lastRow = this.array[1];
        // Check if last row is [1, 0_repeated_m, 1] pattern
        if (lastRow[0] === 1 && lastRow[lastRow.length - 1] === 1) {
          var allZeros = true;
          for (var ei = 1; ei < lastRow.length - 1; ei++) {
            if (lastRow[ei] !== 0) { allZeros = false; break; }
          }
          if (allZeros) {
            var m = lastRow.length - 2; // number of zeros
            return "{" + m + "}\u03B5{" + this.layer + "}";
          }
        }
      }

      // Layers 1-10: try letter notation
      if (sym && this.array.length >= 2) {
        var ordTokens = [];
        var validLetter = true;
        
        for (var i = this.array.length - 1; i >= 1; i--) {
          var row = this.array[i];
          if (row.length < 3) { validLetter = false; break; }
          var diag = row[row.length - 1];
          var countVals = row[0];
          var vals = row.slice(1, row.length - 1);
          var n = vals.length;
          
          if (diag < 1 || diag > 26) { validLetter = false; break; }
          
          var U = String.fromCharCode(64 + diag);
          var allZero = true;
          var anyLarge = false;
          var largeVal = -1;
          for (var j = 0; j < n; j++) {
            if (vals[j] > 25) { anyLarge = true; largeVal = vals[j]; }
            if (vals[j] !== 0) allZero = false;
          }
          
          var token;
          if (allZero) {
            token = n > 26 ? U + "a" + n : U + "a".repeat(n);
          } else if (anyLarge && n === 1) {
            // Compact format: single large value
            token = U + "a" + largeVal;
          } else {
            var lower = "";
            var ok = true;
            for (var j = n - 1; j >= 0; j--) {
              if (vals[j] > 25) { ok = false; break; }
              lower += String.fromCharCode(97 + vals[j]);
            }
            if (!ok) { validLetter = false; break; }
            token = U + lower;
          }
          if (countVals > 1) {
            token = countVals >= 4 ? token + "^" + countVals : token.repeat(countVals);
          }
          ordTokens.push(token);
        }
        
        if (validLetter && ordTokens.length > 0) {
          var finOps = formatFiniteOps(this.array[0]);
          var hasAa = finOps && finOps.indexOf("Aa") !== -1;
          var baseStr = "";
          if (!hasAa) {
            if (this.array[0].length === 1) {
              baseStr = String(this.array[0][0]);
            } else if (finOps !== "" && this.array[0].length >= 1 && this.array[0][0] > 0) {
              baseStr = String(this.array[0][0]);
            }
          }
          // Always include layer symbol for layers 1-10
          if (this.layer >= 1 && finOps === "" && baseStr !== "") {
            // "^count" tokens are space-separated (see the layer-0 path)
            var hasPowS = false;
            for (var ps = 0; ps < ordTokens.length; ps++) {
              if (ordTokens[ps].indexOf("^") !== -1) { hasPowS = true; break; }
            }
            return sym + ordTokens.join(hasPowS ? " " : "") + (hasPowS ? " " : "") + baseStr;
          }
          // "^count" tokens are space-separated so the parser can split the
          // count from the trailing base digits (see the layer-0 path).
          var hasPowL = false;
          for (var pl = 0; pl < ordTokens.length; pl++) {
            if (ordTokens[pl].indexOf("^") !== -1) { hasPowL = true; break; }
          }
          var bodyL = ordTokens.join(hasPowL ? " " : "");
          if (hasPowL && (finOps || baseStr)) bodyL += " ";
          // ("#Ab^8 Aa^8 M^8 ... 10" is not read; the array form below is)
          if (!hasPowL && finOps.indexOf("^") === -1) return sym + bodyL + (finOps ? finOps : "") + baseStr;
        }
      }
      
      // Ultimate fallback: array notation with layer symbol
      var s = (this.layer <= 10 ? LAYER_SYMBOLS[this.layer] || ("!".repeat(this.layer)) : "E" + this.layer) + " ";
      for (var i = 0; i < this.array.length; i++) {
        if (i > 0) s += " ";
        s += "[" + this.array[i].join(",") + "]";
      }
      return s;
    }

    if (this.array.length <= 1) {
      var r0 = this.array[0];

      if (r0.length === 1) return String(r0[0]);

      if (r0.length >= 24) {
        // Find highest level with non-zero value
        var highest = -1;
        for (var j = r0.length - 1; j >= 1; j--) {
          if (r0[j] && r0[j] !== 0) { highest = j; break; }
        }
        if (highest >= 23) {
          // Normalized Aa notation: absorb all lower levels into coefficient
          var coeff = r0[highest];
          var pow9 = 9;
          for (var j = highest - 1; j >= 1; j--) {
            coeff += (r0[j] || 0) / pow9;
            pow9 *= 9;
          }
          var level = highest;
          while (coeff >= 9) {
            coeff /= 9;
            level++;
          }
          var coeffStr;
          if (Math.abs(coeff - Math.round(coeff)) < 1e-12 && Math.round(coeff) <= Number.MAX_SAFE_INTEGER) {
            coeffStr = String(Math.round(coeff));
          } else {
            coeffStr = decimalPlaces(coeff, 8);
          }
          return coeffStr + "Aa" + level;
        }
        // Fallback: letter notation for all levels
        var result = "";
        for (var j = r0.length - 1; j >= 1; j--) {
          if (!r0[j] || r0[j] === 0) continue;
          var letter = String.fromCharCode(68 + j);
          if (r0[j] > 3) {
            result += letter + "^" + r0[j] + " ";
          } else {
            result += letter.repeat(r0[j]);
          }
        }
        result += decimalPlaces(r0[0], 6);
        return result;
      }

      var result = "";
      for (var j = r0.length - 1; j >= 1; j--) {
        if (!r0[j] || r0[j] === 0) continue;
        if (j <= 22) {
          var letter = String.fromCharCode(68 + j);
          if (r0[j] > 3) {
            result += letter + "^" + r0[j] + " ";
          } else {
            result += letter.repeat(r0[j]);
          }
        } else {
          result += r0[j] + "Aa" + j + " ";
        }
      }
      result += decimalPlaces(r0[0], 6);
      return result;
    }

    // Layer 0 with ordinal rows: try letter notation
    if (this.array.length > 1) {
      // Check if all ordinal rows are 2-element [count, value] (h10 ω-level format)
      var allTwoElement = true;
      for (var i = 1; i < this.array.length; i++) {
        if (this.array[i].length !== 2) { allTwoElement = false; break; }
      }
      if (allTwoElement) {
        // Check for truncation pattern: array[0] = [10] placeholder
        var isTruncated = this.array[0].length === 1 && this.array[0][0] === 10;
        if (isTruncated) {
          // Show only the last row: count Aa value, on its 10. ("3Aa58" alone is the mantissa form, 10{58}10{58}10,
          // and "1Aa58" is 10.)
          var lastRow = this.array[this.array.length - 1];
          return lastRow[0] + "Aa" + lastRow[1] + " 10";
        }
        // Non-truncated: show all rows as space-separated "countAalevel"
        // tokens (count always included, so the parser can re-split them)
        var tokens = [];
        for (var i = this.array.length - 1; i >= 1; i--) {
          var row = this.array[i];
          tokens.push(row[0] + "Aa" + row[1]);
        }
        var finOps = formatFiniteOps(this.array[0]);
        var hasAa = finOps && finOps.indexOf("Aa") !== -1;
        var baseNum = hasAa ? "" : decimalPlaces(this.array[0][0], 6);
        var tokStr = tokens.join(" ");
        if (tokStr !== "" && (finOps !== "" || baseNum !== "")) tokStr += " ";
        return tokStr + (finOps ? finOps : "") + baseNum;
      }
      
      var ordTokens = [];
      var validLetter = true;
      var useExclaim = false;
      
      for (var i = this.array.length - 1; i >= 1; i--) {
        var row = this.array[i];
        if (row.length < 3) { validLetter = false; break; }
        var diag = row[row.length - 1];
        var countVals = row[0];
        var vals = row.slice(1, row.length - 1);
        var n = vals.length;
        
        if (diag < 1 || diag > 26) { validLetter = false; break; }
        
        var U = String.fromCharCode(64 + diag);
        var allZero = true;
        var anyLarge = false;
        for (var j = 0; j < n; j++) {
          if (vals[j] > 25) { anyLarge = true; }
          if (vals[j] !== 0) allZero = false;
        }
        if (anyLarge) { validLetter = false; break; }
        if (!validLetter) break;
        
        var token;
        if (allZero) {
          if (n > 26) {
            useExclaim = true;
            token = U + "a" + n;
          } else {
            token = U + "a".repeat(n);
          }
        } else {
          var lower = "";
          for (var j = n - 1; j >= 0; j--) {
            lower += String.fromCharCode(97 + vals[j]);
          }
          token = U + lower;
        }
        if (countVals > 1) {
          token = countVals >= 4 ? token + "^" + countVals : token.repeat(countVals);
        }
        ordTokens.push(token);
      }
      
      if (validLetter) {
        var finOps = formatFiniteOps(this.array[0]);
        var hasAa = finOps && finOps.indexOf("Aa") !== -1;
        var prefix = useExclaim ? "!" : "";
        var baseNum = (useExclaim || hasAa) ? "" : decimalPlaces(this.array[0][0], 6);
        // Tokens carrying an explicit "^count" are space-separated (same rule
        // as formatFiniteOps) so the parser can tell the count from the
        // trailing base digits: "Ijj^8 Iji^8 … Iib^8 10", not "Iib^810".
        var hasPow = false;
        for (var pi = 0; pi < ordTokens.length; pi++) {
          if (ordTokens[pi].indexOf("^") !== -1) { hasPow = true; break; }
        }
        var body = ordTokens.join(hasPow ? " " : "");
        if (hasPow && (finOps || baseNum)) body += " ";
        return prefix + body + (finOps ? finOps : "") + baseNum;
      }
    }

    if (this.array.length === 2 &&
        this.array[0].length === 1 && this.array[0][0] === 10 &&
        this.array[1].length === 2) {
      return this.array[1][0] + "Aa" + this.array[1][1];
    }

    var multiResult = "";
    for (var i = 0; i < this.array.length; i++) {
      if (i > 0) multiResult += " ";
      multiResult += "[" + this.array[i].join(",") + "]";
    }
    return multiResult;
  };

  P.toJSON = function () {
    if (MetaNum.serializeMode === 0) {
      // JSON has no NaN or Infinity: JSON.stringify writes both as null, which
      // reads back as 0. Write them as strings.
      if (this.isNaN()) return { sign: 1, array: [["NaN"]], layer: 0 };
      if (this.isInfinite()) return { sign: this.sign < 0 ? -1 : 1, array: [["Infinity"]], layer: 0 };
      return {
        sign: this.sign,
        array: deepCloneArray(this.array),
        layer: this.layer
      };
    } else {
      return this.toString();
    }
  };

  P.toStringWithDecimalPlaces = function (places) {
    if (this.sign === -1 || this.sign === -2) return "-" + this.abs().toStringWithDecimalPlaces(places);
    if (this.isNaN()) return "NaN";
    if (this.isInfinite()) return "Infinity";
    if (isSimple(this)) {
      var v = decimalPlaces(magnitudeOf(this), places);   // sub-unit r0 = reciprocal
      if (Number.isFinite(v)) return v.toString();
    }
    return this.toString();
  };

  // dlsdl letter-notation formatting (format-metanum.js, README "Format"
  // section). The module is resolved lazily to avoid a circular require:
  // format-metanum reads the MetaNum constructor from the global scope.
  //   MetaNum("G600").format()      → "1.000G600"
  //   MetaNum.hardy(4166).format()  → "2.397G5"
  P.format = function (precision, small) {
    var formatter = null;
    if (typeof require == 'function') {
      try { formatter = require('./format-metanum.js').format; } catch (e) { formatter = null; }
    }
    if (!formatter && typeof format === 'function') formatter = format;   // browser bundle
    if (!formatter) {
      // No formatter available (bare browser include): fall back to the plain
      // decimal expansion rather than throwing ReferenceError.
      var plain = this.toNumber();
      return isFinite(plain) ? String(plain) : this.toString();
    }
    return formatter(this, precision, small);
  };

  // Up to the double range these are Number's own; toFixed there writes every digit.
  // Above it a number 10^e still has an exponential form; larger ones have none.
  function numberText(x, write, exponential) {
    if (x.sign === -1 || x.sign === -2) return "-" + numberText(x.abs(), write, exponential);
    if (x.isNaN()) return "NaN";
    if (x.isInfinite()) return "Infinity";
    var plain = x.toNumber();
    if (isFinite(plain)) return write(plain);
    var r0 = x.array[0];
    if (!exponential || x.layer > 0 || x.array.length > 1 || r0.length !== 2 || r0[1] !== 1 || r0[0] >= 1e15) return x.toString();
    var mantissa = Math.pow(10, r0[0] % 1), exponent = Math.floor(r0[0]);
    var text = exponential(mantissa);
    if (parseFloat(text) >= 10) { text = exponential(1); exponent++; }
    return text.replace(/e.*$/, "") + "e+" + exponent;
  }

  P.toExponential = function (places) {
    return numberText(this, function (v) { return v.toExponential(places); }, function (m) { return m.toExponential(places); });
  };

  P.toFixed = function (places) {
    return numberText(this, function (v) {
      if (Math.abs(v) < 1e21) return v.toFixed(places);
      return BigInt(v).toString() + (places > 0 ? "." + "0".repeat(places) : "");
    });
  };

  P.toPrecision = function (places) {
    return numberText(this, function (v) { return v.toPrecision(places); }, function (m) {
      return places === undefined ? String(m) : m.toPrecision(places);
    });
  };

  P.toHyperE = function () {
    if (this.isNaN()) return "NaN";
    if (this.sign === -1 || this.sign === -2) return "-" + this.abs().toHyperE();
    if (this.isInfinite()) return "Infinity";
    if (isSimple(this)) {
      var v = magnitudeOf(this);   // sub-unit r0 holds the reciprocal
      // Ea means 10^a, so an exact power of ten is E<k>.  Any other plain
      // number is written as itself: a rounded log10 ("E4.091491" for 12345)
      // names a different number.
      var k = Math.round(Math.log10(v));
      if (k >= 1 && Math.pow(10, k) === v) return "E" + String(k);
      return String(v);
    }
    // Hyper-E has no faithful compact form for ordinal rows / ε layers; keep
    // the exact MetaNum spelling instead of emitting a bogus E…#… chain.
    if (this.layer > 0) return this.toString();
    // A sub-unit value stores its reciprocal: 10^-320 is r0 = [320, 1], "E-320".
    // Past that, the reciprocal is spelled and marked "⁻¹", as toBeaf() does.
    // (slog() below is only defined for the value at or above 1.)
    if (this.sign === 2) {
      var sr = this.array[0];
      if (this.array.length === 1 && sr.length === 2 && sr[1] === 1) return "E-" + String(sr[0]);
      var recip = this.clone();
      recip.sign = 1;
      return recip.toHyperE() + "\u207B\u00B9";
    }
    if (this.array.length === 1 && this.array[0].length >= 2) {
      var row = this.array[0];
      var a = row[0];
      var k = row[1];
      // A pure 10^ tower [a, k] (all higher entries are zero) is Ea#k.
      // Canonicalise integer-height tetration to E1#n (10^^n), which is
      // both shorter and round-trippable: 10^^16 = E1#16.
      if (row.length === 2 && isFinite(k) && k === Math.floor(k) && k >= 1) {
        var sl = this.slog();
        if (sl.layer === 0 && sl.array.length === 1 &&
            sl.array[0].length === 1) {
          var n = sl.toNumber();
          if (isFinite(n) && n === Math.floor(n) && n >= 1) {
            return "E1#" + String(n);
          }
        }
        // short towers stay in the ordinary E-prefix form (E16, EE16, …);
        // longer ones use the compact argument form Ea#k.
        if (k <= 4) return "E".repeat(k) + String(a);
        return "E" + String(a) + "#" + String(k);
      }
      // rows with 10^^ / higher levels: no compact faithful form yet
      return this.toString();
    }
    return this.toString();
  };

  Q.fromNumber = function (input) {
    if (typeof input !== "number") throw Error(invalidArgument + "Expected Number");
    var x = new MetaNum();
    x.array = [[Math.abs(input)]];
    x.sign = input < 0 ? -1 : 1;
    x.layer = 0;
    return canonicalizeResult(x.normalize());
  };

  Q.fromArray = function (array, sign, layer) {
    if (!Array.isArray(array)) throw Error(invalidArgument + "Expected Array");
    var x = new MetaNum();
    if (array.length > 0 && !Array.isArray(array[0])) {
      x.array = [array.slice(0)];
    } else {
      x.array = deepCloneArray(array);
    }
    if (typeof sign === "number") {
      if (sign === -2 || sign === 2) x.sign = sign;
      else x.sign = sign < 0 ? -1 : 1;
    } else x.sign = 1;
    if (typeof layer === "number" && isFinite(layer) && layer >= 0) x.layer = Math.floor(layer);
    else x.layer = 0;
    return x.normalize();
  };

  Q.fromObject = function (input) {
    if (typeof input !== "object") throw Error(invalidArgument + "Expected Object");
    if (input === null) return MetaNum.ZERO.clone();
    if (Array.isArray(input)) return MetaNum.fromArray(input);
    if (input instanceof MetaNum) return new MetaNum(input);
    if (!(input.array instanceof Array)) throw Error(invalidArgument + "Expected that property 'array' exists");
    // Non-finite values as toJSON() writes them
    if (input.array.length === 1 && input.array[0] instanceof Array && input.array[0].length === 1) {
      var only = input.array[0][0];
      if (only === "NaN") return MetaNum.NaN.clone();
      if (only === "Infinity") {
        return (input.sign < 0 ? MetaNum.NEGATIVE_INFINITY : MetaNum.POSITIVE_INFINITY).clone();
      }
    }
    var x = new MetaNum();
    x.array = deepCloneArray(input.array);
    x.sign = typeof input.sign === "number" ?
      (input.sign === 2 || input.sign === -2 ? input.sign : (input.sign < 0 ? -1 : 1)) : 1;
    x.layer = typeof input.layer === "number" && isFinite(input.layer) && input.layer >= 0 ? Math.floor(input.layer) : 0;
    return x.normalize();
  };

  Q.fromJSON = function (input) {
    if (typeof input === "object") return MetaNum.fromObject(input);
    if (typeof input !== "string") throw Error(invalidArgument + "Expected String");
    var parsedObject;
    try {
      parsedObject = JSON.parse(input);
    } catch (e) {
      throw Error(invalidArgument + "Invalid JSON string");
    }
    // serializeMode 1 writes toString() text
    if (typeof parsedObject === "string") return MetaNum.fromString(parsedObject);
    return MetaNum.fromObject(parsedObject);
  };

  Q.hyper = function (n, a, b) {
    if (n === undefined) n = 2;
    n = new MetaNum(n);
    a = new MetaNum(a);
    b = new MetaNum(b);
    if (n.isNaN() || a.isNaN() || b.isNaN()) return MetaNum.NaN.clone();
    if (n.eq(MetaNum.ZERO)) return b.add(MetaNum.ONE);
    if (n.eq(MetaNum.ONE)) return a.add(b);
    if (n.eq(2)) return a.mul(b);
    if (n.eq(3)) return a.pow(b);
    if (n.eq(4)) return a.tetr(b);
    if (n.eq(5)) return a.pent(b);
    return MetaNum.arrow(a, n.sub(2), b);
  };

  function maxAffordableSeries(resourcesAvailable, firstPrice, cost, decreasingSupremum, estimate) {
    if (resourcesAvailable.lt(firstPrice)) return MetaNum.ZERO.clone();
    // A closed-form estimate, when the caller has one, is checked against cost()
    // and nudged by one each way for rounding; the search below is the fallback.
    // (Binary search alone took ~130 cost() calls for 1e40 of resources.)
    // Past 2^53 consecutive counts are the same double, so none can be checked
    // against the next: the estimate is the answer there (this returned NaN).
    var unchecked = MetaNum.NaN.clone();
    if (estimate !== undefined && !estimate.isNaN() && estimate.isFinite() && estimate.gte(MetaNum.ZERO)) {
      var e0 = estimate.floor();
      if (estimate.gte(MetaNum.MAX_SAFE_INTEGER)) return e0;
      if (estimate.gte(1e15)) unchecked = e0; // costs of neighbours can round alike from here
      var tries = [e0, e0.sub(MetaNum.ONE), e0.add(MetaNum.ONE)];
      for (var t = 0; t < tries.length; t++) {
        var k = tries[t];
        if (k.gte(MetaNum.ZERO) && cost(k).lte(resourcesAvailable) && cost(k.add(MetaNum.ONE)).gt(resourcesAvailable)) return k;
      }
    }
    var low = MetaNum.ZERO.clone();
    var high;
    if (decreasingSupremum === undefined) {
      high = resourcesAvailable.div(firstPrice).floor().add(MetaNum.ONE);
    } else {
      if (resourcesAvailable.gte(decreasingSupremum)) return MetaNum.POSITIVE_INFINITY.clone();
      high = MetaNum.ONE.clone();
      var expanded = false;
      for (var expand = 0; expand < 2048; expand++) {
        if (cost(high).gt(resourcesAvailable)) {
          expanded = true;
          break;
        }
        high = high.mul(2);
      }
      if (!expanded) return MetaNum.NaN.clone();
    }
    var settled = false;
    for (var iteration = 0; iteration < 2048; iteration++) {
      if (high.sub(low).lte(MetaNum.ONE)) {
        settled = true;
        break;
      }
      var mid = low.add(high).div(2).floor();
      if (mid.lte(low) || mid.gte(high)) return unchecked;
      if (cost(mid).lte(resourcesAvailable)) low = mid;
      else high = mid;
    }
    if (!settled && high.sub(low).gt(MetaNum.ONE)) return unchecked;
    if (cost(low).lte(resourcesAvailable) && cost(low.add(MetaNum.ONE)).gt(resourcesAvailable)) return low;
    return unchecked;
  }

  Q.affordGeometricSeries = function (resourcesAvailable, priceStart, priceRatio, currentOwned) {
    resourcesAvailable = new MetaNum(resourcesAvailable);
    priceStart = new MetaNum(priceStart);
    priceRatio = new MetaNum(priceRatio);
    currentOwned = new MetaNum(currentOwned);
    if (resourcesAvailable.isNaN() || priceStart.isNaN() || priceRatio.isNaN() || currentOwned.isNaN() ||
        !resourcesAvailable.isFinite() || !priceStart.isFinite() || !priceRatio.isFinite() || !currentOwned.isFinite() ||
        resourcesAvailable.isneg() || priceStart.lte(MetaNum.ZERO) || priceRatio.lte(MetaNum.ZERO) ||
        currentOwned.isneg() || !currentOwned.isint()) return MetaNum.NaN.clone();
    var firstPrice = priceStart.mul(priceRatio.pow(currentOwned));
    if (priceRatio.eq(MetaNum.ONE)) return resourcesAvailable.div(firstPrice).floor().max(MetaNum.ZERO);
    var cost = function (n) { return Q.sumGeometricSeries(n, firstPrice, priceRatio); };
    var supremum = priceRatio.lt(MetaNum.ONE) ? firstPrice.div(MetaNum.ONE.sub(priceRatio)) : undefined;
    // firstPrice·(r^n − 1)/(r − 1) <= resources  ⇔  n <= log_r(resources·(r − 1)/firstPrice + 1),
    // which is also the bound for r < 1 (both logs negative).
    var estimate = resourcesAvailable.mul(priceRatio.sub(MetaNum.ONE)).div(firstPrice).add(MetaNum.ONE)
      .log10().div(priceRatio.log10());
    return maxAffordableSeries(resourcesAvailable, firstPrice, cost, supremum, estimate);
  };

  Q.affordArithmeticSeries = function (resourcesAvailable, priceStart, priceAdd, currentOwned) {
    resourcesAvailable = new MetaNum(resourcesAvailable);
    priceStart = new MetaNum(priceStart);
    priceAdd = new MetaNum(priceAdd);
    currentOwned = new MetaNum(currentOwned);
    if (resourcesAvailable.isNaN() || priceStart.isNaN() || priceAdd.isNaN() || currentOwned.isNaN() ||
        !resourcesAvailable.isFinite() || !priceStart.isFinite() || !priceAdd.isFinite() || !currentOwned.isFinite() ||
        resourcesAvailable.isneg() || priceStart.lte(MetaNum.ZERO) || priceAdd.isneg() ||
        currentOwned.isneg() || !currentOwned.isint()) return MetaNum.NaN.clone();
    var firstPrice = priceStart.add(priceAdd.mul(currentOwned));
    if (priceAdd.eq(MetaNum.ZERO)) return resourcesAvailable.div(firstPrice).floor().max(MetaNum.ZERO);
    var cost = function (n) { return Q.sumArithmeticSeries(n, firstPrice, priceAdd); };
    // (a/2)·n^2 + q·n <= resources with a = priceAdd and q = firstPrice − a/2. Of the two
    // spellings of the root, take the one without a subtraction of close values.
    var q = firstPrice.sub(priceAdd.div(2));
    var root = q.mul(q).add(priceAdd.mul(resourcesAvailable).mul(2)).sqrt();
    var estimate = q.gte(MetaNum.ZERO)
      ? resourcesAvailable.mul(2).div(q.add(root))
      : root.sub(q).div(priceAdd);
    return maxAffordableSeries(resourcesAvailable, firstPrice, cost, undefined, estimate);
  };

  Q.sumGeometricSeries = function (numItems, start, ratio, numItemsStart) {
    if (numItemsStart === undefined) numItemsStart = 0;
    numItems = new MetaNum(numItems);
    start = new MetaNum(start);
    ratio = new MetaNum(ratio);
    numItemsStart = new MetaNum(numItemsStart);
    var n = numItems.sub(numItemsStart);
    if (n.lte(MetaNum.ZERO)) return MetaNum.ZERO.clone();
    if (ratio.eq(MetaNum.ONE)) return start.mul(n);
    return start.mul(MetaNum.ONE.sub(ratio.pow(n))).div(MetaNum.ONE.sub(ratio));
  };

  Q.sumArithmeticSeries = function (numItems, start, add, numItemsStart) {
    if (numItemsStart === undefined) numItemsStart = 0;
    numItems = new MetaNum(numItems);
    start = new MetaNum(start);
    add = new MetaNum(add);
    numItemsStart = new MetaNum(numItemsStart);
    var n = numItems.sub(numItemsStart);
    if (n.lte(MetaNum.ZERO)) return MetaNum.ZERO.clone();
    return n.mul(start).add(add.mul(n).mul(n.sub(MetaNum.ONE)).div(2));
  };

  Q.choose = function (x, y) {
    return new MetaNum(x).choose(y);
  };

  Q.fromBigInt = function (input) {
    if (typeof BigInt === "undefined") throw Error(metaNumError + "BigInt is not supported in current environment");
    if (typeof input === "bigint") {
      var negative = input < BigInt(0);
      var inputStr = (negative ? -input : input).toString();
      var inputLen = inputStr.length;
      if (inputLen <= LONG_STRING_MIN_LENGTH) {
        return new MetaNum(Number(input));
      }
      // log10LongString() counts every digit; the value is 10^that
      var x = new MetaNum();
      x.array = [[log10LongString(inputStr), 1]];
      x.sign = negative ? -1 : 1;
      x.layer = 0;
      return x.normalize();
    } else {
      throw Error(invalidArgument + "Expected BigInt");
    }
  };

  Q.fromHyperE = function (input) {
    if (typeof input !== "string") throw Error(invalidArgument + "Expected String");
    var s = input.trim();
    var negateIt = false;
    if (s[0] === "-") {
      negateIt = true;
      s = s.substring(1).trim();
    }
    if (s === "NaN" || s === "Infinity") {
      var x = new MetaNum();
      x.array = [[s === "NaN" ? NaN : Infinity]];
      x.sign = negateIt ? -1 : 1;
      return x;
    }
    // The "⁻¹" suffix toHyperE() writes for a sub-unit value past 10^-e.
    var reciprocal = false;
    if (s.charAt(0) === "E" && s.slice(-2) === "\u207B\u00B9") {
      reciprocal = true;
      s = s.slice(0, -2).trim();
    }
    var x;
    if (s.indexOf('#') >= 0) {
      // Ea#b / E1#n (Hyper-E argument form) goes through the fromString path.
      x = MetaNum.fromString(s);
    } else {
      var count = 0;
      while (s[0] === "E") {
        count++;
        s = s.substring(1).trim();
      }
      if (count === 0) {
        return MetaNum.fromString((negateIt ? "-" : "") + s);
      }
      // k leading E's are k applications of 10^: EE100 = 10^10^100.
      var a = s === "" ? NaN : Number(s);
      // 10^-a as the reciprocal of 10^a: the double 10^-320 is subnormal.
      x = a < 0 ? MetaNum.TEN.pow(-a).rec() : MetaNum.TEN.pow(a);
      var applied = 1;
      // A few steps one at a time (the value may start below 1), then the rest
      // of the count goes into the tower entry at once.
      while (applied < count && applied < 8) { x = MetaNum.TEN.pow(x); applied++; }
      if (applied < count && x.sign === 1 && x.layer === 0 && x.array.length === 1 &&
          isFinite(x.array[0][0])) {
        var row = x.array[0].slice(0);
        row[1] = (row[1] || 0) + (count - applied);
        x = MetaNum.fromArray([row], 1, 0);
      }
    }
    if (reciprocal) x = x.rec();
    return negateIt ? x.neg() : x;
  };

  // "AbAb5": ordinal letters, the last one first, on a plain number. Null where a letter has no level here.
  function applyLetterTokens(tokens, number) {
    var value = new MetaNum(number);
    for (var i = tokens.length - 1; i >= 0; i--) {
      var name = tokens[i].token, level = [];
      for (var j = name.length - 1; j >= 1; j--) level.push(name.charCodeAt(j) - 97);
      level.push(name.charCodeAt(0) - 64);
      if (level.length + 1 > MetaNum.maxCols) return null;
      for (var times = tokens[i].rep; times > 0 && (isNumeric(value) || times === tokens[i].rep); times--) {
        // a letter that ends in "a" has 10 for its operand: Aax = 10{x}10
        value = isNumeric(value) && level[0] === 0 ? atLimitLevel(level, value) : Q._hyperopFromOrdinal(MetaNum.TEN, value, level);
      }
      if (times > 0) value = Q._applyOrdinalRows(value, level, times);
    }
    return value;
  }
  // The letter of `level` at a real x. Letters ending in "a" are 10{λ[x]}10, and the next one is Γ(n + h) = P^n(10^h)
  // for the letter P before it. (Between whole numbers 10{ω+1}x is not that: there 10{ω}y is 10{y}y.)
  function letterValue(level, x) {
    if (!isNumeric(x)) return Q._hyperopFromOrdinal(MetaNum.TEN, x, level);
    if (level[0] === 0) return atLimitLevel(level, x);
    var height = x.toNumber(), n = Math.floor(height + 1e-12), before = level.slice();
    if (n < 1 || height - n < 1e-12) return Q._hyperopFromOrdinal(MetaNum.TEN, n < 1 ? x : new MetaNum(n), level);
    before[0]--;
    var value = letterValue(before, new MetaNum(Math.pow(10, height - n)));
    for (n--; n > 0 && isNumeric(value); n--) value = letterValue(before, value);
    if (n > 0) { value = letterValue(before, value); n--; }
    return n > 0 ? Q._applyOrdinalRows(value, before, n) : value;
  }

  // z with 10{level}z = u, for level >= 2
  function arrowHeightOf(level, u) {
    if (u < 10) return Math.log10(u);
    var z = 1;
    while (u > 10) { u = Math.log10(u); z += u > 10 ? 1 : Math.log10(u); }          // 10^^z
    for (var l = 3; l <= level && z > 1; l++) z = 1 + Math.log10(z);
    return z;
  }
  // The x of 10{x}10 = value, where 10{n + f}10 is 10{n + 1}(2 * 5^f). Infinity where the value is no 10{level}height
  // with finite levels.
  function diagonalLevel(value) {
    if (value.layer !== 0) return Infinity;
    var counts = [], r0 = value.array[0], height = Math.log10(r0[0]), small = r0[0] < 10, level = 1;
    for (var i = 1; i < r0.length; i++) if (r0[i] > 0) counts.push([r0[i], i]);
    for (i = 1; i < value.array.length; i++) {
      if (value.array[i].length !== 2) return Infinity;
      counts.push(value.array[i]);
    }
    if (counts.length === 0) return Infinity;
    counts.sort(function (a, b) { return a[1] - b[1]; });
    counts.forEach(function (c) {
      for (; !small && level < c[1]; level++) height = 1 + arrowHeightOf(level + 1, height);
      height = c[0] + (small ? height : 1 + arrowHeightOf(c[1] + 1, height));
      level = c[1] + 1;
      small = false;
    });
    // a height outside [2, 10) belongs to another level: 10{l}h = 10{l-1}(10^(h-1)) up to 2
    for (; height < 2 && level > 1; level--) height = Math.pow(10, height - 1);
    if (height >= 10) height = 1 + arrowHeightOf(++level, height);
    return level - 1 + Math.log(height / 2) / Math.log(5);
  }

  // What format() writes above Z and after a symbol: [symbol][letters]αΓβ, "3.000Ad98", "BaBa1.020J2", "!1.791J5".
  // αΓβ is Γ(β + log10 α), with log5(α/2) for the letters that end in "a"; the letters in front are applied to it
  // from the right. Null for text of another form.
  function readDisplayText(text) {
    var m = text.match(/^([!@#$%&~<>?]?)((?:[A-Z][a-z]*)*)(\d[\d,]*(?:\.\d+)?)([A-Z][a-z]*)(\d[\d,]*)$/);
    if (!m || !m[1] && !m[2] && m[4].length === 1) return null;
    if (/^Aa+$/.test(m[4]) && !m[2] && (!m[1] || m[1] === "!" || Number(m[3].replace(/,/g, "")) <= 2)) return null; // read below, exactly for whole values
    var alpha = Number(m[3].replace(/,/g, "")), beta = Number(m[5].replace(/,/g, ""));
    var layers = m[1] ? "!@#$%&~<>?".indexOf(m[1]) + 1 : 0;
    if (!(alpha > 0 && isFinite(alpha) && isFinite(beta))) return null;
    function apply(name, x) {
      if (name.length === 1) return name < "E" ? null : MetaNum.TEN.arrow(name.charCodeAt(0) - 68)(x);
      var level = [name.charCodeAt(0) - 64];
      for (var j = 1; j < name.length; j++) level.unshift(name.charCodeAt(j) - 97);
      return level.length + 1 > MetaNum.maxCols ? null : letterValue(level, x);
    }
    var limit = m[4].length > 1 && m[4].slice(-1) === "a";
    var value = m[4] === "E" ? readInner(alpha + "e" + beta)
      : m[4].length === 1 && alpha >= 10 ? readInner(m[3] + m[4] + m[5]) : apply(m[4], new MetaNum(Math.max(0, beta + (limit ? Math.log(alpha / 2) / Math.log(5) : Math.log10(alpha)))));
    var names = m[2].match(/[A-Z][a-z]*/g) || [];
    for (var i = names.length - 1; i >= 0 && value !== null; i--) value = apply(names[i], value);
    if (value === null || value.isNaN() || layers === 0) return value;
    // "!" puts one ω^ on the level x of 10{x}10
    var level = diagonalLevel(value);
    if (level < 10 - 1e-9) return level >= 0 ? Q._atLevel(level, layers) : null;
    value = value.clone();
    value.layer += layers;
    return value;
  }

  // 10{λ[x]}10
  function atLimitLevel(level, x) {
    var at = fsCoeffs(level, x.toNumber());
    if (coeffsHaveFraction(at)) {
      var split = Q._resolveFracLevel(at, 10);
      at = split.ord;
      at[0] = (at[0] || 0) + 1;
      return Q._hyperopFromOrdinal(MetaNum.TEN, new MetaNum(2 * Math.pow(5, split.frac)), at);
    }
    return coeffsHaveOmegaPart(at) ? Q._hyperopFromOrdinal(MetaNum.TEN, MetaNum.TEN, at) : MetaNum.TEN.arrow(at[0] || 0)(10);
  }

  // 10{λ}10 where λ is `layer` ω's in a tower topped by the level `index`, read with ω = 10 (23.5 is ω·2 + 3.5).
  // Below ω the tower is one ω shorter: ω^2.5 is the level 10^2.5 = 316.2.
  Q._atLevel = function (index, layer) {
    for (; index < 10 && layer > 0; layer--) index = Number(Math.pow(10, index).toPrecision(14));
    for (; index >= 1e15; layer++) index = Math.log10(index);
    if (!(index >= 0) || !(layer <= MAX_SAFE_INTEGER)) return layer > 0 && index >= 0 ? MetaNum.POSITIVE_INFINITY.clone() : MetaNum.NaN.clone();
    // 10{α+f}10 = 10{α+1}(2 * 5^f)
    var whole = Math.floor(index), y = 2 * Math.pow(5, index - whole);
    var digits = String(whole).split("").reverse().map(Number);
    digits[0]++;
    var v = digits.length > 1 ? Q._hyperopFromOrdinal(MetaNum.TEN, new MetaNum(y), digits) : MetaNum.TEN.arrow(digits[0])(y);
    v = v.clone();
    v.layer += layer;
    return v;
  };

  // Text inside text ("10^10^10", "1e1e10", "F5⁻¹"); NaN for a chain so long that
  // reading it would overflow the stack.
  var textDepth = 0;
  function readInner(text) {
    if (textDepth >= 100) return MetaNum.NaN.clone();
    textDepth++;
    try { return MetaNum.fromString(text); } finally { textDepth--; }
  }

  Q.fromString = function (input) {
    if (typeof input !== "string") throw Error(invalidArgument + "Expected String");

    // Only text that starts with "{" can be a JSON object. Trying JSON.parse on
    // everything threw (and caught) an error for "e1000", "Infinity", "E^5 3", ...,
    // which cost more than the rest of the parse.
    if (/^\s*\{/.test(input)) {
      try {
        var parsed = JSON.parse(input);
        if (parsed && typeof parsed === "object" && parsed.array) {
          return MetaNum.fromJSON(parsed);
        }
      } catch (e) {}
    }

    var x = new MetaNum();
    x.array = [[0]];
    x.sign = 1;
    x.layer = 0;

    var s = input.trim();
    // Displays group digits with commas ("29,657", "1,000,000") — strip them
    // so every format() output parses back (digit-comma-digit only, so BEAF
    // strings like "{10, 16}" and JSON payloads are untouched).
    // Not inside array notation: toString() falls back to "[10] [2,25506] [1,0,1]"
    // for values with no letter form, and there the commas separate entries
    // ("[2,25506]" must not become "[225506]").
    if (s.indexOf("[") === -1) s = s.replace(/(\d),(?=\d)/g, "$1");
    if (s === "" || s === "0") {
      return x;
    }

    var negateIt = false;
    if (s[0] === "-" || s[0] === "+") {
      var signMatch = s.match(/^[-\+]+/);
      var signs = signMatch[0];
      negateIt = (signs.match(/-/g) || []).length % 2 === 1;
      s = s.substring(signMatch[0].length).trim();
      if (s === "") return MetaNum.NaN.clone();
    }

    if (s === "NaN") {
      x.array = [[NaN]];
      return x;
    }
    if (s === "Infinity") {
      x.array = [[Infinity]];
      x.sign = negateIt ? -1 : 1;
      return x;
    }

    // The reciprocal mark toString() writes for 1/x past the double range
    if (s.length > 2 && s.slice(-2) === "\u207B\u00B9") {
      var marked = readInner(s.slice(0, -2)).rec();
      return negateIt ? marked.neg() : marked;
    }

    var displayed = readDisplayText(s);
    if (displayed !== null) return negateIt ? displayed.neg() : displayed;

    // break_eternity's "(e^N)x": N times 10^ on x
    var repeated = s.match(/^\(e\^(\d+)\)(.+)$/i);
    if (repeated) {
      var wrapped = readInner(repeated[2]), times = Number(repeated[1]);
      if (wrapped.isNaN() || !(times <= MAX_SAFE_INTEGER)) return MetaNum.NaN.clone();
      for (; times > 0 && (!(wrapped.sign === 1) || isNumeric(wrapped)); times--) wrapped = MetaNum.TEN.pow(wrapped);
      if (times > 0 && wrapped.layer === 0 && wrapped.array.length === 1) {
        wrapped.array[0][1] = (wrapped.array[0][1] || 0) + times;
        wrapped = wrapped.normalize();
      }
      return negateIt ? wrapped.neg() : wrapped;
    }

    // "! [10,8] [1,2]": the layer symbol toString() puts before array notation
    var symbolRows = s.match(/^([!@#\$%&~<>?])\s+(\[.*)$/);
    if (symbolRows) {
      var rowsValue = MetaNum.fromString(symbolRows[2]);
      rowsValue.layer += "!@#$%&~<>?".indexOf(symbolRows[1]) + 1;
      if (negateIt) rowsValue.sign = -rowsValue.sign;
      return rowsValue.normalize();
    }

    // "1e+400": the sign adds nothing, and only the double range was read with it
    s = s.replace(/(\d[eE])\+(?=\d)/g, "$1");

    // Hyper-E argument form: Ea#b = b applications of 10^ to a
    // (E16 = 10^16, E100#2 = 10^10^100, E1#16 = 10^^16).
    var hMatch = s.match(/^E([0-9]+(?:\.[0-9]+)?)#([0-9]+)$/);
    if (hMatch) {
      x.array = [[Number(hMatch[1]), Number(hMatch[2])]];
      x.sign = negateIt ? -1 : 1;
      return x.normalize();
    }

    // v2.0.2: "1e10+0.5" / "1e10+11" / "1e16+1e13" — the digit paths (hardy)
    // need the exact decimal value and the plain float parse reads 0 here.
    // Split the sum and add the parts exactly; the '+' must not be the e+
    // exponent marker ("1e+21" keeps its old parsing).
    if (s.indexOf('+') > 0) {
      var sumParts = s.split('+');
      if (sumParts.length === 2 && sumParts[0] !== '' && sumParts[1] !== '' &&
          !/[eE^}]$/.test(sumParts[0]) && !/[eE]$/.test(sumParts[1])) {
        var sumA = Q.fromString(sumParts[0].trim());
        var sumB = Q.fromString(sumParts[1].trim());
        if (!sumA.isNaN() && !sumB.isNaN()) {
          var sumV = sumA.add(sumB);
          if (negateIt) sumV.sign = -sumV.sign;
          return sumV;
        }
      }
    }

    var layerMatch = s.match(/^\u03C9\^(\d+)\s*/);
    if (layerMatch) {
      x.layer = parseInt(layerMatch[1], 10);
      s = s.substring(layerMatch[0].length).trim();
    }

    // Parse {m}ε{n} format - new rule: layer = n, ordinal = [1, 0_repeated_m, 1], r0 defaults to 10
    // If m >= maxCols-1, row would exceed maxCols, so lift: array=[[10],[1,m]], layer=n
    var epsMatch = s.match(/^\{(\d+(?:\.\d+)?)\}\u03B5\{(\d+)\}\s*/);
    if (epsMatch) {
      var epsN = parseInt(epsMatch[2], 10);
      var epsM = Math.floor(Number(epsMatch[1]));
      s = s.substring(epsMatch[0].length).trim();
      if (s !== "") return MetaNum.NaN.clone();
      if (epsM < 1 || epsN < 1) {
        x.array = [[0]];
        if (negateIt) x.sign = -1;
        return x;
      }
      if (epsM >= MetaNum.maxCols - 1) {
        // m >= 99: row [1, 0_m, 1] exceeds maxCols, lift one layer
        x.layer = epsN + 1;
        x.array[0] = [10];
        x.array.push([1, epsM]);
      } else {
        x.layer = epsN;
        x.array[0] = [10];
        // Build row [1, 0_repeated_epsM, 1]
        var epsRow = [1];
        for (var ei = 0; ei < epsM; ei++) epsRow.push(0);
        epsRow.push(1);
        x.array.push(epsRow);
      }
      if (negateIt) x.sign = -1;
      // De-layer: Aa form ([*,0,1]) with small r0, reduce layer by 1
      if (x.layer > 0 && x.array.length >= 2) {
        var lastRow = x.array[x.array.length - 1];
        if (lastRow.length === 3 && lastRow[1] === 0 && lastRow[lastRow.length - 1] === 1 &&
            x.array[0].length === 1 && x.array[0][0] >= 0 && x.array[0][0] <= MetaNum.maxCols - 2) {
          var baseVal = x.array[0][0];
          lastRow = [lastRow[0]];
          for (var di = 0; di < baseVal; di++) lastRow.push(0);
          lastRow.push(1);
          x.array[x.array.length - 1] = lastRow;
          x.layer--;
        }
      }
      return x.normalize();
    }

    // αεβ (README): a tower of β ω's topped by α, 10{ω^...^ω^α}10. With αεβ = ε(β + log10 α), as αFβ is F(β + log10 α)
    // for tens, εx is 10{ω^^x}10 for a real x. ({m}ε{n} above is the stored form [1, 0.., 1] at layer n, one ω higher.)
    var epsilonText = s.match(/^(\d[\d,]*(?:\.\d+)?)?\u03B5(\d[\d,]*(?:\.\d+)?)(?:e(\d[\d,]*))?$/i);
    if (epsilonText) {
      var epsPlain = function (text) { return text === undefined ? "" : text.replace(/,/g, ""); };
      var epsBeta = Number(epsPlain(epsilonText[2]) + (epsilonText[3] ? "e" + epsPlain(epsilonText[3]) : ""));
      var epsAlpha = epsilonText[1] === undefined ? 1 : Number(epsPlain(epsilonText[1])), epsWhole = Math.floor(epsBeta);
      if (epsBeta > epsWhole) {
        epsAlpha *= Math.pow(10, epsBeta - epsWhole);
        if (epsAlpha >= 10 && Number(epsPlain(epsilonText[1] || "1")) < 10) { epsAlpha /= 10; epsWhole++; }
      }
      var epsValue = Q._atLevel(epsAlpha, epsWhole);
      return negateIt ? epsValue.neg() : epsValue;
    }

    // Parse ε{n} format (layer with no count)
    var epsSimpleMatch = s.match(/^\u03B5\{(\d+)\}\s*/);
    if (epsSimpleMatch) {
      x.layer = parseInt(epsSimpleMatch[1], 10);
      s = s.substring(epsSimpleMatch[0].length).trim();
      if (s !== "") return MetaNum.NaN.clone();
      if (negateIt) x.sign = -1;
      return x.normalize();
    }

    // Parse layer symbol + letter pattern + {n} format
    // (simple case: just {n} after symbol, no letters)
    var symSimpleMatch = s.match(/^([!@#\$%&~<>?])\{(\d+(?:\.\d+)?)\}\s*$/);
    if (symSimpleMatch) {
      var SYMBOL_LAYERS = {'!': 1, '@': 2, '#': 3, '$': 4, '%': 5, '&': 6, '~': 7, '<': 8, '>': 9, '?': 10};
      x.layer = SYMBOL_LAYERS[symSimpleMatch[1]] || 1;
      var symSimpleVal = Number(symSimpleMatch[2]);
      if (!isNaN(symSimpleVal) && isFinite(symSimpleVal)) {
        x.array[0] = [symSimpleVal];
      }
      if (negateIt) x.sign = -1;
      return x.normalize();
    }

    // Parse symbol + full letter pattern {n} (multi-letter like !AaBa{n}, handles ^N notation)
    var symParseMatch = s.match(/^([!@#\$%&~<>?])(.*?)\{(\d+(?:\.\d+)?)\}\s*$/);
    if (symParseMatch) {
      var SYMBOL_LAYERS3 = {'!': 1, '@': 2, '#': 3, '$': 4, '%': 5, '&': 6, '~': 7, '<': 8, '>': 9, '?': 10};
      x.layer = SYMBOL_LAYERS3[symParseMatch[1]] || 1;
      var symLetters2 = symParseMatch[2].trim();
      if (!/^(?:[A-Z][a-z]*(?:\^\d+)?\s*)*$/.test(symLetters2)) return MetaNum.NaN.clone();
      var symBase2 = Number(symParseMatch[3]);
      
      // Parse tokens: ordinal tokens have lowercase (Aa, Abc), finite ops are single uppercase
      var symTokens2 = [];
      var symFinOps = [];  // finite ops for r0
      var symTokRegex = /([A-Z][a-z]*)(?:\^(\d+))?/g;
      var symTokM;
      while ((symTokM = symTokRegex.exec(symLetters2)) !== null) {
        var tokName = symTokM[1];
        var tokCount = symTokM[2] ? parseInt(symTokM[2], 10) : 1;
        // Single uppercase letter (no lowercase) = finite op
        if (tokName.length === 1 && tokName[0] >= 'D') {
          // Finite operations start from E (level 1 = E, level 2 = F, ...)
          var finLevel = tokName.charCodeAt(0) - 68; // 68 = 'D', E->1, F->2, ...
          if (finLevel > 0) {
            symFinOps.push({level: finLevel, count: tokCount});
          }
        } else {
          symTokens2.push({name: tokName, count: tokCount});
        }
      }
      
      if (symTokens2.length === 0) {
        x.array[0] = [symBase2];
        if (negateIt) x.sign = -1;
        return x;
      }
      
      // Group consecutive identical tokens
      var symGroups2 = [];
      for (var ti = 0; ti < symTokens2.length; ti++) {
        if (symGroups2.length > 0 && symGroups2[symGroups2.length - 1].name === symTokens2[ti].name) {
          symGroups2[symGroups2.length - 1].count += symTokens2[ti].count;
        } else {
          symGroups2.push({name: symTokens2[ti].name, count: symTokens2[ti].count});
        }
      }
      
      var symRows2 = [];
      for (var gi3 = 0; gi3 < symGroups2.length; gi3++) {
        var g3 = symGroups2[gi3];
        var gName3 = g3.name;
        var gU3 = gName3[0];
        var gUIdx3 = gU3.charCodeAt(0) - 64;
        var gLower3 = gName3.slice(1);
        var gIndices3 = [];
        for (var li3 = 0; li3 < gLower3.length; li3++) {
          gIndices3.push(gLower3.charCodeAt(li3) - 97);
        }
        var gK3 = gIndices3.length;
        var gAllZero3 = true;
        var gFirstNonZero3 = -1;
        for (var li3 = 0; li3 < gK3; li3++) {
          if (gIndices3[li3] !== 0) {
            gAllZero3 = false;
            if (gFirstNonZero3 === -1) gFirstNonZero3 = li3;
          }
        }
        var gLastIsA3 = gIndices3[gK3 - 1] === 0;
        var gRow3 = [g3.count];
        var gIsDiag3 = false;
        
        if (gAllZero3) {
          for (var li3 = 0; li3 < gK3; li3++) gRow3.push(0);
          gRow3.push(gUIdx3);
        } else if (gLastIsA3 && gFirstNonZero3 >= 0) {
          gIsDiag3 = true;
          for (var li3 = gK3 - 1; li3 >= 0; li3--) {
            gRow3.push(gIndices3[li3]);
          }
          gRow3.push(gUIdx3);
        } else {
          for (var li3 = gK3 - 1; li3 >= 0; li3--) {
            gRow3.push(gIndices3[li3]);
          }
          gRow3.push(gUIdx3);
        }
        symRows2.push({
          row: gRow3,
          isDiag: gIsDiag3,
          lowerIndices: gIndices3,
          level: gUIdx3
        });
      }
      
      symRows2.sort(function(a, b) {
        if (a.level !== b.level) return a.level - b.level;
        var maxLen = Math.max(a.lowerIndices.length, b.lowerIndices.length);
        for (var ii = 0; ii < maxLen; ii++) {
          var va = ii < a.lowerIndices.length ? a.lowerIndices[ii] : 0;
          var vb = ii < b.lowerIndices.length ? b.lowerIndices[ii] : 0;
          if (va !== vb) return va - vb;
        }
        return 0;
      });
      
      x.array = [[symBase2]];
      // Apply finite ops to r0
      for (var fi = 0; fi < symFinOps.length; fi++) {
        var fo = symFinOps[fi];
        x.array[0][fo.level] = (x.array[0][fo.level] || 0) + fo.count;
      }
      // Handle special finite ops: F and E
      // F (level 2): F^count means tetration exponent count-2
      // E (level 1): E^count means exponent count
      // Higher levels (G, H, ...) are higher hyperoperation levels
      x._oaRowData = [];
      for (var gi3 = 0; gi3 < symRows2.length; gi3++) {
        x.array.push(symRows2[gi3].row);
        x._oaRowData.push({isDiag: symRows2[gi3].isDiag});
      }
      if (negateIt) x.sign = -1;
      // De-layer: Aa form [*,0,1] with small r0, reduce layer by 1
      if (x.layer > 0 && x.array.length >= 2) {
        var lastRow = x.array[x.array.length - 1];
        if (lastRow.length === 3 && lastRow[1] === 0 && lastRow[lastRow.length - 1] === 1 &&
            x.array[0].length === 1 && x.array[0][0] >= 0 && x.array[0][0] <= MetaNum.maxCols - 2) {
          var baseVal = x.array[0][0];
          lastRow = [lastRow[0]];
          for (var di = 0; di < baseVal; di++) lastRow.push(0);
          lastRow.push(1);
          x.array[x.array.length - 1] = lastRow;
          x.layer--;
        }
      }
      return x.normalize();
    }

    // Array notation holds rows of numbers and nothing else: "[10] [2,3]" or "[[10],[2,3]]"
    if (s.indexOf("[") >= 0) {
      var rowsText = s.replace(/\s+/g, "");
      if (!/^\[?(?:\[[-+\d.eE,]+\],?)+\]?$/.test(rowsText) ||
          (rowsText.slice(0, 2) === "[[") !== (rowsText.slice(-2) === "]]")) return MetaNum.NaN.clone();
    }
    var bracketPattern = /\[([^\]]*)\]/g;
    var match;
    var rowIndex = 0;

    while ((match = bracketPattern.exec(s)) !== null) {
      var nums = match[1].split(",");
      var row = [];
      for (var i = 0; i < nums.length; i++) {
        var raw = nums[i].trim();
        if (raw[0] === '[') raw = raw.substring(1);
        if (raw[raw.length - 1] === ']') raw = raw.substring(0, raw.length - 1);
        var n = Number(raw);
        if (raw === "" || !isFinite(n)) return MetaNum.NaN.clone();
        row.push(n);
      }
      if (rowIndex === 0) {
        x.array[0] = row;
      } else {
        x.array.push(row);
      }
      rowIndex++;
      if (rowIndex >= MetaNum.maxRows) break;
    }

    if (rowIndex === 0) {
      var rem = s;

      // Parse "1/<expr>" form: reciprocal of <expr>.
      // For any <expr>, 1/<expr> is stored as sign=2 (or -2) with <expr>'s array.
      // The approximation rule (n ≈ 10^n for n > TETRATED_MAX_SAFE_INTEGER) means
      // 1/<expr> ≈ 10^-<expr> for very large <expr>, but the array stays as <expr>'s array.
      var recipSlashMatch = rem.match(/^1\/(.+)$/);
      if (recipSlashMatch) {
        var recipInnerStr = recipSlashMatch[1].trim();
        var recipInner = MetaNum.fromString(recipInnerStr);
        if (recipInner.isNaN()) return recipInner;
        var recipResult = MetaNum.ONE.div(recipInner);
        if (negateIt) recipResult = recipResult.neg();
        return recipResult;
      }

      // Parse "E-<expr>" form: 10^-(<expr>) = 1/(10^<expr>) = reciprocal of E(<expr>).
      // Approximation rule: when <expr> > TETRATED_MAX_SAFE_INTEGER (= 10^^MSI),
      // we have 10^<expr> ≈ <expr>, so E-<expr> ≈ 1/<expr> (no extra E level added).
      // When <expr> ≤ TETRATED_MAX_SAFE_INTEGER, we compute exactly: E-<expr> = 1/E(<expr>).
      var eDashMatch = rem.match(/^E-(.+)$/);
      if (eDashMatch) {
        var eDashInnerStr = eDashMatch[1].trim();
        var eDashInner = MetaNum.fromString(eDashInnerStr);
        if (eDashInner.isNaN()) return eDashInner;
        // Handle negative <expr>: E-<expr> = 10^(-<expr>) = 10^(positive) = LARGE number E(abs(<expr>))
        if (eDashInner.sign < 0) {
          var absInner = eDashInner.abs();
          var ePosResult = MetaNum.pow(MetaNum.TEN, absInner);
          if (negateIt) ePosResult.sign = ePosResult.sign === 1 ? -1 : 1;
          return ePosResult.normalize();
        }
        var tetrMaxSafe = MetaNum(R.TETRATED_MAX_SAFE_INTEGER);
        var eDashResult;
        if (eDashInner.lte(tetrMaxSafe)) {
          // <expr> ≤ TETRATED_MAX_SAFE_INTEGER: compute E(<expr>) = 10^<expr> exactly,
          // then take reciprocal (sign=2 with E(<expr>)'s array).
          var eApplied = MetaNum.pow(MetaNum.TEN, eDashInner);
          eDashResult = eApplied.clone();
        } else {
          // <expr> > TETRATED_MAX_SAFE_INTEGER: approximation 10^<expr> ≈ <expr>,
          // so E-<expr> ≈ 1/<expr> (sign=2 with <expr>'s array).
          eDashResult = eDashInner.clone();
        }
        // Make it reciprocal (sign 1 → 2)
        eDashResult.sign = eDashResult.sign === 1 ? 2 : eDashResult.sign === -1 ? -2 : eDashResult.sign;
        // Apply outer negateIt: flip 2 ↔ -2
        if (negateIt) {
          eDashResult.sign = eDashResult.sign === 2 ? -2 : eDashResult.sign === -2 ? 2 : eDashResult.sign;
        }
        return eDashResult.normalize();
      }

      // Operators between plain numbers, right to left: 10^3^2, 2^^3, 10^^^5,
      // 10{4}3. Whole towers up to 100 stay with the branch below.
      var opMatch = rem.match(/^(\d+(?:\.\d+)?(?:[eE]-?\d+)?)\s*(\^+|\{\d+\})\s*\+?([^\s^{+].*)$/);
      if (opMatch && !(opMatch[2] === "^^" && /^\d+\s*$/.test(opMatch[3]) && Number(opMatch[3]) <= 100)) {
        var opRight = readInner(opMatch[3]);
        var opLevel = opMatch[2].charAt(0) === "^" ? opMatch[2].length : Number(opMatch[2].slice(1, -1));
        if (/^-?[\d.]/.test(opMatch[3]) && !opRight.isNaN() && isFinite(opLevel)) {
          var opValue = MetaNum.fromString(opMatch[1]).arrow(opLevel)(opRight);
          return negateIt ? opValue.neg() : opValue;
        }
      }

      // An exponent with its own exponent: 1e1e10 = 10^(1e10), 2e-1e5
      var nestedE = rem.match(/^(\d+(?:\.\d+)?)[eE](-?)(\d+(?:\.\d+)?[eE].+|\d{309,})$/);
      if (nestedE) {
        var nestedExp = readInner(nestedE[3]);
        if (!nestedExp.isNaN() && nestedExp.gte(MetaNum.ZERO)) {
          var nestedValue = MetaNum.TEN.pow(nestedE[2] ? nestedExp.neg() : nestedExp).mul(Number(nestedE[1]));
          return negateIt ? nestedValue.neg() : nestedValue;
        }
      }

      var tetrMatch = rem.match(/^(\d+(?:\.\d+)?)\s*\^\^\s*(\d+(?:\.\d+)?)\s*$/);
      if (tetrMatch) {
        var tetrBase = Number(tetrMatch[1]);
        var tetrHeight = Number(tetrMatch[2]);
        if (!isNaN(tetrBase) && !isNaN(tetrHeight) && isFinite(tetrHeight) && tetrHeight >= 0 && tetrHeight === Math.floor(tetrHeight)) {
          if (tetrHeight === 0) {
            x.array = [[1]];
          } else if (tetrHeight === 1) {
            x.array = [[tetrBase]];
          } else {
            var tetrResult = MetaNum.pow(tetrBase, new MetaNum(tetrBase));
            for (var ti = 3; ti <= tetrHeight; ti++) {
              tetrResult = MetaNum.pow(tetrBase, tetrResult);
            }
            x.array = deepCloneArray(tetrResult.array);
            x.sign = tetrResult.sign;
            x.layer = tetrResult.layer;
          }
          if (negateIt) x.sign = -1;
          return x.normalize();
        }
      }

      var coeffEMatch = rem.match(/^(\d+(?:\.\d+)?)\s*[Ee]\s*(\d+(?:\.\d+)?)\s*$/);
      if (coeffEMatch) {
        var coeff = Number(coeffEMatch[1]);
        var exp = Number(coeffEMatch[2]);
        if (!isNaN(coeff) && !isNaN(exp) && isFinite(exp) && coeff > 0) {
          x.array[0] = [exp + Math.log10(coeff), 1];
          x.sign = negateIt ? -1 : 1;
          x.layer = 0;
          return x.normalize();
        }
      }

      // Parse spaced letter-chain notation (round-trip of toString output):
      //   "M^7 L^8 K^8 ... E^8 10000000000"  finite levels with ^counts
      //   "GF^2 E^3 123"                     letters + ^counts (last gets count)
      //   "3Aa25 100"                        high finite level (> 22) with base
      //   "AaAa E^8 100" / "F^9 EE100"       compact tokens + spaced chain
      // Must come before aaMatch so "3Aa25 100" keeps its trailing base.
      // toString() separates every token with a space as soon as one token
      // carries a ^count ("F E^7 3117", "AaH F^104 E^38 10303.78",
      // "Aa^8 N^5 M^8 22075420157128.625"), so tokens WITHOUT a ^count can be
      // followed by a space too, and ordinal tokens can carry a ^count. The
      // old pattern required "^count" before every space and returned 0 for
      // those strings.
      var chainMatch = rem.match(/^((?:[A-Z][a-z]+(?:\^\d+)?\s*)*)((?:(?:[A-Z]+(?:\^\d+)?|\d+Aa\d+)\s+)+)([A-Z]*)(\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?)\s*$/);
      if (chainMatch) {
        var chainOk = true;
        var chainFin = {};
        var chainTokRe = /(\d+)Aa(\d+)|([A-Z]+)(?:\^(\d+))?/g;
        var chainTokM;
        while ((chainTokM = chainTokRe.exec(chainMatch[2])) !== null) {
          var cLevel, cCount;
          if (chainTokM[3] !== undefined) {
            // "GF^2": every letter counts 1 except the last, which gets ^N
            // ("GF" alone: every letter counts 1)
            var cLetters = chainTokM[3];
            cCount = chainTokM[4] !== undefined ? parseInt(chainTokM[4], 10) : 1;
            for (var cli = 0; cli < cLetters.length; cli++) {
              var clLevel = cLetters.charCodeAt(cli) - 68; // E->1, F->2, ...
              if (clLevel < 1 || clLevel > 99) { chainOk = false; break; }
              chainFin[clLevel] = (chainFin[clLevel] || 0) + (cli === cLetters.length - 1 ? cCount : 1);
            }
            if (!chainOk) break;
          } else {
            cLevel = parseInt(chainTokM[2], 10);
            cCount = parseInt(chainTokM[1], 10);
            // Levels beyond maxCols are fine: normalize converts the r0
            // overflow into finite-level ordinal rows [count, level]
            if (cLevel < 1 || cLevel > MAX_SAFE_INTEGER) { chainOk = false; break; }
            chainFin[cLevel] = (chainFin[cLevel] || 0) + cCount;
          }
        }
        // compact trailing letters (each occurrence counts 1), e.g. "F^9 EE100"
        var chainCompact = chainMatch[3] || "";
        for (var cci = 0; cci < chainCompact.length && chainOk; cci++) {
          var cclLevel = chainCompact.charCodeAt(cci) - 68;
          if (cclLevel >= 1 && cclLevel <= 99) {
            chainFin[cclLevel] = (chainFin[cclLevel] || 0) + 1;
          }
        }
        if (chainOk) {
          var chainBase = Number(chainMatch[4]);
          if (!isNaN(chainBase) && isFinite(chainBase)) {
            x.array[0] = [chainBase];
            // levels from maxCols up are rows of their own ("8Aa999 8Aa998 ...")
            Object.keys(chainFin).map(Number).sort(function (a, b) { return a - b; }).forEach(function (lv) {
              if (lv < MetaNum.maxCols) x.array[0][lv] = (x.array[0][lv] || 0) + chainFin[lv];
              else x.array.push([chainFin[lv], lv]);
            });
            for (var gap = 1; gap < x.array[0].length; gap++) x.array[0][gap] = x.array[0][gap] || 0;
            // compact ordinal tokens (group 1, e.g. "AaAa") -> ordinal rows,
            // same row-building logic as the oaMatch handler below
            var chainOrd = chainMatch[1] || "";
            var chainOrdRe = /([A-Z][a-z]+)(?:\^(\d+))?/g;
            var chainOrdM;
            var chainGroups = [];
            while ((chainOrdM = chainOrdRe.exec(chainOrd)) !== null) {
              var ctk = chainOrdM[1];
              var ctkCount = chainOrdM[2] !== undefined ? parseInt(chainOrdM[2], 10) : 1;
              if (chainGroups.length > 0 && chainGroups[chainGroups.length - 1].token === ctk) {
                chainGroups[chainGroups.length - 1].count += ctkCount;
              } else {
                chainGroups.push({ token: ctk, count: ctkCount });
              }
            }
            var chainRows = [];
            for (var cgi = 0; cgi < chainGroups.length; cgi++) {
              var cg = chainGroups[cgi];
              var cgUIdx = cg.token.charCodeAt(0) - 64;
              var cgLower = cg.token.slice(1);
              var cgIndices = [];
              for (var cili = 0; cili < cgLower.length; cili++) cgIndices.push(cgLower.charCodeAt(cili) - 97);
              var cgK = cgIndices.length;
              var cgAllZero = true;
              var cgFirstNonZero = -1;
              for (var cz = 0; cz < cgK; cz++) {
                if (cgIndices[cz] !== 0) { cgAllZero = false; if (cgFirstNonZero === -1) cgFirstNonZero = cz; }
              }
              var cgRow = [cg.count];
              var cgIsDiag = false;
              if (cgAllZero) {
                for (var cz2 = 0; cz2 < cgK; cz2++) cgRow.push(0);
                cgRow.push(cgUIdx);
              } else {
                if (cgIndices[cgK - 1] === 0 && cgFirstNonZero >= 0) cgIsDiag = true;
                for (var cz3 = cgK - 1; cz3 >= 0; cz3--) cgRow.push(cgIndices[cz3]);
                cgRow.push(cgUIdx);
              }
              chainRows.push({ row: cgRow, isDiag: cgIsDiag, lowerIndices: cgIndices, level: cgUIdx });
            }
            chainRows.sort(function (a, b) {
              if (a.level !== b.level) return a.level - b.level;
              var cLen = Math.max(a.lowerIndices.length, b.lowerIndices.length);
              for (var csi = 0; csi < cLen; csi++) {
                var csa = csi < a.lowerIndices.length ? a.lowerIndices[csi] : 0;
                var csb = csi < b.lowerIndices.length ? b.lowerIndices[csi] : 0;
                if (csa !== csb) return csa - csb;
              }
              return 0;
            });
            x._oaRowData = [];
            for (var cri = 0; cri < chainRows.length; cri++) {
              x.array.push(chainRows[cri].row);
              x._oaRowData.push({ isDiag: chainRows[cri].isDiag });
            }
            if (negateIt) x.sign = -1;
            return x.normalize();
          }
        }
      }

      // #19 — the Aa diagonal (README: Aaα = 10{α}10, so the bare Aaα and the
      // binary 2Aaα coincide; the general binary form is αAaβ = 10{β+1}α).
      // The old path stored the raw coefficient row [10,0,…,0,count] — that is
      // 10{β+1}(count+1), one application too many: 2Aa3 came out as
      // [[10^10,8,8,1]] (= 10{4}3) instead of 10{3}10 = [[10^10,8,8]].
      var aaMatch = rem.match(/^(\d+)Aa(\d+(?:\.\d+)?)$/i);
      if (aaMatch) {
        var aaCount = Number(aaMatch[1]);
        var aaN = Number(aaMatch[2]);
        if (!isNaN(aaN) && isFinite(aaN) && aaN >= 0 && isFinite(aaCount) && aaCount >= 1) {
          var aaVal = MetaNum.TEN.clone().arrow(aaN + 1)(aaCount);   // 10{β+1}α
          if (negateIt) aaVal.sign = -1;
          return aaVal;
        }
      }

      // Bare Aa<n> (no mantissa): the diagonal itself — Aaα = 10{α}10 for
      // every real α (README "Defining Aa").  A level below 1 has no engine
      // arrow, so apply rule (iii): 10{α}10 = 10{1}(2·5^α).
      var aaBareMatch = rem.match(/^Aa(\d+(?:\.\d+)?)$/i);
      if (aaBareMatch) {
        var abN = Number(aaBareMatch[1]);
        if (isFinite(abN) && abN >= 0) {
          var abVal;
          if (abN < 1) abVal = MetaNum.TEN.clone().arrow(1)(2 * Math.pow(5, abN));
          else abVal = MetaNum.TEN.clone().arrow(abN)(MetaNum.TEN.clone());
          if (negateIt) abVal.sign = -1;
          return abVal;
        }
      }

      // Stacked layer symbols: peel the outermost symbol and add its layer
      // to the parsed remainder ("@!2.000Aaaa10" = parse of !form at one
      // higher layer).
      var stackedSym = rem.match(/^([!@#\$%&~<>?])([!@#\$%&~<>?]+\S*)$/);
      if (stackedSym) {
        var innerS = Q.fromString(stackedSym[2]);
        // each outer symbol is exactly one more ω^-tower layer
        innerS.layer = (innerS.layer || 0) + 1;
        if (negateIt) innerS.sign = -1;
        return innerS.normalize();
      }

      // !Aaα with a real (non-integer) α — decision 1B: !Aaα ≡ A(a×⌊α⌋)(α),
      // the letter token with ⌊α⌋ lowercase a's applied at argument α.  Keeps
      // the integer anchors and extends them continuously inside each unit
      // interval (!Aa1.5 = Aa1.5, !Aa2.5 = Aaa2.5).  Must run before
      // diagBinMatch: "!Aa1.5" has no mantissa in front.
      var bangAaMatch = rem.match(/^!Aa(\d+\.\d+)$/);
      if (bangAaMatch) {
        var baA = Number(bangAaMatch[1]);
        if (isFinite(baA) && baA > 0) {
          var baN = Math.max(1, Math.floor(baA));
          var baTok = "A" + new Array(baN + 1).join("a");
          var baVal = Q.fromString(baTok + String(baA));
          if (negateIt) baVal.sign = -1;
          return baVal;
        }
      }

      // !αAaβ binary diagonal (notation-semantics §2, decision 1B):
      //   !αAaβ = !Aa(β + log₅(α/2))
      // Built as the de-layered instance A(a×⌊x⌋)(x) when the row fits maxCols,
      // else the layer-1 marker.  Must run before diagBinMatch so the α≠2 case
      // stops using the lossy compact row.  α = 1.000 (legacy "no mantissa") is
      // left to the 1.0+-strip below; α = 1 without decimals follows the
      // formula.
      var aaBinMatch = rem.match(/^!(\d+(?:\.\d+)?)Aa(\d+(?:\.\d+)?(?:[Ee]\d+)?)$/);
      if (aaBinMatch) {
        var aaMant = Number(aaBinMatch[1]);
        var aaBeta = Number(aaBinMatch[2]);
        var aaSkipLegacy = (aaMant === 1 && aaBinMatch[1].indexOf('.') >= 0);
        if (!aaSkipLegacy && isFinite(aaMant) && aaMant > 0 &&
            isFinite(aaBeta) && aaBeta >= 0) {
          var aaX = aaBeta + Math.log(aaMant / 2) / Math.log(5);
          if (aaX >= 1 && aaX === Math.floor(aaX)) {
            // #19: an INTEGER !Aa<n> is the full rule-3 cascade of 10{ω^n}10
            // (layer 0) — "!" adds one ω^ to the level.  Past the row budget
            // bangAaInteger goes one layer up with the de-!-ed compact.
            var anVal = bangAaInteger(aaX, 0);
            anVal.sign = 1;
            if (negateIt) anVal.sign = -1;
            return anVal;
          }
          var aaK = Math.max(1, Math.floor(aaX));
          var aaVal = new MetaNum();
          if (aaX >= 1 && aaK + 2 <= MetaNum.maxCols) {
            var aaRow = [1];
            for (var ai = 0; ai < aaK; ai++) aaRow.push(0);
            aaRow.push(1);
            aaVal.array = [[aaX], aaRow];
            aaVal.layer = 0;
          } else {
            aaVal.array = [[aaX], [1, 0, 1]];
            aaVal.layer = (aaX >= 1) ? 1 : 0;
          }
          aaVal.sign = 1;
          aaVal.normalize();
          if (negateIt) aaVal.sign = -1;
          return aaVal;
        }
      }

      // #26 — legacy binary form with diagonal depth k≥2: [sym] α A(a×k) β
      // is [sym] A(a×k)(β + log₅(α/2)).  Current format() uses the exact
      // token spelling (Aaa1.5) for these values, but the older
      // @Aa1.5 → "!4.472Aaa1" / #Aa2.5 → "@4.472Aaaa2" spellings must keep
      // parsing to the right depth.  (k=1 keeps decision-1B semantics above.)
      var aaDeepMatch = rem.match(/^([!@#\$%&~<>?]?)(\d+(?:\.\d+)?)A(a{2,})(\d+(?:\.\d+)?(?:[Ee]\d+)?)$/);
      if (aaDeepMatch) {
        var adSym = aaDeepMatch[1] || "";
        var adAlpha = Number(aaDeepMatch[2]);
        var adDepth = aaDeepMatch[3].length;
        var adBeta = Number(aaDeepMatch[4]);
        if (isFinite(adAlpha) && adAlpha > 0 && isFinite(adBeta)) {
          var adX = adBeta + Math.log(adAlpha / 2) / Math.log(5);
          var adVal = Q.fromString(adSym + "A" + new Array(adDepth + 1).join("a") + String(adX));
          if (negateIt) adVal.sign = -1;
          return adVal;
        }
      }

      // Canonical diagonal-letter output "mantissa LETTER β" (LETTER any
      // multi-letter token ending in 'a'), with the dlsdl diagonal mantissa
      // α ∈ [2,10): the exact anchor α=2.000 gives the plain letter application
      // LETTER(β); a fractional α gives the compact smooth row [α, β] (r0=[1]).
      var diagBinMatch = rem.match(/^([!@#\$%&~<>?]?)(\d+\.\d+)([A-Z][a-z]+)(\d[\d,]*)\s*$/);
      if (diagBinMatch) {
        var dbSym = diagBinMatch[1];
        var dbMant = Number(diagBinMatch[2]);
        var dbTok = diagBinMatch[3];
        var dbBeta = Number(String(diagBinMatch[4]).replace(/,/g, ""));
        if (isFinite(dbMant) && isFinite(dbBeta) &&
            dbTok[dbTok.length - 1] === "a" && dbMant >= 2 && dbMant < 10) {
          var dbVal;
          if (Math.abs(dbMant - 2) < 1e-9) {
            dbVal = Q.fromString(dbSym + dbTok + String(dbBeta));
          } else if (dbTok === "Aa" && !dbSym && dbBeta >= 2 && dbBeta < MetaNum.maxCols - 1) {
            // Finite arrow levels below maxCols live in r0, not in a [count, level] row.
            dbVal = MetaNum.TEN.arrow(dbBeta + 1)(dbMant);
          } else {
            // compact smooth form 10{β+1}(α): row [α, β] with r0=[1]
            dbVal = new MetaNum({ sign: 1, layer: 0, array: [[1], [dbMant, dbBeta]] });
            dbVal.normalize();
            if (dbSym) {
              dbVal.layer = "!@#$%&~<>?".indexOf(dbSym) + 1;
              dbVal.normalize();
            }
          }
          if (negateIt) dbVal.sign = -1;
          return dbVal;
        }
      }

      // Binary-form α prefix with α = 1.000 exactly: Γ(β + log 1) = Γβ, so the
      // mantissa carries no information and can be stripped before matching
      // (e.g. "!1.000Aa5" ≡ "!Aa5", "1.000F300" ≡ "F300"). Non-unit α needs
      // the fractional-argument machinery and is not accepted here.
      rem = rem.replace(/^([!@#\$%&~<>?]?)1\.0+(?=[A-Z])/, '$1');

      // #19 — layer symbol + SINGLE-letter form.  format() emits this for
      // @Aa1 (!1.000N10) and for @Aa<n> past multiLetterLimit.  Parse the
      // inner value at layer 0 first, then add exactly one layer per symbol
      // (! → 1, @ → 2, …).  Setting the layer before parsing would make the
      // normalizer rewrite the inner cascade into a row and lose its shape.
      var symSingleMatch = rem.match(/^([!@#\$%&~<>?])([A-Z])(\d+(?:\.\d+)?(?:[Ee]\d+)?)$/);
      if (symSingleMatch) {
        var ssVal = Q.fromString(symSingleMatch[2] + symSingleMatch[3]);
        ssVal.layer = (ssVal.layer || 0) +
          ("!@#$%&~<>?".indexOf(symSingleMatch[1]) + 1);
        if (negateIt) ssVal.sign = -1;
        return ssVal;
      }

      // #20 — α + single letter (F..Z) + β: αΓβ = Γ(β + log10 α).
      // format() emits this for the sub-unit diagonal (Aa1.9 → 3.261F8).
      // E is deliberately excluded: it is scientific notation above.
      var alphaSingleMatch = rem.match(/^(\d+(?:\.\d+)?)([F-Z])(\d+(?:\.\d+)?(?:[Ee]\d+)?)$/);
      var alphaSingleSymMatch = rem.match(/^([!@#\$%&~<>?])(\d+(?:\.\d+)?)([F-Z])(\d+(?:\.\d+)?(?:[Ee]\d+)?)$/);
      if (alphaSingleMatch || alphaSingleSymMatch) {
        var alsSym = alphaSingleSymMatch ? alphaSingleSymMatch[1] : "";
        var alsAlpha = Number(alphaSingleSymMatch ? alphaSingleSymMatch[2] : alphaSingleMatch[1]);
        var alsLetter = alphaSingleSymMatch ? alphaSingleSymMatch[3] : alphaSingleMatch[2];
        var alsBeta = Number(alphaSingleSymMatch ? alphaSingleSymMatch[4] : alphaSingleMatch[3]);
        if (isFinite(alsAlpha) && alsAlpha > 0 && isFinite(alsBeta)) {
          // αΓβ is the letter below Γ, β times, on α; the height β + log10 α says that only for α in [1, 10]
          if (alsAlpha > 10 && alsBeta === Math.floor(alsBeta)) {
            var alsRow = [alsAlpha];
            while (alsRow.length < alsLetter.charCodeAt(0) - 68) alsRow.push(0);
            alsRow[alsLetter.charCodeAt(0) - 69] = alsBeta;
            var alsTall = MetaNum.fromArray([alsRow], 1, alsSym ? "!@#$%&~<>?".indexOf(alsSym) + 1 : 0);
            return negateIt ? alsTall.neg() : alsTall;
          }
          var alsVal = Q.fromString(alsLetter + String(alsBeta + Math.log10(alsAlpha)));
          if (alsSym) {
            alsVal.layer = (alsVal.layer || 0) +
              ("!@#$%&~<>?".indexOf(alsSym) + 1);
          }
          if (negateIt) alsVal.sign = -1;
          return alsVal;
        }
      }

      // #19 — the symbol layers of the Aa diagonal: every symbol adds one ω^
      // (!Aa<n> = 10{ω^n}10 layer 0, @Aa<n> layer 1, #Aa<n> layer 2, …), so the
      // same rule-3 cascade is stored and `layer` carries the extra ω^'s.
      // Mantissa 2 (or 2.000) is the diagonal anchor (2·5^0 = 2); other
      // mantissas keep the smooth decision-1B path below.
      var aaSymMatch = rem.match(/^([!@#\$%&~<>?])(2(?:\.0+)?)?Aa(\d+)$/);
      if (aaSymMatch) {
        var asIdx = "!@#$%&~<>?".indexOf(aaSymMatch[1]);
        var asN = Number(aaSymMatch[3]);
        if (asIdx >= 0 && isFinite(asN) && asN >= 1 && asN === Math.floor(asN)) {
          var asVal = bangAaInteger(asN, asIdx);   // "!" → layer 0, "@" → 1, …
          asVal.sign = 1;
          if (negateIt) asVal.sign = -1;
          return asVal;
        }
      }

      // Handle layer symbol prefix + letter pattern + optional finOps + number (e.g., !Abcd1234, !AaE16, @Bcde500)
      // The finOps form may also carry the exact α mantissa ("!2.000AaE0", the
      // E/F/G/H marker format): strip it to the plain symPrefix shape and fold
      // it into r0[0] via the !αAaβ convention (!Aa(β+log₅(α/2))) after the
      // finOps digits are applied.
      var symMantVal = null;
      var symMantStrip = rem.match(/^([!@#\$%&~<>?])(\d+(?:\.\d+)?)((?:[A-Z][a-z]+)+)([A-Z]+)(\d+(?:\.\d+)?)\s*$/);
      if (symMantStrip) {
        symMantVal = Number(symMantStrip[2]);
        rem = symMantStrip[1] + symMantStrip[3] + symMantStrip[4] + symMantStrip[5];
      }
      // Tokens may carry "^count" application counts and be space-separated —
      // the toString spelling of multi-row ordinal cascades ("!Ijj^8 … 10").
      var symPrefixMatch = rem.match(/^([!@#\$%&~<>?])((?:[A-Z][a-z]+(?:\^\d+)?\s*)+)([A-Z]*)((?:\d+(?:\.\d+)?(?:[Ee]\d+)?))\s*$/);
      if (symPrefixMatch) {
        var SYMBOL_LAYERS_P = {'!': 1, '@': 2, '#': 3, '$': 4, '%': 5, '&': 6, '~': 7, '<': 8, '>': 9, '?': 10};
        x.layer = SYMBOL_LAYERS_P[symPrefixMatch[1]] || 1;
        // Strip the symbol and let the rest fall through to oaMatch
        rem = symPrefixMatch[2] + (symPrefixMatch[3] || '') + symPrefixMatch[4];
      }

      // Ordinal-prefix chain with a full number argument — plain integer
      // ("AaG5"), decimal ("AaG5.5") or sci-notation ("AaGF7.626E12"); the old
      // (\d+) regex ate only "7" and dropped ".626E12".  Each token may carry
      // an explicit count ("Ijj^8", the toString spelling of a row whose count
      // reached the ^n form) and tokens may be space-separated (keeping "^8"
      // apart from the trailing base digits).
      var oaMatch = rem.match(/^((?:[A-Z][a-z]+(?:\^\d+)?\s*)+)([A-Z]*)((?:\d+(?:\.\d+)?(?:[Ee]\d+)?))$/);
      if (oaMatch) {
        var oaFullPrefix = oaMatch[1];
        var oaFinOps = oaMatch[2];
        var oaN = Number(oaMatch[3]);
        if (!isNaN(oaN) && isFinite(oaN) && oaN >= 0) {
          var oaTokens = [];
          var oaTokenRegex = /[A-Z][a-z]+(?:\^(\d+))?/g;
          var oaTm;
          while ((oaTm = oaTokenRegex.exec(oaFullPrefix)) !== null) {
            oaTokens.push({ token: oaTm[0].split("^")[0], rep: oaTm[1] ? Number(oaTm[1]) : 1 });
          }

          // A letter on a plain number is an operation: "Ab5" is 10{ω+1}5. Kept as the row
          // [1,1,1] over 5 it compared above 10{ω+1}10, whose rows are [8,0,1] over 10{10}10.
          // (A full set of rows over 10 is what toString() writes for a truncated value: those stay rows.)
          var oaFull = oaTokens.filter(function (t, i) { return i === 0 || t.token !== oaTokens[i - 1].token; }).length >= MetaNum.maxRows - 1;
          var oaValue = !oaFinOps && !oaFull && x.layer === 0 && symMantVal === null ? applyLetterTokens(oaTokens, oaN) : null;
          if (oaValue !== null) return negateIt ? oaValue.neg() : oaValue;

          var oaGroups = [];
          for (var ti = 0; ti < oaTokens.length; ti++) {
            var ot = oaTokens[ti];
            if (oaGroups.length > 0 && oaGroups[oaGroups.length - 1].token === ot.token) {
              oaGroups[oaGroups.length - 1].count += ot.rep;
            } else {
              oaGroups.push({token: ot.token, count: ot.rep});
            }
          }

          var oaRows = [];
          for (var gi = 0; gi < oaGroups.length; gi++) {
            var g = oaGroups[gi];
            var gU = g.token[0];
            var gUIdx = gU.charCodeAt(0) - 64;
            var gLower = g.token.slice(1);
            var gIndices = [];
            for (var li = 0; li < gLower.length; li++) {
              gIndices.push(gLower.charCodeAt(li) - 97);
            }
            var gK = gIndices.length;
            var gAllZero = true;
            var gFirstNonZero = -1;
            for (var li = 0; li < gK; li++) {
              if (gIndices[li] !== 0) {
                gAllZero = false;
                if (gFirstNonZero === -1) gFirstNonZero = li;
              }
            }
            var gLastIsA = gIndices[gK - 1] === 0;
            var gRow = [g.count];
            var gIsDiag = false;

            if (gAllZero) {
              for (var li = 0; li < gK; li++) gRow.push(0);
              gRow.push(gUIdx);
            } else if (gLastIsA && gFirstNonZero >= 0) {
              gIsDiag = true;
              for (var li = gK - 1; li >= 0; li--) {
                gRow.push(gIndices[li]);
              }
              gRow.push(gUIdx);
            } else {
              for (var li = gK - 1; li >= 0; li--) {
                gRow.push(gIndices[li]);
              }
              gRow.push(gUIdx);
            }
            oaRows.push({
              row: gRow,
              isDiag: gIsDiag,
              lowerIndices: gIndices,
              level: gUIdx
            });
          }

          oaRows.sort(function(a, b) {
            if (a.level !== b.level) return a.level - b.level;
            var maxLen = Math.max(a.lowerIndices.length, b.lowerIndices.length);
            for (var i = 0; i < maxLen; i++) {
              var va = i < a.lowerIndices.length ? a.lowerIndices[i] : 0;
              var vb = i < b.lowerIndices.length ? b.lowerIndices[i] : 0;
              if (va !== vb) return va - vb;
            }
            return 0;
          });

          x.array = [[oaN]];
          // Apply finite ops to r0 (single uppercase letters between ordinal tokens and number)
          if (oaFinOps) {
            for (var fi = 0; fi < oaFinOps.length; fi++) {
              var finLevel = oaFinOps.charCodeAt(fi) - 68; // E->1, F->2, G->3, ...
              if (finLevel > 0) {
                x.array[0][finLevel] = (x.array[0][finLevel] || 0) + 1;
              }
            }
            // The stripped exact-α mantissa folds into the ω^0 coefficient
            if (symMantVal !== null && isFinite(symMantVal) && symMantVal > 0) {
              x.array[0][0] = (x.array[0][0] || 0) + Math.log(symMantVal / 2) / Math.log(5);
            }
          }
          x._oaRowData = [];
          for (var gi = 0; gi < oaRows.length; gi++) {
            x.array.push(oaRows[gi].row);
            x._oaRowData.push({isDiag: oaRows[gi].isDiag});
          }
          if (negateIt) x.sign = -1;
          // De-layer: Aa form [*,0,1] with small r0, reduce layer by 1
          if (x.layer > 0 && x.array.length >= 2) {
            var lastRow = x.array[x.array.length - 1];
            if (lastRow.length === 3 && lastRow[1] === 0 && lastRow[lastRow.length - 1] === 1 &&
                x.array[0].length === 1 && x.array[0][0] >= 0 && x.array[0][0] <= MetaNum.maxCols - 2) {
              var baseVal = x.array[0][0];
              lastRow = [lastRow[0]];
              for (var di = 0; di < baseVal; di++) lastRow.push(0);
              lastRow.push(1);
              x.array[x.array.length - 1] = lastRow;
              x.layer--;
            }
          }
          return x.normalize();
        }
      }

      if (/^[A-Z]+/i.test(rem)) {
        var prefixMatch = rem.match(/^([A-Z]+)/i);
        var prefix = prefixMatch[0].toUpperCase();
        rem = rem.substring(prefixMatch[0].length).trim();
        // Letters are E to Z (or a lowercase e) in front of a number, so that a
        // word such as "hello" or "undefined" is not a value.
        if (!/^(?:[E-Z]|e)+$/.test(prefixMatch[0]) || rem === "") return MetaNum.NaN.clone();
        // Letters apply from the right: "FG10" is F(G(10)). The counts below hold one number
        // per letter, which is the same thing only while no letter stands left of a higher one.
        if (/[^Z]/.test(prefix) && prefix.split("").some(function (l, i) { return i > 0 && l > prefix[i - 1]; })) {
          var inOrder = readInner(rem);
          for (var oi = prefix.length - 1; oi >= 0; oi--) inOrder = MetaNum.TEN.arrow(prefix.charCodeAt(oi) - 68)(inOrder);
          return negateIt ? inOrder.neg() : inOrder;
        }
        var val = Number(rem);
        if (!isNaN(val) && isFinite(val)) {
          var counts = {};
          var maxIdx = 0;
          for (var i = 0; i < prefix.length; i++) {
            var letterPos = prefix.charCodeAt(i) - 64;
            if (letterPos >= 5) {
              var idx = letterPos - 4;
              counts[idx] = (counts[idx] || 0) + 1;
              maxIdx = Math.max(maxIdx, idx);
            }
          }
          x.array[0] = [val];
          var eCount = counts[1] || 0;
          var fCount = counts[2] || 0;
          if (maxIdx >= 2 && val < 0) {
            if (prefix === "F" && val === -1) return MetaNum.ZERO.clone();
            return MetaNum.NaN.clone();
          }
          if (fCount > 0 && eCount === 0 && fCount === 1 && maxIdx === 2 && val >= 0 && val === Math.floor(val)) {
            if (val === 0) {
              x.array = [[1]];
            } else if (val === 1) {
              x.array = [[10]];
            } else {
              x.array[0] = [10000000000, val - 2];
            }
          } else if (maxIdx === 1) {
            x.array[0][1] = eCount;
          } else {
            for (var idx = 1; idx <= maxIdx; idx++) {
              x.array[0][idx] = counts[idx] || 0;
            }
          }
          if (negateIt) x.sign = -1;
          return x.normalize();
        }
        // The remainder may be a sci-notation number beyond the double range
        // ("1.537E924") — Number() overflows to Infinity and the letter counts
        // above were skipped, so the display "EE1.537E924" (the format of
        // [[924.19,3]]) used to lose BOTH E's on parse.  Convert to the log
        // form and apply the counts on top: E^k(10^L) = [L, k+1].
        var sciRest = rem.match(/^([\d.]+)[Ee](-?\d+)\s*$/);
        if (sciRest) {
          var sciMantR = Number(sciRest[1]);
          var sciExpR = Number(sciRest[2]);
          if (!isNaN(sciMantR) && isFinite(sciMantR) && isFinite(sciExpR) && sciMantR > 0) {
            var logValR = Math.log10(sciMantR) + sciExpR;
            var countsR = {};
            var maxIdxR = 0;
            for (var ri = 0; ri < prefix.length; ri++) {
              var letterPosR = prefix.charCodeAt(ri) - 64;
              if (letterPosR >= 5) {
                var idxR = letterPosR - 4;
                countsR[idxR] = (countsR[idxR] || 0) + 1;
                maxIdxR = Math.max(maxIdxR, idxR);
              }
            }
            if (maxIdxR === 1) {
              x.array[0] = [logValR, (countsR[1] || 0) + 1];
            } else {
              x.array[0] = [logValR, 1];
              for (var idx3 = 1; idx3 <= maxIdxR; idx3++) {
                x.array[0][idx3] = (x.array[0][idx3] || 0) + (countsR[idx3] || 0);
              }
            }
            if (negateIt) x.sign = -1;
            return x.normalize();
          }
        }
        if (rem.length > 300 && /^\d*(?:\.\d*)?$/.test(rem)) {
          var longArg = MetaNum.fromString(rem);
          for (var li2 = prefix.length - 1; li2 >= 0; li2--) {
            var longLevel = prefix.charCodeAt(li2) - 68;
            if (longLevel >= 1) longArg = MetaNum.TEN.arrow(longLevel)(longArg);
          }
          return negateIt ? longArg.neg() : longArg;
        }
      }

      // Parse scientific notation with extreme exponents (e.g., 1E-1000000, 1E1000000)
      // that overflow/underflow JS Number
      var sciExtreme = rem.match(/^([\d.]+)[Ee](-?\d+)\s*$/);
      if (sciExtreme) {
        var sciMant = Number(sciExtreme[1]);
        var sciExp = Number(sciExtreme[2]);
        if (!isNaN(sciMant) && isFinite(sciMant) && isFinite(sciExp) && sciMant > 0) {
          var logVal = Math.log10(sciMant) + sciExp;
          if (logVal < -308) {
            // Very small: convert to reciprocal (sign=2)
            x.array[0][0] = -logVal;
            x.array[0][1] = 1;
            x.sign = negateIt ? -2 : 2;
            return x.normalize();
          } else if (logVal > 308) {
            // Very large: use E notation
            x.array[0][0] = logVal;
            x.array[0][1] = 1;
            if (negateIt) x.sign = -1;
            return x.normalize();
          }
          // Normal range: fall through to Number() below
        }
      }

      // Digits past the double range: 1 followed by 309 zeros, or 0.000…01
      if (rem.length > 300 && /^\d*(?:\.\d*)?$/.test(rem)) {
        var point = rem.indexOf(".");
        var whole = (point < 0 ? rem : rem.slice(0, point)).replace(/^0+/, "");
        var decimals = point < 0 ? "" : rem.slice(point + 1);
        var first = decimals.search(/[1-9]/);
        if (whole.length > 308) {
          return MetaNum.fromString((negateIt ? "-" : "") + whole.charAt(0) + "." + whole.slice(1, 20) + "e" + (whole.length - 1));
        }
        if (whole === "" && first >= 300) {
          return MetaNum.fromString((negateIt ? "-" : "") + decimals.charAt(first) + "." + (decimals.slice(first + 1, first + 20) || "0") + "e-" + (first + 1));
        }
      }

      var num = Number(rem);
      if (!isNaN(num) && isFinite(num)) {
        x.array[0][0] = num;
      } else {
        // No rule read all of the text. This was 0, which looks like a value.
        return MetaNum.NaN.clone();
      }
    }

    if (negateIt) x.sign = -1;
    return x.normalize();
  };

  
  // One stored form for values below 1, whichever way they were made: a plain
  // 1e-20 from here compared above the 1e-19 that new MetaNum(1e-19) stores.
  var readString = Q.fromString;
  Q.fromString = function (input) { return canonicalizeResult(readString(input)); };

  // The levels from ω^ω up are stored as a marker for the level and the height; the base is not in it.
  // x{α}y is never below x, so a base past the marker stays as it is.
  ["iterate", "itermult", "cuboiter", "iteraperiate", "expoiter", "trioterate", "trixxate", "aperixxate", "epsilonate"].forEach(function (name) {
    var marker = P[name];
    if (typeof marker !== "function") return;
    var withBase = function (y) {
      var r = marker.apply(this, arguments);
      return (this.array.length > 1 || this.layer > 0) && this.sign === 1 && r.lt(this) && new MetaNum(y).gte(MetaNum.ONE) ? this.clone() : r;
    };
    Object.keys(P).forEach(function (key) { if (P[key] === marker) P[key] = withBase; });
  });

  // ==================== BEAF Ordinal Helpers ====================
  // BEAF(a,b,c,d,e,f,...) = a{...+ω^3*(f-1)+ω^2*(e-1)+ω*(d-1)+c}b, so
  // coeffs = [c, d-1, e-1, f-1, …] (the constant term is not decremented).
  // An argument beyond MSI (or with ordinal structure) cannot be an exact
  // coefficient: it is reported in hugeArgs and supremum-collapsed
  // (ω^i*HUGE ≈ ω^(i+1)).
  Q._buildOrdinalCoeffs = function(args) {
    var coeffs = [];
    var hugeArgs = [];
    for (var i = 2; i < args.length; i++) {
      var arg = args[i];
      var eff = Infinity;
      if (arg.layer === 0 && arg.array.length === 1) {
        eff = metaFiniteCount(arg);
      }
      if (!(eff <= MAX_SAFE_INTEGER)) {
        hugeArgs.push(arg.clone());
        coeffs.push(Infinity);
      } else {
        // constant term (i=2) keeps its value; ω^k coefficients (i>=3) decrement
        coeffs.push(i === 2 ? Math.max(0, Math.floor(eff)) : Math.max(0, Math.floor(eff) - 1));
      }
    }
    return { coeffs: coeffs, hugeArgs: hugeArgs };
  };

  // Ordinal BEAF computation for 4+ arguments: BEAF(a,b,c,d,...) =
  // a{...+ω*d+c}b via the unified ordinal engine.  Huge coefficients (> MSI /
  // ordinal args) supremum-collapse (ω^i*HUGE ≈ ω^(i+1), lower coefficients
  // swallowed): 4{ω*5+X}2 = 4{ω*6}X, 4{ω*X+3}2 = 4{ω^2}X.  The result anchors
  // at the largest operand.
  Q._beafOrdinal = function(a, b, coeffs, hugeArgs) {
    a = new MetaNum(a);
    b = new MetaNum(b);
    var iHuge = -1;
    for (var i = coeffs.length - 1; i >= 0; i--) {
      if (!(coeffs[i] <= MAX_SAFE_INTEGER)) { iHuge = i; break; }
    }
    if (iHuge < 0) {
      // no huge coefficients: exact engine evaluation
      var cf = trimCoeffs(coeffs.map(function (c) { return Math.max(0, Math.floor(c)); }));
      if (cf.length === 0) return a.pow(b); // level 0 → a^b (b arg is the level-1 op)
      if (!coeffsHaveOmegaPart(cf)) return a.arrow(cf[0])(b); // finite level c
      return Q._applyExpansionTruncation(Q._ordinalHyperop(a, b, cf));
    }
    // collapse at the highest huge coefficient: coeffs[iHuge+1] += 1, zero the rest below
    var cf = coeffs.slice();
    for (var j = 0; j <= iHuge; j++) cf[j] = 0;
    while (cf.length <= iHuge + 1) cf.push(0);
    cf[iHuge + 1] = (cf[iHuge + 1] || 0) + 1;
    cf = trimCoeffs(cf);
    // anchor: the largest operand dominates (right-to-left composition)
    var anchor = a.max(b);
    for (var j = 0; j < (hugeArgs || []).length; j++) anchor = anchor.max(hugeArgs[j]);
    return Q._applyExpansionTruncation(Q._applyOrdinalRows(anchor, cf, 1));
  };

  // ==================== Hardy Hierarchy ====================
  // H_α(n) by transfinite recursion: H_0(n)=n, H_{α+1}(n)=H_α(n+1),
  // H_λ(n)=H_{λ[n]}(n), where λ[n] hits the lowest limit term
  // (…+ω^j·c_j)[n] = …+ω^j·(c_j−1)+ω^{j−1}·n.  Closed forms keep it finite:
  //   H_{β+c}(n) = H_β(n+c);   H_{β+ω·c}(n) = H_β(n·2^c).
  // Beyond the exact-iteration bound (j ≥ 2) an ω^j·c segment collapses into
  // the hyperoperation engine (F_j = H^{ω^j}):  H_{β+ω^j·c}(n) ≈ H_β(2{c}^j).
  var HARDY_EXACT_BOUND = 50;
  // H_α(n) — ITERATIVE (the original tail recursion grew hundreds of frames
  // deep for inputs like hardy(1e10+20) where n1≈40 makes every ω^j segment
  // take the exact branch: Maximum call stack size exceeded).
  Q._hardyH = function (coeffs, nArg) {
    // Coefficients are read/written STRUCTURALLY below (c[j] -= 1, c[j-1] = n,
    // c_j compared against HARDY_EXACT_BOUND) and a fractional coefficient is
    // the normal case once the running base is 10+f — the sub-unit canonical
    // form must not rewrite them into reciprocals.
    _skipCanon++;
    try {
    function MN(v) { return (v instanceof MetaNum) ? v.clone() : new MetaNum(v || 0); }
    var c = [];
    for (var i0 = 0; i0 < coeffs.length; i0++) c.push(MN(coeffs[i0]));
    var n = MN(nArg);
    var guard2 = 200000;
    // The exact limit-step expansion is only feasible while the running base n
    // stays a small plain integer; once n is structured (or the step budget is
    // exhausted) the nested expansion would take ~n^degree steps, so take the
    // same supremum collapse the engine uses above HARDY_EXACT_BOUND.
    function nIsSmallPlain() {
      if (n.layer !== 0 || n.array.length !== 1) return false;
      var nv = n.toNumber();
      return isFinite(nv) && nv === Math.floor(nv) && Math.abs(nv) <= HARDY_EXACT_BOUND;
    }
    while (--guard2 >= 0) {
      while (c.length > 0 && c[c.length - 1].eq(MetaNum.ZERO)) c.pop();
      if (c.length === 0) return n;                        // H_0(n) = n
      if (c.length === 1) return n.add(c[0]);              // H_c(n) = n + c
      if (c[0].gt(MetaNum.ZERO)) {                         // successor strip
        n = n.add(c[0]);
        c[0] = MetaNum.ZERO.clone();
        continue;
      }
      var j = 1;
      while (j < c.length && !c[j].gt(MetaNum.ZERO)) j++;
      if (j === 1) {                                       // ω-segment closed form
        // H_{β + ω·c1}(n) = H_β(n · 2^{c1}) — evaluate with the OLD c1
        var nWf = n.mul(new MetaNum(2).pow(c[1]));
        var beta = [MetaNum.ZERO.clone(), MetaNum.ZERO.clone()];
        for (var k = 2; k < c.length; k++) beta.push(c[k]);
        c = beta;
        n = nWf;
        continue;
      }
      if (j >= c.length) return n;       // no positive term left (safety net)
      // A coefficient can turn FRACTIONAL because the FS step writes the
      // running base n (n = 10+f for a fractional hardy input).  For
      // 0 < c_j < 1 the "-1" step would go negative, so take the PARTIAL step:
      // ω^j·f contributes ω^(j-1)·(n·f) — continuous, f→1 is the full
      // ω^(j-1)·n step and f→0 contributes nothing.
      var cjN = c[j].toNumber();
      if (isFinite(cjN) && cjN > 0 && cjN < 1 && j >= 2) {
        c[j] = MetaNum.ZERO.clone();
        c[j - 1] = n.mul(new MetaNum(Number(cjN.toPrecision(15))));
        continue;
      }
      // H_{ω^j·c}(n) applies F_j c times. A few times one by one make n huge, and
      // from there F_j is 10{j-1} at this precision, so the rest is a count.
      if (c[j].gt(HARDY_EXACT_BOUND) && isNumeric(c[j]) && c[j].sign === 1) {
        if (isNumeric(n) && n.lt(1e10)) {
          c[j] = c[j].sub(MetaNum.ONE);
          c[j - 1] = n.clone();
          continue;
        }
        if (n.layer === 0 && n.array.length === 1 && j - 1 < MetaNum.maxCols) {
          var left = Math.floor(c[j].toNumber());
          n = MetaNum.TEN.arrow(j - 1)(n);
          while (n.array[0].length < j) n.array[0].push(0);
          n.array[0][j - 1] += left - 1;
          n = n.normalize();
          c[j] = MetaNum.ZERO.clone();
          continue;
        }
      }
      if (c[j].gt(HARDY_EXACT_BOUND)) {                    // engine collapse
        // H_{β + ω^j·c}(n) ≈ H_β(2{c}j) — evaluate with the OLD c[j]
        var nCol = new MetaNum(2).arrow(j)(c[j]);
        var beta2 = [MetaNum.ZERO.clone()];
        for (var k2 = 0; k2 < j; k2++) beta2.push(MetaNum.ZERO.clone());
        for (var k3 = j + 1; k3 < c.length; k3++) beta2.push(c[k3]);
        c = beta2;
        n = nCol;
        continue;
      }
      // exact limit step on ω^j·c_j: c_j-=1, c_{j-1}=n
      c[j] = c[j].sub(MetaNum.ONE);
      c[j - 1] = n.clone();
    }
    // budget exhausted: keep whatever was accumulated (monotone)
    return n;
    } finally { _skipCanon--; }
  };

  // H_{ω^k}(n), the from-below base of hardy (n ≥ 1e10).  The exact expansion
  // writes a tower of level k-1 (H_{ω^10}(10) = 10{9}(11…21)), so array[0]
  // holds k entries and only fits while k ≤ maxCols.  Above that the running
  // base and the coefficients the limit steps write from it turn structured and
  // every later comparison/collapse is meaningless (hardy(1e10+11) collapsed to
  // [[1],[2,20]]), so the value is taken from the engine instead:
  // 10{k-1}(n+1) is exactly the lower bound the exact expansion stays above.
  Q._hardyOmegaPower = function (n1) {
    var n1Num = (n1.layer === 0 && n1.array.length === 1 && n1.array[0].length === 1) ? n1.toNumber() : Infinity;
    if (isFinite(n1Num) && n1Num >= 2) {
      var kFit = Math.floor(n1Num);
      if (kFit <= MetaNum.maxCols + 1) {
        // exact expansion — a fractional base (hardy("1e10+0.5"), n = 10+f)
        // flows through the fundamental-sequence steps (the partial-step rule
        // keeps the coefficients sane) and collapses into ONE plain row: the
        // fractional hyper-operation result, between hardy(1e10) and
        // hardy(1e10+1)
        var ec = [];
        for (var zi = 0; zi < kFit; zi++) ec.push(0);
        ec.push(1);
        return Q._hardyH(ec, n1);
      }
      // n1 > maxCols+1: the exact tower [c0, (n1-1)×(n1-2)] no longer fits
      // (22 entries for n1 = 22).  Keep the TRUNCATED cascade (level n1-1 over
      // the definitional base) instead of 10{n1-1}(n1+1): hardy("1e10+11") =
      // [3086.036…, 21×19] — strictly above hardy("1e10+10")'s exact
      // [6313063, 19×18] and far below 10{ω^ω+ω+1}10.
      var lv = Math.floor(n1Num) - 1;
      var depth = Math.min(Math.floor(n1Num) - 2, MetaNum.maxCols - 1);
      var r0 = Q._hardyBaseR0();
      var arr = [r0[0]];
      for (var di = 0; di < depth; di++) arr.push(lv);
      var out = new MetaNum(0);
      out.array = [arr];
      return out.normalize();
    }
    // structured / fractional operand: one ω-diagonal row (engine convention)
    return Q._applyOrdinalRows(n1, [0, 1], 1);
  };

  // Decimal digit string of a plain number stored as r0 = [v, 1] (= 10^v), or
  // null when the value is not in that form.  Only an actual POWER TOWER is
  // excluded (10^^k has the same shape but v ≥ 1e10), so "1e100000" keeps the
  // ordinary digit path — the old guard pushed it into the tower branch.
  Q._hardyDigitsOfPowForm = function (r0) {
    if (!r0 || r0.length !== 2 || r0[1] !== 1 || !isFinite(r0[0])) return null;
    if (r0[0] >= 1e10) return null;                  // power tower → slog branch
    var exN = Math.floor(r0[0]);
    if (exN < 0 || exN > 1000000) return null;       // digit string budget
    var mantN = Math.pow(10, r0[0] - exN);
    if (!isFinite(mantN)) return null;
    // the exponent is stored with ~15 significant digits, so the reconstructed
    // mantissa carries a rounding tail — 2e1000 is stored as 10^1000.301029995664
    // and 10^0.301029995664 = 1.9999999999999…, which would spell the digits
    // "19999…9" instead of "2000…0".  Round the mantissa to the digits the
    // exponent can actually hold before spelling it out.
    if (mantN > 0) mantN = Number(mantN.toPrecision(12));
    if (mantN >= 10 - 1e-9) { mantN /= 10; exN += 1; }
    var digN = String(mantN).replace('.', '');
    var zeroN = exN - (digN.length - 1);
    if (zeroN < 0) return null;
    return digN + '0'.repeat(zeroN);
  };

  // r0 of the definitional from-below base H_{ω^10}(10) = 10{9}(11…21) — the
  // base every hardy(n ≥ 1e10) value is built on.
  Q._hardyBaseR0 = function () {
    return Q._hardyOmegaPower(MetaNum.TEN.clone()).array[0].slice();
  };

  // issues.md truncation marker: once the ordinal rows overflow, the engine
  // collapses the base to [10].  hardy keeps its definitional base instead —
  // every level above it is carried by the ordinal rows, so the truncation
  // loses nothing but the unnameable low levels, and the value stays bigger
  // than the marker base (hardy is monotone across the truncation point).
  Q._hardyKeepBase = function (v) {
    var r0 = v.array[0];
    if (r0 && r0.length === 1 && r0[0] === 10) v.array[0] = Q._hardyBaseR0();
    return v;
  };

  // hardy(n, base): H_α(base), where α is built from the base-`base` digits of
  // n (hardy(1234) = H_{ω³+ω²·2+ω·3+4}(10); hardy(10,8) = H_{ω+2}(8) = 20
  // because "10" reads as "12" in base 8).  base defaults to 10 and must be an
  // integer in [2, 1000].  The base-10 path is the historical implementation;
  // other bases read the same ordinal off their own digit expansion.
  Q.hardy = function (n, base) {
    var b = hardyBase(base);
    if (b === 10) return Q._hardyDecimal(n);
    return Q._hardyBased(n, b);
  };

  // Base argument validation (undefined → the default 10).
  function hardyBase(base) {
    if (base === undefined || base === null) return 10;
    var b = (base instanceof MetaNum) ? base.toNumber() : base;
    if (typeof b !== 'number' || !isFinite(b) || b !== Math.floor(b) || b < 2 || b > 1000) {
      throw Error(metaNumError + 'hardy: base must be an integer in [2, 1000]');
    }
    return b;
  }

  // FGH(x, y) = H_{y^x}(y): the fast-growing hierarchy entry, defined through
  // hardy (f_x(y) with the hereditary base-y reading of y^x).
  Q.fgh = function (x, y) {
    var b = hardyBase(y);
    x = new MetaNum(x);
    if (x.isNaN()) return MetaNum.NaN.clone();
    if (x.isint() && x.sign === 1 && x.layer === 0 && x.array.length === 1 && x.array[0].length === 1) {
      var xi = x.toNumber();
      if (xi === 0) return new MetaNum(b + 1);
      if (xi < MetaNum.maxCols) {
        var coeffs = new Array(xi + 1);
        for (var i = 0; i < xi; i++) coeffs[i] = 0;
        coeffs[xi] = 1;
        return Q._hardyH(coeffs, new MetaNum(b));
      }
      if (Math.pow(b, xi) > MAX_SAFE_INTEGER) {
        return MetaNum.TEN.arrow(xi - 1)(b + 1);
      }
    }
    var arg = new MetaNum(b).pow(x);
    return Q._hardyBased(arg, b);
  };

  // Little-endian CNF coefficients of the base-b expansion of a decimal digit
  // string (most significant first), or null past the digit budget.  Repeated
  // division on the digit string keeps values beyond the double range exact.
  function hardyBaseCoeffs(decStr, b) {
    if (b === 10) {
      var c10 = [];
      for (var i = decStr.length - 1; i >= 0; i--) c10.push(decStr.charCodeAt(i) - 48);
      return c10;
    }
    var coeffs = [];
    var cur = decStr.replace(/^0+/, '');
    if (cur === '') cur = '0';
    var guard = 0;
    while (cur !== '0') {
      if (++guard > 100000 || coeffs.length > 100000) return null;
      var q = '';
      var rem = 0;
      for (var i = 0; i < cur.length; i++) {
        var acc = rem * 10 + (cur.charCodeAt(i) - 48);
        var d = Math.floor(acc / b);
        rem = acc - d * b;
        q += String.fromCharCode(48 + d);
      }
      cur = q.replace(/^0+/, '') || '0';
      coeffs.push(rem);
    }
    return coeffs;
  }

  // hardy(n, base) for base ≠ 10: the ordinal is read off the base-`base`
  // digits of n and evaluated on the argument `base` (+ any fraction of n).
  // Plain finite inputs only — structured / tower inputs keep the base-10
  // shadowing, which is decimal-specific.
  Q._hardyBased = function (n, b) {
    var rawNum = (typeof n === 'number') ? n
      : (typeof n === 'string' ? Number(n) : null);
    if (typeof n === 'string' && n.indexOf('+') > 0) {
      var plusParts = n.split('+');
      if (plusParts.length === 2 && plusParts[0] !== '' && plusParts[1] !== '' &&
          !/[eE]$/.test(plusParts[0]) && !/[eE]$/.test(plusParts[1])) {
        var pvA = new MetaNum(plusParts[0].trim());
        var pvB = new MetaNum(plusParts[1].trim());
        if (!pvA.isNaN() && !pvB.isNaN()) { n = pvA.add(pvB); rawNum = null; }
      }
    }
    if (rawNum !== null && !isFinite(rawNum)) rawNum = null;
    n = new MetaNum(n);
    if (n.isNaN()) return MetaNum.NaN.clone();
    if (n.sign === 2) return new MetaNum(b + n.toNumber());           // 0 < n < 1: H_0(b + n)
    if (n.sign !== 1) {
      throw Error(metaNumError + 'hardy: n must be a non-negative number');
    }
    var num = (rawNum !== null) ? rawNum
      : ((n.layer === 0 && n.array.length === 1) ? n.toNumber() : Infinity);
    var hStr = (rawNum === null && n.layer === 0 && n.array.length === 1)
      ? Q._hardyDigitsOfPowForm(n.array[0]) : null;
    if (!isFinite(num)) {
      if (n.layer === 0 && n.array.length === 1 && hStr !== null) {
        // a plain number beyond the double range: its exact digits
      } else {
        throw Error(metaNumError + 'hardy: base != 10 supports plain finite inputs only');
      }
    }
    var s = (hStr !== null) ? hStr : String(num);
    var eMatch = s.match(/^(\d)(?:\.(\d+))?e\+?(\d+)$/);
    if (eMatch) {
      var eFrac = eMatch[2] || '';
      var eZeros = Number(eMatch[3]) - eFrac.length;
      if (eZeros > 0) s = eMatch[1] + eFrac + '0'.repeat(eZeros);
    }
    var hFrac = 0;
    var hDot = s.indexOf('.');
    if (hDot >= 0) {
      hFrac = Number('0.' + s.slice(hDot + 1));
      s = s.slice(0, hDot);
    }
    var coeffs = hardyBaseCoeffs(s, b);
    if (coeffs === null) {
      throw Error(metaNumError + 'hardy: base expansion exceeds the digit budget');
    }
    return Q._hardyH(coeffs, new MetaNum(b + hFrac));
  };

  // MetaNum.hardy(n): the Hardy level of n (base 10).
  //   n < 10 → 10 + n;  otherwise the decimal digits of n become the CNF
  //   coefficients of an ordinal α (hardy(1234) = H_{ω³+ω²·2+ω·3+4}(10)) and
  //   the result is H_α(10).
  Q._hardyDecimal = function (n) {
    // A plain JS number / numeric string keeps its own decimal expansion: from
    // 1e16 on the library stores the value as 10^v (r0 = [v,1]) and the way
    // back through the double loses the low digits — hardy(1e16+1e13) =
    // hardy(10010000000000000) reads back as 10010000000000014, so the digit
    // path would take 14 instead of 1e13 as the "rest" of the ordinal.
    var rawNum = (typeof n === 'number') ? n
      : (typeof n === 'string' ? Number(n) : null);
    // v2.0.2: "1e10+0.5" / "1e10+11" / "1e16+1e13" — the digit path needs the
    // exact decimal value, and Number('1e10+0.5') is NaN (the old path read 0 →
    // hardy(0) = 10 → the [10] base).  Split the sum and add the parts exactly.
    if (typeof n === 'string' && n.indexOf('+') > 0) {
      var plusParts = n.split('+');
      if (plusParts.length === 2 && plusParts[0] !== '' && plusParts[1] !== '' &&
          !/[eE]$/.test(plusParts[0]) && !/[eE]$/.test(plusParts[1])) {
        var pvA = new MetaNum(plusParts[0].trim());
        var pvB = new MetaNum(plusParts[1].trim());
        if (!pvA.isNaN() && !pvB.isNaN()) {
          n = pvA.add(pvB);
          rawNum = null;
        }
      }
    }
    if (rawNum !== null && !isFinite(rawNum)) rawNum = null;
    n = new MetaNum(n);
    if (n.isNaN()) return MetaNum.NaN.clone();
    if (n.sign === 2) return new MetaNum(10 + n.toNumber());          // 0 < n < 1: H_0(10 + n)
    if (n.sign !== 1) {
      throw Error(metaNumError + 'hardy: n must be a non-negative number');
    }
    // v2.1 (issues.md): MetaNum-object input. Values beyond double range or
    // carrying ordinal rows/layers read their STRUCTURE as the ordinal:
    //   a power tower 10^^k shadows to ω^ω^…^ω (k ω's), and H there is the
    //   engine diagonal 10{ω^ω^…^ω(k ω's)}10 = 10.epsilonate(k) — so
    //   hardy(10^^MSI) = the MetaNum limit exactly (slog(10^^MSI) = MSI).
    //   Ordinal-row / ε-layer values sit at their own Hardy position
    //   (H_{ω^β}(10) = 10{β}10) and map to themselves.
    var num = (rawNum !== null) ? rawNum
      : ((n.layer === 0 && n.array.length === 1) ? n.toNumber() : Infinity);
    // r0 = [v, 1] means 10^v — the plain-number form the library uses once a
    // value leaves the plain-integer range.  Read the decimal expansion off
    // that mantissa/exponent pair when the double itself is unavailable
    // (hardy("1.8e308") — beyond Number.MAX_VALUE).
    var hStr = (rawNum === null && n.layer === 0 && n.array.length === 1)
      ? Q._hardyDigitsOfPowForm(n.array[0]) : null;
    if (!isFinite(num)) {
      if (n.layer === 0 && n.array.length === 1) {
        // v2.0.2: a PLAIN number that merely exceeds the double range (hardy
        // ("1.8e308") — 1.8e308 > Number.MAX_VALUE) is not a power tower, so it
        // must not fall into the tower branch: read its decimal expansion and
        // keep the ordinary digit path (hardy(1.8e308) stays layer 0).
        // (A tower 10^^k has the same shape but v ≥ 1e10, so the size guard
        // below keeps towers on the slog branch.)
        if (hStr === null) {
        var hVal = n.slog();
        // a clean power tower shadows to ω^ω^…^ω (k ω's); slog(10^^k) = [[k]]
        // (a plain single number — NOT the structured slog of, say, G600)
        if (hVal.layer === 0 && hVal.array.length === 1 && hVal.array[0].length === 1) {
          var hNum = hVal.toNumber();
          if (isFinite(hNum) && hNum >= 2 && hNum <= Number.MAX_SAFE_INTEGER) {
            // k ≤ MSI: the tower fits the engine limit (f_ε₀); k > MSI is
            // beyond ε₀, where the Hardy hierarchy is undefined → Infinity.
            // The ordinal is read off the value itself (V = 10^W gives
            // α = ω^ord(W)): while the height leaves a readable exponent the
            // result is the ordinary cascade on the from-below base (hardy(ee10)
            // = the ω^ω cascade, layer 0); above that it becomes a layer marker
            // of layer ceil(k)-3 (ee20 … eee10 → 1, eee20 … → 2, …).
            var r0T = n.array[0];
            // Clean power towers: every extra 10^ level in the input raises
            // hardy's layer by ONE, the rows stay those of the innermost
            // readable expansion (hardy("1e308") = the layer-0 cascade,
            // hardy("e1e308") = the same rows at layer 1, …).  The stored tower
            // r0 = [v, k] is (k-1) levels over 10^v; layer L adds L more.
            if (r0T && r0T.length === 2 && r0T[1] >= 1 &&
                r0T[1] === Math.floor(r0T[1]) &&
                isFinite(r0T[0]) && r0T[0] >= 10 &&
                (r0T[1] >= 2 || r0T[0] >= 1e10)) {
              var towerInner;
              if (r0T[1] >= 2) {
                // peel (k-1) levels at once: hardy = layerUp^(k-1)(hardy(10^v))
                var towerBase = new MetaNum(0);
                towerBase.sign = 1;
                towerBase.layer = 0;
                towerBase.array = [[r0T[0], 1]];
                towerInner = Q.hardy(towerBase);      // hardy(10^v), layer 0/1
                return Q._rawLayerMarker(towerInner.array[0],
                  n.layer + (r0T[1] - 1) + towerInner.layer,
                  towerInner.array.slice(1));
              }
              // single 10^ level over a readable exponent: hardy(10^v) =
              // layerUp(hardy(v))
              towerInner = Q.hardy(r0T[0]);
              return Q._rawLayerMarker(towerInner.array[0], n.layer + 1,
                towerInner.array.slice(1));
            }
            if (hNum <= 3 && r0T && r0T.length === 2 && r0T[1] === 1 &&
                isFinite(r0T[0]) && r0T[0] >= 10) {
              return Q._hardyLeading(r0T[0], 1, MetaNum.TEN.clone());
            }
            var kc = Math.ceil(hNum - 1e-9);
            // position inside the band (kc-1, kc]: monotone in the tower height,
            // kept just below 1 so the layer does not jump at the band edge
            var kFrac = Math.min(Math.max(hNum - (kc - 1), 0), 0.999999);
            if (kc <= 4) {
              // layer 1: 10{ω^y}10 = L1 [[base],[1,y,1]] with y = ω + t, t
              // growing with the tower height so the band stays monotone —
              // the base is hardy's definitional from-below base, not the
              // bare [10] marker (issues: a truncated base keeps
              // [3086.036,9×8])
              var tv = Math.max(1, Math.round((hNum - 3) * 1e6));
              return Q._layerMarker(Q._hardyBaseR0(), 1, [[1, tv, 1]]);
            }
            // layer kc-4 over the ω³ row, between the towers of kc-2 and kc-1 ω's: the
            // fractional tower height is in the base, so the band stays monotone as well
            // (beyond ~1e15 the fraction is not representable in the exponent)
            return Q._layerMarker([kc > 1e15 || kFrac < 1e-15 ? 10 : 10 + Number((kc - 2 + kFrac - (kc - 2)).toPrecision(15))],
              kc - 4, [[1, 0, 0, 0, 1]]).normalize();
          }
        }
        // layer-0 value beyond a clean 10^^k with k ≤ MSI: finite
        // hyperoperations above tetration (G600, 3{9}3, …) or a tower taller
        // than 10^^MSI exceed the library's ε₀ ceiling → Infinity
        return new MetaNum(Infinity);
        }
      }
      // Issue #32: a layer-0 value with ordinal rows (Aa21, Aa100, Aaa16,
      // !Aa16, …) is past the clean power-tower ceiling.  Reading its decimal
      // digits as the ordinal gives an α at or beyond ε₀, so the Hardy value
      // is unrepresentable → Infinity.  (ε-layer values keep the structural
      // self-map: H_{ω^β}(10) = 10{β}10.)
      if (hStr === null) {
        if (n.layer === 0 && n.array.length > 1) return new MetaNum(Infinity);
        return n.clone().normalize();
      }
    }
    return Q._hardyDigits((hStr !== null) ? hStr : String(num), num);
  };

  // H_α(10) for the ordinal α that the decimal digits s spell (num: the same as a double)
  Q._hardyDigits = function (s, num) {
    // > 1e20 arrives in scientific notation ('1e+21') — expand to the exact
    // decimal digits so the digit-reading stays monotone (issues.md v2.1:
    // hardy must support > 1e15 inputs)
    var eMatch = s.match(/^(\d)(?:\.(\d+))?e\+?(\d+)$/);
    if (eMatch) {
      var eFrac = eMatch[2] || '';
      var eZeros = Number(eMatch[3]) - eFrac.length;
      if (eZeros > 0) s = eMatch[1] + eFrac + '0'.repeat(eZeros);
    }
    // v2.0.2: fractional argument.  The ordinal is read from the INTEGER part's
    // digits while the base argument becomes 10+f, so H stays continuous in n:
    //   hardy(10.38)  = H_ω(10.38)    = 10.38·2      = 20.76
    //   hardy(100.1)  = H_{ω²}(10.1)  = 10.1·2^10.1  = 11084.709858935355
    var hFrac = 0;
    var hDot = s.indexOf('.');
    if (hDot >= 0) {
      hFrac = Number('0.' + s.slice(hDot + 1));
      s = s.slice(0, hDot);
    }
    var hArg = hFrac > 0 ? new MetaNum(10 + hFrac) : MetaNum.TEN.clone();
    if (s.length >= 11) {
      // n ≥ 1e10: n = dk·10^kExp + rest → α = ω^ord(kExp)·dk + ord(rest), and
      // H_α(10) = H_{ω^ord(kExp)·dk}(H_ord(rest)(10)) — the lower part acts
      // first (n1 = H_rest(10), recursive for rest < 1e10) and then becomes the
      // fundamental-sequence argument of the leading term.  kExp = 10 (ord ω):
      // hardy(1e10) = H_{ω^10}(10) = [3086.036065328153, 9×8] exactly; kExp ≥ 11
      // mirrors the engine's 10{ω+c}(9+dk) rows on the smaller definitional
      // base, so hardy(1e11) < 10{ω+1}10.
      var kExp = s.length - 1;
      var dk = s.charCodeAt(0) - 48;
      var restStr = s.slice(1);
      var restNum = Number(restStr);
      var n1 = hArg.clone();
      // the fractional part flows into the rest part too: hardy("1e10+1.5")
      // = H_{ω^10}(hardy(1.5)) = H_{ω^10}(11.5) — dropping the fraction here
      // made every 1e10+k.f input behave like 1e10+k
      if (isFinite(restNum) && restNum > 0) n1 = Q.hardy(restNum + hFrac);
      else if (/[1-9]/.test(restStr)) {
        // issue #17: the rest itself can exceed the double range — hardy("1.5e309")
        // has rest = 5e308 > Number.MAX_VALUE, so Number() overflowed to Infinity
        // and hardy(Infinity) collapsed the whole value to Infinity (integer
        // mantissas like hardy("1e309") kept working because their rest is 0).
        // Go on with the digits themselves: through a MetaNum they would come
        // back rounded, with new low digits at every step.
        n1 = Q._hardyDigits(restStr.replace(/^0+/, ""), Infinity);
      }
      return Q._hardyLeading(kExp, dk, n1);
    }
    if (num < 10) return new MetaNum(10 + num);
    var coeffs = [];
    for (var i = s.length - 1; i >= 0; i--) coeffs.push(s.charCodeAt(i) - 48);
    return Q._hardyH(coeffs, hArg);
  };

  // The leading term ω^ord(kExp)·dk of hardy's ordinal, evaluated from below on
  // the already-computed lower part n1 = H_ord(rest)(10).
  // #42: Hardy successor 计数与 arrow rule 2 不同。
  // Hardy: ω^(γ+1)[n] = ω^γ·n，即 n 个 H_{ω^γ} segments。
  // Arrow: a{α+1}b = a{α}(a{α+1}(b−1))，a{α+1}1 = a，即 n-1 次应用。
  // 本适配器是 _hardyLeading 的私有职责，不外溢到共享 engine。
  // 输入为 CNF 系数数组、固定基本列索引 n = 10 与预算。
  // 内部复用 _hyperopFromOrdinalRaw 取得 arrow 镜像，只读取行形状，不修改 arrow 行为。
  // 在 expansion truncation 之前，把 arrow 计数（n-2）转换为 Hardy 计数（n-1）。
  Q._hardySuccessorMirrorRows = function (ordCoeffs, n, budget) {
    var mir = Q._hyperopFromOrdinalRaw(MetaNum.TEN.clone(), MetaNum.TEN.clone(), ordCoeffs);
    var rows = [];
    for (var ri = 1; ri < mir.array.length; ri++) {
      var row = mir.array[ri].slice();
      // arrow 计数 n-2 → Hardy 计数 n-1（连同 _hardyOmegaPower 基底共 n 段）
      row[0] = row[0] + 1;
      rows.push(row);
    }
    return rows;
  };

  Q._hardyLeading = function (kExp, dk, n1) {
      // a plain operand still has a single plain number as its whole array[0]
      var nPlain = (n1.layer === 0 && n1.array.length === 1 && n1.array[0].length === 1);
      var n1Num = nPlain ? n1.toNumber() : Infinity;
      if (kExp === 10) {
        // H_{ω^ω·dk}(n1): the first ω^ω-segment is H_{ω^n1}(n1) (from below),
        // every further one adds one ω-row
        return Q._hardyKeepBase(
          Q._applyOrdinalRows(Q._hardyOmegaPower(n1), [0, 1], dk - 1)).normalize();
      }
      // kExp ≥ 11: β = ord(kExp) and ω^β·dk is dk APPLICATIONS of H_{ω^β}, one
      // row [1, β] each (hardy(1.1e11) = [3086.036,9×8] [1,1,1]).  The first
      // application on a plain operand expands from below (base H_{ω^n1}(n1)
      // plus the 10{β}10 cascade), strictly below 10{ω+1}10.
      // kExp may be non-integer (the tower branch passes 10^9.05 = 1122018454.3):
      // only the integer digits spell the ordinal, the fraction raises the
      // from-below base — reading String(kExp) verbatim put the decimal POINT
      // into the row (charCode('.')-48 = -2) and inflated it to one column per
      // character (issue #15: hardy("ee9.05")).
      var kInt = Math.floor(kExp);
      var kFracH = kExp - kInt;
      var ks = String(kInt);
      var ordCoeffs = [];
      for (var oi = ks.length - 1; oi >= 0; oi--) ordCoeffs.push(ks.charCodeAt(oi) - 48);
      var out, extra;
      if (nPlain && isFinite(n1Num) && n1Num >= 2) {
        // the fractional part of kExp raises the from-below base (10+f)
        var baseN1 = (kFracH > 1e-12) ? n1.add(new MetaNum(Number(kFracH.toPrecision(15)))) : n1;
        out = Q._hardyOmegaPower(baseN1);
        // #42: 使用 Hardy 专用镜像计数适配器，在截断前把 arrow 计数转换为 Hardy 计数
        var mirRows = Q._hardySuccessorMirrorRows(ordCoeffs, 10, MetaNum.maxRows);
        for (var ri = 0; ri < mirRows.length; ri++) {
          out = Q._applyOrdinalRows(out, mirRows[ri].slice(1), mirRows[ri][0]);
        }
        extra = dk - 1;
      } else {
        // structured operand: H_{ω^β} has no room left to expand into, so each
        // application is one more row [1, β]
        out = n1.clone();
        extra = dk;
      }
      if (extra > 0) out = Q._applyOrdinalRows(out, ordCoeffs, extra);
      return Q._hardyKeepBase(out).normalize();
  };

  // ==================== BEAF Array Notation ====================
  // Bowers' Exploding Array Function (googology.fandom.com/wiki/Array_notation):
  //   1. {a} = a, {a,b} = a^b
  //   2. {a,b,c,...,n,1} = {a,b,c,...,n}
  //   3. {a,1,b,c,...,n} = a
  //   4. {a,b,1,...,1,c,d,...,n} = {a,a,a,...,{a,b-1,1,...,1,c,d,...,n},c-1,d,...,n}
  //   5. {a,b,c,d,...,n} = {a,{a,b-1,c,d,...,n},c-1,d,...,n}

  // Internal recursive BEAF computation
  Q._beafRecursive = function(args, depth) {
    if (depth === undefined) depth = 0;
    if (depth > 500) return MetaNum.NaN.clone(); // safety limit
    var len = args.length;
    if (len === 0) return MetaNum.ONE.clone();
    if (len === 1) return args[0].clone();
    if (len === 2) return args[0].pow(args[1]);

    // Remove trailing 1s (Rule 2)
    while (len > 2 && args[len - 1].eq(MetaNum.ONE)) { args.pop(); len--; }

    // After removing trailing 1s, re-check length
    if (len <= 2) {
      return len === 1 ? args[0].clone() : args[0].pow(args[1]);
    }

    // 3-entry optimization: {a, b, c} = a{c}b (use hyperoperators).
    // Route all 3-entry calls to arrow() so non-integer or negative c never
    // falls into Rule 5's non-terminating c - 1 recursion.
    if (len === 3) {
      var c = args[2];
      if (c.isint() && c.sign === 1) {
        var cNum = c.toNumber();
        if (isFinite(cNum)) return args[0].arrow(cNum)(args[1]);
      }
      return args[0].arrow(c)(args[1]);
    }

    // Rule 3: {a, 1, ...} = a
    if (args[1].eq(MetaNum.ONE)) return args[0].clone();

    // 4+ arguments: use ordinal arithmetic instead of recursion
    if (len >= 4) {
      var coeffsInfo = Q._buildOrdinalCoeffs(args);
      return Q._beafOrdinal(args[0], args[1], coeffsInfo.coeffs, coeffsInfo.hugeArgs);
    }

    // Rule 4: {a, b, 1, ..., 1, c, d, ...}
    if (args[2].eq(MetaNum.ONE)) {
      var pilotIdx = 2;
      while (pilotIdx < len && args[pilotIdx].eq(MetaNum.ONE)) pilotIdx++;
      if (pilotIdx >= len) {
        return args[0].pow(args[1]);
      }
      var c = args[pilotIdx];
      var newArgs = [args[0].clone()];
      for (var i = 1; i < pilotIdx - 1; i++) newArgs.push(args[0].clone());
      var orig = args.map(function(x) { return x.clone(); });
      orig[1] = args[1].sub(MetaNum.ONE);
      newArgs.push(Q._beafRecursive(orig, depth + 1));
      newArgs.push(c.sub(MetaNum.ONE));
      for (var i = pilotIdx + 1; i < len; i++) newArgs.push(args[i].clone());
      return Q._beafRecursive(newArgs, depth + 1);
    }

    // Rule 5: {a, b, c, d, ...} = {a, BEAF(a, b-1, c, d, ...), c-1, d, ...}
    var orig = args.map(function(x) { return x.clone(); });
    orig[1] = args[1].sub(MetaNum.ONE);
    var newArgs = [args[0].clone(), Q._beafRecursive(orig, depth + 1), args[2].sub(MetaNum.ONE)];
    for (var i = 3; i < len; i++) newArgs.push(args[i].clone());
    return Q._beafRecursive(newArgs, depth + 1);
  };

  // Public BEAF function: MetaNum.BEAF(a, b, c, ...)
  Q.BEAF = function() {
    var args = Array.prototype.slice.call(arguments);
    if (args.length > MetaNum.maxCols) {
      throw Error(metaNumError + 'BEAF: too many arguments (max ' + MetaNum.maxCols + ')');
    }
    var metaArgs = args.map(function(a) { return new MetaNum(a); });
    return Q._beafRecursive(metaArgs);
  };

  // Parse BEAF string: {a,b,c,...}
  // Also accepts the sign/reciprocal spellings toBeaf() emits (issue #21):
  //   "-{5}" (negative) and "{10,320}⁻¹" (sub-unit), and "Infinity" / "-Infinity".
  Q.fromBeaf = function(str) {
    if (typeof str !== 'string') return MetaNum.NaN.clone();
    var s = str.trim();
    var negate = false;
    if (s.charAt(0) === '-') { negate = true; s = s.slice(1).trim(); }
    if (s === 'Infinity') return negate ? MetaNum.NEGATIVE_INFINITY.clone() : MetaNum.POSITIVE_INFINITY.clone();
    var reciprocal = false;
    if (s.slice(-2) === '\u207B\u00B9') { reciprocal = true; s = s.slice(0, -2).trim(); }
    if (s.charAt(0) !== '{' || s.charAt(s.length - 1) !== '}') {
      return MetaNum.NaN.clone();
    }
    var inner = s.slice(1, -1).trim();
    if (inner === '') return MetaNum.NaN.clone();
    var parts = inner.split(',');
    var args = [];
    for (var i = 0; i < parts.length; i++) {
      var val = Number(parts[i].trim());
      if (!isFinite(val) || val < 1) return MetaNum.NaN.clone();
      args.push(val);
    }
    var out = Q.BEAF.apply(null, args);
    if (reciprocal) out = out.rec();
    if (negate) out = out.neg();
    return out;
  };

  // The integer !Aa<n> = 10{ω^n}10 (issue #19: "!" adds one ω^ to the level).
  // While the ω^n expansion fits the row budget — the cascade's top row
  // [8, 9×n] needs n+1 ≤ maxCols columns — store the full rule-3 cascade at
  // `layer` (0 for "!", 1 for "@", …).  Past the budget the cascade would
  // silently truncate ω^n down to ω^(maxCols-1), so instead go ONE LAYER UP
  // and keep the de-!-ed compact [[n],[1,0,1]] — the de-layer rule's
  // over-budget form, which preserves n in r0 (e.g. !Aa300).
  function bangAaInteger(n, layer) {
    if (n + 1 <= MetaNum.maxCols) {
      var coeffs = [];
      for (var i = 0; i < n; i++) coeffs.push(0);
      coeffs.push(1);
      var v = Q._hyperopFromOrdinalRaw(MetaNum.TEN.clone(), MetaNum.TEN.clone(), coeffs);
      v.layer = layer || 0;
      return v;
    }
    return new MetaNum({ sign: 1, layer: (layer || 0) + 1, array: [[n], [1, 0, 1]] });
  }

  // Build the error thrown when a value has no faithful BEAF text form.
  function unrepresentableToBeaf(x) {    var err = new Error(metaNumError + 'toBeaf: value has no BEAF representation ' +
      '(multi-row / layered internal form cannot be encoded as {a,b,...})');
    err.name = 'MetaNumUnrepresentableError';
    err.code = 'METANUM_UNREPRESENTABLE';
    return err;
  }

  // Convert to BEAF string: {a,b,c,...}
  P.toBeaf = function() {
    var x = this.clone().normalize();
    if (x.isNaN()) return 'NaN';
    // BEAF has no infinite array; write it as toHyperE() and toString() do
    // (it was "{NaN}", which fromBeaf() read back as NaN).
    if (x.isInfinite()) return x.sign < 0 ? '-Infinity' : 'Infinity';
    // issue #21: a negative value keeps its sign — "-" prefixed to the BEAF of
    // its magnitude — instead of silently dropping it (MetaNum(-5) used to
    // come back as "{5}").  sign -2 is the negative sub-unit case, which the
    // recursive call spells as "-{…}⁻¹".
    if (x.sign === -1 || x.sign === -2) {
      var pos = x.clone();
      pos.sign = (x.sign === -1) ? 1 : 2;
      return '-' + pos.toBeaf();
    }
    // issue #21: a sub-unit value (sign 2 — r0 holds the RECIPROCAL) spells the
    // BEAF of the value it represents with a "⁻¹" suffix:
    //   MetaNum("1e-320") → "{10,320}⁻¹"   (reciprocal 10^320 = {10,320})
    //   MetaNum("0.001")  → "{1000}⁻¹"     (reciprocal 1000 < MSI)
    // instead of dropping the sign and printing the bare reciprocal.
    var suffix = '';
    if (x.sign === 2) {
      if (!(x.layer === 0 && x.array.length === 1)) throw unrepresentableToBeaf(x);
      suffix = '\u207B\u00B9';
      x = x.rec();
    }
    if (x.layer === 0 && x.array.length === 1) {
      if (x.eq(MetaNum.ZERO)) return '{0}';
      var r0 = x.array[0];
      // [e, 1] is exactly 10^e = BEAF {10, e}. Keep the base instead of
      // dropping it and emitting the bare exponent (issue #17 D02:
      // BEAF(10,16) used to come back as "{16}"). Only a positive value with a
      // round-trippable argument (e >= 1) is encoded this way; everything else
      // keeps the historical decimal approximation of the leading term.
      if (x.sign === 1 && r0.length === 2 && r0[1] === 1 &&
          typeof r0[0] === 'number' && isFinite(r0[0]) && r0[0] >= 1) {
        return '{10,' + decimalPlaces(r0[0], 6) + '}' + suffix;
      }
      return '{' + decimalPlaces(r0[0], 6) + '}' + suffix;
    }
    // A multi-row / layered value has no faithful BEAF text: the ordinal-row
    // form does not determine the BEAF iteration count `b`, and dumping the
    // internal rows is never acceptable output (issue #17 D03). Fail loudly
    // instead of emitting `[...]` literals or a placeholder `?` argument.
    throw unrepresentableToBeaf(x);
  };


  // other methods

  P.clone = function () {
    var x = makeRaw(deepCloneArray(this.array), this.sign, this.layer);
    if (this._oaIsDiag !== undefined) x._oaIsDiag = this._oaIsDiag;
    if (this._oaRowData !== undefined) x._oaRowData = this._oaRowData.map(function (d) { return { isDiag: d.isDiag }; });
    return x;
  };

  function objectCreate() {
    var x = {};
    x.array = [[0]];
    x.sign = 1;
    x.layer = 0;
    return x;
  }

  function clone(obj) {
    var i, p, ps;
    function MetaNum(input, input2, input3) {
      var x = this;
      if (!(x instanceof MetaNum)) return new MetaNum(input, input2, input3);

      if (input === undefined || input === null) {
        x.array = [[0]];
        x.sign = 1;
        x.layer = 0;
        return x;
      }

      if (typeof input === "number" && input2 === undefined) {
        if (input === 0) {
          x.array = [[0]];
          x.sign = 1;
          x.layer = 0;
          return x;
        }
        if (isFinite(input)) {
          var av = input < 0 ? -input : input;
          var sgn = input < 0 ? -1 : 1;
          if (av >= 1) {
            if (av <= MAX_SAFE_INTEGER) {
              x.array = [[av]];
            } else {
              x.array = [[Math.log10(av), 1]];
            }
            x.sign = sgn;
            x.layer = 0;
            return x;
          }
          // 0 < av < 1
          if (av < 1e-308) {
            var logRecip = -Math.log10(av);
            if (isFinite(logRecip) && logRecip > 0) {
              x.array = [[logRecip, 1]];
              x.sign = sgn === -1 ? -2 : 2;
              x.layer = 0;
              return x;
            }
          }
          if (!_skipCanon) {
            // reciprocal past 2^53 in E-form, as canonicalizeSubUnit stores it
            x.array = 1 / av > MAX_SAFE_INTEGER ? [[-Math.log10(av), 1]] : [[1 / av]];
            x.sign = sgn === -1 ? -2 : 2;
          } else {
            x.array = [[av]];
            x.sign = sgn;
          }
          x.layer = 0;
          return x;
        }
        x.array = [[isNaN(input) ? NaN : Infinity]];
        x.sign = input === -Infinity ? -1 : 1;
        x.layer = 0;
        return x;
      }

      if (input instanceof MetaNum) {
        x.array = deepCloneArray(input.array);
        x.sign = input.sign;
        x.layer = input.layer;
        if (input._oaIsDiag !== undefined) x._oaIsDiag = input._oaIsDiag;
        if (input._oaRowData !== undefined) x._oaRowData = input._oaRowData.map(function (d) { return { isDiag: d.isDiag }; });
        return x;
      }

      var parsedObject = null;
      if (typeof input === "string" && (input[0] === "[" || input[0] === "{")) {
        try {
          parsedObject = JSON.parse(input);
        } catch (e) {}
      }

      var temp;
      // Public primitive input: a numeric literal / decimal string in (0,1) or
      // (-1,0) is stored as the reciprocal with sign 2 / -2.  Array/object input
      // (engine internals, JSON, parsers) is left exactly as given.
      var publicInput = false;
      if (parsedObject) {
        temp = Q.fromObject(parsedObject);
      } else if (typeof input === "string") {
        publicInput = true;
        temp = Q.fromString(input);
      } else if (Array.isArray(input)) {
        temp = Q.fromArray(input, input2, input3);
      } else if (typeof input === "object") {
        temp = Q.fromObject(input);
      } else if (typeof input === "bigint") {
        temp = Q.fromBigInt(input); // Number(input) is Infinity past 1.8e308
      } else {
        publicInput = true;
        temp = objectCreate();
        var num = Number(input);
        if (!isNaN(num) && isFinite(num)) {
          temp.array = [[Math.abs(num)]];
          temp.sign = num < 0 ? -1 : 1;
          temp.layer = 0;
          temp.normalize = P.normalize;
          temp = temp.normalize();
        } else if (isNaN(num)) {
          temp.array = [[NaN]];
        } else {
          temp.array = [[Infinity]];
          temp.sign = num < 0 ? -1 : 1;
        }
      }
      if (publicInput) canonicalizeSubUnit(temp);

      x.array = deepCloneArray(temp.array);
      x.sign = temp.sign;
      x.layer = temp.layer;
      if (temp._oaIsDiag !== undefined) x._oaIsDiag = temp._oaIsDiag;
      if (temp._oaRowData !== undefined) x._oaRowData = temp._oaRowData.map(function(d) { return {isDiag: d.isDiag}; });

      return x;
    }

    P.constructor = MetaNum;
    MetaNum.prototype = P;

    MetaNum.JSON = 0;
    MetaNum.STRING = 1;

    MetaNum.NONE = 0;
    MetaNum.NORMAL = 1;
    MetaNum.ALL = 2;

    // expandOrdinals: Generate all Cantor normal form terms below a given ordinal level
    // cantorLevel: determines max nesting depth (diag range and numVals range)
    // maxVal: determines value range (0..maxVal) for each position
    // Returns array of ordinal rows [[1, v0, diag], [1, v0, v1, diag], ...]
    MetaNum.expandOrdinals = function (cantorLevel, maxVal) {
      var rows = [];
      var maxRows = MetaNum.maxCols - 1; // 99

      if (cantorLevel < 0) cantorLevel = 0;

      // nv (number of intermediate v's) must be bounded by cantorLevel:
      //   cantorLevel 0 → nv up to 0, rows are finite level (length 2)
      //   cantorLevel 1 → nv up to 1 (ω^1 rows, length 3)
      //   cantorLevel 2 → nv up to 2 (ω^2 rows, length 4)
      // In general: nv_max = cantorLevel (or 1 at minimum)
      var nvMax = Math.max(cantorLevel, 0);

      // Use maxVal as diag upper bound for proper cardinal expansion
      var diagMax = Math.max(maxVal, 1);

      for (var nv = 0; nv <= nvMax && rows.length < maxRows; nv++) {
        if (nv === 0) {
          // Finite level: just [count, d] where d is the finite level
          for (var d0 = diagMax; d0 >= 1 && rows.length < maxRows; d0--) {
            rows.push([1, d0]);
          }
          continue;
        }
        for (var d = 1; d <= diagMax && rows.length < maxRows; d++) {
          var total = Math.pow(maxVal + 1, nv);
          for (var ci = 0; ci < total && rows.length < maxRows; ci++) {
            var vals = [];
            var tmp = ci;
            for (var k = 0; k < nv; k++) {
              vals.push(tmp % (maxVal + 1));
              tmp = Math.floor(tmp / (maxVal + 1));
            }
            var row = [1];
            for (var k = 0; k < nv; k++) row.push(vals[k]);
            row.push(d);
            rows.push(row);
          }
        }
      }

      // Add boundary/special row only if it fits within nvMax:
      // Boundary row has nv = maxVal+1 zeros → length = maxVal+3 → ω^{maxVal+1} level.
      // To respect cantorLevel, we only add it if (maxVal+1) <= nvMax, otherwise cap at cantorLevel.
      if (rows.length < maxRows) {
        var boundaryNv = Math.min(maxVal + 1, nvMax);
        if (boundaryNv >= 0) {
          var bRow = [1];
          for (var k = 0; k < boundaryNv; k++) bRow.push(0);
          bRow.push(1);
          rows.push(bRow);
        }
      }

      return rows;
    };

    // getCantorLevel: map operation level to expandOrdinals cantorLevel
    // v0 values: 0=ω+1, 1=ω*2+1, 2=ω*3+1, 3-5=ω^ω range,
    //            6=ω^2+1, 7=ω^2+ω, 8=ω^2+ω+1, 9=ω^2*2,
    //            10=ω^3, 11=ω^3+1, ...
    MetaNum.getCantorLevel = function (levelN) {
      // For now, simple mapping based on known cases
      if (levelN <= 0) return 0;     // ω+1: expande
      if (levelN <= 2) return 1;     // ω*2+1 through ω*3+1
      if (levelN <= 5) return 1;     // ω^ω diagonalization range
      if (levelN <= 9) return 1;     // ω^2 range
      if (levelN <= 11) return 2;    // ω^3 range
      // Default: use levelN / some factor
      return Math.min(Math.floor(levelN / 5) + 1, MetaNum.maxCols);
    };

    MetaNum.clone = clone;
    MetaNum.config = MetaNum.set = config;

    for (var prop in Q) {
      if (Q.hasOwnProperty(prop)) {
        MetaNum[prop] = Q[prop];
      }
    }

    if (obj === void 0) obj = {};
    if (obj) {
      ps = ['maxRows', 'maxCols', 'serializeMode', 'debug'];
      for (i = 0; i < ps.length;) if (!obj.hasOwnProperty(p = ps[i++])) obj[p] = this[p];
    }

    MetaNum.config(obj);

    return MetaNum;
  }

  function defineConstants(obj) {
    // maxRows / maxCols are clamped to [10, 1000] on every write, direct or
    // through config() — outside the range the array structures lose their
    // invariants (r0 diagonal needs ≥ 2 levels, row budgets exceed the
    // ordinal-row machinery).
    if (Object.defineProperty) {
      ['maxRows', 'maxCols'].forEach(function (p) {
        var store = obj[p];
        Object.defineProperty(obj, p, {
          configurable: true,
          enumerable: true,
          get: function () { return store; },
          set: function (v) {
            var n = Math.floor(Number(v));
            if (!isFinite(n)) return;
            if (n < 10) n = 10;
            if (n > 1000) n = 1000;
            store = n;
          }
        });
      });
    }
    for (var prop in R) {
      if (R.hasOwnProperty(prop)) {
        var val = R[prop];
        if (typeof val === "string") {
          obj[prop] = new MetaNum(val);
        } else if (Object.defineProperty) {
          Object.defineProperty(obj, prop, {
            configurable: false,
            enumerable: true,
            writable: false,
            value: new MetaNum(val)
          });
        } else {
          obj[prop] = new MetaNum(val);
        }
      }
    }
    return obj;
  }

  function config(obj) {
    if (!obj || typeof obj !== 'object') {
      throw Error(metaNumError + 'Object expected');
    }
    var i, p, v,
      ps = [
        'maxRows', 10, 1000,
        'maxCols', 10, 1000,
        'serializeMode', 0, 1,
        'debug', 0, 2
      ];
    for (i = 0; i < ps.length; i += 3) {
      if ((v = obj[p = ps[i]]) !== void 0) {
        if (Math.floor(v) === v && v >= ps[i + 1] && v <= ps[i + 2]) this[p] = v;
        else throw Error(invalidArgument + p + ': ' + v);
      }
    }
    return this;
  }

  MetaNum = clone(MetaNum);
  MetaNum = defineConstants(MetaNum);

  // Sub-unit canonical form: the engine's structural CONSUMERS (gamma, slog,
  // layeradd, pentate_log, …) read r0 as a plain magnitude, so they run with it
  // off — otherwise they saw reciprocals where they expected values (gamma(0.5)
  // read r0 [2] as 2).  The PRODUCERS (constructor, arithmetic, log10/ln/exp,
  // root, neg) stay canonicalized, so MetaNum(0.5).sign === 2.
  (function () {
    var rawConsumers = [
      'gamma', 'lambertw', 'slog', 'layeradd', 'layeradd10',
      'pentate', 'pentate_log', 'pentate_root', 'ssrt', 'linear_sroot',
      'hyper_log', 'hyper_root', 'tetrate', 'expande', 'explode',
      'expandainate', 'expoiter', 'slayer', 'fastest_hypergrow',
      'logBase', 'mod', 'arrow'
    ];
    for (var ri = 0; ri < rawConsumers.length; ri++) {
      var name = rawConsumers[ri];
      var fn = P[name];
      if (typeof fn !== 'function') continue;
      P[name] = (function (orig) {
        return function () {
          _skipCanon++;
          var out;
          try { out = orig.apply(this, arguments); }
          finally { _skipCanon--; }
          // The hyper-op builders (arrow, tetrate, expande, …) return a
          // CLOSURE that carries out the real computation — the guard is gone
          // by then, so the chain ran canonicalized and drifted by an ULP
          // (4{25}4 → 153.906997547968 instead of …802).  Re-arm around it.
          if (typeof out === 'function') {
            return function () {
              _skipCanon++;
              try { return out.apply(this, arguments); }
              finally { _skipCanon--; }
            };
          }
          return out;
        };
      })(fn);
    }
    // Q-level entry points that drive the same structural machinery
    var rawStatics = ['BEAF', '_beafRecursive', 'arrow', 'beaf'];
    for (var si = 0; si < rawStatics.length; si++) {
      var sfn = Q[rawStatics[si]];
      if (typeof sfn !== 'function') continue;
      Q[rawStatics[si]] = (function (orig) {
        return function () {
          _skipCanon++;
          try { return orig.apply(this, arguments); }
          finally { _skipCanon--; }
        };
      })(sfn);
    }
  })();

  MetaNum['default'] = MetaNum.MetaNum = MetaNum;

  if (typeof define == 'function' && define.amd) {
    define(function () {
      return MetaNum;
    });
  } else if (typeof module != 'undefined' && module.exports) {
    module.exports = MetaNum;
  } else {
    if (!globalScope) {
      globalScope = typeof self != 'undefined' && self && self.self == self
        ? self : Function('return this')();
    }
    globalScope.MetaNum = MetaNum;
  }
})(this);