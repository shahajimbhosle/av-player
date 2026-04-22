package com.avplayer

import android.content.Context
import android.media.MediaMetadataRetriever
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.widget.FrameLayout
import android.widget.VideoView
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.ReactContext
import com.facebook.react.uimanager.events.RCTEventEmitter
import kotlin.math.max
import kotlin.math.min

class CustomMediaPlayerView(context: Context) : FrameLayout(context) {
  private val reactContext = context as ReactContext
  private val videoView = ResizableVideoView(context)
  private val handler = Handler(Looper.getMainLooper())

  private var mediaPlayer: MediaPlayer? = null
  private var currentSourceUrl: String? = null
  private var isPrepared = false
  private var isBuffering = false
  private var isMuted = false
  private var isLooping = false
  private var volume = 1f
  private var rate = 1f
  private var bufferedTimeSeconds = 0.0
  private var pendingSeekMs = 0
  private var autoplayOnReady = true
  private var hasVideoTrack = true
  private var playbackState = "idle"

  private val progressTicker =
      object : Runnable {
        override fun run() {
          emitState()
          handler.postDelayed(this, 250)
        }
      }

  init {
    clipChildren = true
    setBackgroundColor(0xFF020617.toInt())

    addView(
        videoView,
        LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT).apply {
          gravity = Gravity.CENTER
        },
    )

    videoView.setOnPreparedListener { player ->
      mediaPlayer = player
      isPrepared = true
      playbackState = "ready"
      videoView.videoPixelWidth = player.videoWidth
      videoView.videoPixelHeight = player.videoHeight
      player.isLooping = isLooping
      player.setOnBufferingUpdateListener { _, percent ->
        val durationSeconds = max(videoView.duration, 0) / 1000.0
        bufferedTimeSeconds = durationSeconds * (percent / 100.0)
      }
      applyAudioSettings()
      applyRate()
      if (pendingSeekMs > 0) {
        videoView.seekTo(pendingSeekMs)
        pendingSeekMs = 0
      }
      if (autoplayOnReady) {
        play()
      } else {
        emitState()
      }
    }

    videoView.setOnCompletionListener {
      playbackState = if (isLooping) "looping" else "ended"
      emitState()
      if (!isLooping) {
        stopProgressUpdates()
      }
    }

    videoView.setOnErrorListener { _, what, extra ->
      playbackState = "error"
      emitState("Android MediaPlayer error ($what/$extra)")
      true
    }

    videoView.setOnInfoListener { _, what, _ ->
      when (what) {
        MediaPlayer.MEDIA_INFO_BUFFERING_START -> {
          isBuffering = true
          playbackState = "buffering"
          emitState()
        }
        MediaPlayer.MEDIA_INFO_BUFFERING_END -> {
          isBuffering = false
          playbackState = if (videoView.isPlaying) "playing" else "paused"
          emitState()
        }
      }
      false
    }
  }

  fun load(source: ReadableMap) {
    currentSourceUrl = source.getString("url")
    autoplayOnReady = source.takeBoolean("autoPlay", true)
    isMuted = source.takeBoolean("isMuted", false)
    isLooping = source.takeBoolean("isLooping", false)
    volume = source.takeDouble("volume", 1.0).toFloat().coerceIn(0f, 1f)
    rate = source.takeDouble("rate", 1.0).toFloat().coerceIn(0.5f, 2f)
    pendingSeekMs = 0
    isPrepared = false
    isBuffering = true
    playbackState = "loading"
    bufferedTimeSeconds = 0.0

    val sourceUrl = currentSourceUrl
    if (sourceUrl.isNullOrBlank()) {
      emitState("A media URL is required.")
      return
    }

    val uri = Uri.parse(sourceUrl)
    hasVideoTrack = detectHasVideoTrack(uri)
    videoView.setVideoURI(uri)
    videoView.requestFocus()
    emitState()
  }

  fun play() {
    autoplayOnReady = true
    if (!isPrepared) {
      emitState()
      return
    }

    videoView.start()
    applyRate()
    isBuffering = false
    playbackState = "playing"
    startProgressUpdates()
    emitState()
  }

  fun pause() {
    autoplayOnReady = false
    if (videoView.isPlaying) {
      videoView.pause()
    }
    playbackState = "paused"
    stopProgressUpdates()
    emitState()
  }

  fun seekTo(positionMs: Int) {
    val sanitizedPosition = max(0, positionMs)
    if (isPrepared) {
      videoView.seekTo(sanitizedPosition)
      emitState()
    } else {
      pendingSeekMs = sanitizedPosition
    }
  }

  fun setMuted(muted: Boolean) {
    isMuted = muted
    applyAudioSettings()
    emitState()
  }

  fun setVolume(nextVolume: Float) {
    volume = nextVolume.coerceIn(0f, 1f)
    applyAudioSettings()
    emitState()
  }

  fun setRate(nextRate: Float) {
    rate = nextRate.coerceIn(0.5f, 2f)
    applyRate()
    emitState()
  }

  fun setLooping(looping: Boolean) {
    isLooping = looping
    mediaPlayer?.isLooping = looping
    emitState()
  }

  fun setResizeMode(mode: String) {
    videoView.resizeMode = mode
    videoView.requestLayout()
  }

  fun cleanup() {
    stopProgressUpdates()
    videoView.stopPlayback()
    mediaPlayer = null
  }

  private fun startProgressUpdates() {
    handler.removeCallbacks(progressTicker)
    handler.post(progressTicker)
  }

  private fun stopProgressUpdates() {
    handler.removeCallbacks(progressTicker)
  }

  private fun applyAudioSettings() {
    val appliedVolume = if (isMuted) 0f else volume
    mediaPlayer?.setVolume(appliedVolume, appliedVolume)
  }

  private fun applyRate() {
    val player = mediaPlayer ?: return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      val playbackParams = player.playbackParams ?: android.media.PlaybackParams()
      player.playbackParams = playbackParams.setSpeed(rate)
    }
  }

  private fun emitState(error: String? = null) {
    val durationSeconds =
        if (isPrepared) {
          max(videoView.duration, 0) / 1000.0
        } else {
          0.0
        }
    val currentTimeSeconds =
        if (isPrepared) {
          max(videoView.currentPosition, 0) / 1000.0
        } else {
          0.0
        }

    val map =
        Arguments.createMap().apply {
          putDouble("currentTime", currentTimeSeconds)
          putDouble("duration", durationSeconds)
          putDouble("bufferedTime", max(bufferedTimeSeconds, currentTimeSeconds))
          putBoolean("isPlaying", videoView.isPlaying)
          putBoolean("isBuffering", isBuffering)
          putBoolean("isPrepared", isPrepared)
          putBoolean("isMuted", isMuted)
          putBoolean("isLooping", isLooping)
          putDouble("volume", volume.toDouble())
          putDouble("rate", rate.toDouble())
          putBoolean("hasVideoTrack", hasVideoTrack)
          putString("playbackState", playbackState)
          if (error != null) {
            putString("error", error)
          }
        }

    reactContext
        .getJSModule(RCTEventEmitter::class.java)
        .receiveEvent(id, "onPlaybackStateChange", map)
  }

  private fun detectHasVideoTrack(uri: Uri): Boolean {
    val retriever = MediaMetadataRetriever()
    return try {
      retriever.setDataSource(context, uri)
      val width = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)
      val height = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)
      !width.isNullOrBlank() && !height.isNullOrBlank()
    } catch (_: Exception) {
      true
    } finally {
      try {
        retriever.release()
      } catch (_: Exception) {
      }
    }
  }

  private fun ReadableMap.takeBoolean(key: String, fallback: Boolean): Boolean =
      if (hasKey(key) && !isNull(key)) {
        getBoolean(key)
      } else {
        fallback
      }

  private fun ReadableMap.takeDouble(key: String, fallback: Double): Double =
      if (hasKey(key) && !isNull(key)) {
        getDouble(key)
      } else {
        fallback
      }
}

private class ResizableVideoView(context: Context) : VideoView(context) {
  var resizeMode: String = "contain"
  var videoPixelWidth: Int = 0
  var videoPixelHeight: Int = 0

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val width = MeasureSpec.getSize(widthMeasureSpec)
    val height = MeasureSpec.getSize(heightMeasureSpec)
    val videoWidth = videoPixelWidth
    val videoHeight = videoPixelHeight

    if (resizeMode == "stretch" || videoWidth <= 0 || videoHeight <= 0 || width == 0 || height == 0) {
      setMeasuredDimension(width, height)
      return
    }

    val videoAspect = videoWidth.toFloat() / videoHeight.toFloat()
    val viewAspect = width.toFloat() / height.toFloat()

    val measuredWidth: Int
    val measuredHeight: Int

    if (resizeMode == "cover") {
      if (videoAspect > viewAspect) {
        measuredHeight = height
        measuredWidth = (height * videoAspect).toInt()
      } else {
        measuredWidth = width
        measuredHeight = (width / videoAspect).toInt()
      }
    } else {
      if (videoAspect > viewAspect) {
        measuredWidth = width
        measuredHeight = (width / videoAspect).toInt()
      } else {
        measuredHeight = height
        measuredWidth = (height * videoAspect).toInt()
      }
    }

    setMeasuredDimension(min(measuredWidth, width), min(measuredHeight, height))
  }
}
