#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

@interface PocketSmoke : NSObject <WKNavigationDelegate>
@property(nonatomic, strong) WKWebView *board;
@end

@implementation PocketSmoke
- (void)webView:(WKWebView *)view didFinishNavigation:(WKNavigation *)navigation {
    [self poll];
}
- (void)poll {
    NSString *script =
        @"(() => {"
         "if (document.querySelector('#moves li')?.children.length === 2) return 'pass';"
         "if (document.querySelector('#status')?.textContent === 'Your move.' && !window.smokeMoved) {"
         "window.smokeMoved = true;"
         "document.querySelector('[data-square=e2]').click();"
         "document.querySelector('[data-square=e4]').click();"
         "}"
         "return document.querySelector('#status')?.textContent || 'loading';"
         "})()";
    [self.board evaluateJavaScript:script completionHandler:^(id status, NSError *error) {
        if (error) {
            fprintf(stderr, "%s\n", error.localizedDescription.UTF8String);
            exit(1);
        }
        if ([status isEqual:@"pass"]) {
            puts("Bundled offline board answered e4 in macOS WebKit.");
            exit(0);
        }
        [self performSelector:@selector(poll) withObject:nil afterDelay:0.2];
    }];
}
@end

int main(int argc, char **argv) {
    if (argc != 2) return 2;
    @autoreleasepool {
        NSApplication *app = [NSApplication sharedApplication];
        [app setActivationPolicy:NSApplicationActivationPolicyProhibited];
        PocketSmoke *smoke = [PocketSmoke new];
        smoke.board = [[WKWebView alloc] initWithFrame:NSMakeRect(0, 0, 800, 700)];
        smoke.board.navigationDelegate = smoke;
        NSURL *file = [NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[1]]];
        [smoke.board loadFileURL:file allowingReadAccessToURL:[file URLByDeletingLastPathComponent]];
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 20 * NSEC_PER_SEC), dispatch_get_main_queue(), ^{
            fprintf(stderr, "Timed out waiting for an offline engine reply in WebKit.\n");
            exit(1);
        });
        [app run];
        return 1;
    }
}
