#!/usr/bin/env python
"""
Draws Snitt Wide, the broad and light letters of the headlines, out of Snitt Grotesk.

    python tools/build-wide.py

Stretching a font makes its upright strokes fat and leaves the level ones thin. So the
strokes are first taken back: every point goes the other way from where it goes when the
font gets bolder, further across than up and down. Then the letters are made wider, and
both kinds of stroke end up about as thick. Needs fontTools and brotli.
"""
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from fontTools.varLib import instancer

FONTS = Path(__file__).resolve().parent.parent / "apps/docs/app/fonts"
WIDER = 1.27
THINNER_ACROSS = 0.105
THINNER_UP = 0.01
# Broad letters need a little less room between them than the stretch gives.
TIGHTER = 30


def instance(weight):
    return instancer.instantiateVariableFont(TTFont(FONTS / "schibsted-grotesk-latin.woff2"), {"wght": weight})


regular, black = instance(400), instance(900)
for name in regular.getGlyphOrder():
    glyph, bold = regular["glyf"][name], black["glyf"][name]
    advance, heavy = regular["hmtx"][name][0], black["hmtx"][name][0]
    if glyph.isComposite():
        for part, other in zip(glyph.components, bold.components):
            part.x = round((part.x - THINNER_ACROSS * (other.x - part.x)) * WIDER)
    elif glyph.numberOfContours > 0:
        glyph.coordinates = GlyphCoordinates(
            [
                (round((x - THINNER_ACROSS * (bx - x)) * WIDER), round(y - THINNER_UP * (by - y)))
                for (x, y), (bx, by) in zip(glyph.coordinates, bold.coordinates)
            ]
        )
        glyph.program = None if not hasattr(glyph, "program") else glyph.program
        if hasattr(glyph, "program") and glyph.program:
            glyph.program.fromBytecode(b"")
    width = round((advance - THINNER_ACROSS * (heavy - advance)) * WIDER) - (TIGHTER if advance else 0)
    glyph.recalcBounds(regular["glyf"])
    regular["hmtx"][name] = (width, getattr(glyph, "xMin", 0) or 0)


def widen(value):
    for field in ("XPlacement", "XAdvance"):
        if value is not None and getattr(value, field, None):
            setattr(value, field, round(getattr(value, field) * WIDER))


if "GPOS" in regular:
    for lookup in regular["GPOS"].table.LookupList.Lookup:
        for table in lookup.SubTable:
            table = getattr(table, "ExtSubTable", table)
            if table.LookupType != 2:
                continue
            if table.Format == 1:
                for pairs in table.PairSet:
                    for pair in pairs.PairValueRecord:
                        widen(pair.Value1)
            else:
                for first in table.Class1Record:
                    for second in first.Class2Record:
                        widen(second.Value1)

for table in ("STAT", "avar", "HVAR", "MVAR", "gvar", "fvar", "cvt ", "fpgm", "prep", "gasp"):
    if table in regular:
        del regular[table]
for record in regular["name"].names:
    if record.nameID in (1, 3, 4, 6, 16):
        record.string = "SnittWide-Regular" if record.nameID == 6 else "Snitt Wide"
regular.flavor = "woff2"
target = FONTS / "snitt-wide-latin.woff2"
regular.save(target)
print(f"{target.name}: {target.stat().st_size / 1024:.0f} kB, letters {WIDER} times as wide")
