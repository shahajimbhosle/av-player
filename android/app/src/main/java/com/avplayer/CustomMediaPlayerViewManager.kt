package com.avplayer

import com.facebook.react.bridge.ReadableArray
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp

class CustomMediaPlayerViewManager : SimpleViewManager<CustomMediaPlayerView>() {
  override fun getName(): String = REACT_CLASS

  override fun createViewInstance(reactContext: ThemedReactContext): CustomMediaPlayerView =
      CustomMediaPlayerView(reactContext)

  @ReactProp(name = "resizeMode")
  fun setResizeMode(view: CustomMediaPlayerView, resizeMode: String?) {
    view.setResizeMode(resizeMode ?: "contain")
  }

  override fun getCommandsMap(): Map<String, Int> =
      mutableMapOf(
          "load" to COMMAND_LOAD,
          "play" to COMMAND_PLAY,
          "pause" to COMMAND_PAUSE,
          "seekTo" to COMMAND_SEEK_TO,
          "setMuted" to COMMAND_SET_MUTED,
          "setVolume" to COMMAND_SET_VOLUME,
          "setRate" to COMMAND_SET_RATE,
          "setLooping" to COMMAND_SET_LOOPING,
      )

  override fun receiveCommand(root: CustomMediaPlayerView, commandId: Int, args: ReadableArray?) {
    handleCommand(root, commandId, args)
  }

  override fun receiveCommand(
      root: CustomMediaPlayerView,
      commandId: String,
      args: ReadableArray?,
  ) {
    val numericCommand =
        getCommandsMap().entries.firstOrNull { entry -> entry.key == commandId }?.value
            ?: return
    handleCommand(root, numericCommand, args)
  }

  override fun onDropViewInstance(view: CustomMediaPlayerView) {
    super.onDropViewInstance(view)
    view.cleanup()
  }

  override fun getExportedCustomBubblingEventTypeConstants(): MutableMap<String, Any> =
      mutableMapOf(
          "onPlaybackStateChange" to
              mapOf(
                  "phasedRegistrationNames" to
                      mapOf("bubbled" to "onPlaybackStateChange"),
              ),
      )

  private fun handleCommand(
      root: CustomMediaPlayerView,
      commandId: Int,
      args: ReadableArray?,
  ) {
    when (commandId) {
      COMMAND_LOAD -> {
        val source = args?.getMap(0)
        if (source != null) {
          root.load(source)
        }
      }
      COMMAND_PLAY -> root.play()
      COMMAND_PAUSE -> root.pause()
      COMMAND_SEEK_TO -> root.seekTo(args?.getDouble(0)?.toInt() ?: 0)
      COMMAND_SET_MUTED -> root.setMuted(args?.getBoolean(0) ?: false)
      COMMAND_SET_VOLUME -> root.setVolume((args?.getDouble(0) ?: 1.0).toFloat())
      COMMAND_SET_RATE -> root.setRate((args?.getDouble(0) ?: 1.0).toFloat())
      COMMAND_SET_LOOPING -> root.setLooping(args?.getBoolean(0) ?: false)
    }
  }

  companion object {
    const val REACT_CLASS = "CustomMediaPlayerView"
    private const val COMMAND_LOAD = 1
    private const val COMMAND_PLAY = 2
    private const val COMMAND_PAUSE = 3
    private const val COMMAND_SEEK_TO = 4
    private const val COMMAND_SET_MUTED = 5
    private const val COMMAND_SET_VOLUME = 6
    private const val COMMAND_SET_RATE = 7
    private const val COMMAND_SET_LOOPING = 8
  }
}
