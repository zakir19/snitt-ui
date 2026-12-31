# Fonts

`schibsted-grotesk-*.woff2` are the files from `@fontsource-variable/schibsted-grotesk`, changed in one way: the comma, full stop, colon and semicolon are taken out of the `tnum` feature, so they keep their own width next to tabular digits.

To make them again, open the originals with [fontTools](https://github.com/fonttools/fonttools), delete those four entries from every lookup of `tnum` in `GSUB`, and save as WOFF2.

The licence is the SIL Open Font License, in `OFL.txt`. It allows changed versions, and asks that they keep the same licence.

`snitt-wide-latin.woff2` is drawn from the same letters, broader and lighter, by `python tools/build-wide.py`. The headlines of the home page use it.
