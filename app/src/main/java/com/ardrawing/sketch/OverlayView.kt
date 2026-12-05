package com.ardrawing.sketch

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Matrix
import android.graphics.Paint
import android.util.AttributeSet
import android.view.MotionEvent
import android.view.View
import kotlin.math.atan2
import kotlin.math.hypot

class OverlayView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null
) : View(context, attrs) {

    init {
        setLayerType(LAYER_TYPE_HARDWARE, null)
    }

    private var bitmap: Bitmap? = null
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val guideBorderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 3.5f
        strokeCap = Paint.Cap.ROUND
        color = Color.parseColor("#88A78BFA")
    }
    private val gridPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 1.8f
        color = Color.parseColor("#7738BDF8")
    }

    private val userMatrix = Matrix()
    private val drawMatrix = Matrix()
    private val lastGoodMatrix = Matrix()
    private val camToView = Matrix()
    private val viewToCam = Matrix()
    private val homography = Matrix()

    enum class GridMode { OFF, GRID_3X3, GRID_4X4, CROSSHAIR }

    private var imageAlpha = 180
    var isLocked = false
        private set
    var gridMode: GridMode = GridMode.OFF
        private set
    val gridEnabled: Boolean
        get() = gridMode != GridMode.OFF
    private var guidesVisible = true
    private var trackingGood = true
    private var initializedPlacement = false
    private val matrixVals = FloatArray(9)

    private enum class Mode { NONE, DRAG, ZOOM_ROTATE }
    private var mode = Mode.NONE
    private var activePointerId = MotionEvent.INVALID_POINTER_ID
    private var lastX = 0f
    private var lastY = 0f
    private var prevMidX = 0f
    private var prevMidY = 0f
    private var prevDist = 0f
    private var prevAngle = 0f

    fun setBitmap(bmp: Bitmap?, resetPos: Boolean = true) {
        bitmap = bmp
        if (resetPos) {
            initializedPlacement = false
            isLocked = false
            trackingGood = true
            resetPlacement()
        }
        invalidate()
    }

    fun setOpacity(percent: Int) {
        imageAlpha = (percent.coerceIn(5, 100) * 255) / 100
        invalidate()
    }

    fun setContrastBoost(boost: Float) {
        val b = boost.coerceIn(0f, 1f)
        if (b <= 0.01f) {
            paint.colorFilter = null
        } else {
            val scale = 1f + b * 0.9f
            val translate = -128f * b * 0.65f
            val cm = ColorMatrix(
                floatArrayOf(
                    scale, 0f, 0f, 0f, translate,
                    0f, scale, 0f, 0f, translate,
                    0f, 0f, scale, 0f, translate,
                    0f, 0f, 0f, 1f, 0f
                )
            )
            paint.colorFilter = ColorMatrixColorFilter(cm)
        }
        invalidate()
    }

    fun setGridEnabled(enabled: Boolean) {
        gridMode = if (enabled) GridMode.GRID_3X3 else GridMode.OFF
        invalidate()
    }

    fun cycleGridMode(): GridMode {
        gridMode = when (gridMode) {
            GridMode.OFF -> GridMode.GRID_3X3
            GridMode.GRID_3X3 -> GridMode.GRID_4X4
            GridMode.GRID_4X4 -> GridMode.CROSSHAIR
            GridMode.CROSSHAIR -> GridMode.OFF
        }
        invalidate()
        return gridMode
    }

    fun gridModeLabel(): String = when (gridMode) {
        GridMode.OFF -> L.t("grid_off")
        GridMode.GRID_3X3 -> L.t("grid_3x3")
        GridMode.GRID_4X4 -> L.t("grid_4x4")
        GridMode.CROSSHAIR -> L.t("grid_cross")
    }

    fun setGuidesVisible(visible: Boolean) {
        guidesVisible = visible
        invalidate()
    }

    fun resetPosition() {
        if (isLocked) return
        resetPlacement()
        invalidate()
    }

    fun lock() {
        isLocked = true
        trackingGood = true
        lastGoodMatrix.set(userMatrix)
        drawMatrix.set(userMatrix)
        invalidate()
    }

    fun unlock() {
        isLocked = false
        trackingGood = true
        drawMatrix.set(userMatrix)
        invalidate()
    }

    fun updateTracking(out: PlaneTracker.Out) {
        if (!isLocked) return
        trackingGood = out.good
        if (!out.good || width == 0 || height == 0 || out.rw == 0 || out.rh == 0) {
            invalidate()
            return
        }

        val vw = width.toFloat()
        val vh = height.toFloat()
        val rw = out.rw.toFloat()
        val rh = out.rh.toFloat()

        val scale = maxOf(vw / rw, vh / rh)
        val ox = (vw - rw * scale) / 2f
        val oy = (vh - rh * scale) / 2f

        camToView.reset()
        camToView.setScale(scale, scale)
        camToView.postTranslate(ox, oy)
        camToView.invert(viewToCam)

        homography.setValues(out.h)

        drawMatrix.set(userMatrix)
        drawMatrix.postConcat(viewToCam)
        drawMatrix.postConcat(homography)
        drawMatrix.postConcat(camToView)

        lastGoodMatrix.set(drawMatrix)
        invalidate()
    }

    private fun resetPlacement() {
        val bmp = bitmap ?: return
        if (width == 0 || height == 0) return

        val s = minOf((width * 0.68f) / bmp.width, (height * 0.55f) / bmp.height)
        val dx = (width - bmp.width * s) / 2f
        val dy = (height - bmp.height * s) / 2f

        userMatrix.reset()
        userMatrix.postScale(s, s)
        userMatrix.postTranslate(dx, dy)
        drawMatrix.set(userMatrix)
        lastGoodMatrix.set(userMatrix)
        initializedPlacement = true
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        if (!initializedPlacement && bitmap != null) resetPlacement()
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val bmp = bitmap ?: return
        if (bmp.isRecycled) return
        if (!initializedPlacement) resetPlacement()

        paint.alpha = if (isLocked && !trackingGood) (imageAlpha * 0.3f).toInt() else imageAlpha
        val m = if (isLocked) {
            if (trackingGood) drawMatrix else lastGoodMatrix
        } else {
            userMatrix
        }
        canvas.drawBitmap(bmp, m, paint)

        // Optional Rule-of-Thirds Pro Proportion Grid or Corner Reticles while Placing
        if (gridEnabled || (!isLocked && guidesVisible)) {
            val bw = bmp.width.toFloat()
            val bh = bmp.height.toFloat()
            m.getValues(matrixVals)
            val curScale = hypot(matrixVals[Matrix.MSCALE_X], matrixVals[Matrix.MSKEW_Y]).coerceAtLeast(0.05f)
            val density = resources.displayMetrics.density
            gridPaint.strokeWidth = (1.1f * density) / curScale
            guideBorderPaint.strokeWidth = (2.2f * density) / curScale

            canvas.save()
            canvas.concat(m)
            when (gridMode) {
                GridMode.GRID_3X3 -> {
                    canvas.drawRect(0f, 0f, bw, bh, gridPaint)
                    canvas.drawLine(bw / 3f, 0f, bw / 3f, bh, gridPaint)
                    canvas.drawLine(bw * 2f / 3f, 0f, bw * 2f / 3f, bh, gridPaint)
                    canvas.drawLine(0f, bh / 3f, bw, bh / 3f, gridPaint)
                    canvas.drawLine(0f, bh * 2f / 3f, bw, bh * 2f / 3f, gridPaint)
                }
                GridMode.GRID_4X4 -> {
                    canvas.drawRect(0f, 0f, bw, bh, gridPaint)
                    for (i in 1..3) {
                        canvas.drawLine(bw * i / 4f, 0f, bw * i / 4f, bh, gridPaint)
                        canvas.drawLine(0f, bh * i / 4f, bw, bh * i / 4f, gridPaint)
                    }
                }
                GridMode.CROSSHAIR -> {
                    canvas.drawRect(0f, 0f, bw, bh, gridPaint)
                    canvas.drawLine(bw / 2f, 0f, bw / 2f, bh, gridPaint)
                    canvas.drawLine(0f, bh / 2f, bw, bh / 2f, gridPaint)
                    canvas.drawLine(0f, 0f, bw, bh, gridPaint)
                    canvas.drawLine(bw, 0f, 0f, bh, gridPaint)
                }
                GridMode.OFF -> {}
            }
            if (!isLocked && guidesVisible) {
                val c = minOf(bw, bh) * 0.08f
                canvas.drawLine(0f, c, 0f, 0f, guideBorderPaint)
                canvas.drawLine(0f, 0f, c, 0f, guideBorderPaint)
                canvas.drawLine(bw - c, 0f, bw, 0f, guideBorderPaint)
                canvas.drawLine(bw, 0f, bw, c, guideBorderPaint)
                canvas.drawLine(0f, bh - c, 0f, bh, guideBorderPaint)
                canvas.drawLine(0f, bh, c, bh, guideBorderPaint)
                canvas.drawLine(bw - c, bh, bw, bh, guideBorderPaint)
                canvas.drawLine(bw, bh - c, bw, bh, guideBorderPaint)
            }
            canvas.restore()
        }
    }

    override fun performClick(): Boolean {
        super.performClick()
        return true
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        if (isLocked || bitmap == null) return false

        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                activePointerId = event.getPointerId(0)
                lastX = event.x
                lastY = event.y
                mode = Mode.DRAG
            }
            MotionEvent.ACTION_POINTER_DOWN -> {
                if (event.pointerCount >= 2) {
                    prevMidX = (event.getX(0) + event.getX(1)) / 2f
                    prevMidY = (event.getY(0) + event.getY(1)) / 2f
                    prevDist = hypot(event.getX(1) - event.getX(0), event.getY(1) - event.getY(0))
                    prevAngle = atan2(event.getY(1) - event.getY(0), event.getX(1) - event.getX(0))
                    mode = Mode.ZOOM_ROTATE
                }
            }
            MotionEvent.ACTION_MOVE -> {
                if (mode == Mode.DRAG) {
                    val idx = event.findPointerIndex(activePointerId)
                    if (idx >= 0) {
                        val x = event.getX(idx)
                        val y = event.getY(idx)
                        userMatrix.postTranslate(x - lastX, y - lastY)
                        lastX = x
                        lastY = y
                        invalidate()
                    }
                } else if (mode == Mode.ZOOM_ROTATE && event.pointerCount >= 2) {
                    val midX = (event.getX(0) + event.getX(1)) / 2f
                    val midY = (event.getY(0) + event.getY(1)) / 2f
                    val dist = hypot(event.getX(1) - event.getX(0), event.getY(1) - event.getY(0))
                    val ang = atan2(event.getY(1) - event.getY(0), event.getX(1) - event.getX(0))

                    userMatrix.postTranslate(midX - prevMidX, midY - prevMidY)
                    if (prevDist > 12f && dist > 12f) {
                        userMatrix.getValues(matrixVals)
                        val curScale = hypot(matrixVals[Matrix.MSCALE_X], matrixVals[Matrix.MSKEW_Y]).coerceAtLeast(0.01f)
                        val rawS = (dist / prevDist).coerceIn(0.5f, 2.0f)
                        val nextScale = (curScale * rawS).coerceIn(0.15f, 8.0f)
                        val clampedS = nextScale / curScale
                        userMatrix.postScale(clampedS, clampedS, midX, midY)
                    }
                    var dRad = (ang - prevAngle).toDouble()
                    while (dRad > Math.PI) dRad -= 2.0 * Math.PI
                    while (dRad < -Math.PI) dRad += 2.0 * Math.PI
                    val dDeg = Math.toDegrees(dRad).toFloat()
                    userMatrix.postRotate(dDeg, midX, midY)

                    prevMidX = midX; prevMidY = midY; prevDist = dist; prevAngle = ang
                    invalidate()
                }
            }
            MotionEvent.ACTION_POINTER_UP -> {
                val upIdx = event.actionIndex
                val rem = if (upIdx == 0) 1 else 0
                if (event.pointerCount > 1 && rem < event.pointerCount) {
                    activePointerId = event.getPointerId(rem)
                    lastX = event.getX(rem)
                    lastY = event.getY(rem)
                    mode = Mode.DRAG
                } else {
                    mode = Mode.NONE
                }
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                mode = Mode.NONE
                activePointerId = MotionEvent.INVALID_POINTER_ID
            }
        }
        return true
    }
}
