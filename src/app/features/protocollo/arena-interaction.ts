import type { ArenaAddress, ArenaOption } from './protocollo.models';

export function sameAddress(
  a: ArenaAddress | undefined,
  b: ArenaAddress | undefined | null,
): boolean {
  return !!a && !!b && a.owner === b.owner && a.zone === b.zone && a.sequence === b.sequence;
}
export function cardActions(options: readonly ArenaOption[], source: ArenaAddress): ArenaOption[] {
  return options.filter((o) => sameAddress(o.source, source));
}
export function placeAction(
  options: readonly ArenaOption[],
  destination: ArenaAddress,
): ArenaOption | undefined {
  return options.find((o) => o.action === 'place' && sameAddress(o.destination, destination));
}
export function dropActions(
  options: readonly ArenaOption[],
  source: ArenaAddress,
  destination: ArenaAddress,
): ArenaOption[] {
  if (source.owner !== destination.owner) return [];
  const allowed =
    destination.zone === 'MZONE'
      ? ['summon', 'special', 'set-monster']
      : destination.zone === 'SZONE'
        ? ['activate', 'set-spell']
        : [];
  return cardActions(options, source).filter((o) => allowed.includes(o.action ?? ''));
}
export function addressKey(a: ArenaAddress): string {
  return a.owner + ':' + a.zone + ':' + a.sequence;
}
export function decodeAddress(value: string | null | undefined): ArenaAddress | null {
  const match = /^([01]):(MZONE|SZONE):([0-4])$/.exec(value ?? '');
  return match
    ? {
        owner: Number(match[1]),
        zone: match[2] as ArenaAddress['zone'],
        sequence: Number(match[3]),
      }
    : null;
}
