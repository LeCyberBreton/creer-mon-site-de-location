// A JPEG starts with a few blocks. The notes written by the camera are in one of
// them, near the start of the file.
const START_BYTES = 256 * 1024;
const OTHER_NOTES = 0x8769;
const TAKEN_AT = 0x9003;

// The day the photo was taken, when the camera wrote it. Only read here, on the
// device: it is neither kept nor shown.
export async function takenAt(file: Blob): Promise<Date | undefined> {
  const view = new DataView(await file.slice(0, START_BYTES).arrayBuffer());
  try {
    return dateIn(view);
  } catch {
    // Reading past the end: these notes are cut or damaged.
    return undefined;
  }
}

function dateIn(view: DataView): Date | undefined {
  if (view.getUint16(0) !== 0xffd8) return;
  // Each block: its kind, then its length. 0xffda starts the picture itself.
  let block = 2;
  while (view.getUint16(block) !== 0xffe1 || view.getUint32(block + 4) !== 0x45786966 /* Exif */) {
    const kind = view.getUint16(block);
    if (kind < 0xff00 || kind === 0xffda) return;
    block += 2 + view.getUint16(block + 2);
  }
  const notes = block + 10;
  const little = view.getUint16(notes) === 0x4949;

  // The place in the file that an entry of a list points to.
  const find = (list: number, wanted: number) => {
    const entries = view.getUint16(list, little);
    for (let i = 0; i < entries; i += 1) {
      const entry = list + 2 + i * 12;
      if (view.getUint16(entry, little) === wanted) return notes + view.getUint32(entry + 8, little);
    }
  };
  const others = find(notes + view.getUint32(notes + 4, little), OTHER_NOTES);
  const taken = others && find(others, TAKEN_AT);
  if (!taken) return;

  // Written as "2024:05:31 18:20:00".
  const text = String.fromCharCode(...Array.from({ length: 10 }, (_, i) => view.getUint8(taken + i)));
  const [, year, month, day] = /^(\d{4}):(\d\d):(\d\d)$/.exec(text) ?? [];
  // A camera whose clock was never set writes zeros, or its first year.
  return Number(year) > 1990 ? new Date(Number(year), Number(month) - 1, Number(day)) : undefined;
}

export function isOld(taken: Date | undefined, now = new Date()): boolean {
  return !!taken && taken < new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());
}
