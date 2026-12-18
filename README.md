# mARScom web

Phase 2 packages the browser's [typed API](src/core/core-api.gen.ts), [guide mirror](src/core/core-guide) and classic and new screen expectations. The browser runtime and generator still come from the pinned Greybeard checkout. This package is consumed by [the compatibility build](https://github.com/Alex-Pennington/mARScom/blob/main/PHASE2.md).

The API source is [mARScom-contracts](https://github.com/Alex-Pennington/mARScom-contracts/blob/main/v1/core-api.json). The guide source is [mARScom-apps](https://github.com/Alex-Pennington/mARScom-apps/tree/main/guide). To refresh, use the web scripts in a disposable build with the updated core data. Run core-api.mjs and core-guide.mjs in sync mode against that build's Phoenix root. Review changed screen text before accepting regenerated sheet-render fixtures. Copy the reviewed files here and repeat the release checks. Leave the source repositories untouched.

Derived from Greybeard apps/gale-web and Phoenix guide material at the index source pins. See [GPLv3](LICENSE).
