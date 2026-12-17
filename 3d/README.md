# 3D version

The 3D version of Hollow March: the walkable world framed with the main site's
header and a region picker.

This is the working copy. It is built and published from this repository, at
https://gostrogis.github.io/HOLLOW-MARCH-OVERWORLD/3d/, so work on it never
waits on the main site's build or collides with other work there.

The main site carries a copy at https://gostrogis.github.io/HOLLOW-MARCH/overworld/3d/
(the "3D version" tab). That copy is updated in batches by
`tools/funnel-to-main.sh`, which copies this folder into
`overworld/3d/` of GOSTROGIS/HOLLOW-MARCH in a single commit. Do not edit the
copy in the main repository. Edit here and funnel.

The page frames `/HOLLOW-MARCH-OVERWORLD/walk.html` and reads its region list
from the walk's own data module, so new regions appear without editing the
page. When `js/world/data.js` gets a new `?v=` cache version, update the import
in `index.html` to match.

`?r=<region>` opens a region directly, for example `?r=hearthmere`.
