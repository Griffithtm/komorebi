# Tomoe stroke-reference fixtures

Source: [tomoe_data by Hiroyuki Komatsu](https://github.com/hiroyuki-komatsu/tomoe_data).
Input: `all.tdic`, SHA-256 `41d50c6ae4df24bac0c53f9ddc8a3d1eb96e436c4ab544b8c5b9b61dc267e8f4`.

These derived fixtures are used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), one of the source's two offered licenses (Apache-2.0 OR CC BY 4.0). Credit Hiroyuki Komatsu and retain this notice when sharing these fixtures. No endorsement is implied.

Changes: select characters for which this repository has a KanjiVG asset; divide original coordinates by 320; preserve stroke order and every selected coordinate. Store metadata in JSON. No synthetic points or human/device labels were added to Tomoe records.

`tomoe-writing-calibration.json` contains the 20 glyphs already examined before tuning (29 records). `tomoe-writing-comparison.json` contains other supported glyphs (109 records, 102 glyphs), excluded from selecting the initial candidate thresholds. Once its results have been used to adjust an algorithm, it must be described as regression/comparison data rather than unseen evaluation data.

Character identities are source labels for recognition data. They do not certify a specific teaching variant, device behavior or compliance with every BR-14 rule. These fixtures do not replace human device validation or approval of the Writing quality gate. User handwriting is not copied into these fixtures.
