# Changelog
All notable changes to this project will be documented in this file.  
This project adheres to [Semantic Versioning](http://semver.org/spec/v2.0.0.html).


## [1.6.0](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.5.0...v1.6.0) (2026-12-15)


### Features

* **agenda:** choose which calendars the agenda shows ([#502](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/502)) ([5704552](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/570455238c38172655411ec3898dce2588b8cced))
* **batteries:** exclude single batteries or devices from battery and maintenance counts ([#508](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/508)) ([9241ee8](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/9241ee82640d318135e082b17e283d0a3c967645))
* **climate:** optionally group the climate view by areas ([#528](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/528)) ([a750ee4](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/a750ee411953ab0daa906cbeb660884554753a38))
* **climate:** regroup thermostats live when their status changes ([#577](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/577)) ([a59711a](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/a59711afedd7652944eb12ec22ba34e81510326f)), closes [#546](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/546)
* **covers:** option to count nearly closed covers as closed ([#584](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/584)) ([842d138](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/842d1384bde79dbb5a02fa632843a06fcb81bf3d)), closes [#549](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/549)
* **covers:** option to list covers without the open/closed split ([#583](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/583)) ([4947c33](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/4947c3320786d6a11301c6a7a1c444bc625b533c)), closes [#444](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/444)
* **covers:** option to nest cover groups with their members ([#588](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/588)) ([2586c50](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/2586c50d84af5e9aab04a6a9a524090767ce04da))
* **custom-cards:** position top for cards in built-in sections ([#578](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/578)) ([9a0c003](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/9a0c0032e89c29425137a8ff3d2b3ad3ab63eba3)), closes [#514](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/514)
* **custom-views:** inherit the icon of referenced views and dashboards ([#579](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/579)) ([7a3156b](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/7a3156b40a6a8aa2209ea07ca7f3a617dc54bdea)), closes [#516](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/516)
* **editor:** reorder custom badges by drag and drop ([#509](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/509)) ([f121efc](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/f121efcb18bedc739be4a01572c008ddd59ec463))
* **editor:** reorder custom views by drag and drop ([#592](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/592)) ([d90b1ad](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/d90b1ad0230189735d7a8783aa4bd06d91161d88))
* **i18n:** add Arabic translation ([#596](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/596)) ([b54dc57](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/b54dc57ae7b05ee9c127fbdb367ed99606c8f5e3))
* **i18n:** add Slovak translation ([#581](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/581)) ([d716694](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/d716694247a018c9671809859853e1c0b90aa09b)), closes [#548](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/548)
* **lights:** optionally show a light group's scenes as chips in room views ([#503](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/503)) ([d16c574](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/d16c574507e3451e99dedf838313d3915001d7dc))
* **overview:** hide headings of opt-in sections via hidden_section_headings ([#572](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/572)) ([bd1e8d1](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/bd1e8d191fbbafbee4e5891f3a5d0b4f7f064ca2)), closes [#517](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/517)
* **overview:** optional clock_size for the overview clock ([#574](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/574)) ([ee1069e](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/ee1069e02681bc179ad77f5cdf08a675be80b3ea)), closes [#520](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/520)
* **overview:** optional control tiles for switches and input booleans ([#589](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/589)) ([fab6335](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/fab63354ef209647e5bfa4943697dd02f7621896)), closes [#441](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/441)
* **overview:** optional overview_max_columns ([#573](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/573)) ([8b8ebe4](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/8b8ebe4b507e33adcc59132d11b8e5371784a527)), closes [#553](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/553)
* **rooms:** option to show buttons in room views ([#586](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/586)) ([e6d7477](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/e6d7477e9c9c1c0a45894aa97305f401be870965)), closes [#535](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/535)
* **rooms:** option to show switches and plugs read-only in room views ([#580](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/580)) ([211fa39](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/211fa39c38a73f565bfcbbe3817abd5e0a707e57)), closes [#542](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/542)
* **rooms:** option to start nested light groups collapsed in room views ([#576](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/576)) ([7ab8f04](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/7ab8f04e33f56bd53ea27f148dac9e5fb384606e)), closes [#544](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/544)
* **rooms:** option to use the area picture as room background ([#587](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/587)) ([76a573f](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/76a573fcf4a75d81a441ed34a7680c0d129f4deb)), closes [#562](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/562)
* **sections:** show custom sections that use a Home Assistant section strategy ([#543](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/543)) ([3ba7a55](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/3ba7a552e0a0d5cc8a2d1994e4195d5c7fe5a2ad))
* **security:** exclude entities labeled no_security from security view and tile ([#523](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/523)) ([873eda1](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/873eda11ca0b52c6521a060a5cd2a5bae129a578))
* **security:** option to show open entities first in the area layout ([#585](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/585)) ([dc4a28f](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/dc4a28f8e9c4537c92b17a386300d92abc4d26ac))
* **views:** user-defined tab order for all views (views_order) ([#545](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/545)) ([54917d1](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/54917d1685a65286d12ff16749640029e4d0a113))


### Bug Fixes

* **badges:** render every presence sensor ticked in the editor ([#570](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/570)) ([17ccae9](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/17ccae95c784de05ff93e7cce77a7149e1e5c01c))
* **editor:** name the real scope of both hide-unavailable options ([#575](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/575)) ([ece2a92](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/ece2a92f49e479e0db5bce96970c958a2222839a)), closes [#466](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/466)
* **favorites:** honour show-state and hide-last-changed options for favorites and room pins ([#501](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/501)) ([c0f49c9](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/c0f49c96928c33311becf45aea7535eddbddefc2))
* **i18n:** complete Slovak dashboard translations ([#591](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/591)) ([f23cf9b](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/f23cf9be11f39a5986e3207ea1ef6f5e168d6fd3))
* **lights:** fit nested tiles into narrow dashboard sections ([#599](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/599)) ([a2e4b86](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/a2e4b86ee6cf5528ed1b3fc5a15c339815422631))
* **lights:** show a subgroup scene only once ([#598](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/598)) ([b18a44f](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/b18a44f3da08de90a2550b79e4866fda7b15996d))
* **maintenance:** handle non-string device models in dashboard views ([#595](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/595)) ([6f244de](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/6f244def16f818f6cc859816a707ea8da8fd3549)), closes [#590](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/590)
* **security:** distinguish missing states from a confirmed all-clear ([#600](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/600)) ([ceb156e](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/ceb156ed45f3e307e9838d4730d1acef2ec4823c))

## [1.5.0](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.2...v1.5.0) (2026-12-08)


### Features

* **badges:** show garage door contacts as badges in room views (opt-in) ([#506](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/506)) ([bc8e1aa](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/bc8e1aaa89d97c8b3e63267237b27149a9b676fc))


### Bug Fixes

* **batteries:** keep batteries of hidden areas in the area-grouped view ([#507](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/507)) ([c81ad1a](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/c81ad1a9f0b40ab4dcb29cb9edec101928a58e4d))
* **editor:** allow moving areas created after the order was saved ([#558](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/558)) ([2e4b4ae](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/2e4b4ae7188b601b21b917e9c25f4310a1461e87)), closes [#531](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/531)
* **lights:** nest members of integration groups exposing group_entities ([#547](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/547)) ([0336214](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/03362145224a94c49e3e8a08dad7d55e89d40903))
* load chunks from the path the strategy is installed under ([#559](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/559)) ([022b774](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/022b7744ad61669b627198b02b023a82d4d95926)), closes [#550](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/550) [#552](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/552)
* **names:** show user-given entity names without the device prefix on HA 2026.11+ ([#564](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/564)) ([1f16f12](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/1f16f1295b94f605614bf3a8628e2345e79ce17f))
* **rooms:** detect radon sensors as air-quality badges ([#521](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/521)) ([d16cfa7](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/d16cfa7f7acccaf9f963e8d27ff9cdc62d460195)), closes [#464](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/464)

## [1.4.2](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.1...v1.4.2) (2026-10-02)


### Features

* **i18n:** add Hungarian translation ([b89c2e1](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/b89c2e10adecb0b6a934edb940b55803ce9e8c38))
* **i18n:** add Polish translation ([e88017f](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/e88017f9c122f6b228ccf4e20b39a1465835440f))
* **maintenance:** ignore selected entities and devices on the maintenance page ([d95d262](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/d95d262d3dd4c27b9eb7b103127cda0919c6f0a7)), closes [#395](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/395) [#431](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/431)
* optionally hide entities of hidden areas in the lights/covers/climate views and summary counts ([b91e502](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/b91e5020267c9ffe65ee3492547ef1a72168905d)), closes [#428](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/428) [#433](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/433)
* **rooms:** treat binary sensors with device_class opening as window contacts ([61e2c21](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/61e2c21526a03dd44da031ac6ac97fb982943665)), closes [#438](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/438)
* **summary:** optionally hide the maintenance tile when nothing is pending ([6860331](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/6860331959c96e8a0345f9f6fc1ae925e43c0278)), closes [#426](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/426) [#434](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/434)
* **todos:** hide completed items ([9323dde](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/9323dde47b735cd1542a9f2c28df3595bfc4562f))
* **weather:** hide weather sensors when their value is 0 or off ([e2ad880](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/e2ad8802695be4e86400ab37ddc6178a1635d6bc)), closes [#394](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/394) [#430](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/430)


### Bug Fixes

* **i18n:** improve Polish wording ([4d4fc52](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/4d4fc5263c5cf3130c242d6e2977fd15a6465686))
* **maintenance:** keep the "N ignored" hint next to other sections, cover child devices ([161a893](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/161a89366be497bd0367c108f1341c7e52b33543))


### Documentation

* document the maintenance options and align version markers for 1.4.2 ([d6e0c73](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/d6e0c737b7b1bc5a223eb27fc195c9c608cf7901))

## [1.4.1](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.0...v1.4.1) (2026-09-28)


### Bug Fixes

* **covers:** keep moving covers visible ([a42224f](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/a42224f4377b8b4ef34af29a31ad02b6a1a72120))
* **deps:** bump js-yaml from 4.3.1 to 4.3.2 ([bb604e6](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/bb604e6d9f0518ecc301757145fee1354bff422a))
* **editor:** label the motorized-window stack "Fenster (motorisiert)" ([1021a43](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/1021a438a49da96929b003114116d5b7389cb1da)), closes [#437](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/437)
* keep auto-hidden sections as an anchor for their assigned custom cards ([d85173d](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/d85173d22a300598bf04efa00806e00bdbb86429)), closes [#429](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/429)
* resolve the area of entities on child devices via the parent device (HA 2026.9) ([9b7cdfb](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/9b7cdfba52a52794ef04af4ed2dad898512e41dc))
* show covers with indeterminate (unknown) state in the covers view ([0c06b45](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/0c06b459ab2b5f73f7f9c0360c25671bfabcc031)), closes [#439](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/439)
* **summary:** count covers with unknown state as open, matching the covers view ([3d12412](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/3d124123dc66014f705967461301dbd970826750))
* **summary:** do not count idle thermostats as active ([2a84d31](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/2a84d317f6001993a4e24c2cd262bc8b81aa3ab6))

## [1.4.0](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.0-beta.22...v1.4.0) (2026-08-13)


### Miscellaneous Chores

* cut stable v1.4.0 ([#424](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/424)) ([b51591b](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/b51591b2d99e25fce4f3db973a521893110aaabd))

## [1.4.0-beta.22](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.0-beta.21...v1.4.0-beta.22) (2026-08-13)


### Bug Fixes

* security view no longer silently drops entities from hidden areas ([#422](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/422)) ([8c457b8](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/8c457b89dfdcf6e96664e466a6840af17132fec5)), closes [#410](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/410)

## [1.4.0-beta.21](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.0-beta.20...v1.4.0-beta.21) (2026-08-13)


### Features

* batch open/stop/close buttons on the covers heading in room views ([#420](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/420)) ([3c2ffea](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/3c2ffea4ff969e71bb0c4b153a7f31a434dc4be4)), closes [#413](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/413)
* house mode selector on the overview ([#421](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/421)) ([f78bd8b](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/f78bd8b6349d229a78c5c4c9226413d29696e1c2)), closes [#414](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/414)
* make all summary views available without their summary tile ([#417](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/417)) ([5bb0962](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/5bb0962c1c9f7cb9247bd1b4c3fd76e30a91d1b1)), closes [#391](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/391)


### Bug Fixes

* badge candidates mirror the runtime, render all selected sensor badges ([#418](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/418)) ([6cf512a](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/6cf512a38bb51ebadabbf3492b3a3026a2aaf00b)), closes [#396](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/396)

## [1.4.0-beta.20](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.0-beta.19...v1.4.0-beta.20) (2026-08-13)


### Features

* optional grouping of lights, covers and batteries by areas ([#408](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/408)) ([777f7eb](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/777f7ebbdaaaa771b2333a65b79f5cdd98ca91e0))


### Bug Fixes

* **deps:** bump js-yaml from 4.2.0 to 4.3.1 ([#411](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/411)) ([f8162f4](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/f8162f4073229d43c284b73a9293a723b114fcbc))
* editor picker filtering, badge-only hiding, dual-lens cameras ([#416](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/416)) ([d93be3c](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/d93be3c68b30487ced4de83d1743e09ed0dd2491))

## [1.4.0-beta.19](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.0-beta.18...v1.4.0-beta.19) (2026-07-18)


### Features

* configurable area card pictures (compact/picture display type) ([#386](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/386)) ([0baca1e](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/0baca1eb8161209bf35fec8691190def6fcaff40))

## [1.4.0-beta.18](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.0-beta.17...v1.4.0-beta.18) (2026-07-18)


### Features

* opt-in combined switches & outlets section in room views ([#383](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/383)) ([d2c1d04](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/d2c1d045c4379fd1e88c45d7651ed24eca763286))
* position custom views anywhere in the tab order via after_view ([#384](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/384)) ([9b284e0](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/9b284e03c0b9dedc9761600c72aecb28a6187ed3)), closes [#377](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/377)


### Bug Fixes

* prefer live view camera in per-device dedup (Ring doorbells) ([#382](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/382)) ([a57544d](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/a57544dc7582a293221518a982204960b2cfcccc)), closes [#378](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/378)

## [1.4.0-beta.17](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.0-beta.16...v1.4.0-beta.17) (2026-07-13)


### Features

* global theme and background image for all views ([#374](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/374)) ([f3de40c](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/f3de40c3cafbd317ed1881d67523caa041a83781))

## [1.4.0-beta.16](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.0-beta.15...v1.4.0-beta.16) (2026-07-13)


### Features

* reference views from other dashboards in custom views ([#372](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/372)) ([34cfa01](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/34cfa0163679ac6397244eaab95e1576c8214553))

## [1.4.0-beta.15](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.0-beta.14...v1.4.0-beta.15) (2026-07-12)


### Features

* per-view and per-section user visibility (tabs, entry points, sections) ([#370](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/370)) ([317e107](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/317e1079ba26184880b59d7eda19b08583674491))

## [1.4.0-beta.14](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.0-beta.13...v1.4.0-beta.14) (2026-07-12)


### Bug Fixes

* **editor:** let entity picker dropdowns escape expanded panels ([#367](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/367)) ([9332405](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/9332405bd85b4081e9ba6aa31b9a1c81d60149f5))

## [1.4.0-beta.13](https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.4.0-beta.12...v1.4.0-beta.13) (2026-07-07)


### Features

* **editor:** collapsible panels with icons and remembered state ([#356](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/356)) ([cca24da](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/cca24dac8c11a12b173e35234ac75ee961996ffb))

## [1.4.0-beta.12] - 2026-07-07 (Pre-Release)
### Changes
- **custom sections take complete section code** (overview + per-room): the YAML field now accepts a full section config (`type: grid` + `cards:` — exactly what HA's raw editor shows), and section-level options pass straight through, notably runtime `visibility` (hides the section including its heading when the condition is not met) and `column_span`. The heading is a regular `heading` card inside the YAML; the separate heading/icon editor fields are gone. Pasting a single card or a list of cards still works (auto-wrapped into a grid section), and configs created before beta.12 keep rendering unchanged via the legacy path ([#351](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/351))

## [1.4.0-beta.11] - 2026-07-07 (Pre-Release)
### Features
- **experimental** maintenance summary tile + view (`show_maintenance_summary`, `/maintenance`): critical batteries and unavailable devices (one tile per device — flagged only when ALL of its visible entities are unavailable) in the main content; on HA ≥ 2026.3 a sidebar with HA's built-in repairs/updates/discovered-devices cards (admin-only, self-hiding), a HACS quick link, a 24h activity log scoped to exactly the reported entities (`show_maintenance_activity`) and curated simon42 video tips matched to the installed integrations (`show_video_tips` — static list in the bundle, no fetch/tracking, dismissable per browser); updates render as tiles on older HA versions ([#344](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/344))
- maintenance tile/view visibility restrictable to selected users (`maintenance_visible_users`, native Lovelace user condition; person-based picker in the editor — display logic, not access control)

### Bug Fixes
- updates collection is now category-inclusive: update entities carrying an `entity_category` (e.g. Shelly firmware = config) were silently dropped from the pending-updates overview section — now counted consistently in the overview section, the maintenance view and the tile counter ([#344](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/344))

## [1.4.0-beta.10] - 2026-07-06 (Pre-Release)
### Changes
- rooms: the camera wrapper card with play/stop live toggle (introduced in beta.9) is now **opt-in** via `camera_live_toggle` (sub-toggle in the editor). By default room cameras render exactly as before beta.9: auto-refreshing picture-glance/picture-entity cards, Aqara cameras live ([#342](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/342))

## [1.4.0-beta.9] - 2026-07-06 (Pre-Release)
### Features
- rooms: per-area block ordering (`areas_options.{id}.stacks_order`) — drag & drop panel per area in the editor reorders the generated room sections (cameras, lights, climate, …); closes [#293](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/293) (ported from [#327](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/327)/[#328](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/328) by @Cyberhunter88)
- rooms: opt-in UPS block (`show_ups_in_rooms`) — one section per detected UPS (NUT/apcupsd platforms or "UPS"/"USV" in the device name) with battery gauge and role-sorted sensors (ported from [#327](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/327) by @Cyberhunter88)
- rooms: opt-in energy block (`show_energy_in_rooms`) — the area's power/energy/water/gas sensors as their own section (ported from [#327](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/327) by @Cyberhunter88)
- rooms: camera wrapper card with manual live toggle — room cameras start as stills and stream only after the play button; cameras without snapshot support (Aqara) start live automatically (ported from [#326](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/326) by @Cyberhunter88)
- navigation: pinned room tabs (`areas_display.nav_items`) — selected room views stay in the navigation even when room views render as subviews; pin button per area row in the editor (ported from [#333](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/333) by @Cyberhunter88)
- opt-in `hide_unavailable_entities` — generated cards/badges hide dynamically while their entity is `unavailable`/`unknown`, fully affected sections auto-hide, summary counts follow; custom cards/sections/views stay untouched (ported from [#325](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/325) by @Cyberhunter88)
- opt-in `dense_section_placement` — fill grid gaps in all generated sections views (ported from [#334](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/334) by @simatec)

## [1.4.0-beta.8] - 2026-07-05 (Pre-Release)
### Features
- security view: opt-in cameras (`show_cameras_in_security`) as lean still-image cards à la HA's security panel — one card per camera device with the preferred Reolink stream; the cameras heading deep-links to the camera view when enabled ([#336](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/336))
- security view: HA-style layout (`group_security_by_areas`, recommended) — all areas stacked and grouped by floors, area headings link to the room views, activity log pinned as a right-hand sidebar
- security view: 24h activity log (`show_security_activity`, default on) over security entities + persons — leading section in category mode (optional at the end via `security_activity_position`), sidebar in the HA-style layout; new `no_seclog` label excludes entities from the log while keeping them in the view
- security view: camera exclusion list (`hidden_cameras`) — hides cameras from the security AND camera views, room views unaffected; only cameras from dashboard-included areas are offered
- security view: filter parity with HA's security panel — `safety`/`tamper` sensors get their own category (surfaces e.g. Versatile Thermostat per-room safety states), `carbon_monoxide` joins smoke/gas
- **experimental** camera view (`show_camera_view`, `/cameras`): per camera device a live picture, spotlight tile (with brightness slider when supported), Reolink PTZ pad (detected via translation_key) and a recordings deep-link into the media browser; optional LLM Vision event timelines (`show_camera_events`, default off — the card re-fetches on every state change, see [llmvision-card#112](https://github.com/valentinfrlch/llmvision-card/issues/112)); cameras headings in room views link to the camera view when enabled
- weather: opt-in DWD Pollenflug card (`show_pollen_card`) below the weather card — live pollen load (today + tomorrow) from the HACS `dwd_pollenflug` integration, sensors auto-discovered, toggle only offered while the integration is installed

## [1.4.0-beta.7] - 2026-07-05 (Pre-Release)
### Features
- HA 2026.x alignment: registry staleness fix (views no longer serve stale entity/area data until hard-reload), strategy appears in HA's "new dashboard" dialog, `registryDependencies` declared, summary card removed from the card picker ([#329](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/329))
- rooms: opt-in vacuum & mower section (`show_vacuums_section_in_rooms`), `lawn_mower` entities now categorized in room views, cameras toggleable per room ([#330](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/330))

## [1.4.0-beta.6] - 2026-07-05 (Pre-Release)
### Features
- `lights_sort_by: name` sorts lights alphabetically instead of by last change — lights view, room views and nested groups (ported from [#250](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/250) by @TheDave94, refs [#168](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/168))

## [1.4.0-beta.5] - 2026-07-05 (Pre-Release)
### Features
- `show_battery_view`: keep the /batteries subview available even when the battery summary is hidden — for badges/links that deep-link to the page (closes [#315](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/315))

## [1.4.0-beta.4] - 2026-07-05 (Pre-Release)
### Features
- per-room custom sections: `areas_options.{areaId}.custom_sections[]` renders user-declared section blocks above or below the generated room sections (`position: top|bottom`), editable per area in the editor (closes [#222](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/222), [#210](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/210); per-area idea from [#298](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/298) by @Cyberhunter88)

## [1.4.0-beta.3] - 2026-07-05 (Pre-Release)
### Features
- `custom_sections`: user-declared overview sections without forking — key works in sections_order (drag & drop panel), as custom_cards target_section and in section_visibility rules; built-in collision guard, duplicate keys first-wins, auto-hide when empty; full editor panel with inline key/YAML validation (closes [#153](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/153); design from [#283](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/283) by @TheDave94)

## [1.4.0-beta.2] - 2026-07-04 (Pre-Release)
### Refactoring
- section registry as single source of truth for overview sections — adding a section no longer requires manual editor wiring; missing wiring is now a compile error. No user-visible changes ([#312](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/312))

### Documentation
- README overhaul: all v1.3.5/v1.4.0 features documented, full config reference with "since version" column, updated architecture numbers; refreshed HACS info.md; backfilled changelog

### Chores
- ci: ignore the new HACS license check — CC BY-NC-SA 4.0 is a deliberate license choice but not SPDX-detectable by GitHub's licensee (would block every PR)

## [1.4.0-beta.1] - 2026-07-04 (Pre-Release)
### Features
- six new opt-in overview sections: plants, agenda, todos, persons, vacuums, maintenance — all with auto-hide ([#310](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/310), ported from [#270](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/270))
- five opt-in live header badges: power, unavailable count, now playing, sun, updates ([#310](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/310), ported from [#271](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/271))
- battery view: area names, battery-notes filter, unavailable bucket configurable ([#310](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/310), ported from [#272](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/272))
- room views: cameras toggle, PM1 + soil-moisture badges, hide-unavailable option ([#310](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/310), ported from [#273](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/273))
- per-section and per-room conditional visibility, hidden section headings, security extra entities, water-leak sensors in security ([#310](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/310), ported from [#274](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/274))
- configurable weather entity + presentation modes, awning icons, covers grouped by floor ([#310](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/310), ported from [#275](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/275))
- configurable person badges, zone presence, search card variant, quick-lights row ([#310](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/310), ported from [#276](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/276))
- auto-detect humidifier, valve and water_heater entities in rooms ([#310](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/310), ported from [#279](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/279))
- editor: target_section dropdown derived from section meta map ([#309](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/309), ported from [#280](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/280))

### Tests
- vitest foundation: section-builder + entity-filter unit tests with snapshots ([#308](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/308), based on [#278](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/278))

## [1.3.5] - 2026-07-02
### Features
- room pins can render at the top of room views via `room_pins_first` ([#301](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/301), ported from [#191](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/191))
- Russian translation ([#301](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/301), ported from [#299](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/299), closes [#215](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/215))
- fans categorized under climate in room views ([#301](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/301), ported from [#202](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/202))
- storefront icons for awning cover groups ([#302](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/302), closes [#144](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/144))
- heat detectors in security view, summary count and room badges ([#302](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/302), closes [#151](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/151))
- window/door contact badge toggles wired up in the editor ([#302](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/302), ported from [#282](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/282))

### Bugfixes
- canonical order of area card controls across all areas ([#301](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/301), ported from [#249](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/249), closes [#201](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/201))
- areas section auto-hides when no areas are visible ([#302](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/302), ported from [#281](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/281))

### Chores
- release automation via GitHub Actions — `dist/` removed from the repo, HACS installs from release assets ([#303](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/303), closes [#190](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/190))
- translation lint in CI: JSON validity, duplicate keys, locale parity ([#301](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/301), ported from [#277](https://github.com/TheRealSimon42/simon42-dashboard-strategy/pull/277))

## [1.3.3] - 2026-04-10
### Features
- video tutorial links in editor for custom cards/badges/views [`333596a`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/333596aed40891e708d70efe5f930b9e7425a145)


## [1.3.2] - 2026-04-10
### Bugfixes
- show all door/window contact badges in room views ([#116](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/116)) [`87f5fde`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/87f5fdefd618962668ddb9178a159db179513071)

### Chores
- bump version to 1.3.2 [`ff6e661`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/ff6e661dbf4847d781ba5cb6c02881345e8f8e27)


## [1.3.1] - 2026-04-10
### Features
- configurable alert icons on area cards ([#114](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/114)) [`cdd5035`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/cdd5035b2455e6a009bf63e282a5e23fa65db5aa)
- smoke/gas detectors in security view and room badges ([#104](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/104)) [`fa1f4ba`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/fa1f4ba211cbe16312e269f6fb519c7bd532e8ee)

### Bugfixes
- use absolute URLs for images so they render in HACS [`fb8c7a3`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/fb8c7a3518ebeca96748f91d61c0796bb1a58d0d)

### Chores
- release v1.3.1 [`32c2120`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/32c2120b1ec9caca7ac877ff403006eb80bf781d)

### Documentation
- clarify setup steps and raw editor exit flow ([#100](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/100)) [`7bd36de`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/7bd36deb9032689a1b00d1b534289e265e6774ed)


## [1.3.0] - 2026-04-09
### Features
- add Aqara camera support in room views [`4d9b758`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/4d9b7580f152f0187da119237e0439349b456ad6)
- make clock and summary cards individually toggleable [`4276063`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/42760633d642deb6561381817cf62f72a747d475)
- add option to use HA native area sorting [`e240994`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/e240994af4a2a435a03aec43f8da8d51b0fb61b8)
- group lights by floor with per-floor batch actions [`f44bbfe`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/f44bbfe6192b08d3ee6850e3c28cfc4291628373)
- add climate summary card and climate view strategy [`4bb3b38`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/4bb3b38a835268f29d62d3bcf13ea2f6819f4b2a)
- configurable battery thresholds in editor [`7b7733b`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/7b7733b6009dfe2df89916b259b8ea73f9fd1a28)
- batch light on/off badges in room views [`cc31dd7`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/cc31dd705cfaa3acfaae65b0be4697076b1df4fd)
- custom cards, editor improvements, README overhaul [`99ee156`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/99ee1562a0449ee6bb2b2b7b5be13288f3d85be3)
- show automations and scripts in room views [`24c9ed0`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/24c9ed0f8a7d130e0ddd3d10bde9f2066920b2e2)
- partially open covers group in covers view [`716f012`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/716f012559a942705dda71b7b3b6f7cc70003471)
- separate awnings from covers with own group and labels [`ed1baa8`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/ed1baa8c22cfddad4a1be6912216c4ac34fa3a52)
- custom badges in overview header via YAML [`e77c9ea`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/e77c9ea69608244d6485c68b986e15d17b169b50)
- window/door contact badges and absolute humidity in room views [`89f0d5d`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/89f0d5d74a809fbed1c9561528c2476ac426578a)
- configurable state_content for favorites and room pins [`7c64bee`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/7c64bee6a0e9a651e954eb14d46688c05ae13a24)
- add i18n support with German and English translations [`9c313a2`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/9c313a2b861d2a78273de3d708b67a78d62ea00b)
- optional switch controls on area cards [`d82743c`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/d82743c006e216a7bf540073fc75583e45290df8)

### Bugfixes
- hide overview heading when clock and alarm are both off [`a9ad523`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/a9ad5231d04f9464ecbbd504ba33cfdbb685bbee)
- skip overview section entirely when all cards are disabled [`102e573`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/102e573587cc604d00ca5f041565fa824ef3efad)
- set area cards to full column width for consistent sizing [`bc35e44`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/bc35e44aae3c6bc2982446b776ce46f4a67521f3)
- add content hashes to chunk filenames for cache busting [`470e7cd`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/470e7cd1974ace29649cc904113394bd0386e79c)
- skip non-percentage battery sensors in threshold comparison [`bfa1bb3`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/bfa1bb379bb4d73b7436c4075eb8a6b51de45f60)
- hide utility views when their summary is disabled [`fce50b6`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/fce50b604e779f22f5c41123ad25ffd990a53505)
- respect HA floor order for area and light grouping [`39b35a7`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/39b35a7b187ec9773854fef503bc0527d9527b38)
- treat unavailable/unknown battery sensors as critical [`b6c28b9`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/b6c28b9fd959ed6980efec889d2ad349416d61c5)
- only show area-assigned temp/humidity badges in room views [`628c460`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/628c460c88d14409136fcde1df0fe69d8ba7a47c)
- add warning text for switch toggle, fix JSON escape [`2c9a47c`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/2c9a47ce587a639b48a26e21cc24fde3a68d4b13)

### Chores
- add Prettier, EditorConfig, HACS validation workflow [`81f6228`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/81f622822b3b61db52ade59392038c14b2d91372)
- add pull request template with test checklist [`1506bfb`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/1506bfbede09ea5526dbf1cbdd6f505891c59c1b)
- add ESLint with TypeScript support, fix all findings [`3f1c8b1`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/3f1c8b11c16bb720eb4344220126f5d53bf07d38)
- update editor bundle after ESLint fixes [`0e1952b`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/0e1952b5c5f9099c7402dc1701a3180e310c9f7d)
- update dist bundles for v1.3.0-beta.1 [`82cc486`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/82cc486f0c6062f2755660d076919b9fd8d71bf9)
- add .DS_Store to .gitignore [`795d102`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/795d102b1619c3b90e3b0b84a3ba5a6d851e8061)
- add issue templates for bug reports and feature requests [`9976354`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/997635422f577ec6e06213c75f0730148dcc9708)
- disable blank issues, require template selection [`9158b61`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/9158b617a592df4cf169e70156e102bfd3a2de07)
- release v1.3.0 [`c64195c`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/c64195c32de310a5beee0fe9ccde3b172a0cb075)

### Documentation
- add video thumbnail to README, update chunk sizes [`fd7e921`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/fd7e92187614d3c811e93aa101c37e3e860a117f)
- add CLAUDE.md to repository [`1149188`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/1149188f1fd8926a4666ae66b85a8b1b7864ba8c)
- add prerequisites section with setup guidance [`7897167`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/7897167751abecf8b867bd34452acb678f045692)
- add no_dboard label screenshot to prerequisites [`2ea6760`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/2ea6760d7ed7cf31c766b7bb0a37c690289ee6e5)
- use proper umlauts, expand entity visibility guidance [`b02ae22`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/b02ae2250a9b8ca03f186d77b2639659b30b070d)
- use proper umlauts, expand entity visibility guidance [`d703a14`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/d703a143aa2f234c2e870b014cfe9064c85c5e7c)
- fix label name from no_dboard to no-dboard [`897eb11`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/897eb112e660d48f667cac950dab6c726d09ea85)
- explain temperature/humidity sensor assignment for area cards [`0ff8045`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/0ff80451eba03adc7a9d9922b50fd8426c6c9b0a)
- add partially open covers, automations/scripts to README [`1ab1763`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/1ab176344351fc87ecf5def765f3338fc319b620)
- add HACS migration troubleshooting guide [`bee32d2`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/bee32d21fce1ec9323690b2a94cf0ac3719cf14c)
- add i18n section to README and update chunk sizes [`780580a`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/780580a1053e942a526b316ac1b15f07307a5536)
- update CLAUDE.md — add i18n to completed, remove resolved bug [#20](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/20) [`2b4ac81`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/2b4ac81df77f84432175d667dfd9147b066783a4)

### 

(two separate toggles, default off)
- Auto-detect absolute humidity sensors (g/m³) as blue badges

in room views (Thermal Comfort integration support)
- README updated with new options

with configurable heading and icon
- Editor: reorganize sections with visual separators (Übersicht,

Bereiche & Räume, Erweiterte Funktionen), group battery options

under battery summary checkbox
- README: complete rewrite with all features documented, GIF

animations for key workflows, troubleshooting section,

collapsible architecture section, full config reference table
- Version bump to v1.3.0-beta.9


## [1.2.0] - 2026-04-08
### Features
- custom views with YAML editor support [`7061216`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/7061216ab760193e22683602cd98b8df988fa4fd)
- add performance debug logging via ?s42_debug=true query parameter [`cbb3892`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/cbb3892ed05f35ff511ce91db8240b3b50810d38)
- show location state on person badges [`2c87989`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/2c87989edf88b4319ee5117d93d0cb43c3a77376)

### Chores
- bump version to v1.2.0-beta.2 [`29843cb`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/29843cb6e6d576d3f07a11494628d9e6caac0cbb)
- rebuild production bundle [`c5e581f`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/c5e581fa715365791d5a437857a319bd83add640)
- bump version to v1.2.0 [`72a7d84`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/72a7d84979ad08a9f19c6384decde4e9a68bdcee)

### Documentation
- add js-yaml credit to README [`4fd3920`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/4fd39203c4149127b46480bdfab9e583092f42a1)
- add Claude as co-author in credits [`9160fb6`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/9160fb672ecefc27886ac4fb7d4c5d5788c4ca19)
- streamline README from ~840 to ~140 lines [`3be08b6`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/3be08b695f5a5975af75366054c09188eb8f058d)
- document performance-critical area-card patterns in README [`216369b`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/216369be9fc2d2082391836bfdeacb40d9569b6e)


## [1.1.0] - 2026-04-06
### Features
- add option to hide covers summary card [`2407061`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/2407061e62a1ee92f1eeaf2f085a75825af9aee3)
- add room pins feature to display custom entities in assigned rooms [`7a1977b`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/7a1977b689f157bbced2e7caf90dfcebc7dc5de8)
- add weather card toggle in editor [`f5a2da6`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/f5a2da695e8355dd6bdd5e03cce673b2fa2d761c)
- split subviews option into separate summary and room view controls [`2fc6a80`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/2fc6a807f1282fb72a64cc4f11f78a7c439cebe3)
- support binary_sensor battery entities with deduplication [`033cc50`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/033cc502ac15dc9491eb2399c5dc4342a0ac6902)
- add option to hide mobile app batteries from dashboard [`f17a3e3`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/f17a3e3aa3ada0f8eaa2d60903a976d349866601)
- show locks in room views with editor toggle ([#61](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/61)) [`2487706`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/248770612a73eecd5c6ae8e4e2307d8e75b4f6df)

### Bugfixes
- improve battery sensor detection and filtering consistency [`7bfed69`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/7bfed692af7ea6d3728881ebe2fa39ef106488fa)
- add missing domain extraction in room view strategy [`f2aea16`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/f2aea1604134fed6154684b23420fc33181fd4d2)
- summary card entity filtering now matches group card logic [`3fd0e64`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/3fd0e645bedca9941e649a84dc68c4710749e9f0)
- exclude door/garage covers from covers summary count [`c55f57c`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/c55f57c83d9901dec9f3f629b3d7dd7d24cc8ffa)
- show motion/occupancy badges in room view ([#62](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues/62)) [`a2023c8`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/a2023c8e0c5815854578f70bfd9da11c86b9fc77)

### Documentation
- add smart sensor selection info to room view features [`d662483`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/d662483ac07433062f22dc6f7211ed82e3bc96ef)
- add room pins feature to README [`d6fe04c`](https://github.com/TheRealSimon42/simon42-dashboard-strategy/commit/d6fe04c26d94fbd855f15af37ba7c51580929c6c)


## [1.0.2] - 2025-10-31

## [1.0.1] - 2025-10-29

## [1.0.0] - 2025-10-15

[1.3.3]: https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.3.2...v1.3.3
[1.3.2]: https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.3.1...v1.3.2
[1.3.1]: https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.0.2...v1.1.0
[1.0.2]: https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/TheRealSimon42/simon42-dashboard-strategy/compare/v1.0.0...v1.0.1
[0.1]: https://github.com/TheRealSimon42/simon42-dashboard-strategy/releases/tag/0.1
