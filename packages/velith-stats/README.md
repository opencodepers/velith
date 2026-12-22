# velith-stats

Mean, median and percentile helpers for `List<Int>` values.

- `total(values: List<Int>) -> Int`
- `mean(values: List<Int>) -> Float`
- `median(values: List<Int>) -> Float`
- `percentile(values: List<Int>, p: Float) -> Float` (linear interpolation, `p` clamped to 0..100)

Empty lists return 0.0 for the float helpers. Functions copy the input list before sorting, so they do not change the caller's list.

## Install

```sh
velith add velith-stats
```

Then `import velith_stats`.
