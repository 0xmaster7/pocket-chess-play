#import <TargetConditionals.h>
#import <WebKit/WebKit.h>

static WKWebView *PocketBoard(CGRect frame) {
    WKWebView *board = [[WKWebView alloc] initWithFrame:frame];
    NSURL *page = [[NSBundle mainBundle] URLForResource:@"index" withExtension:@"html"];
    [board loadFileURL:page allowingReadAccessToURL:[page URLByDeletingLastPathComponent]];
    return board;
}

#if TARGET_OS_IPHONE
#import <UIKit/UIKit.h>

@interface PocketController : UIViewController
@end

@implementation PocketController
- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor = [UIColor colorWithRed:0.09 green:0.11 blue:0.09 alpha:1];
    WKWebView *board = PocketBoard(CGRectZero);
    board.translatesAutoresizingMaskIntoConstraints = NO;
    board.opaque = NO;
    [self.view addSubview:board];
    UILayoutGuide *area = self.view.safeAreaLayoutGuide;
    [NSLayoutConstraint activateConstraints:@[
        [board.topAnchor constraintEqualToAnchor:area.topAnchor],
        [board.bottomAnchor constraintEqualToAnchor:area.bottomAnchor],
        [board.leadingAnchor constraintEqualToAnchor:area.leadingAnchor],
        [board.trailingAnchor constraintEqualToAnchor:area.trailingAnchor]
    ]];
}
@end

@interface PocketDelegate : UIResponder <UIApplicationDelegate>
@property(nonatomic, strong) UIWindow *window;
@end

@implementation PocketDelegate
- (BOOL)application:(UIApplication *)application
    didFinishLaunchingWithOptions:(NSDictionary *)options {
    self.window = [[UIWindow alloc] initWithFrame:UIScreen.mainScreen.bounds];
    self.window.rootViewController = [PocketController new];
    [self.window makeKeyAndVisible];
    return YES;
}
@end

int main(int argc, char **argv) {
    @autoreleasepool {
        return UIApplicationMain(argc, argv, nil, NSStringFromClass([PocketDelegate class]));
    }
}
#else
#import <Cocoa/Cocoa.h>

@interface PocketDelegate : NSObject <NSApplicationDelegate>
@property(nonatomic, strong) NSWindow *window;
@end

@implementation PocketDelegate
- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    const NSRect bounds = NSMakeRect(0, 0, 945, 760);
    self.window = [[NSWindow alloc] initWithContentRect:bounds
        styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskMiniaturizable|NSWindowStyleMaskResizable
        backing:NSBackingStoreBuffered defer:NO];
    self.window.title = @"Pocket Chess";
    self.window.minSize = NSMakeSize(360, 460);
    self.window.contentView = PocketBoard(bounds);
    [self.window center];
    [self.window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender {
    return YES;
}
@end

int main(int argc, char **argv) {
    @autoreleasepool {
        NSApplication *app = [NSApplication sharedApplication];
        PocketDelegate *delegate = [PocketDelegate new];
        app.delegate = delegate;
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        [app run];
    }
    return 0;
}
#endif
