const nprNumber = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function formatCatalogPrice(minorUnits: number): string {
  return `Rs. ${nprNumber.format(minorUnits / 100)}`;
}

export function parseCatalogPrice(price: string): number {
  const match = /^Rs\. (\d+(?:,\d{3})*)(?:\.(\d{1,2}))?$/.exec(price);
  if (!match) throw new Error("Invalid NPR price in the static catalog.");

  const minorUnits = Number(match[1].replaceAll(",", "")) * 100 +
    Number((match[2] ?? "").padEnd(2, "0"));
  if (!Number.isSafeInteger(minorUnits) || minorUnits > 2147483647 ||
      formatCatalogPrice(minorUnits) !== price) {
    throw new Error("Invalid NPR price in the static catalog.");
  }
  return minorUnits;
}
