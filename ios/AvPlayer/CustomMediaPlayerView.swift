import AVFoundation
import Foundation
import React
import UIKit

@objc(CustomMediaPlayerView)
class CustomMediaPlayerView: UIView {
  @objc var onPlaybackStateChange: RCTBubblingEventBlock?
  @objc var resizeMode: NSString = "contain" {
    didSet {
      updateVideoGravity()
    }
  }

  private let player = AVPlayer()
  private let playerLayer = AVPlayerLayer()
  private var currentItemObservation: NSKeyValueObservation?
  private var loadedTimeRangesObservation: NSKeyValueObservation?
  private var timeControlObservation: NSKeyValueObservation?
  private var timeObserverToken: Any?
  private var currentItem: AVPlayerItem?

  private var playbackRate: Float = 1.0
  private var volumeLevel: Float = 1.0
  private var muted = false
  private var looping = false
  private var autoplayOnReady = true
  private var playbackState = "idle"
  private var bufferedTime = 0.0
  private var hasVideoTrack = true
  private var pendingSeekTime: CMTime?

  override init(frame: CGRect) {
    super.init(frame: frame)
    setupPlayer()
  }

  required init?(coder: NSCoder) {
    super.init(coder: coder)
    setupPlayer()
  }

  deinit {
    teardownObservers()
    NotificationCenter.default.removeObserver(self)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    playerLayer.frame = bounds
  }

  @objc func load(source: NSDictionary) {
    guard let rawUrl = source["url"] as? String, !rawUrl.isEmpty else {
      emitState(error: "A media URL is required.")
      return
    }

    autoplayOnReady = (source["autoPlay"] as? Bool) ?? true
    muted = (source["isMuted"] as? Bool) ?? false
    looping = (source["isLooping"] as? Bool) ?? false
    volumeLevel = clamp(Float((source["volume"] as? Double) ?? 1.0), min: 0, max: 1)
    playbackRate = clamp(Float((source["rate"] as? Double) ?? 1.0), min: 0.5, max: 2)
    playbackState = "loading"
    bufferedTime = 0

    let url: URL
    if rawUrl.hasPrefix("file://"), let fileURL = URL(string: rawUrl) {
      url = fileURL
    } else if rawUrl.contains("://"), let remoteURL = URL(string: rawUrl) {
      url = remoteURL
    } else {
      url = URL(fileURLWithPath: rawUrl)
    }

    teardownItemObservers()

    let asset = AVURLAsset(url: url)
    hasVideoTrack = !asset.tracks(withMediaType: .video).isEmpty
    let item = AVPlayerItem(asset: asset)
    currentItem = item
    observe(item: item)
    player.replaceCurrentItem(with: item)
    applyAudioSettings()
    updateVideoGravity()
    emitState()
  }

  @objc func play() {
    autoplayOnReady = true
    guard currentItem?.status == .readyToPlay else {
      emitState()
      return
    }

    player.play()
    player.rate = playbackRate
    playbackState = "playing"
    emitState()
  }

  @objc func pause() {
    autoplayOnReady = false
    player.pause()
    playbackState = "paused"
    emitState()
  }

  @objc func seekTo(positionMs: NSNumber) {
    let seconds = max(0, positionMs.doubleValue / 1000.0)
    let target = CMTime(seconds: seconds, preferredTimescale: 600)
    guard currentItem?.status == .readyToPlay else {
      pendingSeekTime = target
      return
    }

    player.seek(to: target, toleranceBefore: .zero, toleranceAfter: .zero) { [weak self] _ in
      self?.emitState()
    }
  }

  @objc func setMuted(muted: Bool) {
    self.muted = muted
    applyAudioSettings()
    emitState()
  }

  @objc func setVolume(volume: NSNumber) {
    volumeLevel = clamp(volume.floatValue, min: 0, max: 1)
    applyAudioSettings()
    emitState()
  }

  @objc func setRate(rate: NSNumber) {
    playbackRate = clamp(rate.floatValue, min: 0.5, max: 2)
    if player.timeControlStatus == .playing {
      player.rate = playbackRate
    }
    emitState()
  }

  @objc func setLooping(looping: Bool) {
    self.looping = looping
    emitState()
  }

  private func setupPlayer() {
    backgroundColor = UIColor(red: 2.0 / 255.0, green: 6.0 / 255.0, blue: 23.0 / 255.0, alpha: 1)
    playerLayer.player = player
    layer.addSublayer(playerLayer)
    updateVideoGravity()
    observePlayer()

    do {
      try AVAudioSession.sharedInstance().setCategory(.playback)
      try AVAudioSession.sharedInstance().setActive(true)
    } catch {
      emitState(error: "Audio session setup failed: \(error.localizedDescription)")
    }
  }

  private func observePlayer() {
    timeControlObservation = player.observe(\.timeControlStatus, options: [.new]) { [weak self] player, _ in
      guard let self else { return }
      switch player.timeControlStatus {
      case .playing:
        self.playbackState = "playing"
      case .waitingToPlayAtSpecifiedRate:
        self.playbackState = "buffering"
      case .paused:
        self.playbackState = self.playbackState == "ended" ? "ended" : "paused"
      @unknown default:
        self.playbackState = "unknown"
      }
      self.emitState()
    }

    timeObserverToken = player.addPeriodicTimeObserver(
      forInterval: CMTime(seconds: 0.25, preferredTimescale: 600),
      queue: .main
    ) { [weak self] _ in
      self?.emitState()
    }
  }

  private func observe(item: AVPlayerItem) {
    currentItemObservation = item.observe(\.status, options: [.new]) { [weak self] observedItem, _ in
      guard let self else { return }

      switch observedItem.status {
      case .readyToPlay:
        self.playbackState = "ready"
        if let pendingSeekTime = self.pendingSeekTime {
          self.pendingSeekTime = nil
          self.player.seek(to: pendingSeekTime, toleranceBefore: .zero, toleranceAfter: .zero)
        }
        if self.autoplayOnReady {
          self.play()
        } else {
          self.emitState()
        }
      case .failed:
        self.playbackState = "error"
        self.emitState(error: observedItem.error?.localizedDescription ?? "Playback failed.")
      default:
        self.emitState()
      }
    }

    loadedTimeRangesObservation = item.observe(\.loadedTimeRanges, options: [.new]) { [weak self] observedItem, _ in
      guard let self else { return }
      if let range = observedItem.loadedTimeRanges.first?.timeRangeValue {
        let buffered = CMTimeGetSeconds(range.start) + CMTimeGetSeconds(range.duration)
        self.bufferedTime = buffered.isFinite ? buffered : 0
      }
      self.emitState()
    }

    NotificationCenter.default.addObserver(
      self,
      selector: #selector(handlePlaybackEnded),
      name: .AVPlayerItemDidPlayToEndTime,
      object: item
    )
  }

  @objc private func handlePlaybackEnded() {
    if looping {
      let zero = CMTime.zero
      player.seek(to: zero, toleranceBefore: .zero, toleranceAfter: .zero) { [weak self] _ in
        self?.player.play()
        self?.player.rate = self?.playbackRate ?? 1
        self?.playbackState = "playing"
        self?.emitState()
      }
      return
    }

    playbackState = "ended"
    emitState()
  }

  private func applyAudioSettings() {
    player.isMuted = muted
    player.volume = muted ? 0 : volumeLevel
  }

  private func updateVideoGravity() {
    switch resizeMode as String {
    case "cover":
      playerLayer.videoGravity = .resizeAspectFill
    case "stretch":
      playerLayer.videoGravity = .resize
    default:
      playerLayer.videoGravity = .resizeAspect
    }
  }

  private func emitState(error: String? = nil) {
    let currentTime = player.currentTime().seconds
    let duration = currentItem?.duration.seconds ?? 0
    let safeCurrentTime = currentTime.isFinite ? max(0, currentTime) : 0
    let safeDuration = duration.isFinite ? max(0, duration) : 0
    let safeBuffered = bufferedTime.isFinite ? max(bufferedTime, safeCurrentTime) : safeCurrentTime

    onPlaybackStateChange?([
      "currentTime": safeCurrentTime,
      "duration": safeDuration,
      "bufferedTime": safeBuffered,
      "isPlaying": player.timeControlStatus == .playing,
      "isBuffering": player.timeControlStatus == .waitingToPlayAtSpecifiedRate,
      "isPrepared": currentItem?.status == .readyToPlay,
      "isMuted": muted,
      "isLooping": looping,
      "volume": volumeLevel,
      "rate": playbackRate,
      "hasVideoTrack": hasVideoTrack,
      "playbackState": playbackState,
      "error": error as Any,
    ])
  }

  private func teardownObservers() {
    teardownItemObservers()
    timeControlObservation?.invalidate()
    timeControlObservation = nil

    if let timeObserverToken {
      player.removeTimeObserver(timeObserverToken)
      self.timeObserverToken = nil
    }
  }

  private func teardownItemObservers() {
    NotificationCenter.default.removeObserver(self, name: .AVPlayerItemDidPlayToEndTime, object: currentItem)
    currentItemObservation?.invalidate()
    currentItemObservation = nil
    loadedTimeRangesObservation?.invalidate()
    loadedTimeRangesObservation = nil
  }

  private func clamp(_ value: Float, min minValue: Float, max maxValue: Float) -> Float {
    Swift.max(minValue, Swift.min(maxValue, value))
  }
}
