#import <React/RCTViewManager.h>

@interface RCT_EXTERN_MODULE(CustomMediaPlayerViewManager, RCTViewManager)

RCT_EXPORT_VIEW_PROPERTY(onPlaybackStateChange, RCTBubblingEventBlock)
RCT_EXPORT_VIEW_PROPERTY(resizeMode, NSString)

RCT_EXTERN_METHOD(load:(nonnull NSNumber *)reactTag source:(NSDictionary *)source)
RCT_EXTERN_METHOD(play:(nonnull NSNumber *)reactTag)
RCT_EXTERN_METHOD(pause:(nonnull NSNumber *)reactTag)
RCT_EXTERN_METHOD(seekTo:(nonnull NSNumber *)reactTag positionMs:(nonnull NSNumber *)positionMs)
RCT_EXTERN_METHOD(setMuted:(nonnull NSNumber *)reactTag muted:(BOOL)muted)
RCT_EXTERN_METHOD(setVolume:(nonnull NSNumber *)reactTag volume:(nonnull NSNumber *)volume)
RCT_EXTERN_METHOD(setRate:(nonnull NSNumber *)reactTag rate:(nonnull NSNumber *)rate)
RCT_EXTERN_METHOD(setLooping:(nonnull NSNumber *)reactTag looping:(BOOL)looping)

@end
