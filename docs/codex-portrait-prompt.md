# Codex 任务：手绘风格的导师画像（墨线 + 金箔）

**用法：** 把下面分隔线以下的全部内容粘贴给 Codex。Codex 会用图像模型（image2 / gpt-image）照参考图的风格，
根据导师原图画一张画像，再运行项目里的脚本拆出首页动画需要的两个图层。完成后刷新网站，首页和"简介"部分会自动换成新画像。

需要的三张输入图已经放在项目里：

| 文件 | 作用 |
|---|---|
| `docs/portrait-refs/advisor-photo.jpg` | 导师原图：长相以它为准 |
| `docs/portrait-refs/style-ref-1.png` | 风格参考 1 |
| `docs/portrait-refs/style-ref-2.png` | 风格参考 2 |

---

You are working in a static website project. Create a hand-drawn-looking portrait of a professor in the style of
the ink-and-gold-leaf portraits made for Nobel Prize laureates, then split it into layers with the project's script.

## Inputs (all inside the project)
- `docs/portrait-refs/advisor-photo.jpg`: **the person to draw.** Her likeness must come from this image only.
- `docs/portrait-refs/style-ref-1.png` and `docs/portrait-refs/style-ref-2.png`: **style references only.** Copy
  the drawing technique, never the faces, and **do not copy the small monogram signature in their corners.**

## Step 1: generate the image
Use the image model in edit mode with all three images as input images (advisor photo first). Settings:
size **1024 × 1536** (portrait), quality **high**, opaque background, PNG.
Save the result as **`img/portrait/nobel-drawn.png`**.

Prompt for the image model:

> Hand-drawn editorial portrait of the woman in the first image, in exactly the style of the second and third images:
> confident black brush-ink line drawing on flat, warm cream paper (#f3ede1), with areas of real **metallic gold leaf**
> laid into the shadows. Bust portrait, front view, the same friendly open smile showing her upper teeth as in the photo.
>
> **Likeness (keep all of these from the first image):** round, soft face shape; dark hair pulled back smoothly from the
> forehead with a centre-left parting, tied in a low ponytail that falls over her right shoulder (the left side of the
> picture), a few loose strands by the ears; gentle almond eyes with crinkles from smiling; small rounded nose; full
> cheeks; a small mole on the forehead just left of centre and a small mole on her right cheek (left side of the
> picture); plain crew-neck sweater. Do not make her look older or thinner than in the photo. No glasses, no jewellery.
>
> **Ink:** loose, expressive brush strokes of varying width, like the references. The hair is built from bold black
> strokes with paper showing between them. Draw the facial features with clean, deliberate lines: eyebrows, eyelids,
> lashes, irises, **a clearly drawn nose (the bridge on one side, the rounded tip and both nostrils)**, smile lines and
> lips. Outline the jaw, ears, neck and the sweater with a few fluid lines; the sweater itself stays unpainted paper,
> with only its outline, neckline and the ribbed collar suggested by lines.
>
> **Gold leaf:** flat, shiny gold leaf with crisp edges, used sparingly as in the references: on the shadow side of the
> face and along the jaw, under the chin and on the neck, a little in the eye sockets, the irises and the lips. Leave
> the forehead centre, nose, cheeks and chin mostly as bare paper so the face reads light and natural. Roughly 15–20 %
> of the face area is gold, never the whole face. No yellow wash, no gradients, no airbrushed shading, no other colours.
>
> **Composition:** head and shoulders centred, the top of the hair about 6 % below the top edge, the head taking up the
> upper two-thirds, the shoulders running off the bottom edge. Plain cream background with no border, frame, texture
> blotches, shadow, text, letters, signature, monogram or watermark.

Check the result before moving on. Regenerate if any of these is wrong:
- it does not look like the woman in the photo, or her smile, ponytail or moles are missing;
- the gold covers most of the face, or any colour other than black ink, gold and cream appears;
- there is any text, monogram, signature, frame or border;
- the nose is not clearly drawn.

## Step 2: split into layers
Run:

```
python scripts/split_portrait_layers.py img/portrait/nobel-drawn.png
```

This overwrites `img/portrait/nobel.png`, `img/portrait/nobel-ink.png` and `img/portrait/nobel-gold.png`
(990 × 1100, aligned). Open the three files and confirm that:
- `nobel-ink.png` contains only the black lines on a transparent background;
- `nobel-gold.png` contains only the gold leaf on a transparent background.

If the gold layer picks up skin-coloured paper or misses gold areas, tell me which. Do not edit the script yourself.

## Rules
- Do not modify any other file in the project.
- Keep `img/portrait/nobel-drawn.png` (the original drawing) in place.
