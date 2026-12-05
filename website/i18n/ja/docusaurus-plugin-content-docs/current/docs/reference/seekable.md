# シーキングアダプタ(`Seekable`、`useSeekable`) {#시킹-어댑터-seekable-useseekable}

既にあるアニメーションコードやライブラリをフレームに合わせて決定的に回すときのみ書き込みます。新しい動きは、今のように`useCurrentFrame()`で計算されるReactフレーム関数になります。アダプタは他の時計を止めてフレームごとに決められた時刻に移動するだけなので、フレーム関数より読みにくくスタジオ変数とも繋がりません。

## 書き方 {#쓰는-법}

```tsx
import {Seekable} from 'frameforge';

const keyframes = [{transform: 'translateX(0px)', opacity: 0}, {transform: 'translateX(200px)', opacity: 1}];

<Seekable animate={el => el.animate(keyframes, {duration: 1000, fill: 'both'})} style={{width: 60, height: 60}} />
```

- `<Seekable animate loop? style? children?>`はdiv一つを描き、マウント時に`animate(div)`を一度呼びます。返された Web Animations アニメーションは停止したまま `currentTime = frame / fps * 1000`(ms) に移動されます。終わりを越えると最後の状態に留まり、`loop`なら初めて戻ります。 `fill: 'both'`を与えなければ0前と終了後にもキーフレーム値が見えます。
- `useSeekable(ref, factory, deps = [], loop = false)`は同じことをあらゆる要素にします。 `factory(element)`はWebアニメーションアニメーションまたはアダプター`{duration, seek(frame), destroy?(), ready?}`を返します。アダプタの`duration`は作品フレーム単位で、`seek`は\[0、duration\]内の連続フレーム値を受け取ります（`loop`であればdurationで割った残り）。要素ごとに1回（そして`deps`が変わったとき）作成し、フレームごとのレイアウト効果で絵が塗られる前に同期でシーキングします。アンマウント時にアダプタは`destroy()`、アニメーションは`cancel()`します。
- レンダーモードでは、最初の`ready`（Web Animationsの`animation.ready`、アダプタがあればそのPromise）が終わるまで`delayRender`でフレームをキャッチします。失敗してもフレームは解けます。
- 純粋関数：`seekableFrame(frame, fps, durationMs, loop)`はフレームをmsに置き換え、`seekTarget(source, frame, fps, loop)`はアダプタに行フレームまたはアニメーションの`currentTime`を返します。 `applySeek`がその値を適用します。 `tests/seekable.test.tsx`が計算、サーバーマークアップ、偽アダプターシーキング、リントフィクスチャを調べます。

## リント {#린트}

`npm run lint:video`は今のようにCSS`animation:`、`transition:`、`@keyframes`をエラーとします。 `el.animate(...)`に渡すキーフレームはブラウザ時計ではなくフレームで動くのでつかまえません（`tests/fixtures/seekable/`が綺麗に通過）。

2026-10-24 実行結果。 `tests/fixtures/seekable`320×180シート（フレーム0、15、30、45）では、四角形は0から透明、15から半分移動し、半透明、30と45で終了位置に不透明に留まります。
