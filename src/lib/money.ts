export function formatINR(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export function formatIST(isoUtc: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(isoUtc));
  } catch {
    return isoUtc;
  }
}

export function formatDateIST(isoUtc: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
    }).format(new Date(isoUtc));
  } catch {
    return isoUtc;
  }
}

export function effectivePricePaise(pricePaise: number, salePricePaise: number | null): number {
  if (salePricePaise !== null && salePricePaise > 0 && salePricePaise < pricePaise) {
    return salePricePaise;
  }
  return pricePaise;
}
