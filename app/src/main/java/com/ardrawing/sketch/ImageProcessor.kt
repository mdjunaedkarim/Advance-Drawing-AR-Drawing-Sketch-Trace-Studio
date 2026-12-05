package com.ardrawing.sketch

import android.graphics.Bitmap
import android.graphics.Color
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.segmentation.Segmentation
import com.google.mlkit.vision.segmentation.selfie.SelfieSegmenterOptions
import org.opencv.android.Utils
import org.opencv.core.CvType
import org.opencv.core.Mat
import org.opencv.core.Rect
import org.opencv.imgproc.Imgproc
import java.util.concurrent.Executors
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sqrt

object ImageProcessor {
    private val worker = Executors.newSingleThreadExecutor()

    private val segmenter by lazy {
        val opts = SelfieSegmenterOptions.Builder()
            .setDetectorMode(SelfieSegmenterOptions.SINGLE_IMAGE_MODE)
            .build()
        Segmentation.getClient(opts)
    }

    /**
     * Smart auto background removal that NEVER erases black sketch lines, pencil strokes,
     * dark hair/clothing, or black text:
     * 1. If already cut out (transparent background), only cleans faint white edge halos while protecting ink.
     * 2. If white/cream/shadowed paper or line-art drawing (even with dark borders), uses local adaptive
     *    paper extraction that keeps 100% of dark ink, thin outlines, and colored artwork intact.
     * 3. If solid non-black studio backdrop, uses border-connected flood fill so interior details stay untouched.
     * 4. Only uses ML Kit Selfie Segmentation / GrabCut on genuinely colorful real-world photos.
     */
    fun removeBackgroundAsync(src: Bitmap, onDone: (Bitmap) -> Unit) {
        worker.execute {
            val out = try {
                val stats = analyzeImageStats(src)
                val border = analyzeBorder(src)

                when {
                    // Already has transparent background: gently clean white paper specks without eroding lines
                    stats.transparentRatio >= 0.22f -> {
                        cleanRemainingPaperHalo(src)
                    }
                    // Line art, sketches, manga, documents, or light/shadowed paper drawings
                    border.isLightPaper || isLikelySketchOrDocument(stats) -> {
                        val bgR = if (border.isLightPaper) border.r else stats.paperLum
                        val bgG = if (border.isLightPaper) border.g else stats.paperLum
                        val bgB = if (border.isLightPaper) border.b else stats.paperLum
                        extractInkAndArtSafe(
                            src = src,
                            bgR = bgR,
                            bgG = bgG,
                            bgB = bgB,
                            sensitivity = 40,
                            preserveColors = true
                        )
                    }
                    // Solid colored studio backdrop (never flood-remove pure black borders on drawings)
                    border.uniformity >= 0.55f && border.lum >= 55 -> {
                        removeBorderFloodFill(src, Color.rgb(border.r, border.g, border.b), tolerance = 34)
                    }
                    // Real-world colorful photos (portraits/objects): try Selfie Segmentation -> GrabCut -> border flood
                    stats.vividRatio >= 0.08f -> {
                        removeWithSelfieSegmentation(src)
                            ?: removeWithGrabCut(src)
                            ?: removeBorderFloodFill(src, Color.rgb(border.r, border.g, border.b), tolerance = 30)
                    }
                    // Monochrome / low-color non-uniform image: safe adaptive ink extraction
                    else -> {
                        extractInkAndArtSafe(
                            src = src,
                            bgR = stats.paperLum,
                            bgG = stats.paperLum,
                            bgB = stats.paperLum,
                            sensitivity = 38,
                            preserveColors = true
                        )
                    }
                }
            } catch (_: Throwable) {
                try {
                    val border = analyzeBorder(src)
                    if (border.lum >= 120) {
                        extractInkAndArtSafe(src, border.r, border.g, border.b, sensitivity = 38, preserveColors = true)
                    } else {
                        src
                    }
                } catch (_: Throwable) {
                    src
                }
            }
            onDone(out)
        }
    }

    /**
     * Ultra-crisp ink & line extraction: removes white, off-white, and shadowed paper cleanly
     * while strictly protecting 100% of black lines, pencil strokes, and black text.
     */
    fun extractInkLinesAsync(src: Bitmap, sensitivity: Int = 46, onDone: (Bitmap) -> Unit) {
        worker.execute {
            val out = try {
                val stats = analyzeImageStats(src)
                val border = analyzeBorder(src)
                val bgR = if (border.isLightPaper) border.r else stats.paperLum
                val bgG = if (border.isLightPaper) border.g else stats.paperLum
                val bgB = if (border.isLightPaper) border.b else stats.paperLum
                extractInkAndArtSafe(src, bgR, bgG, bgB, sensitivity, preserveColors = false)
            } catch (_: Throwable) {
                src
            }
            onDone(out)
        }
    }

    /**
     * Removes any user-picked color across the image using perceptual Redmean color distance
     * and smooth anti-aliased edge feathering. Protects deep black ink when removing light paper.
     */
    fun removePickedColorAsync(src: Bitmap, targetColor: Int, tolerance: Int, onDone: (Bitmap) -> Unit) {
        worker.execute {
            val out = try {
                removeColorPerceptual(src, targetColor, tolerance)
            } catch (_: Throwable) {
                src
            }
            onDone(out)
        }
    }

    private data class ImageStats(
        val transparentRatio: Float,
        val vividRatio: Float,
        val lightRatio: Float,
        val darkRatio: Float,
        val paperLum: Int
    )

    private fun analyzeImageStats(src: Bitmap): ImageStats {
        val w = src.width
        val h = src.height
        val stepX = (w / 48).coerceAtLeast(1)
        val stepY = (h / 48).coerceAtLeast(1)
        val hist = IntArray(256)
        var total = 0
        var transparent = 0
        var opaque = 0
        var vivid = 0
        var light = 0
        var dark = 0

        var y = 0
        while (y < h) {
            var x = 0
            while (x < w) {
                val c = src.getPixel(x, y)
                val a = Color.alpha(c)
                total++
                if (a < 30) {
                    transparent++
                } else {
                    opaque++
                    val r = Color.red(c)
                    val g = Color.green(c)
                    val b = Color.blue(c)
                    val lum = ((r * 299 + g * 587 + b * 114) / 1000).coerceIn(0, 255)
                    val sat = max(r, max(g, b)) - min(r, min(g, b))
                    hist[lum]++
                    if (sat > 32 && lum < 236) vivid++
                    if (lum >= 185 && sat <= 36) light++
                    if (lum <= 115) dark++
                }
                x += stepX
            }
            y += stepY
        }

        if (total == 0) return ImageStats(0f, 0f, 1f, 0f, 255)
        val opaqueDenom = opaque.coerceAtLeast(1)

        // 88th percentile luminance of opaque pixels = realistic paper brightness (works even under shadows)
        var paperLum = 248
        if (opaque > 0) {
            val targetRank = (opaque * 0.88f).toInt().coerceAtLeast(1)
            var acc = 0
            for (l in 0..255) {
                acc += hist[l]
                if (acc >= targetRank) {
                    paperLum = l.coerceIn(175, 255)
                    break
                }
            }
        }

        return ImageStats(
            transparentRatio = transparent.toFloat() / total,
            vividRatio = vivid.toFloat() / opaqueDenom,
            lightRatio = light.toFloat() / opaqueDenom,
            darkRatio = dark.toFloat() / opaqueDenom,
            paperLum = paperLum
        )
    }

    private fun isLikelySketchOrDocument(stats: ImageStats): Boolean {
        return stats.lightRatio >= 0.34f && stats.vividRatio < 0.16f
    }

    private data class BorderInfo(
        val r: Int,
        val g: Int,
        val b: Int,
        val lum: Int,
        val uniformity: Float,
        val isLightPaper: Boolean
    )

    private fun analyzeBorder(src: Bitmap): BorderInfo {
        val w = src.width
        val h = src.height
        val samples = ArrayList<Int>(160)
        val stepX = (w / 40).coerceAtLeast(1)
        val stepY = (h / 40).coerceAtLeast(1)
        val padX = (w * 0.02f).toInt().coerceAtMost(4)
        val padY = (h * 0.02f).toInt().coerceAtMost(4)

        for (x in 0 until w step stepX) {
            samples.add(src.getPixel(x, padY.coerceAtMost(h - 1)))
            samples.add(src.getPixel(x, (h - 1 - padY).coerceAtLeast(0)))
        }
        for (y in 0 until h step stepY) {
            samples.add(src.getPixel(padX.coerceAtMost(w - 1), y))
            samples.add(src.getPixel((w - 1 - padX).coerceAtLeast(0), y))
        }

        if (samples.isEmpty()) return BorderInfo(255, 255, 255, 255, 1f, true)

        val buckets = HashMap<Int, MutableList<Int>>()
        for (c in samples) {
            if (Color.alpha(c) < 30) continue
            val key = ((Color.red(c) shr 4) shl 8) or ((Color.green(c) shr 4) shl 4) or (Color.blue(c) shr 4)
            buckets.getOrPut(key) { ArrayList() }.add(c)
        }
        if (buckets.isEmpty()) return BorderInfo(255, 255, 255, 255, 1f, true)

        val topBucket = buckets.values.maxByOrNull { it.size } ?: samples
        var sumR = 0L
        var sumG = 0L
        var sumB = 0L
        for (c in topBucket) {
            sumR += Color.red(c)
            sumG += Color.green(c)
            sumB += Color.blue(c)
        }
        val cnt = topBucket.size.coerceAtLeast(1)
        val r = (sumR / cnt).toInt()
        val g = (sumG / cnt).toInt()
        val b = (sumB / cnt).toInt()

        var matchCount = 0
        var opaqueCount = 0
        for (c in samples) {
            if (Color.alpha(c) < 30) continue
            opaqueCount++
            if (perceptualDist(Color.red(c), Color.green(c), Color.blue(c), r, g, b) < 75f) {
                matchCount++
            }
        }
        val uniformity = if (opaqueCount > 0) matchCount.toFloat() / opaqueCount else 0f
        val lum = (r * 299 + g * 587 + b * 114) / 1000
        val sat = maxOf(r, g, b) - minOf(r, g, b)
        val isLightPaper = lum > 165 && sat < 48 && uniformity >= 0.40f
        return BorderInfo(r, g, b, lum, uniformity, isLightPaper)
    }

    /**
     * Gentle halo cleanup for bitmaps that already have a transparent background.
     * Strictly protects all ink/lines/artwork pixels so repeated taps never erase lines.
     */
    private fun cleanRemainingPaperHalo(src: Bitmap): Bitmap {
        val w = src.width
        val h = src.height
        val px = IntArray(w * h)
        src.getPixels(px, 0, w, 0, 0, w, h)
        for (i in px.indices) {
            val c = px[i]
            val a = Color.alpha(c)
            if (a == 0) continue
            val r = Color.red(c)
            val g = Color.green(c)
            val b = Color.blue(c)
            val lum = (r * 299 + g * 587 + b * 114) / 1000
            val sat = max(r, max(g, b)) - min(r, min(g, b))
            if (lum >= 238 && sat <= 20) {
                px[i] = Color.TRANSPARENT
            } else if (lum >= 218 && sat <= 20) {
                val keep = ((238 - lum) / 20f).coerceIn(0f, 1f)
                val newA = (a * keep).toInt().coerceIn(0, 255)
                px[i] = (newA shl 24) or (c and 0x00FFFFFF)
            }
        }
        return Bitmap.createBitmap(px, w, h, Bitmap.Config.ARGB_8888)
    }

    /**
     * Adaptive paper background remover that protects 100% of black ink, dark pencil lines,
     * fine outlines, and black text — even under uneven lighting or warm/cool paper tint.
     */
    private fun extractInkAndArtSafe(
        src: Bitmap,
        bgR: Int,
        bgG: Int,
        bgB: Int,
        sensitivity: Int,
        preserveColors: Boolean
    ): Bitmap {
        val w = src.width
        val h = src.height
        val n = w * h
        val px = IntArray(n)
        src.getPixels(px, 0, w, 0, 0, w, h)

        val lums = IntArray(n)
        for (i in 0 until n) {
            val c = px[i]
            val a = Color.alpha(c)
            if (a < 20) {
                lums[i] = 255
            } else {
                val r = Color.red(c)
                val g = Color.green(c)
                val b = Color.blue(c)
                lums[i] = (r * 299 + g * 587 + b * 114) / 1000
            }
        }

        // Fast integral image for local paper brightness estimation
        val stride = w + 1
        val integral = IntArray((h + 1) * stride)
        for (y in 0 until h) {
            var rowSum = 0
            val yOff = y * w
            val gCur = (y + 1) * stride
            val gPrev = y * stride
            for (x in 0 until w) {
                rowSum += lums[yOff + x]
                integral[gCur + x + 1] = integral[gPrev + x + 1] + rowSum
            }
        }

        val radius = (min(w, h) / 28).coerceIn(8, 26)
        val bgLum = ((bgR * 299 + bgG * 587 + bgB * 114) / 1000).coerceIn(170, 255)
        val sens = sensitivity.coerceIn(15, 75)
        // Conservative paper threshold that NEVER eats into dark/medium ink
        val globalPaperCut = (bgLum - (10 + sens * 0.28f)).coerceIn(165f, 244f)
        val localContrastKeep = (15 - sens * 0.08f).coerceIn(9f, 15f)

        for (y in 0 until h) {
            val y1 = (y - radius).coerceAtLeast(0)
            val y2 = (y + radius).coerceAtMost(h - 1)
            val rowOff = y * w
            for (x in 0 until w) {
                val idx = rowOff + x
                val c = px[idx]
                val origA = Color.alpha(c)
                if (origA < 16) {
                    px[idx] = Color.TRANSPARENT
                    continue
                }

                val r = Color.red(c)
                val g = Color.green(c)
                val b = Color.blue(c)
                val lum = lums[idx]
                val sat = max(r, max(g, b)) - min(r, min(g, b))

                // HARD PROTECTION #1: Dark ink, black strokes, bold text, dark hair are NEVER erased
                if (lum <= 125) {
                    if (!preserveColors) {
                        px[idx] = (origA shl 24)
                    }
                    continue
                }

                // HARD PROTECTION #2: Saturated colored artwork is preserved when preserveColors = true
                if (preserveColors && sat > 32 && lum < bgLum - 14) {
                    continue
                }

                val x1 = (x - radius).coerceAtLeast(0)
                val x2 = (x + radius).coerceAtMost(w - 1)
                val area = (x2 - x1 + 1) * (y2 - y1 + 1)
                val sum = integral[(y2 + 1) * stride + (x2 + 1)] -
                    integral[y1 * stride + (x2 + 1)] -
                    integral[(y2 + 1) * stride + x1] +
                    integral[y1 * stride + x1]
                val localMean = sum.toFloat() / area
                val localDrop = localMean - lum

                // HARD PROTECTION #3: Thin/light pencil lines & strokes clearly darker than local paper
                if (localDrop >= localContrastKeep && lum < bgLum - 8) {
                    val strength = ((localDrop - (localContrastKeep - 5f)) / 32f).coerceIn(0.45f, 1f)
                    val boostedA = (origA * strength.pow(0.6f)).toInt().coerceIn(115, 255)
                    px[idx] = if (preserveColors) {
                        (boostedA shl 24) or (c and 0x00FFFFFF)
                    } else {
                        (boostedA shl 24)
                    }
                    continue
                }

                val dist = perceptualDist(r, g, b, bgR, bgG, bgB)
                val paperCut = min(globalPaperCut, max(168f, localMean - 8f))

                if (lum >= paperCut && dist <= 95f + sens * 0.7f && localDrop < localContrastKeep * 0.75f) {
                    px[idx] = Color.TRANSPARENT
                } else {
                    val fadeRange = (paperCut - 125f).coerceAtLeast(30f)
                    val tLum = ((paperCut - lum) / fadeRange).coerceIn(0f, 1f)
                    val tLocal = (localDrop / (localContrastKeep + 10f)).coerceIn(0f, 1f)
                    val keepRatio = max(tLum.pow(0.65f), tLocal).coerceIn(0f, 1f)
                    val newA = (origA * keepRatio).toInt().coerceIn(0, 255)
                    if (newA < 18) {
                        px[idx] = Color.TRANSPARENT
                    } else if (preserveColors) {
                        px[idx] = (newA shl 24) or (c and 0x00FFFFFF)
                    } else {
                        px[idx] = (newA shl 24)
                    }
                }
            }
        }
        return Bitmap.createBitmap(px, w, h, Bitmap.Config.ARGB_8888)
    }

    /**
     * Edge-connected BFS flood fill background removal for solid studio backdrops.
     * Only removes background pixels connected to the outer border, protecting interior artwork and ink.
     */
    private fun removeBorderFloodFill(src: Bitmap, targetColor: Int, tolerance: Int): Bitmap {
        val w = src.width
        val h = src.height
        val n = w * h
        val px = IntArray(n)
        src.getPixels(px, 0, w, 0, 0, w, h)

        val tr = Color.red(targetColor)
        val tg = Color.green(targetColor)
        val tb = Color.blue(targetColor)
        val tol = tolerance.coerceIn(8, 80)
        val hardDist = tol * 2.5f
        val softDist = hardDist + 34f

        val visited = BooleanArray(n)
        val queue = IntArray(n)
        var head = 0
        var tail = 0

        fun tryEnqueue(idx: Int) {
            if (visited[idx]) return
            val c = px[idx]
            val a = Color.alpha(c)
            if (a < 20) {
                visited[idx] = true
                queue[tail++] = idx
                return
            }
            val dist = perceptualDist(Color.red(c), Color.green(c), Color.blue(c), tr, tg, tb)
            if (dist <= hardDist) {
                visited[idx] = true
                queue[tail++] = idx
            }
        }

        for (x in 0 until w) {
            tryEnqueue(x)
            tryEnqueue((h - 1) * w + x)
        }
        for (y in 0 until h) {
            tryEnqueue(y * w)
            tryEnqueue(y * w + (w - 1))
        }

        while (head < tail) {
            val cur = queue[head++]
            px[cur] = Color.TRANSPARENT
            val x = cur % w
            val y = cur / w
            if (x > 0) tryEnqueue(cur - 1)
            if (x + 1 < w) tryEnqueue(cur + 1)
            if (y > 0) tryEnqueue(cur - w)
            if (y + 1 < h) tryEnqueue(cur + w)
        }

        // Smooth 1px anti-aliased fringe adjacent to removed border background
        for (y in 1 until h - 1) {
            val row = y * w
            for (x in 1 until w - 1) {
                val idx = row + x
                if (visited[idx]) continue
                if (visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w]) {
                    val c = px[idx]
                    val a = Color.alpha(c)
                    if (a == 0) continue
                    val dist = perceptualDist(Color.red(c), Color.green(c), Color.blue(c), tr, tg, tb)
                    if (dist < softDist) {
                        val ratio = ((dist - hardDist) / (softDist - hardDist)).coerceIn(0.15f, 1f)
                        val newA = (a * ratio).toInt().coerceIn(0, 255)
                        px[idx] = (newA shl 24) or (c and 0x00FFFFFF)
                    }
                }
            }
        }
        return Bitmap.createBitmap(px, w, h, Bitmap.Config.ARGB_8888)
    }

    private fun removeColorPerceptual(src: Bitmap, targetColor: Int, tolerance: Int): Bitmap {
        val w = src.width
        val h = src.height
        val px = IntArray(w * h)
        src.getPixels(px, 0, w, 0, 0, w, h)

        val tr = Color.red(targetColor)
        val tg = Color.green(targetColor)
        val tb = Color.blue(targetColor)
        val targetLum = (tr * 299 + tg * 587 + tb * 114) / 1000

        val tol = tolerance.coerceIn(5, 100)
        val threshold = tol * 2.8f
        val feather = (threshold * 0.35f).coerceAtLeast(12f)
        val hardClear = (threshold - feather).coerceAtLeast(4f)
        val softEdge = threshold + feather

        for (i in px.indices) {
            val c = px[i]
            val origA = Color.alpha(c)
            if (origA == 0) continue

            val r = Color.red(c)
            val g = Color.green(c)
            val b = Color.blue(c)
            val lum = (r * 299 + g * 587 + b * 114) / 1000
            // When user picks light paper/background, protect dark black sketch lines from accidental erasure
            if (targetLum >= 165 && lum <= 45) continue

            val dist = perceptualDist(r, g, b, tr, tg, tb)
            if (dist <= hardClear) {
                px[i] = Color.TRANSPARENT
            } else if (dist < softEdge) {
                val ratio = ((dist - hardClear) / (softEdge - hardClear)).coerceIn(0f, 1f)
                val newA = (origA * ratio).toInt().coerceIn(0, 255)
                px[i] = (newA shl 24) or (c and 0x00FFFFFF)
            }
        }
        return Bitmap.createBitmap(px, w, h, Bitmap.Config.ARGB_8888)
    }

    private fun perceptualDist(r1: Int, g1: Int, b1: Int, r2: Int, g2: Int, b2: Int): Float {
        val rmean = (r1 + r2) * 0.5f
        val dr = (r1 - r2).toFloat()
        val dg = (g1 - g2).toFloat()
        val db = (b1 - b2).toFloat()
        val wr = 2f + rmean / 256f
        val wg = 4f
        val wb = 2f + (255f - rmean) / 256f
        return sqrt(wr * dr * dr + wg * dg * dg + wb * db * db)
    }

    private fun removeWithSelfieSegmentation(src: Bitmap): Bitmap? {
        val input = InputImage.fromBitmap(src, 0)
        val mask = Tasks.await(segmenter.process(input))
        val buf = mask.buffer
        val mw = mask.width
        val mh = mask.height
        buf.rewind()

        val total = mw * mh
        val probs = FloatArray(total)
        var fg = 0
        for (i in 0 until total) {
            val p = buf.float
            probs[i] = p
            if (p > 0.55f) fg++
        }
        if (fg < total * 0.08f || fg > total * 0.88f) return null

        val w = src.width
        val h = src.height
        val px = IntArray(w * h)
        src.getPixels(px, 0, w, 0, 0, w, h)

        for (y in 0 until h) {
            val my = (y * mh / h).coerceIn(0, mh - 1)
            for (x in 0 until w) {
                val mx = (x * mw / w).coerceIn(0, mw - 1)
                val p = probs[my * mw + mx]
                val idx = y * w + x
                val c = px[idx]
                if (p < 0.35f) {
                    px[idx] = Color.TRANSPARENT
                } else if (p < 0.78f) {
                    val a = ((p - 0.35f) / 0.43f * Color.alpha(c)).toInt().coerceIn(0, 255)
                    px[idx] = (a shl 24) or (c and 0x00FFFFFF)
                }
            }
        }
        return Bitmap.createBitmap(px, w, h, Bitmap.Config.ARGB_8888)
    }

    private fun removeWithGrabCut(src: Bitmap): Bitmap? {
        val w = src.width
        val h = src.height
        val rgba = Mat()
        val bgr = Mat()
        val mask = Mat(h, w, CvType.CV_8UC1)
        val bg = Mat()
        val fg = Mat()

        return try {
            Utils.bitmapToMat(src, rgba)
            Imgproc.cvtColor(rgba, bgr, Imgproc.COLOR_RGBA2BGR)
            val mx = (w * 0.06).toInt().coerceAtLeast(2)
            val my = (h * 0.06).toInt().coerceAtLeast(2)
            val rect = Rect(mx, my, (w - 2 * mx).coerceAtLeast(10), (h - 2 * my).coerceAtLeast(10))
            Imgproc.grabCut(bgr, mask, rect, bg, fg, 4, Imgproc.GC_INIT_WITH_RECT)

            val mData = ByteArray(w * h)
            mask.get(0, 0, mData)
            var fgCount = 0
            for (b in mData) {
                val v = b.toInt()
                if (v == Imgproc.GC_FGD || v == Imgproc.GC_PR_FGD) fgCount++
            }
            if (fgCount < mData.size * 0.05 || fgCount > mData.size * 0.94) return null

            val px = IntArray(w * h)
            src.getPixels(px, 0, w, 0, 0, w, h)
            for (i in px.indices) {
                val v = mData[i].toInt()
                if (v != Imgproc.GC_FGD && v != Imgproc.GC_PR_FGD) {
                    px[i] = Color.TRANSPARENT
                }
            }
            Bitmap.createBitmap(px, w, h, Bitmap.Config.ARGB_8888)
        } catch (_: Throwable) {
            null
        } finally {
            rgba.release(); bgr.release(); mask.release(); bg.release(); fg.release()
        }
    }

    fun applyBrightness(src: Bitmap, brightness: Int): Bitmap {
        if (brightness == 0) return src
        val w = src.width
        val h = src.height
        val px = IntArray(w * h)
        src.getPixels(px, 0, w, 0, 0, w, h)
        val shift = (brightness * 1.8f).toInt()
        for (i in px.indices) {
            val c = px[i]
            val a = Color.alpha(c)
            if (a == 0) continue
            val r = (Color.red(c) + shift).coerceIn(0, 255)
            val g = (Color.green(c) + shift).coerceIn(0, 255)
            val b = (Color.blue(c) + shift).coerceIn(0, 255)
            px[i] = (a shl 24) or (r shl 16) or (g shl 8) or b
        }
        return Bitmap.createBitmap(px, w, h, Bitmap.Config.ARGB_8888)
    }

    /**
     * Verifies that a bitmap is a genuine black-and-white sketch / line-art drawing
     * on white/light paper. Rejects colored pictures, colored screenshots, dark posters,
     * and muddy grayscale photos.
     */
    fun isLikelyBwDrawing(src: Bitmap): Boolean {
        val w = src.width
        val h = src.height
        if (w < 120 || h < 120) return false
        val stepX = (w / 48).coerceAtLeast(1)
        val stepY = (h / 48).coerceAtLeast(1)
        var total = 0
        var vivid = 0
        var tintColor = 0
        var lightPaper = 0
        var darkInk = 0
        var fineInk = 0
        var midGray = 0

        var y = 0
        while (y < h) {
            var x = 0
            while (x < w) {
                val c = src.getPixel(x, y)
                val a = Color.alpha(c)
                if (a < 30) {
                    lightPaper++
                } else {
                    val r = Color.red(c)
                    val g = Color.green(c)
                    val b = Color.blue(c)
                    val lum = (r * 299 + g * 587 + b * 114) / 1000
                    val sat = max(r, max(g, b)) - min(r, min(g, b))
                    if (sat > 30 && lum < 238) vivid++
                    if (sat > 18 && lum in 40..235) tintColor++
                    if (lum >= 198 && sat <= 24) lightPaper++
                    else if (lum < 105 && sat <= 38) darkInk++
                    else if (lum in 105..190 && sat <= 30) {
                        fineInk++
                        midGray++
                    }
                }
                total++
                x += stepX
            }
            y += stepY
        }
        if (total == 0) return false
        val vividRatio = vivid.toFloat() / total
        val tintRatio = tintColor.toFloat() / total
        val lightRatio = lightPaper.toFloat() / total
        val darkRatio = darkInk.toFloat() / total
        val inkRatio = (darkInk + fineInk).toFloat() / total
        val midRatio = midGray.toFloat() / total

        // Reject colored photos/renders strictly
        if (vividRatio > 0.045f || tintRatio > 0.11f) return false
        // Require real white/light sketch paper background
        if (lightRatio < 0.44f) return false
        // Reject blank white images (allow thin-line sketches via inkRatio) and dark posters
        if ((darkRatio < 0.005f && inkRatio < 0.015f) || darkRatio > 0.48f) return false
        // Reject muddy grayscale photographs
        if (midRatio > 0.42f) return false
        return true
    }

    /**
     * Cuts out white/light paper cleanly to Color.TRANSPARENT while preserving 100% of black lines,
     * fine gray pencil outlines, dark hair/shading, and text (NEVER erasing lines due to color tint
     * or thick black interiors). Trims excess blank outer margins with 5% breathing space.
     */
    fun toCleanBwSketch(src: Bitmap): Bitmap {
        val w = src.width
        val h = src.height
        val n = w * h
        val px = IntArray(n)
        src.getPixels(px, 0, w, 0, 0, w, h)

        val lums = IntArray(n)
        val hist = IntArray(256)
        var opaqueCount = 0

        for (i in 0 until n) {
            val c = px[i]
            val a = Color.alpha(c)
            if (a < 20) {
                lums[i] = 255
            } else {
                val r = Color.red(c)
                val g = Color.green(c)
                val b = Color.blue(c)
                val lum = ((r * 299 + g * 587 + b * 114) / 1000).coerceIn(0, 255)
                lums[i] = lum
                hist[lum]++
                opaqueCount++
            }
        }

        // Estimate true paper brightness (88th percentile of opaque pixels)
        var paperLum = 252
        if (opaqueCount > 0 && opaqueCount > n * 0.25f) {
            val rank = (opaqueCount * 0.88f).toInt().coerceAtLeast(1)
            var acc = 0
            for (l in 0..255) {
                acc += hist[l]
                if (acc >= rank) {
                    paperLum = l.coerceIn(190, 255)
                    break
                }
            }
        }

        // Fast integral image for local line preservation (catches thin light pencil strokes & shadowed areas)
        val stride = w + 1
        val integral = IntArray((h + 1) * stride)
        for (y in 0 until h) {
            var rowSum = 0
            val yOff = y * w
            val gCur = (y + 1) * stride
            val gPrev = y * stride
            for (x in 0 until w) {
                rowSum += lums[yOff + x]
                integral[gCur + x + 1] = integral[gPrev + x + 1] + rowSum
            }
        }

        val radius = (min(w, h) / 36).coerceIn(5, 18)
        val paperCut = (paperLum - 14).coerceIn(176, 240)
        val solidCut = (paperCut - 95).coerceIn(85, 148)
        val out = IntArray(n)

        var minX = w
        var minY = h
        var maxX = -1
        var maxY = -1

        for (y in 0 until h) {
            val y1 = (y - radius).coerceAtLeast(0)
            val y2 = (y + radius).coerceAtMost(h - 1)
            val rowOff = y * w
            for (x in 0 until w) {
                val idx = rowOff + x
                val origA = Color.alpha(px[idx])
                if (origA < 20) {
                    out[idx] = Color.TRANSPARENT
                    continue
                }

                val lum = lums[idx]
                val outPixel = if (lum <= solidCut) {
                    // Solid pure black ink — NEVER erased regardless of chroma tint or stroke thickness
                    (origA shl 24)
                } else {
                    val x1 = (x - radius).coerceAtLeast(0)
                    val x2 = (x + radius).coerceAtMost(w - 1)
                    val area = (x2 - x1 + 1) * (y2 - y1 + 1)
                    val sum = integral[(y2 + 1) * stride + (x2 + 1)] -
                        integral[y1 * stride + (x2 + 1)] -
                        integral[(y2 + 1) * stride + x1] +
                        integral[y1 * stride + x1]
                    val localMean = sum.toFloat() / area
                    val localDrop = localMean - lum

                    if (lum >= paperCut && localDrop < 11f) {
                        Color.TRANSPARENT
                    } else {
                        // Boost thin/light gray outlines with gamma 0.62 so fine drawings stay crisp and clear
                        val globalStrength = ((paperCut - lum).toFloat() / (paperCut - solidCut).coerceAtLeast(1)).coerceIn(0f, 1f)
                        val localStrength = if (localDrop >= 9f && lum < paperLum - 6) {
                            ((localDrop - 6f) / 34f).coerceIn(0f, 1f)
                        } else {
                            0f
                        }
                        val strength = max(globalStrength, localStrength).pow(0.62f).coerceIn(0f, 1f)
                        val finalA = (strength * origA).toInt().coerceIn(0, 255)
                        if (finalA < 22) Color.TRANSPARENT else (finalA shl 24)
                    }
                }

                out[idx] = outPixel
                if ((outPixel ushr 24) >= 48) {
                    if (x < minX) minX = x
                    if (x > maxX) maxX = x
                    if (y < minY) minY = y
                    if (y > maxY) maxY = y
                }
            }
        }

        val fullBmp = Bitmap.createBitmap(out, w, h, Bitmap.Config.ARGB_8888)
        if (maxX > minX && maxY > minY) {
            val bw = maxX - minX + 1
            val bh = maxY - minY + 1
            if (bw >= (w * 0.14f).toInt() && bh >= (h * 0.14f).toInt() &&
                (bw < (w * 0.88f).toInt() || bh < (h * 0.88f).toInt())
            ) {
                val padX = (bw * 0.05f).toInt().coerceAtLeast(4)
                val padY = (bh * 0.05f).toInt().coerceAtLeast(4)
                val cx1 = (minX - padX).coerceAtLeast(0)
                val cy1 = (minY - padY).coerceAtLeast(0)
                val cx2 = (maxX + padX).coerceAtMost(w - 1)
                val cy2 = (maxY + padY).coerceAtMost(h - 1)
                val cw = (cx2 - cx1 + 1).coerceAtLeast(1)
                val ch = (cy2 - cy1 + 1).coerceAtLeast(1)
                if (cw < w || ch < h) {
                    return Bitmap.createBitmap(fullBmp, cx1, cy1, cw, ch)
                }
            }
        }
        return fullBmp
    }

    /**
     * Upscales smaller B&W transparent line-art sketches to crisp HD resolution (~1200px)
     * and sharpens line alpha edges so they never appear blurry or fuzzy in Editor / Camera / Lightbox.
     */
    fun enhanceLineArtForEditor(src: Bitmap, targetMinLongSide: Int = 1200): Bitmap {
        val longSide = max(src.width, src.height)
        if (longSide <= 0) return src
        val scaled = if (longSide < targetMinLongSide) {
            val scale = (targetMinLongSide.toFloat() / longSide).coerceAtMost(2.5f)
            val nw = (src.width * scale).toInt().coerceAtLeast(1)
            val nh = (src.height * scale).toInt().coerceAtLeast(1)
            Bitmap.createScaledBitmap(src, nw, nh, true)
        } else {
            return src
        }

        // Tighten soft bilinear upscale fringes on pure-black transparent sketches for razor-sharp lines
        val w = scaled.width
        val h = scaled.height
        val px = IntArray(w * h)
        scaled.getPixels(px, 0, w, 0, 0, w, h)
        var nonBlackOpaque = 0
        var opaqueSamples = 0
        for (i in px.indices step 16) {
            val c = px[i]
            if (Color.alpha(c) > 40) {
                opaqueSamples++
                if (Color.red(c) > 25 || Color.green(c) > 25 || Color.blue(c) > 25) {
                    nonBlackOpaque++
                }
            }
        }
        // Only apply ink-alpha edge crispness if this is a transparent black-ink sketch
        if (opaqueSamples == 0 || nonBlackOpaque > opaqueSamples * 0.05f) {
            return scaled
        }

        for (i in px.indices) {
            val a = Color.alpha(px[i])
            if (a == 0) continue
            val crispA = when {
                a < 38 -> 0
                a >= 165 -> 255
                else -> ((a - 38) * 255 / 127).coerceIn(0, 255)
            }
            px[i] = if (crispA == 0) Color.TRANSPARENT else (crispA shl 24)
        }
        return Bitmap.createBitmap(px, w, h, Bitmap.Config.ARGB_8888)
    }
}
