// Fechas como "YYYY-MM-DD" en hora de Bogotá. El reto ya no depende de fechas:
// solo se usan para anotar cuándo se completó cada día.

const bogota = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Bogota",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function bogotaToday() {
  return bogota.format(new Date());
}

const toUtc = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  return Date.UTC(y, m - 1, day);
};

const longFormat = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

export function formatLong(date: string) {
  return longFormat.format(new Date(toUtc(date)));
}
