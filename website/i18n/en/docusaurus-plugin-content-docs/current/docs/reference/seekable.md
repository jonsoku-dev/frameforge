# Seeking adapter (`Seekable`, `useSeekable`) {#시킹-어댑터-seekable-useseekable}

It is used only when existing animation code or libraries are run deterministically, frame by frame. New movements are created with the React frame function, which computes at `useCurrentFrame()` as we do now. Adapters simply stop other people's clocks and move them to a set time each frame, making them harder to read than frame functions and not connected to studio variables.

## How to write {#쓰는-법}

```tsx
import {Seekable} from 'frameforge';

const keyframes = [{transform: 'translateX(0px)', opacity: 0}, {transform: 'translateX(200px)', opacity: 1}];

<Seekable animate={el => el.animate(keyframes, {duration: 1000, fill: 'both'})} style={{width: 60, height: 60}} />
```

- `<Seekable animate loop? style? children?>` draws one div, and `animate(div)` is called once when mounting. The returned Web Animations animation is stopped and moved to `currentTime = frame / fps * 1000`(ms). If it passes the end, it stays in the last state, and if it reaches `loop`, it returns to the beginning. You must give `fill: 'both'` to see the keyframe value before and after 0.
- `useSeekable(ref, factory, deps = [], loop = false)` does the same thing to any element. `factory(element)` returns a Web Animations animation or adapter `{duration, seek(frame), destroy?(), ready?}`. `duration` in the adapter is the work frame unit, and `seek` receives the value of consecutive frames within \[0, duration\] (if `loop`, it is the remainder divided by duration). We create it once per element (and when `deps` changes), and seek it synchronously before the image is painted in the layout effect every frame. When unmounting, the adapter is `destroy()` and the animation is `cancel()`.
- In render mode, frames are captured with `delayRender` until the first `ready` (`animation.ready` in Web Animations, or Promise in adapters, if present) is completed. Even if you fail, the frame is released.
- Pure functions: `seekableFrame(frame, fps, durationMs, loop)` converts frames to ms, `seekTarget(source, frame, fps, loop)` returns `currentTime` of frames or animation to give to the adapter. `applySeek` applies that value. `tests/seekable.test.tsx` checks for calculations, server markup, fake adapter seeking, and Lint fixtures.

## lint {#린트}

`npm run lint:video` still catches CSS `animation:`, `transition:`, and `@keyframes` as errors. The keyframe passed by `el.animate(...)` is not captured because it moves by frame, not the browser clock (`tests/fixtures/seekable/` passes cleanly).

Results of execution on 2026-10-24. `tests/fixtures/seekable` On a 320×180 sheet (frames 0, 15, 30, 45), the rectangle is transparent at 0, moved halfway through at 15, translucent, and stays opaque at the end positions at 30 and 45.
