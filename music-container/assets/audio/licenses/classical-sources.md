# クラシックBGM試作：出典・確認状況
 
公開試聴版のBGMは、下記試作WAVから音質を変えずFLACへ圧縮したものです。効果音はWAV。

| ファイル名（同梱はWAV） | 原曲・作曲者 | 時代・用途 | 歴史資料 |
|---|---|---|---|
| mozart-k525 | アイネ・クライネ・ナハトムジーク K.525 第1楽章、W. A. モーツァルト（1791年没） | 1787年・古典派。弦楽合奏の明るい主題。タイトル | [自筆譜（1787年、IMSLP #562645、Public Domain 表示）](https://imslp.org/wiki/Eine_kleine_Nachtmusik,_K.525_(Mozart,_Wolfgang_Amadeus))、[モーツァルテウム作品目録](https://kv.mozarteum.at/en/work/eine-kleine-nachtmusik-a-little-night-music-6049) |
| vivaldi-rv269 | 《四季》「春」RV 269 第1楽章、A. ヴィヴァルディ（1741年没） | 1725年出版・バロック。春の情景を描く協奏曲。通常移動 | [Le Cène 初版ヴァイオリン・パート（1725年、IMSLP #310699、Public Domain 表示）](https://imslp.org/wiki/Violin_Concerto_in_E_major,_RV_269_(Vivaldi,_Antonio)) |
| beethoven-ode | 交響曲第9番 Op.125 第4楽章「歓喜の歌」主題、L. van ベートーヴェン（1827年没） | 1824年初演・古典派からロマン派への時期。終楽章の合唱主題。決算・達成 | [Schott 初版（1826年、IMSLP #46254、Public Domain 表示）](https://imslp.org/wiki/Symphony_No.9,_Op.125_(Beethoven,_Ludwig_van)) |

## 原曲と素材の区別
- 日本の原曲の著作財産権は、上記3人の没年から見て、死後70年および戦時加算を考慮しても満了。[文化庁：保護期間の延長に関するQ&A](https://www.bunka.go.jp/seisaku/chosakuken/hokaisei/kantaiheiyo_chosakuken/1411890.html)、[e-Gov 著作権法](https://laws.e-gov.go.jp/law/345AC0000000048)参照。IMSLPの表示だけで日本での判断は行っていない。
- この音源は、原曲の主題を手入力し、一部を短縮・反復して伴奏・つなぎを独自に付けた試作編曲。歴史資料の版情報と権利表示は確認済みだが、すべての音符について版面との照合は未了。原譜どおりの収録・全曲再現とは表示しない。
- 波形は同梱スクリプトの加算合成のみ。第三者の演奏・録音・MIDI・サウンドフォント・現代編曲・楽譜画像・歌詞は同梱・使用していない。NumPyは開発・レンダリング時のみ使用。追加の音源素材ライセンスはない。
- ハチャトゥリアン「剣の舞」は今回の制作・公開対象外。その他の候補はこの資料で版・素材まで確認したものではない。

## 自動検証
- 22.05 kHz、モノラル、PCM 16 bit。タイトル 43.64 秒／移動 46.45 秒／達成 35.56 秒。WAV 約 5.54 MB 合計、試作時の比較用48 kbps MP3 合計約756 KB（10進、ZIP外）。
- ピークはいずれも約 −12.04 dBFS、RMS は順に −20.50／−20.04／−20.37 dBFS。WAVサンプルの開始・終端はいずれも0。これは境界の波形段差がないことの確認で、音楽的なつながり・聞こえ方・iPad実機再生を保証しない。
- ブラウザー内でループさせる場合はWAVをAudioBufferとしてデコードし、サンプル単位で接続する。MP3を単純なHTMLループで再生すると機種やデコーダーによって無音が入る可能性があるため、MP3は個別試聴向け。
