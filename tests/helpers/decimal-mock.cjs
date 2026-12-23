// Arithmetic used by the finite-decimal helpers on small, bounded test values.
module.exports = function completeDecimalMock(D) {
  const number = x => x instanceof D ? x.n : Number(x);
  const methods = {
    neg() { return new D(-this.n); },
    abs() { return new D(Math.abs(this.n)); },
    recip() { return new D(1 / this.n); },
    log10() { return new D(Math.log10(this.n)); },
    eq(x) { return this.n === number(x); },
    gt(x) { return this.n > number(x); },
    gte(x) { return this.n >= number(x); },
    lt(x) { return this.n < number(x); },
    lte(x) { return this.n <= number(x); },
    add(x) { return new D(this.n + number(x)); },
    sub(x) { return new D(this.n - number(x)); },
    times(x) { return new D(this.n * number(x)); },
    div(x) { return new D(this.n / number(x)); },
    min(x) { return new D(Math.min(this.n, number(x))); },
    max(x) { return new D(Math.max(this.n, number(x))); },
  };
  for (const [name, method] of Object.entries(methods)) D.prototype[name] ??= method;
  D.gte ??= (a, b) => number(a) >= number(b);
  D.isFinite ??= x => Number.isFinite(number(x));
  D.min ??= (a, b) => new D(Math.min(number(a), number(b)));
  D.max ??= (a, b) => new D(Math.max(number(a), number(b)));
  D.clamp ??= (x, a, b) => new D(Math.min(Math.max(number(x), number(a)), number(b)));
  D.pow10 ??= x => new D(10 ** number(x));
};
