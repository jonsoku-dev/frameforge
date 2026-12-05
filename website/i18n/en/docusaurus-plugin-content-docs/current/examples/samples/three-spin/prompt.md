# three-spin (10 seconds, 1920×1080, 30 fps, 300 frames) {#three-spin-10초-19201080-30-fps-300프레임}

Purpose: A sample to demonstrate that `ThreeCanvas`(three + @react-three/fiber adapter) runs deterministically in the renderer. Identifier of the virtual studio “Angular Gyeol Studio”. Brands are virtual.

| frame | scene | filling the screen |
| --- | --- | --- |
| 0–60 | Jewels rise from the dark | Low poly gems (ink outline, cotton lines) |
| 60–240 | Jewel rotates under lights, camera pushes | Gems and Titles |
| 240–300 | Title/Tagline, Stop | title |

Palette: ink `#0B1220`, paper `#E2E8F0`, accent `#38BDF8`. Font: Black Han Sans, Noto Sans KR. Sound: `audio.json` mood tech, one motion probe on camera scale. motionSounds in the render log: one land@8 (whoosh does not fire). Verification: Render twice for 60 frames PSNR inf (same), successive frames are all different (with motion). Confirmed only on Metal GPU.
