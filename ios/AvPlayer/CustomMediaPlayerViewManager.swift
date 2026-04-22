import Foundation
import React

@objc(CustomMediaPlayerViewManager)
class CustomMediaPlayerViewManager: RCTViewManager {
  override static func requiresMainQueueSetup() -> Bool {
    true
  }

  override func view() -> UIView! {
    CustomMediaPlayerView()
  }

  @objc func load(_ reactTag: NSNumber, source: NSDictionary) {
    withPlayerView(reactTag) { view in
      view.load(source: source)
    }
  }

  @objc func play(_ reactTag: NSNumber) {
    withPlayerView(reactTag) { view in
      view.play()
    }
  }

  @objc func pause(_ reactTag: NSNumber) {
    withPlayerView(reactTag) { view in
      view.pause()
    }
  }

  @objc func seekTo(_ reactTag: NSNumber, positionMs: NSNumber) {
    withPlayerView(reactTag) { view in
      view.seekTo(positionMs: positionMs)
    }
  }

  @objc func setMuted(_ reactTag: NSNumber, muted: Bool) {
    withPlayerView(reactTag) { view in
      view.setMuted(muted: muted)
    }
  }

  @objc func setVolume(_ reactTag: NSNumber, volume: NSNumber) {
    withPlayerView(reactTag) { view in
      view.setVolume(volume: volume)
    }
  }

  @objc func setRate(_ reactTag: NSNumber, rate: NSNumber) {
    withPlayerView(reactTag) { view in
      view.setRate(rate: rate)
    }
  }

  @objc func setLooping(_ reactTag: NSNumber, looping: Bool) {
    withPlayerView(reactTag) { view in
      view.setLooping(looping: looping)
    }
  }

  private func withPlayerView(_ reactTag: NSNumber, apply: @escaping (CustomMediaPlayerView) -> Void) {
    bridge.uiManager.addUIBlock { _, viewRegistry in
      if let view = viewRegistry?[reactTag] as? CustomMediaPlayerView {
        apply(view)
      }
    }
  }
}
