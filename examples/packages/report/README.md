# report example

A small native CLI that depends on the published `velith-text` and `velith-stats` packages through `velith.lock`.

```sh
velith install
velith run -- The quick brown fox jumps over the lazy dog
```

`velith.lock` is committed. `velith install` restores both packages from the registry into the cache.
