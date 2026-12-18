// Match exact part numbers only. Equivalents need a separate specification review.
export function normalizePartCode(value) {
  return String(value ?? '').normalize('NFKC').toUpperCase().replace(/\s+/g, '');
}

export function matchSuppliers(request, catalog) {
  const code = normalizePartCode(request.partCode);
  const qty = Number(request.qty);
  const radius = Number(request.radiusKm);
  if (!code || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(radius) || radius < 0) return [];

  return catalog.filter(part => normalizePartCode(part.sku) === code)
    .flatMap(part => (part.offers ?? []).filter(offer =>
      Number.isFinite(offer.stock) && offer.stock >= qty &&
      Number.isFinite(offer.distanceKm) && offer.distanceKm <= radius && offer.distanceKm >= 0 &&
      Number.isFinite(offer.etaMin) && offer.etaMin >= 0 &&
      (!request.targetName || offer.supplier.toLowerCase() === request.targetName.toLowerCase())
    ).map(offer => ({ ...offer, partCode: part.sku })))
    .sort((a, b) => a.etaMin - b.etaMin || Number(b.verified) - Number(a.verified) || a.distanceKm - b.distanceKm || a.supplier.localeCompare(b.supplier));
}
