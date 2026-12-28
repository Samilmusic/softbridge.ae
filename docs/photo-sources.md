# Photo sources

Photographs in `public/media/` that are not the owner's own footage come from Unsplash and are used under the Unsplash License (free commercial use, no attribution required). Files were cropped and resized.

| File | Unsplash photo id |
| --- | --- |
| dubai-night* | 1526495124232-a04e1849168c |
| service-company-formation | 1580674684081-7617fbf3d745 |
| service-visa-residency | 1436491865332-7a61a109cc05 |
| service-pro-government | 1450101499163-c8848c66ca85 |
| service-banking-finance | 1563013544-824ae1b704d3 |
| service-accounting-tax | 1460925895917-afdab827c52f |
| service-business-infrastructure | 1497366811353-6870744d04b2 |

An earlier homepage opening was not a photograph: `atlas-evening.webp` and `atlas-evening-tall.webp` are stills of the site's own Business Atlas, made with `scripts/atlas/evening_stills.cjs`.

## USA and UK pages (`public/media/global/`)

Also from Unsplash, under the same licence. Cropped and resized only.

| File | Unsplash photo id | Place |
| --- | --- | --- |
| us-bridge-* | 1522083165195-3424ed129620 | Lower Manhattan from the Brooklyn Bridge |
| us-street | 1500916434205-0c77489c6cf7 | Manhattan, Chrysler Building |
| us-empire | 1485871981521-5b1fd3805eee | Empire State Building |
| us-golden | 1501594907352-04cda38ebc29 | Golden Gate Bridge |
| us-chicago | 1477959858617-67f85cf4f1df | Chicago |
| us-wtc | 1518235506717-e1ed3306a89b | One World Trade Center |
| us-midtown | 1546436836-07a91091f160 | Midtown Manhattan |
| uk-shard-* | 1543832923-44667a44c804 | The Shard and Tower Bridge |
| uk-regent | 1526129318478-62ed807ebdf9 | Regent Street |
| uk-stpauls | 1448906654166-444d494666b3 | St Paul's Cathedral |
| uk-city | 1513635269975-59663e0ac1ad | The Thames, London |
| uk-tower | 1533929736458-ca588d08c8be | Tower Bridge |
| uk-westminster | 1486299267070-83823f5448dd | Westminster Bridge |
| uk-bigben | 1520986606214-8b456906c813 | Big Ben |
| ae-dubai-pane | 1512453979798-5ea266f8880c | Downtown Dubai |

## Homepage opening (`public/media/global/launch-*`)

From Unsplash, under the same licence. `launch-xx` is an upright 0.72 crop at full height, `-s` its small size and `-wide` the full 3:2 photograph that fills the screen when a window opens. The crop centres are in `src/components/launch/expand.ts`; keep them in step with the files.

| File | Unsplash photo id | Place | Crop centre | Changes |
| --- | --- | --- | --- | --- |
| launch-ae | 1512453979798-5ea266f8880c | Downtown Dubai | 0.470 | Shadows lightened |
| launch-us | 1546436836-07a91091f160 | Midtown Manhattan | 0.502 | None |
| launch-uk | 1520986606214-8b456906c813 | Big Ben, London | 0.612 | Sky extended upwards so the spire is not cut, slightly lightened |
