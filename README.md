# MetaNum

[![NPM](https://img.shields.io/npm/v/metanum.svg)](https://www.npmjs.com/package/metanum)

- MetaNum v2.2.1 by dlsdl

A huge number library holding up to X↑↑X&9e15.

This reaches level f<sub>ε₀</sub>, which is the limit of well-defined expressions in BEAF, hence the name.

MetaNum provides a robust implementation of hierarchical number representation based on ordinal arithmetic. It can handle numbers far beyond standard JavaScript Number limits, using a sophisticated multi-dimensional array structure to represent ordinal numbers up to ε₀ (ω^ω^ω^……with ω floors). Internally, each MetaNum instance is represented as:

- **sign**: 1 (positive), -1 (negative), 2 (reciprocal positive), -2 (reciprocal negative)
- **array**: 2-dimensional array `[[r0, r1, r2, ...,rn], [acount, a1, a2, ...,ax], [bcount, b1, b2, ...,by], ...,[mcount, m1, m2, ...,mz]]` where the first row holds the base value and finite hyper-operation exponents and subsequent rows hold ordinal terms, ordinal terms are sorted by levels from small to big
- **layer**: Non-negative integer representing the ω exponent tower height of hyperoperation level(ω^ω^……(ω polynomial) with layer ω^'s)

Using extended arrow operations(see #Mathematical Background), a metanum number can be represented as \[none(sign=1)|-(sign=-1)|1/(sign=2)|-1/(sign=-2)] \[mcount(10{ω^(z-1)\*mz+...+ω^2\*m3+ω\*m2+m1})'s ... bcount(10{ω^(y-1)\*by+...+ω^2\*b3+ω\*b2+b1})'s acount(10{ω^(x-1)\*ax+...+ω^2\*a3+ω\*a2+a1})'s rn(10{n})'s ... r3(10{3})'s r2(10{2})'s r1(10{1})'s r0 (layer=0)|10{ω^ω^...(layer-1 ω^'s) (ω^(ω^(z-1)\*mz+...+ω^2\*m3+ω\*m2+m1)\*mcount+...+ω^(ω^(y-1)\*by+...+ω^2\*b3+ω\*b2+b1)\*bcount+ω^(ω^(x-1)\*ax+...+ω^2\*a3+ω\*a2+a1)\*acount+ω^n\*rn+...+ω^3\*r3+ω^2\*r2+ω\*r1+r0)}10 (layer>=1)]

In Fast Growing Hierarchy, a metanum number is nearly `f_ω^ω^…(layer-1 ω^'s)…(ω^(ω^(z-1)*mz+…+ω^2*m3+ω^*m2+m1)*mcount+…+ω^(ω^(y-1)*by+…+ω^2*b3+ω*b2+b1)*bcount+ω^(ω^(x-1)*ax+…+ω^2*a3+ω*a2+a1)*acount+ω^n*rn+…+ω^3*r3+ω^2*r2+ω*r1+r0)[10](layer>=1)` or `f^mcount_(ω^(z-1)*mz+…+ω^2*m3+ω^*m2+m1)[…[f^bcount_(ω^(y-1)*by+…+ω^2*b3+ω^*b2+b1)[f^acount_(ω^(x-1)*ax+…+…ω^2*a3+ω*a2+a1)[rn 10{n}'s … r3 10^^^'s r2 10^^'s r1 10^'s r0]]…](layer=0)`

## Installation

```bash
npm install metanum
```

## Creating Instances

```javascript
// From a plain number
const a = new MetaNum(428571);
const b = MetaNum.fromNumber(-2.71828);

// From a string (supports scientific notation, hyper-operations, letter notation, brackets, etc.)
const c = new MetaNum("1.797e308");
const d = MetaNum.fromString("1F5");            // tetration: 10^^5
const e = MetaNum.fromString("E100#2");           // Hyper-E: 10^10^100 (googolplex)
const f = MetaNum.fromString("GF^2 E^3 123");     // letter notation
const g = MetaNum.fromString("Aa100");            // letter notation
const r = MetaNum.fromString("3.000Ad98");        // text written by format(), to the digits shown
const n = MetaNum.fromString("hello");            // NaN: text that is not a number (it was 0 up to v2.2.2)
const h = MetaNum.fromString("[[10], [1, 3]]");   // bracket notation

// From an array
const i = MetaNum.fromArray([2.71828, 1, 2]);        // array=[[2.71828, 1, 2]], =10^^10^^10^2.71828
const j = MetaNum.fromArray([10], 1, 1);          // layer 1
const normalized = MetaNum.fromArray([1e10, 520.73, 1]);
// Construction normalizes coefficients: normalized.array=[[10000000000,520,1]]; the numeric value is preserved.

// From an object / JSON
const k = MetaNum.fromJSON('{"sign":1,"array":[[428571]],"layer":0}');
const l = MetaNum.fromObject({ sign: 1, array: [[1, 2]], layer: 0 });

// From BigInt
const m = MetaNum.fromBigInt(10n ** 100n);

// From Hyper-E notation
const n = MetaNum.fromHyperE("EE100");
```

## Constants

```javascript
MetaNum.MAX_SAFE_INTEGER   // 9007199254740991
MetaNum.MAX_E                  // log10(MSI)=15.954589770191
MetaNum.POSITIVE_INFINITY  // Infinity
MetaNum.NEGATIVE_INFINITY  // -Infinity
MetaNum.GRAHAMS_NUMBER     // Graham's number (approximation)
MetaNum.TRITRI             // 3↑↑↑3 = 3^^^3
MetaNum.QqQe308            // QqQe308 = 10{ω17+16}10{ω17+4}308 (for incremental games)
```

## Basic Usage

```javascript
// Arithmetic
const sum = MetaNum.add(15, 27);           // 42 (static)
const diff = new MetaNum(27).sub(15);      // 12 (instance)
const product = new MetaNum(15).mul(27);   // 405
const quotient = new MetaNum(27).div(15);  // 1.8

// Power & roots
new MetaNum(2).pow(10);          // 1024
new MetaNum(100).sqrt();         // 10
new MetaNum(27).cbrt();          // 3
new MetaNum(8).root(3);          // 2
new MetaNum(10).exp();           // e^10

// Logarithms
new MetaNum(100).log10();               // 2
new MetaNum(8).log(2);                  // 3
new MetaNum(Math.E).ln();               // 1

// Comparison
const x = new MetaNum(10), y = new MetaNum(20);
x.lt(y);     // true
x.gt(y);     // false
x.eq(y);     // false
x.lte(y);    // true
x.gte(y);    // false
x.neq(y);    // true
x.min(y);    // 10
x.max(y);    // 20

// Comparison with tolerance
x.eq_tolerance(new MetaNum(10.0001), 1e-3);  // true
x.cmp_tolerance(y, 1e-7);                     // -1

// Sign checks
x.ispos();   // true
x.isneg();   // false
x.isNaN();   // false
x.isFinite(); // true
x.isint();   // true

// Rounding
new MetaNum(3.7).floor();   // 3
new MetaNum(3.2).ceil();    // 4
new MetaNum(3.5).round();   // 4

// Reciprocal & absolute
new MetaNum(4).rec();       // 0.25
new MetaNum(-5).abs();      // 5
new MetaNum(5).neg();       // -5

// Factorial & Gamma
new MetaNum(5).fact();      // 120
new MetaNum(0.5).gamma();   // Γ(0.5) = √π

// Modulo
new MetaNum(10).mod(3);     // 1

// Lambert W function
new MetaNum(1).lambertw();  // Ω ≈ 0.5671
```

## Hyper-Operations (Tetration & Beyond)

```javascript
// Tetration: a^^b
new MetaNum(2).tetr(3);         // 2^^3 = 2^2^2 = 16
new MetaNum(2).tetr(4);         // 2^^4 = 65536
MetaNum.tetr(2, 5);             // 2^^5

// With payload (offset)
new MetaNum(10).tetr(2, new MetaNum(5));  // 10^^2 with payload 5

// Pentation: a^^^b
new MetaNum(2).pent(3);         // 2^^^3

// General arrow notation: a↑^n b
new MetaNum(2).arrow(3)(4);     // 2↑↑↑4 (pentation)
MetaNum.arrow(3, 4, 3);         // 3↑↑↑↑3 = g_1

// Chain notation
new MetaNum(2).chain(4, 3);     // 2→4→3

// Aperiation: x.aper(y) = x{y}y
new MetaNum(2).aper(3);         // 2{3}3 = 65536
```

## Super-logarithm & Super-root

```javascript
// Super-logarithm (inverse of tetration)
new MetaNum(16).slog(2);        // slog_2(16) = 3
new MetaNum(65536).slog();      // slog_10(65536) = 1.6827297550016 — after the #37 fix
                                // (2026-12-02 review) the closed form agrees with the
                                // principal-branch real inverse hyper_log(65536,10,2)

// Super-square-root
new MetaNum(27).ssrt();         // ssqrt(27)

// Linear super-root
new MetaNum(100).linear_sroot(3); // ³ss̅r̅t̅(100)

// Layer arithmetic
new MetaNum(10).layeradd(3);    // add 3 layers of exponentiation
new MetaNum(10).layeradd10(3);  // 10^^3 (explicit base 10)

// General hyperoperation inverses: if a{α}c = d then d.hyper_log(a)(α) = c and d.hyper_root(c)(α) = a
// (real-valued: non-integer heights/bases come back as non-integers; see "Continuous real-valued inverses")
MetaNum(14).hyper_log(2)(0);          // 2*7 = 14 → 7
MetaNum(100000).hyper_log(10)(1);     // 10^5 → 5
MetaNum(65536).hyper_log(2)(2);       // 2↑↑4 → 4 (slog)
MetaNum(65536).hyper_root(4)(2);      // 2↑↑4 → 2 (base recovery)
MetaNum(10).arrow(3)(3).hyper_root(3)(3); // 10↑↑↑3 → 10
MetaNum(7).hyper_log(2)(0);           // 3.5 — a real answer, not 3 or 4
MetaNum(3).hyper_log(2)(1);           // 1.5849625… = log₂(3)
MetaNum(2).hyper_root(2)(1);          // 1.4142135… = √2
MetaNum(2).tetr(2.5).hyper_log(2)(2); // 2.5 — the real height
MetaNum(2).tetr(2.5).hyper_log(2)(2, { diagnostics: true });
                                      // InverseResult { status: "approximate", value: 2.4999…, residual: …, … }
```

## Hyper-Operations up to ε₀

These functions represent iterated diagonalizations at increasing ordinal levels from ω to ε₀:

```javascript
const x = new MetaNum(10);

// Level ω: diagonalize ω*y (→ a↑^a a)
x.aperiote(3);            // aper(3) = h10

// Level ω+1: iterate aperiote
x.expande(3);             // expa(3) = h11

// Level ω+2: iterate expande
x.multiexpande(3);        // muea(3) = h12

// Level ω+3: iterate multiexpande
x.powerexpande(3);        // poea(3) = h13

// Level ω*2: diagonalize ω+y
x.aperioexpande(3);       // apea(3) = h20

// Level ω*2+1: iterate aperioexpande
x.explode(3);             // expl(3) = h21

// Level ω*2+2: iterate explode
x.multiexplode(3);        // muel(3) = h22

// Level ω*3: diagonalize ω*2+y
x.aperioexplode(3);       // apel(3) = h30

// Level ω*3+1: iterate aperioexplode
x.detonate(3);            // deto(3) = h31

// Level ω*4: diagonalize ω*3+y
x.aperiodetonate(3);      // apdt(3) = h40

// Level ω^2: diagonalize ω*y
x.aperionate(3);          // apeo(3) = h100

// Level ω^2+1: iterate aperionate
x.megote(3);              // mego(3) = h101

// Level ω^2+2: iterate megote
x.multimegote(3);         // mume(3) = h102

// Level ω^2+ω: diagonalize ω^2+y
x.aperimegote(3);         // apmg(3) = h110

// Level ω^2+ω+1: iterate aperimegote
x.megoexpande(3);         // mgea(3) = h111

// Level ω^2+ω*2: diagonalize ω^2+ω+y
x.aperimegoexpande(3);    // apme(3) = h120

// Level ω^2*2: diagonalize ω^2+ω*y
x.megoaperionate(3);    // mgao(3) = h200

// Level ω^2*2+1: iterate megoaperionate
x.gigote(3);              // gigo(3) = h201

// Level ω^2*2+ω: diagonalize ω^2*2+y
x.aperigigote(3);         // apgg(3) = h210

// Level ω^2*3: diagonalize ω^2*2+ω*y
x.gigoaperionate(3);      // ggap(3) = h300

// Level ω^3: diagonalize ω^2*y
x.aperiatote(3);        // apat(3) = h1000

// Level ω^3+1: iterate aperiatote
x.powiainate(3);          // pwan(3) = h1001

// Level ω^3+ω: diagonalize ω^3+y
x.expandainate(3);        // epan(3) = h1010

// Level ω^3+ω^2: diagonalize ω^3+ω*y
x.megodainate(3);         // mgan(3) = h1100

// Level ω^3*2: diagonalize ω^3+ω^2*y
x.powiairate(3);          // pwar(3) = h2000

// Level ω^4: diagonalize ω^3*y
x.aperioguate(3);         // apgu(3) = h10000

// Level ω^ω: diagonalize ω^x (layer 1 transition)
x.iterate(3);                // iter(3) = hww

// Level ω^ω+1: iterate ω^ω level operations
x.itermult(3);            // itmu(3) = hw01

// Level ω^ω+ω: diagonalize ω^ω+y (result is sensitive to both base x and the full operand y)
x.iteraperiate(3);         // itap(3) = hw0w

// Level ω^ω*2: (ω^ω)*2 = ω^ω + ω^base
x.cuboiter(3);            // cube(3) = hwx2

// Level ω^(ω+1): ω^(ω+1) = ω^ω*ω → ω^(ω*y)
x.expoiter(3);            // expo(3) = hwa1

// Level ω^(ω*2): ω^(ω*2) = ω^(ω+base)
x.trioterate(3);          // tria(3) = hwm2

// Level ω^(ω^2): diagonalize ω^(ω*y)
x.trixxate(3);            // trix(3) = hwp2

// Level ω^(ω^ω): diagonalize ω^(ω^y) (layer 2)
x.aperixxate(3);          // apix(3) = hwpw

// Level ε₀ = ω↑↑ω: diagonalize ω↑↑y (layer 3+)
x.epsilonate(3);          // epsl(3) = hepsl
```

## Inverse Operations

Each expansion operation has a corresponding inverse for decrementing ordinal structure:

```javascript
x.i_aper(z)     // i10 = inverse of aperiote
x.i_expa(z)     // i11 = inverse of expande
x.i_muea(z)     // i12 = inverse of multiexpande
x.i_poea(z)     // i13 = inverse of powerexpande
x.i_apea(z)     // i20 = inverse of aperioexpande
x.i_expl(z)     // i21 = inverse of explode
x.i_muel(z)     // i22 = inverse of multiexplode
x.i_apel(z)     // i30 = inverse of aperioexplode
x.i_deto(z)     // i31 = inverse of detonate
x.i_apdt(z)     // i40 = inverse of aperiodetonate
x.i_apeo(z)     // i100 = inverse of aperionate
x.i_mego(z)     // i101 = inverse of megote
x.i_mume(z)     // i102 = inverse of multimegote
x.i_apmg(z)     // i110 = inverse of aperimegote
x.i_mgea(z)     // i111 = inverse of megoexpande
x.i_apme(z)     // i120 = inverse of aperimegoexpande
x.i_mgao(z)     // i200 = inverse of megoaperionation
x.i_gigo(z)     // i201 = inverse of gigote
x.i_apgg(z)     // i210 = inverse of aperigigote
x.i_ggap(z)     // i300 = inverse of gigoaperionate
x.i_apat(z)     // i1000 = inverse of aperiatotion
x.i_pwan(z)     // i1001 = inverse of powiainate
x.i_epan(z)     // i1010 = inverse of expandainate
x.i_mgan(z)     // i1100 = inverse of megodainate
x.i_pwar(z)     // i2000 = inverse of powiairate
x.i_apgu(z)     // i10000 = inverse of aperioguate
x.i_iter(z)     // iww = inverse of iter
x.i_itmu(z)     // iw01 = inverse of itermult
x.i_itap(z)     // iw0w = inverse of iteraperiate
x.i_cube(z)     // iwx2 = inverse of cuboiter
x.i_expo(z)     // iwa1 = inverse of expoiter
x.i_tria(z)     // iwm2 = inverse of trioterate
x.i_trix(z)     // iwp2 = inverse of trixxate
x.i_apix(z)     // iwpw = inverse of aperixxate
x.i_epsl(z)     // iepsl = inverse of epsilonate
```

### Root forms: c.{α}root(b) = a

Each expansion operation also has a **root-form inverse** recovering the **base** (the log form `x.i_<op>(a)` above recovers the height `b`; the root form takes the height and recovers the base): if `a{α}b = c` then `c.<op>_root(b) = a`, e.g. `(10{ω}15).aperiote_root(15) = 10` just like `(10{ω}15).i_aper(10) = 15`.

The base map `a ↦ a{α}b` is monotone on the declared principal branch, so the base is recovered by the **continuous real-valued solver** described below — the same dispatcher `hyper_log`/`hyper_root` use at the finite levels. Beyond the representation budget the stored value no longer encodes the base (huge-argument markers; base-independent layer markers at the ω^ω+ levels — with the exception of `iteraperiate`, whose finite form is base-dependent after the #43 fix), and the root returns the **smallest base reproducing the stored value** on the declared branch (`minimal-reproducing`, see below).

Every root form also exists under its short alias (`x.r_aper(z)`, `x.r_expa(z)`, …), as a static (`MetaNum.aperiote_root(value, height)`), and under the equivalent `root_<op>` name (`x.root_aperiote(z)`, `MetaNum.root_aperiote(value, height)`). `root_<op>` is an added alias — `<op>_root` and `r*` keep their names and semantics.

### Continuous real-valued inverses: definitions, API, algorithm, results and limits

Both inverse families solve one equation with one unknown. The forward function is never redefined for the inverse:

```
F(n, α, b) = n{α}b            (rules 1–4, the unified limit rule n{λ}b = n{λ[b]}b,
                                successor interpolation x{α}(m+f) = x{α-1} applied m times to x^f,
                                fractional coefficients and fractional levels — all unchanged)

log form:   fix n and α, solve F(n, α, b) = c   for the real height  b
root form:  fix α and b, solve F(n, α, b) = c   for the real base    n
```

### The operations follow n{λ}b = n{λ[b]}b exactly

To keep the continuity, every operation above is evaluated with the unified limit rule `n{λ}b = n{λ[b]}b` — the final operand is **b**. Only take the fundamental sequence and not change any number. Whenever the reduced level λ[y] still fits a Cantor-normal-form coefficient row the whole fundamental-sequence cascade is evaluated:

```javascript
MetaNum(3).iterate(5);     // 3{ω^ω}5 = 3{ω^5}5 = 3{ω^4*5}5 = … = 3{ω^4*4+ω^3*4+ω^2*4+ω*4+5}5 = (3{ω^4*4+ω^3*4+ω^2*4+ω*4+4})^3… → layer=0, top row [3,4,4,4,4,4]
```

Levels ≥ ω^ω have no finite coefficient row, so the result is stored as the compact **layer marker** of λ[y] (see the representation rule above: layer L ⇒ `10{ω^ω^…(L ω^'s)…^(ω^'s polynomial)}10`):

so the encoded ordinals grow with the operation (`iter < itmu < cube < expo < tria < trix < apix < epsl`) and with y, and `epsilonate(MSI)` is exactly the library's ε-tower cap. Results > epsilonate(MSI) will return Infinity.

### Fractional hyperoperation levels

Levels interpolate geometrically; `x{n+f}y = x{n+1}(θf)` with `θf` continuous between `x{n}y` (f=0) and `x{n+1}y` (f=1). For the canonical diagonal this is exactly `10{n+f}10 = 10{n+1}(2·5^f)`, monotone between 10{3}10 and 10{4}10:

```javascript
MetaNum(10).arrow(3.5)(10);   // 10{3.5}10 = 10{4}(2·5^0.5)
MetaNum(10).arrow(3.2)(10);   // 10{3.2}10 = 10{4}(2·5^0.2)
```

### Non-integer arguments at ordinal levels

The same continuity applies to the ω-and-above operations. Successor levels follow `x{α}(m+f) = x{α-1}` applied m times to `x^f`; the ω level matches `aperiote` exactly, so composition identity holds verbatim:

```javascript
MetaNum(10).expande(2.1);      // 10{ω+1}2.1 = 10{ω}10{ω}(10^0.1)
MetaNum(10).expande(2);        // 10{ω}10 (continuous at the integers)
MetaNum(10).multiexpande(2.1); // (10{ω+1})²(10^0.1)
```

**Limit levels** take the fundamental sequence at the full (fractional) `y`. The sequence can then carry fractional coefficients, which resolve against the operand y — the same number that indexes the fundamental sequence:

- ω^(k)·(c+f) = ω^(k)·c + ω^(k-1)·(y·f), applied top-down (ω^0.1 = y^0.1), so only the constant term can still be fractional;
- a leftover fractional constant γ+f is interpolated like a finite level (above): x{γ+f}y = x{γ+1}θ with θ = θ0·(y/θ0)^f and θ0 = 1 + log_x(y). It starts at x{γ}y for f=0, because x{γ+1}(1+h) = x{γ}(x^h), and ends at x{γ+1}y. For y = x, θ0 is 2 and this is x{γ+1}(2·(y/2)^f).

**Successor levels** keep `x{α}(m+f) = x{α-1}` applied m times to `x^f`, so the value grows with f inside the interval and converges to the next integer as f → 1:

```javascript
MetaNum(10).h21(2.01);  // 10{ω2+1}2.01=10{ω2}10{ω2}10^0.01(=1.023293)=10{ω2}10{ω+1.023293}1.023293=10{ω2}10{ω+1}(2^0.023293)^0.976707*(10^0.023293)^0.023293
MetaNum(10).h21(2.5);     // 10{ω2+1}2.5
MetaNum(10).h21(2.99);    // 10{ω2+1}2.99
```

For the ω+1 / ω+2 / ω+3 levels the applications after the first still have an operand inside MSI, so those are evaluated directly by the rule (that is the `10{ω}10{ω}(10^0.1)` composition above) — which is also the exact identity. An iteration count beyond direct evaluation diagonalizes through the engine's huge-argument convention (y plus one α-level marker row). Then we have:

10{ω\*2}2.1=10{ω+2.1}2.1=10{ω+3}2\*(2.1/2)^0.1

3{ω\*2}2.1=3{ω+2.1}2.1=3{ω+3}2\*(2.1/2)^0.1

10{ω^2}2.1=10{ω\*2.1}2.1=10{ω\*2+2.1\*0.1}2.1=10{ω\*2+0.21}2.1

3{ω^2}2.1=3{ω\*2.1}2.1=3{ω\*2+2.1\*0.1}2.1=3{ω\*2+0.21}2.1

10{ω^ω}2.1=10{ω^2.1}2.1=10{ω^2\*2.1^0.1}2.1=10{ω^2\*1.077}2.1=10{ω^2+0.339638}2.1

3{ω^ω}2.1=3{ω^2.1}2.1=3{ω^2\*2.1^0.1}2.1=3{ω^2.1\*1.077}2.1=3{ω^2+0.339638}2.1

## BEAF Operations

Bowers' Exploding Array Function (BEAF) is supported via ordinal arithmetic for 3+ arguments:

```javascript
// BEAF(a,b,c,d,e,f,...) = a{...+ω^3*(f-1)+ω^2*(e-1)+ω*(d-1)+c}b (the constant term keeps its value; ω-and-above coefficients decrement by 1)

// 3-entry: {a,b,c} = a↑^c b (standard up-arrow notation)
MetaNum.BEAF(3, 3, 2);       // 3↑↑3 = 7625597484987
MetaNum.BEAF(3, 3, 3);       // 3↑↑↑3 = tritri

// 4-entry: {a,b,c,d} = a(ω*(d-1)+c level operation)b
MetaNum.BEAF(2, 2, 1, 2);    // 2{ω+1}2 = 4
MetaNum.BEAF(3, 3, 1, 2);    // 3{ω+1}3 (distinguishes the ordinal level from 3{ω}3)
MetaNum.BEAF(3, 3, 3, 3);    // 3{ω*2+3}3

// 5+ entry: ordinal arithmetic
MetaNum.BEAF(10, 2, 1, 1, 2); // 10{ω^2}2
MetaNum.BEAF(3, 3, 3, 3, 2);  // 3{ω^2+ω*2+3}3
MetaNum.BEAF(4, 5, 6, 7, 8, 9);  // 4{ω^3*8+ω^2*7+ω*6+6}5

// Parse BEAF string notation
MetaNum.fromBeaf("{3,3,3}");         // 3↑↑↑3
MetaNum.fromBeaf("{3,3,3,3}");       // 3{ω*2+3}3
MetaNum.fromBeaf("{10,2,1,1,2}");    // 10{ω^2}2

// Convert to BEAF string
new MetaNum(7625597484987).toBeaf();  // "{7625597484987}"
MetaNum.BEAF(3,3,3).toBeaf();        // "{3638334640023.7783}"
```

### nested BEAF

nested BEAF: {a,{b,c,d,e},f,g,h}

An argument exceeding MSI supremum-collapses (use fundamental sequences rules):

ω*i+HUGE ≈ ω*(i+1), ω^i*HUGE ≈ ω^(i+1), etc.

lower coefficients are swallowed, and the result anchors at that argument's value.

```javascript
MetaNum.BEAF(4, MetaNum.BEAF(4, 2, 3, 5), 3, 5); // 4{ω*4+3}4{ω*4+3}2

```

## Hardy Hierarchy

`MetaNum.hardy(n)` evaluates the Hardy hierarchy `H_α(10)` where the ordinal α is built from the decimal digits of n (base 10, `hardy(1234) = H_{ω³+ω²·2+ω·3+4}(10)`):

```javascript
MetaNum.hardy(10);    // H_ω(10) = 20
MetaNum.hardy(10.5);    // H_ω(10+0.5) = 21
MetaNum.hardy(11);    // H_{ω+1}(10) = 22
MetaNum.hardy(100);   // H_{ω²}(10) = 10240
MetaNum.hardy(100.5);   // H_{ω²}(10+0.5) ≈ 11085
MetaNum.hardy(1234);  // H_{ω³+ω²·2+ω·3+4}(10), exact for small levels and engine-collapsed (F_j = H^{ω^j}) for deep segments
```

Recursion rules:
-`H_0(n) = n`, `H_{α+1}(n) = H_α(n+1)` (only +1, never iterated),
-For fractional 0<f<1 we have `H_{α+f}(n) = H_α(n+f)`,
-`H_λ(n) = H_{λ[n]}(n)` with the CNF fundamental sequences.

### hardy(x, base) and FGH(x, y)

The second argument is the **base**: the ordinal is read off the digits of x in that base (default 10), and the hierarchy argument is the base itself. The base must be an integer in `[2, 1000]`.

```javascript
MetaNum.hardy(10, 8);  // "10" reads as "12" in base 8 → H_{ω+2}(8) = 20
MetaNum.hardy(10, 4);  // "10" reads as "22" in base 4 → H_{ω*2+2}(4) = 24
MetaNum.hardy(5, 8);   // H_5(8) = 13
MetaNum.hardy(64, 8);  // "100" base 8 → H_{ω²}(8) = 2048
```

`MetaNum.fgh(x, y)` is the fast-growing hierarchy entry, defined through hardy: `FGH(x, y) = H_{y^x}(y) = hardy(y^x, y)` (same base validation).

```javascript
MetaNum.fgh(3, 10);    // = hardy(1000, 10) = H_{ω³}(10)
MetaNum.fgh(2, 8);     // = hardy(64, 8) = 2048
```

For `base ≠ 10` the plain finite inputs take the base-`base` digit path; structured / power-tower inputs keep the decimal-specific shadowing and are rejected there.



### Hardy beyond ω^ω

For n ≥ 1e10 the leading exponent k ≥ 10 itself converted to a base-10 ordinal, so `hardy(1e11) = H_{ω^(ω+1)}(10)` sits at the `10{ω+1}10` scale (via `H_{ω^β}(n) = F_β(n)`), The value is evaluated per the Hardy fundamental-sequence definition (from below). The successor application count = n (Hardy: ω^(γ+1)[n] = ω^γ·n), unlike arrow rule 2's n-2. The relative size against the matching engine hyper-op is determined by this evaluation, not an unconditional upper bound:

```javascript
MetaNum.hardy(1e10);  // = H_{ω^ω}(10) = H_{ω^10}(10), array exactly [3086.036065328153, 9,9,9,9,9,9,9,9] — below 10{10}10
MetaNum.hardy(1e11);  // = H_{ω^(ω+1)}(10) — evaluated per Hardy definition (from below), array [3086.036…,9×8],[9,0,1]
MetaNum.hardy("1e10+11");   // H_{ω^ω+ω+1}(10) = H_{ω^ω}(22) → the truncated exact tower [3086.036…, 21×19] — the single row [非整数, 21, 21, …, 21], format "X23"
MetaNum.hardy("1e10+22");   // H_{ω^ω+ω*2+2}(10) → [3086.036…, 47×19], format "X49"
```

Once the definitional from-below tower `[c0, (n1−1)×(n1−2)]` (n1 = hardy(rest)) no longer fits `maxCols`, hardy keeps the TRUNCATED cascade `[3086.036…, (n1−1)×(maxCols−1)]` — the tower level n1−1 over the definitional base — instead of the engine value.

Fractional inputs collapse into ONE plain row (the fractional hyper-operation result) and hardy stays continuous across the integers:

```javascript
MetaNum.hardy(1e10) < MetaNum.hardy("1e10+0.5") < MetaNum.hardy(1e10+1);   // single rows throughout
MetaNum.hardy("1e10+0.5");  // [4581.009607833985, 8×10] (the base followed by eight 10s)
MetaNum.hardy("1e10+1.5");  // [10030.57513899962, 11×10]
```

Strings of the form `"AeB+C"` (`"1e10+0.5"`, `"1e16+1e13"`, …) parse to the exact decimal sum, so the digit path never reads 0.

More generally, with n = dk·10^kExp + rest: α = ω^ord(kExp)·dk + ord(rest) is built recursively (n1 = H_ord(rest)(10)), and the leading term ω^β·dk (β = ord(kExp)) is **dk applications of H_{ω^β}, one after the other on the running value** — an application is one row `[1, β]`:

```javascript
MetaNum.hardy(1.1e11);   // H_{ω^(ω+1)+ω^ω}(10) = H_{ω^(ω+1)}(H_{ω^ω}(10)) (one row per application)
MetaNum.hardy(2e11);     // H_{ω^(ω+1)·2}(10) = H_{ω^(ω+1)}(H_{ω^(ω+1)}(10))
MetaNum.hardy(3e11);     // → … [8,0,1], [2,1,1] (one more row per application)
MetaNum.hardy(1e16 + 1e13); // H_{ω^(ω+6)}(H_{ω^(ω+3)}(10)) → … [1,6,1]
```

So hardy is monotone across this range: `hardy(9999999999) < hardy(1e10) < hardy(10000000001)`, and `hardy(1e11) < hardy(1.1e11) < hardy(2e11)`.

### Hardy of power towers: one layer per 10^ level

For a clean tower the ordinal is ω^ord(W) — exactly one ω above hardy(W) — so **every extra 10^ level in the input raises hardy's layer by ONE, and the array rows stay those of the innermost readable expansion**:

```javascript
MetaNum.hardy("1e308");   // layer 0 — the digit-path cascade, last rows [9,6,0,3], [9,7,0,3]
MetaNum.hardy("e1e308");  // layer 1 — the SAME array rows
MetaNum.hardy("ee1e308"); // layer 2 — the SAME array rows, and so on
MetaNum.hardy("e1e10");   // = layerUp(hardy(1e10)) = [[3086.036…, 9×8]] at layer 1
MetaNum.hardy("eee10");   // layer 2, hardy(10^^100) → layer 98, hardy(10^^MSI) → layer MSI-2
```

The layer therefore equals `floor(tower height) − 2`; towers whose bracket is a finite ω-polynomial keep the definitional base rows instead of being folded down by the standard de-layer rule.

More generally, with n = dk·10^kExp + rest: α = ω^ord(kExp)·dk + ord(rest) is built recursively (n1 = H_ord(rest)(10)), and the leading term ω^β·dk (β = ord(kExp)) is **dk applications of H_{ω^β}, one after the other on the running value** — an application is one row `[1, β]`:

```javascript
MetaNum.hardy(1.1e11);   // H_{ω^(ω+1)+ω^ω}(10) = H_{ω^(ω+1)}(H_{ω^ω}(10)) → [3086.036065328153, 9×8], [1,1,1] (H_{ω^ω} once, then H_{ω^(ω+1)} once)
MetaNum.hardy(2e11);     // H_{ω^(ω+1)·2}(10) = H_{ω^(ω+1)}(H_{ω^(ω+1)}(10)) → [3086.036065328153, 9×8], [8,0,1]  [1,1,1]
MetaNum.hardy(3e11);     // → … [8,0,1], [2,1,1] (one more row per application)
MetaNum.hardy(1e16 + 1e13); // H_{ω^(ω+6)}(H_{ω^(ω+3)}(10)) → … [8,2,1], [1,6,1]
```

So hardy is monotone across this range: `hardy(9999999999) < hardy(1e10) < hardy(10000000001)`, and `hardy(1e11) < hardy(1.1e11) < hardy(2e11)`.

### hardy input extensions

And we have hardy(1e20) = H_{ω^(ω*2)}(10), hardy(1e100)=H_{ω^(ω^2)}(10), hardy("e1e10")=H_{ω^(ω^ω)}(10), hardy("1F10")=H_{ω^^10}(10), and so on.

`MetaNum.infinity` (alias of `MetaNum.POSITIVE_INFINITY`) is the value returned once the input passes the ε₀ ceiling: any MetaNum beyond `10^^MSI` — e.g. `G600` (= 10{3}600), `3{9}3`, or a power tower taller than `10^^MSI` — has no Hardy level inside the library, so `hardy` yields Infinity.

```javascript
MetaNum.hardy(1e21);               //   hardy(1e20) < hardy(1e21) < hardy(1e22), >1e20 scientific strings expand to exact digits — the reading stays monotone
MetaNum.hardy(MetaNum(10).tetr(100)); // power towers shadow to ω^ω^…^ω (k ω's): hardy(10^^k) = H_ω^ω^…^ω (k ω's)(10) — the ordinal is read off the value itself (10^W → ω^ord(W))
MetaNum.hardy(MetaNum(10).tetr(Number.MAX_SAFE_INTEGER)); // hardy(10^^MSI) = the MetaNum limit: layer MSI-3 (the ε-tower cap)
MetaNum.hardy(MetaNum("G600")) // MetaNum-object > 10^^MSI should return Infinity
MetaNum.hardy(MetaNum.arrow(3, 9, 3)) // = Infinity (3{9}3 is far above 10^^MSI)
```

## Layer & Serialization

```javascript
// Layer manipulation
new MetaNum(10).layerUp();     // promote to layer+1
new MetaNum(10).layerDown();   // demote to layer-1

// Output formats
new MetaNum(123).toString();               // "123"
new MetaNum(1e308).toString();             // "E308"
new MetaNum(100).toNumber();               // 100
new MetaNum(100).valueOf();                // "100"
new MetaNum(100).toFixed(2);               // "100.00"
new MetaNum(100).toExponential(2);         // "1.00e+2"
new MetaNum(100).toPrecision(3);           // "100"
new MetaNum(100).toHyperE();               // "E2"
new MetaNum(100).toStringWithDecimalPlaces(4); // "100.0000"
new MetaNum(100).toJSON();                 // {sign:1, array:[[100]], layer:0}
new MetaNum(100).format();                 // letter notation (format-metanum.js), e.g. MetaNum.hardy(4166).format() → "2.397G5", optional args: format(precision, small)
```

## Utility Functions

```javascript
// Binomial coefficient
new MetaNum(10).choose(3);     // C(10,3) = 120

// Hyper-operation
MetaNum.hyper(4, 2, 3);        // 2^^3 = 16  (n=4 means tetration)

// Geometric series
MetaNum.sumGeometricSeries(5, 1, 2);       // 1+2+4+8+16 = 31
MetaNum.affordGeometricSeries(100, 1, 2, 0);  // 6 (cost 63; the next item would cost 127 in total)

// Arithmetic series
MetaNum.sumArithmeticSeries(5, 1, 2);      // 1+3+5+7+9 = 25
MetaNum.affordArithmeticSeries(100, 1, 2, 0);  // 10 (total cost 100)

// Configuration
MetaNum.config({ maxRows: 50, maxCols: 50, serializeMode: 1, debug: 1 });
```

# Mathematical Background

The library implements the extended arrow operation which is a hierarchy of functions indexed by ordinal numbers. The representation uses Cantor normal form for ordinals, where:

- ω represents the first infinite ordinal
- ω^ω represents ω raised to the power of ω
- ε₀ is the limit of ω, ω^ω, ω^ω^ω, ...

For more information, see: <https://en.wikipedia.org/wiki/Ordinal_arithmetic>

## Definition

Let n and b be natural numbers, and α be a countable ordinal

- rule 1: If α=0, n{α}b=n×b
- rule 2: If α is a successor ordinal, then n{α}b =n if b=1, =n{α-1}n{α}(b-1) if b>1
- rule 3: If α is a limit ordinal, then n{α}b=n{α\[b]}b
- rule 4: Operations are calculated from right to left

where α\[b] denotes the b-th element of the fundamental sequence assign to the limit ordinal of α, see also fundamental sequences for limit ordinals written in Cantor normal form:

- ω\[n]=n
- ω^(α+1)\[n]=ω^α×n where ω^α×n=ω^α+ω^α+...+ω^α with n ω^α's
- ω^α\[n]=ω^(α\[n]) if and only if α is a limit ordinal
- (ω^(α_1)+ω^(α_2)+...+ω^(α_k))\[n]=ω^(α_1)+ω^(α_2)+...+ω^(α_k)\[n], where α_1>=α_2>=...>=α_k
- ε₀\[0]=1 and ε₀\[n+1]=ω^ε₀\[n]

### The application count of each ordinal row

Expanding rules 2-3 all the way down requires distinguishing the successor terminal seed from operand preservation at limit steps:
- successor α: n{α}b = n{α-1}^(b-2) (n{α-1}n), so the α-1 row carries **b-2** applications. The **n-2** count applies only to successor rows reached from the terminal seed n{α-1}n while their current operand is n; a nested successor row with current operand u instead carries **u-2** applications;
- limit α: rule 3 rewrites n{α}b = n{α\[b]}b, preserving b both as the fundamental-sequence index and as the final operand. A limit step alone therefore does not introduce the base n or an n-2 count. Lower successor rows carry **n-2** only when their current operand is the terminal seed n produced by rule 2;
- when expanded ordinal rows >= maxRows, it is truncated, and array[0] is default [10] and the first ordinal row count add 1.(to get precise value). Thus maxRows changes the displayed array; it does not change the untruncated mathematical expansion or the operand-derived application counts.

```javascript
MetaNum(10).h13(20);   // 10{ω+3}20 = 10{ω+2}^18 10{ω+1}^8 10{ω}^8 10{ω}10
// array → [[1e10,8,8,8,8,8,8,8,8,8], [8,0,1], [8,1,1], [18,2,1]] (nine 8s after 1e10)
MetaNum(10).h12(20);   // 10{ω+2}20 → [8,0,1] [18,1,1]
MetaNum(3).h13(20);    // 3{ω+3}20, including r0
// array → [[3638334640023.7783,7625597484984], [1,0,1], [1,1,1], [18,2,1]]
MetaNum(10).h21(20);   // 10{ω*2+1}20 = 10{ω*2}^18 (10{ω*2}10)
// 10{ω*2}10 = 10{ω+10}10 → the ω..ω+9 cascade, every count x-2 = 8
// array → [[…,8,…], [8,0,1] … [8,9,1], [18,0,2]]
MetaNum(10).h22(20);   // … + [8,0,2] + [18,1,2]   (ω*2 row = 8, ω*2+1 row = 18)
MetaNum(3).h21(20);    // 3{ω*2+1}20 → [1,0,1] [1,1,1] [1,2,1] [18,0,2]  (x-2 = 1)
MetaNum.maxRows = 20;
MetaNum(10).h100(20);  // 10{ω^2}20 = 10{ω*20}20, truncated
// array → [[10], [9,1,19], [8,2,19], …, [8,18,19], [18,19,19]]
MetaNum.maxRows = 50;
MetaNum(10).h100(20);  // the same operation without maxRows=20 truncation
// array → [[10], [9,1,16], [8,2,16], …, [8,18,19], [18,19,19]]
MetaNum.maxRows = 20;
```

## Examples

642663{0}178187=642663×178187=114514191981

10{1}5=10{0}10{1}4=10{0}10{0}10{1}3=10{0}10{0}10{0}10{1}2=10{0}10{0}10{0}10{0}10{1}1=10×10×10×10×10=10^5=100000

10{2}4=10{1}10{2}3=10{1}10{1}10{2}2=10{1}10{1}10{1}10{2}1=10{1}10{1}10{1}10=10^(10^(10000000000))

10{3}3=10{2}10{2}10=10{2} 9(10{1})'s 10=10↑↑(10^10^10^10^10^10^10^10^10000000000)

3{ω}5=3{ω[5]}5=3{5}5=3{4}3{5}4=…=3{4}3{4}3{4}3{4}3=3↑↑↑↑(3↑↑↑↑(3↑↑↑↑(3↑↑↑↑3)))

5{ω+1}4=5{ω}5{ω+1}3=5{ω}5{ω}5{ω+1}2=5{ω}5{ω}5{ω}5{ω+1}1=5{ω}5{ω}5{ω}5

Let C=5{ω}5=5{ω[5]}5=5{5}5 and D=5{ω}C=5{ω[C]}C=5{C}C. Then 5{ω+1}4=5{ω}5{ω}C=5{ω}D=5{ω[D]}D=5{D}D.

4{ω+2}3=4{ω+1}4{ω+2}2=4{ω+1}4{ω+1}4

Let Q=4{ω}4=4{ω[4]}4=4{4}4, R=4{ω}Q=4{ω[Q]}Q=4{Q}Q, and S=4{ω}R=4{ω[R]}R=4{R}R. Then 4{ω+1}4=4{ω}4{ω}4{ω}4=S, so 4{ω+2}3=4{ω+1}S=4{ω}^(S-2)(4{ω}4)=4{ω}^(S-2)Q.

10{ω×2}10=10{ω+10}10=9(10{ω+9})'s 10=8(10{ω+9})'s 9(10{ω+8})'s 10=8(10{ω+9})'s 8(10{ω+8})'s ... 8(10{ω+1})'s 8(10{ω})'s 8(10{9})'s ... 8(10{1})'s 10000000000

10{ω^2}4=10{(ω^2)[4]}4=10{ω×4}4=10{(ω×4)[4]}4=10{ω×3+4}4=10{ω×3+3}10{ω×3+3}10{ω×3+3}10=10{ω×3+3}^2(10{ω×3+3}10)

10{ω^ω}4=10{(ω^ω)[4]}4=10{ω^4}4=10{(ω^4)[4]}4=10{ω^3×4}4

Every further limit step in this example retains the current operand 4; a terminal operand 10 is introduced only by a subsequent successor step.

10{ω^(ω^2)}4=10{(ω^(ω^2))[4]}4=10{ω^(ω×4)}4=10{(ω^(ω×4))[4]}4=10{ω^(ω×3+4)}4=10{(ω^(ω×3+4))[4]}4=10{ω^(ω×3+3)×4}4

10{ε₀}4=10{ε₀[4]}4=10{ω^(ω^(ω^ω))}4=10{(ω^(ω^(ω^ω)))[4]}4=10{ω^(ω^(ω^4))}4

# dlsdl's Letter Notation

> Formal semantics and the design decisions behind the notation are recorded in
> [docs/notation-semantics.md](docs/notation-semantics.md); the executable
> regression suite is [test_mixed.js](test_mixed.js).

Modified from PsiCubed's letter notation(<https://googology.fandom.com/wiki/User_blog:PsiCubed2/My_Letter_Notation>)

The idea here is to extend the PsiCubed's letter notation to much larger numbers reach level ε0 of FGH or HH. The properties we wish to preserve here are:

(1) Any number has a unique standard representation in the system.

(2) Given the standard representation of two numbers, one can immediately tell which one is larger without any calculations.

## The format of the proposed notation

Our final notation will look like this:

\[symbol]\[letter]\[number]

where \[symbol] can be one of the following: empty,!,@,#,$,%,&,……

where \[letter] can be one of the following: E,F,G,H,……,Aa,Ab,Ac,……,Ba,Bb,……,Aaa,……

and \[number] can be any positive real number (nonintegers included).

## Single letter notation

### The First Levels: A Continuous version of Knuth Arrows

Let α be a positive real number, β be a positive integer, we'll define (use extended arrow operation):

Eα = 10^α = 10{1}α

Fα = EEEE...EEE(10^frac(α)) with int(α) E's = 10{2}α

Gα = FFFF...FFF(10^frac(α)) with int(α) F's = 10{3}α

Hα = GGGG...GGG(10^frac(α)) with int(α) G's = 10{4}α

then we'll have I,J,K,... to Z ,each with the same definition as Hα.

Note that according to these definitions we have:

(1) For α≤1: Eα = Fα = Gα = Hα = ... = Zα = 10^α

(2) For any integer β: Eβ = 10{1}β, Fβ = 10{2}β, Gβ = 10{3}β, Hβ = 10{4}β

the γ-th letter β represents 10(γ-4 arrows)β = 10{γ-4}β

So the above definitions are indeed an extention of Knuth arrows to nonintegers.

### Letter-Canonical Forms

If α is a number greater than 1 and Γ is a one of the letters E,F,G,H,...,Z then there is a unique number β such that:

α = Γβ.

And we call "Γβ" the Γ-Canonical Form of the number α.

For example, the E-Canonical form of 1000 is E3:

E3 = 10^3 = 1000.

And the F-Canonical form of 1000 is about F1.47712:

F1.47712 = E(10^0.47712) ≈ E3 = 10^3 = 1000.

### Binary-Letter-Canonical Forms

To recreate ordinary scientific notation, we'll define a binary version of the letter functions like this:

Let Γ be one of the letters E,F,G,H,...,Z, β be a nonnegative integer and α be a real number between 1 and 10. Then:

αΓβ = Γ(β+log(α))

For Example:

7E3 = E(3+log(7)) = 10^(3+log(7)) = 7\*10^3 = 7000

7F3 = F(3+log(7)) = EEE(10^log(7)) = EEE7 = 10^10^10^7

So αEβ is nothing more than ordinary scientific notation.

And αFβ is a power tower of β 10's topped by an α.

And again, given any specific letter (E,F,G,H,...,Z), ANY number greater than 1 has a unique representation as αΓβ (with 1≤α<10). So we can call this the Binary-Γ-Canonical Form of α.

## Multi letter notation

### Defining Aa - The First Diagonalization

In the previous section we've defined a finite sequence of functions, so we can diagonalize over them:

let 10{1}α = Eα, 10{2}α = Fα, 10{3}α = Gα, ..., 10{22}α = Zα.

we had: Aaα = 10{α}10, so Aa has ω hyper-operation level.

Then, we'll give a definition for non-integer 10{α}10 and amend the definition of Aa:

- Aaα = 10{α}10 = 10{int(α)+1}2\*5^frac(α)

The seemingly complex expression simply gives us a smooth geometric curve between 2 and 10. This ensures that Aa would be continuous, given the identity 10{β}10 = 10{β+1}2.

Then we can define Binary-Letter-Canonical form of Aa: αAaβ = 10{β+1}α = 10{β}10{β}10...{β}10^frac(α) with int(α)10's

For example, 1Aa10=10, 2Aa10 = 10{10}10, 2.5Aa10 = 10{10}2.5 = 10{10}10{10}3.162, 3Aa10 = 10{10}10{10}10, Aa10.5 = 10{11}2\*5^0.5 = 10{11}4.472 = 4.472Aa10, 10Aa10 = 10{10}^9 10 = 10{11}10 = 2Aa11

### Ab,Ac,Ad,...,Az and their Universal Binary-Letter-Canonical Forms

The definitions of Ab,Ac,Ad,...,Az are simple enough:

Abα = AaAa...AaAa(10^frac(α)) with int(α) Aa's = 10{ω+1}α

Acα = AbAb...AbAb(10^frac(α)) with int(α) Ab's = 10{ω+2}α

then we have Ad,Ae,...,Az, each with the same definition as Ab and Ac, and that's it. So A(the β+1-th lowercase letter)α is 10{ω+β}α.

Again we have Ab0=Ac0=Ad0=...=Az0=1, Ab1=Ac1=Ad1=...=Az1=10, Aa10=Ab2, Ab10=Ac2, ... and Ab,Ac,Ad,...,Az are all continuous. So any number greater than 1 has a unique Ab to Az Canonical Form.

Moreover, since 10{10}10=Aa10=Ab2(2Aa10=1Ab2), we can extend our definition of the Binary-Letter-Canonical form up to Az:

(1) Set a threshold number θ (such as 1000, that's 1E3)

(2) if the number <θ then we write down the scientific notation (...E...) of this number.

(3) Otherwise, we write Γα → 10^frac(α)Γint(α) for letter combinations (E~Z, Ab~Az) or → 2*5^frac(α)Γint(α) for Aa, and 2≤α<θ. If there is more than one possible choice, we choose the letter combination which comes first in order.

Examples: 

10{20}10 = 1X10 = 1Y2 = 2Aa20, so we write it as 1.000X10.

10{30}10 = 2Aa30, so we write it as 2.000Aa30.

10{ω+1}10 = 1Ab10 = 1Ac2, so we write it as 1.000Ab10.

### Defining from Ba to Bz

We already know how to do recursion (F,G,H,I,...,Z) and simple diagonalization (Aa) in our continuous system, so we can easily extend our system up to ω\*2 level. In order to track our progress, we'll define:

- 10{α}10 = Aaα, 10{ω+β+1}α = 10{ω+β}10{ω+β}...10^frac(α) with int(α) 10{ω+β}'s

And define Baα in a way similar to Aaα:

Baα = 10{ω+α}10 = 10{ω+int(α)+1}2\*5^frac(α)

This gives rise to writing numbers in Ba Canonical form and extend the universal Binary-Letter-Canonical form of Ba: αBaβ = 10{ω+β+1}α = 10{ω+β}10{ω+β}10...{ω+β}10^frac(α) with int(α)10's. Because of 10{ω+β}10 = 10{ω+β+1}2, α in αBaβ has a range of [2,10).

Then we can define Bb,Bc,Bd,...,Bz with recursions in a similar way. Bbα = BaBa...BaBa(10^frac(α)) with int(α) Ba's = 10{ω\*2+1}α, and Bcα = BbBb...BbBb(10^frac(α)) with int(α) Bb's = 10{ω\*2+2}α, etc. So B(the β+1-th lowercase letter)α is 10{ω\*2+β}α. 

### A Supporting Extended Arrow Operation and Aaa

We can, of-course, repeat what we did in the previous section as many times as we wish and get the following ω^2-level notation (β,γ ≥ 0 are integers, and α≥0 is real):

(i) 10{1}α = 10^α

(ii) 10{ω\*β+γ+1}α = 10{ω\*β+γ}10{ω\*β+γ}...10^frac(α) with int(α) 10{ω\*β+γ}'s

(iii) 10{ω\*β+α}10 = 10{ω\*β+int(α)+1}2\*5^frac(α)

(iv) 10{ω\*(β+1)}α = 10{(ω\*(β+1))[α]}α = 10{ω\*β+α}α

Note that {ω\*β+γ} is a valid extended arrow operation. Also, in this new notation we can write Baα = 10{ω+α}10, Bbα = 10{ω\*2+1}α,... Bzα = 10{ω\*2+25}α.

We can extend to more uppercase letters: Caα = 10{ω\*2+α}10, Cbα = 10{ω\*3+1}α, ..., Zaα = 10{ω\*25+α}10, ..., and finally Zzα = 10{ω\*26+25}α.

So we have Qq1.000Qe308 = 10{ω17+16}10{ω17+4}308

And with this new supporting notation we can now to define:

- Aaaα = 10{ω\*int(α)+10\*frac(α)}10

Containing a very neat trick that allows us to do the double-diagonalization with a single number: Aaa1.5 = 10{ω+5}10, Aaa2.5 = 10{ω\*2+5}10

At any rate, it isn't too difficult to see that Aaa behaves "nicely" and allows us to speak of Aaa Canonical Forms of any number. Aaa1=Aa10, Aaa2=Ba10, ..., Aaa26=Za10 take the foundamental sequences.

This also enables us to write the unversal Binary-Letter-Canonical form of any number up to Aaa: αAaaβ = 10{ω^2}(log5(α/2)+β). The limit examples are 10{ω^2}1=10{ω}1 and 10{ω^2}2=10{ω\*2}2. The mantissa range [2,10) follows from log5(α/2)∈[0,1): α=2 starts a unit interval, while the excluded α=10 endpoint is carried into β+1; it does not depend on giving these limit expansions a final operand 10.

## Symbol and letter notation

### Notations with more than three letters, and !Aa

Extended arrow operations can be easily extended, like so:

(i) 10{1}α = 10^α

(ii) 10{...+ω^3\*β+ω^2\*γ+ω\*δ+ν+1}α = 10{...+ω^3\*β+ω^2\*γ+ω\*δ+ν}10{...+ω^3\*β+ω^2\*γ+ω\*δ+ν}...10^frac(α) with int(α) 10{...+ω^3\*β+ω^2\*γ+ω\*δ+ν}'s

(iii) 10{...+ω^3\*β+ω^2\*γ+ω\*δ+α}10 = 10{...+ω^3\*β+ω^2\*γ+ω\*δ+int(α+1)}2\*5^frac(α)

(iv) For a limit ordinal μ, 10{μ}α = 10{μ[α]}α. In particular, 10{(...+ω^3\*β+ω^2\*γ+ω\*δ+μ+1)\*ω^κ}α = 10{(...+ω^4\*β+ω^3\*γ+ω^2\*δ+ω\*μ+α)\*ω^(κ-1)}α

(v) 10{(...+ω^3\*β+ω^2\*γ+ω\*δ+α)\*ω^κ}10 = 10{(...+ω^4\*β+ω^3\*γ+ω^2\*δ+ω\*int(α)+frac(α)\*10)\*ω^κ}10

The first 4 rules are a simple and direct extention of the {ω\*β+γ} notation.

Rule (v) is an interesting one, though. It basically tells us that if we have an ordinal which ends with ω^n\*0 terms, then the digits of the fractional part of α are to be distributed among the terms. For example:

- 10{ω^6\*114+ω^5\*514+ω^4\*1.9198}10 = 10{ω^6\*114+ω^5\*514+ω^4+ω^3\*9+ω^2+ω\*9+8}10.

Now, all that is left to do is to define !Aa, which has ω^ω level.

- !Aaα ≡ A(a×⌊α⌋)(α) — the letter token carrying ⌊α⌋ lowercase a's applied at argument α (notation-semantics decision 1B). For a non-integer α this is the continuous extension inside each unit interval (e.g. !Aa1.5 = Aa1.5, !Aa2.5 = Aaa2.5).
- For an INTEGER α = n the "!" adds one ω^ to the level, so !Aan = 10{ω^n}10 evaluated as the full rule-3 cascade: !Aa1 = 10{ω}10 = 10{10}10 = Aa10, !Aa2 = 10{ω^2}10, !Aa3 = 10{ω^3}10. (This is NOT the token application A(a×n)(n) — Aaaa3 ≠ !Aa3.) The stored form is the base [10] plus the cascade's ordinal rows; the higher symbols keep the very same array one layer up: @Aa3 (layer 1) = 10{ω^(ω^3)}10, #Aa3 (layer 2) = 10{ω^(ω^(ω^3))}10.
- The formula !Aaα = 10{ω^int(α)\*frac(α)}10 is only the rule-(v) digit-distribution shorthand: read literally it degenerates at integers (int(1)·frac(1) = 0 gives 10{0}10 = 100), so it must not be used as an executable definition.

Then we have !Aa1 = Aa10 and !Aa2 = Aaa10 = 10{ω^2}10, !Aa3 = Aaaa10 = 10{ω^3}10 (the diagonal reading above). Just like the previous letters, any number can be written as !Aaα. Here, it is actually the binary form of !αAaβ = !Aa(β+log₅(α/2)) which has the most intuitive meaning:

In terms of the extended arrow operation, β tells us ω^β is in the ordinal and the digits of α tell us its coefficient and what residue ordinals are. Actually, !αAaβ has a more ω^ layer compare to αAaβ in ordinal level. For example, !2.0000Aa4 = !Aa4 = 10{ω^4}10 and 2.0000Aa4 = 10{4}10 (α = 2 contributes log₅(2/2) = 0, so the two spellings coincide)

And in terms of ordinals, β gives us the maximum power of ω and the digits of α give us the coefficents of the various powers of ω, these neat relations are also true for β=1 and α≥2.

### Higher dimensional arrays and @Aa

With the definition of the extended arrow operation and the symbol !, one can easily define new operations up to ω^ω^ω level. 

By adding ! before a letter notation, it adds a ω^ layer (likes the same ordinal but changes from HH to FGH). Aa represents ω level, so !Aa represents ω^ω level. Then we can define !Ab (ω^(ω+1)), !Ac, !Ad, ..., !Az with the same meaning as !Aa, and !Ba (ω^(ω\*2)), !Bb, !Bc, ..., !Bz, !Aaa, etc. Comparing these with the previous letters, we can see that notations with ! symbol have a more ω^ than those without ! symbol. Fractional number of rows, columns, etc.. are defined in the same way.

Now, all that is left to do is to define @Aa, which has ω^ω^ω level.

- @Aaα = 10{ω^(ω^int(α)\*frac(α))}10

### Nested arrays and more symbols

The Definiton of more symbols is similar to the definition of @Aa.

- \#Aaα \~ 10{ω^ω^(ω^int(α)\*frac(α))}10

- \$Aaα \~ 10{ω^ω^ω^(ω^int(α)\*frac(α))}10

Then we can define (the β-th symbol or symbol combination)Aaα = 10{ω^ω^...^(ω^int(α)\*frac(α))(β ω's)}10

### Definition of the final letter: ε

ε represents exponent tower layers of ω.

- αεβ \~ 10{ω^ω^...^(ω^int(α)\*frac(α))(β ω's)}10

### Using dlsdl's letter notation, the biggest number we can define in Metanum is about ε9.007E15

# format-metanum

## Description

Implementation of dlsdl's letter notation for large number library, currently metanum.js

the letter notations follow **diagonal letters**: names ending in `a` (`Aa` = ω, `Ba` = ω·2, `Aaa` = ω², …) carry the mantissa `α = 2·5^f ∈ [2,10)`: `10{ω*3}100=10{ω*2+100}100` → `2.000Ca100`, `10{ω^2}100=10{ω*100}100` → `2.000Aaa100`. And mantissa `α∈[1,10)` for the other letters: `10{ω*3+1}100=10{ω*3}^99 10` → `1.000Cb100`

## format options

```javascript
  smallNotationUseE         // 1. for small value notations, true then use αE-β，false then use number⁻¹
  smallNotationThreshold    // 2. =n then value < 10^-n uses small notation
  decimalPlaces             // 3. for normal notations, =0 is 1，=1 is 1.0，=2 is 1.00 etc.
  decimalThreshold          // 4. =n then value >= 10^n only show integer part
  useCommas                 // 5. whether to show commas in normal numbers (true/false)
  sciThreshold              // 6. =n then value >= 10^n use scientific notation, same for β in αEβ
  sciSignificantDigits      // 7. =n then α has n decimal places in αEβ
  sciDecimalThreshold       // 8. =n then β >= 10^n in αEβ only show integer part of α
  singleLetterDigits        // 9. α's decimal places in αFβ,αGβ...αZβ
  repeatLetterThreshold     // 10. =n then n repeated single letters use next letter notation
  multiLetterDigits         // 11. α's decimal places in αAaβ,αAbβ...αAaaβ and above
  multiLetterRepeatThreshold// 12. =n then n repeated multi letter combinations use next letter notation
  multiLetterLimit          // 13. Ordinary multi-letter combinations of length <=n are kept; longer ordinary combinations switch to the next notation. Exact diagonal tokens required for parse/format round-trips (for example Aaaaa10 when n=4) are exempt. The existing 64-token safety cap still applies.
  epsilonSignificantDigits  // 14. α's decimal places in αεβ
```

## Cases

- 0 ~ 10^-smallNotationThreshold: E- format(αE-β=α×10^-β; E-αEβ=10^-(α×10^β); E-……=10^-……)(smallNotationUseE true) or ……⁻¹(reciprocal)
- 10^-smallNotationThreshold ~ 10^decimalThreshold: decimal format (decimalPlaces digits)
- 10^decimalThreshold ~ 10^sciThreshold: comma format(useCommas true) or integer format
- 10^sciThreshold ~ 10^(10^sciThreshold): exponential as well as αEβ format
- 10^(10^sciThreshold) ~ 10^^(repeatLetterThreshold+1): n E's αEβformat(EαEβ, EEαEβ, EEEαEβ……)
- 10^^(repeatLetterThreshold+1) ~ 10^^(10^sciThreshold): αFβ format
- 10^^(10^sciThreshold) ~ 10^^(10^^(repeatLetterThreshold+1)): FαEβ, FEαEβ, FEEαEβ…… format
- 10^^(10^^(repeatLetterThreshold+1)) ~ 10^^^(repeatLetterThreshold+1): FαFβ, FFαFβ, FFFαFβ…… format
- 10^^^(repeatLetterThreshold+1) ~ 10^^^(10^sciThreshold): αGβ format
- 10^^^(10^sciThreshold) ~ 10^^^(10^^(repeatLetterThreshold+1)): GαEβ, GEαEβ,…… format
- 10^^^(10^^(repeatLetterThreshold+1)) ~ 10{4}(repeatLetterThreshold+1): GαGβ, GGαGβ,…… format
- 10{4}(repeatLetterThreshold+1) ~ 10{5}(repeatLetterThreshold+1): αHβ, HαEβ, HEαEβ, HαFβ, HFαFβ, HαGβ, HGαGβ, HαHβ, HHαHβ,…… format

…………

- 10{22}(repeatLetterThreshold+1) ~ 10{23}(repeatLetterThreshold+1): αZβ format; ZαEβ, ZEαEβ, ……, ZαZβ, ZZαZβ,…… format
- 10{23}(repeatLetterThreshold+1) ~ 10{10^sciThreshold}(10^sciThreshold)(=10{ω}(10^sciThreshold)): αAaβ format
- 10{ω}(10^sciThreshold) ~ 10{ω+1}(multiLetterRepeatThreshold+1): AaαEβ, ……, AaαAaβ, AaAaαAaβ…… format
- 10{ω+1}(multiLetterRepeatThreshold+1) ~ 10{ω+1}(10^sciThreshold): αAbβ format
- 10{ω+1}(10^sciThreshold) ~ 10{ω+2}(multiLetterRepeatThreshold+1): AbαEβ, ……, AbαAbβ, AbAbαAbβ…… format
- 10{ω+2}(multiLetterRepeatThreshold+1) ~ 10{ω+2}(10^sciThreshold): αAcβ format

…………

- 10{ω+25}(multiLetterRepeatThreshold+1) ~ 10{ω+25}(10^sciThreshold): αAzβ format
- 10{ω+25}(10^sciThreshold) ~ 10{ω+26}(multiLetterRepeatThreshold+1): AzαEβ to AzαAzβ, AzAzαAzβ…… format
- 10{ω+26}(multiLetterRepeatThreshold+1) ~ 10{ω+10^sciThreshold}(10^sciThreshold)(=10{ω×2}(10^sciThreshold)): αBaβ format
- 10{ω×2}(10^sciThreshold) ~ 10{ω×2}(multiLetterRepeatThreshold+1): BaαEβ to BaαBaβ, BaBaαBaβ…… format

…………

- 10{ω×2+26}(multiLetterRepeatThreshold+1) ~ 10{ω×2+10^sciThreshold}(10^sciThreshold)(=10{ω×3}(10^sciThreshold)): αCaβ format
- 10{ω×3}(10^sciThreshold) ~ 10{ω×3}(multiLetterRepeatThreshold+1): CaαEβ to CaαCaβ, CaCaαCaβ…… format

…………

- 10{ω×26+25}(multiLetterRepeatThreshold+1) ~ 10{ω×26+25}(10^sciThreshold): αZzβ format
- 10{ω×26+25}(10^sciThreshold) ~ 10{ω×26+26}(multiLetterRepeatThreshold+1): ZzαEβ to ZzαZzβ, ZzZzαZzβ…… format
- 10{ω×26+26}(multiLetterRepeatThreshold+1) ~ 10{ω×(10^sciThreshold)}(10^sciThreshold)(=10{ω^2}(10^sciThreshold)): αAaaβ format
- 10{ω^2}(10^sciThreshold) ~ 10{ω^2}(multiLetterRepeatThreshold+1): AaaαEβ to AaaαAaaβ, AaaAaaαAaaβ…… format

…………

- 10{……+ω^3×26+ω^2×26+ω×26+26}10 ~ 10{ω^ω}(10^sciThreshold): !αAaβ format
- 10{ω^ω}(10^sciThreshold) ~ 10{ω^(……ω^3×26+ω^2×26+ω×26+26)}10: !AaαEβ, !αAbβ, !αAaaβ…… format
- 10{ω^(……+ω^3×26+ω^2×26+ω×26+26)}10 ~ 10{ω^ω^ω}(10^sciThreshold): @αAaβ format
- 10{ω^ω^ω}(10^sciThreshold) ~ 10{ω^ω^(……ω^3×26+ω^2×26+ω×26+26)}10: @AaαEβ, @αAbβ, @αAaaβ…… format
- 10{ω^ω^(……+ω^3×26+ω^2×26+ω×26+26)}10 ~ 10{ω^ω^ω^ω}(10^sciThreshold): #αAaβ format
- 10{ω^ω^ω^ω}(10^sciThreshold) ~ 10{ω^ω^ω^(……ω^3×26+ω^2×26+ω×26+26)}10: #AaαEβ, #αAbβ, #αAaaβ…… format

…………

- 10{ω^ω^……^ω}10 ~ 10{ω^ω^…(10^sciThreshold  ω^'s)…^ω}10: αεβformat
- 10{ω^ω^…(10^sciThreshold ω^'s)…^ω}10 ~ limit of metanum.js: εαEβformat

### format-metanum rules

- **Γ-canonical α/β (bisect law)**: the true α and β of a value v at letter Γ are recovered by bisecting 10{L}x = v on the engine's own smooth arrow curve (Γ = E,F,G,... single letters, L = level). α = 10^frac(x), β = floor(x), n operations of level L applied to a Γ^{L+1}-structured value collapse to ONE Γ^{L+1} with arg + n (e.g. F⁴(G(1.3796)) = G(5.3796)):
  `format(arrow(3,4.1,3))` → `G1.161G897`,
  `format(arrow(3,4.3,3))` → `1.285H8`,
  `format(hardy(4166))` → `2.397G5`.
- **α appears at most once**, attached to the innermost value: `format(GE12)` → `G1.000E12`; hardy(1120) → `F4.398E13`. Once the innermost β reaches 10^sciThreshold the letter goes bare and β carries its own sci form.
- **At most 2 finite letter types** may appear in a display's hyper-op chain (VαEβ → VEαEβ → VαFβ → … → VαVβ, never another like VFαEβ), (AaαEβ → AaαFβ → … → AaαZβ → AaαAaβ, never another like AaFαEβ). A cascade that would spell more than two letter types keeps its top letter and writes the rest as one αΓβ, with αΓβ = Γ(β+log(α)) as everywhere else: 3{9}3 → `L2.376L2`, 3{10}3 → `M2.376M2`, 4{9}4 → `LL3.550L3`, 5{9}5 → `LLL4.669L4`; repeatLetterThreshold+1 top repeats carry to the next letter instead (6{9}6 → `5.760M5`), and levels 22 and 23 keep the same form (`Y2.376Y2`, `Z2.376Z2`), level ≥ 23 cascades display as the αΓβ polarize diagonal.
### Binary-Letter-Canonical Forms — `format`, `formatSingleLetterType`, `formatFull`

`format(v, precision = 3)` returns the **binary-letter-canonical** display: at most
**two** letter combinations, and the tail is always a binary form `αΓβ` (a decimal
mantissa, the letter, an integer argument), optionally prefixed by repeats of the
same letter (`ΓαΓβ`, `ΓΓαΓβ`, …). The leading run of the raw chain is preserved and
the remainder is re-spelled with the next letter down:

```javascript
format(MetaNum.arrow(4, 4, 4));          // "GGFF2.187F3"   (GG + FF…F…; raw chain was GGFFE8.072E153)
format(MetaNum.arrow(3, MetaNum.arrow(3, 4, 3), 3)); // "AaG2.045G2"  (Aa + G…G…)
format(MetaNum([[3638334640023.7783, 7625597484984, 0, 1, 1]])); // "HG2.045G2" (H + G…G…)
format(MetaNum("AaGGFFE8.072E153"));     // "AaGG3.340G3"
format(MetaNum("AbGGFFE8.072E153"));     // "AbGG3.340G3"   (Ab / Ba / Bb / Aaa apply the same rules while preserving their own prefixes)
format(MetaNum("AaaGF7.626E12"));        // "AaaG2.045G2"
```

`formatSingleLetterType(v, precision = 3)` spells the same value with **exactly one**
letter combination, always ending on `αΓβ`. Plain values stay plain, and the
repetition budget is `FORMAT_OPTIONS.repeatLetterThreshold` (default 3) for E..Z and
`multiLetterRepeatThreshold` for the Aa band — a chain that would need more repeats
advances to the next letter:

```javascript
formatSingleLetterType(MetaNum(1e8));    // "100,000,000"   (plain: below sciThreshold = 9)
formatSingleLetterType(MetaNum(1e10));   // "1.000E10"      (αEβ)
formatSingleLetterType(MetaNum("1e308")) // "1.000E308"     (β stayed plain)
formatSingleLetterType(MetaNum("e1e308"))// "E1.000E308"    (EαEβ)
formatSingleLetterType(MetaNum("ee1e308"))//"EE1.000E308"   (EEαEβ, the 3-repeat budget)
formatSingleLetterType(MetaNum("eee1e308"))//"F1.000F308"   (height 4 → the F band)
formatSingleLetterType(MetaNum("G600"))  // "1.000G600"
formatSingleLetterType(MetaNum("Aa10")); // "1.000N10"      (the first letter wins)
```

`formatFull(v, precision = 3)` is the unrestricted spelling: **no limit** on the
number of letter combinations (the historical canonical chain). Use it when the raw
cascade matters:

```javascript
formatFull(MetaNum.arrow(4, 4, 4));                      // "GGFFE8.072E153" (3 types)
formatFull(MetaNum.arrow(3, MetaNum.arrow(3, 4, 3), 3));  // "AaGF7.626E12"   (3 types)
formatFull(MetaNum("AaGGFFE8.072E153"));                 // "AaGGFFE8.072E153" (4 types)
format(MetaNum("AaGGFFE8.072E153"));                     // "AaGG3.340G3"      (2 types)
```

### Formatting helper API

The following existing exports provide convenience formatting and structural analysis. Import them from `format-metanum.js` alongside `format`.

| Export | Purpose and input | Output and example | Limits |
|---|---|---|---|
| `formatWhole(num)` | Formats a MetaNum input with precision 0. | String; `formatWhole(MetaNum(1234.56))` → `"1,234"`. | Still follows `FORMAT_OPTIONS`, including commas and notation thresholds. |
| `formatSmall(num, precision = 2)` | Formats a MetaNum input through the small-value entry point with optional precision. | String; `formatSmall(MetaNum(0.0001))` → `"1.000E-4"`. | Scientific and reciprocal forms still depend on the other format options. |
| `metaPolarize(r0, num)` | Analyzes an r0 row such as `[base,e,f,g,...]`; `num` is a retained compatibility argument. | Approximate `{bottom,top,height,repeat}`; `metaPolarize([100])` → `{bottom:1,top:2,height:1,repeat:1}`. | This is a display structure, not a new MetaNum or an exact inverse; an empty row is treated as `[0]`. |
| `letterName(height)` | Maps a numeric level to E…Z, Aa…Zz, Aaa… | String; `letterName(699)` → `"Aaa"`. | Heights below 1 fall back to `E`; very large heights are limited by JavaScript numeric precision and string capacity. |
| `symbolName(layer)` | Maps a symbol layer to the existing symbol table. | String; `symbolName(1)` → `"!"`, `symbolName(0)` → `""`. | Non-positive layers and layers beyond the explicit table return an empty string, not ε text. |
| `getOrdinalLetter(ordRows)` | Recovers a nameable letter prefix from ordinal rows. | String or `null`; `getOrdinalLetter([[1,0,0,1]])` → `"Aaa"`. | Empty or unnameable input can return `null`; two-element ω-level rows map to `Aa`. |
| `formatR0AsChain(r0, precision, used)` | Formats an r0 row as a letter chain; `used` is the caller's consumed repetition budget. | String or `null`; `formatR0AsChain([10,1,2],3)` → `"FF1.000E10"`. | Insufficient repetition budget can return `null`; ordinary `format` may further reduce the chain to two letter types. |
| `polarizeFiniteChain(r0, finiteRows)` | Recovers display parameters from a finite r0/ordinal-row chain. | Approximate `{bottom,repeation,arrows}` or `null`; for `v=MetaNum.arrow(3,100,3)`, `polarizeFiniteChain(v.array[0],v.array.slice(1))` → `{bottom:≈2.375812,repeation:2,arrows:99}`. | Unrecoverable chains return `null`; values are approximate and the public field spelling `repeation` is retained. |
| `gammaArgOf(v, level, iters = 60)` | Uses bisection on the smooth arrow curve to recover x in `10{level}x=v`. | Approximate number or `null`; `gammaArgOf(MetaNum("G5"),3,40)` → approximately 5. | The result is a double approximation, not necessarily an integer; exceeding the expansion guard returns `null`. |
| `formatGammaBinary(x, level, precision)` | Formats an already recovered numeric argument as αΓβ. | String; `formatGammaBinary(5.5,3,3)` → `"3.162G5"`. | Precision, commas, and mantissa details follow `FORMAT_OPTIONS`; this function does not prove that x is recoverable. |

**Canonical chain** (README “Letter-Canonical Forms”): every number > 1 is `Γα` for
a unique α at each letter Γ, so the universal spelling walks

```
normal numbers → αEβ → EαEβ → EEαEβ → αFβ → FαFβ → FFαFβ → αGβ → … → ZZαZβ → αAaβ → AaαAaβ → AaAaαAaβ → αAbβ → …
```

taking the FIRST letter combination in that order whose argument lands in the plain
range. Because one letter application `Γ` is `E^level`, promoting a chain to a higher
letter divides its E-count, which is how the repeat budget is honoured.

The very largest structural forms (full 20-row cascades and layer markers, e.g.
`h31(10,3)`, `cuboiter(10,3)`) have no recoverable polarize triple; the single-letter
helper then falls back to the ordinary display (still within the two-combination
limit enforced by `format`).

### Precision budget (maxRows / maxCols)

Every hyperoperation is stored EXACTLY while it fits the array budget and approximately once it does not:

- exact capacity = maxRows+maxCols−2 finite hyperoperation levels:
  `arrow(x,L,z)` holds `r0 = [a0, a1, …, a(maxCols-1)]` (levels 0…maxCols−1)
  plus the ordinal rows `[a(level+1), level]` for levels
  maxCols … maxRows+maxCols−2 (maxRows−1 rows), so
  `arrow(10,39,10)` is exact at maxRows=maxCols=20 (r0 of 20 entries, 19 rows,
  top level 38) and `arrow(10,40,10)` is the first truncated value.
- beyond the budget the expansion follows the truncation rule: keep the
  LARGEST maxRows−1 ordinal rows in array[1]…array[maxRows−1] sorted ascending,
  increment array[1][0] by 1 (the dropped lower chain collapses into one extra
  operation there) and default array[0] to [10].  This applies to arrow, BEAF
  and the rule-1…4 ordinal cascades alike
  (`iter(3,5)` → `[[10],[2,2,2,0,2,2],…,[1,2,2,2,2,2]]`).
- layer ≥ 1 results are stored in STANDARD form: an ordinal row [count, k]
  whose level is the finite k merges into r0 (r0[k] += count) and the layer
  drops as far as it can, since a layer-L bracket β that is a finite
  ω-polynomial equals the layer-(L−1) value with the single row [1|β]:
  `cube(10,3)` `[[10],[1,3],[1,0,1]]` → `[[10,0,0,1],[1,0,1]]`;
  layer2 `[[5],[3,1]]` → `[[5,3]]` → layer1 `[[10],[1,5,3]]` = 10{ω^(ω*3+5)}10;
  layer3 `[[3]]` → layer2 `[[0,0,0,1]]` → layer1 `[[10],[1,0,0,0,1]]`
  = 10{ω^ω^3}10.

# Changelog

- 2026-12-30 v2.2.2 Fix iteratedlog returned its input for most values, eq_tolerance ignored E levels and reciprocals, lambertw of negative and of tiny values, afford*Series was NaN for large resources, fromBigInt of 18 or more digits, Infinity and NaN were saved as null and loaded as 0, slog of values between 0 and 1 overflowed the stack
- 2026-12-6 v2.2.1 Fix tower-height encoded elementary operations, factorial/gamma log-domain evaluation, slog closed-form continuity, fractional-height construction at k>=20, letter notation at k>=21, ordinal-level fractional-y evaluation, i100 marker generalization and nearest-y fallback, Hardy successor application count, iteraperiate parameter sensitivity
- 2026-11-24 v2.2.0 Unify limit rules and fractional continuity; add iteraperiate with log/root inverses and ordinal-level root forms; fix formatting and large-base ordinal growth beyond y=100
- 2026-10-24 v2.1.2 Fix(format): `format` now caps every display at TWO letter combinations with an αΓβ binary tail
- 2026-10-18 v2.1.1 Fix round-trip @Aa1/#Aa1 and alpha-Gamma sub-unit forms; ordinary combinations beyond multiLetterLimit carry to the next notation, while exact diagonal tokens required for round-trips remain exempt
- 2026-10-16 v2.1.0 Add hardy(x, base) and FGH(x, base), fix issue #15, #17, #19, #20, #21, #22
- 2026-9-30 v2.0.2 Fix a lot of bugs e.g. hardy(non integer > 1000) throwing, hardy beyond the 1.8e308 range fails, format of "ω^n\*large numbers" fails, some FORMAT_OPTIONS not take effect
- 2026-9-25 v2.0.1 Fix arrow(x,y,y) not being monotone in y and array except array[0][0] may be non-integer
- 2026-9-15 v2.0.0 Add hyper-root & hyper-log, hardy function, fractional hyperoperation inputs, fix BEAF operation level and format
- 2026-8-18 v1.4.0 Support hyper operation >MSI and fix format-metanum bugs
- 2026-7-31 v1.3.0 Add format-metanum.js, fix basic operations, hyper operations and BEAF bugs
- 2026-7-9 v1.2.0 Add more hyper operations up to ε₀, add BEAF operation and fix bugs
- 2026-6-3 v1.1.0 Add support for very small numbers ,add more hyper operations and fix bugs
- 2026-5-23 v1.0.0 Rewritten and add even more hyper operations
- 2026-2-24 v0.4.0 Add hyper operations and extend fromString
- 2026-2-11 v0.3.0 Reconstruct code and correct calculating functions
- 2026-2-6 v0.2.0 New Metanum data structure with Cantor normal form
- 2026-2-1 v0.1.0 First commit

