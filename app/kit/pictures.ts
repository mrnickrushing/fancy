import { HOME } from './wire';
import type { Bake, Line } from './shapes';

// The photographs are the website's, served from its /img folder, so a bake
// she re-shoots for the site is new on the phone the same day.
export function pictureOf(image: string | null | undefined): string | null {
  return image ? `${HOME}/img/${image}` : null;
}

// An order line keeps the name it was sold under, not a live link, so its
// photograph is looked up again: by the bake's id, and failing that by name,
// for a bake that has since come off the menu and gone back on.
export function bakeFor(line: Pick<Line, 'menu_item_id' | 'name'>, fare: Bake[] | undefined): Bake | undefined {
  if (!fare?.length) return undefined;
  return (
    (line.menu_item_id !== null ? fare.find((b) => b.id === line.menu_item_id) : undefined) ??
    fare.find((b) => b.name === line.name)
  );
}

export function pictureForLine(line: Pick<Line, 'menu_item_id' | 'name'>, fare: Bake[] | undefined): string | null {
  return pictureOf(bakeFor(line, fare)?.image);
}
