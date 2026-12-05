# Fuentes

`cinzel-medium.woff2` (500) y `cinzel-black.woff2` (900) son subsets de Cinzel
(SIL Open Font License) con el rango «latin» de Google Fonts y las features por
defecto. La web no usa `dlig`, `onum`, `ss01` ni `ss02`; si se necesitan,
regenera con `--layout-features='*'`.

```bash
pyftsubset cinzel-medium-original.woff2 \
  --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" \
  --flavor=woff2 --no-hinting --output-file=cinzel-medium.woff2
```

Si mantienes el `unicode-range` de `src/styles/global.css` sincronizado con el
subset, los glifos fuera de rango caen directamente a la fuente de respaldo.
