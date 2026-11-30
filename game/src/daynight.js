// Day-night cycle: a 240-second day; dusk warns, night brings the gloom.
export const DAY_LENGTH_SECONDS = 240;

export function createDayNight(startFraction) {
  return { fraction: startFraction, dayCount: 1 };
}

export function advanceDayNight(clock, dtSeconds) {
  clock.fraction += dtSeconds / DAY_LENGTH_SECONDS;
  if (clock.fraction >= 1) {
    clock.fraction -= 1;
    clock.dayCount += 1;
  }
}

export function isNight(clock) {
  return clock.fraction > 0.62 && clock.fraction < 0.96;
}

export function isDusk(clock) {
  return clock.fraction >= 0.52 && clock.fraction <= 0.62;
}

export function darknessAmount(clock) {
  const f = clock.fraction;
  if (f < 0.52) return 0;
  if (f < 0.62) return (f - 0.52) / 0.1;
  if (f < 0.96) return 1;
  return Math.max(0, 1 - (f - 0.96) / 0.04);
}

export function clockLabel(clock) {
  const dayHours = (6 + clock.fraction * 24) % 24;
  const hours = Math.floor(dayHours);
  const minutes = Math.floor((dayHours - hours) * 60);
  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  return `Day ${clock.dayCount} · ${hh}:${mm}`;
}

export function phaseLabel(clock) {
  if (isNight(clock)) return 'Night — the gloom hunts';
  if (isDusk(clock)) return 'Dusk — build and light a fire';
  return 'Day — gather and craft';
}
